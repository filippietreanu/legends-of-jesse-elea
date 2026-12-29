// The railway round the island, built in blocks: embankments, viaducts with arches, tunnels through the mountains, and four stations.
import { B, IS_SOLID, IS_CROSS, isLeaves, isLog } from '../blocks.js';
import { hash2 } from '../util.js';
import { railTrack } from './coasters.js';

export function railPath() { return railTrack(); }
const HALF = 2.35;
export function railway(w, M, T) {
  const R = railTrack(), N = R.n, cells = new Map(); // every column near the line belongs to the nearest step of the track
  for (let i = 0; i < N; i++) { const x = R.X[i * 3], z = R.X[i * 3 + 2]; for (let a = Math.floor(x - 7); a <= x + 7; a++) for (let c = Math.floor(z - 7); c <= z + 7; c++) { const dx = a + 0.5 - x, dz = c + 0.5 - z, d = Math.hypot(dx, dz); if (d > 6.8) continue; const k = a * 384 + c, o = cells.get(k); if (!o || d < o.d) cells.set(k, { d, i, side: Math.sign(dx * R.T[i * 3 + 2] - dz * R.T[i * 3]) || 1, a, c }); } }
  const stop = (i) => { for (let q = 0; q < R.stops.length; q++) { let e = Math.abs(i * R.ds - R.stops[q].s); e = Math.min(e, R.len - e); if (e < 14) return [q, e]; } return null; };
  const SIDE = [1, 1, 1, -1]; // which side the platform is on (+1: to the left of the way the train goes)
  const ground = (x, z) => { let y = 94; while (y > 1) { const b = M.get(x, y, z); if (IS_SOLID[b] && !isLeaves(b) && !isLog(b)) break; y--; } return y; };
  for (const q of cells.values()) {
    const { a, c, d, i, side } = q, y = R.X[i * 3 + 1], yd = Math.floor(y - 0.3), g = ground(a, c), st = stop(i), s = i * R.ds; w.keep[a * 384 + c] = 1; if (d < 5.6) for (let k = 1; k < 9; k++) { const b = M.get(a, yd + k, c); if (isLeaves(b) || isLog(b) || IS_CROSS[b]) M.put(a, yd + k, c, B.AIR); }
    if (d <= HALF) {
      const river = g < 31, gap = yd - g; for (let k = 1; k <= 6; k++) M.put(a, yd + k, c, B.AIR); M.put(a, yd, c, d < 1.5 ? B.GRAVEL : B.CASTLE_STONE); if (g > yd + 5) { M.put(a, yd + 7, c, d < 1.4 ? B.STONE_BRICKS : B.CASTLE_DARK); if (d >= 1.4) M.put(a, yd + 6, c, B.CASTLE_DARK); }
      if (gap > 0 && gap <= 3 && !river) for (let k = yd - 1; k >= g; k--) M.put(a, k, c, d > 1.6 ? B.MOSSY_COBBLE : B.STONE); else if (gap > 0) { // a viaduct: piers every 15 steps with round arches between
        const f = ((s % 15) + 15) % 15, e = Math.abs(f - 7.5) / 7.5, th = 1 + Math.floor(6.5 * (1 - Math.sqrt(Math.max(0, 1 - e * e)))); const pier = f < 1.6 || f > 13.4; for (let k = 1; k <= (pier ? 60 : th); k++) { const yy = yd - k; if (yy < 2) break; const b = M.get(a, yy, c); if (IS_SOLID[b] && yy <= g && !isLeaves(b)) break; M.put(a, yy, c, hash2(a * 3 + yy, c, 6) < 0.16 ? B.LIMESTONE : B.CASTLE_STONE); } }
    } else if (d <= 3.35 && g <= yd + 5) { // a low wall along the high parts
      if (yd - g > 3 && !(st && side === SIDE[st[0]])) { M.put(a, yd, c, B.CASTLE_STONE); M.put(a, yd + 1, c, B.FENCE_STONE); for (let k = 2; k < 7; k++) M.put(a, yd + k, c, B.AIR); } else if (g > yd) for (let k = yd + 1; k <= Math.min(yd + 6, 94); k++) M.put(a, k, c, B.AIR);
    } else if (d <= 5.4 && g > yd + 1 && g <= yd + 5) for (let k = yd + 1 + Math.round((d - 3.3) * 1.2); k <= g + 1; k++) M.put(a, k, c, B.AIR); // banks of a cutting
    else if (g > yd + 5 && d <= 3.35) for (let k = 0; k <= 6; k++) M.put(a, yd + k, c, (Math.floor(s / 2) % 7 === 0 && k === 3) ? B.LANTERN : k < 2 ? B.CASTLE_DARK : B.STONE_BRICKS);
    // stations: a platform one step up, with a roof on carved posts
    if (st && side === SIDE[st[0]] && d > HALF && d <= 6.4 && st[1] < 12.5) { for (let k = 1; k <= 7; k++) M.put(a, yd + k, c, B.AIR); M.put(a, yd + 1, c, d < 3.3 ? B.CASTLE_STONE : B.PAVING); for (let k = yd; k > yd - 14; k--) { const b = M.get(a, k, c); if (IS_SOLID[b] && !isLeaves(b) && k <= g) break; M.put(a, k, c, B.CASTLE_STONE); } const roof = st[1] < 8.5; if (roof) { M.put(a, yd + 6, c, d > 5.6 ? B.ROOF_RED : B.ROOF_RED); if (d > 3.6 && d < 5.4) M.put(a, yd + 7, c, B.ROOF_RED); } if (roof && d > 5.5 && Math.round(s) % 4 === 0) for (let k = 2; k <= 5; k++) M.put(a, yd + k, c, k === 5 ? B.CARVED_OAK : B.DARK_PLANKS); else if (d > 5.5 && st[1] > 2.6) M.put(a, yd + 2, c, roof && Math.round(s) % 4 === 2 ? B.FLOWER_BOX : B.FENCE_WOOD); if (roof && Math.abs(d - 4.4) < 0.5 && Math.round(s) % 6 === 0) M.put(a, yd + 5, c, B.LANTERN); }
  }
  w.stations = R.stops.map((q, n) => { const p = R.at(q.s), l = Math.hypot(p.t[0], p.t[2]) || 1, sx = (p.t[2] / l) * SIDE[n], sz = (-p.t[0] / l) * SIDE[n]; const yd = Math.floor(p.p[1] - 0.3); // steps from the ground up to the platform
    const px = p.p[0] + sx * 4.4, pz = p.p[2] + sz * 4.4; for (let k = 6; k < 16; k++) { let done = false; for (let e = -1; e <= 1; e++) { const x = Math.floor(p.p[0] + sx * k + (p.t[0] / l) * e), z = Math.floor(p.p[2] + sz * k + (p.t[2] / l) * e), g = ground(x, z), top = yd + 1 - (k - 6); w.keep[x * 384 + z] = 1; for (let y = Math.max(g, top) + 1; y < Math.max(g, top) + 5; y++) M.put(x, y, z, B.AIR); if (g < top) { for (let y = top; y > g; y--) M.put(x, y, z, B.CASTLE_STONE); } else { for (let y = g; y > top + (g - top > 0 ? Math.max(0, k - 6 - 8) : 0) && y > top; y--) M.put(x, y, z, B.AIR); if (M.get(x, top, z) !== B.AIR) M.put(x, top, z, B.GRAVEL); if (g === top) done = true; } } if (done) break; } M.put(Math.floor(px - (p.t[0] / l) * 9), yd + 2, Math.floor(pz - (p.t[2] / l) * 9), B.CRATE); w.crates.push({ x: Math.floor(px - (p.t[0] / l) * 9), y: yd + 2, z: Math.floor(pz - (p.t[2] / l) * 9) });
    return { name: q.name, x: px, y: yd + 2, z: pz, s: q.s, side: SIDE[n] }; }); void T;
}
