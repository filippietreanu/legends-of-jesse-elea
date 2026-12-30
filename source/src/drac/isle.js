// Transylvania, put together: rock and soil, water, trees and flowers, then everything people built. Called by World.generate.
import { B, IS_CROSS, IS_SOLID, isLeaves, isLog } from '../blocks.js';
import { Simplex } from '../noise.js';
import { mulberry32, clamp, lerp, smoothstep, hash2, hash3, srgbToLin } from '../util.js';
import { heights } from './land.js';
import { Mason } from './build.js';
import { CASTLE, LAKE, VILLAGE, PARK, FIELD, RUNWAY, BALLOONS, SHEEPFOLD, CAMP, MISTY, TRAIN } from './plan.js';
import { railway, railPath } from './rails.js';
import { trackOf } from './coasters.js';
import { buildCastle } from './castle.js';
import { buildVillage } from './village.js';
import { buildPark } from './park.js';

const W = 384, D = 384, H = 96, SEA = 30;
const OCEAN = 0, BEACH = 1, MEADOW = 2, BEECH = 3, PINE = 4, MISTYW = 5, SUNFIELD = 6, PASTURE = 7, MOUNTAIN = 8, SNOW = 9, RIVERB = 10;
const SOIL = new Set([B.GRASS, B.DIRT, B.STONE, B.LIMESTONE, B.SAND, B.SNOW, B.MOSSY_COBBLE, B.GRAVEL].filter((b) => b !== undefined));
const inBox = (q, x, z, m = 0) => Math.abs(x - q.x) <= q.hw + m && Math.abs(z - q.z) <= q.hd + m;
const lin = (c) => c.map((v) => Math.round(srgbToLin(clamp(v, 0, 255)) * 255));
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------------------------------------------------------------- trees of the Carpathians
// a tall spruce: tiers of drooping branches, narrow at the top
export function spruce(w, x, y, z, r, big = 1, snowy = false) {
  const th = Math.round((9 + r() * 6) * big), L = snowy ? B.SNOWY_PINE : B.PINE_LEAVES; if (y + th + 2 >= H) return; w.trunk(x, y, z, th, B.PINE_LOG); const top = y + th; w.setLeaf(x, top, z, L); w.setLeaf(x, top + 1, z, L); const low = y + 2 + (r() < 0.4 ? 1 : 0), n = top - low;
  for (let yy = top - 1; yy >= low; yy--) { const k = (top - yy) / n, tier = (top - yy) % 3; let R = 0.75 + k * 2.5 * Math.min(1.15, big) + (tier === 0 ? 0.75 : tier === 2 ? -0.35 : 0.1); const m = Math.ceil(R); for (let dx = -m; dx <= m; dx++) for (let dz = -m; dz <= m; dz++) { const d = Math.hypot(dx, dz); if (d === 0 || d > R + 0.15) continue; if (d > R - 0.6 && r() < 0.24) continue; w.setLeaf(x + dx, yy, z + dz, L); if (tier === 0 && d > R - 0.8 && r() < 0.3) w.setLeaf(x + dx, yy - 1, z + dz, L); } }
}
// a beech: a smooth grey trunk that forks, and a wide round crown in layers
export function beech(w, x, y, z, r, leaves) {
  const th = 5 + Math.floor(r() * 4), top = y + th; if (top + 5 >= H) return; w.trunk(x, y, z, th + 1, B.BEECH_LOG); const R = 2.5 + r() * 1.3, hgt = 2.2 + r() * 1.1;
  for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r() < 0.6) { w.setRaw(x + ax, top - 1, z + az, B.BEECH_LOG); if (r() < 0.5) w.setRaw(x + ax * 2, top, z + az * 2, B.BEECH_LOG); }
  for (let dy = -2; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) { const e = (dx * dx + dz * dz) / (R * R + 0.6) + ((dy - 0.6) * (dy - 0.6)) / (hgt * hgt); if (e > 1 || (e > 0.72 && r() < 0.34) || (dy === -2 && r() < 0.45)) continue; w.setLeaf(x + dx, top + dy, z + dz, leaves); }
}
// the crooked trees of the Misty Wood: bent like a question mark, half of them bare
function crooked(w, x, y, z, r) {
  const a = Math.floor(r() * 4), [ax, az] = [[1, 0], [-1, 0], [0, 1], [0, -1]][a], n = 6 + Math.floor(r() * 4); let px = x, pz = z, py = y; const P = []; for (let k = 0; k < n; k++) { w.setRaw(px, py, pz, B.GNARLED_LOG); P.push([px, py, pz]); if (k === 1 || k === 2) { px += ax; pz += az; w.setRaw(px, py, pz, B.GNARLED_LOG); } else if (k === 5 && r() < 0.6) { px -= ax; pz -= az; w.setRaw(px, py, pz, B.GNARLED_LOG); } py++; }
  const bare = r() < 0.45; for (let q = 0; q < 4; q++) { const [bx, bz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][q]; if (r() < 0.3) continue; const l = 1 + Math.floor(r() * 2), h0 = py - 1 - Math.floor(r() * 3); for (let k = 1; k <= l; k++) w.setRaw(px + bx * k, h0 + (k > 1 ? 1 : 0), pz + bz * k, B.GNARLED_LOG); if (bare) { if (r() < 0.4) w.setLeaf(px + bx * l, h0 - 1, pz + bz * l, B.COBWEB); } }
  if (!bare) for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const d = dx * dx + dz * dz + dy * dy * 1.6; if (d > 5.2 || r() < 0.36) continue; w.setLeaf(px + dx, py + dy, pz + dz, B.PINE_LEAVES); }
}
export function haystack(M, x, y, z, big = 1) { M.disc(x, z, 1.5 + big * 0.5, y, B.HAY); M.disc(x, z, 1.5 + big * 0.5, y + 1, B.HAY); M.cone(x, z, 2 + (big > 1 ? 0 : 0), y + 2, B.ROOF_STRAW, 1); M.put(x, y + 2, z, B.HAY); M.put(x, y + 5, z, B.FENCE_WOOD); }

export async function generateDracula(w, onProgress, pause) {
  const seed = w.seed, N = W * D, data = w.data; onProgress(0.03, 'Raising the Carpathians'); await pause(); const T = heights(seed), rng = mulberry32(seed + 77); const hi = w.ground; w.land = T; const M = new Mason(w);
  for (let i = 0; i < N; i++) hi[i] = clamp(Math.floor(T.h[i]), 3, 89);
  // ---- the lake: fill the bowl up to the brim, and make sure that nothing leaks out
  const lake = new Uint8Array(N); { const lv = LAKE.y - 1, q = [[LAKE.x, LAKE.z]]; lake[LAKE.x * D + LAKE.z] = 1; while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + a, zz = z + b, i = xx * D + zz; if (lake[i]) continue; if (hi[i] >= lv) continue; if (Math.hypot((xx - LAKE.x) / LAKE.rx, (zz - LAKE.z) / LAKE.rz) > 1.35) { hi[i] = lv + 1; continue; } lake[i] = 1; q.push([xx, zz]); } } }
  // ---- where things grow
  onProgress(0.1, 'Painting meadows and woods'); await pause(); const { n1, n2 } = T, wood = (x, z) => n1.noise2(x * 0.017 + 90, z * 0.017 - 40) + n2.noise2(x * 0.05, z * 0.05) * 0.35;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const i = x * D + z, h = T.h[i]; let b; const misty = Math.hypot(x - MISTY.x, z - MISTY.z) + n2.noise2(x * 0.06, z * 0.06) * 6;
    if (T.coast[i] < 0.0 && h < SEA) b = OCEAN; else if (h < SEA || (T.river[i] < 1.5 && h < SEA + 2)) b = RIVERB; else if (h < SEA + 2.2 && T.coast[i] < 0.06) b = BEACH; else if (inBox(FIELD, x, z, 1)) b = SUNFIELD; else if (h > 73) b = SNOW; else if (h > 62 || T.rock[i] > 0.6) b = MOUNTAIN; else if (misty < MISTY.r) b = MISTYW;
    else if (z < 152) b = wood(x, z) > (h > 50 ? -0.12 : 0.02) ? PINE : h > 44 ? PASTURE : MEADOW; else if (x > 330 || x < 34) b = wood(x, z) > -0.25 ? PINE : MEADOW; else b = wood(x, z) > 0.22 ? BEECH : MEADOW; w.biome[i] = b;
    // greens: fresh in the valley, yellower up on the pastures, grey and cold in the Misty Wood
    const v = n2.noise2(x * 0.02 + 7, z * 0.02) * 0.5 + 0.5; let g = mix3([92, 158, 62], [118, 166, 70], v), f = mix3([84, 132, 52], [112, 142, 58], v); if (b === PASTURE || h > 52) { const k = smoothstep(48, 66, h) * 0.8 + (b === PASTURE ? 0.2 : 0); g = mix3(g, [146, 158, 84], k); } if (b === MISTYW) { g = [92, 112, 84]; f = [72, 92, 70]; } if (b === PINE) { g = mix3(g, [82, 132, 66], 0.6); f = [70, 112, 66]; } if (b === BEECH) g = mix3(g, [132, 138, 60], 0.45);
    const near = clamp(1 - (Math.hypot(x - CASTLE.x, (z - CASTLE.z) * 1.2) - 30) / 26, 0, 1); g = mix3(g, [98, 114, 78], near * 0.7); w.grassTint.set(lin(g), i * 3); w.foliageTint.set(lin(f), i * 3);
  }
  // ---- rock and soil
  onProgress(0.2, 'Laying rock and soil'); await pause();
  const slopeAt = (x, z) => { const h = hi[x * D + z]; let s = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = clamp(x + a, 0, W - 1), zz = clamp(z + b, 0, D - 1); s = Math.max(s, Math.abs(hi[xx * D + zz] - h)); } return s; };
  const ore = (x, y, z, depth) => { if (depth > 2) { const c = hash3(x >> 1, y >> 1, z >> 1, seed + 5); if (c < 0.014) return B.COBALT_ORE; if (c < 0.04) return B.COAL_ORE; if (c < 0.056) return B.COPPER_ORE; if (c < 0.071) return B.IRON_ORE; if (c > 0.9955) return y < 44 ? B.SUN_ORE : B.CRYSTAL; if (c > 0.993 && y < 40) return B.RUBY_ORE; if (c > 0.9905 && y < 50) return B.VERDITE_ORE; } const s = n1.noise2(x * 0.05 + y * 0.09, z * 0.05 - y * 0.07); return s > 0.6 ? B.GRANITE : s < -0.66 ? B.MARBLE : B.STONE; };
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
    const i = x * D + z, h = hi[i], b = w.biome[i], base = i * H, s = slopeAt(x, z), rocky = T.rock[i] > 0.45 || (s >= 3 && b !== BEACH && b !== OCEAN && b !== RIVERB), road = T.road[i]; data[base] = B.BEDROCK; const r1 = hash2(x, z, seed + 3), band = Math.floor(n2.noise2(x * 0.03, z * 0.03) * 3);
    for (let y = 1; y <= h; y++) {
      const depth = h - y; let k;
      if (b === OCEAN || b === RIVERB || lake[i]) k = depth === 0 ? (b === OCEAN ? (h > SEA - 6 || r1 < 0.7 ? B.SAND : B.GRAVEL) : r1 < 0.55 ? B.GRAVEL : r1 < 0.8 ? B.SAND : B.CLAY) : depth < 3 ? (b === OCEAN ? B.SAND : B.GRAVEL) : ore(x, y, z, depth);
      else if (b === BEACH) k = depth < 4 ? B.SAND : ore(x, y, z, depth);
      else if (rocky) { // pale cliffs with darker beds, and grass on every ledge
        if (depth === 0 && h > 73) k = s >= 4 ? (r1 < 0.45 ? B.LIMESTONE : B.SNOW) : B.SNOW; else if (depth === 0 && h > 67 && s < 3) k = r1 < (h - 67) / 7 ? B.SNOW : B.LIMESTONE; else if (depth === 0 && s <= 1 && h < 67) k = B.GRASS; else if (depth === 0 && s === 2 && h < 60 && r1 < 0.5) k = B.GRASS; else { const bed = (y + band + 60) % 9; k = depth > 5 ? ore(x, y, z, depth) : bed === 0 ? B.STONE : bed === 4 && hash3(x >> 1, y, z >> 1, seed) < 0.5 ? B.STONE : B.LIMESTONE; }
      } else k = depth === 0 ? (h > 73 ? B.SNOW : B.GRASS) : depth < 4 ? B.DIRT : ore(x, y, z, depth);
      data[base + y] = k;
    }
    if (road <= 0 && b !== RIVERB && b !== OCEAN) { const v = hash2(x, z, seed + 9); data[base + h] = inBox(VILLAGE, x, z) ? B.STREET : v < 0.62 ? B.GRAVEL : v < 0.84 ? B.DIRT : B.COBBLE; } else if (road < 0.9 && road > 0 && b !== RIVERB && !rocky && r1 < 0.4) data[base + h] = B.GRAVEL;
    if (lake[i]) for (let y = h + 1; y < LAKE.y; y++) data[base + y] = B.WATER; else if (h < SEA) for (let y = h + 1; y <= SEA; y++) data[base + y] = B.WATER;
  }
  // ---- the waterfall: a lip in the rim, a sheer drop, and a round pool at the foot
  { const F = LAKE.out, top = LAKE.y - 1; for (let x = F.x - 6; x <= F.x + 6; x++) for (let z = F.z + 3; z <= F.z + 12; z++) { const d = Math.hypot((x - F.x) / 6.2, (z - F.z - 7) / 5.2); if (d > 1) continue; for (let y = SEA - 3; y < 80; y++) M.put(x, y, z, y <= SEA ? (y < SEA - 2 ? B.GRAVEL : B.WATER) : B.AIR); hi[x * D + z] = SEA - 3; }
    for (let x = F.x - 4; x <= F.x + 4; x++) for (let z = LAKE.z + 10; z <= F.z + 2; z++) { const e = Math.abs(x - F.x), i = x * D + z; if (lake[i]) continue; if (e <= 2) { for (let y = top + 1; y < 80; y++) M.put(x, y, z, B.AIR); M.put(x, top, z, B.WATER); M.put(x, top - 1, z, B.GRAVEL); M.put(x, top - 2, z, B.LIMESTONE); hi[i] = top - 1; } else { for (let y = top - 2; y <= top; y++) M.put(x, y, z, B.LIMESTONE); if (e === 3) { M.put(x, top + 1, z, hash2(x, z, 8) < 0.6 ? B.LIMESTONE : B.AIR); for (let y = top + 2; y < 80; y++) M.put(x, y, z, B.AIR); hi[i] = top; } } }
    for (let x = F.x - 2; x <= F.x + 2; x++) { for (let y = SEA; y <= top; y++) M.put(x, y, F.z + 3, B.WATER); for (let y = SEA; y < top - 1; y++) M.put(x, y, F.z + 2, B.LIMESTONE); } for (const [a, b, h] of [[-4, 5, 3], [4, 6, 2], [-3, 11, 2], [5, 10, 2]]) for (let y = SEA - 2; y < SEA - 2 + h + 1; y++) M.put(F.x + a, y, F.z + b, B.MOSSY_COBBLE); w.waterfall = { x: F.x + 0.5, z: F.z + 3.5, top: top + 0.9, y: SEA + 0.9, w: 5 }; }
  // ---- caves: one through to a bear's den, a crystal cave under the peaks, and the smugglers' cave below the castle (dug with the castle)
  const den = [], dig = (P, r0, floor) => { for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.4); for (let q = 0; q <= n; q++) { const t = q / n, cx = lerp(a[0], b[0], t), cy = lerp(a[1], b[1], t), cz = lerp(a[2], b[2], t), R = r0 * (0.85 + 0.3 * hash2(q, k, 4)); for (let x = Math.floor(cx - R); x <= cx + R; x++) for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let z = Math.floor(cz - R); z <= cz + R; z++) if (Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.15, z + 0.5 - cz) < R && y > 3 && M.get(x, y, z) !== B.WATER) M.put(x, y, z, B.AIR); } } void floor; };
  dig([[318, 47, 158], [322, 48, 148], [320, 50, 138], [313, 50, 131]], 3.2); dig([[313, 50, 131], [306, 49, 134]], 4.6); den.push({ x: 308, y: 46, z: 134 }); w.bearDen = den[0];
  dig([[196, 57, 74], [198, 56, 62], [206, 54, 52], [216, 55, 46]], 3); dig([[216, 55, 46], [222, 55, 48]], 5.5); for (let a = 0; a < 40; a++) { const x = 212 + Math.floor(rng() * 15), z = 41 + Math.floor(rng() * 13); for (let y = 48; y < 62; y++) if (M.get(x, y, z) === B.AIR && IS_SOLID[M.get(x, y - 1, z)]) { M.put(x, y, z, rng() < 0.6 ? B.AMETHYST_CLUSTER : B.CRYSTAL); if (rng() < 0.4) M.put(x, y - 1, z, B.AMETHYST); break; } } w.crystalCave = { x: 220, y: 51, z: 48 }; for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) w.recomputeColumn(x, z);
  // ---- what people built (it goes first, so that trees keep out of the way)
  w.camp = { x: CAMP.x, y: CAMP.y, z: CAMP.z }; const keep = new Uint8Array(N); w.keep = keep; const mark = (x0, z0, x1, z1) => { for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z++) keep[x * D + z] = 1; }; w.mark = mark;
  mark(CAMP.x - 11, CAMP.z - 11, CAMP.x + 11, CAMP.z + 11); mark(RUNWAY.x - RUNWAY.hw - 3, RUNWAY.z - RUNWAY.hd - 3, RUNWAY.x + RUNWAY.hw + 3, RUNWAY.z + RUNWAY.hd + 3); mark(BALLOONS.x - 13, BALLOONS.z - 13, BALLOONS.x + 13, BALLOONS.z + 13); for (let i = 0; i < N; i++) if (T.road[i] < 2.2 || lake[i]) keep[i] = 1;
  onProgress(0.32, 'Building Dracula\'s castle'); await pause(); buildCastle(w, M, rng); onProgress(0.4, 'Building the village'); await pause(); buildVillage(w, M, rng); onProgress(0.46, 'Opening the adventure park'); await pause(); buildPark(w, M, rng); w.safe = [{ x: VILLAGE.x, z: VILLAGE.z, r: 56 }, { x: PARK.x, z: PARK.z, r: 82 }, { x: BALLOONS.x, z: BALLOONS.z, r: 24 }, { x: RUNWAY.x, z: RUNWAY.z, r: 54 }]; w.moonLake = { x: LAKE.x, y: LAKE.y, z: LAKE.z }; w.inPark = (x, z) => Math.abs(x - PARK.x) < PARK.hw + 6 && Math.abs(z - PARK.z) < PARK.hd + 6; /* the famous places have names of their own (for the little map, and when you get there for the first time) */ w.placeAt = (x, y, z) => (x > 96 && x < 158 && z > 84 && z < 128 && y > 38 ? [101, 'Dracula\'s Castle'] : w.inPark(x, z) ? [102, 'Moonlight Park'] : Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 46 ? [103, 'Sunflower Valley'] : Math.hypot(x - LAKE.x, z - LAKE.z) < 24 && y > LAKE.y - 6 ? [104, 'Moon Lake'] : Math.abs(x - RUNWAY.x) < RUNWAY.hw + 5 && Math.abs(z - RUNWAY.z) < RUNWAY.hd + 5 ? [105, 'The Airfield'] : null); onProgress(0.5, 'Laying the railway'); await pause(); railway(w, M, T);
  // ---- the coasters' way is kept clear: no trunks near a low track
  const tracks = ['bear', 'zmeu', 'bat'].map(trackOf); for (const T2 of tracks) for (let i = 0; i < T2.n; i += 2) { const x = Math.floor(T2.X[i * 3]), z = Math.floor(T2.X[i * 3 + 2]), y = T2.X[i * 3 + 1]; for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) { const j = (x + a) * D + z + c; if (y - hi[j] < 17) keep[j] = 1; } }
  // ---- trees
  onProgress(0.55, 'Planting the woods'); await pause(); const mask = keep.slice(); const shade2 = (x, z, r) => { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const xx = x + a, zz = z + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; } };
  for (let x = 5; x < W - 5; x++) for (let z = 5; z < D - 5; z++) {
    const i = x * D + z; if (mask[i] || lake[i]) continue; const h = hi[i], b = w.biome[i], top = data[i * H + h]; if (h < SEA + 1 || h + 14 >= H) continue; const r = hash2(x, z, seed + 11); const p = b === BEECH ? 0.038 : b === PINE ? 0.045 : b === MISTYW ? 0.042 : b === MOUNTAIN ? (h < 68 ? 0.02 : 0.005) : b === PASTURE ? 0.0035 : b === MEADOW ? 0.0024 : 0; if (r > p) continue; if (top !== B.GRASS && !(b === MOUNTAIN && top === B.LIMESTONE && rng() < 0.35)) continue; if (data[i * H + h + 1] !== B.AIR) continue;
    let ok = true; for (let a = -2; a <= 2 && ok; a++) for (let c = -2; c <= 2; c++) if (keep[(x + a) * D + z + c]) { ok = false; break; } if (!ok) continue; const y = h + 1, k = rng();
    if (b === MISTYW) crooked(w, x, y, z, rng); else if (b === BEECH) { if (k < 0.1) w.birch(x, y, z, rng); else beech(w, x, y, z, rng, n2.noise2(x * 0.025, z * 0.025) > -0.15 ? B.AUTUMN_LEAVES : B.OAK_LEAVES); } else if (b === MEADOW) { if (z < 152) spruce(w, x, y, z, rng); else if (k < 0.5) beech(w, x, y, z, rng, k < 0.25 ? B.AUTUMN_LEAVES : B.OAK_LEAVES); else w.oak(x, y, z, rng, B.OAK_LEAVES); } else spruce(w, x, y, z, rng, b === PINE && k < 0.16 ? 1.25 : b === MOUNTAIN ? 0.75 : 1, h > 66);
    shade2(x, z, b === BEECH ? 3 : 2);
  }
  // ---- flowers and grass
  onProgress(0.63, 'Growing flowers'); await pause();
  for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) {
    const i = x * D + z, h = hi[i], b = w.biome[i]; if (keep[i] || h + 3 >= H || lake[i]) continue; const top = data[i * H + h]; if (top !== B.GRASS || data[i * H + h + 1] !== B.AIR) { if (top === B.LIMESTONE && h > 60 && hash2(x, z, seed + 31) < 0.004) { M.soft(x, h + 1, z, B.CRYSTAL); } continue; } const r = hash2(x, z, seed + 21), r2 = hash2(x, z, seed + 22), fl = n2.noise2(x * 0.075, z * 0.075), kind = n1.noise2(x * 0.03 + 50, z * 0.03 + 50); let p = 0;
    if (b === BEECH) { if (r < 0.14) p = B.FERN; else if (r < 0.22) p = B.TALL_GRASS; else if (r2 < 0.012) p = B.GARLIC; else if (r2 < 0.018) p = B.BERRY_BUSH; else if (r2 > 0.99) p = B.GLOWSHROOM; }
    else if (b === PINE) { if (r < 0.2) p = B.FERN; else if (r < 0.26) p = B.TALL_GRASS; else if (r2 < 0.008) p = B.BERRY_BUSH; else if (r2 > 0.985) p = B.GLOWSHROOM; }
    else if (b === MISTYW) { if (r < 0.12) p = B.FERN; else if (r < 0.17) p = B.DEAD_BUSH; else if (r2 < 0.03) p = B.GLOWSHROOM; else if (r2 > 0.985) p = B.BLACK_ROSE; }
    else if (b === MOUNTAIN || b === PASTURE) { if (h > 56 && r2 < 0.012) p = B.EDELWEISS; else if (fl > 0.4 && r < 0.3) p = kind > 0 ? B.FLOWER_BLUE : B.FLOWER_WHITE; else if (r < 0.2) p = B.TALL_GRASS; else if (r2 > 0.996) p = B.BERRY_BUSH; }
    else if (b === MEADOW || b === SUNFIELD) { const castle = Math.hypot(x - CASTLE.x, z - CASTLE.z) < 44; if (castle) { if (r2 < 0.03) p = B.BLACK_ROSE; else if (r < 0.16) p = B.TALL_GRASS; } else if (fl > 0.36 && r < 0.46) p = kind < -0.3 ? B.FLOWER_BLUE : kind < 0.02 ? B.FLOWER_YELLOW : kind < 0.32 ? B.FLOWER_RED : B.FLOWER_WHITE; else if (r < 0.27) p = B.TALL_GRASS; else if (r2 < 0.003) p = B.BERRY_BUSH; else if (r2 > 0.9965) p = B.GARLIC; }
    if (p) data[i * H + h + 1] = p;
  }
  // haystacks in the meadows
  w.haystacks = []; for (let t = 0; t < 900 && w.haystacks.length < 22; t++) { const x = 40 + Math.floor(rng() * 300), z = 160 + Math.floor(rng() * 180), i = x * D + z; if (keep[i] || w.biome[i] !== MEADOW || slopeAt(x, z) > 1 || w.haystacks.some((q) => Math.hypot(q.x - x, q.z - z) < 9)) continue; let ok = true; for (let a = -3; a <= 3 && ok; a++) for (let c = -3; c <= 3; c++) { const j = (x + a) * D + z + c; if (keep[j] || Math.abs(hi[j] - hi[i]) > 1 || isLog(data[j * H + hi[j] + 1]) || isLeaves(data[j * H + hi[j] + 4])) { ok = false; break; } } if (!ok) continue; haystack(M, x, hi[i] + 1, z, rng() < 0.5 ? 1 : 1.4); w.haystacks.push({ x, y: hi[i] + 1, z }); }
  // ---- camp, treasure and the rest
  onProgress(0.68, 'Hiding treasure'); await pause(); w.giant = null; w.buildCamp(); for (const [dx, dz] of [[-5, -5], [-5, 5], [5, 5], [9, -2]]) { M.put(CAMP.x + dx, CAMP.y, CAMP.z + dz, B.CARVED_OAK); M.put(CAMP.x + dx, CAMP.y + 1, CAMP.z + dz, B.CARVED_OAK); }
  w.placeGeodes(); w.placePotions(); w.placeCrates(mulberry32(seed + 501), mask); const TI = { x: 336, z: 352 }; const ty = hi[TI.x * D + TI.z] + 1; M.put(TI.x, ty, TI.z, B.TREASURE); w.crates.push({ x: TI.x, y: ty, z: TI.z }); w.treasureIsle = { x: TI.x, y: ty, z: TI.z };
  for (const T2 of tracks) for (let i = 0; i < T2.n; i += 2) { const px = T2.X[i * 3], py = T2.X[i * 3 + 1], pz = T2.X[i * 3 + 2]; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) for (let e = -1; e <= 3; e++) { const x = Math.floor(px) + a, y = Math.floor(py + 0.15) + e, z = Math.floor(pz) + c, b = M.get(x, y, z); if (b === B.AIR || Math.hypot(x + 0.5 - px, z + 0.5 - pz) > (isLeaves(b) ? 2.3 : 1.7)) continue; if (isLeaves(b) || isLog(b) || IS_CROSS[b] || (e >= 0 && (SOIL.has(b) || b === B.FENCE_WOOD))) { M.put(x, y, z, B.AIR); if (M.get(x, y - 1, z) === B.DIRT) M.put(x, y - 1, z, B.GRASS); } } }
  w.potions = w.potions.filter((p) => w.get(p.x, p.y, p.z) === B.POTION_FLASK); w.crates = w.crates.filter((c) => { const b = w.get(c.x, c.y, c.z); return b === B.CRATE || b === B.GIFT || b === B.TREASURE; });
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) w.recomputeColumn(x, z); w.trainPath = railPath(); w.keep = null; w.mark = null; onProgress(0.72, 'Island ready');
}
void IS_CROSS; void VILLAGE; void PARK; void SHEEPFOLD; void TRAIN;
