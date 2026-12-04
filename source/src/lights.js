// Warm local lights: the nearest torches, lanterns, lamps and lava pools light up their surroundings at night.
// A fixed pool of point lights (so shaders never recompile) is moved to the closest glowing blocks a few times a second.
import * as THREE from 'three';
import { B } from './blocks.js';

const SRC = new Map([
  [B.TORCH, { c: 0xffa040, i: 3.2, d: 9, f: 1 }], [B.LANTERN, { c: 0xffc070, i: 3.0, d: 10, f: 0.35 }], [B.LAVA, { c: 0xff6a20, i: 2.2, d: 10, f: 0.6, spread: 3 }],
  [B.LAMP_CYAN, { c: 0x6af0ff, i: 2.8, d: 10, f: 0 }], [B.LAMP_PINK, { c: 0xff7ad8, i: 2.8, d: 10, f: 0 }], [B.LAMP_GREEN, { c: 0x8aff7a, i: 2.8, d: 10, f: 0 }], [B.LAMP_GOLD, { c: 0xffd060, i: 2.8, d: 10, f: 0 }],
  [B.MAGMA_ROCK, { c: 0xff5a1a, i: 0.9, d: 6, f: 0.4, spread: 4 }], [B.CRYSTAL, { c: 0xb08aff, i: 1.8, d: 7, f: 0.15, spread: 2 }], [B.STAR, { c: 0xffe080, i: 2.4, d: 9, f: 0.1 }],
  [B.FIRE_FLOWER, { c: 0xff8a30, i: 1.2, d: 5, f: 0.5, spread: 2 }], [B.GLOWSHROOM, { c: 0x6affe8, i: 1.0, d: 5, f: 0.1, spread: 2 }],
]);
export class LocalLights {
  constructor(scene) { this.scene = scene; this.pool = []; this.n = 0; this.t = 0; this.scanT = 0; this.found = []; this.extras = new Map(); this.flashes = []; }
  // moving lights (Hera's Light Rune, muzzle flashes, explosions) borrow the last few lights of the pool
  setExtra(id, x, y, z, c, i, d) { let e = this.extras.get(id); if (!e) { e = {}; this.extras.set(id, e); } e.x = x; e.y = y; e.z = z; e.c = c; e.i = i; e.d = d; }
  clearExtra(id) { this.extras.delete(id); }
  flash(x, y, z, c, i, d, dur) { if (this.flashes.length > 3) this.flashes.shift(); this.flashes.push({ x, y, z, c, i, d, t: dur, dur }); }
  setCount(n) {
    if (n === this.n) return; this.n = n;
    for (const L of this.pool) this.scene.remove(L); this.pool = [];
    for (let i = 0; i < n; i++) { const L = new THREE.PointLight(0xffa040, 0, 9, 2); L.castShadow = false; L.userData = { want: 0, cur: 0, base: 0, f: 0, ph: Math.random() * 10 }; this.scene.add(L); this.pool.push(L); }
  }
  scan(world, P) {
    const R = 16, out = []; const px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
    for (let x = px - R; x <= px + R; x++) for (let z = pz - R; z <= pz + R; z++) {
      const dxz = (x - px) ** 2 + (z - pz) ** 2; if (dxz > R * R) continue;
      for (let y = py - 6; y <= py + 8; y++) {
        const b = world.get(x, y, z); const s = SRC.get(b); if (!s) continue;
        if (s.spread && ((x + y * 3 + z * 7) % s.spread) !== 0) continue; // only some of the cells in a big glowing patch
        out.push({ x: x + 0.5, y: y + (b === B.LAVA ? 1.1 : 0.6), z: z + 0.5, s, d: dxz + (y - py) ** 2 });
      }
    }
    out.sort((a, b) => a.d - b.d);
    // keep lights at least a few blocks apart so one lava lake doesn't take them all
    const pick = []; for (const o of out) { if (pick.length >= this.n) break; if (pick.every((q) => (q.x - o.x) ** 2 + (q.z - o.z) ** 2 + (q.y - o.y) ** 2 > 16)) pick.push(o); }
    this.found = pick;
  }
  update(dt, world, P, night) {
    if (!this.n) return; this.t += dt; this.scanT -= dt;
    if (this.scanT <= 0) { this.scanT = 0.45; this.scan(world, P); this.pool.forEach((L, i) => { const o = this.found[i]; if (o) { L.position.set(o.x, o.y, o.z); L.color.setHex(o.s.c); L.distance = o.s.d; L.userData.base = o.s.i; L.userData.f = o.s.f; L.userData.want = 1; } else L.userData.want = 0; }); }
    const amb = 0.35 + 0.65 * night; // they still show by day, just much softer
    for (let k = this.flashes.length - 1; k >= 0; k--) { const f = this.flashes[k]; f.t -= dt; if (f.t <= 0) this.flashes.splice(k, 1); }
    const dyn = [...this.extras.values(), ...this.flashes.map((f) => ({ x: f.x, y: f.y, z: f.z, c: f.c, i: f.i * (f.t / f.dur) / Math.max(0.35, amb), d: f.d }))].slice(0, Math.max(0, this.n - 1));
    const first = this.n - dyn.length;
    for (let k = 0; k < this.pool.length; k++) {
      const L = this.pool[k]; if (k < first) continue; const e = dyn[k - first];
      L.position.set(e.x, e.y, e.z); L.color.setHex(e.c); L.distance = e.d; L.intensity = e.i * amb; L.visible = L.intensity > 0.01; L.userData.cur = 0; L.userData.want = 1;
    }
    for (let k = 0; k < first; k++) {
      const L = this.pool[k];
      const u = L.userData; u.cur += (u.want - u.cur) * Math.min(1, dt * 4);
      const fl = u.f ? 1 - u.f * 0.25 * (0.5 + 0.5 * Math.sin(this.t * 9.1 + u.ph) * Math.sin(this.t * 5.3 + u.ph * 2.1)) : 1;
      L.intensity = u.base * u.cur * amb * fl; L.visible = L.intensity > 0.01;
    }
  }
}
