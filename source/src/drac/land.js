// The land of Transylvania: heights first, then rock and soil, then trees and flowers. (Buildings are in castle.js, village.js and park.js.)
import { Simplex } from '../noise.js';
import { mulberry32, clamp, lerp, smoothstep } from '../util.js';
import { RIDGE, CASTLE, LAKE, RIVER, VILLAGE, PARK, FIELD, RUNWAY, BALLOONS, SHEEPFOLD, CAMP, ROADS } from './plan.js';

const W = 384, D = 384, SEA = 30;
// how far (x, z) is from a line through points; also where along it (segment i, fraction t)
export function toLine(P, x, z, out) {
  let best = 1e9, bi = 0, bt = 0; for (let i = 0; i < P.length - 1; i++) { const ax = P[i][0], az = P[i][1], bx = P[i + 1][0] - ax, bz = P[i + 1][1] - az; const l = bx * bx + bz * bz || 1; let t = ((x - ax) * bx + (z - az) * bz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; bt = t; } }
  out.d = Math.sqrt(best); out.i = bi; out.t = bt; return out;
}
// a smooth curve through the points (Catmull–Rom), as many short pieces: used for rivers and roads so that they bend nicely
export function curve(P, n = 6) {
  const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(P[P.length - 1].slice()); return o;
}
// how far outside a rounded rectangle (below 0: inside)
const box = (q, x, z, p = 5) => (Math.pow(Math.pow(Math.abs(x - q.x) / q.hw, p) + Math.pow(Math.abs(z - q.z) / q.hd, p), 1 / p) - 1) * Math.min(q.hw, q.hd);
// small hills, so that the low land is never flat: x, z, radius, height
const KNOLLS = [[112, 196, 22, 8], [136, 188, 16, 5], [214, 168, 18, 5], [110, 312, 22, 7], [142, 330, 18, 5], [206, 336, 20, 6], [58, 306, 16, 5], [226, 288, 12, 3], [330, 314, 20, 7], [306, 170, 22, 5], [248, 170, 14, 4], [36, 250, 12, 5], [170, 214, 12, 3]];

export function heights(seed) {
  const r = mulberry32(seed ^ 0x7a11), n1 = new Simplex(r), n2 = new Simplex(r), n3 = new Simplex(r); const N = W * D, h = new Float32Array(N), coast = new Float32Array(N), river = new Float32Array(N).fill(99), road = new Float32Array(N).fill(99), roadY = new Float32Array(N), rock = new Float32Array(N);
  const RV = curve(RIVER, 5), RD = ROADS.map((q) => ({ w: q.w, p: curve(q.p, 6) })), o = {}, q = {};
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const i = x * D + z; const big = n1.noise2(x * 0.011, z * 0.011), mid = n1.noise2(x * 0.032 + 40, z * 0.032), fine = n2.noise2(x * 0.085, z * 0.085);
    // the shape of the island
    const ex = (x - 194) / 176, ez = (z - 192) / 178; let c = 1 - Math.pow(Math.pow(Math.abs(ex), 2.5) + Math.pow(Math.abs(ez), 2.5), 1 / 2.5) + big * 0.07 + mid * 0.03 - 0.11 * Math.exp(-((x - 206) ** 2 + (z - 366) ** 2) / 420) - 0.07 * Math.exp(-((x - 366) ** 2 + (z - 292) ** 2) / 500) - 0.06 * Math.exp(-((x - 18) ** 2 + (z - 232) ** 2) / 420); c = Math.max(c, 0.075 - Math.hypot(x - 336, z - 352) * 0.0085); coast[i] = c; // (two bays, a cove, and a little treasure island in the south-east)
    let y = c < 0 ? SEA - 1.5 - Math.min(15, -c * 105) + mid * 1.2 : SEA - 1.5 + smoothstep(0, 0.09, c) * 5.2 + smoothstep(0.05, 0.4, c) * 3.6 + (big * 2.2 + mid * 1.1) * smoothstep(0.04, 0.2, c);
    // the Carpathians: one long ridge with peaks, rough and creased
    toLine(RIDGE, x, z, o); const a = RIDGE[o.i], b = RIDGE[o.i + 1], ph = lerp(a[2], b[2], o.t), pw = lerp(a[3], b[3], o.t); const crease = 1 - Math.abs(n3.noise2(x * 0.028 + 9, z * 0.028)), saw = 1 - Math.abs(n3.noise2(x * 0.06, z * 0.06 + 70));
    const between = Math.sin(o.t * Math.PI) * 7, k = clamp(1 - o.d / (pw * (1 + big * 0.16)), 0, 1); let m = (ph - between - SEA - 4) * Math.pow(k, 1.12); m += (crease * 11 + saw * 4 - 9) * Math.min(1, k * 2.2) * smoothstep(0, 0.12, k); m *= smoothstep(-0.015, 0.075, c); if (m > 0) { y = Math.max(y, y * 0.35 + 0.65 * (SEA + 4) + m); rock[i] = smoothstep(9, 24, m); }
    // foothills between the river and the ridge
    if (z < 150) { const f = smoothstep(150, 118, z) * smoothstep(0.05, 0.2, c); y = Math.max(y, lerp(y, 47 + smoothstep(128, 78, z) * 12 + mid * 2.4 + fine * 0.8, f)); }
    if (z > 150) for (const [kx, kz, kr, kh] of KNOLLS) { const d = Math.hypot(x - kx, z - kz) / kr; if (d < 1) y += kh * (1 - smoothstep(0, 1, d)) * smoothstep(0.03, 0.14, c); }
    y += fine * 0.35 * smoothstep(0.03, 0.12, c); h[i] = y;
  }
  const flat = (test, y, apron, bump = 0) => { for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) { const e = test(x, z); if (e > apron) continue; const i = x * D + z, k = e <= 0 ? 1 : 1 - smoothstep(0, apron, e); h[i] = lerp(h[i], y + (bump ? n2.noise2(x * 0.05, z * 0.05) * bump : 0), k); if (e <= 0) rock[i] = 0; } };
  // the bowl of the mountain lake, with a rim all round so that the water stays in
  for (let x = LAKE.x - 48; x <= LAKE.x + 48; x++) for (let z = LAKE.z - 40; z <= LAKE.z + 40; z++) { const i = x * D + z, e = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) + n2.noise2(x * 0.06, z * 0.06) * 0.07; if (e < 1) { h[i] = LAKE.y - 1 - LAKE.bed * Math.pow(1 - e, 0.7); rock[i] = 0.4; } else if (e < 1.7) { const k = smoothstep(1, 1.7, e); h[i] = lerp(LAKE.y + 1.2 + (e - 1) * 6, Math.max(h[i], LAKE.y - 6), k); } }
  // the castle rock: flat on top, sheer on three sides
  for (let x = CASTLE.x - 60; x <= CASTLE.x + 60; x++) for (let z = CASTLE.z - 52; z <= CASTLE.z + 52; z++) { if (x < 1 || z < 1) continue; const i = x * D + z, e = box(CASTLE, x, z, 3.2) + n2.noise2(x * 0.07, z * 0.07) * 2.2 + n1.noise2(x * 0.16, z * 0.16) * 0.9 - 2.5; const back = smoothstep(CASTLE.z - 24, CASTLE.z - 40, z), east = smoothstep(CASTLE.x + 26, CASTLE.x + 36, x); if (e <= 0) h[i] = CASTLE.y; else { const drop = Math.pow(clamp(e / 9, 0, 1), 0.55) * 21 * (1 - back) * (1 - east * 0.72); const t = CASTLE.y - drop, k = 1 - smoothstep(9, 22, e); h[i] = lerp(h[i], lerp(t, Math.max(h[i], CASTLE.y - 2), back), k); rock[i] = Math.max(rock[i], k * (1 - back * 0.5)); } }
  // the river cuts down through everything
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const i = x * D + z; toLine(RV, x, z, o); if (o.d > 34) continue; const a = RV[o.i], b = RV[o.i + 1]; const hw = lerp(a[2], b[2], o.t) + n2.noise2(x * 0.11, z * 0.11) * 0.7, gw = lerp(a[3], b[3], o.t), st = lerp(a[4], b[4], o.t); river[i] = o.d - hw; const e = o.d - hw; if (coast[i] < -0.02) continue;
    if (e < 0) h[i] = Math.min(h[i], SEA - 1.2 - 2.4 * clamp(-e / 2.5, 0, 1)); else if (e < gw) { const t = e / gw, up = h[i] - SEA - 0.6; const cliff = up <= 0 ? 0 : Math.pow(t, 0.42) * 0.86 + 0.14 * smoothstep(0, 1, t), soft = smoothstep(0, 1, t); h[i] = Math.min(h[i], SEA + 0.6 + up * lerp(soft, cliff, st)); if (st > 0.5 && up > 7) rock[i] = Math.max(rock[i], 1 - t * 0.7); }
  }
  // flat ground for people
  flat((x, z) => Math.hypot(x - CAMP.x, z - CAMP.z) - 12, CAMP.y - 1, 16); flat((x, z) => box(VILLAGE, x, z), VILLAGE.y, 12, 0.3); flat((x, z) => box(PARK, x, z), PARK.y, 12); flat((x, z) => box(FIELD, x, z), FIELD.y, 10, 0.5); flat((x, z) => box(RUNWAY, x, z), RUNWAY.y, 9); flat((x, z) => Math.hypot(x - BALLOONS.x, z - BALLOONS.z) - BALLOONS.r, BALLOONS.y, 9, 0.4); flat((x, z) => Math.hypot(x - SHEEPFOLD.x, z - SHEEPFOLD.z) - SHEEPFOLD.r, SHEEPFOLD.y, 9, 0.6);
  // the roads lie smoothly in the hillsides
  for (const R of RD) { let x0 = 999, x1 = 0, z0 = 999, z1 = 0; for (const p of R.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } for (let x = Math.max(1, Math.floor(x0) - 9); x <= Math.min(W - 2, x1 + 9); x++) for (let z = Math.max(1, Math.floor(z0) - 9); z <= Math.min(D - 2, z1 + 9); z++) { toLine(R.p, x, z, q); const e = q.d - R.w - 0.3; if (e > 6) continue; const i = x * D + z; if (river[i] < 1) continue; const y = lerp(R.p[q.i][2], R.p[q.i + 1][2], q.t); if (e < road[i]) { road[i] = e; roadY[i] = y; } } }
  for (let i = 0; i < N; i++) if (road[i] <= 6) { const e = road[i], k = e <= 0.6 ? 1 : 1 - smoothstep(0.6, 6, e); h[i] = lerp(h[i], roadY[i], k); if (e <= 0) rock[i] = 0; }
  for (let i = 0; i < N; i++) h[i] = clamp(h[i], 3, 89);
  return { h, coast, river, road, rock, n1, n2, n3 };
}
