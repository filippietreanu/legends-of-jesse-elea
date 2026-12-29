// The block textures, painted in one calm palette: every natural and built block uses a few close tones, shapes are made of small
// clusters rather than single noisy dots, joints are soft instead of black, and each painter also leaves a relief (t.h) so that
// light and shadow fall over stones, boards and bark. All of it is original, made from noise that repeats without a seam.
import { clamp, shade } from './util.js';
const S = 16;
// smooth noise that wraps round the tile: fx × fy cells
export function noise(t, fx, fy = fx) { const g = []; for (let i = 0; i < fx * fy; i++) g.push(t.rnd()); return (x, y) => { const u = (x / S) * fx, v = (y / S) * fy; const x0 = Math.floor(u), y0 = Math.floor(v); let a = u - x0, b = v - y0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (i, j) => g[(((j % fy) + fy) % fy) * fx + (((i % fx) + fx) % fx)]; return (G(x0, y0) * (1 - a) + G(x0 + 1, y0) * a) * (1 - b) + (G(x0, y0 + 1) * (1 - a) + G(x0 + 1, y0 + 1) * a) * b; }; }
export const relief = (t, f) => { t.h = t.h || new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.h[y * S + x] = f(x, y); };
export const each = (f) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) f(x, y); };
export const pick = (pal, v) => pal[clamp(Math.floor(v * pal.length), 0, pal.length - 1)];
// spread noise values evenly over 0…1, so every tone of a palette gets its share
export function even(f) { const v = []; each((x, y) => v.push(f(x, y))); const s = [...v].sort((a, b) => a - b), at = new Map(); s.forEach((q, i) => at.set(q, i / (s.length - 1))); return (x, y) => at.get(v[y * S + x]); }
const wrap = (d) => (d > 8 ? d - 16 : d < -8 ? d + 16 : d);

const SOIL = [0x6a4b34, 0x74533a, 0x7d5b40, 0x856246, 0x8d6a4d];
export function soil(t) { const a = noise(t, 8), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.55 + b(x, y) * 0.6); each((x, y) => t.set(x, y, pick(SOIL, v(x, y)))); for (let i = 0; i < 5; i++) { const x = t.ri(16), y = t.ri(16); t.set(x, y, 0xa08a72); t.set((x + 1) % 16, y, 0x94806a); } relief(t, (x, y) => v(x, y) * 0.32); }
const ROCK = [0x75787b, 0x7d8083, 0x84878a, 0x8b8e90, 0x929597];
// layered rock: tones run a little sideways, like stone that settled in beds
export function rock(t, pal = ROCK, fx = 3, fy = 7) { const a = noise(t, fx, fy), b = noise(t, 8, 12), c = noise(t, 16), v = even((x, y) => a(x, y) * 0.75 + b(x, y) * 0.4 + c(x, y) * 0.22); each((x, y) => t.set(x, y, pick(pal, v(x, y)))); relief(t, (x, y) => v(x, y) * 0.34); return v; }
export function stones(t, pal, joint, n = 8, round = 1.2) {
  const pts = []; for (let k = 0; pts.length < n && k < 400; k++) { const p = [t.rnd() * 16, t.rnd() * 16, pal[t.ri(pal.length)], 0.95 + t.rnd() * 0.1]; if (pts.every((q) => Math.hypot(wrap(q[0] - p[0]), wrap(q[1] - p[1])) > 16 / Math.sqrt(n) * 0.78)) pts.push(p); } const g = noise(t, 16);
  t.h = new Float32Array(256); each((x, y) => { let d1 = 1e9, d2 = 1e9, c = null, ax = 0, ay = 0; for (const p of pts) { const dx = wrap(x + 0.5 - p[0]), dy = wrap(y + 0.5 - p[1]), d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; c = p; ax = dx; ay = dy; } else if (d < d2) d2 = d; } const e = d2 - d1; if (e < round) { t.set(x, y, shade(joint, 0.95 + g(x, y) * 0.1)); t.h[y * S + x] = 0; } else { t.set(x, y, shade(c[2], c[3] * (1.03 - (ax + ay) * 0.013 + (g(x, y) - 0.5) * 0.07))); t.h[y * S + x] = Math.min(0.62, 0.3 + e * 0.09); } });
}
// dressed stone laid in courses of different height, each block a little different
const COURSES = [[0, 5, [5, 13]], [5, 5, [1, 9]], [10, 6, [6, 15]]];
export function ashlar(t, pal, joint, courses = COURSES) { const g = noise(t, 16), b = noise(t, 6, 8); t.h = new Float32Array(256); each((x, y) => { const [y0, hh, js] = courses.find(([a, h]) => y >= a && y < a + h); const j = y === y0 + hh - 1 || js.includes(x); let k = 0; for (const q of js) if (x > q) k++; k %= js.length; const c = pal[(k * 3 + y0) % pal.length]; if (j) { t.set(x, y, shade(joint, 0.96 + g(x, y) * 0.08)); return; } const top = y === y0 || js.includes((x + 15) % 16); t.set(x, y, shade(c, (top ? 1.045 : 0.985) + (g(x, y) - 0.5) * 0.045 + (b(x, y) - 0.5) * 0.07)); t.h[y * S + x] = 0.46 + (g(x, y) - 0.5) * 0.06; }); }
export function moss(t, n = 0.6) { const a = noise(t, 5), b = noise(t, 16); each((x, y) => { const low = t.h ? 0.16 * (t.h[y * S + x] < 0.1 ? 1 : 0) : 0; const v = a(x, y) * 0.75 + b(x, y) * 0.35 + low; if (v > n) { t.set(x, y, [0x55703a, 0x607d41, 0x6b894a, 0x4b6434][Math.floor(b(x, y) * 3.99)]); if (t.h) t.h[y * S + x] += 0.08; } }); }
export function boards(t, base, gap, light = 1) { const g = noise(t, 4, 16), h = noise(t, 16); t.h = new Float32Array(256); for (let p = 0; p < 4; p++) { const f = 0.955 + ((p * 5 + 2) % 4) * 0.028, j = (p * 7 + 3) % 16, off = t.ri(16); for (let y = p * 4; y < p * 4 + 4; y++) for (let x = 0; x < S; x++) { const last = y === p * 4 + 3; if (last || x === j) { t.set(x, y, shade(gap, last ? 0.97 + h(x, y) * 0.06 : 1.12)); t.h[y * S + x] = last ? 0 : 0.1; continue; } const grain = g(x + off, y + p * 3); t.set(x, y, shade(base, f + (grain - 0.5) * 0.13 * light + (y === p * 4 ? 0.035 : 0) + (h(x, y) - 0.5) * 0.03)); t.h[y * S + x] = 0.34 + (grain - 0.5) * 0.1; } } }
export function bark(t, pal, wide = 5) { const a = noise(t, wide, 2), b = noise(t, 16, 5), c = noise(t, 16), v = even((x, y) => a(x, y) * 0.6 + b(x, y) * 0.65 + c(x, y) * 0.18); each((x, y) => t.set(x, y, pick(pal, v(x, y)))); relief(t, (x, y) => v(x, y) * 0.6); return v; }
export function rings(t, a, b, rim) { const g = noise(t, 8), h = noise(t, 16); t.h = new Float32Array(256); each((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5) * 0.9 + Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) * 0.18 + g(x, y) * 0.9; if (d > 7.9) { t.set(x, y, shade(rim, 0.94 + h(x, y) * 0.12)); t.h[y * S + x] = 0.42; return; } const r = Math.sin(d * 2.1); t.set(x, y, shade(r > 0.1 ? a : b, 0.985 + h(x, y) * 0.03)); t.h[y * S + x] = 0.26 + r * 0.05; }); }
// leaves: overlapping little clusters, lighter where they catch the sky, with gaps between them
export function foliage(t, tones, holes, size = 1) {
  const g = noise(t, 16), depth = new Float32Array(256); t.h = new Float32Array(256); for (let k = 0; k < 46; k++) { const cx = t.rnd() * 16, cy = t.rnd() * 16, r = (1.1 + t.rnd() * 1.1) * size, lift = k / 46; each((x, y) => { const dx = wrap(x + 0.5 - cx), dy = wrap(y + 0.5 - cy); if (dx * dx + dy * dy * 1.3 < r * r) { const i = y * S + x; depth[i] = 0.25 + lift * 0.6 - (dx + dy) * 0.035; } }); }
  const v = even((x, y) => depth[y * S + x] + (g(x, y) - 0.5) * 0.14); each((x, y) => { const q = v(x, y); if (q < holes) { t.set(x, y, 0, 0); return; } const c = pick(tones, (q - holes) / (1 - holes)); if (c > 255 || t.col) t.set(x, y, c); else t.grey(x, y, c); t.h[y * S + x] = q * 0.5; });
}
const TUFT = (t, n, tones, h0, h1, spread = 0.4) => { t.clear(); for (let i = 0; i < n; i++) { let x = 0.5 + ((i + 0.5) * 15) / n + (t.rnd() - 0.5) * 1.6; const h = h0 + t.rnd() * (h1 - h0), lean = (t.rnd() - 0.5) * spread; for (let k = 0; k < h; k++) { const y = 15 - k, q = k / h; t.grey(Math.round(x), y, tones[0] + (tones[1] - tones[0]) * q); if (q < 0.4) t.grey(Math.round(x) + (i % 2 ? 1 : -1), y, tones[0] + 6); x += lean * (0.4 + q); } } };

export function repaint(gens) {
  // ---- ground
  gens.dirt = (t) => soil(t);
  gens.grass_top = (t) => { const a = noise(t, 6), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.5 + b(x, y) * 0.7); each((x, y) => t.grey(x, y, pick([172, 182, 191, 199, 207], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.26); };
  gens.grass_side = (t) => { soil(t); const a = noise(t, 8, 1), b = noise(t, 16); each((x, y) => t.setA(x, y, 0)); for (let x = 0; x < S; x++) { const len = 3 + Math.round(a(x, 0) * 2.2 + (b(x, 3) - 0.5) * 1.6); for (let y = 0; y < len; y++) { t.grey(x, y, 200 - y * 7 + (b(x, y) - 0.5) * 22, 255); t.h[y * S + x] = 0.46; } } };
  gens.farmland = (t) => { soil(t); each((x, y) => { const f = y % 4; t.set(x, y, shade(t.get(x, y), [0.86, 0.66, 0.6, 0.78][f])); t.h[y * S + x] = [0.5, 0.24, 0.08, 0.34][f] + t.h[y * S + x] * 0.3; }); };
  gens.stone = (t) => rock(t);
  gens.sand = (t) => { const a = noise(t, 3, 5), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.5 + b(x, y) * 0.6 + Math.sin((y + a(x, y) * 3) * 0.785) * 0.1); each((x, y) => t.set(x, y, pick([0xd0bf8f, 0xd6c597, 0xdbcb9e, 0xe0d1a6], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.16); };
  gens.gravel = (t) => stones(t, [0x7f7c78, 0x8d8985, 0x9b9691, 0x74716d, 0x88807a], 0x66625e, 22, 0.55);
  gens.snow = (t) => { const a = noise(t, 4), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.7 + b(x, y) * 0.4); each((x, y) => t.set(x, y, pick([0xdde5ef, 0xe3eaf3, 0xe9eff6, 0xeef3f9], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.2); };
  gens.snow_side = (t) => { soil(t); const a = noise(t, 6, 1), b = noise(t, 16); for (let x = 0; x < S; x++) { const len = 4 + Math.round(a(x, 0) * 2.4 + (b(x, 5) - 0.5) * 1.4); for (let y = 0; y < len; y++) { t.set(x, y, y === len - 1 ? 0xcfdae8 : [0xe6edf5, 0xecf1f8, 0xe0e8f1][Math.floor(b(x, y) * 2.99)]); t.h[y * S + x] = 0.6; } } };
  gens.ice = (t) => { const a = noise(t, 4), b = noise(t, 9); each((x, y) => t.set(x, y, shade(0x9cc4e4, 0.94 + a(x, y) * 0.1 + b(x, y) * 0.04))); for (let k = 0; k < 3; k++) { let x = t.ri(16), y = t.ri(16); for (let i = 0; i < 7; i++) { t.set(x & 15, y & 15, i % 3 === 1 ? 0xcfe6f6 : 0xbedcf1); x++; if (t.rnd() < 0.6) y++; } } relief(t, (x, y) => a(x, y) * 0.06); };
  gens.glacier = (t) => { const a = noise(t, 3, 6), b = noise(t, 12); each((x, y) => t.set(x, y, shade(0x79b4dc, 0.92 + a(x, y) * 0.15 + (b(x, y) - 0.5) * 0.05))); for (let k = 0; k < 2; k++) { let x = t.ri(16), y = t.ri(16); for (let i = 0; i < 9; i++) { t.set(x & 15, y & 15, 0xb9dcf2); x++; if (t.rnd() < 0.35) y++; } } relief(t, (x, y) => a(x, y) * 0.16); };
  gens.clay = (t) => { const a = noise(t, 5), b = noise(t, 16); each((x, y) => t.set(x, y, shade(0xac6a4c, 0.96 + a(x, y) * 0.05 + (b(x, y) - 0.5) * 0.05))); relief(t, (x, y) => b(x, y) * 0.08); };
  gens.mud = (t) => { const a = noise(t, 5), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.7 + b(x, y) * 0.35); each((x, y) => t.set(x, y, pick([0x3f2f24, 0x47362a, 0x4f3d2f, 0x584536], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.3); };
  gens.ash = (t) => { const a = noise(t, 5), b = noise(t, 16), v = even((x, y) => a(x, y) * 0.6 + b(x, y) * 0.5); each((x, y) => t.set(x, y, pick([0x6f6c6b, 0x787573, 0x817e7c, 0x8a8785], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.22); };
  gens.bedrock = (t) => rock(t, [0x2b2c30, 0x35363a, 0x3f4045, 0x4a4b50], 4, 5);
  // ---- stone
  gens.cobble = (t) => stones(t, [0x82868a, 0x8c9093, 0x95999b, 0x7a7e82], 0x5e6165, 9, 1.05);
  gens.mossy_cobble = (t) => { stones(t, [0x7f8386, 0x898d8f, 0x929698], 0x595d5e, 9, 1.05); moss(t, 0.66); };
  gens.stone_bricks = (t) => ashlar(t, [0x8a8d90, 0x83868a, 0x909396], 0x6a6d71);
  gens.mossy_bricks = (t) => { ashlar(t, [0x868a8b, 0x7f8385, 0x8c9091], 0x646867); moss(t, 0.68); };
  gens.dark_brick = (t) => ashlar(t, [0x3a3547, 0x342f41, 0x413b4e], 0x25212e);
  gens.granite = (t) => { const v = rock(t, [0x94695c, 0x9d7264, 0xa67b6c, 0xaf8475], 4, 5); each((x, y) => { if (t.rnd() < 0.08) t.set(x, y, v(x, y) > 0.5 ? 0xc2a093 : 0x7c5448); }); };
  gens.marble = (t) => { const a = noise(t, 4), b = noise(t, 10); each((x, y) => { const w = Math.abs(Math.sin((x + y * 0.55) * 0.3927 + a(x, y) * 4.2)); t.set(x, y, shade(w < 0.13 ? 0xc4c3c8 : w < 0.26 ? 0xd6d5d8 : 0xe4e2df, 0.985 + b(x, y) * 0.03)); }); relief(t, () => 0.2); };
  gens.basalt = (t) => bark(t, [0x3e4046, 0x46484f, 0x4e5057, 0x56585f], 4);
  gens.basalt_top = (t) => stones(t, [0x4a4c53, 0x51535a, 0x565860], 0x34363b, 7, 0.9);
  gens.obsidian = (t) => { const a = noise(t, 4), b = noise(t, 9), v = even((x, y) => a(x, y) * 0.6 + b(x, y) * 0.5); each((x, y) => t.set(x, y, pick([0x15121d, 0x1b1726, 0x231d32, 0x2e2542], v(x, y)))); relief(t, (x, y) => v(x, y) * 0.12); };
  gens.sandstone = (t) => { const a = noise(t, 3, 16), b = noise(t, 16); each((x, y) => { const band = [1.04, 1.03, 1.0, 0.93, 1.0, 0.99, 1.01, 0.985, 1.0, 1.01, 0.98, 0.995, 0.92, 0.985, 0.98, 0.95][y]; t.set(x, y, shade(0xd6c594, band + (a(x, y) - 0.5) * 0.05 + (b(x, y) - 0.5) * 0.025)); }); relief(t, (x, y) => (y === 3 || y === 12 ? 0.06 : 0.3) + a(x, y) * 0.1); };
  gens.sandstone_top = (t) => { const a = noise(t, 5), b = noise(t, 16); each((x, y) => t.set(x, y, shade(0xdacb9c, 0.965 + a(x, y) * 0.05 + (b(x, y) - 0.5) * 0.03))); relief(t, (x, y) => a(x, y) * 0.1); };
  gens.sandstone_brick = (t) => ashlar(t, [0xd3c08e, 0xccb986, 0xdac897], 0xb19d6d);
  gens.pyramid_stone = (t) => { const g = noise(t, 16), b = noise(t, 5); t.h = new Float32Array(256); each((x, y) => { const row = y >> 3, off = row ? 8 : 0; const seam = y % 8 === 7 || (x + off) % 16 === 15; t.set(x, y, seam ? shade(0xb79c68, 0.97 + g(x, y) * 0.06) : shade(row ? 0xdcc48e : 0xe2cb96, (y % 8 === 0 ? 1.03 : 0.98) + (b(x, y) - 0.5) * 0.06 + (g(x, y) - 0.5) * 0.03)); t.h[y * S + x] = seam ? 0 : 0.42; }); };
  gens.mud_brick = (t) => ashlar(t, [0xa9896a, 0xa28263, 0xb09172], 0x7f6349, [[0, 4, [7, 15]], [4, 4, [3, 11]], [8, 4, [7, 15]], [12, 4, [3, 11]]]);
  gens.bricks = (t) => ashlar(t, [0x9a5b49, 0x93543f, 0xa26450], 0xb0a497, [[0, 4, [7, 15]], [4, 4, [3, 11]], [8, 4, [7, 15]], [12, 4, [3, 11]]]);
  gens.magma_rock = (t) => { const v = rock(t, [0x2c2523, 0x342c29, 0x3d3430, 0x463c37], 4, 5), a = noise(t, 4); each((x, y) => { t.setA(x, y, 0); const w = Math.abs(a(x, y) - 0.5); if (w < 0.045) { t.set(x, y, w < 0.018 ? 0xffb03a : 0xe85c18, 255); t.h[y * S + x] = 0; } }); void v; };
  gens.snow_brick = (t) => ashlar(t, [0xe6edf5, 0xdfe7f0, 0xecf1f8], 0xbccbdc, [[0, 5, [5, 13]], [5, 5, [1, 9]], [10, 6, [6, 15]]]);
  gens.ice_brick = (t) => ashlar(t, [0x9fd0ec, 0x96c8e6, 0xa9d8f1], 0xd3ecf9);
  // ---- wood
  gens.oak_log = (t) => bark(t, [0x4f3c2a, 0x5b4632, 0x67503a, 0x735b43, 0x7d654b]);
  gens.oak_log_top = (t) => rings(t, 0xab8b5e, 0x9c7c51, 0x5f4933);
  gens.birch_log = (t) => { const a = noise(t, 5, 8), b = noise(t, 16); each((x, y) => t.set(x, y, shade(0xdbd7ce, 0.95 + a(x, y) * 0.08 + (b(x, y) - 0.5) * 0.04))); relief(t, (x, y) => 0.3 + a(x, y) * 0.1); for (let i = 0; i < 6; i++) { const x = t.ri(16), y = (i * 3 + t.ri(2)) % 16, l = 2 + t.ri(4); for (let k = 0; k < l; k++) { t.set((x + k) & 15, y, k === 0 || k === l - 1 ? 0x8b867e : 0x4b4843); t.h[y * S + ((x + k) & 15)] = 0.12; } } };
  gens.birch_log_top = (t) => rings(t, 0xcdbd97, 0xbfae87, 0xd6d2c9);
  gens.cherry_log = (t) => { bark(t, [0x4a3531, 0x563f3a, 0x624a44, 0x6e554e], 4); for (let i = 0; i < 5; i++) { const x = t.ri(14), y = t.ri(16); t.set(x, y, 0x866a61); t.set(x + 1, y, 0x866a61); } };
  gens.cherry_log_top = (t) => rings(t, 0xb8876b, 0xa8775c, 0x4c3631);
  gens.pine_log = (t) => bark(t, [0x382a1f, 0x433326, 0x4e3c2d, 0x594635]);
  gens.jungle_log = (t) => { bark(t, [0x463725, 0x51402c, 0x5d4b35, 0x68553d]); const a = noise(t, 4, 3); each((x, y) => { if (a(x, y) > 0.72) t.set(x, y, [0x4f6b38, 0x5a7841, 0x46602f][(x + y) % 3]); }); };
  gens.jungle_log_top = (t) => rings(t, 0xa1835b, 0x91744d, 0x4a3b28);
  gens.palm_log = (t) => { const a = noise(t, 8, 4), b = noise(t, 16); t.h = new Float32Array(256); each((x, y) => { const f = y & 3; t.set(x, y, shade(0x94774f, [0.72, 1.06, 1.0, 0.9][f] + (a(x, y) - 0.5) * 0.12 + (b(x, y) - 0.5) * 0.05)); t.h[y * S + x] = [0, 0.6, 0.45, 0.25][f]; }); };
  gens.palm_log_top = (t) => rings(t, 0xb0915f, 0xa28352, 0x7a5f3c);
  gens.charred_log = (t) => { bark(t, [0x17130f, 0x1e1915, 0x26201b, 0x2f2822]); for (let i = 0; i < 4; i++) t.set(t.ri(16), t.ri(16), 0xc2561c); };
  gens.planks = (t) => boards(t, 0xb08c5b, 0x87673f);
  gens.dark_planks = (t) => boards(t, 0x604938, 0x3f2e23);
  gens.dock_plank = (t) => { boards(t, 0x97886f, 0x635744, 1.3); for (let p = 0; p < 4; p++) for (const x of [1, 14]) t.set(x, p * 4 + 1, 0x5d5548); };
  gens.thatch = (t) => { const a = noise(t, 16, 3), b = noise(t, 16); t.h = new Float32Array(256); each((x, y) => { const f = y % 5; t.set(x, y, shade(0xc2a35c, [1.04, 1.02, 0.98, 0.93, 0.74][f] + (a(x, y) - 0.5) * 0.24 + (b(x, y) - 0.5) * 0.06)); t.h[y * S + x] = [0.6, 0.5, 0.4, 0.3, 0][f] + a(x, y) * 0.14; }); };
  gens.canvas = (t) => { const a = noise(t, 8); each((x, y) => t.set(x, y, shade(0xe2d9c3, 0.96 + ((x + y) & 1) * 0.03 + a(x, y) * 0.03))); relief(t, (x, y) => ((x + y) & 1) * 0.12); };
  // ---- leaves (grey ones take the colour of the place they grow in)
  gens.leaves = (t) => foliage(t, [118, 142, 163, 181, 198, 214], 0.085);
  gens.pine_leaves = (t) => foliage(t, [108, 130, 150, 168, 186], 0.08, 0.8);
  gens.jungle_leaves = (t) => foliage(t, [112, 138, 162, 184, 204, 218], 0.05, 1.3);
  gens.cherry_leaves = (t) => { t.col = 1; foliage(t, [0xc98aa0, 0xd99bb0, 0xe6adc0, 0xefbdcd, 0xf6cfdb, 0xfbe2ea], 0.006); };
  gens.elder_leaves = (t) => { t.col = 1; foliage(t, [0x2c5a28, 0x356b2f, 0x407c38, 0x4d8c43, 0x629f52], 0.06); };
  gens.ember_leaves = (t) => { t.col = 1; foliage(t, [0x7a2614, 0x9c3517, 0xbd4a1c, 0xd66426, 0xe98838], 0.07); each((x, y) => { if (t.alpha(x, y) && t.rnd() < 0.09) t.set(x, y, 0xffc04a, 255); else if (t.alpha(x, y)) t.setA(x, y, 200); }); };
  gens.snowy_pine = (t) => { t.col = 1; foliage(t, [0x35563f, 0x3e614a, 0x486b54, 0x52755e], 0.05, 0.9); const a = noise(t, 5), b = noise(t, 16); each((x, y) => { if (!t.alpha(x, y)) return; const v = a(x, y) * 0.7 + b(x, y) * 0.35 + (y < 5 ? 0.42 - y * 0.05 : 0); if (v > 0.58) t.set(x, y, [0xccd9e6, 0xdbe5ef, 0xe8eff6][Math.min(2, Math.floor((v - 0.58) * 9))]); }); };
  gens.tall_grass = (t) => TUFT(t, 9, [138, 214], 6, 14, 0.5);
  gens.cactus = (t) => { const b = noise(t, 16); t.h = new Float32Array(256); each((x, y) => { const f = x & 3; t.set(x, y, shade([0x3c7440, 0x4a8649, 0x427d44, 0x2f6235][f], 0.97 + b(x, y) * 0.06)); t.h[y * S + x] = [0.4, 0.6, 0.45, 0][f]; if (f === 1 && y % 5 === 2) t.set(x, y, 0xcfd8b0); }); };
  gens.cactus_top = (t) => { const b = noise(t, 16); each((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); t.set(x, y, shade(d > 6.5 ? 0x2f6235 : Math.floor(d) % 2 ? 0x427d44 : 0x4d8a4c, 0.97 + b(x, y) * 0.06)); }); };
  // ---- made things
  gens.polished_marble = (t) => { const a = noise(t, 4); each((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15, w = Math.abs(Math.sin((x - y * 0.6) * 0.3927 + a(x, y) * 3.6)); t.set(x, y, e ? 0xcfcdd0 : shade(w < 0.14 ? 0xd4d2d6 : 0xebe9e5, 1)); }); relief(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? 0.1 : 0.3)); };
  gens.polished_granite = (t) => { const b = noise(t, 16), a = noise(t, 6); each((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15; t.set(x, y, shade(e ? 0x83594c : 0xa97b6b, 0.96 + a(x, y) * 0.05 + (b(x, y) - 0.5) * 0.08)); }); relief(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? 0.1 : 0.3)); };
  const metal = (t, c) => { const a = noise(t, 2, 16); t.h = new Float32Array(256); each((x, y) => { const e = x === 0 || y === 0 || x === 15 || y === 15, seam = y === 7 || y === 8; t.set(x, y, shade(c, e ? 0.82 : seam && y === 8 ? 1.06 : seam ? 0.86 : 0.98 + (a(x, y) - 0.5) * 0.06)); t.h[y * S + x] = e || y === 7 ? 0.05 : 0.4; }); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) { t.set(x, y, shade(c, 1.12)); t.h[y * S + x] = 0.7; } };
  gens.copper_block = (t) => metal(t, 0xc8835a); gens.iron_block = (t) => metal(t, 0xc4c6ca);
  gens.gold_block = (t) => { const a = noise(t, 3, 12); t.h = new Float32Array(256); each((x, y) => { const m = Math.min(x, y, 15 - x, 15 - y); t.set(x, y, shade(0xe6b548, m === 0 ? 0.8 : m === 1 ? 1.08 : m === 2 ? 0.95 : 1.0 + (a(x, y) - 0.5) * 0.05), 0); t.h[y * S + x] = [0.05, 0.5, 0.3, 0.42][Math.min(3, m)]; }); };
  for (const [k, c] of Object.entries({ white: 0xe6e5df, red: 0xb8423c, orange: 0xd2833c, yellow: 0xdcbf52, green: 0x62a053, cyan: 0x4fa9b0, blue: 0x4460b8, purple: 0x8055b0, pink: 0xd78fae, black: 0x303039 })) gens['cloth_' + k] = (t) => { const a = noise(t, 8); each((x, y) => t.set(x, y, shade(c, 0.95 + (((x >> 1) + (y >> 1)) & 1) * 0.045 + a(x, y) * 0.05))); relief(t, (x, y) => (((x >> 1) + (y >> 1)) & 1) * 0.14); };
  // clear glass: a thin pale frame and a few soft streaks, so that you can really look through it
  gens.glass = (t) => { t.clear(); each((x, y) => { if (x === 0 || y === 0 || x === 15 || y === 15) t.set(x, y, (x + y) % 5 ? 0xb9cdd6 : 0xcfdfe6); }); for (const [x, y] of [[3, 5], [4, 4], [5, 3], [11, 12], [12, 11]]) t.set(x, y, 0xdfeef4); };
}
