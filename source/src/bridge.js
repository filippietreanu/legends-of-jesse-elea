// The Bridge Kit: hold it, aim at the far side of a gap (a river, a ravine, the sea between two cliffs) and right-click
// (or tap Build). A wooden bridge three blocks wide, with railings, builds itself from your feet to where you aimed.
// While you hold the kit a glowing line shows where the bridge will go: green means it can be built there.
import * as THREE from 'three';
import { B, IS_SOLID, IS_CROSS, isLeaves } from './blocks.js';
import { W, D, H } from './world.js';

const tv = new THREE.Vector3();
const MAX = 34;

export class Bridges {
  constructor(g) {
    this.g = g; this.job = null; this.scanT = 0; this.plan = null; this.tipped = false;
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineDashedMaterial({ color: 0x7dffb2, dashSize: 0.5, gapSize: 0.3, transparent: true, opacity: 0.9, depthTest: false }));
    this.line.visible = false; this.line.renderOrder = 6; g.scene.add(this.line);
  }
  holding() { const g = this.g; return g.state === 'play' && !g.riding && g.inv.selected() === 'kit_bridge' && g.inv.count('kit_bridge') > 0; }
  // where a bridge would go: from the block you stand on to the block you are aiming at (up to MAX blocks away)
  scan() {
    const g = this.g, w = g.world, P = g.player.pos, cam = g.camera; const dir = cam.getWorldDirection(new THREE.Vector3());
    const h = w.raycast(cam.position.x, cam.position.y, cam.position.z, dir.x, dir.y, dir.z, MAX + 8, true);
    if (!h) return { ok: false, why: 'Aim at the ground on the other side' };
    const sx = Math.floor(P.x), sz = Math.floor(P.z), sy = Math.floor(P.y - 0.5); const ex = h.x, ez = h.z, ey = h.ny === 1 ? h.y : h.y;
    const dx = ex + 0.5 - (sx + 0.5), dz = ez + 0.5 - (sz + 0.5); const len = Math.hypot(dx, dz);
    if (len < 3) return { ok: false, why: 'Aim further away, across the gap', h };
    if (len > MAX) return { ok: false, why: `Too far: a bridge can be up to ${MAX} blocks long`, h };
    if (Math.abs(ey - sy) > Math.max(2, len * 0.5)) return { ok: false, why: 'Too steep for a bridge', h };
    // walk along the middle line in small steps, three blocks wide (the middle and one each side)
    const ux = dx / len, uz = dz / len, px = -uz, pz = ux; const deck = new Map(), rail = new Map();
    const n = Math.ceil(len / 0.3);
    for (let i = 0; i <= n; i++) {
      const t = i / n, cx = sx + 0.5 + dx * t, cz = sz + 0.5 + dz * t; const y = Math.round(sy + (ey - sy) * t);
      for (const o of [-1, 0, 1]) { const x = Math.floor(cx + px * o), z = Math.floor(cz + pz * o); deck.set(`${x},${z}`, [x, y, z]); }
      if (t > 0.08 && t < 0.92) for (const o of [-1.9, 1.9]) { const x = Math.floor(cx + px * o), z = Math.floor(cz + pz * o); rail.set(`${x},${z}`, [x, y + 1, z]); }
    }
    for (const k of deck.keys()) rail.delete(k);
    const cells = [];
    for (const [x, y, z] of deck.values()) {
      if (x < 2 || z < 2 || x > W - 3 || z > D - 3 || y < 2 || y > H - 4) return { ok: false, why: 'Too close to the edge of the world', h };
      if (!g.combat.safeCell(x, y, z)) return { ok: false, why: 'You can\'t build a bridge here', h };
      const q = w.get(x, y, z); if (q === B.AIR || q === B.WATER || IS_CROSS[q] || isLeaves(q)) cells.push([x, y, z, B.PLANKS]);
      for (const yy of [y + 1, y + 2]) { const a = w.get(x, yy, z); if (IS_CROSS[a] || isLeaves(a)) cells.push([x, yy, z, B.AIR]); }
    }
    for (const [x, y, z] of rail.values()) { if (!g.combat.safeCell(x, y, z)) continue; const q = w.get(x, y, z); if (q === B.AIR || IS_CROSS[q] || isLeaves(q) || q === B.WATER) cells.push([x, y, z, (x + z) % 3 === 0 ? B.OAK_LOG : B.PLANKS]); }
    const fill = cells.filter((c) => c[3] !== B.AIR).length;
    if (!fill) return { ok: false, why: 'There\'s nothing to bridge here', h };
    return { ok: true, h, cells, len: Math.round(len), a: [sx + 0.5, sy + 1.05, sz + 0.5], b: [ex + 0.5, ey + 1.05, ez + 0.5] };
  }
  // right-click / tap Build with the kit in your hand
  build() {
    const g = this.g; if (this.job) { g.ui.toast('Hang on, still building the last bridge!', 'fail'); return; }
    const s = this.scan(); if (!s.ok) { g.ui.toast(s.why, 'fail'); return; }
    if (!g.inv.take('kit_bridge')) return;
    // build from your end outwards
    const P = g.player.pos; s.cells.sort((a, b) => Math.hypot(a[0] - P.x, a[2] - P.z) - Math.hypot(b[0] - P.x, b[2] - P.z) || a[1] - b[1]);
    this.job = { all: s.cells, i: 0, per: Math.max(2, Math.ceil(s.cells.length / 70)) };
    g.audio.sfx('crate'); g.ui.toast(`Building a bridge, ${s.len} blocks long…`, 'bonus', g.itemIcon('kit_bridge')); this.line.visible = false;
  }
  update(dt) {
    const g = this.g, w = g.world;
    if (this.job) {
      const J = this.job; const cols = new Set();
      for (let k = 0; k < J.per && J.i < J.all.length; k++, J.i++) {
        const [x, y, z, b] = J.all[J.i]; const cur = w.get(x, y, z);
        if (b === B.AIR || cur === B.AIR || cur === B.WATER || IS_CROSS[cur] || isLeaves(cur)) { w.setBlock(x, y, z, b); cols.add(x * D + z); if (b !== B.AIR && Math.random() < 0.35) g.vfx.burst('sparkle', tv.set(x + 0.5, y + 1, z + 0.5), 2); }
      }
      for (const c of cols) g.updateMapPixel && g.updateMapPixel(Math.floor(c / D), c % D);
      if (J.i % (J.per * 3) < J.per) g.audio.sfx('place');
      if (J.i >= J.all.length) { this.job = null; g.audio.sfx('fanfare'); g.ui.toast('Your bridge is ready! Off you go!', 'good'); g.quests && g.quests.add('craft', 0); g.save && g.save(); }
    }
    // the preview line while you hold the kit
    if (!this.holding() || this.job) { this.line.visible = false; this.plan = null; return; }
    if (!this.tipped) { this.tipped = true; g.ui.hint(g.touchUI && g.touchUI.on ? 'Bridge Kit: aim across the gap and tap Build. The line turns green when it can go there.' : 'Bridge Kit: aim at the ground across the gap and right-click. The line turns green when it can go there.', 8000); }
    this.scanT -= dt; if (this.scanT > 0) return; this.scanT = 0.12;
    const s = this.scan(); this.plan = s;
    if (!s.h || !s.a) { if (!s.h) { this.line.visible = false; return; } const P = g.player.pos; s.a = [P.x, P.y + 0.1, P.z]; s.b = [s.h.x + 0.5, s.h.y + 1.05, s.h.z + 0.5]; }
    const pos = this.line.geometry.attributes.position; pos.setXYZ(0, s.a[0], s.a[1], s.a[2]); pos.setXYZ(1, s.b[0], s.b[1], s.b[2]); pos.needsUpdate = true;
    this.line.geometry.computeBoundingSphere(); this.line.computeLineDistances(); this.line.material.color.setHex(s.ok ? 0x7dffb2 : 0xff7a7a); this.line.visible = true;
  }
  clear() { this.job = null; this.g.scene.remove(this.line); this.line.geometry.dispose(); this.line.material.dispose(); }
}
