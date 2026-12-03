// Hera, the family dog: follows you around, loves a pat, and now and then digs up something useful.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { angleDiff, clamp, rand } from './util.js';
import { B, ITEMS, IS_SOLID } from './blocks.js';
import { SEA } from './world.js';

export const HERA_COLORS = { fur: 0xc8904a, furD: 0x9a6a36, light: 0xf2dcb4, nose: 0x1e1612, collar: 0xe03a6a, tag: 0xffd24a, eye: 0x1a120c };
const DIG_TABLE = [['berry', 26, 2], ['orb', 20, 3], ['cure', 8, 1], ['power_potion', 7, 1], ['guard_potion', 7, 1], ['swift_potion', 7, 1], ['tonic', 6, 1], ['copper', 8, 2], ['iron', 5, 2], ['prism', 4, 1], ['team_tonic', 3, 1], ['star_snack', 3, 1], ['golden_revive', 2, 1], ['evo_crystal', 1, 1]];
const DIGGABLE = new Set([B.GRASS, B.DIRT, B.SAND, B.SNOW, B.SNOW_GRASS, B.GRAVEL, B.CLAY]);

function builder(C) {
  return (m) => {
    const body = m.part('body', { pivot: [0, 7, 0] });
    body.ell(0, 7.5, -0.5, 3.3, 3.1, 6.2, C.fur);
    body.paint((x, y, z) => (y < 6 ? C.light : (y > 9 && z < 2 && ((x + z) & 3) === 0 ? C.furD : null)));
    body.paint((x, y, z) => (z >= 4 && z <= 4 && y >= 6 ? C.collar : null));
    body.set(-1, 6, 5, C.tag, 0.6).set(0, 6, 5, C.tag, 0.6);
    const head = m.part('head', { parent: 'body', pivot: [0, 10, 5] });
    head.ell(0, 11.2, 7, 2.9, 2.7, 2.7, C.fur);
    head.box(-1, 9, 9, 0, 10, 12, C.light); head.box(-2, 9, 9, 1, 9, 11, C.light);
    head.set(-1, 10, 12, C.nose).set(0, 10, 12, C.nose); head.set(-1, 9, 12, 0xe86a7a);
    for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; let z = 12; while (z > 0 && !head.has(x, 12, z)) z--; head.set(x, 12, z, C.eye); head.set(x, 13, z, C.fur); }
    for (const s of [-1, 1]) {
      const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.5, 13, 6.5] });
      const X = (x) => (s < 0 ? x : -x - 1);
      for (const [x, y, z] of [[-3, 13, 6], [-3, 13, 7], [-4, 12, 6], [-4, 12, 7], [-4, 11, 6], [-4, 11, 7], [-4, 10, 7], [-3, 12, 5]]) e.set(X(x), y, z, C.furD);
    }
    for (const [n, x, z] of [['legFL', -3, 2], ['legFR', 1, 2], ['legBL', -3, -4], ['legBR', 1, -4]]) {
      const l = m.part(n, { parent: 'body', pivot: [x + 1, 5, z + 1] }); l.box(x, 1, z, x + 1, 5, z + 1, C.fur); l.box(x, 0, z, x + 1, 0, z + 1, C.light);
    }
    const t = m.part('tail', { parent: 'body', pivot: [0, 9, -6] });
    for (const [x, y, z] of [[-1, 9, -7], [0, 9, -7], [-1, 10, -8], [0, 10, -8], [-1, 11, -9], [0, 11, -9], [-1, 12, -9]]) t.set(x, y, z, y > 11 ? C.light : C.fur);
  };
}

export class Hera {
  constructor(g, colors = HERA_COLORS) {
    this.g = g; this.name = 'Hera'; this.mat = makeCreatureMaterial();
    const inst = instantiate('dog_hera', builder(colors), this.mat);
    this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.root.scale.setScalar(0.9); this.height = inst.height * 0.9;
    this.pos = this.root.position; this.yaw = 0; this.t = 0; this.speed = 0; this.state = 'follow'; this.happyT = 0; this.sitT = 0;
    this.digT = rand(50, 90); this.digging = 0; this.vy = 0; this.stuckT = 0; this.barkT = rand(20, 40);
    g.scene.add(this.root); this.place();
  }
  place() { const P = this.g.player.pos, a = this.g.player.yaw - Math.PI * 0.7; const x = P.x + Math.sin(a) * 2, z = P.z + Math.cos(a) * 2; const f = this.g.world.floorBelow(x, P.y + 2, z, 8); this.pos.set(x, f > 0 ? f : P.y, z); }
  center(v) { return v.set(this.pos.x, this.pos.y + 0.55, this.pos.z); }
  pet() {
    const g = this.g; this.happyT = 3; this.sitT = 0; g.audio.sfx('bark', 1.1); g.vfx.burst('hearts', this.center(new THREE.Vector3()).setY(this.pos.y + 1.2), 8);
    const lines = ['Hera wags her tail so hard her whole body wiggles!', 'Hera rolls over for a belly rub!', 'Hera gives you a big sloppy lick!', 'Good girl, Hera!', 'Hera spins around in a happy circle!'];
    g.ui.toast(lines[Math.floor(Math.random() * lines.length)], 'good');
    if (this.digT > 12) this.digT -= 8; // pats make her keen to go treasure hunting
  }
  pickFind() { const tot = DIG_TABLE.reduce((s, e) => s + e[1], 0); let r = Math.random() * tot; for (const [k, w, n] of DIG_TABLE) { r -= w; if (r <= 0) return [k, n]; } return ['berry', 1]; }
  update(dt) {
    const g = this.g, w = g.world, P = g.player.pos; this.t += dt; if (this.happyT > 0) this.happyT -= dt;
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz);
    this.root.visible = true;
    if (d > 34 || Math.abs(P.y - this.pos.y) > 14) { this.place(); return; }
    const busy = g.state === 'battle'; let want = 0;
    if (this.digging > 0) {
      this.digging -= dt; this.speed = 0;
      if (Math.random() < dt * 14) g.vfx.burst('dust', new THREE.Vector3(this.pos.x + Math.sin(this.yaw) * 0.6, this.pos.y + 0.1, this.pos.z + Math.cos(this.yaw) * 0.6), 2, { color: [0.6, 0.45, 0.3] });
      if (this.digging <= 0) { const [k, n] = this.pickFind(); g.inv.add(k, n); g.audio.sfx('bark', 1.15); g.audio.sfx('pickup'); g.ui.toast(`Hera dug up ${n > 1 ? n + ' × ' : 'a '}${ITEMS[k].name}!`, 'bonus', g.itemIcon(k)); g.vfx.burst('success', this.center(new THREE.Vector3()), 20, { speed: 0.5 }); this.happyT = 2.5; this.digT = rand(70, 140); g.save && g.save(); }
    } else if (!busy) {
      // trot to a spot just behind and beside the player
      const a = g.player.yaw + Math.PI * 0.78; const tx = P.x + Math.sin(a) * 2.2, tz = P.z + Math.cos(a) * 2.2; const tdx = tx - this.pos.x, tdz = tz - this.pos.z; const td = Math.hypot(tdx, tdz);
      if (td > 1.1) { want = clamp(td * 1.6, 0, d > 9 ? 8.5 : 5.2); this.yaw += angleDiff(this.yaw, Math.atan2(tdx, tdz)) * Math.min(1, dt * 8); this.sitT = 0; }
      else { this.yaw += angleDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); this.sitT += dt; }
      this.digT -= dt;
      if (this.digT <= 0 && this.sitT > 1.5 && g.state === 'play') { const below = w.get(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.5), Math.floor(this.pos.z)); if (DIGGABLE.has(below)) { this.digging = 2.4; g.audio.sfx('bark'); g.audio.sfx('dig'); g.ui.toast('Hera is sniffing something… she\'s digging!', ''); } else this.digT = 6; }
      this.barkT -= dt; if (this.barkT < 0) { this.barkT = rand(25, 60); if (d < 14) g.audio.sfx('bark', rand(0.95, 1.1)); }
    }
    this.speed += (want - this.speed) * Math.min(1, dt * 6);
    // move with simple ground following, little hops up single blocks
    if (this.speed > 0.05) {
      const nx = this.pos.x + Math.sin(this.yaw) * this.speed * dt, nz = this.pos.z + Math.cos(this.yaw) * this.speed * dt;
      const f = w.floorBelow(nx, this.pos.y + 1.6, nz, 5);
      const water = w.get(Math.floor(nx), SEA, Math.floor(nz)) === B.WATER && f <= SEA + 0.1;
      const fy = water ? SEA + 0.35 : f;
      const hot = fy > 0 && w.get(Math.floor(nx), Math.floor(fy - 0.5), Math.floor(nz)) === B.LAVA;
      if (!hot && fy > 0 && fy - this.pos.y <= 1.25 && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fy + 0.5), Math.floor(nz))]) { this.pos.x = nx; this.pos.z = nz; if (fy > this.pos.y + 0.2) this.vy = Math.max(this.vy, 5.5); this.stuckT = 0; }
      else { this.stuckT += dt; if (this.stuckT > 1.6) { this.place(); this.stuckT = 0; } }
    }
    const floor = (() => { const f = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 6); const wat = w.get(Math.floor(this.pos.x), SEA, Math.floor(this.pos.z)) === B.WATER && f <= SEA + 0.1; return wat ? SEA + 0.35 : f; })();
    this.vy -= 22 * dt; this.pos.y += this.vy * dt; if (floor > 0 && this.pos.y <= floor) { this.pos.y = floor; this.vy = 0; }
    this.root.rotation.y = this.yaw;
    // animation: trot, sit, wag, dig
    const p = this.parts; const run = clamp(this.speed / 5, 0, 1); const ph = this.t * (6 + this.speed * 1.6);
    const sit = this.speed < 0.2 && this.sitT > 2 && this.digging <= 0 ? Math.min(1, (this.sitT - 2) * 2) : 0;
    p.legFL.rotation.x = Math.sin(ph) * 0.7 * run + (this.digging > 0 ? Math.sin(this.t * 22) * 0.9 - 0.4 : 0); p.legFR.rotation.x = Math.sin(ph + Math.PI) * 0.7 * run + (this.digging > 0 ? Math.sin(this.t * 22 + 2) * 0.9 - 0.4 : 0);
    p.legBL.rotation.x = Math.sin(ph + Math.PI) * 0.7 * run - sit * 1.2; p.legBR.rotation.x = Math.sin(ph) * 0.7 * run - sit * 1.2;
    p.body.rotation.x = -sit * 0.38 + (this.digging > 0 ? 0.25 : 0); p.body.position.y = p.body.userData.base.y + Math.abs(Math.sin(ph)) * 0.04 * run - sit * 0.1;
    const wag = this.happyT > 0 ? 26 : 9 + run * 6; p.tail.rotation.y = Math.sin(this.t * wag) * (this.happyT > 0 ? 0.9 : 0.45); p.tail.rotation.x = -0.3 - (this.happyT > 0 ? 0.3 : 0);
    p.head.rotation.x = this.digging > 0 ? 0.6 : Math.sin(this.t * 0.7) * 0.06 - sit * 0.15; p.head.rotation.z = this.happyT > 0 ? Math.sin(this.t * 6) * 0.15 : 0;
    p.earL.rotation.z = -0.1 + Math.sin(ph) * 0.15 * run; p.earR.rotation.z = 0.1 - Math.sin(ph) * 0.15 * run;
    if (this.happyT > 2.2) this.pos.y += Math.max(0, Math.sin(this.t * 14)) * 0.03;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}
