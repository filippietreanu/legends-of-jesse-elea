// Room for something big: three quarters of every island's map is sea. This finds a quiet piece of it, where no land, no gym and nothing that people have
// built is in the way. It is asked once for every island; the answer is written down (extras), so that it is the same for ever and for every friend.
import { B, IS_CROSS } from '../blocks.js';
import { D, H, SEA, W } from '../world.js';

// a × b: how much room (metres). o: { near, far: how far from the camp, turn: may it also lie the other way round? }. Returns { x, z, t } (its middle; t: turned)
export function seaSpot(w, a, b, edits, o = {}) {
  const N = D + 1, P = new Int32Array((W + 1) * N), own = new Uint8Array(W * D), C = w.camp || { x: W / 2, z: D / 2 }; if (edits) for (let k = 0; k < edits.length; k += 2) own[(edits[k] - (edits[k] % H)) / H] = 1; for (const q of w.taken || []) for (let x = Math.max(0, q[0]); x <= Math.min(W - 1, q[2]); x++) for (let z = Math.max(0, q[1]); z <= Math.min(D - 1, q[3]); z++) own[x * D + z] = 9;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { const c = x * D + z, v = (w.ground[c] > SEA ? 1 : 0) + own[c] * 6 + (w.arenaAt && w.arenaAt(x, z, 4) ? 4 : 0); P[(x + 1) * N + z + 1] = P[x * N + z + 1] + P[(x + 1) * N + z] - P[x * N + z] + v; }
  let best = null; for (const [p, q, t] of o.turn ? [[a, b, 0], [b, a, 1]] : [[a, b, 0]]) for (let x = 6; x + p < W - 6; x += 2) for (let z = 6; z + q < D - 6; z += 2) { const n = P[(x + p) * N + z + q] - P[x * N + z + q] - P[(x + p) * N + z] + P[x * N + z], cx = x + p / 2, cz = z + q / 2, d = Math.hypot(cx - C.x, cz - C.z), v = n + d * 0.6 + Math.max(0, (o.near ?? 0) - d) * 8 + Math.max(0, d - (o.far ?? 400)) * 4; if (!best || v < best.v) best = { v, x: Math.round(cx), z: Math.round(cz), t, n }; }
  return { x: best.x, z: best.z, t: best.t };
}
export const take = (w, x0, z0, x1, z1) => (w.taken = w.taken || []).push([x0, z0, x1, z1]);
// columns somebody had already changed when the place was first laid out: they stay as they are for ever. As runs: [first, how many, …]
export function firstOwned(edits, x0, z0, x1, z1) { const L = new Set(), F = []; if (edits) for (let k = 0; k < edits.length; k += 2) { const c = (edits[k] - (edits[k] % H)) / H, z = c % D, x = (c - z) / D; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) L.add(c); } for (const c of [...L].sort((a, b) => a - b)) { const n = F.length; if (n && F[n - 2] + F[n - 1] === c) F[n - 1]++; else F.push(c, 1); } return F; }
export const ownedSet = (F) => { const S = new Set(); if (Array.isArray(F)) for (let k = 0; k + 1 < F.length; k += 2) for (let i = 0; i < Math.min(F[k + 1], D); i++) S.add(F[k] + i); return S; };
// new land in the sea: from the bottom up to y; deep: what it is made of below the top
export function heap(w, x, z, y, top, deep) { const c = (x * D + z) * H; let g = 0; for (let k = H - 1; k > 0; k--) { const b = w.data[c + k]; if (b !== B.AIR && b !== B.WATER && !IS_CROSS[b]) { g = k; break; } } for (let k = Math.min(g, y) + 1; k <= y; k++) w.data[c + k] = k > y - 2 ? top : deep; if (g <= y) w.data[c + y] = top; }
