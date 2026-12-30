// Fossil Flats: a wide sandbank in the sea off Dino Island, where two teams of tanks meet. In its middle lies the biggest skeleton anybody has ever found:
// you drive through its ribs. The two halves are the same, turned round, so that nobody has the better side. It is laid out once (extras.flats).
import { B } from '../blocks.js';
import { D, H, SEA, W } from '../world.js';
import { Mason } from '../drac/build.js';
import { cycad } from '../dino.js';
import { clamp, hash2, mulberry32 } from '../util.js';
import { firstOwned, heap, ownedSet, seaSpot, take } from '../fun/sea.js';

export const R = 37, Y = SEA + 2; // how big, and how high the ground is
export const BASE = 27, BAYS = [-12, -4, 4, 12]; // where the four tanks of each team start (across), and how far from the middle
// how high the sand is at (u, v), as seen from the middle. The same for (-u, -v)
export function sand(u, v) {
  const a = Math.atan2(v, u), d = Math.hypot(u, v) + Math.sin(a * 4) * 1.1 + Math.cos(a * 6) * 0.8; if (d > 42) return null; if (d > R - 3) return Math.round(Y - (d - R + 3) * 0.75); const calm = Math.abs(v) > 21 ? 0 : clamp((21 - Math.abs(v)) / 5, 0, 1) * clamp((Math.hypot(u / 1.6, v) - 8) / 4, 0, 1);
  const wave = Math.max(0, Math.cos(u * 0.19) * Math.cos(v * 0.23) * 1.3 + Math.cos((u * 0.8 + v) * 0.13) * 0.7 - 0.35), hill = Math.max(...[1, -1].map((s) => 3.3 * Math.exp(-(((u - s * 21) ** 2) / 26 + ((v - s * 9) ** 2) / 20)))); return Math.round(Y + (wave + hill) * calm);
}
export function layFlats(w, ex, edits) {
  let S = ex.flats; if (!S || !Number.isFinite(S.x)) { const p = seaSpot(w, 84, 84, edits, { near: 70, far: 190 }); S = ex.flats = { x: p.x, z: p.z, fo: firstOwned(edits, p.x - 44, p.z - 44, p.x + 44, p.z + 44) }; }
  const cx = S.x, cz = S.z, own = ownedSet(S.fo), M = new Mason(w), free = (x, z) => x > 1 && z > 1 && x < W - 2 && z < D - 2 && !own.has(x * D + z), put = (u, y, v, b) => { if (free(cx + u, cz + v)) M.put(cx + u, y, cz + v, b); }, both = (u, y, v, b) => { put(u, y, v, b); put(-u, y, -v, typeof b === 'function' ? b : b); }, T = (u, v) => sand(u, v) ?? SEA - 3;
  take(w, cx - 44, cz - 44, cx + 44, cz + 44); for (let u = -42; u <= 42; u++) for (let v = -42; v <= 42; v++) { const h = sand(u, v); if (h === null || !free(cx + u, cz + v)) continue; heap(w, cx + u, cz + v, h, h > SEA - 1 && hash2(u, v, 7) < 0.05 && Math.hypot(u, v) < 30 ? B.GRAVEL : B.SAND, B.SANDSTONE); }
  // ---- the skeleton: a long neck, a back like a bridge, seven pairs of ribs you can drive through, and a tail that curls away
  const bone = (u, y, v) => put(Math.round(u), Math.round(y), Math.round(v), B.BONE_BLOCK), ball = (u, y, v, r) => { const e = Math.ceil(r); for (let a = -e; a <= e; a++) for (let b = -e; b <= e; b++) for (let c = -e; c <= e; c++) if (Math.hypot(a, b, c) <= r + 0.25) bone(u + a, y + b, v + c); }; const back = (u) => Y + 9.4 - ((u + 1) * (u + 1)) * 0.022;
  for (let u = -13; u <= 11; u++) { bone(u, back(u), 0); if (u % 2 === 0) { bone(u, back(u) + 1, 0); bone(u, back(u), 1); bone(u, back(u), -1); } } for (let k = 0; k < 6; k++) { const u = -11 + k * 4.4, r = 7.4 - Math.abs(k - 2.5) * 0.6, top = back(u); for (const s of [1, -1]) for (let i = 0; i <= 26; i++) { const a = (i / 26) * 1.75, v = Math.sin(a) * r * s, y = Y + (top - Y) * Math.max(0, Math.cos(a * 0.9)) ; bone(u, Math.max(Y + 1, y), v); } }
  for (let i = 0; i <= 22; i++) { const t = i / 22, u = 11 + t * 9.5, y = back(11) - Math.sin(t * 1.5) * 6.4, v = Math.sin(t * 2.4) * 1.6; bone(u, y, v); if (i % 3 === 0) bone(u, y + 1, v); } { const u = 23, y = Y + 2, v = 2; for (let a = -3; a <= 4; a++) for (let b = -1; b <= 2; b++) for (let c = -2; c <= 2; c++) if (Math.hypot(a / 4.2, (b - 0.3) / 2.2, c / 2.6) <= 1 && !(a === 0 && b === 1 && Math.abs(c) === 2) && !(a > 1 && b === 0 && Math.abs(c) < 2)) bone(u + a, y + b, v + c); }
  for (let i = 0; i <= 30; i++) { const t = i / 30, u = -13 - t * 13, v = Math.sin(t * 2.6) * -5.5, y = back(-13) - Math.min(1, t * 1.6) * (back(-13) - Y - 1); if (i % 2 === 0 || t < 0.4) ball(u, y, v, t < 0.5 ? 0.6 : 0.2); }
  // ---- walls to hide behind, the same for both sides: bunkers, broken walls, heaps of stone
  const wall = (u0, v0, u1, v1, h, b, gap = 0) => { const n = Math.max(Math.abs(u1 - u0), Math.abs(v1 - v0)); for (let i = 0; i <= n; i++) { const u = Math.round(u0 + ((u1 - u0) * i) / (n || 1)), v = Math.round(v0 + ((v1 - v0) * i) / (n || 1)); for (const s of [1, -1]) { const g = T(u * s, v * s), top = h - (gap && hash2(u, v, 3) < gap ? 1 + Math.floor(hash2(v, u, 5) * 2) : 0); for (let k = 1; k <= top; k++) put(u * s, g + k, v * s, b); } } };
  wall(-9, 17, -5, 17, 3, B.STONE_BRICKS, 0.3); wall(5, 14, 10, 14, 3, B.STONE_BRICKS, 0.3); wall(-24, 13, -20, 13, 3, B.SANDSTONE_BRICK, 0.25); wall(-20, 13, -20, 16, 3, B.SANDSTONE_BRICK, 0.25); wall(15, 19, 19, 19, 3, B.SANDSTONE_BRICK, 0.25); wall(26, 14, 26, 18, 3, B.STONE_BRICKS, 0.3); wall(-30, 3, -30, 8, 3, B.STONE_BRICKS, 0.3); wall(-1, 20, 1, 20, 2, B.SANDSTONE_BRICK);
  for (const s of [1, -1]) { const u0 = 12, v0 = 9; for (let a = 0; a <= 5; a++) for (let c = 0; c <= 3; c++) { const u = (u0 + a) * s, v = (v0 - c) * s, g = T(u, v), rim = a === 0 || a === 5 || c === 0 || c === 3; for (let k = Math.min(g, Y); k <= Y + 3; k++) put(u, k, v, k <= Y ? B.STONE_BRICKS : k === Y + 3 ? B.BUNKER_STEEL : rim ? (k === Y + 2 && (a === 2 || a === 3 || c === 1) ? B.AIR : c === 3 && (a === 1) && k < Y + 3 ? B.AIR : B.BUNKER_STEEL) : B.AIR); } }
  for (const [u, v, r] of [[-15, 8, 2.1], [-3, 24, 1.6], [20, 25, 2.0], [-26, 21, 1.8], [31, 6, 1.7]]) for (const s of [1, -1]) for (let a = -3; a <= 3; a++) for (let c = -3; c <= 3; c++) { const q = r - Math.hypot(a, c) + (hash2(u + a, v + c, 9) - 0.5) * 0.8; if (q > 0) { const g = T((u + a) * s, (v + c) * s); for (let k = 1; k <= Math.ceil(q * 1.5); k++) put((u + a) * s, g + k, (v + c) * s, hash2(u + a, v + c + k, 11) < 0.4 ? B.MOSSY_COBBLE : B.COBBLE); } }
  // ---- the two bases: a paved yard, a garage with four gates, flags in the colour of the team
  for (const s of [1, -1]) {
    const C = s > 0 ? B.CLOTH_GREEN : B.CLOTH_RED, C2 = s > 0 ? B.LAMP_GREEN : B.LAMP_PINK; for (let u = -16; u <= 16; u++) for (let v = 23; v <= 32; v++) { const x = u, z = v * s; put(x, Y, z, Math.abs(u) === 16 || v === 23 ? B.STONE_BRICKS : B.PAVING); for (let k = 1; k <= 9; k++) put(x, Y + k, z, B.AIR); } for (const u of BAYS) for (let v = 24; v <= 29; v++) put(u, Y, v * s, B.RUNWAY_LINE);
    for (let u = -16; u <= 16; u++) { for (let k = 1; k <= 5; k++) put(u, Y + k, 32 * s, k === 5 ? B.BUNKER_STEEL : k === 4 ? C : B.STONE_BRICKS); for (let v = 30; v <= 32; v++) put(u, Y + 6, v * s, (u + v) & 1 ? B.BUNKER_STEEL : B.STONE_BRICKS); put(u, Y + 5, 30 * s, Math.abs(u) % 8 === 0 ? C2 : C); if (Math.abs(u) % 8 === 0) for (const v of [30, 31]) for (let k = 1; k <= 5; k++) put(u, Y + k, v * s, k === 5 && v === 30 ? C2 : B.STONE_BRICKS); }
    for (const u of [-16, 16]) { for (let k = 7; k <= 13; k++) put(u, Y + k, 31 * s, B.FENCE_IRON); for (let k = 10; k <= 12; k++) for (let e = 1; e <= 3; e++) put(u - Math.sign(u) * e, Y + k, 31 * s, k === 11 && e === 2 ? B.CLOTH_WHITE : C); }
  }
  // ---- giant ferns and cycads along the shore, where no tank needs to go
  const rng = mulberry32(911); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283 + 0.22, d = 32.5 + rng() * 1.5, u = Math.round(Math.cos(a) * d), v = Math.round(Math.sin(a) * d); if (Math.abs(v) > 20 && Math.abs(u) < 20) continue; const g = T(u, v); if (g > SEA && free(cx + u, cz + v)) try { cycad(w, cx + u, g + 1, cz + v, rng); } catch (e) { /* no room for this one */ } }
  for (let x = cx - 44; x <= cx + 44; x++) for (let z = cz - 44; z <= cz + 44; z++) if (x > 0 && z > 0 && x < W && z < D) w.recomputeColumn(x, z); w.flats = { x: cx + 0.5, z: cz + 0.5, y: Y + 1, r: R };
  const old = w.placeAt; w.placeAt = (x, y, z) => (Math.hypot(x - cx, z - cz) < R + 2 ? [120, 'Fossil Flats'] : old ? old.call(w, x, y, z) : null); void H; void both; if (w.safe) w.safe.push({ x: cx + 0.5, z: cz + 0.5, r: R + 3 });
}
