// Where the race tracks run: the two circuits, their rules, and how they find their place on an island. A track is a road in the air that never replaces a
// block. The first time an island loads, it looks for the best place, keeps out of the way of everything that people have built there, and writes down where
// it went and how high it runs (extras.tracks). From then on it is always the same, for friends as well, whatever is built below or beside it later.
import { Track } from './track.js';
import { B, IS_CROSS, IS_SOLID, isLeaves, isLog } from '../blocks.js';
import { W, D, H, SEA } from '../world.js';
import { clamp } from '../util.js';

const TAU = Math.PI * 2;
// ---------------------------------------------------------------- the two circuits (metres, in driving order, the first point is just behind the start)
export const LINE = {
  f1: [[-20, 64], [40, 63], [82, 58], [104, 44], [103, 26], [84, 17], [62, 21], [44, 12], [27, 20], [9, 7], [-4, -14], [7, -37], [34, -47], [66, -51], [97, -50], [116, -62], [108, -80], [84, -85], [40, -82], [-10, -80], [-54, -78], [-74, -66], [-71, -49], [-86, -35], [-100, -10], [-106, 24], [-96, 50], [-72, 62]],
  moto: [[-26, 41], [-8, 42], [30, 40], [54, 32], [62, 14], [48, 2], [26, 6], [10, -4], [18, -20], [42, -26], [58, -38], [50, -54], [26, -58], [-2, -52], [-22, -40], [-34, -52], [-54, -54], [-68, -40], [-60, -20], [-40, -10], [-34, 6], [-54, 14], [-66, 28], [-46, 40]],
};
export const RULES = {
  f1: { name: 'Lava Grand Prix', par: 1.1, w: 5.6, kerb: 0.9, laps: 3, top: 44, grip: 21, brake: 30, acc: 13, gap: 7, lane: 2.3, size: [1, 0.9], sea: 0.35, dry: 420, clear: 1.6, slope: 0.12, bank: 2.6, maxBank: 0.17, pads: [0.05, 0.3, 0.55, 0.765] },
  moto: { name: 'Pharaoh\'s Motocross', par: 1.15, w: 4.6, kerb: 0, laps: 3, top: 24, grip: 15, brake: 22, acc: 11, gap: 4, lane: 1.5, size: [1, 0.88, 0.78], sea: 0.06, dry: 700, clear: 0.7, slope: 0.3, bank: 3.4, maxBank: 0.3, dirt: true, pads: [], jumps: [[0.063, 11, 2.5, 'kick'], [0.358, 16, 2.1, 'table'], [0.484, 32, 0.85, 'waves'], [0.755, 16, 2.2, 'table']] },
};
export const turn = (pts, [cx, cz, r, s, f]) => pts.map(([x, z]) => { const a = f ? -x : x, c = Math.cos(r), n = Math.sin(r); return [cx + (a * c - z * n) * s, cz + (a * n + z * c) * s]; });
// looks over the whole island for the place where the circuit fits best: not over gyms, castles and the camp, not over high mountains, but close to land
export function pickPlace(w, kind, ground = (x, z) => w.groundAt(x, z)) {
  const L = LINE[kind], R = RULES[kind], S = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let k = 0; k < n; k++) S.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const C = w.camp || { x: W / 2, z: D / 2 }, best = [];
  // what a place costs: hills, steps, gyms, the camp, too much water. It stops counting as soon as it is worse than `most`
  const price = ([cx, cz, r, s, f], most) => {
    const c = Math.cos(r), n = Math.sin(r); let cost = (1 - s) * 60, sea = 0, last = 0; for (let i = 0; i < S.length; i++) { if (cost > most) return cost; const a = f ? -S[i][0] : S[i][0], x = Math.round(cx + (a * c - S[i][1] * n) * s), z = Math.round(cz + (a * n + S[i][1] * c) * s); if (x < 9 || z < 9 || x > W - 10 || z > D - 10) return 1e9; const g = ground(x, z), h = Math.max(0, g - SEA); if (g < SEA) sea++; cost += h * h * 0.035 + (i ? Math.min(6, Math.abs(h - last)) * 0.5 : 0); last = h; if (w.arenaAt(x, z, 7)) cost += 11; if (Math.hypot(x - C.x, z - C.z) < 26) cost += 40; }
    return cost + Math.max(0, sea / S.length - R.sea) * R.dry;
  };
  const add = (P) => { const most = best.length < 7 ? 1e8 : best[best.length - 1][0], v = price(P, most); if (v >= most) return; best.push([v, P]); best.sort((a, b) => a[0] - b[0]); if (best.length > 7) best.pop(); };
  for (const s of R.size) for (let f = 0; f < 2; f++) for (let q = 0; q < 12; q++) for (let cx = 84; cx <= W - 84; cx += 24) for (let cz = 84; cz <= D - 84; cz += 24) add([cx, cz, (q / 12) * TAU, s, f]);
  for (const step of [12, 6]) for (const [, P] of [...best]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (a || b || e) add([P[0] + a * step, P[1] + b * step, P[2] + (e * step) / 60, P[3], P[4]]);
  return best[0][1];
}

export const kindOf = (w) => (w.lava ? 'f1' : w.egypt ? 'moto' : null);
export function layTrack(w, ex, edits) {
  const kind = kindOf(w); if (!kind) return; const T = (ex.tracks = ex.tracks && typeof ex.tracks === 'object' ? ex.tracks : {}); let d = T[kind]; const R = RULES[kind]; let ground;
  if (!d || !Array.isArray(d.p)) {
    // houses and towers count as hills
    const top = new Map(); if (edits) for (let k = 0; k < edits.length; k += 2) { const b = edits[k + 1], i = edits[k], y = i % H, c = (i - y) / H; if (IS_SOLID[b] && (top.get(c) || 0) < y) top.set(c, y); } ground = (x, z) => Math.max(w.groundAt(x, z), top.get(x * D + z) || 0); d = T[kind] = { p: pickPlace(w, kind, ground).map((v) => Math.round(v * 1000) / 1000) };
  }
  const O = { ...R, pts: turn(LINE[kind], d.p), ground }; let t = new Track(w, O, d.y); if (!Array.isArray(d.y) || d.y.length !== t.n) { d.y = Array.from(t.G, (y) => Math.round(y * 20)); t = new Track(w, O, d.y); } /* (once more with the numbers that are written down: then it is the same to the centimetre for everybody) */ w.track = t; w.trackKind = kind; clearWay(w, t);
}
// trees that would stand in the road are cut down, whole ones, with everything that hangs on them. Trees below the road stay
// more: other places that have to be free, [x, z, from which height on]
export function clearWay(w, t, wide, more) {
  const way = new Map(), add = (x, z, y) => { x = Math.floor(x); z = Math.floor(z); if (x < 1 || z < 1 || x > W - 2 || z > D - 2) return; const k = x * D + z, o = way.get(k); if (o === undefined || o > y) way.set(k, y); };
  for (let i = 0; i < t.n * 2; i++) { const a = i >> 1, b = (a + (i & 1)) % t.n, s = t.S[a], yard = s < 34 || s > t.len - 46, stand = s > 8 && s < 48 || Math.abs(s - t.len * 0.5 - 12) < 22, r = t.half + (wide ? wide(s) : yard ? 10 : stand ? 8 : 1.6), X = (t.X[a] + t.X[b]) / 2, Z = (t.Z[a] + t.Z[b]) / 2; for (let l = -r; l <= r; l += 0.5) add(X - t.TZ[a] * l, Z + t.TX[a] * l, Math.min(t.Y[a], t.Y[b])); }
  for (const q of more || []) add(q[0], q[1], q[2]); const cut = [], seen = new Set(), key = (x, y, z) => (x * D + z) * H + y, touched = new Set(), leaves = new Set(); const drop = (x, y, z) => { w.setRaw(x, y, z, B.AIR); touched.add(x * D + z); };
  for (const [c, y0] of way) { const z = c % D, x = (c - z) / D; for (let y = Math.max(2, Math.floor(y0) - 1); y < Math.min(H - 1, y0 + 8); y++) { const b = w.get(x, y, z); if (isLog(b)) { const k = key(x, y, z); if (!seen.has(k)) { seen.add(k); cut.push([x, y, z]); } } else if (isLeaves(b) || IS_CROSS[b] || b === B.COBWEB || (more && b === B.STAR)) drop(x, y, z); } }
  for (let q = 0; q < cut.length && cut.length < 9000; q++) { const [x, y, z] = cut[q]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = key(x + a, y + b, z + c); if (seen.has(k) || !w.inBounds(x + a, y + b, z + c) || !isLog(w.get(x + a, y + b, z + c))) continue; seen.add(k); cut.push([x + a, y + b, z + c]); } }
  for (const [x, y, z] of cut) drop(x, y, z); for (const [x, y, z] of cut) for (let a = -4; a <= 4; a++) for (let b = -3; b <= 4; b++) for (let c = -4; c <= 4; c++) if (w.inBounds(x + a, y + b, z + c) && (isLeaves(w.get(x + a, y + b, z + c)) || (more && w.get(x + a, y + b, z + c) === B.STAR))) leaves.add(key(x + a, y + b, z + c));
  for (const k of leaves) { const y = k % H, c = (k - y) / H, z = c % D, x = (c - z) / D; let held = false; for (let a = -3; a <= 3 && !held; a++) for (let e = -3; e <= 3 && !held; e++) for (let b = -4; b <= 2; b++) if (isLog(w.get(x + a, y + b, z + e))) { held = true; break; } if (!held) drop(x, y, z); }
  // whatever still hangs in the road itself: a leaf, a lantern, a big flower
  const o = {}; for (let s = 0; s < t.len; s += 0.4) for (let l = -t.half - 0.2; l <= t.half + 0.2; l += 0.4) { t.pos(s, l, o); const x = Math.floor(o.x), z = Math.floor(o.z); for (let y = Math.floor(o.y + 0.15); y < o.y + 2.7; y++) { const b = w.get(x, y, z); if (b && b !== B.WATER) drop(x, y, z); } }
  for (const c of touched) { const z = c % D; w.recomputeColumn((c - z) / D, z); }
}
void clamp;
