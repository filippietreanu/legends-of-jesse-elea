// Light, block by block. Every cell of the island knows how much daylight reaches it (0–15) and how much lamp light (red, green
// and blue, 0–15 each). Daylight falls straight down and spreads sideways into doorways, windows and caves, getting weaker with
// each block; torches, lanterns, lava and glowing crystals spread their own colour. It is worked out once when an island loads
// and again around every block that changes.
import { B, BLOCKS } from './blocks.js';
import { W, D, H } from './world.js';

const N = W * D * H, COL = H, ROW = D * H; // steps to the next z and the next x
// how much light a block swallows: 15 = nothing gets through
export const DIM = new Uint8Array(256);
// the light a block gives off: red, green, blue, packed into bits 4–7, 8–11 and 12–15
export const GLOW = new Uint16Array(256);
const pack = (r, g, b) => (r << 4) | (g << 8) | (b << 12);
{
  for (const d of BLOCKS) { if (!d) continue; DIM[d.id] = d.kind === 'cube' ? (d.opaque ? 15 : d.cutout && d.name !== 'Glass' ? 1 : d.hot ? 3 : 0) : d.kind === 'liquid' ? 2 : 0; }
  for (const id of [B.STAINED_RED, B.STAINED_BLUE, B.STAINED_GREEN, B.STAINED_YELLOW, B.STAINED_PURPLE]) DIM[id] = 1;
  const set = (o) => { for (const [k, v] of Object.entries(o)) if (B[k] !== undefined) GLOW[B[k]] = pack(...v); };
  set({
    TORCH: [14, 10, 5], LANTERN: [15, 12, 7], LAVA: [15, 7, 2], CRYSTAL: [9, 7, 13], STAR: [15, 13, 7], LIGHTS: [8, 7, 6], LAMP_CYAN: [6, 14, 15], LAMP_PINK: [15, 8, 13], LAMP_GREEN: [8, 15, 8], LAMP_GOLD: [15, 12, 5],
    MAGMA_ROCK: [9, 4, 1], MAGMA_BRICK: [6, 2, 1], FIRE_FLOWER: [9, 5, 2], GLOWSHROOM: [4, 9, 9], FROSTBLOOM: [4, 7, 9], GOLDEN_APPLE: [10, 8, 3], AMETHYST_CLUSTER: [7, 4, 9], AMETHYST: [3, 1, 4], POTION_FLASK: [6, 6, 8], RUNESTONE: [3, 7, 8],
    COBALT_ORE: [1, 2, 4], SUN_ORE: [5, 4, 1], RUBY_ORE: [3, 0, 1], VERDITE_ORE: [0, 3, 1], EMBER_LEAVES: [5, 2, 1], CRATE: [4, 4, 3], GIFT: [4, 3, 2], TREASURE: [6, 5, 2], ORB_SHRINE: [4, 6, 7], ELDER_LOG: [1, 4, 3], TOMB_SEAL: [6, 4, 1], AMBER_ORE: [4, 2, 0], BOUNCE_PAD: [2, 3, 3], GOLD_BLOCK: [2, 2, 0], GOLD_TRIM: [2, 2, 0],
    RB_RED: [6, 1, 1], RB_ORANGE: [6, 3, 1], RB_YELLOW: [6, 5, 1], RB_GREEN: [1, 6, 2], RB_BLUE: [1, 3, 6], RB_VIOLET: [4, 2, 6], CREST_BLOOM: [2, 5, 2], CREST_TIDE: [1, 3, 6], CREST_EMBER: [6, 3, 1], CREST_VOLT: [6, 5, 1], CREST_STONE: [4, 3, 2], CREST_GALE: [2, 6, 5], CREST_FROST: [3, 5, 6], CREST_SHADE: [4, 2, 6],
  });
}

let queue = new Int32Array(1 << 20);
const room = (n) => { if (n > queue.length) { const q = new Int32Array(Math.max(n, queue.length * 2)); q.set(queue); queue = q; } };

export class LightField {
  constructor(world) { this.w = world; this.L = new Uint16Array(N); this.top = new Uint8Array(W * D); this.pending = []; this.onChange = null; this.ms = 0; }
  get(x, y, z) { if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return 15; if (y < 0) return 0; return this.L[(x * D + z) * H + y]; }
  // ---- the whole island
  build() {
    const t0 = performance.now(), data = this.w.data, L = this.L, top = this.top; L.fill(0); let qn = 0; const lamps = [];
    for (let c = 0; c < W * D; c++) {
      const base = c * H; let y = H - 1, s = 15; while (y >= 0 && DIM[data[base + y]] === 0) { L[base + y] = 15; y--; } top[c] = y + 1; // the lowest block in full daylight
      for (; y >= 0; y--) { const d = DIM[data[base + y]]; if (d >= 15) break; s = s - 1 - d + (s === 15 ? 1 : 0); if (s <= 0) break; L[base + y] = s; room(qn + 1); queue[qn++] = base + y; }
      for (let q = 0; q < H; q++) if (GLOW[data[base + q]]) lamps.push(base + q);
    }
    // daylight creeps in sideways wherever a column next door is roofed over
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { const c = x * D + z, a = top[c]; let hi = a; if (x > 0) hi = Math.max(hi, top[c - D]); if (x < W - 1) hi = Math.max(hi, top[c + D]); if (z > 0) hi = Math.max(hi, top[c - 1]); if (z < D - 1) hi = Math.max(hi, top[c + 1]); room(qn + hi - a); for (let y = a; y < hi; y++) queue[qn++] = c * H + y; }
    this.spreadSky(qn, 0, 0, 0, W - 1, H - 1, D - 1); qn = 0; room(lamps.length); for (const i of lamps) { L[i] |= GLOW[data[i]]; queue[qn++] = i; } this.spreadLamps(qn, 0, 0, 0, W - 1, H - 1, D - 1); this.ms = performance.now() - t0; return this;
  }
  spreadSky(tail, x0, y0, z0, x1, y1, z1) {
    const L = this.L, data = this.w.data; const whole = x0 === 0 && z0 === 0 && x1 === W - 1 && z1 === D - 1 && y0 === 0 && y1 === H - 1;
    for (let head = 0; head < tail; head++) {
      const i = queue[head], s = L[i] & 15; if (s < 2) continue; const c = (i / H) | 0, y = i - c * H, x = (c / D) | 0, z = c - x * D; if (tail + 6 > queue.length) room(tail + 6);
      const go = (j, keep) => { const d = DIM[data[j]]; if (d >= 15) return; const n = keep && d === 0 ? 15 : s - 1 - d; if (n > (L[j] & 15)) { L[j] = (L[j] & 0xfff0) | n; queue[tail++] = j; } };
      if (whole) { if (x > 0) go(i - ROW, false); if (x < W - 1) go(i + ROW, false); if (z > 0) go(i - COL, false); if (z < D - 1) go(i + COL, false); if (y > 0) go(i - 1, s === 15); if (y < H - 1) go(i + 1, false); }
      else { const inX = x >= x0 && x <= x1, inY = y >= y0 && y <= y1, inZ = z >= z0 && z <= z1; if (inY && inZ) { if (x > x0 && x <= x1 + 1) go(i - ROW, false); if (x < x1 && x >= x0 - 1) go(i + ROW, false); } if (inX && inY) { if (z > z0 && z <= z1 + 1) go(i - COL, false); if (z < z1 && z >= z0 - 1) go(i + COL, false); } if (inX && inZ) { if (y > y0 && y <= y1 + 1) go(i - 1, s === 15); if (y < y1 && y >= y0 - 1) go(i + 1, false); } }
    }
  }
  spreadLamps(tail, x0, y0, z0, x1, y1, z1) {
    const L = this.L, data = this.w.data;
    for (let head = 0; head < tail; head++) {
      const i = queue[head], v = L[i], r = (v >> 4) & 15, g = (v >> 8) & 15, b = v >> 12; if (r < 2 && g < 2 && b < 2) continue; const c = (i / H) | 0, y = i - c * H, x = (c / D) | 0, z = c - x * D; if (tail + 6 > queue.length) room(tail + 6);
      const go = (j) => { const d = DIM[data[j]]; if (d >= 15) return; const k = 1 + d, o = L[j]; const nr = Math.max(r - k, (o >> 4) & 15), ng = Math.max(g - k, (o >> 8) & 15), nb = Math.max(b - k, o >> 12); const n = (o & 15) | (nr << 4) | (ng << 8) | (nb << 12); if (n !== o) { L[j] = n; queue[tail++] = j; } };
      const inX = x >= x0 && x <= x1, inY = y >= y0 && y <= y1, inZ = z >= z0 && z <= z1; if (inY && inZ) { if (x > x0 && x <= x1 + 1) go(i - ROW); if (x < x1 && x >= x0 - 1) go(i + ROW); } if (inX && inY) { if (z > z0 && z <= z1 + 1) go(i - COL); if (z < z1 && z >= z0 - 1) go(i + COL); } if (inX && inZ) { if (y > y0 && y <= y1 + 1) go(i - 1); if (y < y1 && y >= y0 - 1) go(i + 1); }
    }
  }
  // ---- a block changed: note the box its light can reach (put together with others close by)
  touch(x, y, z) {
    const data = this.w.data, base = (x * D + z) * H; let low = y; while (low > 0 && DIM[data[base + low - 1]] < 15) low--; const b = [Math.max(0, x - 15), Math.max(0, low - 15), Math.max(0, z - 15), Math.min(W - 1, x + 15), Math.min(H - 1, y + 15), Math.min(D - 1, z + 15)];
    for (const p of this.pending) if (b[0] <= p[3] && b[3] >= p[0] && b[2] <= p[5] && b[5] >= p[2] && (Math.max(p[3], b[3]) - Math.min(p[0], b[0])) * (Math.max(p[5], b[5]) - Math.min(p[2], b[2])) < 9000) { for (let k = 0; k < 3; k++) { p[k] = Math.min(p[k], b[k]); p[k + 3] = Math.max(p[k + 3], b[k + 3]); } return; } this.pending.push(b);
  }
  // work the changes out; returns the boxes that really look different: [x0, y0, z0, x1, y1, z1]
  flush(max = 2) { const out = []; for (let n = 0; n < max && this.pending.length; n++) { const r = this.relight(...this.pending.shift()); if (r) out.push(r); } return out; }
  relight(x0, y0, z0, x1, y1, z1) {
    const data = this.w.data, L = this.L, sx = x1 - x0 + 1, sy = y1 - y0 + 1, sz = z1 - z0 + 1; const old = new Uint16Array(sx * sy * sz); let k = 0; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const b = (x * D + z) * H + y0; old.set(L.subarray(b, b + sy), k); L.fill(0, b, b + sy); k += sy; }
    let qn = 0; room(sx * sy * sz + 2 * (sx * sy + sy * sz + sx * sz) + 64);
    // straight down from above the box
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const c = x * D + z, base = c * H; let s = y1 === H - 1 ? 15 : L[base + y1 + 1] & 15; if (s === 15) for (let y = y1; y >= y0; y--) { const d = DIM[data[base + y]]; if (d >= 15) break; s = s === 15 && d === 0 ? 15 : s - 1 - d + (s === 15 ? 1 : 0); if (s <= 0) break; L[base + y] = s; queue[qn++] = base + y; } }
    // and in from the sides
    const edge = (f) => { if (x0 > 0) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) f(((x0 - 1) * D + z) * H + y); if (x1 < W - 1) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) f(((x1 + 1) * D + z) * H + y); if (z0 > 0) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f((x * D + z0 - 1) * H + y); if (z1 < D - 1) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f((x * D + z1 + 1) * H + y); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if (y0 > 0) f((x * D + z) * H + y0 - 1); if (y1 < H - 1) f((x * D + z) * H + y1 + 1); } };
    edge((i) => { if ((L[i] & 15) > 1) queue[qn++] = i; }); this.spreadSky(qn, x0, y0, z0, x1, y1, z1); qn = 0;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const base = (x * D + z) * H; for (let y = y0; y <= y1; y++) { const g = GLOW[data[base + y]]; if (g) { L[base + y] |= g; queue[qn++] = base + y; } } } edge((i) => { if (L[i] > 31) queue[qn++] = i; }); this.spreadLamps(qn, x0, y0, z0, x1, y1, z1);
    k = 0; let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1, c0 = 1e9, c1 = -1; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const b = (x * D + z) * H + y0; for (let y = 0; y < sy; y++, k++) if (L[b + y] !== old[k]) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1) c1 = z; } }
    return a1 < 0 ? null : [a0, b0 + y0, c0, a1, b1 + y0, c1];
  }
}
