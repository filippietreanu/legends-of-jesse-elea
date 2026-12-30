// What grows and lies about on the ground close to you: blades of grass that bend in the wind and make way for your feet, clover, tiny flowers,
// fallen leaves under trees, pebbles, shells on the beach, embers in the ash. None of it is a block, nobody can bump into it, and nothing of it is
// saved: it follows from the ground, always the same way. It is made in patches of 16 × 16 blocks around the camera and sinks into the ground further away.
import * as THREE from 'three';
import { B, IS_CROSS, IS_OPAQUE, isLeaves } from './blocks.js';
import { Geo } from './mesher.js';
import { TEX_INDEX } from './textures.js';
import { W, D, H } from './world.js';
import { hash3 } from './util.js';
import { shared } from './look.js';

const C = 16, NX = Math.ceil(W / C), NZ = Math.ceil(D / C), LIT = [255, 0, 0, 0], geo = new Geo(8192), TALL = 0.62; // TALL: the height that counts as 1 in the vertices
// a soft map of where the grass is long, where clover grows and so on
const soft = (x, z, s, k) => { const u = x / s, v = z / s, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g), h = (i, j) => hash3(a + i, k, b + j, 5); return (h(0, 0) * (1 - p) + h(1, 0) * p) * (1 - q) + (h(0, 1) * (1 - p) + h(1, 1) * p) * q; };
const PETALS = [[255, 255, 250], [255, 226, 70], [196, 150, 255], [255, 170, 200], [140, 190, 255]].map((c) => c.map((v) => Math.round(Math.pow(v / 255, 2.2) * 255)));
const DRY = [[150, 84, 30], [176, 120, 40], [120, 62, 28], [98, 90, 36]].map((c) => c.map((v) => Math.round(Math.pow(v / 255, 2.2) * 255)));

export class Cover {
  constructor(world, scene, mat) { this.world = world; this.mat = mat; this.root = new THREE.Group(); scene.add(this.root); this.cells = new Map(); this.r = 0; this.n = 0; this.list = []; this.t = 0; }
  // how far it reaches, and how thick it grows (0: none)
  set(r, n) { if (r === this.r && n === this.n) return; this.r = r; this.n = n; shared.uCover.value = Math.max(1, r); this.clear(); }
  clear() { for (const c of this.cells.values()) this.drop(c); this.cells.clear(); }
  drop(c) { if (c.m) { this.root.remove(c.m); c.m.geometry.dispose(); c.m = null; } }
  touch(x, z) { for (const [a, b] of [[x, z], [x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]]) { const c = this.cells.get(Math.floor(a / C) * NZ + Math.floor(b / C)); if (c) c.old = true; } }
  box(x0, z0, x1, z1) { for (const c of this.cells.values()) if (c.x * C <= x1 && c.x * C + C >= x0 && c.z * C <= z1 && c.z * C + C >= z0) c.old = true; }
  update(cam, foot) {
    if (foot) shared.uFoot.value.set(foot.x, foot.y, foot.z); if (!this.r) return; const R = this.r + 12, cx = Math.floor(cam.x / C), cz = Math.floor(cam.z / C), q = Math.ceil(R / C); let best = null, bd = 1e9;
    for (const [k, c] of this.cells) { const d = Math.hypot(c.x * C + 8 - cam.x, c.z * C + 8 - cam.z); if (d > R + 26) { this.drop(c); this.cells.delete(k); } else if (c.m) c.m.visible = d < R + 4 && Math.abs(cam.y - c.y) < 70; }
    for (let x = cx - q; x <= cx + q; x++) for (let z = cz - q; z <= cz + q; z++) { if (x < 0 || z < 0 || x >= NX || z >= NZ) continue; const d = Math.hypot(x * C + 8 - cam.x, z * C + 8 - cam.z); if (d > R + 4) continue; const c = this.cells.get(x * NZ + z); if (c && !c.old) continue; const p = c ? d - 30 : d; if (p < bd) { bd = p; best = [x, z, c]; } }
    if (best) this.build(...best);
  }
  build(cx, cz, c) {
    if (!c) { c = { x: cx, z: cz, m: null, y: 40 }; this.cells.set(cx * NZ + cz, c); } c.old = false; const w = this.world, d = w.data, L = w.light.L, G = geo; G.n = G.ni = 0; let top = 0;
    for (let lx = 0; lx < C; lx++) for (let lz = 0; lz < C; lz++) { const x = cx * C + lx, z = cz * C + lz; if (x >= W || z >= D) continue; const o = (x * D + z) * H; let y = H - 2, roof = 99, seen = 0; for (; y > 0 && seen < 3; y--) { const b = d[o + y]; if (b === B.AIR) continue; if (isLeaves(b)) { roof = y; continue; } if (!IS_OPAQUE[b]) continue; const a = d[o + y + 1]; if (a !== B.AIR && !IS_CROSS[a]) continue; seen++; top = Math.max(top, y); const q = L[o + y + 1]; LIT[0] = (q & 15) * 17; LIT[1] = ((q >> 4) & 15) * 17; LIT[2] = ((q >> 8) & 15) * 17; LIT[3] = (q >> 12) * 17; this.ground(G, b, a, x, y, z, lx, lz, roof - y < 12); } }
    this.drop(c); c.y = top; if (!G.n) return; const g = new THREE.BufferGeometry(), at = (n, A, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(A.slice(0, G.n * k), k, norm)); at('position', G.pos, 3, false); at('normal', G.nor, 3, true); at('uv', G.uv, 2, true); at('aTint', G.tint, 4, true); at('aInfo', G.info, 4, true); at('aLight', G.light, 4, true); g.setIndex(new THREE.BufferAttribute(G.n > 65535 ? G.index.slice(0, G.ni) : new Uint16Array(G.index.subarray(0, G.ni)), 1)); g.computeBoundingSphere(); c.tris = G.ni / 3;
    const m = c.m = new THREE.Mesh(g, this.mat); m.position.set(cx * C, 0, cz * C); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = true; m.castShadow = false; m.userData.cover = true; this.root.add(m);
  }
  ground(G, b, a, x, y, z, lx, lz, shade) {
    const h = (k) => hash3(x * 7 + k, y, z * 5 - k, 311), w = this.world, q3 = (x * D + z) * 3, gt = w.grassTint, Y = y + 1;
    if (b === B.GRASS) {
      const long = soft(x, z, 7, 1), clover = soft(x, z, 9, 2), n = Math.max(1, Math.round(this.n * (0.55 + long * 0.9))), low = a !== B.AIR ? 0.7 : 1;
      for (let k = 0; k < n; k++) { const ux = lx + h(k * 9 + 1), uz = lz + h(k * 9 + 2), s = (0.13 + 0.26 * long * long + 0.12 * h(k * 9 + 3)) * low, blades = this.n > 1.5 ? 5 : 4; for (let j = 0; j < blades; j++) { const f = h(k * 31 + j * 7 + 4) * 6.283, l = s * (0.7 + 0.6 * h(k * 31 + j * 7 + 5)), out = 0.05 + 0.16 * h(k * 31 + j * 7 + 6), t = 0.86 + 0.28 * h(k * 31 + j * 7 + 3), dry = h(k + 40 + j) > 0.9 ? 40 : 0; this.blade(G, ux + Math.cos(f) * 0.05, Y, uz + Math.sin(f) * 0.05, f, l, out * (0.5 + l * 2), 0.028 + 0.02 * h(j + 50), Math.min(255, gt[q3] * t * 1.12 + dry), Math.min(255, gt[q3 + 1] * t * 1.12 + dry * 0.6), Math.min(255, gt[q3 + 2] * t)); } }
      if (clover > 0.62 && h(60) < 0.45) { const f = h(61) * 6.283, P = PETALS[Math.floor(soft(x, z, 23, 3) * 4.99)], l = 0.16 + h(62) * 0.2, ux = lx + 0.2 + h(63) * 0.6, uz = lz + 0.2 + h(64) * 0.6; this.blade(G, ux, Y, uz, f, l, 0.02, 0.02, gt[q3] * 0.8, gt[q3 + 1] * 0.8, gt[q3 + 2] * 0.8); this.flake(G, ux, Y + l, uz, f, 0.052, P, l, 0.35); this.flake(G, ux, Y + l + 0.004, uz, f + 0.785, 0.052, P, l, 0.35); this.flake(G, ux, Y + l + 0.012, uz, f, 0.018, PETALS[1], l, 0.1); }
      if (shade && h(70) < 0.5) for (let k = 0; k < 2; k++) this.flake(G, lx + h(71 + k), Y + 0.03 + h(75 + k) * 0.05, lz + h(73 + k), h(77 + k) * 6.283, 0.07 + h(79 + k) * 0.05, h(81 + k) < 0.35 ? [gt[q3] * 0.8, gt[q3 + 1] * 0.7, gt[q3 + 2] * 0.5] : DRY[Math.floor(h(83 + k) * 4)], 0, 0.5);
    } else if (b === B.DIRT || b === B.GRAVEL || b === B.STONE || b === B.MOSSY_COBBLE || b === B.GRANITE || b === B.LIMESTONE || b === B.BASALT) { if (h(1) < 0.24) this.pebble(G, lx + 0.15 + h(2) * 0.7, Y, lz + 0.15 + h(3) * 0.7, 0.05 + h(4) * 0.08, h(5) * 6.28, 90 + h(6) * 70, 1, 0.97, 0.92); if ((b === B.DIRT || b === B.STONE) && h(7) < 0.16 && LIT[0] > 180) for (let j = 0; j < 4; j++) this.blade(G, lx + h(8) + 0.04 * j, Y, lz + h(9), h(10 + j) * 6.28, 0.1 + 0.12 * h(14 + j), 0.05, 0.026, gt[q3] * 0.9, gt[q3 + 1] * 0.85, gt[q3 + 2] * 0.8); }
    else if (b === B.SAND) { const r = h(1); if (r < 0.1) this.pebble(G, lx + 0.2 + h(2) * 0.6, Y, lz + 0.2 + h(3) * 0.6, 0.035 + h(4) * 0.05, h(5) * 6.28, 130 + h(6) * 80, 1, 0.95, 0.86); else if (r < 0.14 && y < 33) this.flake(G, lx + h(2), Y + 0.018, lz + h(3), h(4) * 6.28, 0.07, [225, 150 + h(5) * 60, 130 + h(5) * 60], 0, 0.8); }
    else if (b === B.ASH || b === B.MAGMA_ROCK) { const r = h(1); if (r < 0.2) this.pebble(G, lx + 0.2 + h(2) * 0.6, Y, lz + 0.2 + h(3) * 0.6, 0.05 + h(4) * 0.07, h(5) * 6.28, 26 + h(6) * 20, 1, 0.95, 0.95); }
    else if (b === B.SNOW_GRASS && h(1) < 0.5) for (let j = 0; j < 3; j++) this.blade(G, lx + h(2) + 0.05 * j, Y, lz + h(3), h(4 + j) * 6.28, 0.1 + 0.14 * h(8 + j), 0.05, 0.024, 120, 128, 92);
    else if (b === B.MUD && h(1) < 0.3) for (let j = 0; j < 4; j++) this.blade(G, lx + h(2) + 0.04 * j, Y, lz + h(3), h(4 + j) * 6.28, 0.18 + 0.2 * h(8 + j), 0.06, 0.028, gt[q3] * 0.7, gt[q3 + 1] * 0.8, gt[q3 + 2] * 0.5);
  }
  // one blade: broad at the bottom, a point at the top, leaning over a little
  blade(G, x, y, z, f, l, out, wd, r, g, b) { const c = Math.cos(f), s = Math.sin(f), px = -s * wd, pz = c * wd, L = TEX_INDEX.grass_top, k = Math.min(255, (l / TALL) * 255), mx = x + c * out * 0.35, mz = z + s * out * 0.35, my = y + l * 0.6, km = k * 0.6; G.ensure(5, 9); const n0 = G.n; G.v(x - px, y - 0.02, z - pz, 0, 127, 0, 90, 20, r * 0.62, g * 0.62, b * 0.62, 150, 0, 0, L, 104, LIT); G.v(x + px, y - 0.02, z + pz, 0, 127, 0, 150, 20, r * 0.62, g * 0.62, b * 0.62, 150, 0, 0, L, 104, LIT); G.v(mx + px * 0.78, my, mz + pz * 0.78, 0, 127, 0, 150, 130, r * 0.95, g * 0.95, b * 0.95, 220, km, 0, L, 104, LIT); G.v(mx - px * 0.78, my, mz - pz * 0.78, 0, 127, 0, 90, 130, r * 0.95, g * 0.95, b * 0.95, 220, km, 0, L, 104, LIT); G.v(x + c * out, y + l, z + s * out, 0, 127, 0, 120, 235, Math.min(255, r * 1.22), Math.min(255, g * 1.18), Math.min(255, b * 1.05), 255, k, 0, L, 104, LIT); const I = G.index; let i = G.ni; for (const q of [0, 1, 2, 0, 2, 3, 3, 2, 4]) I[i++] = n0 + q; G.ni = i; }
  // a small flat thing: a petal, a fallen leaf, a shell
  flake(G, x, y, z, f, r, col, l, tilt) { const c = Math.cos(f) * r, s = Math.sin(f) * r, L = TEX_INDEX.grass_top, k = Math.min(255, (l / TALL) * 255), t = r * tilt * 0.6; G.ensure(4, 6); for (const [a, b, u, v] of [[1, 0, 200, 128], [0, 0.72, 128, 200], [-1, 0, 56, 128], [0, -0.72, 128, 56]]) G.v(x + a * c - b * s, y + (a > 0 ? t : 0), z + a * s + b * c, 0, 127, 0, u, v, col[0], col[1], col[2], 245, k, 0, L, 104, LIT); G.quad(false); }
  pebble(G, x, y, z, r, f, t, a, b, c) { const L = TEX_INDEX.stone, N = 5, R = t * a, U = t * b, B2 = t * c, px = [], pz = []; for (let k = 0; k < N; k++) { const p = f + (k / N) * 6.283, q = r * (0.8 + 0.4 * ((k * 0.37 + f) % 1)); px.push(x + Math.cos(p) * q); pz.push(z + Math.sin(p) * q); } const tx = x + Math.cos(f) * r * 0.2, tz = z + Math.sin(f) * r * 0.2; for (let k = 0; k < N; k++) { const q = (k + 1) % N, m = f + ((k + 0.5) / N) * 6.283, nx = Math.cos(m) * 88, nz = Math.sin(m) * 88; G.ensure(3, 3); const n0 = G.n; G.v(px[k], y - 0.01, pz[k], nx, 60, nz, 20, 20, R * 0.8, U * 0.8, B2 * 0.8, 170, 0, 0, L, 104, LIT); G.v(tx, y + r * 0.72, tz, nx * 0.4, 118, nz * 0.4, 128, 200, Math.min(255, R * 1.15), Math.min(255, U * 1.15), Math.min(255, B2 * 1.15), 255, 0, 0, L, 104, LIT); G.v(px[q], y - 0.01, pz[q], nx, 60, nz, 230, 20, R * 0.8, U * 0.8, B2 * 0.8, 170, 0, 0, L, 104, LIT); const I = G.index; I[G.ni++] = n0; I[G.ni++] = n0 + 1; I[G.ni++] = n0 + 2; } }
  dispose() { this.clear(); if (this.root.parent) this.root.parent.remove(this.root); }
}
