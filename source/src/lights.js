// Lights that move or come and go: a torch in your hand, Hera's Light Rune, dragon fire, bangs and flashes. The four that matter
// most are given to every shader. (Torches, lanterns, lava and glowing plants light the island through the light map in light.js.)
// For the ray traced level this also keeps a list of the lamps nearby, so that each of them throws real shadows.
import * as THREE from 'three';
import { B } from './blocks.js';
import { GLOW, lampPower } from './light.js';
import { W, D, H } from './world.js';
import { shared } from './look.js';

const LAMP = new Set([B.TORCH, B.LANTERN, B.STAR, B.LAMP_CYAN, B.LAMP_PINK, B.LAMP_GREEN, B.LAMP_GOLD, B.CRYSTAL, B.LIGHTS, B.GLOWSHROOM, B.FIRE_FLOWER, B.FROSTBLOOM]);
const SPREAD = new Map([[B.CRYSTAL, 2], [B.LIGHTS, 5], [B.GLOWSHROOM, 2], [B.FIRE_FLOWER, 2], [B.FROSTBLOOM, 2]]); // only some of the cells in a big glowing patch
const FLICKER = new Set([B.TORCH, B.FIRE_FLOWER]);
export const addLamp = (id, spread) => { LAMP.add(id); if (spread) SPREAD.set(id, spread); };
const _c = new THREE.Color();
const hue = (g) => { const v = [lampPower((g >> 4) & 15), lampPower((g >> 8) & 15), lampPower(g >> 12)]; return v; };
export class LocalLights {
  constructor() { this.t = 0; this.scanT = 0; this.found = []; this.extras = new Map(); this.flashes = []; this.tracer = null; this.list = []; }
  setExtra(id, x, y, z, c, i, d) { let e = this.extras.get(id); if (!e) { e = {}; this.extras.set(id, e); } e.x = x; e.y = y; e.z = z; e.c = c; e.i = i; e.d = d; }
  clearExtra(id) { this.extras.delete(id); }
  flash(x, y, z, c, i, d, dur) { if (this.flashes.length > 5) this.flashes.shift(); this.flashes.push({ x, y, z, c, i, d, t: dur, dur }); }
  // glowing blocks near P, nearest first
  scan(world, P) {
    const R = 24, out = [], px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z), data = world.data;
    for (let x = Math.max(0, px - R); x <= Math.min(W - 1, px + R); x++) for (let z = Math.max(0, pz - R); z <= Math.min(D - 1, pz + R); z++) {
      const dxz = (x - px) ** 2 + (z - pz) ** 2; if (dxz > R * R) continue; const base = (x * D + z) * H;
      for (let y = Math.max(0, py - 14), y1 = Math.min(H - 1, py + 16); y <= y1; y++) { const b = data[base + y]; if (!GLOW[b] || !LAMP.has(b)) continue; const s = SPREAD.get(b); if (s && (x + y * 3 + z * 7) % s) continue; const g = GLOW[b]; out.push({ x: x + 0.5, y: y + (b === B.TORCH ? 0.72 : 0.5), z: z + 0.5, r: Math.max((g >> 4) & 15, (g >> 8) & 15, g >> 12) + 0.5, b, c: hue(g), d: dxz + (y - py) ** 2, ph: (x * 7 + z * 13) % 10 }); }
    }
    if (world.light) for (const [i, g] of world.light.virtual) { const y = i % H, c = (i - y) / H, z = c % D, x = (c - z) / D, d = (x - px) ** 2 + (z - pz) ** 2 + (y - py) ** 2; if (d < R * R) out.push({ x: x + 0.5, y: y + 0.6, z: z + 0.5, r: Math.max((g >> 4) & 15, (g >> 8) & 15, g >> 12) + 0.5, b: B.TORCH, c: hue(g), d, ph: (x * 7 + z * 13) % 10 }); }
    out.sort((a, b) => a.d - b.d); this.found = out.slice(0, 13);
  }
  update(dt, world, P) {
    this.t += dt; for (let k = this.flashes.length - 1; k >= 0; k--) { const f = this.flashes[k]; f.t -= dt; if (f.t <= 0) this.flashes.splice(k, 1); }
    const dyn = []; for (const e of this.extras.values()) dyn.push({ x: e.x, y: e.y, z: e.z, c: e.c, i: e.i * 0.42, d: e.d }); for (const f of this.flashes) dyn.push({ x: f.x, y: f.y, z: f.z, c: f.c, i: f.i * (f.t / f.dur) * 0.5, d: f.d });
    const near = (e) => (e.i * e.d) / (6 + Math.hypot(e.x - P.x, e.y - P.y, e.z - P.z)); dyn.sort((a, b) => near(b) - near(a)); const n = Math.min(4, dyn.length); shared.uDynN.value = n;
    for (let k = 0; k < n; k++) { const e = dyn[k]; shared.uDynPos.value[k].set(e.x, e.y, e.z, Math.max(1, e.d)); shared.uDynCol.value[k].copy(_c.setHex(e.c)).multiplyScalar(e.i); }
    if (!this.tracer) return; this.scanT -= dt; if (this.scanT <= 0) { this.scanT = 0.35; this.scan(world, P); }
    this.list.length = 0; for (const o of this.found) { const f = FLICKER.has(o.b) ? 0.92 + 0.08 * Math.sin(this.t * 9.1 + o.ph) * Math.sin(this.t * 5.3 + o.ph * 2.1) : 1; const k = 1.6 * f; this.list.push({ x: o.x, y: o.y, z: o.z, r: o.r, c: [o.c[0] * k, o.c[1] * k, o.c[2] * k] }); } this.tracer.setLamps(this.list);
  }
}
