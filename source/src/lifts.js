// Magic lifts on Runeheim, so little legs don't have to do all the climbing:
//  - a cloud lift at the bottom of Mount Olympus's spiral cloud stair, up to the temple island (and back down),
//  - a rune lift at the World Tree's door, up to the platform at the top where the dragon egg's nest is.
// Nothing in the world changes: each lift is a glowing pad you stand near and press E (or tap Use).
import * as THREE from 'three';
import { rand } from './util.js';

const tv = new THREE.Vector3();
const RIDE_T = 2.6;

export class Lifts {
  constructor(g) {
    this.g = g; this.list = []; this.ride = null; this.t = 0; this.meshes = []; this.sparkT = 0;
    const w = g.world; const fl = (x, y, z) => { const f = w.floorBelow(x, y, z, 16); return f > 0 ? f : y; };
    // pick the spot (from a few candidates) furthest from anyone you can talk to, so pressing E rides the lift and nothing else
    const npcs = g.rangers ? g.rangers.list.map((r) => r.home || r.pos) : [];
    const best = (cands, yProbe, want) => { let pick = null, ps = -1e9; for (const [x, z] of cands) { const y = fl(x, yProbe, z); if (want !== undefined && Math.abs(y - want) > 1.5) continue; const dn = npcs.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.z - z)), 99); const sc = Math.min(dn, 8); if (sc > ps) { ps = sc; pick = { x, y, z }; } } return pick; };
    const O = w.olympus;
    if (O && O.stair) {
      const S = O.stair; let dx = O.x - S.x, dz = O.z - S.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const around = (cx, cz, r0, r1, a0, spread) => { const out = []; for (let r = r0; r <= r1; r += 0.8) for (let a = -spread; a <= spread; a += 0.2) out.push([cx + Math.cos(a0 + a) * r, cz + Math.sin(a0 + a) * r]); return out; };
      const away = Math.atan2(-dz, -dx), toward = Math.atan2(dz, dx);
      const bottom = best(around(S.x, S.z, 3.8, 4.6, away, 1.2), S.y0 + 3, S.y0); const top = best(around(S.x, S.z, 8.5, 10.5, toward, 0.5), S.y1 + 4, S.y1 + 1);
      if (bottom && top) this.list.push({ id: 'olympus', name: 'cloud lift', icon: '☁️', col: [1.6, 1.8, 2.2], up: 'Ride the cloud lift up to Olympus', down: 'Ride the cloud lift down', bottom, top });
    }
    const T = w.worldTree;
    if (T && T.door) {
      const doorD = Math.hypot(T.door.x - T.x, T.door.z - T.z); const c = [];
      for (let r = doorD + 2.2; r <= doorD + 5.5; r += 0.8) for (let a = -0.5; a <= 0.5; a += 0.1) c.push([T.x + Math.cos(T.doorA + a) * r, T.z + Math.sin(T.doorA + a) * r]);
      const bottom = best(c, T.y + 3, T.y);
      const ct = []; for (let a = 0; a < Math.PI * 2; a += 0.25) for (const r of [5.2, 6]) ct.push([T.x + Math.cos(T.doorA + a) * r, T.z + Math.sin(T.doorA + a) * r]);
      const N = T.nest; const top = best(N ? ct.filter(([x, z]) => Math.hypot(x - N.x, z - N.z) > 4.5) : ct, T.plat + 3, T.plat);
      if (bottom && top) this.list.push({ id: 'tree', name: 'rune lift', icon: '✨', col: [0.6, 2.2, 2.0], up: 'Ride the rune lift up the World Tree', down: 'Ride the rune lift down', bottom, top });
    }
    // a soft glowing pad at each end so you can spot them
    const geo = new THREE.CircleGeometry(1.15, 28); geo.rotateX(-Math.PI / 2);
    for (const L of this.list) for (const end of [L.bottom, L.top]) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(L.col[0], L.col[1], L.col[2]), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.position.set(end.x, end.y + 0.04, end.z); m.renderOrder = 4; g.scene.add(m); this.meshes.push(m); end.mesh = m;
    }
    this.geo = geo;
  }
  // which lift end you are standing near
  near(P) { for (const L of this.list) for (const [end, dir] of [[L.bottom, 'up'], [L.top, 'down']]) if (Math.hypot(end.x - P.x, end.z - P.z) < 2.6 && Math.abs(end.y - P.y) < 2.5) return { L, dir }; return null; }
  prompt(P) { if (this.ride) return []; const n = this.near(P); return n ? [['E', `${n.L.icon} ${n.dir === 'up' ? n.L.up : n.L.down}`]] : []; }
  interact(P) { const n = this.near(P); if (!n || this.ride) return false; this.start(n.L, n.dir); return true; }
  start(L, dir) {
    const g = this.g, P = g.player; if (g.riding) return;
    const from = P.pos.clone(), to = dir === 'up' ? L.top : L.bottom;
    this.ride = { L, dir, from, to: new THREE.Vector3(to.x, to.y + 0.05, to.z), t: 0, flashed: false };
    g.audio.sfx('whoosh'); g.audio.sfx('shrine'); g.vfx.burst('sparkle', tv.set(from.x, from.y + 0.5, from.z), 30);
    // the player stays put while the lift carries them (you can still look around)
    P.ride = (dt) => this.step(dt);
    if (g.pets) for (const p of g.pets.list) if (p.with && p.root.visible) p.happyT = 2;
  }
  step(dt) {
    const g = this.g, P = g.player, R = this.ride; if (!R) { P.ride = null; return; }
    R.t += dt; const k = R.t / RIDE_T;
    // rise out of sight in a swirl of sparkles, a magic flash, then float gently down onto the other end
    if (k < 0.45) { const u = k / 0.45; P.pos.set(R.from.x, R.from.y + u * u * 3.2, R.from.z); }
    else { if (!R.flashed) { R.flashed = true; g.post && g.post.flash && g.post.flash(0.8); g.audio.sfx('whoosh'); } const u = Math.min(1, (k - 0.45) / 0.55); P.pos.set(R.to.x, R.to.y + (1 - u) * (1 - u) * 3.2, R.to.z); }
    P.vel.set(0, 0, 0); P.onGround = false; P.camInit = R.flashed && k < 0.5 ? false : P.camInit;
    this.sparkT -= dt; if (this.sparkT <= 0) { this.sparkT = 0.05; const c = R.L.col; for (let i = 0; i < 3; i++) g.vfx.glow.add(P.pos.x + rand(-0.7, 0.7), P.pos.y + rand(0, 1.8), P.pos.z + rand(-0.7, 0.7), 0, rand(-1, 1), 0, rand(0.5, 0.9), rand(0.12, 0.22), c[0], c[1], c[2], 0, 1); }
    if (k >= 1) this.finish();
  }
  finish() {
    const g = this.g, P = g.player, R = this.ride; this.ride = null; P.ride = null; P.pos.copy(R.to); P.vel.set(0, 0, 0); P.camInit = false;
    g.vfx.burst('success', tv.set(R.to.x, R.to.y + 0.6, R.to.z), 30, { speed: 0.5 }); g.audio.sfx('pickup');
    if (g.pets) for (const p of g.pets.list) if (p.with && p.place) p.place();
    g.respawnCompanion && g.respawnCompanion();
    if (R.dir === 'up') g.ui.toast(R.L.id === 'tree' ? 'Whoosh! You\'re at the top of the World Tree. Look for the dragon\'s nest!' : 'Whoosh! Welcome to Olympus, home of the gods!', 'good');
  }
  update(dt) {
    this.t += dt; const g = this.g;
    for (const m of this.meshes) { m.material.opacity = 0.38 + Math.sin(this.t * 2.4) * 0.16; m.rotation.y += dt * 0.6; }
    // little sparkles rising from the pads near you
    const P = g.player.pos;
    for (const L of this.list) for (const end of [L.bottom, L.top]) {
      if (Math.hypot(end.x - P.x, end.z - P.z) > 40 || Math.random() > dt * 10) continue;
      const c = L.col; const a = rand(0, 6.28), r = rand(0.2, 1.1); g.vfx.glow.add(end.x + Math.cos(a) * r, end.y + 0.1, end.z + Math.sin(a) * r, 0, rand(0.6, 1.4), 0, rand(0.8, 1.4), rand(0.08, 0.16), c[0], c[1], c[2], -0.2, 0.5);
    }
  }
  clear() {
    const g = this.g; if (this.ride) { this.ride = null; g.player.ride = null; }
    for (const m of this.meshes) { g.scene.remove(m); m.material.dispose(); } this.meshes = []; if (this.geo) this.geo.dispose();
  }
}
