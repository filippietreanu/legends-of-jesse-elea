// Dino Island: steamy jungle with giant trees and hanging vines, fern plains, cycad woods, misty swamps with mud and
// horsetails, red badlands full of fossils, a smoking volcano, Rex Valley (a ring of cliffs round a giant nest) and, up
// in the north, an ice age: the Mammoth Steppe, glaciers, an igloo village and old mammoth bones.
// All original designs: no names or looks from any film.
import { B, IS_CROSS, IS_SOLID, isLeaves, isLog } from './blocks.js';
import { mulberry32, clamp, hash2, smoothstep } from './util.js';
import { frame, spot, findSite } from './structures.js';

export const DINO_BIOME_NAMES = ['Primeval Sea', 'Amber Shore', 'Fern Plains', 'Giant Jungle', 'Misty Swamp', 'Cycad Woods', 'Red Badlands', 'Mammoth Steppe', 'Thunder Ridge', 'Ice Age Glacier', 'Jungle River'];
const TAU = Math.PI * 2;
const air = (w, x, y, z) => { const b = w.get(x, y, z); return b === B.AIR || IS_CROSS[b]; };
const put = (w, x, y, z, b) => { if (w.inBounds(x, y, z)) w.data[w.idx(x, y, z)] = b; };

// ---------------------------------------------------------------- shaping the land (runs on the height map)
// the volcano: a big cone in the warm south, away from the middle of the island where camp usually ends up
export function raiseVolcano(w, seed, hf, riverA, contA, mmA, tempA, nC) {
  const { W, D, SEA } = w.K; const vr = mulberry32(seed + 616); let best = null;
  for (let t = 0; t < 900; t++) {
    const x = 60 + vr() * (W - 120), z = 60 + vr() * (D - 120); const i = (x | 0) * D + (z | 0); const dc = Math.hypot(x - W / 2, z - D / 2);
    if (dc < 70 || dc > 128 || contA[i] < 0.75 || tempA[i] < 0.2) continue; const sc = contA[i] + vr() * 0.3; if (!best || sc > best.sc) best = { x: Math.round(x), z: Math.round(z), sc };
  }
  if (!best) return;
  const R = 46, top = SEA + 50, cr = 7; const coneH = (dd) => SEA + 2 + (top - SEA - 2) * Math.pow(Math.max(0, 1 - dd / R), 1.35);
  const rimH = coneH(cr); w.volcano = { x: best.x, z: best.z, R, top: Math.round(rimH), crater: cr, lavaY: Math.round(rimH) - 3 };
  for (let x = best.x - R; x <= best.x + R; x++) for (let z = best.z - R; z <= best.z + R; z++) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) continue; const d = Math.hypot(x - best.x, z - best.z); if (d > R) continue;
    const i = x * D + z; const k = 1 - d / R; const n = nC.noise2(x * 0.09, z * 0.09) * 1.8;
    let hv = coneH(d) + n * k; if (d < cr) hv = coneH(cr) - 5; else if (d < cr + 2) hv = coneH(d) + 1;
    if (hv > hf[i]) { hf[i] = hv; riverA[i] = 0; } mmA[i] = Math.max(mmA[i], 0.6 * k + 0.2);
  }
}
// Rex Valley: a round valley floor ringed by cliffs, with one way in (facing the middle of the island)
export function carveRexValley(w, seed, hf, riverA, contA, mmA, tempA) {
  const { W, D, SEA } = w.K; const r = mulberry32(seed + 1717); let best = null; const V = w.volcano;
  for (let t = 0; t < 1600; t++) {
    const x = 60 + Math.floor(r() * (W - 120)), z = 60 + Math.floor(r() * (D - 120)); const i = x * D + z; const dc = Math.hypot(x - W / 2, z - D / 2);
    if (dc < 78 || dc > 150 || contA[i] < 0.85 || tempA[i] < 0.2) continue; if (V && Math.hypot(V.x - x, V.z - z) < V.R + 34) continue;
    const sc = contA[i] - Math.abs(hf[i] - (SEA + 9)) * 0.03 + r() * 0.4; if (!best || sc > best.sc) best = { x, z, sc };
  }
  if (!best) return;
  const R0 = 13, R1 = 21, R2 = 27; let sum = 0, n = 0;
  for (let dx = -R0; dx <= R0; dx += 2) for (let dz = -R0; dz <= R0; dz += 2) if (dx * dx + dz * dz <= R0 * R0) { sum += hf[(best.x + dx) * D + best.z + dz]; n++; }
  const floor = clamp(Math.round(sum / n), SEA + 4, SEA + 12);
  let ex = W / 2 - best.x, ez = D / 2 - best.z; const L = Math.hypot(ex, ez) || 1; ex /= L; ez /= L; const ea = Math.atan2(ez, ex);
  for (let x = best.x - R2; x <= best.x + R2; x++) for (let z = best.z - R2; z <= best.z + R2; z++) {
    const d = Math.hypot(x - best.x, z - best.z); if (d > R2) continue; const i = x * D + z;
    let da = Math.atan2(z - best.z, x - best.x) - ea; da = Math.atan2(Math.sin(da), Math.cos(da)); const gap = Math.abs(da) < 0.24 + 1.2 / Math.max(6, d);
    const wob = hash2(x >> 1, z >> 1, seed + 1718) * 2.5;
    let h;
    if (d < R0) h = floor + wob * 0.15;
    else if (d < R1) h = gap ? floor + (d - R0) * 0.25 : floor + 11 + wob;
    else { const k = (d - R1) / (R2 - R1); const cliff = gap ? floor + (d - R0) * 0.25 : floor + 11 + wob; h = cliff + (Math.max(hf[i], gap ? cliff : floor + 6) - cliff) * smoothstep(0, 1, k); if (!gap) h = Math.max(h, hf[i]); }
    hf[i] = h; riverA[i] = 0; mmA[i] = d < R0 ? 0 : Math.max(mmA[i], 0.5);
  }
  w.rexValley = { x: best.x, z: best.z, R0, R1, floor: floor + 1, ex, ez };
}
// which forced biome a column of the volcano or Rex Valley gets (or -1)
export function forcedBiome(w, x, z, BIOME) {
  const V = w.volcano; if (V && Math.hypot(x - V.x, z - V.z) < V.R * 0.62) return BIOME.MOUNTAIN;
  const RV = w.rexValley; if (RV) { const d = Math.hypot(x - RV.x, z - RV.z); if (d < RV.R0 + 0.5) return BIOME.MEADOW; if (d < RV.R1) { const da = Math.atan2(z - RV.z, x - RV.x) - Math.atan2(RV.ez, RV.ex); if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) > 0.3) return BIOME.MOUNTAIN; } }
  return -1;
}

// ---------------------------------------------------------------- trees
function hangVines(w, x, y, z, r, chance = 0.35, max = 5) {
  if (r() > chance) return; const n = 2 + Math.floor(r() * (max - 1));
  for (let k = 1; k <= n; k++) { if (w.get(x, y - k, z) !== B.AIR) break; put(w, x, y - k, z, B.VINES); }
}
function canopy(w, cx, cy, cz, rx, ry, r, leaf, vines = 0.3) {
  for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) for (let dz = -rx; dz <= rx; dz++) {
    const e = (dx * dx + dz * dz) / (rx * rx) + (dy * dy) / (ry * ry + 0.01); if (e > 1 || (e > 0.72 && r() < 0.35)) continue;
    w.setLeaf(cx + dx, cy + dy, cz + dz, leaf);
  }
  // vines hang from the underside of the crown
  for (let dx = -rx; dx <= rx; dx++) for (let dz = -rx; dz <= rx; dz++) {
    const d = Math.hypot(dx, dz); if (d < rx * 0.45 || d > rx) continue;
    for (let y = cy - ry; y <= cy; y++) if (isLeaves(w.get(cx + dx, y, cz + dz))) { hangVines(w, cx + dx, y, cz + dz, r, vines); break; }
  }
}
export function jungleTree(w, x, y, z, r) {
  const th = 7 + Math.floor(r() * 5); w.trunk(x, y, z, th, B.JUNGLE_LOG); const top = y + th;
  for (const [bx, bz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r() < 0.45) { const by = top - 2 - Math.floor(r() * 3); put(w, x + bx, by, z + bz, B.JUNGLE_LOG); put(w, x + bx * 2, by + 1, z + bz * 2, B.JUNGLE_LOG); canopy(w, x + bx * 2, by + 2, z + bz * 2, 2, 1, r, B.JUNGLE_LEAVES, 0.25); }
  canopy(w, x, top, z, 3 + (r() < 0.5 ? 1 : 0), 2, r, B.JUNGLE_LEAVES, 0.35);
}
export function bigJungleTree(w, x, y, z, r, extra = 0) {
  const th = 15 + Math.floor(r() * 6) + extra;
  for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) { const g = w.ground[(x + dx) * w.K.D + z + dz]; for (let yy = g + 1; yy < y; yy++) put(w, x + dx, yy, z + dz, B.JUNGLE_LOG); w.trunk(x + dx, y, z + dz, th, B.JUNGLE_LOG); }
  // buttress roots
  for (const [bx, bz] of [[-1, 0], [2, 1], [0, -1], [1, 2], [-1, 1], [2, 0], [1, -1], [0, 2]]) if (r() < 0.7) { const hh = 1 + Math.floor(r() * 3); for (let k = 0; k < hh; k++) put(w, x + bx, y + k, z + bz, B.JUNGLE_LOG); }
  const top = y + th;
  // branches with their own leafy clouds lower down
  for (let k = 0; k < 3; k++) {
    const a = r() * TAU, by = y + Math.floor(th * (0.5 + k * 0.14)); const L = 3 + Math.floor(r() * 2);
    for (let s = 1; s <= L; s++) put(w, x + Math.round(0.5 + Math.cos(a) * s), by + (s >> 1), z + Math.round(0.5 + Math.sin(a) * s), B.JUNGLE_LOG);
    canopy(w, x + Math.round(0.5 + Math.cos(a) * L), by + (L >> 1) + 1, z + Math.round(0.5 + Math.sin(a) * L), 3, 1, r, B.JUNGLE_LEAVES, 0.4);
  }
  canopy(w, x, top, z, 6 + (extra ? 2 : 0), 3, r, B.JUNGLE_LEAVES, 0.45);
}
// a tree fern: a shaggy trunk with a crown of long drooping fronds
export function treeFern(w, x, y, z, r) {
  const th = 3 + Math.floor(r() * 4); w.trunk(x, y, z, th, B.JUNGLE_LOG); const top = y + th;
  w.setLeaf(x, top, z, B.FERN_LEAVES);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const diag = dx && dz; const n = diag ? 2 : 3;
    for (let k = 1; k <= n; k++) w.setLeaf(x + dx * k, top - (k >= n ? 1 : 0), z + dz * k, B.FERN_LEAVES);
  }
}
// a cycad: a stubby fat trunk with stiff fronds sticking up and out
export function cycad(w, x, y, z, r) {
  const th = 1 + Math.floor(r() * 2); w.trunk(x, y, z, th, B.PALM_LOG); const top = y + th;
  w.setLeaf(x, top, z, B.FERN_LEAVES); w.setLeaf(x, top + 1, z, B.FERN_LEAVES);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { w.setLeaf(x + dx, top + 1, z + dz, B.FERN_LEAVES); if (!(dx && dz) && r() < 0.7) w.setLeaf(x + dx * 2, top + 1, z + dz * 2, B.FERN_LEAVES); }
}
// a swamp tree: flared roots, a crooked trunk and a flat crown dripping with vines
export function swampTree(w, x, y, z, r) {
  const th = 6 + Math.floor(r() * 3); w.trunk(x, y - 1, z, th + 1, B.OAK_LOG); const top = y + th;
  for (const [bx, bz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r() < 0.75) { put(w, x + bx, y, z + bz, B.OAK_LOG); if (r() < 0.4) put(w, x + bx, y + 1, z + bz, B.OAK_LOG); }
  canopy(w, x, top, z, 3 + (r() < 0.4 ? 1 : 0), 1, r, B.OAK_LEAVES, 0.6);
}
// a monkey-puzzle style conifer: tall straight trunk, flat whorls of branches near the top
export function araucaria(w, x, y, z, r) {
  const th = 10 + Math.floor(r() * 5); w.trunk(x, y, z, th, B.PINE_LOG); const top = y + th;
  for (let k = 0; k < 4; k++) { const yy = top - k * 2; const rad = 1.4 + k * 0.75; for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const d = Math.hypot(dx, dz); if (d > rad || (d > rad - 0.8 && r() < 0.3)) continue; w.setLeaf(x + dx, yy, z + dz, B.PINE_LEAVES); } }
  w.setLeaf(x, top + 1, z, B.PINE_LEAVES);
}

// ---------------------------------------------------------------- landmarks (run with the gyms, after the land is made)
export function buildDinoLandmarks(w, r, footprints, okLand, far, clearOf) {
  const { D, SEA, BIOME } = w.K;
  try { buildRexNest(w, footprints); } catch (e) { console.warn('rex nest', e); }
  try { buildDigSite(w, r, footprints, okLand, far, clearOf); } catch (e) { w.digSite = null; console.warn('dig site', e); }
  try { buildIglooVillage(w, r, footprints, okLand, far, clearOf); } catch (e) { w.iglooVillage = null; console.warn('igloos', e); }
  try { placeNests(w, r, footprints); } catch (e) { console.warn('nests', e); }
  try { placeMammothBones(w, r, footprints); } catch (e) { console.warn('bones', e); }
}
// the giant nest in the middle of Rex Valley: a ring of logs and straw, big eggs and old bones; Tyrannox lives here
function buildRexNest(w, footprints) {
  const RV = w.rexValley; if (!RV) return; const { D } = w.K; const y0 = RV.floor;
  for (let dx = -RV.R0; dx <= RV.R0; dx++) for (let dz = -RV.R0; dz <= RV.R0; dz++) {
    const d = Math.hypot(dx, dz); if (d > RV.R0 - 0.5) continue; const x = RV.x + dx, z = RV.z + dz;
    for (let y = y0; y < y0 + 16; y++) if (!IS_SOLID[w.get(x, y, z)] || isLeaves(w.get(x, y, z)) || isLog(w.get(x, y, z))) put(w, x, y, z, B.AIR);
    if (d < 4.4) put(w, x, y0 - 1, z, B.THATCH); else if (d < 6.2) { put(w, x, y0, z, hash2(x, z, 9) < 0.5 ? B.JUNGLE_LOG : B.THATCH); if (d < 5.2 && hash2(x, z, 10) < 0.6) put(w, x, y0 + 1, z, B.THATCH); }
  }
  for (const [ex, ez] of [[-1, 0], [1, 1], [0, -2], [2, -1]]) put(w, RV.x + ex, y0, RV.z + ez, B.DINO_EGG);
  // bones lying about the valley floor
  const bones = [[8, 3, 4, 0], [-7, 6, 0, 5], [5, -8, 5, 1], [-9, -4, 1, 4]];
  for (const [bx, bz, lx, lz] of bones) for (let k = 0; k <= Math.max(lx, lz); k++) put(w, RV.x + bx + Math.round((lx * k) / Math.max(1, lx + lz)), y0, RV.z + bz + Math.round((lz * k) / Math.max(1, lx + lz)), B.BONE_BLOCK);
  // a skull with a big jaw near the way in
  const sx = RV.x + Math.round(RV.ex * 9), sz = RV.z + Math.round(RV.ez * 9) + 3;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) put(w, sx + a, y0 + b, sz, B.BONE_BLOCK); put(w, sx + 1, y0 + 1, sz, B.AIR); put(w, sx + 3, y0, sz, B.BONE_BLOCK);
  RV.spot = { x: RV.x + 0.5, y: y0, z: RV.z + 0.5 };
  footprints.push({ cx: RV.x, cz: RV.z, ex: 1, ez: 0, HU: RV.R0 - 1, HV: RV.R0 - 1, fy: y0 - 1, theme: 'rexvalley', open: true });
}
// Dr. Digby's dig site in the badlands: tents, a big skeleton being uncovered, dig pits, a scaffold and crates
function buildDigSite(w, r, footprints, okLand, far, clearOf) {
  const { D, SEA, BIOME } = w.K; const HU = 10, HV = 8;
  const ok = (x, z) => okLand(x, z) && clearOf(x, z) && far(x, z, footprints, 34) && Math.hypot(x - w.camp.x, z - w.camp.z) > 50;
  const pref = (b) => (b === BIOME.DESERT ? 4 : b === BIOME.AUTUMN || b === BIOME.MEADOW ? 1 : 0);
  const s = findSite(w, r, HU, HV, ok, pref, 7, 1600) || findSite(w, r, HU, HV, ok, pref, 12, 2400, 8) || findSite(w, r, HU, HV, (x, z) => okLand(x, z) && far(x, z, footprints, 28) && Math.hypot(x - w.camp.x, z - w.camp.z) > 40, pref, 18, 3200, 14); if (!s) return;
  const A = Object.assign(s, { HU, HV, theme: 'digsite' }); const P = frame(A); const fy = A.fy;
  const set = (u, v, y, b) => { const [x, z] = P(u, v); put(w, x, y, z, b); };
  for (let u = -HU - 3; u <= HU + 3; u++) for (let v = -HV - 3; v <= HV + 3; v++) {
    const [x, z] = P(u, v); if (!w.inBounds(x, 0, z)) continue; const edge = Math.max(Math.abs(u) - HU, Math.abs(v) - HV);
    const g = w.ground[x * D + z]; const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / 4, 0, 1));
    for (let y = Math.max(1, Math.min(g, top) - 3); y < top; y++) put(w, x, y, z, y > top - 3 ? B.SANDSTONE : B.STONE);
    put(w, x, top, z, edge <= 0 ? (hash2(x, z, 77) < 0.5 ? B.GRAVEL : B.SAND) : w.get(x, top, z) === B.AIR ? B.SAND : w.get(x, top, z));
    for (let y = top + 1; y < top + 18; y++) { const b = w.get(x, y, z); if (b !== B.AIR) put(w, x, y, z, B.AIR); }
    w.ground[x * D + z] = top;
  }
  // the long-neck skeleton half dug out: a spine, ribs, a little skull and a long tail
  for (let u = -6; u <= 7; u++) { const vv = Math.round(Math.sin(u * 0.35) * 1.2); set(u, vv, fy, B.BONE_BLOCK); if (u > -3 && u < 4) for (const s2 of [-1, 1]) { set(u, vv + s2 * 2, fy + 1, B.BONE_BLOCK); set(u, vv + s2, fy + 2, B.BONE_BLOCK); } }
  for (let k = 0; k < 4; k++) set(8 + k, Math.round(Math.sin(8 * 0.35) * 1.2) - k, fy + (k < 2 ? 1 : 0), B.BONE_BLOCK);
  set(12, -3, fy + 1, B.BONE_BLOCK); set(12, -4, fy + 1, B.BONE_BLOCK); set(13, -3, fy + 1, B.BONE_BLOCK);
  // dig pits with fossils showing at the bottom
  for (const [pu, pv] of [[-7, 5], [-3, -6], [4, 5], [6, -6]]) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { set(pu + a, pv + b, fy, B.AIR); set(pu + a, pv + b, fy - 1, (a + b) % 2 ? B.FOSSIL_ORE : B.SANDSTONE); }
  // two tents at the back, a crate stack, lantern posts and a scaffold tower with a flag
  for (const tv of [-5, 4]) for (let u = -HU + 1; u <= -HU + 4; u++) { set(u, tv - 2, fy + 1, B.CANVAS); set(u, tv + 2, fy + 1, B.CANVAS); set(u, tv - 1, fy + 2, B.CANVAS); set(u, tv + 1, fy + 2, B.CANVAS); set(u, tv, fy + 3, B.CANVAS); }
  for (const [cu, cv, h] of [[HU - 2, HV - 2, 2], [HU - 3, HV - 2, 1], [HU - 2, HV - 3, 1]]) for (let y = 1; y <= h; y++) set(cu, cv, fy + y, B.CRATE);
  for (const [lu, lv] of [[-HU, -HV], [-HU, HV], [HU, -HV], [HU, HV]]) { set(lu, lv, fy + 1, B.PLANKS); set(lu, lv, fy + 2, B.PLANKS); set(lu, lv, fy + 3, B.LANTERN); }
  for (let y = 1; y <= 6; y++) for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) set(HU - 5 + a, -HV + 1 + b, fy + y, y === 6 ? B.PLANKS : B.OAK_LOG);
  for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) set(HU - 5 + a, -HV + 1 + b, fy + 6, B.PLANKS);
  set(HU - 4, -HV + 2, fy + 7, B.OAK_LOG); set(HU - 4, -HV + 2, fy + 8, B.OAK_LOG); set(HU - 3, -HV + 2, fy + 8, B.CLOTH_YELLOW); set(HU - 2, -HV + 2, fy + 8, B.CLOTH_YELLOW); set(HU - 3, -HV + 2, fy + 7, B.CLOTH_YELLOW);
  // a work table under an awning with a fossil on it
  for (let v = -1; v <= 1; v++) { set(-HU + 6, v, fy + 1, B.PLANKS); set(-HU + 6, v, fy + 4, B.CANVAS); } set(-HU + 6, 0, fy + 2, B.BONE_BLOCK);
  for (const v of [-2, 2]) for (let y = 1; y <= 3; y++) set(-HU + 6, v, fy + y, B.OAK_LOG);
  const crate = P(HU - 3, -HV + 5); put(w, crate[0], fy + 1, crate[1], B.CRATE); w.crates.push({ x: crate[0], y: fy + 1, z: crate[1] });
  A.digby = spot(P, -HU + 7, 3, fy + 1); A.yaw = Math.atan2(A.ex, A.ez); A.board = spot(P, 0, 0, fy + 1);
  w.digSite = A; footprints.push(A);
}
// a ring of igloos on the Mammoth Steppe with a fire in the middle: Granny Tundra lives here
function buildIglooVillage(w, r, footprints, okLand, far, clearOf) {
  const { D, SEA, BIOME } = w.K; const HU = 10, HV = 10;
  const cold = (x, z) => { const b = w.biome[x * D + z]; return b === BIOME.TUNDRA || b === BIOME.SNOWPEAK; };
  const ok = (x, z) => okLand(x, z) && clearOf(x, z) && far(x, z, footprints, 30) && cold(x, z);
  const s = findSite(w, r, HU, HV, ok, (b) => (b === BIOME.TUNDRA ? 3 : 0), 6, 1800) || findSite(w, r, HU, HV, ok, (b) => (b === BIOME.TUNDRA ? 3 : 0), 10, 2600, 10)
    || findSite(w, r, HU, HV, (x, z) => okLand(x, z) && far(x, z, footprints, 26) && cold(x, z), null, 16, 3200, 16); if (!s) return;
  const A = Object.assign(s, { HU, HV, theme: 'igloos' }); const P = frame(A); const fy = A.fy;
  for (let u = -HU - 3; u <= HU + 3; u++) for (let v = -HV - 3; v <= HV + 3; v++) {
    const [x, z] = P(u, v); if (!w.inBounds(x, 0, z)) continue; const edge = Math.max(Math.abs(u) - HU, Math.abs(v) - HV);
    const g = w.ground[x * D + z]; const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / 4, 0, 1));
    for (let y = Math.max(1, Math.min(g, top) - 3); y < top; y++) put(w, x, y, z, y > top - 2 ? B.SNOW : B.STONE);
    put(w, x, top, z, edge <= 0 ? B.SNOW : w.get(x, top, z) === B.AIR ? B.SNOW : w.get(x, top, z));
    for (let y = top + 1; y < top + 16; y++) if (w.get(x, y, z) !== B.AIR) put(w, x, y, z, B.AIR);
    w.ground[x * D + z] = top;
  }
  const igloo = (cu, cv, R) => {
    const [cx, cz] = P(cu, cv); const dir = [-Math.sign(cu) || 0, -Math.sign(cv) || 0]; const toC = Math.abs(cu) > Math.abs(cv) ? [dir[0], 0] : [0, dir[1]];
    for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++) for (let dy = 0; dy <= R + 1; dy++) {
      const d = Math.hypot(dx, dy * 1.1, dz); const X = cx + dx, Z = cz + dz;
      if (d <= R - 0.6) put(w, X, fy + 1 + dy, Z, B.AIR); else if (d <= R + 0.4) put(w, X, fy + 1 + dy, Z, B.SNOW_BRICK);
    }
    // entrance tunnel toward the fire, a little ice window, a lamp and a fur rug inside
    const [tx, tz] = toC.map((k) => k);
    for (let k = R - 1; k <= R + 1; k++) { const X = cx + tx * k, Z = cz + tz * k; for (let y = 1; y <= 2; y++) put(w, X, fy + y, Z, B.AIR); for (const s2 of [-1, 1]) { put(w, X + tz * s2, fy + 1, Z + tx * s2, B.SNOW_BRICK); put(w, X + tz * s2, fy + 2, Z + tx * s2, B.SNOW_BRICK); } put(w, X, fy + 3, Z, B.SNOW_BRICK); }
    put(w, cx - tx * R, fy + 2, cz - tz * R, B.ICE); put(w, cx + tz * (R - 1), fy + 1, cz + tx * (R - 1), B.LANTERN);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) put(w, cx + a, fy, cz + b, a === 0 && b === 0 ? B.CLOTH_ORANGE : B.CLOTH_WHITE);
    return { x: cx, z: cz, R };
  };
  A.igloos = [igloo(-7, -6, 3), igloo(-7, 6, 3), igloo(7, -6, 3), igloo(7, 6, 3), igloo(-8, 0, 4)];
  // the fire pit: a cobble ring with a glowing heart, and log benches
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { const [x, z] = P(a + 2, b); put(w, x, fy + 1, z, B.COBBLE); }
  { const [x, z] = P(2, 0); put(w, x, fy, z, B.MAGMA_ROCK); put(w, x, fy + 1, z, B.LANTERN); }
  for (const [a, b] of [[5, -1], [5, 0], [5, 1], [-1, 4], [0, 4], [1, 4]]) { const [x, z] = P(a, b); put(w, x, fy + 1, z, B.PINE_LOG); }
  // fish-drying racks
  for (const v of [-9, 9]) for (let u = 1; u <= 4; u++) { const [x, z] = P(u, v); if (u === 1 || u === 4) { put(w, x, fy + 1, z, B.PINE_LOG); put(w, x, fy + 2, z, B.PINE_LOG); } put(w, x, fy + 3, z, B.PINE_LOG); }
  A.granny = spot(P, 3, 2.2, fy + 1); A.yaw = Math.atan2(A.ex, A.ez); A.fire = spot(P, 2, 0, fy + 1);
  w.iglooVillage = A; footprints.push(A);
}
// nests with dino eggs: on the ground in the warm woods and plains, and high up on cliffs for the flyers
function placeNests(w, r, footprints) {
  const { W, D, SEA, BIOME } = w.K; w.nests = [];
  const ground = [BIOME.MEADOW, BIOME.FOREST, BIOME.AUTUMN, BIOME.CHERRY], cliff = [BIOME.MOUNTAIN, BIOME.DESERT];
  const free = (x, z) => !w.arenaAt(x, z, 4) && w.nests.every((n) => Math.hypot(n.x - x, n.z - z) > 30) && Math.hypot(x - w.camp.x, z - w.camp.z) > 30;
  const nest = (x, z, high) => {
    const g = w.ground[x * D + z];
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const d = Math.hypot(dx, dz); if (d > 2.6) continue; for (let y = g + 1; y <= g + 4; y++) if (!IS_SOLID[w.get(x + dx, y, z + dz)] || isLeaves(w.get(x + dx, y, z + dz))) put(w, x + dx, y, z + dz, B.AIR); if (d > 1.5) put(w, x + dx, g + 1, z + dz, high ? B.OAK_LOG : B.THATCH); else put(w, x + dx, g, z + dz, B.THATCH); }
    const n = 2 + Math.floor(r() * 2); const eggs = [[0, 0], [1, 0], [0, 1], [-1, 0]].slice(0, n);
    for (const [ex, ez] of eggs) put(w, x + ex, g + 1, z + ez, B.DINO_EGG);
    w.nests.push({ x, y: g + 1, z, high });
  };
  for (let t = 0, made = 0; t < 4000 && made < 8; t++) {
    const x = 16 + Math.floor(r() * (W - 32)), z = 16 + Math.floor(r() * (D - 32)); const i = x * D + z; if (!ground.includes(w.biome[i])) continue;
    const g = w.ground[i]; if (g <= SEA + 1 || !free(x, z)) continue; let mn = 999, mx = -999; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const h = w.ground[(x + a) * D + z + c]; mn = Math.min(mn, h); mx = Math.max(mx, h); } if (mx - mn > 1) continue;
    nest(x, z, false); made++;
  }
  for (let t = 0, made = 0; t < 4000 && made < 4; t++) {
    const x = 16 + Math.floor(r() * (W - 32)), z = 16 + Math.floor(r() * (D - 32)); const i = x * D + z; if (!cliff.includes(w.biome[i])) continue;
    const g = w.ground[i]; if (g < SEA + 18 || !free(x, z)) continue; let mn = 999, mx = -999; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const h = w.ground[(x + a) * D + z + c]; mn = Math.min(mn, h); mx = Math.max(mx, h); } if (mx - mn > 2) continue;
    nest(x, z, true); made++;
  }
}
// old mammoth skeletons in the snow: curved tusks, a skull and ribs
function placeMammothBones(w, r, footprints) {
  const { W, D, SEA, BIOME } = w.K; w.mammothBones = [];
  for (let t = 0; t < 3000 && w.mammothBones.length < 3; t++) {
    const x = 16 + Math.floor(r() * (W - 32)), z = 16 + Math.floor(r() * (D - 32)); const i = x * D + z; if (w.biome[i] !== BIOME.TUNDRA) continue;
    const g = w.ground[i]; if (g <= SEA + 1 || w.arenaAt(x, z, 6) || w.mammothBones.some((m) => Math.hypot(m.x - x, m.z - z) < 40)) continue;
    const ax = r() < 0.5 ? 1 : 0, az = 1 - ax; const at = (k, s, y) => put(w, x + ax * k + az * s, w.ground[(x + ax * k + az * s) * D + z + az * k + ax * s] + y, z + az * k + ax * s, B.BONE_BLOCK);
    for (let k = -4; k <= 4; k++) at(k, 0, 1);
    for (let k = -3; k <= 2; k += 1) for (const s of [-1, 1]) { at(k, s * 2, 1); at(k, s * 2, 2); at(k, s, 3); }
    for (const s of [-1, 1]) { at(6, s, 1); at(7, s, 2); at(8, s, 3); at(8, s * 2, 4); at(7, s * 2, 5); }
    for (let a = 0; a < 2; a++) for (let b = -1; b <= 1; b++) { at(5 + a, b, 1); at(5 + a, b, 2); }
    w.mammothBones.push({ x, z });
  }
}
// tidy up: nothing floating where the builders cleared the ground
export function tidyDino(w) {
  const { W, D, H } = w.K;
  for (const n of w.nests || []) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const x = n.x + dx, z = n.z + dz; if (w.get(x, n.y, z) === B.DINO_EGG && !IS_SOLID[w.get(x, n.y - 1, z)]) put(w, x, n.y - 1, z, B.THATCH); }
}
