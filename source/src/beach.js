// The Coral Bay Beach Club, in the game: striped umbrellas, sun loungers, towels, surfboards, beach balls and bobbing
// buoys (drawn as instanced models, a handful of draw calls for the lot), plus the speed boats and jet skis moored at
// the dock that anyone can borrow. They go back to the dock by themselves when you leave them somewhere.
// Also here: pods of dolphins that leap through the waves near the coast of any island with a sea.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial, modelGeometry } from './creatures/voxmodel.js';
import { B } from './blocks.js';
import { Vehicle, VDEF } from './vehicles.js';
import { Animal } from './animals.js';
import { frame, spot } from './structures.js';
import { rand, clamp, damp, angleDiff } from './util.js';
import { W, D, SEA } from './world.js';

const tv = new THREE.Vector3(), tq = new THREE.Quaternion(), te = new THREE.Euler(), ts = new THREE.Vector3(), tm = new THREE.Matrix4();
const UMB = { red: 0xe8303a, blue: 0x2a6ad8, yellow: 0xffc83a, teal: 0x18b8b0 };
// a beach umbrella: a thin pole stuck in the sand and a domed canopy of eight alternating panels with a scalloped rim
const umbrella = (col) => (m) => {
  const p = m.part('u', { pivot: [0, 0, 0] });
  for (let y = 0; y <= 29; y++) p.set(0, y, 0, y < 2 ? 0xc8b890 : 0xeef0f6);
  p.box(-1, 0, -1, 1, 0, 1, 0xd8c8a0);
  for (let x = -17; x <= 16; x++) for (let z = -17; z <= 16; z++) {
    const d = Math.hypot(x + 0.5, z + 0.5); if (d > 17) continue;
    const y = Math.round(30 - (d * d) / 62); const seg = Math.floor(((Math.atan2(z + 0.5, x + 0.5) + Math.PI) / (Math.PI * 2)) * 8) % 2;
    const c = seg ? col : 0xfafafa; p.set(x, y, z, d > 15.6 ? (seg ? 0xfafafa : col) : c); if (d < 9) p.set(x, y - 1, z, c);
  }
  p.set(0, 31, 0, col).set(0, 32, 0, 0xffd24a, 0.3);
};
// a sun lounger: white frame, a cushioned bed and a sloping back rest (feet towards +z, facing the sea)
const lounger = (col) => (m) => {
  const p = m.part('l', { pivot: [0, 0, 0] }); const white = 0xf4f4f6;
  for (const x of [-5, 4]) for (const z of [-11, 10]) p.box(x, 0, z, x, 3, z, white);
  for (let z = -6; z <= 11; z++) for (let x = -5; x <= 4; x++) p.set(x, 4, z, (z + 20) % 4 < 2 ? col : 0xfafafa);
  p.box(-5, 3, -11, 4, 3, 11, white);
  for (let k = 0; k <= 8; k++) { const z = -7 - Math.round(k * 0.55), y = 4 + k; for (let x = -5; x <= 4; x++) { p.set(x, y, z, (k + 10) % 4 < 2 ? col : 0xfafafa); p.set(x, y, z - 1, white); } }
  p.box(-3, 12, -12, 2, 13, -11, 0xffffff);
};
const towel = (a, b, c) => (m) => { const p = m.part('t', { pivot: [0, 0, 0] }); for (let z = -11; z <= 10; z++) for (let x = -5; x <= 4; x++) p.set(x, 0, z, z <= -10 || z >= 9 ? 0xfafafa : [a, b, c][Math.floor((z + 11) / 3) % 3]); };
const ball = (m) => {
  const p = m.part('b', { pivot: [0, 0, 0] }); const cols = [0xe8303a, 0xffd024, 0x2a6ad8, 0xfafafa, 0x18b8b0, 0xff7a3a];
  for (let x = -6; x <= 5; x++) for (let y = 0; y <= 11; y++) for (let z = -6; z <= 5; z++) { const dx = x + 0.5, dy = y - 5.5, dz = z + 0.5; if (dx * dx + dy * dy + dz * dz > 31) continue; p.set(x, y, z, Math.abs(dy) > 4.4 ? 0xfafafa : cols[Math.floor(((Math.atan2(dz, dx) + Math.PI) / (Math.PI * 2)) * 6) % 6]); }
};
const buoy = (m) => {
  const p = m.part('b', { pivot: [0, 0, 0] });
  for (let x = -4; x <= 3; x++) for (let y = -4; y <= 3; y++) for (let z = -4; z <= 3; z++) { const d = Math.hypot(x + 0.5, y + 0.5, z + 0.5); if (d > 4.2) continue; p.set(x, y, z, y === -1 || y === 0 ? 0xfafafa : 0xe8303a); }
  p.box(0, 4, 0, 0, 6, 0, 0x3a3a44); p.set(0, 7, 0, 0xffe27a, 0.9);
};
const surf = (a, b) => (m) => {
  const p = m.part('s', { pivot: [0, 0, 0] });
  for (let y = 0; y <= 30; y++) { const t = y / 30; const hw = 4.3 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)); for (let x = -5; x <= 4; x++) if (Math.abs(x + 0.5) <= hw) p.set(x, y, 0, x === -1 || x === 0 ? b : a); }
  p.box(-1, 2, -1, 0, 4, -1, 0x3a3a44);
};
export const PROPS = {
  umbrella_red: umbrella(UMB.red), umbrella_blue: umbrella(UMB.blue), umbrella_yellow: umbrella(UMB.yellow), umbrella_teal: umbrella(UMB.teal),
  lounger_blue: lounger(0x2a6ad8), lounger_yellow: lounger(0xffc83a), towel_a: towel(0xe8303a, 0xfafafa, 0xff9a3a), towel_b: towel(0x18b8b0, 0xffd024, 0xfafafa),
  beachball: ball, buoy, surf_a: surf(0xfafafa, 0xe8303a), surf_b: surf(0xffd024, 0x2a6ad8), surf_c: surf(0x18b8b0, 0xfafafa),
};
// a dolphin: blue-grey on top, pale underneath, a smiley beak, a curved fin and a tail that beats up and down
export function dolphinBuilder(m) {
  const top = 0x587690, side = 0x7894b0, belly = 0xe8eef6;
  const b = m.part('body', { pivot: [0, 0, 0] });
  b.ell(0, 0, 0, 3.1, 3.3, 10, top); b.ell(0, 0.6, 6.5, 2.9, 3.0, 4, top); b.paint((x, y, z) => (y <= -1 ? belly : y === 0 && Math.abs(x + 0.5) > 2 ? side : null));
  b.box(-1, -2, 10, 0, -1, 14, side); b.box(-1, -2, 13, 0, -2, 14, belly); b.set(-1, -1, 15, side).set(0, -1, 15, side);
  for (const s of [-1, 1]) { const x = s < 0 ? -3 : 2; b.set(x, 0, 7, 0x1a2230).set(x, 1, 7, 0xfafafa, 0.2); b.set(s < 0 ? -2 : 1, -2, 10, 0x4a5a70); }
  for (let k = 0; k < 4; k++) for (let y = 3; y <= 3 + (3 - k); y++) b.set(-1, y, -2 - k - Math.round((y - 3) * 0.7), top).set(0, y, -2 - k - Math.round((y - 3) * 0.7), top);
  for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 3, -1.5, 3], anim: { type: 'fin', side: s } }); for (let k = 0; k < 4; k++) f.set(s < 0 ? -4 - k : 3 + k, -2 - Math.floor(k / 2), 3 - k, side); }
  const t = m.part('tail', { parent: 'body', pivot: [0, 0, -9], anim: { type: 'tailV', amp: 0.35, speed: 5 } });
  t.box(-1, -1, -15, 0, 0, -9, top); t.box(-5, -1, -17, 4, -1, -15, side); t.carve((x, y, z) => z === -17 && Math.abs(x + 0.5) < 1.5);
}

// a seagull: white with soft grey wings tipped in black, a yellow beak and its feet tucked up while it glides
export function gullBuilder(m) {
  const white = 0xf6f6f4, grey = 0xa8b2bc, black = 0x2c2c34, beak = 0xffc21a;
  const b = m.part('body', { pivot: [0, 0, 0] });
  b.ell(0, 0, 0, 1.7, 1.6, 4.0, white); b.ell(0, 1, 3.5, 1.8, 1.5, 1.6, white);
  b.box(-1, 1, 5, 0, 1, 6, beak); b.box(-1, 0, 5, 0, 0, 5, beak); b.set(0, 0, 6, 0xe8402a);
  b.set(-2, 1, 3, black).set(1, 1, 3, black);
  b.box(-1, 0, -6, 0, 0, -5, white); b.box(-2, 0, -6, 1, 0, -6, white); b.set(-1, -2, -4, 0xf0a040).set(0, -2, -4, 0xf0a040);
  for (const s of [-1, 1]) {
    const wg = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 1.5, 0.5, 0.5] });
    for (let k = 0; k < 10; k++) {
      const x = s < 0 ? -3 - k : 2 + k; const [z0, z1] = k < 4 ? [-2, 2] : k < 7 ? [-2, 1] : k < 9 ? [-1, 0] : [-1, -1];
      for (let z = z0; z <= z1; z++) wg.set(x, 0, z, k >= 7 ? black : grey);
    }
  }
}

export class BeachClub {
  constructor(g) { this.g = g; this.t = 0; this.meshes = []; this.buoys = null; this.wait = []; this.rentals = []; this.gulls = []; this.callT = 6; this.crabT = 2; this.drinkT = 0; this.build(); }
  get B() { return this.g.world.beach; }
  build() {
    const g = this.g, Bc = this.B; this.clear(); if (!Bc) return;
    this.mat = makeCreatureMaterial(); const byKind = {};
    for (const p of Bc.props) (byKind[p.k] = byKind[p.k] || []).push(p);
    for (const [k, list] of Object.entries(byKind)) {
      const build = PROPS[k]; if (!build) continue;
      const im = new THREE.InstancedMesh(modelGeometry('prop_' + k, build), this.mat, list.length);
      list.forEach((p, i) => { tm.compose(tv.set(p.x, p.y, p.z), tq.setFromEuler(te.set(0, p.yaw, 0)), ts.setScalar(p.s || 1)); im.setMatrixAt(i, tm); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.castShadow = /umbrella|lounger|surf/.test(k); im.receiveShadow = true;
      g.scene.add(im); this.meshes.push(im); if (k === 'buoy') this.buoys = { im, list };
    }
    for (const m of Bc.moorings) this.spawnRental(m);
    // seagulls gliding in lazy circles over the beach and the dock
    this.P = frame(Bc.A); this.gullMat = makeCreatureMaterial(); const c = spot(this.P, 4, 0, SEA);
    for (let i = 0; i < 4; i++) {
      const inst = instantiate('gull', gullBuilder, this.gullMat); inst.root.rotation.order = 'YXZ'; inst.root.scale.setScalar(rand(1.15, 1.35)); inst.mesh.castShadow = false; g.scene.add(inst.root);
      this.gulls.push({ root: inst.root, parts: inst.parts, cx: c.x + rand(-7, 7), cz: c.z + rand(-7, 7), r: rand(8, 17), a: rand(0, Math.PI * 2), w: rand(0.2, 0.32) * (i % 2 ? 1 : -1), y: SEA + rand(10, 16), flapT: rand(0, 5), flap: 0, t: rand(0, 10) });
    }
  }
  // the Coconut Shack: a cold coconut drink for anyone who comes to the counter
  nearShack(P) { const Bc = this.B; return !!Bc && Math.hypot(P.x - Bc.shack.x, P.z - Bc.shack.z) < 3.6 && Math.abs(P.y - Bc.shack.y) < 2.2; }
  prompt(P) { return this.nearShack(P) ? [['E', 'Coconut Shack · grab a drink']] : []; }
  interact(P) {
    if (!this.nearShack(P)) return false; const g = this.g, now = performance.now(); if (now - this.drinkT < 1500) return true; this.drinkT = now;
    const hurt = !g.health.full, pets = g.pets ? g.pets.list.filter((p) => p.with && p.hp < p.maxHp) : [];
    if (hurt) g.health.heal(4); for (const p of pets) p.heal(0.25);
    g.audio.sfx('drink'); g.vfx.burst('hearts', tv.set(P.x, P.y + 2, P.z), 6);
    g.ui.toast(hurt || pets.length ? `Slurp! A cold coconut drink from the Coconut Shack. +2 hearts${pets.length ? ', and your pets had some too' : ''}!` : 'Slurp! A cold coconut drink. Yum! Come back any time you need a boost.', 'good');
    return true;
  }
  // a few crabs always scuttle about on the club's sand
  crabs() {
    const g = this.g, A = g.animals, Bc = this.B, w = g.world, P = g.player.pos; if (!A) return;
    if (A.list.filter((a) => a.type === 'crab' && Math.hypot(a.pos.x - Bc.cx, a.pos.z - Bc.cz) < 34).length >= 3) return;
    for (let k = 0; k < 8; k++) {
      const u = -12 + Math.floor(Math.random() * 19), v = -20 + Math.floor(Math.random() * 41); if (Math.abs(v) < 3) continue; const s = spot(this.P, u, v, SEA + 1);
      if (Math.hypot(s.x - P.x, s.z - P.z) < 12) continue; const x = Math.floor(s.x), z = Math.floor(s.z);
      if (w.get(x, SEA, z) !== B.SAND || w.get(x, SEA + 1, z) !== B.AIR || w.get(x, SEA + 2, z) !== B.AIR) continue;
      A.list.push(new Animal(g, 'crab', new THREE.Vector3(s.x, SEA + 1, s.z))); return;
    }
  }
  updateGulls(dt, show) {
    for (const s of this.gulls) {
      s.root.visible = show; if (!show) continue; s.t += dt; s.a += s.w * dt;
      const x = s.cx + Math.cos(s.a) * s.r, z = s.cz + Math.sin(s.a) * s.r, y = s.y + Math.sin(s.t * 0.45) * 0.9;
      s.flapT -= dt; if (s.flapT <= 0) { s.flap = rand(0.9, 1.6); s.flapT = rand(3, 7); }
      const wing = s.flap > 0 ? (s.flap -= dt, 0.1 + Math.sin(s.t * 13) * 0.62) : 0.13 + Math.sin(s.t * 1.7) * 0.05;
      s.root.position.set(x, y, z); s.root.rotation.set(-Math.cos(s.t * 0.45) * 0.08, Math.atan2(-Math.sin(s.a) * s.w, Math.cos(s.a) * s.w), s.w > 0 ? 0.28 : -0.28);
      s.parts.wingR.rotation.z = wing; s.parts.wingL.rotation.z = -wing;
    }
  }
  spawnRental(m) {
    const g = this.g; const d = VDEF[m.type]; const v = new Vehicle(g, m.type, m.x, m.y + 0.9 - d.draft, m.z, m.h);
    v.rental = true; v.home = m; v.idleT = 0; g.vehicles.list.push(v); this.rentals.push(v); return v;
  }
  // a borrowed boat was wrecked: the club fixes it and puts it back at the dock after a while
  wrecked(v) { this.rentals = this.rentals.filter((r) => r !== v); this.wait.push({ m: v.home, t: 35 }); }
  goHome(v) { const m = v.home; v.pos.set(m.x, m.y + 0.9 - v.def.draft, m.z); v.h = m.h; v.speed = 0; v.vy = 0; v.vel.set(0, 0, 0); v.hp = v.maxHp; v.idleT = 0; }
  update(dt) {
    const g = this.g, Bc = this.B; if (!Bc) return; this.t += dt; const P = g.player.pos;
    const near = Math.hypot(P.x - Bc.cx, P.z - Bc.cz) < 110;
    if (this.buoys && near) {
      const { im, list } = this.buoys;
      list.forEach((p, i) => { tm.compose(tv.set(p.x, p.y + Math.sin(this.t * 1.7 + i * 1.3) * 0.07, p.z), tq.setFromEuler(te.set(Math.sin(this.t * 1.3 + i) * 0.12, p.yaw, Math.cos(this.t * 1.1 + i * 0.7) * 0.12)), ts.setScalar(1)); im.setMatrixAt(i, tm); });
      im.instanceMatrix.needsUpdate = true;
    }
    this.updateGulls(dt, Math.hypot(P.x - Bc.cx, P.z - Bc.cz) < 150);
    if (near) { this.callT -= dt; if (this.callT <= 0) { this.callT = rand(5, 13); if (Math.hypot(P.x - Bc.cx, P.z - Bc.cz) < 50 && P.y < SEA + 40) g.audio.sfx('gull', rand(0.9, 1.15)); } }
    this.crabT -= dt; if (this.crabT <= 0) { this.crabT = 4; if (Math.hypot(P.x - Bc.cx, P.z - Bc.cz) < 70) this.crabs(); }
    for (let i = this.wait.length - 1; i >= 0; i--) { const w = this.wait[i]; w.t -= dt; if (w.t <= 0) { this.wait.splice(i, 1); this.spawnRental(w.m); } }
    // borrowed boats drift back to the dock when nobody is using them
    for (const v of this.rentals) {
      if (g.riding === v || !g.vehicles.list.includes(v)) { v.idleT = 0; continue; }
      const away = Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z); if (away < 3) { v.idleT = 0; continue; }
      v.idleT += dt; const far = Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > 45;
      if ((far && v.idleT > 8) || v.idleT > 150) { this.goHome(v); if (!far) g.ui.toast(`The Beach Club took the ${v.name} back to the dock`, ''); }
    }
  }
  clear() {
    const g = this.g; for (const m of this.meshes) g.scene.remove(m); this.meshes = []; this.buoys = null; if (this.mat) { this.mat.dispose(); this.mat = null; }
    for (const s of this.gulls || []) g.scene.remove(s.root); this.gulls = []; if (this.gullMat) { this.gullMat.dispose(); this.gullMat = null; }
    for (const v of this.rentals) { if (g.riding === v) g.vehicles.dismount(true); const i = g.vehicles.list.indexOf(v); if (i >= 0) g.vehicles.list.splice(i, 1); v.dispose(); }
    this.rentals = []; this.wait = [];
  }
}

// ---------------------------------------------------------------- dolphins
// Every so often, when you are near open water, a little pod of dolphins swims past and takes turns leaping.
export class SeaLife {
  constructor(g) { this.g = g; this.pods = []; this.checkT = 4; this.mat = makeCreatureMaterial(); }
  deep(x, z) { const w = this.g.world; const xi = Math.floor(x), zi = Math.floor(z); if (xi < 3 || zi < 3 || xi > W - 4 || zi > D - 4) return false; return w.get(xi, SEA, zi) === B.WATER && w.get(xi, SEA + 1, zi) === B.AIR && w.get(xi, SEA - 2, zi) === B.WATER; }
  spawnPod() {
    const g = this.g, P = g.player.pos;
    for (let t = 0; t < 16; t++) {
      const a = rand(0, Math.PI * 2), d = rand(22, 42); const x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (!this.deep(x, z)) continue;
      // swim roughly across your view so you get a good look
      const h = a + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1) + rand(-0.4, 0.4);
      const n = 2 + Math.floor(Math.random() * 3); const pod = { x, z, h, t: 0, life: rand(50, 80), list: [] };
      for (let i = 0; i < n; i++) { const inst = instantiate('dolphin', dolphinBuilder, this.mat); inst.root.rotation.order = 'YXZ'; inst.root.scale.setScalar(rand(0.9, 1.15)); g.scene.add(inst.root); pod.list.push({ root: inst.root, parts: inst.parts, ox: rand(-2.5, 2.5), oz: rand(-3, 3), leapT: rand(0.6, 3.5), air: -1, y: SEA + 0.6, t: rand(0, 6) }); }
      this.pods.push(pod); return true;
    }
    return false;
  }
  update(dt) {
    const g = this.g, w = g.world; if (!w || w.lava || g.state === 'battle') return; const P = g.player.pos;
    this.checkT -= dt;
    if (this.checkT <= 0) { this.checkT = rand(8, 16); if (!this.pods.length && P.y < SEA + 30 && Math.random() < 0.55) this.spawnPod(); }
    for (let k = this.pods.length - 1; k >= 0; k--) {
      const pod = this.pods[k]; pod.t += dt;
      // steer to keep to deep water
      const ax = pod.x + Math.sin(pod.h) * 8, az = pod.z + Math.cos(pod.h) * 8; if (!this.deep(ax, az)) pod.h += dt * 1.6;
      pod.x += Math.sin(pod.h) * 5.2 * dt; pod.z += Math.cos(pod.h) * 5.2 * dt;
      const far = Math.hypot(pod.x - P.x, pod.z - P.z);
      if (pod.t > pod.life || far > 95) { for (const d of pod.list) g.scene.remove(d.root); this.pods.splice(k, 1); continue; }
      const sx = Math.cos(pod.h), sz = -Math.sin(pod.h);
      for (const d of pod.list) {
        d.t += dt; const x = pod.x + sx * d.ox + Math.sin(pod.h) * d.oz, z = pod.z + sz * d.ox + Math.cos(pod.h) * d.oz;
        let y = SEA + 0.62 + Math.sin(d.t * 2.2) * 0.12, pitch = Math.sin(d.t * 2.2 + 1) * 0.08;
        if (d.air < 0) { d.leapT -= dt; if (d.leapT <= 0 && this.deep(x, z)) { d.air = 0; if (far < 60) { g.vfx.burst('splash', tv.set(x, SEA + 0.95, z), 6); g.audio.sfx('splash', 0.5); } } }
        else {
          d.air += dt / 1.15; const k2 = d.air; y = SEA + 0.4 + Math.sin(k2 * Math.PI) * 2.6; pitch = Math.cos(k2 * Math.PI) * 0.75;
          if (k2 >= 1) { d.air = -1; d.leapT = rand(1.6, 4.2); if (far < 60) { g.vfx.burst('splash', tv.set(x, SEA + 0.95, z), 8); g.audio.sfx('splash', 0.6); } }
        }
        d.root.position.set(x, y, z); d.root.rotation.set(-pitch, pod.h, 0);
        const t = d.parts.tail; if (t) t.rotation.x = Math.sin(d.t * 7) * 0.35;
        d.root.visible = far < 90;
      }
    }
  }
  clear() { for (const pod of this.pods) for (const d of pod.list) this.g.scene.remove(d.root); this.pods = []; }
}
void clamp; void damp; void angleDiff;
