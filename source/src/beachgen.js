// The Coral Bay Beach Club on the coast of Sunsand Egypt: a wide sandy beach with striped umbrellas and sun loungers,
// a lifeguard tower, the Coconut Shack, a sandcastle and seashells, and a wooden dock running out into the turquoise
// sea where speed boats and jet skis wait for anyone who wants a ride. Buoys mark the swimming area.
// It is built last, with its own random numbers, so the rest of the island comes out exactly as it did before.
import { B, isCrate } from './blocks.js';
import { mulberry32 } from './util.js';
import { frame, spot } from './structures.js';
import { palm } from './egypt.js';

const U0 = -18, U1 = 24, V = 22; // the club: from the promenade (u = U0) out to sea (u = U1), V blocks either side of the dock
const COLORS = ['red', 'blue', 'yellow', 'teal'];

export function buildBeachClub(w) {
  const { W, D, SEA, BIOME } = w.K; const r = mulberry32((w.seed ^ 0x5eaf00d) >>> 0);
  const wet = (x, z) => w.get(x, SEA, z) === B.WATER && w.get(x, SEA + 1, z) === B.AIR;
  // ---- find a straight stretch of beach with open, fairly deep sea in front of it
  let best = null;
  for (let pass = 0; pass < 3 && !best; pass++) for (let t = 0; t < 3200; t++) {
    const x = 34 + Math.floor(r() * (W - 68)), z = 34 + Math.floor(r() * (D - 68));
    const h = w.ground[x * D + z]; if (h < SEA || h > SEA + 2 || wet(x, z)) continue;
    for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const A = { cx: x, cz: z, ex, ez }; const P = frame(A);
      { const [qx, qz] = P(7, 0); if (!wet(qx, qz)) continue; }
      let land = 0, landN = 0, sea = 0, seaN = 0, deep = 0, deepN = 0, rough = 0, bad = false;
      for (let u = U0; u <= U1 && !bad; u += 2) for (let v = -V; v <= V; v += 3) {
        const [px, pz] = P(u, v); if (px < 4 || pz < 4 || px > W - 5 || pz > D - 5) { bad = true; break; }
        const i = px * D + pz, gh = w.ground[i], isW = wet(px, pz);
        if (u <= -2) { landN++; if (!isW && gh >= SEA && gh <= SEA + 3) land++; rough += Math.max(0, gh - SEA - 1); }
        else if (u >= 3) { seaN++; if (isW && w.biome[i] !== BIOME.RIVER) sea++; if (u >= 9 && Math.abs(v) <= 10) { deepN++; if (isW && gh <= SEA - 2) deep++; } }
      }
      if (bad) continue;
      const fl = land / landN, fs = sea / seaN, fd = deepN ? deep / deepN : 0;
      if (fl < 0.7 - pass * 0.12 || fs < 0.8 - pass * 0.12 || fd < 0.55 - pass * 0.18) continue;
      const dc = Math.hypot(x - w.camp.x, z - w.camp.z); if (dc < 45 - pass * 8) continue;
      const [mx, mz] = P(3, 0);
      if (w.arenas.some((q) => Math.hypot(q.cx - mx, q.cz - mz) < Math.max(q.HU || 8, q.HV || 8) + 30 - pass * 6)) continue;
      const score = fl * 4 + fs * 3 + fd * 2 + (w.biome[x * D + z] === BIOME.BEACH ? 1.5 : 0) - rough * 0.03 - Math.abs(dc - 110) * 0.01 + r() * 0.6;
      if (!best || score > best.score) best = { A, score };
    }
  }
  if (!best) return null;
  const A = best.A, P = frame(A), yaw = Math.atan2(A.ex, A.ez);
  const S = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  const groundOf = (u, v) => { const [x, z] = P(u, v); return w.ground[x * D + z]; };
  // the seabed (or ground) under a spot after reshaping: the first solid block at or below sea level
  const bedOf = (u, v) => { const [x, z] = P(u, v); for (let y = SEA; y > 1; y--) if (w.get(x, y, z) !== B.WATER && w.get(x, y, z) !== B.AIR) return y; return 1; };
  // ---- shape the land: a flat sandy beach, with the land around it eased down so there are no cliffs
  for (let u = U0 - 8; u <= U1; u++) for (let v = -V - 8; v <= V + 8; v++) {
    const core = u >= U0 && u <= 0 && Math.abs(v) <= V; const [x, z] = P(u, v); if (x < 1 || z < 1 || x > W - 2 || z > D - 2) continue;
    if (core) { for (let y = SEA + 1; y <= SEA + 18; y++) S(u, v, y, B.AIR); for (let y = SEA - 4; y <= SEA; y++) S(u, v, y, B.SAND); continue; }
    if (u > 0) continue;
    const dist = Math.max(U0 - u, Math.abs(v) - V); if (dist < 1) continue; const gh = groundOf(u, v); if (wet(x, z)) continue;
    const maxH = SEA + Math.ceil(dist * 0.75); if (gh <= maxH) continue;
    for (let y = maxH + 1; y <= SEA + 30; y++) S(u, v, y, B.AIR); S(u, v, maxH, B.SAND);
  }
  // ---- the sea: shallow by the shore, deeper out by the end of the dock
  for (let u = 1; u <= U1; u++) for (let v = -V; v <= V; v++) {
    const [x, z] = P(u, v); const depth = u <= 2 ? 1 : u <= 5 ? 2 : u <= 9 ? 3 : 4; const bed = Math.min(w.ground[x * D + z], SEA - depth);
    for (let y = bed + 1; y <= SEA; y++) w.setRaw(x, y, z, B.WATER); for (let y = SEA + 1; y <= SEA + 18; y++) w.setRaw(x, y, z, B.AIR); w.setRaw(x, bed, z, B.SAND);
  }
  // ---- promenade with lamp posts, and palms behind it
  for (let v = -V; v <= V; v++) for (const u of [U0, U0 + 1]) S(u, v, SEA, B.SANDSTONE_BRICK);
  for (const v of [-21, -11, 11, 21]) { S(U0, v, SEA + 1, B.PALM_LOG); S(U0, v, SEA + 2, B.PALM_LOG); S(U0, v, SEA + 3, B.LANTERN); }
  for (const v of [-27, -17, -6, 6, 17, 27]) { const u = U0 - 3 - Math.floor(r() * 2); const [x, z] = P(u, v); if (x < 3 || z < 3 || x > W - 4 || z > D - 4 || wet(x, z)) continue; const f = w.floorBelow(x + 0.5, SEA + 24, z + 0.5, 40); if (f < SEA + 1 || f > SEA + 7) continue; const top = w.get(x, f - 1, z); if (top !== B.SAND && top !== B.GRASS && top !== B.DIRT) continue; palm(w, x, f, z, r, 1); }
  // ---- the boardwalk across the sand and the dock out over the water, with a wide T at the end
  for (let u = U0 + 2; u <= -1; u++) for (let v = -1; v <= 1; v++) S(u, v, SEA, B.DOCK_PLANK);
  const deck = (u, v) => (u >= 0 && u <= 18 && Math.abs(v) <= 1) || (u >= 15 && u <= 18 && Math.abs(v) <= 7);
  for (let u = 0; u <= 18; u++) for (let v = -7; v <= 7; v++) if (deck(u, v)) S(u, v, SEA + 1, B.DOCK_PLANK);
  const post = (u, v, top) => { const g = Math.min(bedOf(u, v), SEA - 1); for (let y = g + 1; y <= top; y++) S(u, v, y, B.OAK_LOG); };
  for (const u of [0, 5, 10]) for (const s of [-1, 1]) post(u, s * 2, SEA + 2);
  for (const u of [15, 18]) for (const s of [-1, 1]) post(u, s * 8, SEA + 2);
  for (const s of [-1, 1]) { S(0, s * 2, SEA + 3, B.LANTERN); S(18, s * 8, SEA + 3, B.LANTERN); }
  // ---- umbrellas with sun loungers (or towels) underneath, in two staggered rows facing the sea
  const props = []; const prop = (k, u, v, y, yw = yaw, sc = 1) => { const p = spot(P, u, v, y); props.push({ k, x: +p.x.toFixed(2), y: +y.toFixed(2), z: +p.z.toFixed(2), yaw: +yw.toFixed(3), s: sc }); };
  const rows = [[-12, [-18, -13, -8, 6, 11]], [-6, [-16, -11, -6, 8, 13, 18]]]; let n = 0;
  for (const [u, vs] of rows) for (const v of vs) {
    prop('umbrella_' + COLORS[n % COLORS.length], u, v, SEA + 1, r() * Math.PI * 2);
    if (n % 3 === 2) { prop(n % 2 ? 'towel_a' : 'towel_b', u + 0.9, v - 0.9, SEA + 1.01); prop(n % 2 ? 'towel_b' : 'towel_a', u + 0.9, v + 0.9, SEA + 1.01); }
    else { prop(n % 2 ? 'lounger_blue' : 'lounger_yellow', u + 0.8, v - 1.05, SEA + 1); prop(n % 2 ? 'lounger_blue' : 'lounger_yellow', u + 0.8, v + 1.05, SEA + 1); }
    n++;
  }
  prop('beachball', -4, -12.4, SEA + 1); prop('beachball', -9, 3.6, SEA + 1);
  for (const [k, dv] of [['surf_a', 0], ['surf_b', 0.8], ['surf_c', 1.6]]) prop(k, -11.6, 15.6 + dv, SEA + 1, yaw + 0.15);
  for (const v of [-22, -19, -16, -13, -10, 10, 13, 16, 19, 22]) prop('buoy', 11, v, SEA + 0.9);
  for (const u of [5, 8]) for (const s of [-1, 1]) prop('buoy', u, s * 22, SEA + 0.9);
  // ---- the lifeguard tower: legs, a platform with a white rail, a striped roof and a flag, and steps at the back
  const tu = -3, tv = -21;
  for (const du of [-1, 1]) for (const dv of [-1, 1]) for (let y = SEA + 1; y <= SEA + 3; y++) S(tu + du, tv + dv, y, B.OAK_LOG);
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) { S(tu + du, tv + dv, SEA + 4, B.DOCK_PLANK); S(tu + du, tv + dv, SEA + 7, dv === 0 ? B.CLOTH_WHITE : B.CLOTH_RED); }
  for (const du of [-1, 1]) for (const dv of [-1, 1]) for (let y = SEA + 5; y <= SEA + 6; y++) S(tu + du, tv + dv, y, B.OAK_LOG);
  for (let dv = -1; dv <= 1; dv++) S(tu + 1, tv + dv, SEA + 5, dv === 0 ? B.CLOTH_RED : B.OAK_LOG);
  S(tu, tv - 1, SEA + 5, B.CLOTH_WHITE); S(tu, tv + 1, SEA + 5, B.CLOTH_WHITE);
  S(tu, tv, SEA + 8, B.OAK_LOG); S(tu, tv, SEA + 9, B.OAK_LOG); S(tu, tv + 1, SEA + 9, B.CLOTH_RED);
  S(tu - 2, tv, SEA + 3, B.DOCK_PLANK); S(tu - 3, tv, SEA + 2, B.DOCK_PLANK); S(tu - 4, tv, SEA + 1, B.DOCK_PLANK);
  // ---- the Coconut Shack: plank walls, a thatched roof, a counter at the front and a striped awning
  for (let u = -17; u <= -13; u++) for (let v = 15; v <= 21; v++) {
    S(u, v, SEA, B.DOCK_PLANK); const wall = u === -17 || v === 15 || v === 21;
    for (let y = SEA + 1; y <= SEA + 3; y++) S(u, v, y, wall ? ((u === -13 && y <= SEA + 3) ? B.OAK_LOG : B.PLANKS) : B.AIR);
    if (u === -13 && !wall) S(u, v, SEA + 1, B.PLANKS);
  }
  for (let u = -18; u <= -12; u++) for (let v = 14; v <= 22; v++) S(u, v, SEA + 4, B.THATCH);
  for (let v = 15; v <= 21; v++) S(-12, v, SEA + 3, v % 2 ? B.CLOTH_YELLOW : B.CLOTH_ORANGE);
  S(-15, 18, SEA + 3, B.LANTERN); S(-16, 16, SEA + 1, B.PLANKS); S(-16, 20, SEA + 1, B.PLANKS);
  // ---- a sandcastle with four towers and a flag
  for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) S(-3 + du, 12 + dv, SEA + 1, B.SANDSTONE);
  for (const du of [-1, 1]) for (const dv of [-1, 1]) S(-3 + du, 12 + dv, SEA + 2, B.SANDSTONE);
  S(-3, 12, SEA + 2, B.SANDSTONE); S(-3, 12, SEA + 3, B.SANDSTONE); S(-3, 12, SEA + 4, B.CLOTH_RED);
  // ---- seashells to collect along the sand
  const taken = new Set(props.map((p) => Math.floor(p.x) + ',' + Math.floor(p.z)));
  for (let k = 0, placed = 0; k < 90 && placed < 22; k++) {
    const u = -15 + Math.floor(r() * 15), v = -V + Math.floor(r() * (2 * V + 1)); if (Math.abs(v) <= 2) continue; const [x, z] = P(u, v);
    if (taken.has(x + ',' + z) || w.get(x, SEA, z) !== B.SAND || w.get(x, SEA + 1, z) !== B.AIR) continue; w.setRaw(x, SEA + 1, z, B.SEASHELL); taken.add(x + ',' + z); placed++;
  }
  // ---- the moorings: two speed boats along the dock and two jet skis at the end
  const moor = (type, u, v) => { const p = spot(P, u, v, SEA); return { type, x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: SEA, h: +yaw.toFixed(4) }; };
  const moorings = [moor('boat', 20.3, 3.6), moor('boat', 20.3, -3.6), moor('jetski', 19.6, 9.6), moor('jetski', 19.6, -9.6)];
  // ---- keep everything else tidy: the club is a protected place, and anything that ended up inside it moves out
  const [fcx, fcz] = P(3, 0); const F = { cx: fcx, cz: fcz, ex: A.ex, ez: A.ez, HU: 22, HV: V + 2, fy: SEA, yaw, theme: 'beach' };
  w.arenas.push(F);
  w.rangers = (w.rangers || []).filter((g) => !w.arenaAt(g.x, g.z, 2));
  w.crates = (w.crates || []).filter((c) => isCrate(w.get(c.x, c.y, c.z)));
  w.potions = (w.potions || []).filter((p) => w.get(p.x, p.y, p.z) === B.POTION_FLASK);
  for (const f of w.friends || []) if (w.arenaAt(f.x, f.z, 1)) { const s = spot(P, -9, f.key === 'noah' ? -3 : 4, SEA + 1); f.x = s.x; f.z = s.z; f.y = SEA + 1; }
  const [cx, cz] = P(0, 0);
  w.beach = {
    name: 'Coral Bay Beach Club', cx: cx + 0.5, cz: cz + 0.5, y: SEA + 1, yaw, A: { cx: A.cx, cz: A.cz, ex: A.ex, ez: A.ez },
    dock: spot(P, 16.5, 0, SEA + 2), captain: Object.assign(spot(P, -1, -3, SEA + 1), { yaw: yaw + Math.PI }), tower: spot(P, tu, tv, SEA + 5), shack: spot(P, -14, 18, SEA + 1),
    props, moorings, fishSpot: spot(P, 17, 0, SEA + 2),
  };
  return w.beach;
}
