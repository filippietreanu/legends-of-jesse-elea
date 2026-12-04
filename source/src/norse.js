// Runeheim, the Viking isle: fjords, the World Tree, hot springs, rune stones, a longhouse village
// and King Frostbeard's hall on a floating island, reached by a rainbow bridge from the top of the World Tree.
// Everything here is original to Voxlings, built from public-domain Norse myth (world tree, rainbow bridge, frost giants).
import { B, IS_CROSS, RAINBOW, isCrate, isLeaves, isLog } from './blocks.js';
import { mulberry32, clamp, hash2, smoothstep, lerp } from './util.js';
import { frame, spot } from './structures.js';

export const NORSE_BIOME_NAMES = ['Whale Sea', 'Pebble Shore', 'Green Vale', 'Pine Woods', 'Rune Glade', 'Golden Birchwood', 'Heather Moor', 'Snowfield', "Giants' Crags", 'Frostcrown Peaks', 'Fjord'];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- fjords: long deep inlets with steep rocky walls
export function carveFjords(w, seed, hf, riverA, contA, mmA) {
  const { W, D, SEA } = w.K; const r = mulberry32(seed + 828);
  const N = W * D; const dist = new Float32Array(N).fill(999), wid = new Float32Array(N);
  const n = 3 + (r() < 0.45 ? 1 : 0); const a0 = r() * TAU; w.fjords = [];
  for (let f = 0; f < n; f++) {
    const a = a0 + (f / n) * TAU + (r() - 0.5) * 0.5;
    let x = W / 2 + Math.cos(a) * W * 0.52, z = D / 2 + Math.sin(a) * D * 0.52;
    let dir = a + Math.PI; const path = []; const end = 66 + r() * 16; const wob = (r() - 0.5) * 0.03, ph = r() * 6;
    for (let s = 0; s < 400; s++) {
      const dc = Math.hypot(x - W / 2, z - D / 2); if (dc < end) break;
      const toC = Math.atan2(D / 2 - z, W / 2 - x); let dd = toC - dir; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
      dir += dd * 0.05 + Math.sin(s * 0.07 + ph) * 0.04 + wob;
      x += Math.cos(dir); z += Math.sin(dir); path.push([x, z]);
    }
    if (path.length < 24) continue;
    const L = path.length;
    path.forEach(([px, pz], k) => {
      const t = k / (L - 1); const hw = 7 - 4.6 * Math.pow(t, 0.85); const R = Math.ceil(hw + 17);
      for (let ix = Math.floor(px - R); ix <= px + R; ix++) for (let iz = Math.floor(pz - R); iz <= pz + R; iz++) {
        if (ix < 1 || iz < 1 || ix >= W - 1 || iz >= D - 1) continue;
        const d = Math.hypot(ix + 0.5 - px, iz + 0.5 - pz); const i = ix * D + iz;
        if (d - hw < dist[i] - wid[i]) { dist[i] = d; wid[i] = hw; }
      }
    });
    w.fjords.push({ path: path.filter((_, k) => k % 6 === 0).map(([px, pz]) => [Math.round(px), Math.round(pz)]) });
  }
  for (let i = 0; i < N; i++) {
    if (dist[i] > 900) continue; const hw = wid[i], e = dist[i] - hw; const land = smoothstep(0.1, 0.42, contA[i]);
    if (e < 0) { hf[i] = Math.min(hf[i], SEA - 5 - 3 * Math.min(1, -e / hw)); riverA[i] = 1; mmA[i] *= 0.5; continue; }
    if (e < 17 && land > 0) {
      const wall = SEA + 3 + 24 * (1 - Math.pow(1 - clamp(e / 5, 0, 1), 2.2));
      const k = (1 - smoothstep(6, 17, e)) * land;
      if (wall > hf[i]) hf[i] = lerp(hf[i], wall, k);
      mmA[i] = Math.max(mmA[i], 0.6 * k); riverA[i] = 0;
    }
  }
}

// ---------------------------------------------------------------- the World Tree
// A giant hollow tree with a spiral staircase inside, windows, glowing golden veins in its bark,
// a lookout platform in its crown and golden apples hanging under the leaves.
export function buildWorldTree(w, r, mask) {
  const { W, D, H, SEA, BIOME } = w.K; let best = null;
  const okB = [BIOME.MEADOW, BIOME.CHERRY, BIOME.AUTUMN, BIOME.DESERT, BIOME.FOREST];
  const CARD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let t = 0; t < 3500; t++) {
    const x = 50 + Math.floor(r() * (W - 100)), z = 50 + Math.floor(r() * (D - 100));
    const dc = Math.hypot(x - w.camp.x, z - w.camp.z); if (dc < 60 || dc > 145) continue;
    const i = x * D + z; if (!okB.includes(w.biome[i])) continue;
    const g = w.ground[i]; if (g < SEA + 3 || g > SEA + 14) continue;
    let mn = 999, mx = -999, wet = 0;
    for (let a = -11; a <= 11; a += 2) for (let c = -11; c <= 11; c += 2) { const h = w.ground[(x + a) * D + z + c]; if (h < mn) mn = h; if (h > mx) mx = h; if (h <= SEA) wet++; }
    if (wet || mx - mn > 7 || mn < SEA + 2) continue;
    const y0 = mn + 1, plat = y0 + 29;
    // the floating hall needs open sky in one direction, a good distance away
    let dirBest = null;
    for (const [dx, dz] of CARD) {
      const hx = x + dx * 70, hz = z + dz * 70; if (hx < 28 || hz < 28 || hx > W - 28 || hz > D - 28) continue;
      let top = 0; for (let u = -24; u <= 24; u += 3) for (let v = -24; v <= 24; v += 3) top = Math.max(top, w.ground[(hx + u) * D + hz + v]);
      for (let s = 9; s < 52; s += 2) for (let o = -4; o <= 4; o += 2) { const bx = x + dx * s + (dz ? o : 0), bz = z + dz * s + (dx ? o : 0); top = Math.max(top, w.ground[bx * D + bz] - 5); }
      if (!dirBest || top < dirBest.top) dirBest = { dx, dz, top };
    }
    if (!dirBest || dirBest.top > plat - 15) continue;
    const sc = (w.biome[i] === BIOME.CHERRY ? 1.2 : 0) - (mx - mn) * 0.25 + r() + (dc > 85 ? 0.6 : 0) + (plat - dirBest.top) * 0.02;
    if (!best || sc > best.sc) best = { x, z, y0, dx: dirBest.dx, dz: dirBest.dz, sc };
  }
  if (!best) return;
  const { x: X, z: Z, y0 } = best; const cx = X + 0.5, cz = Z + 0.5;
  const TOP = y0 + 28, PLAT = y0 + 29;
  const Rof = (y) => { const k = clamp((y - y0) / 28, 0, 1); let R = 6.3 - 1.7 * k; if (y - y0 < 4) R += (4 - (y - y0)) * 0.6; return R; };
  const set = (x, y, z, b) => w.setRaw(x, y, z, b);
  // clear old trees, plants and crates; level a mossy clearing
  for (let x = X - 24; x <= X + 24; x++) for (let z = Z - 24; z <= Z + 24; z++) {
    if (!w.inBounds(x, 0, z) || Math.hypot(x - X, z - Z) > 24) continue;
    for (let y = y0 - 2; y < H; y++) { const b = w.get(x, y, z); if (isLeaves(b) || isLog(b) || IS_CROSS[b] || isCrate(b)) set(x, y, z, B.AIR); }
    mask[x * D + z] = 1;
  }
  for (let x = X - 14; x <= X + 14; x++) for (let z = Z - 14; z <= Z + 14; z++) {
    const d = Math.hypot(x - X, z - Z); if (d > 14) continue; const i = x * D + z; const g = w.ground[i];
    const top = d < 10 ? y0 - 1 : Math.round(lerp(y0 - 1, g, (d - 10) / 4));
    for (let y = Math.min(g, top) - 2; y < top; y++) if (y > 0) set(x, y, z, B.DIRT);
    set(x, top, z, B.GRASS); for (let y = top + 1; y < y0 + 6; y++) set(x, y, z, B.AIR);
    w.ground[i] = top;
  }
  // roots: eight thick roots arching out of the ground (none in front of the door)
  const doorA = Math.atan2(w.camp.z - cz, w.camp.x - cx);
  for (let k = 0; k < 8; k++) {
    const a = doorA + Math.PI / 8 + (k * TAU) / 8 + (r() - 0.5) * 0.25; const len = 11 + r() * 4;
    for (let s = Rof(y0) + 0.4; s < len; s += 0.4) {
      const t = s / len; const px = cx + Math.cos(a) * s, pz = cz + Math.sin(a) * s; const py = y0 - 1 + Math.sin(t * Math.PI) * 2.4 * (1 - t * 0.3) - t * 1.2; const th = 1.5 - t * 0.7;
      for (let ox = -2; ox <= 2; ox++) for (let oy = -2; oy <= 2; oy++) for (let oz = -2; oz <= 2; oz++) { if (Math.hypot(ox, oy * 1.2, oz) > th) continue; const bx = Math.floor(px + ox), by = Math.floor(py + oy), bz = Math.floor(pz + oz); if (by >= y0 - 2) set(bx, by, bz, B.ELDER_LOG); }
    }
  }
  // the hollow trunk and its spiral staircase (12 steps a turn; each step is one block higher than the last)
  const N = 10, step = TAU / N, a0 = doorA + 0.42;
  const sectorOf = (ang) => { let a = (ang - a0) % TAU; if (a < 0) a += TAU; return Math.floor(a / step); };
  for (let y = y0 - 1; y <= TOP; y++) {
    const R = Rof(y), Rin = R - 1.55; const k = y - y0;
    for (let x = Math.floor(cx - R - 1); x <= cx + R + 1; x++) for (let z = Math.floor(cz - R - 1); z <= cz + R + 1; z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz; const d = Math.hypot(dx, dz); if (d > R) continue;
      if (y === y0 - 1) { set(x, y, z, d < Rin ? B.PLANKS : B.ELDER_LOG); continue; }
      if (d > Rin) { set(x, y, z, B.ELDER_LOG); continue; }
      if (d < 0.75) { set(x, y, z, k % 7 === 4 ? B.LANTERN : B.ELDER_LOG); continue; }
      const s = sectorOf(Math.atan2(dz, dx));
      set(x, y, z, k >= 0 && (k - s) % N === 0 && k - s >= 0 ? B.DARK_PLANKS : B.AIR);
    }
  }
  // the door (facing camp) and windows beside the stairs
  for (let y = y0; y <= y0 + 2; y++) for (let x = X - 10; x <= X + 10; x++) for (let z = Z - 10; z <= Z + 10; z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz; const d = Math.hypot(dx, dz); if (d < Rof(y) - 1.7 || d > Rof(y) + 0.2) continue;
    let da = Math.atan2(dz, dx) - doorA; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; if (Math.abs(da) < 0.2 + (y === y0 + 2 ? 0 : 0.06)) set(x, y, z, B.AIR);
  }
  for (const k of [6, 12, 17, 22, 26]) {
    const am = a0 + ((k % N) + 0.5) * step, y = y0 + k + 1;
    for (let yy = y; yy <= y + 1; yy++) for (let x = X - 9; x <= X + 9; x++) for (let z = Z - 9; z <= Z + 9; z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz; const d = Math.hypot(dx, dz); const R = Rof(yy); if (d < R - 1.7 || d > R + 0.2) continue;
      let da = Math.atan2(dz, dx) - am; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; if (Math.abs(da) * d < 0.62) set(x, yy, z, B.AIR);
    }
  }
  // branches spreading out under the crown
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU + r() * 0.4, y1 = PLAT - 5 + Math.floor(r() * 4), len = 13 + r() * 4;
    for (let s = Rof(TOP) + 0.5; s < len; s += 0.4) { const t = s / len; const px = cx + Math.cos(a) * s, pz = cz + Math.sin(a) * s, py = y1 + t * 5.5; const th = 1.25 - t * 0.5;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) for (let oz = -1; oz <= 1; oz++) if (Math.hypot(ox, oy, oz) <= th) set(Math.floor(px + ox), Math.floor(py + oy), Math.floor(pz + oz), B.ELDER_LOG); }
  }
  // the crown: a vast dome of leaves around a sheltered clearing over the platform
  const CY = PLAT + 5, RX = 19, RY = 10.5;
  const lobes = []; for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + r() * 0.5, d = 9 + r() * 7; lobes.push([cx + Math.cos(a) * d, PLAT + 4 + r() * 8 - (d > 13 ? 3 : 0), cz + Math.sin(a) * d, 6 + r() * 3]); }
  lobes.push([cx + (r() - 0.5) * 6, PLAT + 13, cz + (r() - 0.5) * 6, 8]);
  for (let y = PLAT - 7; y <= Math.min(H - 2, PLAT + 22); y++) for (let x = X - 24; x <= X + 24; x++) for (let z = Z - 24; z <= Z + 24; z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, dy = y + 0.5 - CY; const dxz = Math.hypot(dx, dz);
    const wob = Math.sin(Math.atan2(dz, dx) * 5 + y * 0.6) * 1.2 + hash2(x, z, 77) * 1.1;
    let e = (dxz / (RX + wob)) ** 2 + (dy / RY) ** 2;
    for (const [lx, ly, lz, lr] of lobes) e = Math.min(e, ((x + 0.5 - lx) ** 2 + ((y + 0.5 - ly) * 1.25) ** 2 + (z + 0.5 - lz) ** 2) / (lr * lr));
    if (e > 1) continue;
    if (dxz < 10 && y > PLAT && y < PLAT + 7) continue;                 // the clearing
    if (y <= PLAT && dxz < Rof(Math.min(y, TOP)) + 2) continue;          // never inside or hugging the trunk
    if (e > 0.82 && hash2(x * 3 + y, z, 91) < 0.35) continue;          // ragged edges
    if (w.get(x, y, z) === B.AIR) set(x, y, z, B.ELDER_LEAVES);
  }
  // platform with a low carved rail and lanterns
  for (let x = X - 9; x <= X + 9; x++) for (let z = Z - 9; z <= Z + 9; z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz; const d = Math.hypot(dx, dz); if (d > 8.6) continue;
    if (d < Rof(TOP) - 1.5) { const s = sectorOf(Math.atan2(dz, dx)); const kk = (TOP - y0 - s) % N; if (d >= 0.75 && kk <= 2 && kk >= 0) { set(x, PLAT, z, B.AIR); set(x, PLAT + 1, z, B.AIR); continue; } }
    set(x, PLAT, z, d < 0.75 ? B.GOLD_BLOCK : B.DARK_PLANKS);
    for (let y = PLAT + 1; y <= PLAT + 6; y++) set(x, y, z, B.AIR);
    if (d > 7.7) { set(x, PLAT + 1, z, B.CARVED_WOOD); if ((x + z) % 4 === 0) set(x, PLAT + 2, z, B.LANTERN); }
  }
  // golden apples hanging under the outer leaves
  let apples = 0;
  for (let tries = 0; tries < 900 && apples < 14; tries++) {
    const a = r() * TAU, d = 11 + r() * 8; const x = Math.floor(cx + Math.cos(a) * d), z = Math.floor(cz + Math.sin(a) * d);
    for (let y = PLAT - 7; y < PLAT + 4; y++) if (w.get(x, y, z) === B.AIR && w.get(x, y + 1, z) === B.ELDER_LEAVES && w.get(x, y - 1, z) === B.AIR) { set(x, y, z, B.GOLDEN_APPLE); apples++; break; }
  }
  const doorD = Rof(y0) + 1.2;
  w.worldTree = { x: cx, z: cz, y: y0, top: PLAT, plat: PLAT + 1, dir: [best.dx, best.dz], doorA, canopyR: RX,
    door: { x: cx + Math.cos(doorA) * doorD, y: y0, z: cz + Math.sin(doorA) * doorD }, deck: { x: cx + best.dx * 3.5 + best.dz * 5, y: PLAT + 1, z: cz + best.dz * 3.5 - best.dx * 5 } };
  // a straw nest on the far side of the platform, where a dragon egg waits
  { const nx = cx - best.dz * 5.2 - best.dx * 1.5, nz = cz + best.dx * 5.2 - best.dz * 1.5; const ix = Math.floor(nx), iz = Math.floor(nz);
    for (let x = ix - 2; x <= ix + 2; x++) for (let z = iz - 2; z <= iz + 2; z++) { const d = Math.hypot(x - ix, z - iz); if (d > 0.9 && d < 2.4 && w.get(x, PLAT, z) === B.DARK_PLANKS && w.get(x, PLAT + 1, z) === B.AIR) set(x, PLAT + 1, z, B.THATCH); }
    if (w.get(ix, PLAT, iz) === B.DARK_PLANKS) set(ix, PLAT, iz, B.THATCH);
    w.worldTree.nest = { x: ix + 0.5, y: PLAT + 1, z: iz + 0.5 }; }
  w.giant = w.giant || null;
}

// ---------------------------------------------------------------- King Frostbeard's hall on a floating island, and the rainbow bridge up to it
export function buildSkyHall(w, r, footprints) {
  const T = w.worldTree; if (!T) return;
  const { W, D, H } = w.K; const [dx, dz] = T.dir;
  const hcx = Math.floor(T.x) + dx * 70, hcz = Math.floor(T.z) + dz * 70; const Yh = T.top + 3; const RI = 21;
  const set = (x, y, z, b) => w.setRaw(x, y, z, b);
  const ph1 = r() * TAU, ph2 = r() * TAU; const rr = (a) => RI + Math.sin(a * 3 + ph1) * 2 + Math.sin(a * 5 + ph2) * 1.1;
  // the floating island: a lawn on top, earth and stone beneath, icicles hanging below
  for (let x = hcx - RI - 4; x <= hcx + RI + 4; x++) for (let z = hcz - RI - 4; z <= hcz + RI + 4; z++) {
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) continue;
    const ddx = x + 0.5 - hcx, ddz = z + 0.5 - hcz; const d = Math.hypot(ddx, ddz); const R = rr(Math.atan2(ddz, ddx)); if (d > R) continue;
    const k = 1 - (d / R) ** 2; const th = Math.round(2 + 15 * Math.pow(k, 0.75) + (hash2(x, z, 404) - 0.5) * 3);
    for (let y = Yh - th; y <= Yh; y++) { const dep = Yh - y; set(x, y, z, dep === 0 ? B.GRASS : dep < 3 ? B.DIRT : hash2(x * 7 + y, z, 405) < 0.03 ? B.CRYSTAL : B.STONE); }
    if (hash2(x, z, 406) < 0.07) { const n = 1 + Math.floor(hash2(x, z, 407) * 3); for (let k2 = 1; k2 <= n; k2++) set(x, Yh - th - k2, z, B.ICE); }
    for (let y = Yh + 1; y < Math.min(H, Yh + 14); y++) set(x, y, z, B.AIR);
  }
  // fluffy clouds around the rim
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * TAU + r() * 0.2; const R = rr(a) + 0.5 + r() * 2.5; const px = hcx + Math.cos(a) * R, pz = hcz + Math.sin(a) * R, py = Yh - 2 - r() * 5; const cr = 2 + r() * 2.4;
    for (let x = Math.floor(px - cr); x <= px + cr; x++) for (let y = Math.floor(py - cr); y <= py + cr; y++) for (let z = Math.floor(pz - cr); z <= pz + cr; z++) {
      if (Math.hypot(x + 0.5 - px, (y + 0.5 - py) * 1.6, z + 0.5 - pz) > cr) continue; if (w.get(x, y, z) === B.AIR) set(x, y, z, B.CLOUD);
    }
  }
  // the hall: an open courtyard of ice bricks with gold trim, corner towers with cold blue lamps and a throne at the back
  const HU = 11, HV = 9; const A = { cx: hcx, cz: hcz, ex: -dx, ez: -dz, fy: Yh, HU: 17, HV: 17, theme: 'skyhall' }; const P = frame(A); const fy = Yh;
  const S = (u, v, y, b) => { const [x, z] = P(u, v); set(x, y, z, b); };
  const fu = HU - 4, fv = HV - 3;
  for (let u = -HU; u <= HU; u++) for (let v = -HV; v <= HV; v++) {
    const inField = Math.abs(u) <= fu && Math.abs(v) <= fv; let b = inField ? B.GLACIER : ((u + v) & 1 ? B.ICE_BRICK : B.STONE_BRICKS);
    if (inField && (Math.abs(u) === fu || Math.abs(v) === fv || u === 0)) b = B.ARENA_LINE;
    const dd = Math.hypot(u, v); if (inField && dd > 2.4 && dd < 3.4) b = B.ARENA_LINE;
    if (!inField && u > fu && Math.abs(v) <= 1) b = B.GOLD_BLOCK;
    S(u, v, fy, b);
  }
  const WH = 5;
  for (let u = -HU - 1; u <= HU + 1; u++) for (let v = -HV - 1; v <= HV + 1; v++) {
    if (Math.abs(u) !== HU + 1 && Math.abs(v) !== HV + 1) continue;
    const gate = u === HU + 1 && Math.abs(v) <= 2;
    for (let y = fy + 1; y <= fy + WH; y++) { if (gate && y <= fy + 4) continue; S(u, v, y, y === fy + WH ? B.GOLD_BLOCK : y === fy + 1 ? B.STONE_BRICKS : B.ICE_BRICK); }
    if ((u + v) % 2 === 0) S(u, v, fy + WH + 1, B.ICE_BRICK);
    S(u, v, fy, B.STONE_BRICKS);
  }
  for (const [cu, cv] of [[-HU - 1, -HV - 1], [-HU - 1, HV + 1], [HU + 1, -HV - 1], [HU + 1, HV + 1]]) {
    for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) for (let y = fy + 1; y <= fy + 10; y++) S(cu + du, cv + dv, y, y === fy + 10 ? B.GOLD_BLOCK : (du === 0 && dv === 0 && y % 3 === 0 ? B.LAMP_CYAN : B.ICE_BRICK));
    S(cu, cv, fy + 11, B.LAMP_CYAN); for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S(cu + du, cv + dv, fy + 11, B.ICE_BRICK);
  }
  // gate posts with carved lintel and two rune stones
  for (const v of [-3, 3]) { for (let y = fy + 1; y <= fy + 7; y++) S(HU + 1, v, y, B.CARVED_WOOD); S(HU + 1, v, fy + 8, B.LAMP_CYAN); S(HU + 2, v, fy + 1, B.RUNESTONE); S(HU + 2, v, fy + 2, B.RUNESTONE); }
  for (let v = -3; v <= 3; v++) { S(HU + 1, v, fy + 5, B.CARVED_WOOD); S(HU + 1, v, fy + 6, Math.abs(v) <= 1 ? B.GOLD_BLOCK : B.CARVED_WOOD); }
  // throne dais, the giant's seat, banners
  for (let u = -HU; u <= -HU + 2; u++) for (let v = -4; v <= 4; v++) { const h = u <= -HU + 1 ? 2 : 1; for (let y = fy + 1; y <= fy + h; y++) S(u, v, y, Math.abs(v) === 4 ? B.GOLD_BLOCK : y === fy + h ? B.CLOTH_BLUE : B.STONE_BRICKS); }
  for (let v = -2; v <= 2; v++) for (let y = fy + 3; y <= fy + 8; y++) S(-HU, v, y, Math.abs(v) === 2 ? B.GOLD_BLOCK : y === fy + 8 ? B.GOLD_BLOCK : B.ICE_BRICK);
  for (const v of [-2, 2]) { S(-HU + 1, v, fy + 3, B.ICE_BRICK); S(-HU + 1, v, fy + 4, B.GOLD_BLOCK); }
  for (const v of [-7, -5, 5, 7]) for (let y = fy + 1; y <= fy + 4; y++) S(-HU - 1, v, y, (y + v) % 2 ? B.CLOTH_BLUE : B.CLOTH_WHITE);
  for (const u of [-6, 0, 6]) for (const v of [-HV, HV]) { S(u, v, fy + 1, B.ICE_BRICK); S(u, v, fy + 2, B.ICE_BRICK); S(u, v, fy + 3, B.LAMP_CYAN); }
  for (const u of [-3, 3]) for (const v of [-HV - 1, HV + 1]) for (let y = fy + 2; y <= fy + 5; y++) S(u, v, y, y === fy + 5 ? B.CLOTH_YELLOW : B.CLOTH_BLUE);
  for (let u = fu + 1; u <= HU; u++) for (let v = -1; v <= 1; v++) S(u, v, fy, v === 0 ? B.GOLD_BLOCK : B.CLOTH_BLUE);
  A.leader = spot(P, -HU + 1, 0, fy + 3); A.foeSpot = spot(P, -3, 0, fy + 1); A.playerSpot = spot(P, 7, 0, fy + 1); A.gate = spot(P, HU + 1, 0, fy + 11); A.yaw = Math.atan2(A.ex, A.ez);
  // the rainbow bridge: six bright lanes arching from the World Tree's platform down onto the island
  const sx = Math.floor(T.x), sz = Math.floor(T.z); const start = 6, end = 70 - Math.round(rr(Math.atan2(-dz, -dx))) + 3; const L = end - start;
  const Y0 = T.top, Y1 = Yh, ARC = 7; const px = -dz, pz = dx;
  for (let s = start; s <= end; s++) {
    const t = (s - start) / L; const y = Math.floor(Y0 + (Y1 - Y0) * t + ARC * Math.sin(Math.PI * t) + 0.0001);
    for (let k = -3; k <= 2; k++) {
      const x = sx + dx * s + px * k, z = sz + dz * s + pz * k;
      set(x, y, z, RAINBOW[k + 3]); if (t > 0.04 && t < 0.96) set(x, y - 1, z, RAINBOW[k + 3]);
      for (let yy = y + 1; yy <= y + 4; yy++) if (w.get(x, yy, z) !== B.AIR) set(x, yy, z, B.AIR);
    }
    // keep the way clear of leaves on each side, with lanterns through the leafy tunnel
    for (const k of [-5, -4, 3, 4]) for (let yy = y; yy <= y + 4; yy++) { const x = sx + dx * s + px * k, z = sz + dz * s + pz * k; if (w.get(x, yy, z) === B.ELDER_LEAVES) set(x, yy, z, B.AIR); }
    if (s % 5 === 0 && s < T.canopyR + 2) for (const k of [-6, 5]) { const x = sx + dx * s + px * k, z = sz + dz * s + pz * k; if (w.get(x, y + 2, z) === B.ELDER_LEAVES) set(x, y + 2, z, B.LANTERN); }
  }
  A.bridge = { from: [sx + dx * start, Y0 + 1, sz + dz * start], to: [sx + dx * end, Y1 + 1, sz + dz * end] };
  w.skyHall = A; footprints.push(A);
}

// ---------------------------------------------------------------- the longhouse village by the water, with a pier and a longship
export function buildNorseVillage(w, r, footprints, okLand, far, clearOf) {
  const { W, D, H, SEA } = w.K; let best = null; const CARD = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let pass = 0; pass < 3 && !best; pass++) for (let t = 0; t < 2600; t++) {
    const cx = 30 + Math.floor(r() * (W - 60)), cz = 30 + Math.floor(r() * (D - 60));
    if (!okLand(cx, cz) || !clearOf(cx, cz) || !far(cx, cz, footprints, 42)) continue;
    const dc = Math.hypot(cx - w.camp.x, cz - w.camp.z); if (dc < 40 || dc > 160) continue;
    if (w.worldTree && Math.hypot(cx - w.worldTree.x, cz - w.worldTree.z) < 48) continue;
    let mn = 999, mx = -999, sum = 0, n = 0, wet = 0;
    for (let a = -11; a <= 11; a += 2) for (let c = -11; c <= 11; c += 2) { const h = w.ground[(cx + a) * D + cz + c]; if (h <= SEA) wet++; mn = Math.min(mn, h); mx = Math.max(mx, h); sum += h; n++; }
    if (wet > 5 + pass * 3 || mx - mn > 8 + pass * 3 || mn <= SEA) continue;
    // water a short walk away in one direction, for the pier and the longship
    let sea = null;
    for (const [ex, ez] of CARD) { let k = 12; for (; k < 30; k++) { const xx = cx + ex * k, zz = cz + ez * k; if (xx < 2 || zz < 2 || xx >= W - 2 || zz >= D - 2) break; if (w.ground[xx * D + zz] <= SEA - 1) break; } if (k < 30) { let deep = 0; for (let j = k; j < k + 12; j++) { const xx = cx + ex * j, zz = cz + ez * j; if (xx < 2 || zz < 2 || xx >= W - 2 || zz >= D - 2) break; if (w.ground[xx * D + zz] <= SEA - 1) deep++; } let climb = 0; for (let j = 10; j < k; j++) climb = Math.max(climb, w.ground[(cx + ex * j) * D + cz + ez * j] - (sum / n)); if (deep >= 7 - pass * 2 && climb < 4 + pass * 3 && (!sea || k < sea.k)) sea = { ex, ez, k }; } }
    if (!sea && pass < 2) continue;
    if (!sea) { const dx = w.camp.x - cx, dz = w.camp.z - cz; sea = Math.abs(dx) > Math.abs(dz) ? { ex: -Math.sign(dx) || 1, ez: 0, k: 99 } : { ex: 0, ez: -Math.sign(dz) || 1, k: 99 }; }
    const sc = -(mx - mn) * 0.4 - wet * 0.3 - Math.min(sea.k, 40) * 0.1 + r() * 0.8;
    if (!best || sc > best.sc) best = { cx, cz, ex: sea.ex, ez: sea.ez, k: sea.k, fy: clamp(Math.round(sum / n), SEA + 1, H - 30), sc };
  }
  if (!best) return;
  const A = Object.assign(best, { HU: 12, HV: 13, theme: 'village_n' }); const P = frame(A); const fy = A.fy;
  const S = (u, v, y, b) => { const [x, z] = P(u, v); w.setRaw(x, y, z, b); };
  const G = (u, v) => { const [x, z] = P(u, v); return w.ground[x * D + z]; };
  // level the village green
  for (let u = -14; u <= 12; u++) for (let v = -15; v <= 15; v++) {
    const [x, z] = P(u, v); if (!w.inBounds(x, 0, z)) continue; const edge = Math.max(Math.abs(v) - 13, u - 9, -u - 12); const g = w.ground[x * D + z];
    const top = edge <= 0 ? fy : Math.round(fy + (g - fy) * clamp(edge / 3, 0, 1)); if (edge > 0 && g <= SEA) continue;
    for (let y = Math.max(1, Math.min(g, top) - 3); y < top; y++) w.setRaw(x, y, z, B.DIRT);
    w.setRaw(x, top, z, edge <= 0 && Math.abs(v) <= 3 && u > -5 && u < 9 ? (hash2(x, z, 515) < 0.5 ? B.GRAVEL : B.COBBLE) : B.GRASS);
    for (let y = top + 1; y < Math.min(H, top + 16); y++) w.setRaw(x, y, z, B.AIR);
    w.ground[x * D + z] = top;
  }
  // a longhouse: dark plank walls, carved corner posts, a steep thatched roof with crossed carvings on the gables
  const house = (u0, u1, v0, v1, doorAt) => {
    const alongU = u1 - u0 > v1 - v0; const c0 = alongU ? v0 : u0, c1 = alongU ? v1 : u1; const mid = (c0 + c1) / 2, hw = (c1 - c0) / 2;
    const at = (a, c) => (alongU ? [a, c] : [c, a]);
    const a0 = alongU ? u0 : v0, a1 = alongU ? u1 : v1;
    for (let a = a0; a <= a1; a++) for (let c = c0; c <= c1; c++) {
      const [u, v] = at(a, c); const wall = a === a0 || a === a1 || c === c0 || c === c1; S(u, v, fy, wall ? B.DARK_PLANKS : B.PLANKS);
      if (!wall) { for (let y = fy + 1; y <= fy + 8; y++) S(u, v, y, B.AIR); continue; }
      const corner = (a === a0 || a === a1) && (c === c0 || c === c1);
      for (let y = fy + 1; y <= fy + 3; y++) S(u, v, y, corner ? B.CARVED_WOOD : B.DARK_PLANKS);
      if (corner) S(u, v, fy + 4, B.CARVED_WOOD);
    }
    // roof
    const rows = Math.ceil(hw) + 1;
    for (let k = 0; k <= rows; k++) for (let a = a0 - 1; a <= a1 + 1; a++) for (const side of [-1, 1]) {
      const c = Math.round(mid + side * (hw + 1 - k)); const [u, v] = at(a, c); S(u, v, fy + 4 + k, B.THATCH);
      if (a >= a0 && a <= a1 && (a === a0 || a === a1)) for (let y = fy + 4; y < fy + 4 + k; y++) { for (let cc = Math.min(c, Math.round(mid)); cc <= Math.max(c, Math.round(mid)); cc++) { const [uu, vv] = at(a, cc); S(uu, vv, y, B.DARK_PLANKS); } }
    }
    for (const a of [a0 - 1, a1 + 1]) { const top = fy + 4 + rows; for (const side of [-1, 1]) { const [u, v] = at(a, Math.round(mid) + side); S(u, v, top + 1, B.CARVED_WOOD); } const [u, v] = at(a, Math.round(mid)); S(u, v, top, B.CARVED_WOOD); }
    // door, hearth, benches and a lantern
    const [du, dv] = doorAt; for (let y = fy + 1; y <= fy + 2; y++) S(du, dv, y, B.AIR);
    const am = Math.round((a0 + a1) / 2), cm = Math.round(mid); const [hu, hv] = at(am, cm); S(hu, hv, fy, B.COBBLE); S(hu, hv, fy + 1, B.TORCH);
    for (let a = a0 + 2; a <= a1 - 2; a += 2) for (const c of [c0 + 1, c1 - 1]) { const [u, v] = at(a, c); if (!(Math.abs(u - du) <= 1 && Math.abs(v - dv) <= 1)) S(u, v, fy + 1, B.DARK_PLANKS); }
    const [lu, lv] = at(am + 2, cm); S(lu, lv, fy + 3, B.LANTERN);
  };
  // the chief's great hall at the back, two longhouses on the sides
  house(-12, -6, -9, 9, [-6, 0]);
  house(-3, 8, -13, -8, [2, -8]);
  house(-3, 8, 8, 13, [2, 8]);
  for (const v of [-2, 2]) { S(-5, v, fy + 1, B.CARVED_WOOD); S(-5, v, fy + 2, B.CARVED_WOOD); S(-5, v, fy + 3, B.LANTERN); for (let y = fy + 1; y <= fy + 3; y++) S(-6, v * 2, y, y % 2 ? B.CLOTH_RED : B.CLOTH_WHITE); }
  // fire pit on the green, with log seats
  for (let u = 0; u <= 2; u++) for (let v = -1; v <= 1; v++) S(u, v, fy, B.COBBLE); S(1, 0, fy + 1, B.TORCH); for (const [u, v] of [[-1, -1], [3, 1], [1, -3], [1, 3]]) S(u, v, fy + 1, B.PINE_LOG);
  for (const [u, v] of [[6, -5], [6, 5], [-4, 6], [-4, -6]]) { S(u, v, fy + 1, B.CARVED_WOOD); S(u, v, fy + 2, B.CARVED_WOOD); S(u, v, fy + 3, B.LANTERN); }
  // pier out over the water (seaside villages only)
  if (A.k < 99) {
  let endU = 9; for (let u = 9; u < A.k + 14; u++) { const [x, z] = P(u, 0); if (!w.inBounds(x, 0, z)) break; endU = u; const g = G(u, 0); if (u > A.k + 3 && g <= SEA - 2) { if (u > A.k + 11) break; } }
  for (let u = 8; u <= endU; u++) for (let v = -1; v <= 1; v++) {
    const [x, z] = P(u, v); const g = w.ground[x * D + z]; if (g > SEA + 1) continue;
    S(u, v, SEA + 1, B.PLANKS); for (let y = SEA + 2; y <= SEA + 6; y++) S(u, v, y, B.AIR);
    if (Math.abs(v) === 1 && u % 3 === 0) { for (let y = g + 1; y <= SEA; y++) S(u, v, y, B.PINE_LOG); S(u, v, SEA + 2, B.PINE_LOG); if (u % 6 === 0) S(u, v, SEA + 3, B.LANTERN); }
  }
  // the longship, moored beside the pier
  const bu0 = Math.max(10, endU - 13), bu1 = endU - 1, bv = 4;
  const hullDepth = (u) => { const t = (u - bu0) / (bu1 - bu0); return 1 - Math.pow(Math.abs(t * 2 - 1), 3); };
  for (let u = bu0 - 1; u <= bu1 + 1; u++) {
    const k = clamp(hullDepth(u), 0, 1); const half = Math.round(1 + 1.6 * k);
    for (let v = bv - half; v <= bv + half; v++) {
      const edge = Math.abs(v - bv) === half; const [x, z] = P(u, v); if (!w.inBounds(x, 0, z) || w.ground[x * D + z] > SEA) continue;
      S(u, v, SEA, B.DARK_PLANKS); for (let y = SEA + 1; y <= SEA + 4; y++) S(u, v, y, B.AIR);
      if (edge || u === bu0 - 1 || u === bu1 + 1) { S(u, v, SEA + 1, B.DARK_PLANKS); if (k > 0.3) S(u, v, SEA + 2, (u + v) % 3 === 0 ? B.CLOTH_YELLOW : B.CLOTH_RED); }
    }
  }
  for (const [u, dir] of [[bu0 - 2, -1], [bu1 + 2, 1]]) { S(u, bv, SEA + 1, B.CARVED_WOOD); S(u, bv, SEA + 2, B.CARVED_WOOD); S(u + dir, bv, SEA + 3, B.CARVED_WOOD); S(u + dir, bv, SEA + 4, B.CARVED_WOOD); S(u, bv, SEA + 5, B.CARVED_WOOD); }
  const mu = Math.round((bu0 + bu1) / 2); for (let y = SEA + 1; y <= SEA + 9; y++) S(mu, bv, y, B.PINE_LOG);
  for (let v = bv - 3; v <= bv + 3; v++) for (let y = SEA + 4; y <= SEA + 8; y++) if (v !== bv || y > SEA + 8) S(mu, v, y, Math.floor((v - bv + 3) / 1) % 2 ? B.CLOTH_WHITE : B.CLOTH_RED);
  S(mu, bv, SEA + 10, B.CLOTH_YELLOW);
  A.pier = spot(P, endU - 1, 0, SEA + 2);
  }
  A.chief = spot(P, -4.5, 0.5, fy + 1); A.warden = spot(P, 4, -3, fy + 1); A.yaw = Math.atan2(A.ex, A.ez);
  A.kids = [spot(P, 3, 2.5, fy + 1), spot(P, 0, 3, fy + 1)];
  A.gate = spot(P, 0, 0, fy + 12);
  w.norseVillage = A; footprints.push(A);
}

// ---------------------------------------------------------------- hot springs: warm pools with mossy rims, steaming in the snow
// ---------------------------------------------------------------- the wild dragons' lair: a rocky peak with Dragonfang in its stone
export function buildDragonLair(w, r, footprints) {
  const { W, D, H, SEA } = w.K; const T = w.worldTree, c = w.camp; let best = null, bs = -1e9;
  for (let i = 0; i < 1600; i++) {
    const x = 30 + Math.floor(r() * (W - 60)), z = 30 + Math.floor(r() * (D - 60)); const g = w.ground[x * D + z]; if (g <= SEA + 4) continue;
    if (T && Math.hypot(T.x - x, T.z - z) < 70) continue; if (Math.hypot(c.x - x, c.z - z) < 80) continue;
    if (footprints.some((q) => Math.hypot(q.cx - x, q.cz - z) < (q.HU || 8) + 34)) continue;
    const score = Math.min(g, H - 28) + r() * 5; if (score > bs) { bs = score; best = { x, z }; }
  }
  if (!best) return null;
  const cx = best.x, cz = best.z; const colTop = (x, z) => { for (let y = H - 2; y > 0; y--) { const b = w.get(x, y, z); if (b !== B.AIR && b !== B.WATER && !IS_CROSS[b] && !isLeaves(b) && !isLog(b)) return y; } return SEA; };
  let mx = 0, sum = 0, n = 0; for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) if (dx * dx + dz * dz <= 72) { const t = colTop(cx + dx, cz + dz); mx = Math.max(mx, t); sum += t; n++; }
  const top = Math.min(H - 24, Math.round((mx + sum / n) / 2) + 1);
  const set = (x, y, z, b) => w.setRaw(x, y, z, b);
  for (let x = cx - 12; x <= cx + 12; x++) for (let z = cz - 12; z <= cz + 12; z++) {
    const d = Math.hypot(x - cx, z - cz); const h = hash2(x, z, 77);
    if (d <= 9.2) {
      const t0 = colTop(x, z); for (let y = Math.min(t0, top) - 3; y <= top; y++) if (y > 0) set(x, y, z, y === top ? (d < 3.2 ? B.STONE_BRICKS : h < 0.25 ? B.GRAVEL : h < 0.5 ? B.COBBLE : h < 0.62 ? B.MOSSY_COBBLE : B.BASALT) : h < 0.5 ? B.STONE : B.BASALT);
      for (let y = top + 1; y <= Math.min(H - 1, top + 16); y++) set(x, y, z, B.AIR);
      // a jagged ring of rocks round the edge, with a few gaps to walk in
      if (d > 7.6 && Math.sin(Math.atan2(z - cz, x - cx) * 5) > -0.55) { const hh = 1 + Math.floor(h * 2.5); for (let k = 1; k <= hh; k++) set(x, top + k, z, h < 0.3 ? B.GLACIER : B.BASALT); }
    } else if (d <= 12 && h < 0.16) {
      // glacier spikes on the slopes below
      const t0 = colTop(x, z); if (t0 > SEA) { const hh = 2 + Math.floor(hash2(x, z, 78) * 5); for (let k = 1; k <= hh; k++) set(x, t0 + k, z, k === hh ? B.ICE : B.GLACIER); }
    }
  }
  // standing rune stones
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; const x = Math.round(cx + Math.cos(a) * 6.2), z = Math.round(cz + Math.sin(a) * 6.2); for (let y = top + 1; y <= top + 3; y++) set(x, y, z, y === top + 2 ? B.RUNESTONE : B.STONE_BRICKS); set(x, top + 4, z, B.GLACIER); }
  // the dais with the sword stone in the middle
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) set(cx + dx, top + 1, cz + dz, Math.abs(dx) === 2 && Math.abs(dz) === 2 ? B.GLACIER : B.STONE_BRICKS);
  set(cx, top + 2, cz, B.RUNESTONE);
  // two straw nests with a little hoard of gold, and a supply crate
  for (const s of [-1, 1]) { const nx = cx + s * 4, nz = cz - s * 3; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) set(nx + dx, top + 1, nz + dz, B.THATCH); set(nx, top + 1, nz, B.GOLD_BLOCK); }
  set(cx - 3, top + 1, cz + 5, B.CRATE);
  const A = { cx, cz, ex: 1, ez: 0, HU: 9, HV: 9, fy: top, theme: 'lair' }; footprints.push(A);
  w.dragonLair = { x: cx + 0.5, z: cz + 0.5, y: top + 1, r: 9, sword: { x: cx + 0.5, y: top + 3, z: cz + 0.5 } };
  return A;
}
// ---------------------------------------------------------------- Olympus: a marble temple on a floating cloud, up a spiral cloud stair
export function buildOlympus(w, r, footprints) {
  const { W, D, H, SEA, BIOME } = w.K; const T0 = w.worldTree, c = w.camp, SH = w.skyHall, L = w.dragonLair; let best = null, bs = -1e9;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let i = 0; i < 1500; i++) {
    const gx = 40 + Math.floor(r() * (W - 80)), gz = 40 + Math.floor(r() * (D - 80)); const gy = w.ground[gx * D + gz]; if (gy <= SEA + 2 || gy > H - 50) continue;
    const b = w.biome[gx * D + gz]; if (b === BIOME.OCEAN || b === BIOME.RIVER) continue;
    const [fx, fz] = dirs[Math.floor(r() * 4)]; const cx = gx - fx * 18, cz = gz - fz * 18; if (cx < 20 || cz < 20 || cx > W - 20 || cz > D - 20) continue;
    const far = (x, z, q, d) => !q || Math.hypot(q.x - x, q.z - z) > d;
    if (!far(cx, cz, T0, 62) || !far(gx, gz, T0, 45) || Math.hypot(c.x - gx, c.z - gz) < 50 || Math.hypot(c.x - cx, c.z - cz) < 40) continue;
    if (SH && Math.hypot(SH.cx - cx, SH.cz - cz) < 60) continue; if (L && Math.hypot(L.x - gx, L.z - gz) < 50) continue;
    if (footprints.some((q) => Math.hypot(q.cx - gx, q.cz - gz) < (q.HU || 8) + 16 || Math.hypot(q.cx - cx, q.cz - cz) < (q.HU || 8) + 22)) continue;
    const score = (b === BIOME.MEADOW ? 6 : 0) + r() * 4 - Math.abs(gy - (SEA + 12)) * 0.2; if (score > bs) { bs = score; best = { gx, gz, gy, fx, fz, cx, cz }; }
  }
  if (!best) return null;
  const { gx, gz, gy, fx, fz, cx, cz } = best; const rx = fz, rz = -fx; const T = Math.min(H - 22, gy + 30);
  const set = (x, y, z, b) => w.setRaw(x, y, z, b); const at = (a, b) => [cx + a * rx + b * fx, cz + a * rz + b * fz];
  // the cloud island, puffy underneath, with a few flowers and little olive trees on top
  const R = 13;
  for (let x = cx - R - 1; x <= cx + R + 1; x++) for (let z = cz - R - 1; z <= cz + R + 1; z++) {
    const d = Math.hypot(x - cx, z - cz) + (hash2(x, z, 31) - 0.5) * 1.6; if (d > R) continue;
    const th = 1 + Math.floor(4 * (1 - (d / R) ** 2) + hash2(x, z, 32) * 1.5); for (let y = T - th; y <= T; y++) set(x, y, z, B.CLOUD);
    for (let y = T + 1; y <= T + 13; y++) set(x, y, z, B.AIR);
    const h = hash2(x, z, 33); if (d > 9 && d < R - 1 && h < 0.08) set(x, T + 1, z, h < 0.04 ? B.FLOWER_WHITE : B.FLOWER_YELLOW);
  }
  for (const [a, b] of [[-9, -3], [8, 2], [-8, 5]]) { const [x, z] = at(a, b); for (let y = T + 1; y <= T + 3; y++) set(x, y, z, B.BIRCH_LOG); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 3; dy <= 4; dy++) if (dx || dz || dy === 4) set(x + dx, T + dy, z + dz, B.OAK_LEAVES); }
  // the temple: a stepped base, a ring of fluted columns, a golden band and a low marble roof
  for (let a = -5; a <= 5; a++) for (let b = -7; b <= 7; b++) { const [x, z] = at(a, b); set(x, T, z, B.POLISHED_MARBLE); if (Math.abs(a) <= 4 && Math.abs(b) <= 6) set(x, T + 1, z, B.POLISHED_MARBLE); }
  for (let a = -4; a <= 4; a++) for (let b = -6; b <= 6; b++) {
    const edge = Math.abs(a) === 4 || Math.abs(b) === 6; if (!edge) continue; const [x, z] = at(a, b);
    if ((Math.abs(a) === 4 && b % 2 === 0) || (Math.abs(b) === 6 && a % 2 === 0)) for (let y = T + 2; y <= T + 7; y++) set(x, y, z, B.MARBLE_COLUMN);
    set(x, T + 8, z, B.GOLD_TRIM);
  }
  for (let k = 0; k <= 3; k++) { const y = T + 9 + k; const off = 5 - k * 2 + (k === 3 ? 1 : 0); for (let b = -7; b <= 7; b++) for (let a = -off; a <= off; a++) { const [x, z] = at(a, b); set(x, y, z, k === 0 && (Math.abs(a) === off || Math.abs(b) === 7) ? B.GOLD_TRIM : B.POLISHED_MARBLE); } }
  for (const b of [-6, 6]) { const [x, z] = at(0, b); set(x, T + 10, z, B.GOLD_TRIM); }
  // inside: Zeus's golden throne, two bowls of everlasting fire, and the gods' places
  for (let a = -1; a <= 1; a++) { const [x, z] = at(a, -5); set(x, T + 2, z, B.GOLD_TRIM); const [x2, z2] = at(a, -6); for (let y = T + 2; y <= T + 4; y++) set(x2, y, z2, a === 0 ? B.GOLD_TRIM : B.POLISHED_MARBLE); }
  for (const a of [-3, 3]) { const [x, z] = at(a, -1); set(x, T + 2, z, B.GOLD_TRIM); set(x, T + 3, z, B.LANTERN); }
  const g = (a, b, y) => { const [x, z] = at(a, b); return { x: x + 0.5, y, z: z + 0.5, yaw: Math.atan2(fx, fz) }; };
  const gods = { zeus: g(0, -5, T + 3), hermes: g(-2.2, 3.2, T + 2), athena: g(2.2, 3.2, T + 2), poseidon: g(-2.6, -1.4, T + 2) };
  // the spiral cloud stair from the ground, round a tall marble column
  const sx = gx, sz = gz; for (let x = sx - 5; x <= sx + 5; x++) for (let z = sz - 5; z <= sz + 5; z++) if (Math.hypot(x - sx, z - sz) < 5.2) for (let y = gy + 1; y <= T + 3; y++) set(x, y, z, B.AIR);
  for (let y = gy - 2; y <= T; y++) set(sx, y, sz, B.MARBLE_COLUMN); set(sx, T + 1, sz, B.GOLD_TRIM);
  const steps = T - gy; let last = null;
  for (let i = 0; i <= steps; i++) {
    const ang = Math.atan2(-fz, -fx) + Math.PI - (steps - i) * (Math.PI * 2 / 16); const y = gy + 1 + i - 1;
    for (const rr of [1.6, 2.6]) { const x = Math.round(sx + Math.cos(ang) * rr), z = Math.round(sz + Math.sin(ang) * rr); if (x !== sx || z !== sz) { set(x, y, z, B.CLOUD); set(x, y + 1, z, B.AIR); set(x, y + 2, z, B.AIR); } }
    last = [sx + Math.cos(ang) * 2.1, sz + Math.sin(ang) * 2.1];
  }
  // a cloud bridge from the top of the stair to the island
  if (last) { const bx = last[0], bz = last[1]; const tx = cx + fx * 11, tz = cz + fz * 11; const n = Math.ceil(Math.hypot(tx - bx, tz - bz)); for (let k = 0; k <= n; k++) { const x = Math.round(bx + (tx - bx) * k / n), z = Math.round(bz + (tz - bz) * k / n); for (const [ox, oz] of [[0, 0], [rx, rz]]) { set(x + ox, T, z + oz, B.CLOUD); set(x + ox, T + 1, z + oz, B.AIR); set(x + ox, T + 2, z + oz, B.AIR); } } }
  const A = { cx, cz, ex: fx, ez: fz, HU: 9, HV: 7, fy: T + 1, theme: 'olympus' }; footprints.push(A);
  w.olympus = { x: cx + 0.5, z: cz + 0.5, y: T + 2, top: T, stair: { x: sx + 0.5, z: sz + 0.5, y0: gy + 1, y1: T }, gods };
  return A;
}
export function placeSprings(w, r) {
  const { W, D, SEA, BIOME } = w.K; w.springs = [];
  const okB = [BIOME.TUNDRA, BIOME.FOREST, BIOME.MOUNTAIN, BIOME.CHERRY, BIOME.DESERT, BIOME.MEADOW];
  for (let t = 0; t < 4000 && w.springs.length < 7; t++) {
    const x = 16 + Math.floor(r() * (W - 32)), z = 16 + Math.floor(r() * (D - 32)); const i = x * D + z; const b = w.biome[i]; if (!okB.includes(b)) continue;
    if (w.springs.length < 3 && t < 2500 && b !== BIOME.TUNDRA && b !== BIOME.FOREST && b !== BIOME.MOUNTAIN) continue;
    const g = w.ground[i]; if (g < SEA + 3 || g > SEA + 30) continue;
    if (Math.hypot(x - w.camp.x, z - w.camp.z) < 28 || (w.worldTree && Math.hypot(x - w.worldTree.x, z - w.worldTree.z) < 32)) continue;
    if (w.springs.some((s) => Math.hypot(s.x - x, s.z - z) < 38)) continue;
    let mn = 999, mx = -999; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) { const h = w.ground[(x + a) * D + z + c]; mn = Math.min(mn, h); mx = Math.max(mx, h); }
    if (mx - mn > 3) continue;
    const rad = 2.2 + r() * 1.1;
    for (let a = -5; a <= 5; a++) for (let c = -5; c <= 5; c++) {
      const xx = x + a, zz = z + c; const d = Math.hypot(a, c) + (hash2(xx, zz, 33) - 0.5) * 0.6; const top = mn;
      if (d <= rad) { w.setRaw(xx, top - 2, zz, B.GRAVEL); w.setRaw(xx, top - 1, zz, B.WATER); w.setRaw(xx, top, zz, B.WATER); for (let y = top + 1; y < top + 5; y++) w.setRaw(xx, y, zz, B.AIR); }
      else if (d <= rad + 1.3) { w.setRaw(xx, top, zz, hash2(xx, zz, 34) < 0.6 ? B.MOSSY_COBBLE : B.STONE); for (let y = top + 1; y < top + 4; y++) { const bb = w.get(xx, y, zz); if (IS_CROSS[bb] || isLeaves(bb)) w.setRaw(xx, y, zz, B.AIR); } if (hash2(xx, zz, 35) < 0.18) w.setRaw(xx, top + 1, zz, B.COBBLE); }
    }
    w.springs.push({ x: x + 0.5, z: z + 0.5, y: mn, r: rad });
  }
}

// ---------------------------------------------------------------- rune stones: a circle around the World Tree, and more in the glades
export function placeRuneStones(w, r) {
  const { W, D, SEA, BIOME } = w.K; w.runeStones = [];
  const raise = (x, z, h) => { const g = w.ground[x * D + z]; for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = w.ground[(x + a) * D + z + c]; if (Math.abs(t - g) <= 1) w.setRaw(x + a, t, z + c, B.MOSSY_COBBLE); } for (let y = g + 1; y <= g + h; y++) w.setRaw(x, y, z, B.RUNESTONE); for (let y = g + h + 1; y < g + h + 3; y++) w.setRaw(x, y, z, B.AIR); w.runeStones.push({ x: x + 0.5, y: g + 1, z: z + 0.5, h }); };
  const T = w.worldTree;
  if (T) for (let k = 0; k < 5; k++) {
    const a = T.doorA + Math.PI / 5 + (k * TAU) / 5; const x = Math.floor(T.x + Math.cos(a) * 15.5), z = Math.floor(T.z + Math.sin(a) * 15.5);
    const g = w.ground[x * D + z]; let clear = true; for (let y = g + 1; y <= g + 4; y++) if (w.get(x, y, z) !== B.AIR && !IS_CROSS[w.get(x, y, z)]) clear = false;
    if (clear) raise(x, z, 3);
  }
  for (let t = 0; t < 5000 && w.runeStones.length < 13; t++) {
    const x = 12 + Math.floor(r() * (W - 24)), z = 12 + Math.floor(r() * (D - 24)); const i = x * D + z; const b = w.biome[i]; const g = w.ground[i];
    if (g <= SEA + 1 || b === BIOME.OCEAN || b === BIOME.RIVER || b === BIOME.BEACH || b === BIOME.SNOWPEAK) continue;
    if (b !== BIOME.CHERRY && r() < 0.6) continue;
    if (Math.hypot(x - w.camp.x, z - w.camp.z) < 22 || w.runeStones.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) continue;
    if (T && Math.hypot(x - T.x, z - T.z) < 26) continue;
    let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let c = -1; c <= 1; c++) { if (Math.abs(w.ground[(x + a) * D + z + c] - g) > 1) { ok = false; break; } }
    for (let y = g + 1; y <= g + 4 && ok; y++) { const bb = w.get(x, y, z); if (bb !== B.AIR && !IS_CROSS[bb]) ok = false; }
    if (!ok) continue;
    raise(x, z, r() < 0.3 ? 4 : 3);
  }
}
// after the gyms are built: forget anything they paved over
export function tidyNorse(w) {
  w.runeStones = w.runeStones.filter((s) => w.get(Math.floor(s.x), s.y, Math.floor(s.z)) === B.RUNESTONE).map((s, i) => Object.assign(s, { id: i }));
  w.springs = w.springs.filter((s) => w.get(Math.floor(s.x), s.y, Math.floor(s.z)) === B.WATER);
}
