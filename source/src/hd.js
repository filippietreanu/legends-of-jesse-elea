// Four times finer block textures. The painters (textures.js, paint.js, drac/paint.js) work on 16 × 16; here every picture is drawn again at 64 × 64:
// the outlines of the painted shapes are followed and rounded (each new pixel joins the colour that has most weight around it, so edges stay
// sharp and never turn into a blur), and then the material gets its own fine structure: grains in sand, fibres in wood, blades in grass, threads in
// cloth. The relief gets the same treatment, so that light also catches the small things. Everything repeats without a seam.
import { mulberry32 } from './util.js';
export const HD = 4;
const S = 16, wrap = (v, n) => ((v % n) + n) % n;
// what a texture is made of, by its name
const KIND = [
  [/^grass_top|^snowy?_top|moss_block/, 'grass'], [/^grass_side/, 'turf'], [/leaves|fern|tall_grass|vines|bush|crop|flower|sapling|lily|papyrus|reed|kelp|coral|seaweed|sunflower|tulip|rose_|daisy|mushroom/, 'leaf'], [/plank|board|crate|bookshelf|carved_wood|carved_oak|dock|door|chest|shingle|roof_wood|barrel|sign|crafting|bench/, 'wood'], [/log|bark|trunk|stem/, 'bark'],
  [/^sand|gravel|^dirt|^mud|^ash|soil|farmland|clay|sandstone|terracotta|path/, 'grain'], [/snow|cloud|wool|ice_cream/, 'snow'], [/cloth|carpet|banner|bed|tent|awning|straw|hay|thatch|wicker|basket/, 'cloth'], [/iron|gold|copper|steel|metal|chain|anvil|bronze/, 'metal'], [/glass|window|stained|crystal|gem|amethyst|ice|glacier|water|lava|lamp|lantern|star|candy|potion|rainbow|crest|gift/, 'clean'],
];
export const kindOf = (name) => { for (const [re, k] of KIND) if (re.test(name)) return k; return 'stone'; };
const W9 = (() => { // for each of the 4 × 4 new pixels inside an old one: how much the nine old pixels around weigh
  const out = []; for (let y = 0; y < HD; y++) for (let x = 0; x < HD; x++) { const u = (x + 0.5) / HD - 0.5, v = (y + 0.5) / HD - 0.5, w = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const d = (i - u) ** 2 + (j - v) ** 2; w.push(Math.exp(-d / (2 * 0.52 * 0.52))); } const s = w.reduce((a, b) => a + b); out.push(w.map((q) => q / s)); } return out;
})();
const SIM = new Float32Array(256 * 25), P9 = new Int32Array(9);
// src: 16 × 16 RGBA, drawn from the top down.   rel: the painted relief or null.   tile: does it repeat (blocks do, plants don't).   → { px, h } at 64 × 64
export function finer(src, rel, name, tile, seed) {
  const N = S * HD, px = new Uint8Array(N * N * 4), h = new Float32Array(N * N), at = tile ? (x, y) => wrap(y, S) * S + wrap(x, S) : (x, y) => Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x));
  // how alike are old pixels that lie close together
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (y * S + x) * 4; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const b = at(x + i, y + j) * 4, dr = src[a] - src[b], dg = src[a + 1] - src[b + 1], db = src[a + 2] - src[b + 2], da = src[a + 3] - src[b + 3]; const see = src[a + 3] < 20 && src[b + 3] < 20 ? 0 : dr * dr * 0.8 + dg * dg * 1.3 + db * db * 0.6; SIM[(y * S + x) * 25 + (j + 2) * 5 + i + 2] = Math.exp(-(see + da * da * 0.5) / 420); } }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P9[j * 3 + i] = at(x + i - 1, y + j - 1);
    for (let sy = 0; sy < HD; sy++) for (let sx = 0; sx < HD; sx++) { const w = W9[sy * HD + sx]; let best = -1, bs = -1; for (let c = 0; c < 9; c++) { if (w[c] < 0.02) continue; const cx = c % 3, cy = (c / 3) | 0, row = P9[c] * 25; let s = 0; for (let k = 0; k < 9; k++) s += w[k] * SIM[row + (((k / 3) | 0) - cy + 2) * 5 + (k % 3) - cx + 2]; s *= (0.86 + w[c] * 0.4) * (tile || src[P9[c] * 4 + 3] < 128 ? 1 : 1.2); if (s > bs) { bs = s; best = c; } }
      const cx = best % 3, cy = (best / 3) | 0, row = P9[best] * 25; let r = 0, g = 0, b = 0, a = 0, t = 0, hh = 0, ht = 0; for (let k = 0; k < 9; k++) { const m = w[k] * SIM[row + (((k / 3) | 0) - cy + 2) * 5 + (k % 3) - cx + 2], q = P9[k] * 4; r += src[q] * m; g += src[q + 1] * m; b += src[q + 2] * m; a += src[q + 3] * m; t += m; if (rel) { const e = w[k] * 0.5 + m * 0.5; hh += rel[P9[k]] * e; ht += e; } }
      const o = ((y * HD + sy) * N + x * HD + sx), d = o * 4; px[d] = r / t; px[d + 1] = g / t; px[d + 2] = b / t; px[d + 3] = src[P9[best] * 4 + 3]; h[o] = rel ? hh / ht : (px[d] * 0.299 + px[d + 1] * 0.587 + px[d + 2] * 0.114) / 255; } }
  detail(px, h, kindOf(name), name, seed, N); return { px, h };
}
// smooth noise that repeats: fx × fy waves across the picture
function field(R, N, fx, fy) { const g = new Float32Array(fx * fy); for (let i = 0; i < g.length; i++) g[i] = R(); const o = new Float32Array(N * N); for (let y = 0; y < N; y++) { const v = (y / N) * fy, y0 = Math.floor(v), ty = v - y0, sy = ty * ty * (3 - 2 * ty), r0 = (y0 % fy) * fx, r1 = ((y0 + 1) % fy) * fx; for (let x = 0; x < N; x++) { const u = (x / N) * fx, x0 = Math.floor(u), tx = u - x0, sx = tx * tx * (3 - 2 * tx), a = x0 % fx, b = (x0 + 1) % fx; o[y * N + x] = (g[r0 + a] * (1 - sx) + g[r0 + b] * sx) * (1 - sy) + (g[r1 + a] * (1 - sx) + g[r1 + b] * sx) * sy - 0.5; } } return o; }
function detail(px, h, kind, name, seed, N) {
  const R = mulberry32(seed * 31 + 7), L = new Float32Array(N * N), H = new Float32Array(N * N); // L: lighter or darker, H: higher or lower
  const mix = (f, l, k) => { for (let i = 0; i < f.length; i++) { L[i] += f[i] * l; H[i] += f[i] * k; } };
  const dot = (x, y, r, l, k) => { const q = Math.ceil(r); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const d = Math.hypot(i, j) / r; if (d > 1) continue; const o = wrap(y + j, N) * N + wrap(x + i, N), m = 1 - d * d; L[o] += l * m + (-(i + j) / (r * 2)) * l * 0.9 * (1 - d * 0.5); H[o] += k * m; } };
  const blade = (x, y, a, len, l, k) => { let u = x, v = y; const c = Math.cos(a), s = Math.sin(a), bend = (R() - 0.5) * 0.12; for (let i = 0; i < len; i++) { const t = i / len, o = wrap(Math.round(v), N) * N + wrap(Math.round(u), N); L[o] = L[o] * 0.35 + l * (0.35 + 0.65 * t); H[o] = Math.max(H[o], k * (0.4 + 0.6 * t)); const o2 = wrap(Math.round(v + 1), N) * N + wrap(Math.round(u + 1), N); L[o2] -= Math.abs(l) * 0.22; u += c - s * bend * i; v += s + c * bend * i; } };
  if (kind === 'grass') { mix(field(R, N, 16, 16), 0.1, 0.05); for (let i = 0; i < 520; i++) blade(R() * N, R() * N, -Math.PI / 2 + (R() - 0.5) * 2.4, 4 + R() * 6, (R() - 0.35) * 0.34, 0.16 + R() * 0.16); }
  else if (kind === 'turf') { mix(field(R, N, 32, 32), 0.1, 0.06); for (let i = 0; i < 90; i++) dot(R() * N | 0, (R() * N) | 0, 1.2 + R() * 1.8, (R() - 0.4) * 0.26, 0.12); for (let i = 0; i < 170; i++) blade(R() * N, R() * 14, Math.PI / 2 + (R() - 0.5) * 0.5, 5 + R() * 7, (R() - 0.4) * 0.3, 0.15); }
  else if (kind === 'leaf') { mix(field(R, N, 32, 32), 0.1, 0.05); for (let i = 0; i < 240; i++) blade(R() * N, R() * N, R() * 6.28, 3 + R() * 4, (R() - 0.4) * 0.24, 0.1); }
  else if (kind === 'wood') { mix(field(R, N, 4, 64), 0.12, 0.07); mix(field(R, N, 8, 32), 0.08, 0.04); for (let i = 0; i < 26; i++) { const y = (R() * N) | 0, x = R() * N, len = 8 + R() * 26; for (let k = 0; k < len; k++) { const o = y * N + wrap(Math.round(x + k), N); L[o] -= 0.1 * Math.sin((k / len) * Math.PI); H[o] -= 0.06; } } }
  else if (kind === 'bark') { mix(field(R, N, 40, 6), 0.16, 0.12); mix(field(R, N, 64, 14), 0.1, 0.06); }
  else if (kind === 'grain') { mix(field(R, N, 32, 32), 0.07, 0.04); const big = /gravel/.test(name) ? 1.7 : /^sand|ash|sandstone/.test(name) ? 0.8 : 1.15; for (let i = 0; i < 620 / big; i++) dot((R() * N) | 0, (R() * N) | 0, big * (0.6 + R() * 0.9), (R() - 0.45) * 0.22, 0.09 * big); }
  else if (kind === 'snow') { mix(field(R, N, 16, 16), 0.03, 0.05); mix(field(R, N, 64, 64), 0.035, 0.03); }
  else if (kind === 'cloth') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y * N + x, over = ((x >> 2) + (y >> 2)) & 1, a = ((over ? y : x) & 3) - 1.5, e = Math.abs(((over ? x : y) & 3) - 1.5) / 1.5; L[o] += 0.045 - Math.abs(a) * 0.05 - e * e * 0.035; H[o] += 0.06 - Math.abs(a) * 0.05 - e * 0.02; } mix(field(R, N, 16, 16), 0.05, 0.02); }
  else if (kind === 'metal') { mix(field(R, N, 3, 64), 0.05, 0.015); for (let i = 0; i < 12; i++) dot((R() * N) | 0, (R() * N) | 0, 1, -0.08, -0.04); }
  else if (kind === 'stone') { mix(field(R, N, 10, 10), 0.06, 0.05); mix(field(R, N, 28, 28), 0.09, 0.06); mix(field(R, N, 64, 64), 0.08, 0.04); for (let i = 0; i < 70; i++) dot((R() * N) | 0, (R() * N) | 0, 0.7 + R() * 1.2, -0.12 * R(), -0.08); }
  const glowing = kind === 'clean'; if (glowing) return;
  for (let i = 0; i < N * N; i++) { const f = 1 + L[i], d = i * 4; if (px[d + 3] < 8 && kind === 'leaf') continue; px[d] = Math.max(0, Math.min(255, px[d] * f)); px[d + 1] = Math.max(0, Math.min(255, px[d + 1] * f)); px[d + 2] = Math.max(0, Math.min(255, px[d + 2] * f)); h[i] += H[i] * 0.5; }
}
