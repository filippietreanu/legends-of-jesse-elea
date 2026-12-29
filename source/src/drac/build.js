// A builder's kit: walls, roofs, towers, stairs. Everything is written straight into the island (no edits), in the island's own blocks.
import { B, IS_CROSS, isLeaves, isLog } from '../blocks.js';
import { hash2 } from '../util.js';

export class Mason {
  constructor(w) { this.w = w; this.H = 96; }
  put(x, y, z, b) { const w = this.w; if (x >= 0 && z >= 0 && x < 384 && z < 384 && y > 0 && y < 96) w.data[(x * 384 + z) * 96 + y] = b; }
  get(x, y, z) { return this.w.get(x, y, z); }
  // only where there is nothing yet
  soft(x, y, z, b) { const c = this.get(x, y, z); if (c === B.AIR || IS_CROSS[c]) this.put(x, y, z, b); }
  fill(x0, y0, z0, x1, y1, z1, b) { const f = typeof b === 'function'; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) { const v = f ? b(x, y, z) : b; if (v !== null && v !== undefined) this.put(x, y, z, v); } }
  // four walls round a rectangle
  walls(x0, y0, z0, x1, y1, z1, b) { this.fill(x0, y0, z0, x1, y1, z0, b); this.fill(x0, y0, z1, x1, y1, z1, b); this.fill(x0, y0, z0, x0, y1, z1, b); this.fill(x1, y0, z0, x1, y1, z1, b); }
  // solid ground under a building: fills down to the rock so that nothing floats, and clears what stood there
  plot(x0, z0, x1, z1, y, top, up = 26, deep = 14) { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { for (let k = 1; k <= deep; k++) { const c = this.get(x, y - k, z); if (c !== B.AIR && c !== B.WATER && !isLeaves(c) && !IS_CROSS[c] && !isLog(c)) { if (k > 1) break; continue; } this.put(x, y - k, z, k > 3 ? B.STONE : B.DIRT); } if (top) this.put(x, y, z, top); for (let k = 1; k <= up; k++) if (this.get(x, y + k, z) !== B.AIR) this.put(x, y + k, z, B.AIR); } }
  // a gable roof over x0…x1, z0…z1 starting at height y; axis: the way the ridge runs ('x' or 'z'). over: how far it sticks out. Returns the ridge height
  gable(x0, z0, x1, z1, y, axis, b, wall, over = 1, ends = 1) {
    const A = axis === 'z' ? [x0, x1] : [z0, z1], L = axis === 'z' ? [z0, z1] : [x0, x1]; const P = (a, yy, l, v) => (axis === 'z' ? this.put(a, yy, l, v) : this.put(l, yy, a, v)); let k = 0;
    for (; ; k++) { const l = A[0] - over + k, r = A[1] + over - k, yy = y - over + 1 + k - 1; if (l > r) break; for (let q = L[0] - ends; q <= L[1] + ends; q++) { P(l, yy, q, b); P(r, yy, q, b); if (wall !== undefined && (q === L[0] || q === L[1])) for (let a = l + 1; a < r; a++) if (a >= A[0] && a <= A[1]) P(a, yy, q, wall); } } return y - over + k - 1;
  }
  // a hipped roof: slopes on all four sides. steep: how many blocks up for each block in
  hip(x0, z0, x1, z1, y, b, over = 1, steep = 1, stop = 99) { let k = 0, yy = y; for (; k < stop; k++) { const a = x0 - over + k, c = x1 + over - k, e = z0 - over + k, f = z1 + over - k; if (a > c || e > f) break; for (let s = 0; s < steep; s++, yy++) for (let x = a; x <= c; x++) for (let z = e; z <= f; z++) if (x === a || x === c || z === e || z === f) this.put(x, yy, z, b); } return yy; }
  inRound(x, z, cx, cz, r) { const d = Math.hypot(x - cx, z - cz); return d <= r + 0.35; }
  // a round wall; b may be a function of (x, y, z)
  round(cx, cz, r, y0, y1, b, thick = 1) { const f = typeof b === 'function'; const R = Math.ceil(r) + 1; for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) { if (!this.inRound(x, z, cx, cz, r) || this.inRound(x, z, cx, cz, r - thick)) continue; for (let y = y0; y <= y1; y++) { const v = f ? b(x, y, z) : b; if (v !== null) this.put(x, y, z, v); } } }
  disc(cx, cz, r, y, b) { const f = typeof b === 'function', R = Math.ceil(r) + 1; for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) if (this.inRound(x, z, cx, cz, r)) { const v = f ? b(x, y, z) : b; if (v !== null) this.put(x, y, z, v); } }
  // the pointed roof of a round tower
  cone(cx, cz, r, y, b, steep = 2) { let yy = y; for (let k = r; k >= 0; k--) for (let s = 0; s < steep; s++, yy++) { const R = Math.ceil(k) + 1; for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) if (this.inRound(x, z, cx, cz, k) && (k === 0 || !this.inRound(x, z, cx, cz, k - 1))) this.put(x, yy, z, b); } return yy; }
  // the spire of a tower: a tall square roof over a round or square top. half: half its width
  spire(cx, cz, half, y, b, steep = 2) { return this.hip(cx - half, cz - half, cx + half, cz + half, y, b, 0, steep); }
  // a ring of brackets that carries a wider storey
  corbel(cx, cz, r, y, b) { const R = Math.ceil(r) + 1; for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) if (this.inRound(x, z, cx, cz, r) && !this.inRound(x, z, cx, cz, r - 1)) { this.put(x, y, z, b); if ((x + z) & 1) this.put(x, y - 1, z, b); } }
  // stairs winding up inside a shaft of 3 × 3 around a post. Returns where it ends
  spiral(cx, cz, y0, y1, step, post, clear = true) { const S = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let i = 0, y = y0; for (; y <= y1; i++) { const [a, c] = S[i & 7]; if (clear) for (let k = 1; k <= 3; k++) if (this.get(cx + a, y + k, cz + c) !== step) this.put(cx + a, y + k, cz + c, B.AIR); this.put(cx + a, y, cz + c, step); if (post) this.put(cx, y, cz, post); y++; } if (post) this.put(cx, y, cz, post); return { i, y }; }
  // battlements along a wall top
  crenel(x0, z0, x1, z1, y, b) { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let k = 0; k <= n; k += 2) this.put(Math.round(x0 + ((x1 - x0) * k) / (n || 1)), y, Math.round(z0 + ((z1 - z0) * k) / (n || 1)), b); }
  // a mix of two blocks, always the same at the same place
  mix(a, b, k, seed = 5) { return (x, y, z) => (hash2(x * 3 + y * 17, z * 5 - y * 11, seed) < k ? b : a); }
  crate(x, y, z, b = B.CRATE) { this.put(x, y, z, b); this.w.crates.push({ x, y, z }); }
}
