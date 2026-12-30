// Castles, forts, little villages and bunkers on every island (v1.14).
// They are not part of the island's generated landscape, so islands from older saves load exactly as before: the
// spots are picked once (away from anything you have built), saved with the island as a short list, and the
// buildings are rebuilt from that list every time the island loads, just before your own changes go on top.
import { B, isCrate } from './blocks.js';
import { frame, spot } from './structures.js';
import { clamp, mulberry32 } from './util.js';

// what each island builds with
const PAL = {
  classic: { wall: B.STONE_BRICKS, base: B.COBBLE, trim: B.MOSSY_BRICKS, roof: B.DARK_PLANKS, floor: B.PLANKS, log: B.OAK_LOG, plank: B.PLANKS, ground: B.GRASS, path: B.GRAVEL, b1: B.CLOTH_BLUE, b2: B.CLOTH_RED, house: B.PLANKS, houseRoof: B.DARK_PLANKS },
  xmas: { wall: B.ICE_BRICK, base: B.SNOW, trim: B.GLACIER, roof: B.CLOTH_RED, floor: B.PLANKS, log: B.PINE_LOG, plank: B.PLANKS, ground: B.SNOW, path: B.GRAVEL, b1: B.CLOTH_GREEN, b2: B.CLOTH_RED, house: B.PLANKS, houseRoof: B.CLOTH_RED },
  lava: { wall: B.MAGMA_BRICK, base: B.BASALT, trim: B.OBSIDIAN, roof: B.OBSIDIAN, floor: B.DARK_PLANKS, log: B.CHARRED_LOG, plank: B.DARK_PLANKS, ground: B.ASH, path: B.BASALT, b1: B.CLOTH_ORANGE, b2: B.CLOTH_BLACK, house: B.BASALT, houseRoof: B.DARK_PLANKS },
  norse: { wall: B.STONE_BRICKS, base: B.COBBLE, trim: B.DARK_PLANKS, roof: B.THATCH, floor: B.DARK_PLANKS, log: B.PINE_LOG, plank: B.DARK_PLANKS, ground: B.SNOW_GRASS, path: B.GRAVEL, b1: B.CLOTH_BLUE, b2: B.CLOTH_WHITE, house: B.DARK_PLANKS, houseRoof: B.THATCH },
  egypt: { wall: B.SANDSTONE_BRICK, base: B.SANDSTONE, trim: B.GOLD_TRIM, roof: B.SANDSTONE_BRICK, floor: B.SANDSTONE, log: B.PALM_LOG, plank: B.PLANKS, ground: B.SAND, path: B.SANDSTONE, b1: B.CLOTH_CYAN, b2: B.CLOTH_YELLOW, house: B.MUD_BRICK, houseRoof: B.PALM_LOG },
  dino: { wall: B.MOSSY_BRICKS, base: B.MOSSY_COBBLE, trim: B.STONE_BRICKS, roof: B.THATCH, floor: B.PLANKS, log: B.JUNGLE_LOG, plank: B.PLANKS, ground: B.GRASS, path: B.GRAVEL, b1: B.CLOTH_GREEN, b2: B.CLOTH_ORANGE, house: B.PLANKS, houseRoof: B.THATCH },
};
const NAMES = {
  castle: { classic: 'Stonecrest Castle', xmas: 'Frostspire Castle', lava: 'The Obsidian Keep', norse: 'Jarlsberg Castle', egypt: 'The Sun Fortress', dino: 'Jungle Castle' },
  fort: { classic: 'Ranger Fort', xmas: 'Snowball Fort', lava: 'Cinder Fort', norse: 'Longship Fort', egypt: 'Desert Outpost', dino: 'Explorer Fort' },
  hamlet: { classic: 'Little Meadow Village', xmas: 'Hollyberry Village', lava: 'Ember Village', norse: 'Fjordside Village', egypt: 'Oasis Village', dino: 'Ferny Village' },
  bunker: { classic: 'Bunker', xmas: 'Bunker', lava: 'Bunker', norse: 'Bunker', egypt: 'Bunker', dino: 'Bunker' },
};
export const SITE_SIZE = { castle: [11, 11], fort: [9, 9], hamlet: [10, 10], bunker: [8, 4] };
export const siteName = (theme, k) => (NAMES[k] && (NAMES[k][theme] || NAMES[k].classic)) || 'Building';

// the frame of a saved site (where it is and which way it faces)
function frameOf(s) { const [HU, HV] = SITE_SIZE[s.k]; return { cx: s.x, cz: s.z, ex: s.ex, ez: s.ez, fy: s.y, HU, HV, theme: 'site_' + s.k, site: s }; }

// ---------------------------------------------------------------- picking the spots (once per island)
export function pickSites(w, edits) {
  if (w.theme === 'dracula') return []; // Transylvania has its own castle and village, all placed by hand
  const { W, D, H, SEA, BIOME } = w.K; const r = mulberry32((w.seed ^ 0x6a5d39e1) >>> 0);
  const edited = new Uint8Array(W * D); if (edits) for (let k = 0; k < edits.length; k += 2) { const col = Math.floor(edits[k] / H); if (col >= 0 && col < W * D) edited[col] = 1; }
  // big things to keep well away from (centre, radius) and small spots that must not end up inside a building
  const far = [], pts = [];
  for (const A of w.arenas || []) far.push([A.cx, A.cz, Math.max(A.HU, A.HV) + 5]);
  for (const q of w.ruins || []) far.push([q.x, q.z, 9]);
  for (const q of w.oases || []) far.push([q.x, q.z, 14]);
  for (const L of [w.giant, w.worldTree, w.olympus, w.volcano, w.rexValley]) if (L) far.push([L.x ?? L.cx, L.z ?? L.cz, L === w.volcano ? 50 : L === w.rexValley ? 32 : 20]);
  far.push([w.camp.x, w.camp.z, 30]);
  for (const q of [...(w.rangers || []), ...(w.friends || []), ...(w.potions || []), ...(w.springs || []), ...(w.nests || []), ...(w.mammothBones || []), ...(w.runeStones || [])]) pts.push([q.x, q.z]);
  const sites = [];
  const free = (cx, cz, ex, ez, HU, HV, slack) => {
    const R = Math.max(HU, HV);
    if (!far.every(([x, z, d]) => Math.hypot(x - cx, z - cz) > d * (1 - slack * 0.22) + R)) return false;
    if (!sites.every((s) => Math.hypot(s.x - cx, s.z - cz) > R + Math.max(...SITE_SIZE[s.k]) + 8 - slack * 3)) return false;
    for (const [x, z] of pts) { const dx = x - cx, dz = z - cz; const u = dx * ex + dz * ez, v = -dx * ez + dz * ex; if (Math.abs(u) <= HU + 3 - slack && Math.abs(v) <= HV + 3 - slack) return false; }
    return true;
  };
  const find = (k, spread, wetMax, tries, slack = 0) => {
    const [HU, HV] = SITE_SIZE[k]; let best = null;
    for (let t = 0; t < tries; t++) {
      const cx = 30 + Math.floor(r() * (W - 60)), cz = 30 + Math.floor(r() * (D - 60));
      const b0 = w.biome[cx * D + cz]; if (b0 === BIOME.OCEAN || b0 === BIOME.RIVER || w.ground[cx * D + cz] <= SEA + 1) continue;
      const dx = w.camp.x - cx, dz = w.camp.z - cz; const [ex, ez] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1];
      if (!free(cx, cz, ex, ez, HU, HV, slack)) continue;
      const P = frame({ cx, cz, ex, ez }); let mn = 999, mx = -999, sum = 0, n = 0, wet = 0, bad = false;
      for (let u = -HU - 3; u <= HU + 3 && !bad; u++) for (let v = -HV - 3; v <= HV + 3; v++) {
        const [x, z] = P(u, v); if (x < 4 || z < 4 || x > W - 5 || z > D - 5) { bad = true; break; }
        const i = x * D + z; if (edited[i]) { bad = true; break; }
        if (Math.abs(u) > HU + 1 || Math.abs(v) > HV + 1) continue;
        const h = w.ground[i], b = w.biome[i]; const top = w.data[(x * D + z) * H + h];
        if (b === BIOME.OCEAN || b === BIOME.RIVER || h <= SEA || top === B.LAVA || top === B.WATER) wet++;
        mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++;
      }
      if (bad || wet > wetMax || mx - mn > spread || mx + 30 >= H) continue;
      const fy = clamp(Math.round(sum / n), SEA + 2, H - 32);
      const score = -(mx - mn) * 0.5 - wet * 0.4 + r() * 1.5;
      if (!best || score > best.score) best = { k, x: cx, z: cz, ex, ez, y: fy, score };
    }
    if (best) { delete best.score; best.seed = Math.floor(r() * 1e9); sites.push(best); }
    return best;
  };
  for (const [k, n] of [['castle', 1], ['fort', 1], ['hamlet', 1], ['bunker', 2]]) for (let i = 0; i < n; i++) find(k, 7, 4, 1400) || find(k, 11, 10, 2200) || find(k, 15, 18, 2600, 1) || find(k, 20, 40, 3000, 2) || find(k, 26, 80, 3000, 3);
  return sites;
}

// ---------------------------------------------------------------- building them
export function buildSites(w, sites) {
  const pal = PAL[w.theme] || PAL.classic; w.sites = [];
  for (const s of sites || []) {
    if (!SITE_SIZE[s.k]) continue;
    const A = frameOf(s); const P = frame(A); const fy = A.fy;
    const put = (u, v, y, b) => { const [x, z] = P(u, v); if (w.inBounds(x, fy + y, z)) w.setRaw(x, fy + y, z, b); };
    const get = (u, v, y) => { const [x, z] = P(u, v); return w.get(x, fy + y, z); };
    const crate = (u, v, y, b = B.CRATE) => { put(u, v, y, b); const [x, z] = P(u, v); w.crates.push({ x, y: fy + y, z }); };
    try {
      prep(w, A, pal, s.k === 'bunker' ? 2 : 4);
      if (s.k === 'castle') castle(put, pal, A, crate, w);
      else if (s.k === 'fort') fort(put, pal, A, crate, w);
      else if (s.k === 'hamlet') hamlet(put, pal, A, crate, w);
      else if (s.k === 'bunker') bunker(put, pal, A, crate, w, get);
    } catch (e) { console.warn('site', s.k, e); }
    for (let u = -A.HU - 4; u <= A.HU + 4; u++) for (let v = -A.HV - 4; v <= A.HV + 4; v++) { const [x, z] = P(u, v); if (w.inBounds(x, 0, z)) w.recomputeColumn(x, z); }
    A.name = siteName(w.theme, s.k); w.sites.push(A); w.arenas.push(A);
  }
  w.crates = w.crates.filter((c) => isCrate(w.get(c.x, c.y, c.z)));
}
// flatten the ground, clear trees and lay the island's own ground block on top, sloping gently at the edges
function prep(w, A, pal, apron) {
  const { D, H } = w.K; const P = frame(A); const { HU, HV, fy } = A;
  for (let u = -HU - apron; u <= HU + apron; u++) for (let v = -HV - apron; v <= HV + apron; v++) {
    const [x, z] = P(u, v); if (!w.inBounds(x, 0, z)) continue;
    const edge = Math.max(Math.abs(u) - (HU + 1), Math.abs(v) - (HV + 1)); const g = w.ground[x * D + z];
    const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / (apron + 1), 0, 1));
    for (let y = Math.max(1, Math.min(g, top) - 4); y < top; y++) w.setRaw(x, y, z, y > top - 3 ? B.DIRT : B.STONE);
    w.setRaw(x, top, z, pal.ground);
    for (let y = top + 1; y < Math.min(H, top + 26); y++) if (w.get(x, y, z) !== B.AIR) w.setRaw(x, y, z, B.AIR);
  }
}

// ---------------------------------------------------------------- the castle: curtain walls, four round towers, a gatehouse and a three-storey keep
// (u runs front to back: +u is the front, facing the camp; v runs across)
function castle(put, pal, A, crate) {
  const { wall, base, trim, floor, log, b1, b2 } = pal; const W2 = 8;
  for (let u = -10; u <= 10; u++) for (let v = -10; v <= 10; v++) put(u, v, 0, Math.abs(u) <= W2 && Math.abs(v) <= W2 ? (Math.abs(u) <= 6 && Math.abs(v) <= 6 ? pal.ground : base) : pal.ground);
  // curtain walls two blocks thick with a walkway on top and battlements on the outside
  for (let u = -W2; u <= W2; u++) for (let v = -W2; v <= W2; v++) {
    const ring = Math.max(Math.abs(u), Math.abs(v)); if (ring < W2 - 1) continue;
    for (let y = 1; y <= 5; y++) put(u, v, y, y === 1 ? base : wall);
    if (ring === W2 && (u + v + 40) % 2 === 0) put(u, v, 6, wall);
  }
  // stairs up to the walkway (left side, inside)
  for (let k = 0; k <= 4; k++) for (let y = 1; y <= k + 1; y++) put(3 - k, -6, y, base);
  for (let k = 0; k <= 4; k++) for (let y = 1; y <= k + 1; y++) put(3 - k, 6, y, base);
  // round towers at the corners with spiral steps inside
  const ring8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  for (const su of [-1, 1]) for (const sv of [-1, 1]) {
    const cu = su * W2, cv = sv * W2;
    for (let du = -3; du <= 3; du++) for (let dv = -3; dv <= 3; dv++) {
      const d = Math.hypot(du, dv); if (d > 2.6) continue; const inner = d <= 1.5;
      for (let y = 1; y <= 9; y++) put(cu + du, cv + dv, y, inner ? B.AIR : y === 1 ? base : wall);
      if (!inner && (du + dv + 40) % 2 === 0) put(cu + du, cv + dv, 10, wall);
      if (inner) { put(cu + du, cv + dv, 5, floor); put(cu + du, cv + dv, 9, floor); }
    }
    for (let y = 1; y <= 9; y++) put(cu, cv, y, trim);
    for (let k = 0; k <= 2; k++) { const [a, b] = ring8[k]; put(cu + a, cv + b, 6 + k, floor); if (k) put(cu + a, cv + b, 9, B.AIR); }
    { const [a, b] = ring8[5]; put(cu + a, cv + b, 1, B.LANTERN); }
    // a door at the bottom from the courtyard, and doors onto the walkway on both sides
    for (let y = 1; y <= 2; y++) put(cu - su, cv - 2 * sv, y, B.AIR);
    for (let y = 6; y <= 7; y++) { put(cu - su, cv - 2 * sv, y, B.AIR); put(cu, cv - 2 * sv, y, B.AIR); put(cu - 2 * su, cv - sv, y, B.AIR); put(cu - 2 * su, cv, y, B.AIR); }
    put(cu, cv, 10, B.LANTERN);
  }
  // the gatehouse at the front with a big arch, banners and two little towers
  for (const v of [-1, 0, 1]) for (let y = 1; y <= 3; y++) for (const u of [W2 - 1, W2]) put(u, v, y, B.AIR);
  for (const u of [W2 - 1, W2]) put(u, 0, 4, B.AIR);
  for (const sv of [-1, 1]) {
    for (let y = 1; y <= 8; y++) for (const u of [W2, W2 + 1]) for (const v of [sv * 2, sv * 3]) put(u, v, y, y === 1 ? base : wall);
    for (const v of [sv * 2, sv * 3]) put(W2 + 1, v, 9, wall); put(W2, sv * 3, 9, wall);
    for (let y = 4; y <= 6; y++) put(W2 + 2, sv * 2, y, y === 6 ? b2 : b1);
    put(W2 + 2, sv * 4, 3, B.LANTERN);
  }
  for (let u = W2 + 1; u <= 10; u++) for (const v of [-1, 0, 1]) put(u, v, 0, pal.path);
  for (let u = 1; u <= W2 - 2; u++) for (const v of [-1, 0, 1]) put(u, v, 0, pal.path);
  // the keep: three floors and a roof you can walk on
  const K0 = -6, K1 = 0, V = 4; const FL = [0, 5, 10, 14];
  for (let u = K0; u <= K1; u++) for (let v = -V; v <= V; v++) {
    const edge = u === K0 || u === K1 || Math.abs(v) === V;
    for (let y = 0; y <= 14; y++) {
      if (FL.includes(y)) { put(u, v, y, y === 0 ? floor : y === 14 ? wall : floor); continue; }
      put(u, v, y, edge ? (y <= 1 ? base : wall) : B.AIR);
    }
    if (edge && (u + v + 40) % 2 === 0) put(u, v, 15, wall);
  }
  for (const [u, v] of [[K0, -V], [K0, V], [K1, -V], [K1, V]]) { put(u, v, 15, wall); put(u, v, 16, wall); }
  for (const y of [2, 3]) put(K1, 0, y - 1, B.AIR); put(K1, 0, 3, B.AIR);
  for (const [y0, y1] of [[2, 3], [7, 8], [12, 12]]) for (let y = y0; y <= y1; y++) { for (const v of [-2, 2]) put(K1, v, y, B.GLASS); for (const u of [-2, -4]) { put(u, -V, y, B.GLASS); put(u, V, y, B.GLASS); } put(K0, 0, y, B.GLASS); }
  // stairs between the floors (with holes in the floor above them)
  for (let k = 0; k <= 3; k++) for (let y = 1; y <= k + 1; y++) put(-1 - k, 3, y, floor); for (const u of [-2, -3, -4]) put(u, 3, 5, B.AIR);
  for (let k = 0; k <= 3; k++) for (let y = 6; y <= 6 + k; y++) put(-5 + k, -3, y, floor); for (const u of [-4, -3, -2]) put(u, -3, 10, B.AIR);
  for (let k = 0; k <= 2; k++) for (let y = 11; y <= 11 + k; y++) put(-1 - k, 3, y, floor); for (const u of [-2, -3]) put(u, 3, 14, B.AIR);
  // ground floor: the throne room
  for (let u = -5; u <= -1; u++) put(u, 0, 0, B.CLOTH_RED);
  put(-5, 0, 1, B.GOLD_BLOCK); put(-5, -1, 1, B.GOLD_TRIM); put(-5, 1, 1, B.GOLD_TRIM); put(-6, 0, 2, B.GOLD_BLOCK); put(-6, 0, 3, B.GOLD_TRIM);
  for (const v of [-2, 2]) for (let y = 2; y <= 4; y++) put(K0, v, y, y === 4 ? b2 : b1);
  put(-3, -2, 4, B.LANTERN); put(-3, 2, 4, B.LANTERN); put(-1, -3, 1, B.BOOKSHELF);
  // first floor: the bedrooms
  put(-5, 2, 6, b2); put(-4, 2, 6, B.CLOTH_WHITE); put(-5, 1, 6, b1); put(-4, 1, 6, B.CLOTH_WHITE);
  put(-1, -1, 6, B.BOOKSHELF); put(-1, -2, 6, B.BOOKSHELF); put(-1, -2, 7, B.LANTERN); put(-3, 0, 9, B.LANTERN); put(-2, 1, 5, B.CLOTH_PURPLE); put(-3, 1, 5, B.CLOTH_PURPLE);
  // top floor: the treasure room
  crate(-5, 0, 11, B.TREASURE); crate(-5, -2, 11); put(-5, 2, 11, B.GOLD_BLOCK); put(-4, -3, 11, B.CRYSTAL); put(-3, 0, 13, B.LANTERN);
  // a dragon's nest on the roof of the keep: an egg waits here (see dragon.js)
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) put(-3 + a, -2 + b, 15, B.THATCH);
  A.eggSpot = spot(frame(A), -3, -2, A.fy + 15);
  // a flag on the roof
  for (let y = 15; y <= 20; y++) put(-3, 0, y, log); for (let y = 19; y <= 20; y++) { put(-3, 1, y, b2); put(-3, 2, y, b1); }
  // the courtyard: a well, a little garden, lamp posts and some hay for the horses
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) put(3 + a, -4 + b, 1, base);
  put(3, -4, 0, B.WATER); put(3, -4, -1, B.WATER);
  for (const [a, b] of [[2, 4], [3, 4], [4, 4], [2, 5], [4, 5]]) put(a, b, 1, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PINK, B.FLOWER_WHITE][(a * 3 + b) % 5]);
  for (const [a, b] of [[5, -2], [5, 2]]) { put(a, b, 1, log); put(a, b, 2, log); put(a, b, 3, B.LANTERN); }
  put(-3, -5, 1, B.THATCH); put(-4, -5, 1, B.THATCH); put(-3, -5, 2, B.THATCH);
  crate(5, 5, 1);
  A.door = spot(frame(A), W2 + 2, 0, A.fy + 1); A.keepDoor = spot(frame(A), K1 + 1, 0, A.fy + 1);
}

// ---------------------------------------------------------------- the fort: a log palisade with a gate, two watchtowers, a bunkhouse and a campfire
function fort(put, pal, A, crate) {
  const { log, plank, b1, b2 } = pal; const R = 7;
  for (let u = -9; u <= 9; u++) for (let v = -9; v <= 9; v++) put(u, v, 0, Math.max(Math.abs(u), Math.abs(v)) < R ? (Math.abs(v) <= 1 && u > 0 ? pal.path : pal.ground) : pal.ground);
  for (let u = -R; u <= R; u++) for (let v = -R; v <= R; v++) {
    if (Math.max(Math.abs(u), Math.abs(v)) !== R) continue; const h = (u + v + 40) % 2 ? 4 : 5;
    for (let y = 1; y <= h; y++) put(u, v, y, log);
  }
  // the gate and its lintel
  for (const v of [-1, 0, 1]) for (let y = 1; y <= 3; y++) put(R, v, y, B.AIR);
  for (let v = -2; v <= 2; v++) put(R, v, 4, log); for (const sv of [-1, 1]) for (let y = 1; y <= 6; y++) put(R + 1, sv * 2, y, log);
  put(R + 1, -2, 7, B.TORCH); put(R + 1, 2, 7, B.TORCH);
  // watchtowers in the back corners, with steps up
  for (const sv of [-1, 1]) {
    for (const du of [-7, -5]) for (const dv of [5, 7]) for (let y = 1; y <= 8; y++) put(du, sv * dv, y, log);
    for (let du = -7; du <= -5; du++) for (let dv = 5; dv <= 7; dv++) { put(du, sv * dv, 6, plank); const e = du !== -6 || dv !== 6; if (e && !(du === -5 && dv === 5)) put(du, sv * dv, 7, plank); }
    for (let du = -8; du <= -4; du++) for (let dv = 4; dv <= 8; dv++) { const k = Math.max(Math.abs(du + 6), Math.abs(dv - 6)); put(du, sv * dv, 9 + (2 - k), pal.houseRoof); if (k < 2) for (let y = 9; y < 11 - k; y++) put(du, sv * dv, y, pal.houseRoof); }
    for (let du = -8; du <= -4; du++) for (let dv = 4; dv <= 8; dv++) if (Math.max(Math.abs(du + 6), Math.abs(dv - 6)) === 0) put(du, sv * dv, 11, b2);
    for (let du = -7; du <= -5; du++) for (let dv = 5; dv <= 7; dv++) put(du, sv * dv, 8, du === -6 && dv === 6 ? B.LANTERN : B.AIR);
    for (const [du, dv] of [[-7, 5], [-7, 7], [-5, 7]]) put(du, sv * dv, 8, log);
    for (let k = 0; k <= 4; k++) for (let y = 1; y <= k + 1; y++) put(-1 - k, sv * 4, y, plank);
    put(-5, sv * 5, 7, B.AIR);
  }
  // the bunkhouse (front left), its door facing the path
  for (let u = 1; u <= 5; u++) for (let v = -6; v <= -2; v++) {
    const edge = u === 1 || u === 5 || v === -6 || v === -2; const corner = (u === 1 || u === 5) && (v === -6 || v === -2);
    put(u, v, 0, plank); for (let y = 1; y <= 3; y++) put(u, v, y, edge ? (corner ? log : plank) : B.AIR);
  }
  for (let y = 1; y <= 2; y++) put(3, -2, y, B.AIR); put(2, -2, 2, B.GLASS); put(4, -2, 2, B.GLASS); put(1, -4, 2, B.GLASS);
  for (let k = 0; k <= 3; k++) for (let u = k; u <= 6 - k; u++) for (let v = -7; v <= -1; v++) put(u, v, 4 + k, pal.houseRoof);
  put(2, -5, 1, b1); put(2, -4, 1, B.CLOTH_WHITE); put(4, -5, 1, b2); put(4, -4, 1, B.CLOTH_WHITE);
  put(3, -5, 1, plank); put(3, -5, 2, B.LANTERN); crate(2, -3, 1); put(4, -3, 1, B.BOOKSHELF);
  // campfire, a flag and some hay bales to practise on
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) put(2 + a, 4 + b, 1, B.COBBLE);
  put(2, 4, 0, B.MAGMA_ROCK); put(2, 4, 1, B.LANTERN);
  for (const [a, b] of [[5, 4], [5, 5], [6, 5]]) put(a, b, 1, B.THATCH);
  for (let y = 1; y <= 8; y++) put(-2, 0, y, log); for (let y = 7; y <= 8; y++) { put(-2, 1, y, b1); put(-2, 2, y, b2); }
  crate(-3, -1, 1);
}

// ---------------------------------------------------------------- the village: three cottages round a little square with a well
function cottage(put, pal, crate, cu, cv, dir, n) {
  // a 5×6 cottage whose door faces the way dir points: [du, dv] of the front
  const [fu, fv] = dir; const L = (a, d) => [cu + fu * (3 - d) + -fv * a, cv + fv * (3 - d) + fu * a]; // a across (-2..2), d depth from the front (0..5)
  const P2 = (a, d, y, b) => { const [u, v] = L(a, d); put(u, v, y, b); };
  for (let a = -2; a <= 2; a++) for (let d = 0; d <= 5; d++) {
    const edge = Math.abs(a) === 2 || d === 0 || d === 5; const corner = Math.abs(a) === 2 && (d === 0 || d === 5);
    P2(a, d, 0, pal.plank); for (let y = 1; y <= 3; y++) P2(a, d, y, edge ? (corner ? pal.log : pal.house) : B.AIR);
  }
  P2(0, 0, 1, B.AIR); P2(0, 0, 2, B.AIR); for (const a of [-1, 1]) P2(a, 0, 2, B.GLASS); for (const s of [-2, 2]) P2(s, 3, 2, B.GLASS);
  for (let k = 0; k <= 3; k++) for (let d = -1; d <= 6; d++) { P2(-3 + k, d, 4 + k, pal.houseRoof); P2(3 - k, d, 4 + k, pal.houseRoof); if (k === 3) P2(0, d, 7, pal.houseRoof); }
  for (let k = 1; k <= 2; k++) for (const d of [0, 5]) for (let a = -2 + k; a <= 2 - k; a++) P2(a, d, 3 + k, pal.house);
  // inside: a bed, a table with a lamp, a bookshelf and a chest
  const bed = [B.CLOTH_RED, B.CLOTH_BLUE, B.CLOTH_GREEN][n % 3];
  P2(-1, 3, 1, bed); P2(-1, 4, 1, B.CLOTH_WHITE); P2(1, 4, 1, pal.plank); P2(1, 4, 2, B.LANTERN); P2(1, 3, 1, B.BOOKSHELF);
  const [xu, xv] = L(1, 1); crate(xu, xv, 1);
  for (const a of [-1, 1]) P2(a, -1, 1, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_PINK][(n + a + 3) % 3]);
}
function hamlet(put, pal, A, crate) {
  for (let u = -10; u <= 10; u++) for (let v = -10; v <= 10; v++) put(u, v, 0, Math.abs(u) <= 2 || Math.abs(v) <= 2 ? pal.path : pal.ground);
  cottage(put, pal, crate, -6, 0, [1, 0], 0); cottage(put, pal, crate, 2, -6, [0, 1], 1); cottage(put, pal, crate, 2, 6, [0, -1], 2);
  // the well in the square
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { put(a, b, 1, B.COBBLE); }
  put(0, 0, 0, B.WATER); put(0, 0, -1, B.WATER); put(0, 0, -2, B.WATER);
  for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { put(a, b, 2, pal.log); put(a, b, 3, pal.log); } for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) put(a, b, 4, pal.houseRoof);
  // lamp posts and a little market stall
  for (const [a, b] of [[5, -2], [5, 2], [-2, 5], [-2, -5], [8, 0]]) { put(a, b, 1, pal.log); put(a, b, 2, pal.log); put(a, b, 3, B.LANTERN); }
  for (let v = 4; v <= 7; v++) { put(7, v, 1, pal.plank); put(7, v, 3, B.CANVAS); put(6, v, 3, B.CANVAS); } put(7, 4, 2, pal.log); put(7, 7, 2, pal.log);
  put(7, 5, 2, B.CLOTH_ORANGE); put(7, 6, 2, B.BERRY_BUSH); crate(6, 5, 1);
  for (const [a, b] of [[8, -5], [8, -6], [7, -6]]) put(a, b, 1, B.THATCH);
}

// ---------------------------------------------------------------- the bunker: a steel room deep underground, safe from anything (even a Mega Nuke!)
function bunker(put, pal, A, crate, w) {
  const S = B.BUNKER_STEEL;
  // the room: inside u -6..-2, v -2..2, three blocks tall, with a steel shell all round
  for (let u = -7; u <= -1; u++) for (let v = -3; v <= 3; v++) for (let y = -6; y <= -2; y++) {
    const inner = u >= -6 && u <= -2 && Math.abs(v) <= 2 && y >= -5 && y <= -3; put(u, v, y, inner ? B.AIR : S);
  }
  // the stairs down, in a steel-lined trench, and a door into the room
  for (let k = 0; k <= 4; k++) {
    const u = k, top = -5 + k;
    for (let y = -6; y <= 1; y++) { put(u, 0, y, y <= top ? S : B.AIR); for (const sv of [-1, 1]) put(u, sv, y, y <= 0 ? S : B.AIR); }
  }
  for (let y = -5; y <= -4; y++) put(-1, 0, y, B.AIR);
  // a little steel hut round the hatch with hazard stripes
  for (let u = 1; u <= 5; u++) for (const sv of [-1, 1]) for (let y = 1; y <= 2; y++) put(u, sv, y, (u + y) % 2 ? S : B.CLOTH_YELLOW);
  for (let u = -1; u <= 0; u++) for (let y = 1; y <= 2; y++) for (let v = -1; v <= 1; v++) put(u, v, y, S);
  for (let u = -1; u <= 5; u++) for (let v = -1; v <= 1; v++) put(u, v, 3, S);
  put(5, 0, 3, B.LAMP_GOLD); put(6, -1, 1, B.TORCH); put(6, 1, 1, B.TORCH);
  for (let u = 6; u <= 8; u++) put(u, 0, 0, pal.path);
  // inside: bunk beds, supplies, a table and lights in the ceiling
  for (const v of [-2, 2]) { put(-6, v, -5, B.CLOTH_BLUE); put(-5, v, -5, B.CLOTH_WHITE); put(-6, v, -3, B.CLOTH_GREEN); put(-5, v, -3, B.CLOTH_WHITE); }
  crate(-6, 0, -5); crate(-2, -2, -5); put(-3, 0, -5, pal.plank); put(-3, 0, -4, B.LANTERN); put(-2, 2, -5, B.BOOKSHELF);
  for (const [u, v] of [[-5, 0], [-2, 0]]) put(u, v, -3, B.LANTERN);
  const P = frame(A); const c = (u, v) => P(u, v);
  const [x0, z0] = c(-7, -3), [x1, z1] = c(4, 3); A.safe = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: A.fy - 6, y1: A.fy - 1 };
  A.hatch = spot(P, 6, 0, A.fy + 1); void w;
}
// is (x, y, z) safely inside one of the island's bunkers (or the stairs down into one)?
export function inBunker(w, x, y, z) {
  for (const A of w.sites || []) { const s = A.safe; if (s && x >= s.x0 && x <= s.x1 + 1 && z >= s.z0 && z <= s.z1 + 1 && y >= s.y0 && y <= s.y1 + 0.5) return A; }
  return null;
}
