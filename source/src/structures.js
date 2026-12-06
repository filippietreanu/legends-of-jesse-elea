// Gym arenas, the Grand Arena, Santa's village and the snow goblin's hut.
// Runs after the island is generated; uses its own RNG so existing islands keep their crates and Rangers.
import { B, IS_SOLID, IS_CROSS, CREST_TYPES, isCrate } from './blocks.js';
import { mulberry32, clamp } from './util.js';
import { buildNorseVillage, buildSkyHall, buildDragonLair, buildOlympus } from './norse.js';
import { buildGreatPyramid, buildTemple, buildEgyptVillage, placeDesertTreasure } from './egypt.js';
import { buildDinoLandmarks } from './dino.js';

export const GYM_ORDER = ['bloom', 'tide', 'ember', 'volt', 'stone', 'gale', 'frost', 'shade'];
const crestOf = (t) => B.CREST_BLOOM + CREST_TYPES.indexOf(t);

const THEMES = {
  bloom: { wall: B.MOSSY_COBBLE, wall2: B.COBBLE, pillar: B.OAK_LOG, cap: B.PLANKS, floor: B.GRASS, wallH: 2 },
  tide: { wall: B.SANDSTONE, wall2: B.SANDSTONE, pillar: B.GLASS, cap: B.SANDSTONE, floor: B.SAND, wallH: 2 },
  ember: { wall: B.BRICKS, wall2: B.CLAY, pillar: B.COBBLE, cap: B.CLAY, floor: B.CLAY, wallH: 2 },
  volt: { wall: B.STONE, wall2: B.COBBLE, pillar: B.GLASS, cap: B.COBBLE, floor: B.STONE, wallH: 2 },
  stone: { wall: B.COBBLE, wall2: B.STONE, pillar: B.STONE, cap: B.COBBLE, floor: B.GRAVEL, wallH: 3 },
  gale: { wall: B.PLANKS, wall2: B.BIRCH_LOG, pillar: B.BIRCH_LOG, cap: B.PLANKS, floor: B.PLANKS, wallH: 1 },
  frost: { wall: B.ICE, wall2: B.SNOW, pillar: B.ICE, cap: B.SNOW, floor: B.SNOW, wallH: 2 },
  shade: { wall: B.DARK_BRICK, wall2: B.DARK_BRICK, pillar: B.DARK_BRICK, cap: B.COBBLE, floor: B.DARK_BRICK, wallH: 3 },
  grand: { wall: B.SANDSTONE, wall2: B.SANDSTONE, pillar: B.ARENA_LINE, cap: B.GOLD_BLOCK, floor: B.SANDSTONE, wallH: 2 },
};
const BIO_PREF = { bloom: [2, 3, 4], tide: [1, 2], ember: [6, 8, 5], volt: [2, 4, 6], stone: [8, 7, 9], gale: [1, 2, 8], frost: [7, 9], shade: [3, 5] };

// local arena frame: u runs from the back wall (-HU) to the entrance (+HU), v across
export function frame(A) { const px = -A.ez, pz = A.ex; return (u, v) => [A.cx + u * A.ex + v * px, A.cz + u * A.ez + v * pz]; }
export function arenaLocal(A, x, z) { const dx = x - A.cx, dz = z - A.cz; return [dx * A.ex + dz * A.ez, dx * -A.ez + dz * A.ex]; }

export function findSite(w, r, HU, HV, ok, prefer, maxSpread = 6, tries = 700, maxWet = 3) {
  const { W, D, H, SEA, BIOME } = w.K; let best = null;
  for (let k = 0; k < tries; k++) {
    const cx = 34 + Math.floor(r() * (W - 68)), cz = 34 + Math.floor(r() * (D - 68));
    if (!ok(cx, cz)) continue;
    const dx = w.camp.x - cx, dz = w.camp.z - cz; const [ex, ez] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
    const A = { cx, cz, ex, ez }; const P = frame(A);
    let mn = 999, mx = -999, sum = 0, n = 0, wet = 0;
    for (let u = -HU - 2; u <= HU + 2; u += 2) for (let v = -HV - 2; v <= HV + 2; v += 2) {
      const [x, z] = P(u, v); if (x < 3 || z < 3 || x > W - 4 || z > D - 4) { wet += 9; continue; }
      const i = x * D + z; const h = w.ground[i], b = w.biome[i];
      if (b === BIOME.OCEAN || b === BIOME.RIVER || h <= SEA) wet++;
      mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++;
    }
    if (wet > maxWet || mx - mn > maxSpread || mx + 22 >= H) continue;
    const fy = clamp(Math.round(sum / n), SEA + 1, H - 24);
    const score = (prefer ? prefer(w.biome[cx * D + cz]) : 0) - (mx - mn) * 0.45 + r() * 0.6;
    if (!best || score > best.score) best = { cx, cz, ex, ez, fy, score };
  }
  return best;
}

export function prepGround(w, A, apron = 4) {
  const { D, H } = w.K; const P = frame(A); const { HU, HV, fy } = A; const snowy = w.xmas;
  for (let u = -HU - apron; u <= HU + apron; u++) for (let v = -HV - apron; v <= HV + apron; v++) {
    const [x, z] = P(u, v); if (!w.inBounds(x, 0, z)) continue;
    const edge = Math.max(Math.abs(u) - (HU + 1), Math.abs(v) - (HV + 1));
    const g = w.ground[x * D + z]; const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / (apron + 1), 0, 1));
    for (let y = Math.max(1, Math.min(g, top) - 3); y < top; y++) w.setRaw(x, y, z, y > top - 3 ? B.DIRT : B.STONE);
    w.setRaw(x, top, z, edge <= 0 ? B.ARENA_TILE : edge <= 2 ? B.GRAVEL : (snowy ? B.SNOW_GRASS : B.GRASS));
    for (let y = top + 1; y < Math.min(H, top + 22); y++) { const b = w.get(x, y, z); if (b !== B.AIR && !isCrate(b)) w.setRaw(x, y, z, B.AIR); else if (isCrate(b)) w.setRaw(x, y, z, B.AIR); }
    w.ground[x * D + z] = top;
  }
}

function buildArena(w, A, theme) {
  const P = frame(A); const { HU, HV, fy } = A; const T = THEMES[theme]; const grand = theme === 'grand';
  const set = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  const crest = grand ? null : crestOf(theme); const r = mulberry32(A.cx * 7919 + A.cz);
  const floor = theme === 'bloom' && w.xmas ? B.SNOW_GRASS : T.floor;
  const fu = HU - 4, fv = HV - 3; // field half-extents
  for (let u = -HU; u <= HU; u++) for (let v = -HV; v <= HV; v++) {
    const inField = Math.abs(u) <= fu && Math.abs(v) <= fv; let b = inField ? B.ARENA_TILE : floor;
    if (inField && (Math.abs(u) === fu || Math.abs(v) === fv || u === 0)) b = B.ARENA_LINE;
    const d = Math.hypot(u, v); if (inField && d > 2.4 && d < 3.4) b = B.ARENA_LINE;
    if (Math.abs(u) + Math.abs(v) <= 1) b = grand ? B.GOLD_BLOCK : crest;
    if (u <= -HU + 2 && Math.abs(v) <= 1) b = grand ? B.GOLD_BLOCK : crest; // leader's rug
    if (!inField && u > fu && Math.abs(v) <= 1) b = B.ARENA_TILE; // walkway from the gate
    set(u, v, fy, b);
  }
  if (grand) { let k = 0; for (let v = -HV + 2; v <= HV - 2; v += 3) set(-HU + 2, v, fy, crestOf(CREST_TYPES[k++ % 8])); }
  // walls with accents, an open gate in front, a tall banner wall behind the leader
  for (let u = -HU - 1; u <= HU + 1; u++) for (let v = -HV - 1; v <= HV + 1; v++) {
    if (Math.abs(u) !== HU + 1 && Math.abs(v) !== HV + 1) continue;
    if (u === HU + 1 && Math.abs(v) <= 2) continue;
    const back = u === -HU - 1; const h = back ? T.wallH + 2 : T.wallH;
    for (let y = fy + 1; y <= fy + h; y++) set(u, v, y, (u + v) % 2 ? T.wall : T.wall2);
    const accent = (u + v * 3) % 4 === 0;
    if (accent && h >= 2) set(u, v, fy + h, grand ? crestOf(CREST_TYPES[(Math.abs(u) + Math.abs(v)) % 8]) : crest);
    if (back && Math.abs(v) <= 1) for (let y = fy + 1; y <= fy + h + 1; y++) set(u, v, y, grand ? B.GOLD_BLOCK : crest);
    if (back && Math.abs(v) === 2) for (let y = fy + 1; y <= fy + h; y++) set(u, v, y, B.GOLD_BLOCK);
    if (theme === 'bloom' && !back) set(u, v, fy + h + 1, w.xmas ? B.SNOWY_PINE : B.OAK_LEAVES);
    if (theme === 'volt' && accent) set(u, v, fy + h, r() < 0.5 ? B.SUN_ORE : B.COBALT_ORE);
    if (theme === 'ember' && accent) set(u, v, fy + h + 1, B.TORCH);
    if (theme === 'shade' && accent) set(u, v, fy + h, B.CRYSTAL);
    if (theme === 'tide' && !back && (u + v) % 3 === 0) set(u, v, fy + h + 1, B.GLASS);
  }
  if (grand) for (let v = -HV; v <= HV; v++) set(-HU - 1, v, fy + T.wallH + 3, B.GOLD_BLOCK);
  // pillars: corners, mid-sides and the gate
  const pillars = [[-HU - 1, -HV - 1], [-HU - 1, HV + 1], [HU + 1, -HV - 1], [HU + 1, HV + 1], [0, -HV - 1], [0, HV + 1], [HU + 1, -3], [HU + 1, 3]];
  if (grand) pillars.push([-Math.round(HU / 2), -HV - 1], [-Math.round(HU / 2), HV + 1], [Math.round(HU / 2), -HV - 1], [Math.round(HU / 2), HV + 1]);
  pillars.forEach(([u, v], k) => {
    const ph = grand ? 7 : 5;
    for (let y = fy + 1; y <= fy + ph; y++) set(u, v, y, T.pillar);
    set(u, v, fy + ph + 1, grand ? crestOf(CREST_TYPES[k % 8]) : crest);
    set(u, v, fy + ph + 2, grand ? B.STAR : (theme === 'frost' ? B.CRYSTAL : B.LANTERN));
    if (T.pillar === B.GLASS) set(u, v, fy + 3, B.LANTERN);
    if (theme === 'gale') { const [x, z] = P(u, v); w.setRaw(x + A.ex, fy + ph, z + A.ez, B.CANVAS); w.setRaw(x + 2 * A.ex, fy + ph, z + 2 * A.ez, B.CANVAS); w.setRaw(x + A.ex, fy + ph - 1, z + A.ez, B.CANVAS); }
  });
  // gate lintel
  for (let v = -3; v <= 3; v++) set(HU + 1, v, fy + (grand ? 7 : 5), v === 0 ? (grand ? B.GOLD_BLOCK : crest) : T.cap);
  set(HU + 1, 0, fy + (grand ? 8 : 6), grand ? B.STAR : B.LANTERN);
  // theme touches inside the margins
  for (let u = -HU; u <= HU; u++) for (let v = -HV; v <= HV; v++) {
    const inField = Math.abs(u) <= fu && Math.abs(v) <= fv; if (inField || (u > fu && Math.abs(v) <= 1) || u <= -HU + 2) continue;
    const corner = Math.abs(u) >= HU - 2 && Math.abs(v) >= HV - 1;
    if (theme === 'bloom' && r() < 0.28) set(u, v, fy + 1, w.xmas ? B.POINSETTIA : [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_PINK, B.FLOWER_WHITE][Math.floor(r() * 4)]);
    if (theme === 'tide' && corner) { set(u, v, fy, B.WATER); set(u, v, fy - 1, B.SAND); }
    if (theme === 'ember' && corner) set(u, v, fy, B.SUN_ORE);
    if (theme === 'stone' && corner) { set(u, v, fy + 1, r() < 0.5 ? B.STONE : B.COBBLE); if (r() < 0.5) set(u, v, fy + 2, B.STONE); if (r() < 0.2) set(u, v, fy + 3, B.CRYSTAL); }
    if (theme === 'frost' && corner && r() < 0.6) set(u, v, fy + 1, B.ICE);
    if (theme === 'shade' && r() < 0.14) set(u, v, fy + 1, B.GLOWSHROOM);
    if (grand && corner && r() < 0.5) set(u, v, fy + 1, w.xmas ? B.POINSETTIA : B.FLOWER_YELLOW);
  }
}

export function spot(P, u, v, y) { const [x, z] = P(u, v); return { x: x + 0.5, y, z: z + 0.5 }; }
// a supply shrine by the gate: once a day it hands out Capture Orbs and a potion
function placeShrine(w, A) { const P = frame(A); const [x, z] = P(A.HU - 1, -(A.HV - 2)); w.setRaw(x, A.fy + 1, z, B.ORB_SHRINE); w.setRaw(x, A.fy + 2, z, B.AIR); A.shrine = { x, y: A.fy + 1, z }; }

export function placeStructures(w) {
  const { W, D, H, SEA, BIOME } = w.K; const r = mulberry32((w.seed ^ 0x2c1b3c6d) >>> 0);
  w.gyms = []; w.grand = null; w.village = null; w.goblin = null; const footprints = [];
  const far = (x, z, list, d) => list.every((q) => Math.hypot(q.cx - x, q.cz - z) >= d) && (!w.worldTree || Math.hypot(w.worldTree.x - x, w.worldTree.z - z) > 40);
  const okLand = (x, z) => { const b = w.biome[x * D + z]; return b !== BIOME.OCEAN && b !== BIOME.RIVER && w.ground[x * D + z] > SEA; };
  const clearOf = (x, z) => w.ruins.every((q) => Math.hypot(q.x - x, q.z - z) > 26) && (!w.giant || Math.hypot(w.giant.x - x, w.giant.z - z) > 30) && (!w.worldTree || Math.hypot(w.worldTree.x - x, w.worldTree.z - z) > 40) && !(w.dino && w.volcano && Math.hypot(w.volcano.x - x, w.volcano.z - z) < w.volcano.R + 8);
  // the Grand Arena, a short walk from camp
  {
    const HU = 14, HV = 10;
    const s = findSite(w, r, HU, HV, (x, z) => { const d = Math.hypot(x - w.camp.x, z - w.camp.z); return d > 40 && d < 78 && okLand(x, z) && clearOf(x, z); }, null, 6, 900)
      || findSite(w, r, HU, HV, (x, z) => { const d = Math.hypot(x - w.camp.x, z - w.camp.z); return d > 36 && d < 120 && okLand(x, z) && (!w.worldTree || Math.hypot(w.worldTree.x - x, w.worldTree.z - z) > 42); }, null, 10, 900)
      || (w.dino ? findSite(w, r, HU, HV, (x, z) => { const d = Math.hypot(x - w.camp.x, z - w.camp.z); return d > 30 && d < 175 && okLand(x, z) && clearOf(x, z); }, null, 16, 3000, 12) : null);
    if (s) {
      const A = Object.assign(s, { HU, HV, theme: 'grand' }); prepGround(w, A); buildArena(w, A, 'grand'); const P = frame(A);
      A.leader = spot(P, -HU + 1, 0, A.fy + 1); A.side = [spot(P, -HU + 1, -2.2, A.fy + 1), spot(P, -HU + 1, 2.2, A.fy + 1)];
      A.kids = [spot(P, HU - 2, -4, A.fy + 1), spot(P, HU - 2, 4, A.fy + 1)];
      A.foeSpot = spot(P, -4, 0, A.fy + 1); A.playerSpot = spot(P, 7, 0, A.fy + 1); A.gate = spot(P, HU + 1, 0, A.fy + 9); A.yaw = Math.atan2(A.ex, A.ez);
      placeShrine(w, A); w.grand = A; footprints.push(A);
    }
  }
  if (w.lava) buildFortress(w, r, footprints, okLand, far);
  if (w.egypt) {
    try { buildGreatPyramid(w, r, footprints); } catch (e) { w.pyramid = null; console.warn('pyramid', e); }
    try { buildTemple(w, r, footprints, okLand, clearOf); } catch (e) { w.temple = null; console.warn('temple', e); }
    try { buildEgyptVillage(w, r, footprints, okLand, clearOf, w.nile); } catch (e) { w.egyptVillage = null; console.warn('egypt village', e); }
  }
  if (w.norse) { buildSkyHall(w, r, footprints); buildNorseVillage(w, r, footprints, okLand, far, clearOf); try { buildDragonLair(w, r, footprints); } catch (e) { w.dragonLair = null; console.warn('lair', e); } try { buildOlympus(w, r, footprints); } catch (e) { w.olympus = null; console.warn('olympus', e); } }
  if (w.dino) buildDinoLandmarks(w, r, footprints, okLand, far, clearOf);
  // eight gyms spread around the island, each in a fitting biome where possible
  for (const type of GYM_ORDER) {
    const HU = 12, HV = 9;
    const test = (minD, campD = 55) => (x, z) => okLand(x, z) && clearOf(x, z) && Math.hypot(x - w.camp.x, z - w.camp.z) > campD && far(x, z, footprints, minD);
    const pref = (b) => (BIO_PREF[type].includes(b) ? 3 : 0);
    const s = findSite(w, r, HU, HV, test(62), pref, 6) || findSite(w, r, HU, HV, test(48), pref, 9) || findSite(w, r, HU, HV, test(40), pref, 13, 1400, 8)
      || findSite(w, r, HU, HV, test(34, 44), pref, 18, 2500, 14) || findSite(w, r, HU, HV, (x, z) => far(x, z, footprints, 32) && Math.hypot(x - w.camp.x, z - w.camp.z) > 40 && !(w.dino && w.volcano && Math.hypot(w.volcano.x - x, w.volcano.z - z) < w.volcano.R + 8), pref, 30, 3000, 40);
    if (!s) continue;
    const A = Object.assign(s, { HU, HV, theme: type, type, id: w.gyms.length }); prepGround(w, A); buildArena(w, A, type); const P = frame(A);
    A.leader = spot(P, -HU + 1, 0, A.fy + 1); A.apprentice = spot(P, HU - 2, HV - 2, A.fy + 1);
    A.foeSpot = spot(P, -4, 0, A.fy + 1); A.playerSpot = spot(P, 7, 0, A.fy + 1); A.gate = spot(P, HU + 1, 0, A.fy + 8); A.yaw = Math.atan2(A.ex, A.ez);
    placeShrine(w, A); w.gyms.push(A); footprints.push(A);
  }
  if (w.xmas) { buildVillage(w, r, footprints); buildGoblinHut(w, r, footprints); }
  // anything the builders paved over is gone
  w.arenas = footprints;
  if (w.egypt) try { placeDesertTreasure(w, r); } catch (e) { console.warn('treasure', e); }
  w.crates = w.crates.filter((c) => isCrate(w.get(c.x, c.y, c.z)));
  w.rangers = w.rangers.filter((g) => !w.arenaAt(g.x, g.z, 3));
}

// ---------------------------------------------------------------- Christmas Isle
function buildVillage(w, r, footprints) {
  const { D, SEA, W } = w.K; const g0 = w.giant; const cands = [];
  if (g0) for (let k = 0; k < 90; k++) { const a = r() * Math.PI * 2, d = 17 + r() * 8; cands.push([Math.round(g0.x + Math.cos(a) * d), Math.round(g0.z + Math.sin(a) * d), 2]); }
  for (let k = 0; k < 500; k++) { const a = r() * Math.PI * 2, d = 26 + r() * 80; cands.push([Math.round(w.camp.x + Math.cos(a) * d), Math.round(w.camp.z + Math.sin(a) * d), 0]); }
  let best = null;
  for (const [cx, cz, bonus] of cands) {
    if (cx < 16 || cz < 16 || cx > W - 17 || cz > D - 17) continue;
    if (footprints.some((q) => Math.hypot(q.cx - cx, q.cz - cz) < (q.HU || 6) + 16)) continue;
    if (g0 && Math.hypot(g0.x - cx, g0.z - cz) < 14) continue;
    let mn = 999, mx = -999, sum = 0, n = 0, wet = 0;
    for (let dx = -8; dx <= 8; dx += 2) for (let dz = -8; dz <= 8; dz += 2) { const i = (cx + dx) * D + cz + dz; const h = w.ground[i]; if (h <= SEA || w.biome[i] === w.K.BIOME.RIVER) wet++; mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++; }
    if (wet > 2 || mx - mn > 14) continue;
    const sc = bonus - (mx - mn) * 0.5 + r() * 0.3;
    if (!best || sc > best.sc) { const dx = w.camp.x - cx, dz = w.camp.z - cz; const [ex, ez] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1]; best = { cx, cz, ex, ez, sc, fy: Math.round(sum / n) }; }
  }
  if (!best) return;
  const A = Object.assign(best, { HU: 6, HV: 6, theme: 'village' }); prepGround(w, A, 3); const P = frame(A); const fy = A.fy;
  const set = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) set(u, v, fy, B.SNOW_GRASS);
  // Santa's workshop: plank walls, glass windows, a snowy brick roof hung with festive lights
  for (let u = -5; u <= -1; u++) for (let v = -4; v <= 4; v++) {
    const wall = u === -5 || u === -1 || Math.abs(v) === 4; if (!wall) { set(u, v, fy, B.PLANKS); continue; }
    for (let y = fy + 1; y <= fy + 4; y++) set(u, v, y, (y === fy + 2 || y === fy + 3) && (v === -2 || v === 2) && u === -1 ? B.GLASS : (Math.abs(v) === 4 && (u === -5 || u === -1) ? B.PINE_LOG : B.PLANKS));
  }
  set(-1, 0, fy + 1, B.AIR); set(-1, 0, fy + 2, B.AIR); set(-1, 1, fy + 1, B.AIR); set(-1, 1, fy + 2, B.AIR);
  for (let k = 0; k <= 3; k++) for (let v = -5 + k; v <= 5 - k; v++) for (let u = -6; u <= 0; u++) set(u, v, fy + 5 + k, Math.abs(v) === 5 - k ? B.SNOW : B.BRICKS);
  for (let v = -5; v <= 5; v++) set(0, v, fy + 4, B.LIGHTS);
  set(0, -1, fy + 3, B.LANTERN); set(0, 2, fy + 3, B.LANTERN);
  for (const [u, v] of [[1, -4], [1, -3], [2, -4]]) set(u, v, fy + 1, B.CANDY_CANE);
  // sleigh with gold runners
  for (let u = 1; u <= 5; u++) for (const v of [3, 5]) set(u, v, fy + 1, B.GOLD_BLOCK);
  for (let u = 1; u <= 4; u++) for (let v = 3; v <= 5; v++) { set(u, v, fy + 2, v === 4 && u > 1 ? B.PLANKS : B.CLAY); if (u === 1 || v !== 4) set(u, v, fy + 3, B.CLAY); }
  set(5, 3, fy + 2, B.GOLD_BLOCK); set(5, 5, fy + 2, B.GOLD_BLOCK); set(5, 4, fy + 3, B.STAR);
  A.santa = spot(P, 1, 0, fy + 1); A.santaYaw = Math.atan2(A.ex, A.ez);
  A.reindeer = [spot(P, 7, 3.3, fy + 1), spot(P, 7, 4.7, fy + 1), spot(P, 9.2, 3.3, fy + 1), spot(P, 9.2, 4.7, fy + 1), spot(P, 11.4, 3.3, fy + 1), spot(P, 11.4, 4.7, fy + 1)];
  A.elves = [spot(P, 3, -3, fy + 1), spot(P, -3, 7, fy + 1), spot(P, 6, -6, fy + 1)];
  A.gate = spot(P, 0, 0, fy + 10);
  w.village = A; footprints.push(A);
}
function buildGoblinHut(w, r, footprints) {
  const { BIOME } = w.K; let best = null;
  for (let k = 0; k < 900; k++) {
    const cx = 24 + Math.floor(r() * (w.K.W - 48)), cz = 24 + Math.floor(r() * (w.K.D - 48)); const b = w.biome[cx * w.K.D + cz];
    if (b === BIOME.OCEAN || b === BIOME.RIVER || w.ground[cx * w.K.D + cz] <= w.K.SEA + 1) continue;
    const d = Math.hypot(cx - w.camp.x, cz - w.camp.z); if (d < 60 || footprints.some((q) => Math.hypot(q.cx - cx, q.cz - cz) < (q.HU || 6) + 14)) continue;
    let mn = 999, mx = -999; for (let dx = -5; dx <= 5; dx += 2) for (let dz = -5; dz <= 5; dz += 2) { const h = w.ground[(cx + dx) * w.K.D + cz + dz]; mn = Math.min(mn, h); mx = Math.max(mx, h); }
    const sc = (b === BIOME.TUNDRA ? 3 : b === BIOME.SNOWPEAK || b === BIOME.MOUNTAIN ? 2 : b === BIOME.FOREST ? 1 : 0) + Math.min(d, 140) / 70 - (mx - mn) * 0.6 + r(); if (mx - mn > 12) continue;
    if (!best || sc > best.sc) best = { cx, cz, sc, fy: Math.round((mn + mx) / 2) };
  }
  if (!best) return;
  const dx = w.camp.x - best.cx, dz = w.camp.z - best.cz; const [ex, ez] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
  const A = Object.assign(best, { ex, ez, HU: 4, HV: 4, theme: 'goblin' }); prepGround(w, A, 3); const P = frame(A); const fy = A.fy;
  const set = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) set(u, v, fy, B.SNOW);
  // a lopsided ice dome with a crystal-lit doorway
  for (let u = -4; u <= 1; u++) for (let v = -3; v <= 3; v++) for (let y = 1; y <= 4; y++) {
    const d = Math.hypot((u + 1.5) / 3, v / 3.4, (y - 0.5) / 4); if (d > 1.05 || d < 0.72) continue; set(u, v, fy + y, y === 4 || (y === 3 && Math.abs(v) >= 2) ? B.SNOW : B.ICE);
  }
  set(1, 0, fy + 1, B.AIR); set(1, 0, fy + 2, B.AIR); set(2, -1, fy + 1, B.CRYSTAL); set(2, 1, fy + 1, B.CRYSTAL);
  for (const [u, v] of [[3, -3], [-3, 4], [4, 3]]) { set(u, v, fy + 1, B.SNOW); set(u, v, fy + 2, B.SNOW); set(u, v, fy + 3, B.SNOWMAN_HEAD); }
  A.goblin = spot(P, 3, 0, fy + 1); A.yaw = Math.atan2(A.ex, A.ez); A.gate = spot(P, 0, 0, fy + 7);
  w.goblin = A; footprints.push(A);
}

// ---------------------------------------------------------------- Lava Kingdom: Lord Magmaw's fortress
// A walled courtyard at the foot of the volcano: lava moat, corner towers with lava braziers, a throne dais at the back.
function buildFortress(w, r, footprints, okLand, far) {
  const V = w.volcano; const { D, H } = w.K; const HU = 13, HV = 11;
  const near = (x, z, a, b) => { if (!V) return true; const d = Math.hypot(x - V.x, z - V.z); return d > a && d < b; };
  const s = findSite(w, r, HU + 4, HV + 4, (x, z) => okLand(x, z) && near(x, z, V ? V.R * 0.7 : 0, V ? V.R + 36 : 999) && far(x, z, footprints, 48) && Math.hypot(x - w.camp.x, z - w.camp.z) > 50, null, 9, 1600, 6)
    || findSite(w, r, HU + 4, HV + 4, (x, z) => okLand(x, z) && far(x, z, footprints, 44) && Math.hypot(x - w.camp.x, z - w.camp.z) > 46, null, 16, 2500, 14);
  if (!s) return;
  const A = Object.assign(s, { HU, HV, theme: 'fortress' }); prepGround(w, A, 7); const P = frame(A); const { fy } = A;
  const set = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  // floor: basalt courtyard with a glowing battle field in the middle
  const fu = HU - 4, fv = HV - 3;
  for (let u = -HU; u <= HU; u++) for (let v = -HV; v <= HV; v++) {
    const inField = Math.abs(u) <= fu && Math.abs(v) <= fv; let b = inField ? B.OBSIDIAN : B.BASALT;
    if (inField && (Math.abs(u) === fu || Math.abs(v) === fv || u === 0)) b = B.MAGMA_ROCK;
    if (!inField && u > fu && Math.abs(v) <= 1) b = B.MAGMA_BRICK;
    set(u, v, fy, b);
  }
  // lava moat (two blocks wide) with a basalt bridge in front of the gate
  for (let u = -HU - 4; u <= HU + 4; u++) for (let v = -HV - 4; v <= HV + 4; v++) {
    const ring = Math.max(Math.abs(u) - (HU + 1), Math.abs(v) - (HV + 1)); if (ring < 2 || ring > 3) continue;
    if (u > 0 && Math.abs(v) <= 2) { set(u, v, fy, B.BASALT); continue; }
    set(u, v, fy, B.LAVA); set(u, v, fy - 1, B.MAGMA_ROCK); set(u, v, fy + 1, B.AIR);
  }
  // walls with battlements; the gate is an arch in the front wall
  const WH = 6;
  for (let u = -HU - 1; u <= HU + 1; u++) for (let v = -HV - 1; v <= HV + 1; v++) {
    if (Math.abs(u) !== HU + 1 && Math.abs(v) !== HV + 1) continue;
    const gate = u === HU + 1 && Math.abs(v) <= 2;
    for (let y = fy + 1; y <= fy + WH; y++) { if (gate && y <= fy + 4) continue; set(u, v, y, (y + u + v) % 5 === 0 ? B.DARK_BRICK : B.MAGMA_BRICK); }
    if ((u + v) % 2 === 0) set(u, v, fy + WH + 1, B.DARK_BRICK);
  }
  // corner towers with lava braziers on top
  for (const [cu, cv] of [[-HU - 1, -HV - 1], [-HU - 1, HV + 1], [HU + 1, -HV - 1], [HU + 1, HV + 1]]) {
    for (let du = -2; du <= 2; du++) for (let dv = -2; dv <= 2; dv++) { const edge = Math.abs(du) === 2 || Math.abs(dv) === 2; for (let y = fy + 1; y <= fy + 11; y++) if (edge || y === fy + 11) set(cu + du, cv + dv, y, y % 4 === 0 ? B.MAGMA_BRICK : B.DARK_BRICK); if (edge && (du + dv) % 2 === 0) set(cu + du, cv + dv, fy + 12, B.DARK_BRICK); }
    set(cu, cv, fy + 12, B.LAVA); set(cu, cv, fy + 11, B.MAGMA_ROCK);
  }
  // gate towers and a big obsidian lintel with a lava eye
  for (const v of [-3, 3]) for (let y = fy + 1; y <= fy + 9; y++) set(HU + 1, v, y, y > fy + 7 ? B.OBSIDIAN : B.DARK_BRICK);
  for (let v = -3; v <= 3; v++) { set(HU + 1, v, fy + 7, B.OBSIDIAN); set(HU + 1, v, fy + 8, Math.abs(v) <= 1 ? B.MAGMA_ROCK : B.OBSIDIAN); }
  set(HU + 2, 0, fy + 8, B.LAVA); set(HU + 2, -1, fy + 8, B.OBSIDIAN); set(HU + 2, 1, fy + 8, B.OBSIDIAN); set(HU + 2, 0, fy + 9, B.OBSIDIAN); set(HU + 2, 0, fy + 7, B.OBSIDIAN);
  // throne dais at the back, lava falls in the back wall
  for (let u = -HU; u <= -HU + 3; u++) for (let v = -4; v <= 4; v++) { const step = u <= -HU + 1 ? 2 : u === -HU + 2 ? 1 : 0; for (let y = fy + 1; y <= fy + step; y++) set(u, v, y, Math.abs(v) === 4 ? B.MAGMA_BRICK : B.OBSIDIAN); }
  for (let v = -1; v <= 1; v++) for (let y = fy + 3; y <= fy + 6; y++) set(-HU, v, y, v === 0 && y < fy + 6 ? B.GOLD_BLOCK : B.OBSIDIAN);
  for (const v of [-6, -3, 3, 6]) for (let y = fy + 1; y <= fy + WH; y++) set(-HU - 1, v, y, B.LAVA);
  // inner braziers along the sides
  for (const u of [-6, 0, 6]) for (const v of [-HV + 1, HV - 1]) { set(u, v, fy + 1, B.MAGMA_BRICK); set(u, v, fy + 2, B.MAGMA_BRICK); set(u, v, fy + 3, B.LAVA); }
  A.leader = spot(P, -HU + 1, 0, fy + 3); A.knights = [spot(P, HU - 2, -3, fy + 1), spot(P, HU - 2, 3, fy + 1), spot(P, -HU + 5, -6, fy + 1)];
  A.foeSpot = spot(P, -3, 0, fy + 1); A.playerSpot = spot(P, 7, 0, fy + 1); A.gate = spot(P, HU + 1, 0, fy + 11); A.yaw = Math.atan2(A.ex, A.ez);
  w.fortress = A; footprints.push(A);
}
