// Sunsand Egypt: the river Nile and its green valley, rolling dunes, palm oases and sandstone mesas, the Great Pyramid
// (with a sealed burial chamber deep underneath, guarded by mummies), the Sphinx, the Temple of the Sun with its gods,
// and a village by the river with the Queen's palace, a market and a sailing boat.
// Everything here is an original design built from public-domain history and myth.
import { B, IS_CROSS, IS_SOLID, isLeaves, isLog } from './blocks.js';
import { mulberry32, clamp, hash2, smoothstep, srgbToLin, hexRgb } from './util.js';
import { frame, spot, findSite } from './structures.js';

export const EGYPT_BIOME_NAMES = ['Turquoise Sea', 'Golden Shore', 'Nile Valley', 'Palm Groves', 'Papyrus Marsh', 'Acacia Savanna', 'Great Sand Sea', 'Rocky Desert', 'Sandstone Mesas', 'Red Cliffs', 'The Nile'];
const TAU = Math.PI * 2;
const lin = (hex) => { const [r, g, b] = hexRgb(hex); return [Math.round(srgbToLin(r) * 255), Math.round(srgbToLin(g) * 255), Math.round(srgbToLin(b) * 255)]; };
const LUSH = lin(0x5cae3c), LUSH_F = lin(0x4a9a36);

// ---------------------------------------------------------------- the Nile: a wide river winding across the whole island
export function makeNile(seed, W, D) {
  const r = mulberry32(seed + 1313);
  const cx = W / 2 + (r() - 0.5) * 48, A1 = 15 + r() * 9, A2 = 4 + r() * 3, p1 = r() * TAU, p2 = r() * TAU;
  const f1 = TAU / (D * (0.85 + r() * 0.3)), f2 = TAU / (D * (0.3 + r() * 0.1));
  const xAt = (z) => cx + A1 * Math.sin(z * f1 + p1) + A2 * Math.sin(z * f2 + p2);
  const slope = (z) => A1 * f1 * Math.cos(z * f1 + p1) + A2 * f2 * Math.cos(z * f2 + p2);
  const hw = (z) => 4.4 + 1.2 * Math.sin(z * 0.041 + p2) + 2.4 * smoothstep(D * 0.7, D * 0.95, z);
  const dist = (x, z) => Math.abs(x - xAt(z)) / Math.sqrt(1 + slope(z) ** 2);
  return { xAt, hw, dist };
}

// ---------------------------------------------------------------- trees
// a date palm: a tall ringed trunk, often leaning a little, with a crown of long drooping fronds
export function palm(w, x, y, z, r, extra = 0) {
  const th = 5 + Math.floor(r() * 4) + extra; const lean = r() < 0.65; const L = [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(r() * 4)];
  let cx = x, cz = z; const bend = Math.floor(th * (0.45 + r() * 0.2));
  for (let k = 0; k < th; k++) { if (lean && k === bend) { cx += L[0]; cz += L[1]; } if (w.inBounds(cx, y + k, cz)) w.data[w.idx(cx, y + k, cz)] = B.PALM_LOG; }
  const top = y + th;
  w.setLeaf(cx, top, cz, B.PALM_LEAVES); w.setLeaf(cx, top + 1, cz, B.PALM_LEAVES);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const diag = dx && dz; const n = diag ? 3 : 4 + (r() < 0.35 ? 1 : 0); const lift = r() < 0.5 ? 1 : 0;
    for (let k = 1; k <= n; k++) {
      const yy = top + (k === 1 ? lift : k === 2 ? lift - (diag ? 1 : 0) : lift - (k - 2) - (diag ? 1 : 0));
      w.setLeaf(cx + dx * k, yy, cz + dz * k, B.PALM_LEAVES);
      if (k === n) w.setLeaf(cx + dx * k, yy - 1, cz + dz * k, B.PALM_LEAVES);
    }
  }
  return { x: cx, y: top, z: cz };
}
// an umbrella-shaped acacia with a wide flat crown, for the savanna
export function acacia(w, x, y, z, r) {
  const th = 3 + Math.floor(r() * 2); w.trunk(x, y, z, th, B.OAK_LOG);
  const a0 = r() * TAU; const tops = [];
  for (let i = 0; i < 2; i++) {
    const a = a0 + i * Math.PI + (r() - 0.5) * 0.8; const dx = Math.round(Math.cos(a) * 2.2), dz = Math.round(Math.sin(a) * 2.2);
    const mx = x + Math.round(dx / 2), mz = z + Math.round(dz / 2);
    if (w.inBounds(mx, y + th, mz)) w.data[w.idx(mx, y + th, mz)] = B.OAK_LOG;
    if (w.inBounds(x + dx, y + th + 1, z + dz)) w.data[w.idx(x + dx, y + th + 1, z + dz)] = B.OAK_LOG;
    tops.push([x + dx, y + th + 2, z + dz]);
  }
  for (const [tx, ty, tz] of tops) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const d = Math.hypot(dx, dz); if (d > 3.3 || (d > 2.6 && r() < 0.4)) continue;
    w.setLeaf(tx + dx, ty, tz + dz, B.OAK_LEAVES); if (d < 1.9) w.setLeaf(tx + dx, ty + 1, tz + dz, B.OAK_LEAVES);
  }
}
// near camp: a little grove of three very tall palms
export function giantPalms(w, x, z, r, mask) {
  const { W, D, SEA } = w.K; x = clamp(x, 12, W - 12); z = clamp(z, 12, D - 12);
  const y = w.ground[x * D + z] + 1; if (y < SEA + 1) return;
  for (const [dx, dz, ex] of [[0, 0, 8], [3, 2, 5], [-2, 3, 6]]) { const gx = x + dx, gz = z + dz; const gy = w.ground[gx * D + gz] + 1; if (Math.abs(gy - y) > 2) continue; palm(w, gx, gy, gz, r, ex); }
  for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) { const xx = x + a, zz = z + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; }
  w.giant = { x, z, y };
}

// ---------------------------------------------------------------- oases: palm-ringed pools of fresh water out in the sand
export function placeOases(w, r, mask, nile) {
  const { W, D, H, SEA, BIOME } = w.K; w.oases = [];
  for (let t = 0; t < 4000 && w.oases.length < 6; t++) {
    const x = 28 + Math.floor(r() * (W - 56)), z = 28 + Math.floor(r() * (D - 56)); const i = x * D + z; const b = w.biome[i];
    if (b !== BIOME.DESERT && b !== BIOME.TUNDRA) continue;
    if (Math.hypot(x - w.camp.x, z - w.camp.z) < 45 || nile.dist(x, z) < 42) continue;
    if (w.oases.some((o) => Math.hypot(o.x - x, o.z - z) < 62)) continue;
    let mn = 999, mx = -999; for (let a = -8; a <= 8; a += 2) for (let c = -8; c <= 8; c += 2) { const h = w.ground[(x + a) * D + z + c]; mn = Math.min(mn, h); mx = Math.max(mx, h); }
    if (mx - mn > 6 || mn <= SEA + 2 || mn > SEA + 22) continue;
    const g0 = mn, R = 3.4 + r() * 2.4, G = R + 7;
    for (let a = -Math.ceil(G); a <= Math.ceil(G); a++) for (let c = -Math.ceil(G); c <= Math.ceil(G); c++) {
      const xx = x + a, zz = z + c; if (xx < 2 || zz < 2 || xx >= W - 2 || zz >= D - 2) continue;
      const d = Math.hypot(a, c) + (hash2(xx, zz, 909) - 0.5) * 1.5; if (d > G) continue;
      const col = (xx * D + zz) * H, gOld = w.ground[xx * D + zz];
      const top = d <= R ? g0 - 2 : Math.round(g0 + (gOld - g0) * smoothstep(0, 1, (d - R) / (G - R)));
      const shore = d <= R + 1.4, grassy = d <= G - 1.2 || hash2(xx, zz, 910) < 0.5;
      for (let y = Math.max(1, Math.min(top, gOld) - 3); y <= Math.min(H - 2, Math.max(top, gOld) + 9); y++) {
        let bb;
        if (y <= top) bb = y === top ? (d <= R || shore ? B.SAND : grassy ? B.GRASS : B.SAND) : y >= top - 2 ? (shore || !grassy ? B.SAND : B.DIRT) : B.SANDSTONE;
        else if (d <= R && y <= g0) bb = B.WATER;
        else bb = B.AIR;
        w.data[col + y] = bb;
      }
      w.ground[xx * D + zz] = top; w.biome[xx * D + zz] = BIOME.FOREST; w.grassTint.set(LUSH, (xx * D + zz) * 3); w.foliageTint.set(LUSH_F, (xx * D + zz) * 3);
      if (d > R && top + 1 < H) { const h = hash2(xx, zz, 911); if (shore && h < 0.5) w.data[col + top + 1] = B.PAPYRUS; else if (!shore && grassy && h < 0.3) w.data[col + top + 1] = B.TALL_GRASS; else if (!shore && grassy && h > 0.96) w.data[col + top + 1] = B.LOTUS; }
      mask[xx * D + zz] = 1;
    }
    // palms all round the water, and sometimes a golden chest in their shade
    const n = 5 + Math.floor(r() * 4); const palms = [];
    for (let k = 0; k < n * 3 && palms.length < n; k++) {
      const a = r() * TAU, d = R + 1.8 + r() * 3.6; const px = Math.round(x + Math.cos(a) * d), pz = Math.round(z + Math.sin(a) * d);
      if (palms.some((p) => Math.hypot(p[0] - px, p[1] - pz) < 2.8)) continue; const g = w.ground[px * D + pz]; const tb = w.get(px, g, pz);
      if (tb !== B.GRASS && tb !== B.SAND) continue; w.setRaw(px, g + 1, pz, B.AIR); palm(w, px, g + 1, pz, r); palms.push([px, pz]);
    }
    const oasis = { x: x + 0.5, z: z + 0.5, y: g0, r: R };
    if (w.oases.length % 2 === 0 && palms.length) { const [px, pz] = palms[0]; const a = Math.atan2(pz - z, px - x); const cx = Math.round(px - Math.cos(a)), cz = Math.round(pz - Math.sin(a)); const g = w.ground[cx * D + cz]; if (w.get(cx, g + 1, cz) === B.AIR || IS_CROSS[w.get(cx, g + 1, cz)]) { w.setRaw(cx, g + 1, cz, B.TREASURE); w.crates.push({ x: cx, y: g + 1, z: cz }); } }
    w.oases.push(oasis);
  }
}

// ---------------------------------------------------------------- shared helpers for the big buildings
// level a rectangle (in a frame's u/v space) to height fy, blending smoothly back into the land around it
function level(w, P, u0, u1, v0, v1, fy, apron, sandy = true) {
  const { D, H } = w.K;
  for (let u = u0 - apron; u <= u1 + apron; u++) for (let v = v0 - apron; v <= v1 + apron; v++) {
    const [x, z] = P(u, v); if (x < 1 || z < 1 || x >= w.K.W - 1 || z >= D - 1) continue;
    const edge = Math.max(u0 - u, u - u1, v0 - v, v - v1); const g = w.ground[x * D + z];
    const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / (apron + 1), 0, 1));
    for (let y = Math.max(1, Math.min(g, top) - 4); y < top; y++) w.setRaw(x, y, z, y > top - 4 ? (sandy ? B.SAND : B.DIRT) : B.SANDSTONE);
    w.setRaw(x, top, z, sandy ? B.SAND : B.GRASS);
    for (let y = top + 1; y < Math.min(H, top + 30); y++) w.setRaw(x, y, z, B.AIR);
    w.ground[x * D + z] = top;
  }
}
function siteFrame(w, cx, cz) { const dx = w.camp.x - cx, dz = w.camp.z - cz; return Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1]; }
const torchOn = (S, u, v, y, base = B.SANDSTONE_BRICK) => { S(u, v, y, base); S(u, v, y + 1, B.TORCH); };

// ---------------------------------------------------------------- the Great Pyramid
// A huge stepped pyramid of unbreakable white stone with a golden top. A portico leads to a corridor and the Hall of
// Guards, where mummies wait in golden coffins. Behind them, a seal blocks the stairs down to the hidden burial chamber
// with the Pharaoh's golden coffin, heaps of treasure and the Sun Staff floating over its altar.
export function buildGreatPyramid(w, r, footprints) {
  const { W, D, H, SEA, BIOME } = w.K; const R = 19; let best = null;
  for (let pass = 0; pass < 2 && !best; pass++) for (let t = 0; t < 2600; t++) {
    const cx = 48 + Math.floor(r() * (W - 96)), cz = 48 + Math.floor(r() * (D - 96));
    const dc = Math.hypot(cx - w.camp.x, cz - w.camp.z); if (dc < 70 || dc > 178) continue;
    const b = w.biome[cx * D + cz]; if (b !== BIOME.DESERT && b !== BIOME.TUNDRA && (pass === 0 || (b !== BIOME.AUTUMN && b !== BIOME.MOUNTAIN))) continue;
    if (footprints.some((q) => Math.hypot(q.cx - cx, q.cz - cz) < (q.HU || 8) + 44)) continue;
    const [ex, ez] = siteFrame(w, cx, cz); const P = frame({ cx, cz, ex, ez });
    let mn = 999, mx = -999, sum = 0, n = 0, wet = 0, river = 0;
    for (let u = -R - 4; u <= R + 34; u += 3) for (let v = -R - 16; v <= R + 16; v += 3) {
      const [x, z] = P(u, v); if (x < 3 || z < 3 || x > W - 4 || z > D - 4) { wet += 9; continue; }
      const i = x * D + z; const h = w.ground[i]; if (w.biome[i] === BIOME.RIVER || w.biome[i] === BIOME.CHERRY) river++; else if (h <= SEA + 1) wet++;
      if (u <= R + 4 && Math.abs(v) <= R + 4) { mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++; }
    }
    if (river || wet > 8 + pass * 10 || mx - mn > 16 + pass * 10) continue;
    const fy = clamp(Math.round(sum / n), SEA + 3, H - 42);
    const score = -(mx - mn) * 0.5 - wet * 2 + r() * 2 + (b === BIOME.DESERT ? 2 : 0) - Math.abs(dc - 115) * 0.02;
    if (!best || score > best.score) best = { cx, cz, ex, ez, fy, score };
  }
  if (!best) return null;
  const A = Object.assign(best, { HU: R + 5, HV: R + 17, theme: 'pyramid' }); const P = frame(A); const fy = A.fy;
  const S = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  level(w, P, -R - 4, R + 33, -R - 16, R + 16, fy, 9);
  // unbreakable foundations under the whole pyramid, so nobody can dig in from below
  for (let u = -R - 3; u <= R + 3; u++) for (let v = -R - 3; v <= R + 3; v++) for (let y = fy - 13; y <= fy; y++) S(u, v, y, B.PYRAMID_STONE);
  // the plaza: a ring of paving round the pyramid and an avenue out to the Sphinx
  for (let u = -R - 3; u <= R + 32; u++) for (let v = -R - 3; v <= R + 3; v++) { if (Math.abs(u) <= R && Math.abs(v) <= R) continue; if (u > R + 3 && Math.abs(v) > 3) continue; S(u, v, fy, u > R + 3 && Math.abs(v) === 3 ? B.GOLD_TRIM : B.SANDSTONE_BRICK); }
  // the pyramid itself, layer by layer, with a gilded top
  for (let k = 0; k <= R; k++) { const half = R - k, y = fy + 1 + k; for (let u = -half; u <= half; u++) for (let v = -half; v <= half; v++) S(u, v, y, half <= 2 ? B.GOLD_BLOCK : B.PYRAMID_STONE); }
  const inside = (u, v, y) => y <= fy || (Math.abs(u) <= R - (y - fy - 1) && Math.abs(v) <= R - (y - fy - 1));
  // a golden chest right on the very top, for anyone brave enough to climb
  S(0, 0, fy + R + 2, B.TREASURE); { const [x, z] = P(0, 0); w.crates.push({ x, y: fy + R + 2, z }); }
  // the portico in front of the door, with a winged sun over it
  for (let u = R - 4; u <= R + 2; u++) for (let v = -3; v <= 3; v++) for (let y = fy + 1; y <= fy + 8; y++) { if (inside(u, v, y)) continue; S(u, v, y, y === fy + 8 ? B.PYRAMID_STONE : u === R + 2 ? B.HIEROGLYPH : B.PYRAMID_STONE); }
  for (let v = -2; v <= 2; v++) S(R + 2, v, fy + 5, B.GOLD_TRIM);
  S(R + 2, 0, fy + 6, B.GOLD_BLOCK); for (const s of [-1, 1]) { S(R + 2, s, fy + 6, B.GOLD_TRIM); S(R + 2, s * 2, fy + 6, B.LAPIS_TILE); S(R + 2, s * 3, fy + 6, B.LAPIS_TILE); S(R + 2, s * 3, fy + 7, B.LAPIS_TILE); }
  for (const s of [-1, 1]) torchOn(S, R + 3, s * 3, fy + 1, B.GOLD_TRIM);
  // two golden shrines either side of the way in, each with a black jackal statue lying on top (the statues are models)
  const statues = [];
  for (const s of [-1, 1]) {
    for (let u = R + 4; u <= R + 8; u++) for (const v of [s * 6, s * 7]) { S(u, v, fy + 1, B.SANDSTONE_BRICK); S(u, v, fy + 2, u === R + 4 || u === R + 8 ? B.GOLD_TRIM : B.LAPIS_TILE); }
    statues.push(Object.assign(spot(P, R + 6.35, s * 6.5, fy + 3), { kind: 'jackal' }));
  }
  // the entrance corridor: 3 wide, 4 tall, carved walls and torches in little niches
  for (let u = 13; u <= R + 2; u++) for (let v = -2; v <= 2; v++) for (let y = fy; y <= fy + 4; y++) {
    if (y === fy) { S(u, v, y, Math.abs(v) <= 1 ? B.SANDSTONE_BRICK : B.PYRAMID_STONE); continue; }
    if (Math.abs(v) <= 1) S(u, v, y, B.AIR); else S(u, v, y, (u - 13) % 3 === 1 && y === fy + 1 && u < R ? B.TORCH : y === fy + 2 || y === fy + 3 ? B.HIEROGLYPH : y === fy + 4 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  }
  // the Hall of Guards
  const HU0 = 4, HU1 = 12;
  for (let u = HU0 - 1; u <= HU1 + 1; u++) for (let v = -9; v <= 9; v++) for (let y = fy; y <= fy + 7; y++) {
    const room = u >= HU0 && u <= HU1 && Math.abs(v) <= 8 && y >= fy + 1 && y <= fy + 6;
    if (room) S(u, v, y, B.AIR);
    else if (y === fy) S(u, v, y, Math.abs(v) <= 1 ? B.LAPIS_TILE : Math.abs(v) === 2 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
    else if (y === fy + 7) S(u, v, y, B.LAPIS_TILE);
    else if (u === HU0 - 1) S(u, v, y, y === fy + 5 ? B.GOLD_TRIM : y === fy + 2 || y === fy + 3 || Math.abs(v) <= 4 ? B.TOMB_GLYPH : B.PYRAMID_STONE);
    else S(u, v, y, y === fy + 5 ? B.GOLD_TRIM : y === fy + 2 || y === fy + 3 ? B.HIEROGLYPH : B.SANDSTONE_BRICK);
  }
  for (let v = -1; v <= 1; v++) for (let y = fy + 1; y <= fy + 4; y++) S(HU1 + 1, v, y, B.AIR);
  S(8, 0, fy + 7, B.LAMP_GOLD);
  // columns with gold bands
  for (const [u0, v0] of [[6, 5], [6, -6], [9, 5], [9, -6]]) for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) for (let y = fy + 1; y <= fy + 6; y++) S(u0 + du, v0 + dv, y, y === fy + 6 ? B.LAPIS_TILE : y === fy + 5 ? B.GOLD_TRIM : y === fy + 3 ? B.HIEROGLYPH : B.SANDSTONE_BRICK);
  // four alcoves, each with a golden coffin standing upright: the mummy guards sleep here
  const guards = [];
  for (const s of [-1, 1]) for (const u0 of [5, 10]) {
    for (const u of [u0, u0 + 1]) { for (let y = fy + 1; y <= fy + 3; y++) S(u, s * 9, y, B.AIR); S(u, s * 9, fy + 4, B.GOLD_TRIM); S(u, s * 10, fy + 1, B.LAPIS_TILE); S(u, s * 10, fy + 2, B.GOLD_BLOCK); S(u, s * 10, fy + 3, B.GOLD_BLOCK); S(u, s * 10, fy + 4, B.SANDSTONE_BRICK); }
    guards.push(spot(P, u0 + 0.5, s * 9, fy + 1));
  }
  // braziers in the corners and the guardian statues beside the seal
  for (const [u, v] of [[HU0, 8], [HU0, -8], [HU1, 8], [HU1, -8]]) torchOn(S, u, v, fy + 1);
  for (const s of [-1, 1]) { S(HU0, s * 3, fy + 1, B.GOLD_TRIM); statues.push(Object.assign(spot(P, HU0, s * 3, fy + 2), { kind: 'ka' })); }
  // the seal: an unbreakable stone door with a golden eye. It crumbles once every mummy guard is beaten
  const seal = []; for (let v = -1; v <= 1; v++) for (let y = fy + 1; y <= fy + 3; y++) { S(HU0 - 1, v, y, B.TOMB_SEAL); const [x, z] = P(HU0 - 1, v); seal.push([x, y, z]); }
  for (let v = -2; v <= 2; v++) S(HU0 - 1, v, fy + 4, B.GOLD_TRIM);
  guards.push(Object.assign(spot(P, HU0 + 1.5, 0, fy + 1), { captain: true }));
  // the side treasure rooms
  for (const s of [-1, 1]) {
    for (const v of [s * 9, s * 10, s * 11]) for (let y = fy + 1; y <= fy + 2; y++) S(8, v, y, B.AIR);
    for (let u = 5; u <= 11; u++) for (let a = 11; a <= 15; a++) for (let y = fy; y <= fy + 4; y++) {
      const v = s * a; const room = u >= 6 && u <= 10 && a >= 12 && a <= 14 && y >= fy + 1 && y <= fy + 3;
      if (room) S(u, v, y, B.AIR); else if (y === fy) S(u, v, y, B.SANDSTONE_BRICK); else if (y === fy + 4) S(u, v, y, B.PYRAMID_STONE); else if (!(u === 8 && a === 11 && y <= fy + 2)) S(u, v, y, y === fy + 2 ? B.HIEROGLYPH : B.SANDSTONE_BRICK);
    }
    for (const u of [7, 9]) { S(u, s * 14, fy + 1, B.TREASURE); const [x, z] = P(u, s * 14); w.crates.push({ x, y: fy + 1, z }); }
    S(6, s * 12, fy + 1, B.CLAY); S(10, s * 12, fy + 1, B.CLAY); S(6, s * 14, fy + 1, B.GOLD_BLOCK); S(10, s * 14, fy + 1, B.GOLD_BLOCK); S(6, s * 14, fy + 2, B.GOLD_BLOCK);
    S(8, s * 14, fy + 1, B.TORCH);
  }
  // the stairs down behind the seal
  for (let i = 1; i <= 9; i++) {
    const u = HU0 - 1 - i, fl = fy - i;
    for (let v = -2; v <= 2; v++) for (let y = fl; y <= fl + 5; y++) {
      const wall = Math.abs(v) === 2;
      if (y === fl) S(u, v, y, wall ? B.PYRAMID_STONE : B.SANDSTONE_BRICK);
      else if (y <= fl + 4) S(u, v, y, wall ? (i % 3 === 0 && y === fl + 1 ? B.TORCH : y === fl + 2 ? B.TOMB_GLYPH : B.PYRAMID_STONE) : B.AIR);
      else S(u, v, y, B.PYRAMID_STONE);
    }
  }
  // the burial chamber: lapis floor with a golden sun, a starry ceiling, carved walls and columns
  const C0 = -17, C1 = HU0 - 11, cu = Math.round((C0 + C1) / 2), Y0 = fy - 9;
  for (let u = C0 - 1; u <= C1 + 1; u++) for (let v = -10; v <= 10; v++) for (let y = Y0; y <= fy; y++) {
    const room = u >= C0 && u <= C1 && Math.abs(v) <= 9 && y > Y0 && y < fy;
    if (room) { S(u, v, y, B.AIR); continue; }
    if (y === Y0) { const edge = u === C0 + 1 || u === C1 - 1 || Math.abs(v) === 8; const d = Math.hypot(u - cu, v); S(u, v, y, d <= 2.6 ? B.GOLD_BLOCK : edge && u >= C0 + 1 && u <= C1 - 1 && Math.abs(v) <= 8 ? B.GOLD_TRIM : B.LAPIS_TILE); }
    else if (y === fy) S(u, v, y, B.LAPIS_TILE);
    else S(u, v, y, y === Y0 + 5 ? B.GOLD_TRIM : y >= Y0 + 2 && y <= Y0 + 4 ? B.TOMB_GLYPH : B.PYRAMID_STONE);
  }
  for (let v = -1; v <= 1; v++) for (let y = Y0 + 1; y <= Y0 + 4; y++) S(C1 + 1, v, y, B.AIR);
  for (const [u0, v0] of [[C0 + 2, 5], [C0 + 2, -6], [C1 - 3, 5], [C1 - 3, -6]]) for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) for (let y = Y0 + 1; y < fy; y++) S(u0 + du, v0 + dv, y, y === fy - 1 ? B.GOLD_TRIM : y === Y0 + 1 ? B.LAPIS_TILE : y === Y0 + 3 || y === Y0 + 4 ? B.TOMB_GLYPH : B.PYRAMID_STONE);
  for (const u of [C0 + 3, cu, C1 - 2]) for (const s of [-1, 1]) S(u, s * 10, fy - 6, B.LAMP_GOLD);
  // the altar of the Sun Staff, with two braziers
  for (let du = -2; du <= 2; du++) for (let dv = -2; dv <= 2; dv++) S(cu + du, dv, Y0 + 1, B.SANDSTONE_BRICK);
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) S(cu + du, dv, Y0 + 2, B.GOLD_TRIM);
  for (const s of [-1, 1]) torchOn(S, cu, s * 4, Y0 + 1, B.GOLD_TRIM);
  // the Pharaoh's golden coffin at the back, and the chest with the Golden Mask in front of it
  for (let u = C0; u <= C0 + 1; u++) for (let v = -1; v <= 1; v++) { S(u, v, Y0 + 1, B.GOLD_BLOCK); S(u, v, Y0 + 2, v === 0 ? B.LAPIS_TILE : B.GOLD_BLOCK); }
  S(C0, 0, Y0 + 3, B.GOLD_BLOCK);
  S(C0 + 3, 0, Y0 + 1, B.TREASURE); const [mkx, mkz] = P(C0 + 3, 0); const maskChest = { x: mkx, y: Y0 + 1, z: mkz }; w.crates.push(maskChest);
  // heaps of gold, jars and more chests round the walls
  for (const [u, v] of [[C0, 9], [C0, -9], [C1, 9], [C1, -9]]) { S(u, v, Y0 + 1, B.GOLD_BLOCK); S(u, v, Y0 + 2, B.GOLD_BLOCK); S(u + (u === C0 ? 1 : -1), v, Y0 + 1, B.GOLD_BLOCK); }
  for (const [u, v] of [[C0 + 1, 7], [C0 + 1, -7], [C1 - 1, 7], [C1 - 1, -7]]) { S(u, v, Y0 + 1, B.TREASURE); const [x, z] = P(u, v); w.crates.push({ x, y: Y0 + 1, z }); }
  for (let u = cu - 2; u <= cu + 2; u += 2) for (const s of [-1, 1]) S(u, s * 9, Y0 + 1, B.CLAY);
  // two little queens' pyramids beside the great one; one has a tiny tomb with a chest inside
  const queens = [];
  for (const s of [-1, 1]) {
    const qv = s * (R + 10), q = 6;
    for (let k = 0; k <= q; k++) { const half = q - k, y = fy + 1 + k; for (let u = -half; u <= half; u++) for (let v = -half; v <= half; v++) S(u, qv + v, y, half <= 1 ? B.GOLD_BLOCK : B.SANDSTONE_BRICK); }
    for (let u = -q - 1; u <= q + 1; u++) for (let v = -q - 1; v <= q + 1; v++) if (Math.max(Math.abs(u), Math.abs(v)) === q + 1) S(u, qv + v, fy, B.SANDSTONE_BRICK);
    if (s > 0) {
      for (let u = 1; u <= q; u++) for (let y = fy + 1; y <= fy + 2; y++) S(u, qv, y, B.AIR);
      for (let u = -2; u <= 1; u++) for (let v = -2; v <= 2; v++) for (let y = fy + 1; y <= fy + 3; y++) S(u, qv + v, y, B.AIR);
      for (let u = -2; u <= 1; u++) for (let v = -2; v <= 2; v++) S(u, qv + v, fy, B.LAPIS_TILE);
      S(-2, qv, fy + 1, B.TREASURE); const [x, z] = P(-2, qv); w.crates.push({ x, y: fy + 1, z }); S(-2, qv - 2, fy + 1, B.TORCH); S(-2, qv + 2, fy + 1, B.GOLD_BLOCK);
    }
    queens.push(spot(P, 0, qv, fy + q + 2));
  }
  footprints.push(A);
  const pd = (u, v, y) => spot(P, u, v, y);
  w.pyramid = {
    A: { cx: A.cx, cz: A.cz, ex: A.ex, ez: A.ez }, cx: A.cx + 0.5, cz: A.cz + 0.5, fy, R, top: fy + R + 1, yaw: Math.atan2(A.ex, A.ez),
    door: pd(R + 4, 0, fy + 1), hall: pd(8, 0, fy + 1), hallU: [HU0, HU1], seal, guards, maskChest, queens,
    staff: pd(cu, 0, Y0 + 3), chamber: pd(cu, 0, Y0 + 1), stairs: pd(HU0 - 5, 0, fy - 3), explorer: pd(R + 6, -3.5, fy + 1), statues,
  };
  // the Sphinx lies a little way in front, looking out over the desert
  try { buildSphinx(w, A, P, R + 17, -14, fy, footprints); } catch (e) { w.sphinx = null; console.warn('sphinx', e); }
  return A;
}

// ---------------------------------------------------------------- the Sphinx: a lion's body and a royal head, painted headdress and all
function buildSphinx(w, A, P, su0, sv0, fy, footprints) {
  const T = (su, sv, y, b) => { const [x, z] = P(su0 + su, sv0 + sv); w.setRaw(x, y, z, b); };
  const has = new Set(); const key = (a, b, c) => a + ',' + b + ',' + c;
  const put = (su, sv, y, b) => { T(su, sv, y, b); has.add(key(su, sv, y)); };
  const ell = (cu, cy, cv, ru, ry, rv, b, yMin = fy + 2) => { for (let su = Math.floor(cu - ru); su <= Math.ceil(cu + ru); su++) for (let y = Math.max(yMin, Math.floor(cy - ry)); y <= Math.ceil(cy + ry); y++) for (let sv = Math.floor(cv - rv); sv <= Math.ceil(cv + rv); sv++) { const e = ((su - cu) / ru) ** 2 + ((y - cy) / ry) ** 2 + ((sv - cv) / rv) ** 2; if (e <= 1) put(su, sv, y, b); } };
  for (let su = -16; su <= 16; su++) for (let sv = -8; sv <= 8; sv++) { T(su, sv, fy + 1, Math.abs(sv) === 8 || Math.abs(su) === 16 ? B.SANDSTONE_BRICK : B.SANDSTONE); for (let y = fy + 2; y <= fy + 18; y++) T(su, sv, y, B.AIR); }
  // body, haunches, folded back legs and the long front legs with big paws
  ell(-3, fy + 5, 0, 12, 4.4, 5.4, B.SANDSTONE);
  for (const s of [-1, 1]) { ell(-10, fy + 4, s * 4.2, 4, 3.3, 2.6, B.SANDSTONE); for (let su = -13; su <= -7; su++) for (let y = fy + 2; y <= fy + 3; y++) put(su, s * 6, y, B.SANDSTONE); }
  for (const s of [-1, 1]) for (let su = 2; su <= 13; su++) for (let a = 3; a <= 6; a++) for (let y = fy + 2; y <= fy + 3; y++) { if (su >= 12 && y === fy + 3 && (a === 3 || a === 6)) continue; put(su, s * a, y, su === 13 && (a === 4 || a === 5) && y === fy + 2 ? B.SANDSTONE_BRICK : B.SANDSTONE); }
  ell(5, fy + 6, 0, 3.6, 4.4, 4.4, B.SANDSTONE);
  for (let su = 4; su <= 8; su++) for (let sv = -3; sv <= 3; sv++) for (let y = fy + 8; y <= fy + 10; y++) put(su, sv, y, B.SANDSTONE);
  // the head and face
  for (let su = 5; su <= 9; su++) for (let sv = -3; sv <= 3; sv++) for (let y = fy + 11; y <= fy + 15; y++) put(su, sv, y, B.SANDSTONE);
  for (const s of [-1, 1]) { put(9, s * 2, fy + 13, B.CLOTH_BLACK); put(9, s * 1, fy + 14, B.SANDSTONE_BRICK); put(9, s * 2, fy + 14, B.SANDSTONE_BRICK); put(9, s * 3, fy + 13, B.SANDSTONE_BRICK); }
  put(10, 0, fy + 12, B.SANDSTONE); put(10, 0, fy + 13, B.SANDSTONE); put(9, 0, fy + 11, B.SANDSTONE_BRICK); put(9, -1, fy + 11, B.SANDSTONE_BRICK); put(9, 1, fy + 11, B.SANDSTONE_BRICK);
  for (let y = fy + 8; y <= fy + 10; y++) put(9, 0, y, y === fy + 8 ? B.GOLD_TRIM : B.LAPIS_TILE);
  // the striped royal headdress: over the top, down the sides onto the chest, and fanning out behind
  const stripe = (y) => ((y - fy) % 2 === 0 ? B.GOLD_BLOCK : B.LAPIS_TILE);
  for (let su = 4; su <= 9; su++) for (let sv = -4; sv <= 4; sv++) put(su, sv, fy + 16, su === 9 ? B.GOLD_BLOCK : stripe(fy + 16));
  for (const s of [-1, 1]) for (let su = 4; su <= 8; su++) for (let y = fy + 9; y <= fy + 15; y++) put(su, s * 4, y, stripe(y));
  for (const s of [-1, 1]) for (let y = fy + 7; y <= fy + 10; y++) { put(8, s * 4, y, stripe(y)); put(7, s * 4, y, stripe(y)); }
  for (let sv = -5; sv <= 5; sv++) for (let y = fy + 9; y <= fy + 15; y++) { if (Math.abs(sv) === 5 && y > fy + 13) continue; put(3, sv, y, stripe(y)); }
  for (let sv = -4; sv <= 4; sv++) for (let y = fy + 10; y <= fy + 15; y++) put(4, sv, y, stripe(y));
  for (let sv = -3; sv <= 3; sv++) put(9, sv, fy + 15, B.GOLD_BLOCK);
  put(10, 0, fy + 15, B.GOLD_TRIM); put(10, 0, fy + 16, B.GOLD_TRIM);
  // the tail curls along its side
  for (let su = -15; su <= -6; su++) put(su, 6 + (su < -12 ? 1 : 0), fy + 2, B.SANDSTONE); put(-6, 6, fy + 3, B.SANDSTONE_BRICK);
  void has;
  const yaw = Math.atan2(A.ex, A.ez);
  const S2 = { cx: 0, cz: 0 }; const [cx, cz] = P(su0, sv0); Object.assign(S2, { cx, cz, ex: A.ex, ez: A.ez, HU: 16, HV: 8, fy, theme: 'sphinx' }); footprints.push(S2);
  w.sphinx = { x: cx + 0.5, z: cz + 0.5, y: fy + 1, yaw, riddle: spot(P, su0 + 16, sv0, fy + 1), face: spot(P, su0 + 10, sv0, fy + 13) };
}

// ---------------------------------------------------------------- the Temple of the Sun, where the gods of Egypt wait
// A tall gateway with flags and a winged sun, a courtyard with colonnades, a dim hall of great columns under a starry
// ceiling, and at the back Ra's throne in front of a glowing sun disc. Obelisks and little sphinxes line the way in.
export function buildTemple(w, r, footprints, okLand, clearOf) {
  const { W, D, H, SEA } = w.K; const HU = 16, HV = 11; const Pm = w.pyramid;
  const test = (minCamp, maxCamp) => (x, z) => { const d = Math.hypot(x - w.camp.x, z - w.camp.z); return d > minCamp && d < maxCamp && okLand(x, z) && clearOf(x, z) && footprints.every((q) => Math.hypot(q.cx - x, q.cz - z) > (q.HU || 8) + 30) && (!Pm || Math.hypot(Pm.cx - x, Pm.cz - z) > 75); };
  const s = findSite(w, r, HU + 12, HV + 2, test(48, 150), null, 9, 1200, 4) || findSite(w, r, HU + 12, HV + 2, test(40, 175), null, 16, 2000, 10);
  if (!s) return null;
  const A = Object.assign(s, { HU: HU + 6, HV: HV + 2, theme: 'temple' }); const P = frame(A); const fy = A.fy;
  const S = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  level(w, P, -HU - 1, HU + 18, -HV - 2, HV + 2, fy, 6);
  for (let u = -HU; u <= HU; u++) for (let v = -HV; v <= HV; v++) S(u, v, fy, Math.abs(v) <= 1 && u > -HU + 5 ? B.LAPIS_TILE : B.SANDSTONE_BRICK);
  for (let u = HU + 1; u <= HU + 17; u++) for (let v = -2; v <= 2; v++) S(u, v, fy, Math.abs(v) === 2 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  // outer walls
  for (let u = -HU; u <= HU - 4; u++) for (const v of [-HV, HV]) for (let y = fy + 1; y <= fy + 9; y++) S(u, v, y, y === fy + 4 || y === fy + 5 ? B.HIEROGLYPH : y === fy + 9 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  for (let v = -HV; v <= HV; v++) for (let y = fy + 1; y <= fy + 13; y++) S(-HU, v, y, y === fy + 13 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  // the pylon gateway: two great towers, carved all over, with flags in front
  for (let u = HU - 3; u <= HU; u++) for (const s of [-1, 1]) for (let a = 3; a <= HV; a++) for (let y = fy + 1; y <= fy + 13; y++) {
    const inset = Math.floor((y - fy - 1) / 5); if (a > HV - inset) continue;
    S(u, s * a, y, y === fy + 13 ? B.GOLD_TRIM : u === HU && (y === fy + 3 || y === fy + 4 || y === fy + 8 || y === fy + 9) ? B.HIEROGLYPH : u === HU && y === fy + 11 ? B.LAPIS_TILE : B.SANDSTONE_BRICK);
  }
  for (let u = HU - 3; u <= HU; u++) for (let v = -2; v <= 2; v++) for (let y = fy + 8; y <= fy + 11; y++) S(u, v, y, y === fy + 8 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  S(HU, 0, fy + 10, B.LAMP_GOLD); for (const s of [-1, 1]) { S(HU, s, fy + 10, B.GOLD_BLOCK); S(HU, s * 2, fy + 10, B.LAPIS_TILE); S(HU, s * 2, fy + 9, B.LAPIS_TILE); }
  for (const v of [-9, -5, 5, 9]) { for (let y = fy + 1; y <= fy + 16; y++) S(HU + 1, v, y, B.PALM_LOG); for (let y = fy + 14; y <= fy + 16; y++) S(HU + 2, v, y, v < 0 ? B.CLOTH_BLUE : B.CLOTH_RED); S(HU + 3, v, fy + 15, v < 0 ? B.CLOTH_BLUE : B.CLOTH_RED); }
  // obelisks and an avenue of little sphinxes
  for (const s of [-1, 1]) {
    const ou = HU + 4, ov = s * 6;
    for (let du = -1; du <= 2; du++) for (let dv = -1; dv <= 2; dv++) S(ou + du, ov + dv, fy + 1, B.SANDSTONE_BRICK);
    for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) { for (let y = fy + 2; y <= fy + 12; y++) S(ou + du, ov + dv, y, B.OBELISK); S(ou + du, ov + dv, fy + 13, B.GOLD_BLOCK); }
    for (let u = HU + 8; u <= HU + 16; u += 4) { const v = s * 4; S(u, v, fy + 1, B.SANDSTONE_BRICK); S(u + 1, v, fy + 1, B.SANDSTONE_BRICK); S(u + 2, v, fy + 1, B.SANDSTONE_BRICK); S(u, v, fy + 2, B.SANDSTONE); S(u + 1, v, fy + 2, B.SANDSTONE); S(u + 2, v, fy + 2, B.SANDSTONE_BRICK); S(u + 2, v, fy + 3, B.SANDSTONE_BRICK); }
  }
  // the courtyard colonnades
  for (const s of [-1, 1]) {
    for (let u = 3; u <= HU - 4; u += 3) { for (let y = fy + 1; y <= fy + 6; y++) S(u, s * (HV - 2), y, y === fy + 6 ? B.LAPIS_TILE : y === fy + 5 ? B.GOLD_TRIM : y === fy + 3 ? B.HIEROGLYPH : B.SANDSTONE); }
    for (let u = 2; u <= HU - 4; u++) for (const a of [HV - 2, HV - 1]) S(u, s * a, fy + 7, B.SANDSTONE_BRICK);
  }
  // the great hall of columns, under a starry ceiling with shafts of sunlight
  for (let u = -HU + 6; u <= 1; u++) for (let v = -HV + 1; v <= HV - 1; v++) S(u, v, fy + 10, (v === 0 && (u === -3 || u === -8)) ? B.AIR : B.LAPIS_TILE);
  for (let u = -HU + 6; u <= 1; u++) for (let v = -HV + 1; v <= HV - 1; v++) S(u, v, fy + 11, (v === 0 && (u === -3 || u === -8)) ? B.AIR : B.SANDSTONE_BRICK);
  for (const u0 of [-1, -6]) for (const v0 of [-4, 3, -8, 7]) for (let du = 0; du <= 1; du++) for (let dv = 0; dv <= 1; dv++) for (let y = fy + 1; y <= fy + 9; y++) S(u0 + du, v0 + dv, y, y === fy + 9 ? B.GOLD_TRIM : y === fy + 8 ? B.LAPIS_TILE : y === fy + 4 || y === fy + 5 ? B.HIEROGLYPH : B.SANDSTONE);
  // the sanctuary: Ra's throne on a dais, before a great glowing sun disc
  for (let u = -HU + 1; u <= -HU + 5; u++) for (let v = -5; v <= 5; v++) S(u, v, fy + 1, B.SANDSTONE_BRICK);
  for (let u = -HU + 1; u <= -HU + 3; u++) for (let v = -3; v <= 3; v++) S(u, v, fy + 2, B.GOLD_TRIM);
  S(-HU + 2, 0, fy + 3, B.GOLD_BLOCK); for (let y = fy + 3; y <= fy + 5; y++) S(-HU + 1, 0, y, B.GOLD_BLOCK); S(-HU + 1, -1, fy + 3, B.GOLD_BLOCK); S(-HU + 1, 1, fy + 3, B.GOLD_BLOCK);
  for (let v = -4; v <= 4; v++) for (let y = fy + 5; y <= fy + 13; y++) { const d = Math.hypot(v, y - (fy + 9)); if (d <= 1.2) S(-HU, v, y, B.LAMP_GOLD); else if (d <= 3.6) S(-HU, v, y, d > 2.8 ? B.GOLD_TRIM : B.GOLD_BLOCK); }
  for (const s of [-1, 1]) for (let a = 4; a <= 8; a++) for (let y = fy + 8; y <= fy + 10; y++) if (a - 4 <= 10 - (y - fy) + 0 && !(a === 8 && y === fy + 10)) S(-HU, s * a, y, (y - fy) % 2 ? B.LAPIS_TILE : B.GOLD_TRIM);
  for (const s of [-1, 1]) torchOn(S, -HU + 5, s * 5, fy + 1, B.GOLD_TRIM);
  for (let u = -HU + 1; u <= -HU + 5; u++) for (let v = -HV + 1; v <= HV - 1; v++) { S(u, v, fy + 14, B.SANDSTONE_BRICK); }
  for (let v = -HV + 1; v <= HV - 1; v++) for (let y = fy + 10; y <= fy + 14; y++) S(-HU + 5, v, y, y === fy + 14 ? B.SANDSTONE_BRICK : Math.abs(v) <= 3 ? B.AIR : B.HIEROGLYPH);
  for (const v of [-HV, HV]) for (let u = -HU; u <= -HU + 5; u++) for (let y = fy + 10; y <= fy + 14; y++) S(u, v, y, y === fy + 14 ? B.GOLD_TRIM : B.SANDSTONE_BRICK);
  const yaw = Math.atan2(A.ex, A.ez); const g = (u, v, y) => Object.assign(spot(P, u, v, y), { yaw });
  A.yaw = yaw; footprints.push(A);
  w.temple = { cx: A.cx + 0.5, cz: A.cz + 0.5, fy, yaw, gate: spot(P, HU + 2, 0, fy + 16), gods: { thoth: g(3.5, 0, fy + 1), anubis: g(8.5, -5.5, fy + 1), bastet: g(8.5, 5.5, fy + 1), ra: g(-HU + 2.5, 0, fy + 3) } };
  return A;
}

// ---------------------------------------------------------------- the village by the Nile
// Mud-brick houses with flat roofs and striped awnings, the Queen's palace, a market, a well, wheat fields watered from
// the river, a wooden jetty and a sailing boat with a big white sail.
export function buildEgyptVillage(w, r, footprints, okLand, clearOf, nile) {
  const { W, D, H, SEA, BIOME } = w.K; let best = null;
  for (let pass = 0; pass < 3 && !best; pass++) for (let t = 0; t < 2400; t++) {
    const cz = 30 + Math.floor(r() * (D - 60)); const side = r() < 0.5 ? -1 : 1; const off = 15 + r() * 8 + pass * 5;
    const cx = Math.round(nile.xAt(cz) - side * (nile.hw(cz) + off)); if (cx < 30 || cx > W - 30) continue;
    if (!okLand(cx, cz) || !clearOf(cx, cz)) continue;
    const dc = Math.hypot(cx - w.camp.x, cz - w.camp.z); if (dc < 34 || dc > 150) continue;
    if (footprints.some((q) => Math.hypot(q.cx - cx, q.cz - cz) < (q.HU || 8) + 24)) continue;
    const ex = side, ez = 0; const P = frame({ cx, cz, ex, ez });
    let mn = 999, mx = -999, sum = 0, n = 0, wet = 0;
    for (let u = -15; u <= 8; u += 2) for (let v = -15; v <= 15; v += 2) { const [x, z] = P(u, v); const i = x * D + z; const h = w.ground[i]; if (h <= SEA || w.biome[i] === BIOME.RIVER) wet++; mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++; }
    if (wet > 2 + pass * 3 || mx - mn > 6 + pass * 4) continue;
    const sc = -(mx - mn) * 0.5 - wet + r();
    if (!best || sc > best.sc) best = { cx, cz, ex, ez, sc, fy: clamp(Math.round(sum / n), SEA + 1, H - 30) };
  }
  if (!best) return null;
  const A = Object.assign(best, { HU: 14, HV: 15, theme: 'village_e' }); const P = frame(A); const fy = A.fy;
  const S = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  level(w, P, -16, 9, -16, 16, fy, 4, false);
  for (let u = -16; u <= 9; u++) for (let v = -16; v <= 16; v++) { const path = Math.abs(v) <= 1 || (u >= -3 && u <= 2 && Math.abs(v) <= 8); if (path) S(u, v, fy, hash2(u, v, 77) < 0.7 ? B.SAND : B.SANDSTONE_BRICK); }
  // a flat-roofed mud-brick house with a striped awning and a little roof terrace
  const house = (u0, v0, doorV) => {
    for (let u = u0; u <= u0 + 4; u++) for (let v = v0; v <= v0 + 4; v++) {
      const wall = u === u0 || u === u0 + 4 || v === v0 || v === v0 + 4; S(u, v, fy, B.SANDSTONE_BRICK);
      for (let y = fy + 1; y <= fy + 4; y++) S(u, v, y, wall ? (y === fy + 4 ? B.SANDSTONE_BRICK : B.MUD_BRICK) : B.AIR);
      S(u, v, fy + 5, wall ? B.MUD_BRICK : B.SANDSTONE_BRICK); if (wall && (u + v) % 2 === 0) S(u, v, fy + 6, B.MUD_BRICK);
    }
    const dv = doorV > 0 ? v0 + 4 : v0; S(u0 + 2, dv, fy + 1, B.AIR); S(u0 + 2, dv, fy + 2, B.AIR);
    for (const u of [u0, u0 + 4]) S(u, v0 + 2, fy + 3, B.AIR);
    const ov = doorV > 0 ? dv + 1 : dv - 1; const cloth = [B.CLOTH_BLUE, B.CLOTH_RED, B.CLOTH_GREEN, B.CLOTH_YELLOW][Math.floor(r() * 4)];
    for (let u = u0 + 1; u <= u0 + 3; u++) S(u, ov, fy + 3, u === u0 + 2 ? B.CLOTH_WHITE : cloth);
    S(u0 + 1, v0 + 2, fy + 1, B.CLAY); S(u0 + 3, v0 + 1, fy + 1, B.THATCH);
  };
  house(-4, -15, 1); house(3, -15, 1); house(-4, 11, -1); house(3, 11, -1);
  // the Queen's palace: columns with golden tops, a cornice of gold, a throne and red rugs inside
  for (let u = -16; u <= -8; u++) for (let v = -7; v <= 7; v++) {
    const wall = u === -16 || u === -8 || Math.abs(v) === 7; S(u, v, fy, Math.abs(v) <= 1 && !wall ? B.CLOTH_RED : B.SANDSTONE_BRICK);
    for (let y = fy + 1; y <= fy + 6; y++) S(u, v, y, wall ? (y === fy + 6 ? B.GOLD_TRIM : y === fy + 5 ? B.LAPIS_TILE : B.SANDSTONE_BRICK) : B.AIR);
    S(u, v, fy + 7, wall ? B.SANDSTONE_BRICK : B.SANDSTONE_BRICK);
  }
  for (let v = -1; v <= 1; v++) for (let y = fy + 1; y <= fy + 3; y++) S(-8, v, y, B.AIR);
  for (const v of [-6, -3, 3, 6]) for (let y = fy + 1; y <= fy + 6; y++) S(-6, v, y, y === fy + 6 ? B.GOLD_TRIM : y === fy + 5 ? B.LAPIS_TILE : y === fy + 3 ? B.HIEROGLYPH : B.SANDSTONE);
  for (let u = -7; u <= -6; u++) for (let v = -7; v <= 7; v++) S(u, v, fy + 7, B.SANDSTONE_BRICK);
  S(-15, 0, fy + 1, B.GOLD_BLOCK); S(-16, 0, fy + 2, B.GOLD_BLOCK); S(-16, 0, fy + 3, B.GOLD_BLOCK); S(-15, -1, fy + 1, B.GOLD_TRIM); S(-15, 1, fy + 1, B.GOLD_TRIM);
  for (const v of [-5, 5]) torchOn(S, -14, v, fy + 1, B.GOLD_TRIM);
  for (let v = -6; v <= 6; v++) S(-16, v, fy + 8, (v + 6) % 3 === 0 ? B.CLOTH_BLUE : B.AIR);
  // the well in the square
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) { const c = !du && !dv; for (let y = fy - 3; y < fy; y++) S(du, dv, y, c ? B.WATER : B.SANDSTONE_BRICK); S(du, dv, fy, c ? B.WATER : B.SANDSTONE_BRICK); S(du, dv, fy + 1, c ? B.AIR : B.SANDSTONE_BRICK); }
  for (const [du, dv] of [[-1, -1], [1, 1]]) { S(du, dv, fy + 2, B.PALM_LOG); S(du, dv, fy + 3, B.PALM_LOG); }
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) S(du, dv, fy + 4, B.THATCH);
  // market stalls with goods on their counters
  const stall = (u0, v0, c1, c2, goods) => {
    for (const [du, dv] of [[0, 0], [2, 0], [0, 2], [2, 2]]) for (let y = fy + 1; y <= fy + 3; y++) S(u0 + du, v0 + dv, y, B.PALM_LOG);
    for (let du = -1; du <= 3; du++) for (let dv = 0; dv <= 2; dv++) S(u0 + du, v0 + dv, fy + 4, (du + 1) % 2 ? c1 : c2);
    for (let dv = 0; dv <= 2; dv++) { S(u0 + 1, v0 + dv, fy + 1, B.PLANKS); S(u0 + 1, v0 + dv, fy + 2, goods[dv]); }
  };
  stall(-3, -9, B.CLOTH_RED, B.CLOTH_WHITE, [B.CLAY, B.THATCH, B.CLAY]); stall(-3, 7, B.CLOTH_BLUE, B.CLOTH_WHITE, [B.CLOTH_PURPLE, B.CLOTH_YELLOW, B.CLOTH_RED]); stall(4, -6, B.CLOTH_YELLOW, B.CLOTH_GREEN, [B.BERRY_BUSH, B.THATCH, B.LOTUS]);
  // wheat fields between the village and the river, with little channels of water
  for (let u = 4; u <= 8; u++) for (const s of [-1, 1]) for (let a = 4; a <= 13; a++) {
    const v = s * a; if (u >= 3 && u <= 7 && a >= 6 && a <= 8) continue; const [x, z] = P(u, v); if (w.ground[x * D + z] !== fy) continue;
    if (a === 9) { S(u, v, fy, B.WATER); S(u, v, fy - 1, B.CLAY); S(u, v, fy + 1, B.AIR); continue; }
    if (a < 10 || u > 8) continue; S(u, v, fy, B.FARMLAND); S(u, v, fy + 1, hash2(x, z, 5) < 0.85 ? B.WHEAT_3 : B.WHEAT_2);
  }
  // palms round the edges
  for (const [u, v] of [[-12, -11], [-12, 11], [8, -15], [8, 15], [-1, -13], [-1, 13]]) { const [x, z] = P(u, v); const gy = w.ground[x * D + z]; if (Math.abs(gy - fy) <= 1 && w.get(x, gy + 1, z) === B.AIR) palm(w, x, gy + 1, z, r); }
  // the jetty out over the river and a felucca with a big triangular sail
  let jetty = null;
  { let endU = 9; for (let u = 9; u < 50; u++) { const [x, z] = P(u, 0); if (!w.inBounds(x, 0, z)) break; endU = u; if (w.get(x, SEA, z) === B.WATER && w.ground[x * D + z] <= SEA - 2) { const [x2, z2] = P(u + 3, 0); if (w.get(x2, SEA, z2) === B.WATER) { endU = u + 2; break; } } }
    if (endU < 40) {
      for (let u = 9; u <= endU; u++) for (let v = -1; v <= 1; v++) {
        const [x, z] = P(u, v); const g = w.ground[x * D + z]; const yy = Math.max(SEA + 1, g <= SEA ? SEA + 1 : g);
        if (g > fy) continue; S(u, v, yy, B.PLANKS); for (let y = yy + 1; y <= yy + 4; y++) S(u, v, y, B.AIR);
        if (Math.abs(v) === 1 && u % 3 === 0 && g <= SEA) { for (let y = g + 1; y < yy; y++) S(u, v, y, B.PALM_LOG); S(u, v, yy + 1, B.PALM_LOG); if (u % 6 === 0) S(u, v, yy + 2, B.TORCH); }
      }
      jetty = spot(P, endU - 1, 0, SEA + 2);
      const bu0 = endU - 9, bu1 = endU - 1, bv = 4; const hull = (u) => { const t = (u - bu0) / (bu1 - bu0); return 1 - Math.pow(Math.abs(t * 2 - 1), 2.6); };
      let afloat = true; for (let u = bu0 - 1; u <= bu1 + 1; u++) for (let v = bv - 2; v <= bv + 2; v++) { const [x, z] = P(u, v); if (w.get(x, SEA, z) !== B.WATER) afloat = false; }
      if (afloat) {
        for (let u = bu0 - 1; u <= bu1 + 1; u++) {
          const k = clamp(hull(u), 0, 1); const half = Math.round(0.4 + 1.4 * k);
          for (let v = bv - half; v <= bv + half; v++) { const edge = Math.abs(v - bv) === half || u === bu0 - 1 || u === bu1 + 1; S(u, v, SEA, B.DARK_PLANKS); for (let y = SEA + 1; y <= SEA + 3; y++) S(u, v, y, B.AIR); if (edge) S(u, v, SEA + 1, B.DARK_PLANKS); else S(u, v, SEA + 1, B.AIR); }
        }
        S(bu1 + 2, bv, SEA + 1, B.DARK_PLANKS); S(bu1 + 2, bv, SEA + 2, B.DARK_PLANKS); S(bu0 - 2, bv, SEA + 1, B.DARK_PLANKS);
        const mu = Math.round((bu0 + bu1) / 2) + 1; for (let y = SEA + 1; y <= SEA + 10; y++) S(mu, bv, y, B.OAK_LOG);
        for (let y = SEA + 3; y <= SEA + 11; y++) { const wd = Math.floor((y - SEA - 2) * 0.75); for (let k = 1; k <= wd; k++) S(mu - k + Math.floor((SEA + 11 - y) * 0.15), bv, y, B.CLOTH_WHITE); }
        S(mu - 1, bv, SEA + 2, B.CLAY);
      }
    }
  }
  A.yaw = Math.atan2(A.ex, A.ez); footprints.push(A);
  w.egyptVillage = { cx: A.cx + 0.5, cz: A.cz + 0.5, fy, yaw: A.yaw, queen: spot(P, -6.5, 0, fy + 1), kids: [spot(P, 1, -4, fy + 1), spot(P, 1.5, 4, fy + 1)], merchant: spot(P, -1, 8, fy + 1), jetty, gate: spot(P, 0, 0, fy + 12) };
  return A;
}

// ---------------------------------------------------------------- treasure out in the desert: half-buried statues and lost chests
export function placeDesertTreasure(w, r) {
  const { W, D, SEA, BIOME } = w.K; let n = 0;
  for (let t = 0; t < 3000 && n < 7; t++) {
    const x = 16 + Math.floor(r() * (W - 32)), z = 16 + Math.floor(r() * (D - 32)); const i = x * D + z; const b = w.biome[i];
    if (b !== BIOME.DESERT && b !== BIOME.TUNDRA && b !== BIOME.MOUNTAIN) continue; if (w.arenaAt(x, z, 6)) continue;
    if (Math.hypot(x - w.camp.x, z - w.camp.z) < 40 || w.crates.some((c) => Math.hypot(c.x - x, c.z - z) < 30)) continue;
    const g = w.ground[i]; if (g <= SEA + 2) continue;
    let ok = true; for (let a = -2; a <= 2 && ok; a++) for (let c = -2; c <= 2; c++) if (Math.abs(w.ground[(x + a) * D + z + c] - g) > 1) { ok = false; break; }
    if (!ok) continue;
    if (n % 2 === 0) {
      // a giant stone head of a long-ago king, buried up to its chin, with a chest tucked beside it
      const S = (dx, y, dz, bb) => w.setRaw(x + dx, g + y, z + dz, bb);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let y = 0; y <= 3; y++) S(dx, y, dz, B.SANDSTONE);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (Math.abs(dx) < 2 && Math.abs(dz) < 2) continue; for (let y = 1; y <= 3; y++) if (Math.abs(dx) === 2 || dz === -2) S(dx, y, dz, (y % 2) ? B.GOLD_BLOCK : B.LAPIS_TILE); }
      for (let dx = -1; dx <= 1; dx++) for (let dz = -2; dz <= 1; dz++) S(dx, 4, dz, (dz + 4) % 2 ? B.GOLD_BLOCK : B.LAPIS_TILE);
      S(-1, 2, 2, B.CLOTH_BLACK); S(1, 2, 2, B.CLOTH_BLACK); S(0, 1, 2, B.SANDSTONE); S(0, 4, 2, B.GOLD_TRIM);
      w.setRaw(x + 3, g + 1, z + 1, B.TREASURE); w.crates.push({ x: x + 3, y: g + 1, z: z + 1 });
    } else {
      // a lone chest in a ring of fallen stones
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const px = Math.round(x + Math.cos(a) * 3), pz = Math.round(z + Math.sin(a) * 3); const gg = w.ground[px * D + pz]; w.setRaw(px, gg + 1, pz, k % 2 ? B.SANDSTONE_BRICK : B.HIEROGLYPH); if (k % 3 === 0) w.setRaw(px, gg + 2, pz, B.SANDSTONE_BRICK); }
      w.setRaw(x, g + 1, z, B.TREASURE); w.crates.push({ x, y: g + 1, z });
    }
    n++;
  }
}

// after the big buildings: forget anything they paved over
export function tidyEgypt(w) {
  w.oases = (w.oases || []).filter((o) => w.get(Math.floor(o.x), o.y, Math.floor(o.z)) === B.WATER);
}
void isLeaves; void isLog; void IS_SOLID;
