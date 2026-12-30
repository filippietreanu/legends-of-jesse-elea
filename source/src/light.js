// Light, block by block. Every cell of the island knows how much daylight reaches it (0–15) and how much lamp light (red, green
// and blue, 0–15 each). Daylight falls straight down and spreads sideways into doorways, windows and caves, getting weaker with
// each block; torches, lanterns, lava and glowing crystals spread their own colour. It is worked out once when an island loads
// and again around every block that changes.
import { B, BLOCKS } from './blocks.js';
import { W, D, H } from './world.js';

const SHADE = 13; // (how high a space must be to count as open air)
const N = W * D * H, COL = H, ROW = D * H; // steps to the next z and the next x
// how much light a block swallows: 15 = nothing gets through
export const DIM = new Uint8Array(256);
// the light a block gives off: red, green, blue, packed into bits 4–7, 8–11 and 12–15
export const GLOW = new Uint16Array(256);
const pack = (r, g, b) => (r << 4) | (g << 8) | (b << 12);
{
  for (const d of BLOCKS) { if (!d) continue; DIM[d.id] = d.kind === 'roof' ? 15 : d.kind === 'cube' ? (d.opaque ? 15 : d.cutout && d.name !== 'Glass' ? 1 : d.hot ? 3 : 0) : d.kind === 'liquid' ? 2 : 0; }
  for (const id of [B.STAINED_RED, B.STAINED_BLUE, B.STAINED_GREEN, B.STAINED_YELLOW, B.STAINED_PURPLE, B.STAINED_ROSE, B.STAINED_MOON, B.COSY_WINDOW, B.CASTLE_WINDOW]) DIM[id] = 1; // (windows: you can't see through the small panes, but the daylight comes in)
  const set = (o) => { for (const [k, v] of Object.entries(o)) if (B[k] !== undefined) GLOW[B[k]] = pack(...v); };
  // (the light drops by a fifth with every block, so a colour one step lower is a fifth weaker: 14, 12, 10 is a warm orange)
  set({
    TORCH: [14, 12, 9], LANTERN: [15, 13, 10], LAVA: [15, 11, 6], CRYSTAL: [10, 8, 13], STAR: [15, 14, 11], LIGHTS: [9, 8, 7], LAMP_CYAN: [10, 14, 15], LAMP_PINK: [15, 10, 14], LAMP_GREEN: [10, 15, 10], LAMP_GOLD: [15, 14, 9],
    MAGMA_ROCK: [10, 6, 2], MAGMA_BRICK: [7, 3, 0], FIRE_FLOWER: [11, 8, 5], GLOWSHROOM: [5, 10, 10], FROSTBLOOM: [6, 9, 10], GOLDEN_APPLE: [11, 10, 6], AMETHYST_CLUSTER: [8, 5, 10], AMETHYST: [4, 2, 5], POTION_FLASK: [7, 6, 8], RUNESTONE: [4, 8, 9],
    COBALT_ORE: [1, 3, 5], SUN_ORE: [5, 4, 1], RUBY_ORE: [4, 1, 1], VERDITE_ORE: [1, 4, 2], EMBER_LEAVES: [6, 3, 1], CRATE: [5, 5, 4], GIFT: [5, 4, 3], TREASURE: [7, 6, 3], ORB_SHRINE: [5, 8, 8], ELDER_LOG: [2, 5, 4], TOMB_SEAL: [7, 5, 2], AMBER_ORE: [5, 3, 0], BOUNCE_PAD: [2, 4, 3], GOLD_BLOCK: [2, 2, 0], GOLD_TRIM: [2, 2, 0], CANDLES: [14, 11, 7], JACK_LANTERN: [14, 10, 5],
    RB_RED: [8, 3, 3], RB_ORANGE: [8, 5, 2], RB_YELLOW: [8, 7, 3], RB_GREEN: [3, 8, 4], RB_BLUE: [3, 5, 8], RB_VIOLET: [6, 4, 8], CREST_BLOOM: [4, 7, 4], CREST_TIDE: [3, 5, 8], CREST_EMBER: [8, 5, 3], CREST_VOLT: [8, 7, 3], CREST_STONE: [6, 5, 4], CREST_GALE: [4, 8, 7], CREST_FROST: [5, 7, 8], CREST_SHADE: [6, 4, 8],
  });
}

// a light level from 0 to 1 as brightness (the shaders use the same curve)
export const lvl = (l) => l / (4 - 3 * l);
// what one lamp channel (0 to 15) is worth as light
export const lampPower = (n) => (n > 0 ? Math.pow(0.8, 15 - n) : 0);
let queue = new Int32Array(1 << 20);
const room = (n) => { if (n > queue.length) { const q = new Int32Array(Math.max(n, queue.length * 2)); q.set(queue); queue = q; } };

export class LightField {
  constructor(world) { this.w = world; this.L = new Uint16Array(N); this.top = new Uint8Array(W * D); this.pending = []; this.onChange = null; this.ms = 0; this.virtual = new Map(); }
  // lamps that are not blocks (a campfire, a brazier, the bulbs of a ride): r, g, b from 0 to 15, or nothing to take it away
  setLamp(x, y, z, r = 0, g = 0, b = 0) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D) return; const i = (x * D + z) * H + y, v = pack(Math.round(r), Math.round(g), Math.round(b)); if ((this.virtual.get(i) || 0) === v) return; if (v) this.virtual.set(i, v); else this.virtual.delete(i); this.touch(x, y, z); }
  mixIn(i, v) { const o = this.L[i]; this.L[i] = (o & 15) | (Math.max(o & 0xf0, v & 0xf0)) | (Math.max(o & 0xf00, v & 0xf00)) | (Math.max(o & 0xf000, v & 0xf000)); }
  get(x, y, z) { if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return 15; if (y < 0) return 0; return this.L[(x * D + z) * H + y]; }
  // ---- the whole island
  build() {
    const t0 = performance.now(), data = this.w.data, L = this.L, top = this.top; L.fill(0); let qn = 0; const lamps = [];
    for (let c = 0; c < W * D; c++) {
      const base = c * H; let y = H - 1, s = 15; while (y >= 0 && DIM[data[base + y]] === 0) { L[base + y] = 15; y--; } top[c] = y + 1; // the lowest block in full daylight
      for (; y >= 0; y--) { const d = DIM[data[base + y]]; if (d >= 15) break; s = s - 1 - d + (s === 15 ? 1 : 0); if (s <= 0) break; L[base + y] = s; room(qn + 1); queue[qn++] = base + y; }
      for (let q = 0; q < H; q++) if (GLOW[data[base + q]]) lamps.push(base + q);
    }
    // under a floating island or a giant tree it is shady, not pitch dark: a high open space with sky to be seen on two sides or more
    const lo = (this.shadeLo = new Uint8Array(W * D)), hi = (this.shadeHi = new Uint8Array(W * D)), free = (x, y, z, dx, dz) => { for (let k = 1; k <= 44; k++) { const X = x + dx * k, Z = z + dz * k; if (X < 0 || Z < 0 || X >= W || Z >= D) return true; const q = X * D + Z; if (DIM[data[q * H + y]] >= 15) return false; if (top[q] <= y) return true; } return false; };
    for (let c = 0; c < W * D; c++) {
      if (top[c] < SHADE + 24) continue; const base = c * H; let y = top[c] - 1; while (y > 0 && (L[base + y] & 15) >= 8) y--; while (y > 0 && DIM[data[base + y]] !== 0) y--; const y1 = y; while (y > 0 && DIM[data[base + y]] < 15) y--; const g = y1 - y; if (g < SHADE) continue; const x = (c / D) | 0, z = c % D, m = y + 1 + (g >> 1); let n = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x, m, z, dx, dz)) n++; if (n < 2) continue;
      lo[c] = y + 1; hi[c] = y1; room(qn + g + 1); for (let q = y + 1; q <= y1; q++) if (DIM[data[base + q]] < 15 && (L[base + q] & 15) < 10) { L[base + q] = 10; queue[qn++] = base + q; }
    }
    // daylight creeps in sideways wherever a column next door is roofed over
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { const c = x * D + z, a = top[c]; let hi = a; if (x > 0) hi = Math.max(hi, top[c - D]); if (x < W - 1) hi = Math.max(hi, top[c + D]); if (z > 0) hi = Math.max(hi, top[c - 1]); if (z < D - 1) hi = Math.max(hi, top[c + 1]); room(qn + hi - a); for (let y = a; y < hi; y++) queue[qn++] = c * H + y; }
    this.spreadSky(qn, 0, 0, 0, W - 1, H - 1, D - 1); qn = 0; room(lamps.length + this.virtual.size); for (const i of lamps) { L[i] |= GLOW[data[i]]; queue[qn++] = i; } for (const [i, v] of this.virtual) { this.mixIn(i, v); queue[qn++] = i; } this.spreadLamps(qn, 0, 0, 0, W - 1, H - 1, D - 1); this.ms = performance.now() - t0; return this;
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
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const c = x * D + z, base = c * H; let s = y1 === H - 1 ? 15 : L[base + y1 + 1] & 15; if (s === 15) for (let y = y1; y >= y0; y--) { const d = DIM[data[base + y]]; if (d >= 15) break; s = s === 15 && d === 0 ? 15 : s - 1 - d + (s === 15 ? 1 : 0); if (s <= 0) break; L[base + y] = s; queue[qn++] = base + y; } if (this.shadeHi && this.shadeHi[c]) for (let y = Math.max(y0, this.shadeLo[c]); y <= Math.min(y1, this.shadeHi[c]); y++) if (DIM[data[base + y]] < 15 && (L[base + y] & 15) < 10) { L[base + y] = 10; queue[qn++] = base + y; } }
    // and in from the sides
    const edge = (f) => { if (x0 > 0) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) f(((x0 - 1) * D + z) * H + y); if (x1 < W - 1) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) f(((x1 + 1) * D + z) * H + y); if (z0 > 0) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f((x * D + z0 - 1) * H + y); if (z1 < D - 1) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f((x * D + z1 + 1) * H + y); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if (y0 > 0) f((x * D + z) * H + y0 - 1); if (y1 < H - 1) f((x * D + z) * H + y1 + 1); } };
    edge((i) => { if ((L[i] & 15) > 1) queue[qn++] = i; }); this.spreadSky(qn, x0, y0, z0, x1, y1, z1); qn = 0;
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const base = (x * D + z) * H; for (let y = y0; y <= y1; y++) { const g = GLOW[data[base + y]]; if (g) { L[base + y] |= g; queue[qn++] = base + y; } } } for (const [i, v] of this.virtual) { const y = i % H, c = (i - y) / H, z = c % D, x = (c - z) / D; if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && z >= z0 && z <= z1) { this.mixIn(i, v); queue[qn++] = i; } } edge((i) => { if (L[i] > 31) queue[qn++] = i; }); this.spreadLamps(qn, x0, y0, z0, x1, y1, z1);
    k = 0; let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1, c0 = 1e9, c1 = -1; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const b = (x * D + z) * H + y0; for (let y = 0; y < sy; y++, k++) if (L[b + y] !== old[k]) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1) c1 = z; } }
    return a1 < 0 ? null : [a0, b0 + y0, c0, a1, b1 + y0, c1];
  }
}
