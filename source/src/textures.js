import { armIcon, hasArmIcon } from './drac/armicons.js';
import * as THREE from 'three';
import { BLOCKS, B } from './blocks.js';
import { mulberry32, clamp, shade, hexRgb } from './util.js';
import { GLYPH } from './glyphs.js';
import { repaint } from './paint.js';
import { paintDrac } from './drac/paint.js';
import { finer, HD } from './hd.js';

const S = 16;
class Tex {
  constructor(seed) { this.d = new Uint8ClampedArray(S * S * 4); this.r = mulberry32(seed); }
  set(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= S || y >= S) return; const i = (y * S + x) * 4; this.d[i] = (c >> 16) & 255; this.d[i + 1] = (c >> 8) & 255; this.d[i + 2] = c & 255; this.d[i + 3] = a; }
  grey(x, y, v, a = 255) { v = clamp(Math.round(v), 0, 255); this.set(x, y, (v << 16) | (v << 8) | v, a); }
  get(x, y) { const i = (y * S + x) * 4; return (this.d[i] << 16) | (this.d[i + 1] << 8) | this.d[i + 2]; }
  alpha(x, y) { return this.d[(y * S + x) * 4 + 3]; }
  setA(x, y, a) { this.d[(y * S + x) * 4 + 3] = a; }
  fill(c, vary = 0.08, a = 255) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) this.set(x, y, shade(c, 1 + (this.r() - 0.5) * 2 * vary), a); }
  palette(pal, a = 255) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) this.set(x, y, pal[Math.floor(this.r() * pal.length)], a); }
  clear() { this.d.fill(0); }
  rnd() { return this.r(); }
  ri(n) { return Math.floor(this.r() * n); }
}

const gens = {};
// painters can leave a height for every pixel here (0 low to 1 high), so that the relief is shaped rather than guessed from colour
export const RELIEF = {};
function dirtBase(t) {
  t.palette([0x7a5233, 0x86593a, 0x8f6342, 0x704a2e, 0x7f5636]);
  for (let i = 0; i < 9; i++) { const x = t.ri(16), y = t.ri(16); t.set(x, y, 0x5d3e25); }
  for (let i = 0; i < 5; i++) { const x = t.ri(16), y = t.ri(16); t.set(x, y, 0x9c8a78); }
}
gens.dirt = (t) => dirtBase(t);
gens.grass_top = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 212 + (t.rnd() - 0.5) * 40; if (t.rnd() < 0.12) v -= 34; if (t.rnd() < 0.1) v += 22; t.grey(x, y, v); }
};
gens.grass_side = (t) => {
  dirtBase(t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.setA(x, y, 0);
  for (let x = 0; x < S; x++) {
    const len = 3 + (t.rnd() < 0.55 ? 1 : 0) + (t.rnd() < 0.25 ? 1 : 0) + (t.rnd() < 0.1 ? 1 : 0);
    for (let y = 0; y < len; y++) t.grey(x, y, 208 + (t.rnd() - 0.5) * 36 - y * 6, 255);
  }
};
gens.stone = (t) => {
  t.palette([0x8a8a8c, 0x828284, 0x919193, 0x868688]);
  for (let k = 0; k < 4; k++) { let x = t.ri(16), y = t.ri(16); for (let s = 0; s < 5; s++) { t.set(x, y, 0x6b6b6e); x += t.ri(3) - 1; y += t.rnd() < 0.5 ? 1 : 0; } }
  for (let i = 0; i < 10; i++) t.set(t.ri(16), t.ri(16), 0x9d9da0);
};
function cobbleBase(t, pal) {
  const pts = []; for (let i = 0; i < 9; i++) pts.push([t.rnd() * 16, t.rnd() * 16, pal[t.ri(pal.length)]]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d1 = 1e9, d2 = 1e9, c = 0, cx = 0, cy = 0;
    for (const p of pts) for (let ox = -16; ox <= 16; ox += 16) for (let oy = -16; oy <= 16; oy += 16) {
      const dx = x + 0.5 - (p[0] + ox), dy = y + 0.5 - (p[1] + oy); const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; c = p[2]; cx = dx; cy = dy; } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 1.1) t.set(x, y, 0x5a5a5c);
    else { const f = 1.08 - (cx + cy) * 0.025 + (t.rnd() - 0.5) * 0.08; t.set(x, y, shade(c, f)); }
  }
}
gens.cobble = (t) => cobbleBase(t, [0x8e8e90, 0x9a9a9c, 0x848486, 0xa3a3a5]);
gens.mossy_cobble = (t) => {
  cobbleBase(t, [0x8e8e90, 0x9a9a9c, 0x848486]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = Math.sin(x * 0.7 + t.rnd() * 0.6) + Math.cos(y * 0.6) ; if (n > 0.6 && t.rnd() < 0.8) t.set(x, y, [0x5d7f3a, 0x6f9445, 0x4f6e31][t.ri(3)]); }
};
gens.sand = (t) => { t.palette([0xdfd09a, 0xe5d6a2, 0xd8c892, 0xe9dcab]); for (let i = 0; i < 14; i++) t.set(t.ri(16), t.ri(16), t.rnd() < 0.5 ? 0xc8b47e : 0xf2e7bf); };
gens.sandstone = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let c = 0xdccb92; if (y < 3) c = 0xe6d6a0; if (y === 3 || y === 12) c = 0xc9b47c; if (y > 12) c = 0xd2bf86;
    t.set(x, y, shade(c, 1 + (t.rnd() - 0.5) * 0.06));
  }
};
gens.sandstone_top = (t) => { t.fill(0xe2d29c, 0.04); for (let i = 0; i < 16; i++) { t.set(i, 0, 0xcdb985); t.set(i, 15, 0xcdb985); t.set(0, i, 0xcdb985); t.set(15, i, 0xcdb985); } };
gens.gravel = (t) => { for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) { const c = [0x7f7a76, 0x9a948f, 0x6a6560, 0xb1aaa4, 0x8a7f74][t.ri(5)]; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) t.set(x + a, y + b, shade(c, 1 + (t.rnd() - 0.5) * 0.12)); } };
gens.snow = (t) => { t.palette([0xe6edf8, 0xdde6f4, 0xeef3fb, 0xe2eaf6]); for (let i = 0; i < 8; i++) t.set(t.ri(16), t.ri(16), 0xcfdcef); };
gens.snow_side = (t) => {
  dirtBase(t);
  for (let x = 0; x < S; x++) { const len = 3 + (t.rnd() < 0.5 ? 1 : 0) + (t.rnd() < 0.2 ? 2 : 0); for (let y = 0; y < len; y++) t.set(x, y, [0xf4f8ff, 0xeaf1fc, 0xffffff][t.ri(3)]); }
};
gens.ice = (t) => { t.palette([0x9cc8f2, 0xa5cff5, 0x93c0ec]); for (let k = 0; k < 3; k++) { const o = t.ri(16); for (let i = 0; i < 6; i++) t.set((o + i) % 16, (o * 3 + i) % 16, 0xd2eaff); } for (let i = 0; i < 8; i++) t.set(t.ri(16), t.ri(16), 0x7fb0e0); };
function logSide(t, base, groove) { for (let x = 0; x < S; x++) { const f = 0.86 + t.rnd() * 0.24; const g = t.rnd() < 0.22; for (let y = 0; y < S; y++) t.set(x, y, g ? shade(groove, 1 + (t.rnd() - 0.5) * 0.1) : shade(base, f + (t.rnd() - 0.5) * 0.08)); } }
function logTop(t, a, b, bark) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.sqrt((x - 7.5) ** 2 + (y - 7.5) ** 2); const ring = Math.floor(d * 0.9 + t.rnd() * 0.3); t.set(x, y, d > 6.9 ? bark : shade(ring % 2 ? a : b, 1 + (t.rnd() - 0.5) * 0.06)); } }
gens.oak_log = (t) => { logSide(t, 0x6b4a2b, 0x4f3520); for (let i = 0; i < 2; i++) { const x = t.ri(14) + 1, y = t.ri(14) + 1; t.set(x, y, 0x3f2a18); t.set(x + 1, y, 0x5a3c22); } };
gens.oak_log_top = (t) => logTop(t, 0xb08a5a, 0x9c7748, 0x5e4126);
gens.birch_log = (t) => { t.palette([0xe8e4dc, 0xdedad1, 0xf0ece4]); for (let i = 0; i < 7; i++) { const x = t.ri(16), y = t.ri(16), l = 2 + t.ri(3); for (let k = 0; k < l; k++) t.set((x + k) % 16, y, k === 0 || k === l - 1 ? 0x55524d : 0x2f2f2f); } };
gens.birch_log_top = (t) => logTop(t, 0xd8c8a0, 0xc7b58a, 0xe4e0d6);
gens.cherry_log = (t) => { logSide(t, 0x5a3530, 0x40231f); for (let i = 0; i < 8; i++) { const x = t.ri(14), y = t.ri(16); t.set(x, y, 0x7a524a); t.set(x + 1, y, 0x7a524a); } };
gens.cherry_log_top = (t) => logTop(t, 0xc08a6a, 0xa87358, 0x4f2f2c);
gens.pine_log = (t) => logSide(t, 0x4a3322, 0x33231a);
function leafPattern(t, vals, holes) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (t.rnd() < holes) { t.set(x, y, 0, 0); continue; }
    let v = vals[0] + (t.rnd() - 0.5) * vals[1];
    if ((x * 7 + y * 3 + t.ri(3)) % 5 === 0) v += vals[2];
    if (t.rnd() < 0.14) v -= vals[2] * 1.3;
    t.grey(x, y, v);
  }
}
gens.leaves = (t) => leafPattern(t, [206, 34, 30], 0.045);
gens.pine_leaves = (t) => { leafPattern(t, [190, 30, 28], 0.07); for (let i = 0; i < 10; i++) { const x = t.ri(15), y = t.ri(15); t.grey(x, y, 200); t.grey(x + 1, y + 1, 190); } };
gens.cherry_leaves = (t) => {
  const pal = [0xf6b6c9, 0xf2a0b8, 0xffcfdc, 0xe98aa8, 0xfde2ea, 0xf7c1d1];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (t.rnd() < 0.04) { t.set(x, y, 0, 0); continue; } t.set(x, y, pal[t.ri(pal.length)]); }
  for (let i = 0; i < 5; i++) t.set(t.ri(16), t.ri(16), 0xffffff);
};
function blade(t, x, h, lean, base, top) {
  let fx = x;
  for (let i = 0; i < h; i++) { const y = 15 - i; t.grey(Math.round(fx), y, base + (top - base) * (i / h)); fx += lean; }
}
gens.tall_grass = (t) => { t.clear(); for (let i = 0; i < 8; i++) blade(t, 1 + t.ri(14), 6 + t.ri(9), (t.rnd() - 0.5) * 0.5, 160, 235); };
gens.fern = (t) => {
  t.clear();
  for (let k = 0; k < 3; k++) { const x0 = 3 + k * 5 + t.ri(2); for (let i = 0; i < 12; i++) { const y = 15 - i, x = Math.round(x0 + (i * (k - 1)) * 0.25); t.grey(x, y, 150 + i * 4); if (i > 2 && i % 2 === 0) { t.grey(x - 1, y, 170); t.grey(x + 1, y, 170); if (i < 10) { t.grey(x - 2, y + 1, 150); t.grey(x + 2, y + 1, 150); } } } }
};
function stem(t, x, h) { for (let i = 0; i < h; i++) t.set(x, 15 - i, i % 3 === 0 ? 0x3f7a28 : 0x4f8a2f); t.set(x - 1, 12, 0x5a9a38); t.set(x + 1, 11, 0x5a9a38); t.set(x - 2, 11, 0x4f8a2f); }
gens.flower_red = (t) => { t.clear(); stem(t, 8, 9); for (const [dx, dy] of [[-2, 0], [-1, -1], [0, -1], [1, -1], [2, 0], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, -2]]) t.set(8 + dx, 5 + dy, dx === 0 && dy === 0 ? 0x2a1208 : (t.rnd() < 0.4 ? 0xff4a48 : 0xd8262e)); };
gens.flower_yellow = (t) => { t.clear(); stem(t, 7, 8); for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [-1, 0], [1, 0], [0, 1]]) t.set(7 + dx, 6 + dy, 0xffd23a); t.set(7, 6, 0xd9851a); };
gens.flower_blue = (t) => { t.clear(); for (let i = 0; i < 11; i++) t.set(8 - (i > 7 ? i - 7 : 0), 15 - i, 0x4f8a2f); for (const [x, y] of [[5, 6], [8, 8], [6, 10], [9, 5]]) { t.set(x, y, 0x4a6cf0); t.set(x + 1, y, 0x6a8cff); t.set(x, y + 1, 0x3a5ad8); t.set(x + 1, y + 1, 0x4a6cf0); t.set(x, y + 2, 0x7a9cff); } };
gens.flower_white = (t) => { t.clear(); stem(t, 8, 8); for (const [dx, dy] of [[0, -2], [-2, 0], [2, 0], [0, 2], [-1, -2], [1, -2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, 2], [1, 2]]) t.set(8 + dx, 6 + dy, 0xffffff); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) t.set(8 + dx, 6 + dy, dx === 0 && dy === 0 ? 0xf0a020 : 0xffd040); };
gens.flower_pink = (t) => { t.clear(); stem(t, 8, 8); for (let y = 3; y < 8; y++) for (let x = 6; x < 11; x++) { if (y === 3 && (x === 7 || x === 9)) continue; t.set(x, y, y < 5 ? 0xffb3cc : 0xff8fb8); } t.set(8, 3, 0xffc8da); };
function bush(t) { t.clear(); for (let y = 3; y < 16; y++) for (let x = 0; x < 16; x++) { const d = ((x - 7.5) / 7.5) ** 2 + ((y - 10) / 6.5) ** 2; if (d < 1 && t.rnd() < 0.9) t.set(x, y, [0x3f7f35, 0x4f9a40, 0x2f6a2a, 0x5aa648][t.ri(4)]); } }
gens.berry_bush = (t) => { bush(t); for (let i = 0; i < 7; i++) { const x = 2 + t.ri(12), y = 6 + t.ri(8); if (t.alpha(x, y) === 0) continue; t.set(x, y, 0xe03a5a); t.set(x + 1, y, 0xc02848); t.set(x, y + 1, 0xa01f3a); t.set(x + 1, y + 1, 0xe03a5a); t.set(x, y, 0xff9ab0); } };
gens.bush_empty = (t) => bush(t);
gens.dead_bush = (t) => { t.clear(); const br = (x, y, dx, n) => { for (let i = 0; i < n; i++) { t.set(Math.round(x), y, 0x8a6a40); x += dx; y--; } }; br(8, 15, 0, 6); br(8, 11, -0.6, 5); br(8, 12, 0.7, 6); br(7, 8, -0.3, 4); br(9, 9, 0.4, 4); };
gens.glowshroom = (t) => {
  t.clear();
  const m = (cx, top, w, h) => { for (let y = top + 3; y < 16; y++) { t.set(cx, y, 0xe8e0c8); t.set(cx + 1, y, 0xd8d0b8); } for (let y = 0; y < 3; y++) for (let x = -w + y; x <= w - y + 1; x++) t.set(cx + x, top + 2 - y, 0x2fb8b0); t.set(cx - 1, top + 1, 0x9ffff0); t.set(cx + 2, top + 2, 0x9ffff0); t.set(cx, top, 0xc8fff8); };
  m(4, 7, 3, 3); m(10, 4, 4, 3);
};
gens.glass = (t) => { t.clear(); for (let i = 0; i < 16; i++) { t.set(i, 0, 0xd8f0ff); t.set(i, 15, 0xc8e4f5); t.set(0, i, 0xd8f0ff); t.set(15, i, 0xc8e4f5); } for (let i = 0; i < 4; i++) { t.set(3 + i, 4 - i + 3, 0xffffff); t.set(4 + i, 4 - i + 3, 0xf0faff); } t.set(11, 11, 0xffffff); t.set(12, 10, 0xffffff); };
gens.planks = (t) => {
  for (let p = 0; p < 4; p++) { const f = 0.92 + t.rnd() * 0.16; const joint = t.ri(16);
    for (let y = p * 4; y < p * 4 + 4; y++) for (let x = 0; x < 16; x++) { let c = shade(0xb5834d, f + (t.rnd() - 0.5) * 0.07); if (y === p * 4 + 3) c = 0x7d5530; if (x === joint && y !== p * 4 + 3) c = 0x8a6038; if ((x + y * 5) % 11 === 0) c = shade(c, 0.92); t.set(x, y, c); } }
};
gens.bricks = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor(y / 4), off = row % 2 ? 4 : 0; const mortar = y % 4 === 3 || (x + off) % 8 === 7;
    t.set(x, y, mortar ? shade(0xb0a598, 1 + (t.rnd() - 0.5) * 0.06) : shade(row % 2 ? 0xa8503a : 0xb85e44, 1 + (t.rnd() - 0.5) * 0.12));
  }
};
function oreOn(t, pal) {
  gens.stone(t); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.setA(x, y, 0);
  for (let k = 0; k < 4; k++) { const cx = 2 + t.ri(12), cy = 2 + t.ri(12); for (let i = 0; i < 4; i++) { const x = cx + t.ri(3) - 1, y = cy + t.ri(3) - 1; t.set(x, y, pal[t.ri(pal.length)], 255); } t.set(cx, cy, pal[0], 255); }
}
gens.cobalt_ore = (t) => oreOn(t, [0x7fb4ff, 0x3f7bff, 0x2a52c8, 0xa8d0ff]);
gens.sun_ore = (t) => oreOn(t, [0xffe58a, 0xffc23a, 0xe0901a, 0xfff2c0]);
gens.crystal = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const f = ((x + y) % 8 < 4 ? 1.12 : 0.88) * (((x - y + 16) % 6 < 2) ? 1.15 : 1); t.set(x, y, shade(0x9b6bff, f + (t.rnd() - 0.5) * 0.08)); }
  for (let i = 0; i < 5; i++) t.set(t.ri(16), t.ri(16), 0xf4ecff);
  for (let i = 0; i < 16; i++) { t.set(i, 0, 0x6f45d8); t.set(0, i, 0x6f45d8); }
};
gens.lantern = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const frame = x < 2 || x > 13 || y < 2 || y > 13 || y === 7 || y === 8;
    if (frame) t.set(x, y, shade(0x3a3530, 1 + (t.rnd() - 0.5) * 0.15), 0);
    else { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5) * 0.6; t.set(x, y, d < 3 ? 0xfff0c0 : d < 5 ? 0xffd27a : 0xffb048, 255); }
  }
};
gens.lantern_top = (t) => { t.fill(0x3a3530, 0.12, 0); for (let y = 6; y < 10; y++) for (let x = 6; x < 10; x++) t.set(x, y, 0xffd27a, 255); };
gens.cactus = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let c = (x % 4 === 1) ? 0x5aa64f : (x % 4 === 3 ? 0x2f6a2c : 0x3f8a3a); if (x === 0 || x === 15) c = 0x2a5e27; t.set(x, y, shade(c, 1 + (t.rnd() - 0.5) * 0.08)); }
  for (let i = 0; i < 10; i++) t.set(1 + t.ri(14), t.ri(16), 0xe8f0c0);
};
gens.cactus_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); t.set(x, y, shade(d > 6.5 ? 0x2a5e27 : (Math.floor(d) % 2 ? 0x3f8a3a : 0x4f9a46), 1 + (t.rnd() - 0.5) * 0.06)); } };
gens.crate = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let c = shade(0xa0703e, 1 + (t.rnd() - 0.5) * 0.1), a = 0;
    if (y % 5 === 4) c = 0x6e4a26;
    if (x < 2 || x > 13 || y < 2 || y > 13) c = shade(0x6e4a26, 1 + (t.rnd() - 0.5) * 0.1);
    if ((x < 3 || x > 12) && (y < 3 || y > 12)) { c = 0xffc94a; a = 255; }
    t.set(x, y, c, a);
  }
  for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) { const d = Math.sqrt((x - 7.5) ** 2 + (y - 7.5) ** 2); if (d < 2.9) t.set(x, y, d < 1.3 ? 0xd8fff6 : (y < 8 ? 0x4ff0d8 : 0x2fb8a8), 255); }
  for (let x = 5; x < 11; x++) if (t.alpha(x, 8) === 255) t.set(x, 8, 0xffc94a, 255);
};
gens.crate_top = (t) => { gens.planks(t); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { t.setA(x, y, 0); if ((x < 3 || x > 12) && (y < 3 || y > 12)) t.set(x, y, 0xffc94a, 255); } };
gens.canvas = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let c = (x + y) % 2 ? 0xeee6d2 : 0xe6dcc4; if (x === 7) c = 0xcfc2a5; t.set(x, y, shade(c, 1 + (t.rnd() - 0.5) * 0.04)); } };
gens.bedrock = (t) => t.palette([0x3a3a3a, 0x4a4a4a, 0x2e2e2e, 0x5a5a5a]);
gens.clay = (t) => t.fill(0xb8683f, 0.06);
gens.water = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = 200 + Math.sin(x * 0.8 + y * 0.3) * 20 + (t.rnd() - 0.5) * 30; t.grey(x, y, v); } };
gens.coal_ore = (t) => oreOn(t, [0x2a2a2e, 0x1a1a1e, 0x3c3c42, 0x101012]);
gens.torch = (t) => { t.clear(); for (let y = 6; y < 16; y++) { t.set(7, y, 0x8a6038, 200); t.set(8, y, 0x6b4a2b, 200); } for (const [x, y, c] of [[7, 5, 0xffb040], [8, 5, 0xff8a20], [7, 4, 0xffd060], [8, 4, 0xffc040], [7, 3, 0xfff0a0], [8, 3, 0xffe080], [7, 2, 0xfff6c8], [6, 4, 0xff7a20], [9, 4, 0xff7a20]]) t.set(x, y, c, 255); };
gens.flower_poinsettia = (t) => { t.clear(); stem(t, 8, 7); for (let a = 0; a < 5; a++) { const ang = (a / 5) * Math.PI * 2 - Math.PI / 2; for (let r = 1; r <= 4; r++) { const x = Math.round(8 + Math.cos(ang) * r), y = Math.round(6 + Math.sin(ang) * r * 0.85); t.set(x, y, r > 2 ? 0xd8202a : 0xff3a3a); if (r < 4) t.set(x + 1, y, 0xc81820); } } t.set(8, 6, 0xffd23a); t.set(7, 6, 0xffe060); };
gens.gift = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const rib = x === 7 || x === 8 || y === 7 || y === 8; t.set(x, y, rib ? ((x + y) % 2 ? 0xffd24a : 0xffe58a) : shade((x + y) % 4 < 2 ? 0xc8202a : 0xb81a24, 1 + (t.rnd() - 0.5) * 0.06), rib ? 255 : 0); } };
gens.gift_top = (t) => { gens.gift(t); for (const [x, y] of [[5, 5], [6, 6], [10, 5], [9, 6], [5, 10], [6, 9], [10, 10], [9, 9], [4, 4], [11, 4], [4, 11], [11, 11]]) t.set(x, y, 0xffd24a, 255); };
gens.candy = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (x + y) % 8; t.set(x, y, k < 4 ? shade(0xe8202e, 1 + (x === 0 ? -0.1 : 0)) : shade(0xfff6f0, 1 - (x === 15 ? 0.08 : 0))); } };
gens.candy_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = Math.atan2(y - 7.5, x - 7.5) + Math.hypot(x - 7.5, y - 7.5) * 0.35; t.set(x, y, Math.sin(a * 2) > 0 ? 0xe8202e : 0xfff6f0); } };
gens.lights = (t) => { const pal = [0x2f5a3a, 0x3a6a45, 0x24492f, 0x356040]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (t.rnd() < 0.05) { t.set(x, y, 0, 0); continue; } t.set(x, y, pal[t.ri(4)], 200); } const bulbs = [0xff4a4a, 0xffd24a, 0x4ad0ff, 0x7aff7a, 0xff8ae0]; for (let i = 0; i < 7; i++) { const x = t.ri(15), y = t.ri(15), c = bulbs[i % 5]; t.set(x, y, c, 255); t.set(x + 1, y, c, 255); t.set(x, y + 1, shade(c, 0.85), 255); t.set(x + 1, y + 1, shade(c, 0.9), 255); } };
gens.star = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = x - 7.5, dy = y - 7.5; const a = Math.atan2(dy, dx), r = Math.hypot(dx, dy); const star = r < 3.5 + 3 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3); t.set(x, y, star ? (r < 2.5 ? 0xfffbe0 : 0xfff0a0) : shade(0xffc83a, 1 + (t.rnd() - 0.5) * 0.08)); } };
gens.snowman_face = (t) => { gens.snow(t); for (const [x, y] of [[4, 5], [5, 5], [4, 6], [5, 6], [10, 5], [11, 5], [10, 6], [11, 6]]) t.set(x, y, 0x1a1a1e); for (const [x, y, c] of [[7, 8, 0xff8a2a], [8, 8, 0xff8a2a], [8, 9, 0xff7a20], [9, 9, 0xe86a18]]) t.set(x, y, c); for (const [x, y] of [[4, 11], [5, 12], [7, 13], [9, 13], [11, 12], [12, 11]]) t.set(x, y, 0x2a2a2e); };
gens.snowy_pine = (t) => { const pal = [0x2f5a3a, 0x3a6a45, 0x24492f]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (t.rnd() < 0.05) { t.set(x, y, 0, 0); continue; } const snow = (y < 6 && t.rnd() < 0.75 - y * 0.08) || t.rnd() < 0.12; t.set(x, y, snow ? [0xf4f8ff, 0xe6eefb, 0xffffff][t.ri(3)] : pal[t.ri(3)]); } };
// ---------- gym blocks ----------
function glyphMask(name, size = 11) {
  // rasterise a 24x24 SVG glyph into a 16x16 coverage mask
  const m = new Float32Array(S * S);
  try {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    const o = (S - size) / 2; g.setTransform(size / 24, 0, 0, size / 24, o, o); g.fillStyle = '#fff'; g.fill(new Path2D(GLYPH[name]));
    const d = g.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) m[i] = d[i * 4 + 3] / 255;
  } catch (e) { for (let y = 5; y < 11; y++) for (let x = 5; x < 11; x++) m[y * S + x] = 1; }
  return m;
}
const CREST = { bloom: [0x5fd068, 'leaf'], tide: [0x3fa8ff, 'drop'], ember: [0xff7a3a, 'flame'], volt: [0xffd23a, 'bolt'], stone: [0xb59a7a, 'rock'], gale: [0x7fe0c8, 'wind'], frost: [0x8fe8ff, 'flake'], shade: [0xa07aff, 'moon'] };
const mixHex = (a, b, k) => { const A = hexRgb(a), Bc = hexRgb(b); return (Math.round(A[0] + (Bc[0] - A[0]) * k) << 16) | (Math.round(A[1] + (Bc[1] - A[1]) * k) << 8) | Math.round(A[2] + (Bc[2] - A[2]) * k); };
for (const [t, [col, glyph]] of Object.entries(CREST)) {
  gens['crest_' + t] = (tx) => {
    const m = glyphMask(glyph); const base = shade(col, 0.58), frame = shade(col, 0.36), bevel = shade(col, 0.78), em = mixHex(col, 0xffffff, 0.55);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const edge = x === 0 || y === 0 || x === S - 1 || y === S - 1, inner = x === 1 || y === 1 || x === S - 2 || y === S - 2;
      let c = edge ? frame : inner ? bevel : shade(base, 1 + (tx.rnd() - 0.5) * 0.08), a = 0;
      const corner = (x < 3 || x > 12) && (y < 3 || y > 12) && !edge; if (corner) { c = 0xffe08a; a = 255; }
      const k = m[y * S + x]; if (k > 0.35 && !edge) { c = k > 0.7 ? em : mixHex(base, em, 0.6); a = 255; }
      tx.set(x, y, c, a);
    }
  };
}
gens.arena_tile = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const g = x % 8 === 0 || y % 8 === 0; t.set(x, y, g ? 0x3c475a : shade(0x5a6a84, 1 + (t.rnd() - 0.5) * 0.06 + (x % 8 + y % 8 < 3 ? 0.06 : 0))); } };
gens.arena_line = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0xfafcff, 1 + (t.rnd() - 0.5) * 0.04 - (x === 0 || y === 0 ? 0.06 : 0))); };
gens.gold_block = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const edge = x === 0 || y === 0 || x === S - 1 || y === S - 1, bev = x === 1 || y === 1; const hi = (x === 3 && y >= 3 && y <= 5) || (y === 3 && x >= 3 && x <= 5); t.set(x, y, edge ? 0xa86e10 : bev ? 0xffe27a : hi ? 0xfff6c8 : shade(0xf2b830, 1.06 - y * 0.012 + (t.rnd() - 0.5) * 0.06), hi ? 255 : 0); } };
gens.dark_brick = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 4), off = row % 2 ? 4 : 0; const mortar = y % 4 === 3 || (x + off) % 8 === 7; t.set(x, y, mortar ? 0x15111c : shade(row % 2 ? 0x3a2f4e : 0x34294a, 1 + (t.rnd() - 0.5) * 0.12)); } };
// ---------- more to mine ----------
gens.copper_ore = (t) => oreOn(t, [0xf0a060, 0xd8783a, 0xb85a2a, 0xffc890]);
gens.iron_ore = (t) => oreOn(t, [0xe8cfb0, 0xc8a080, 0xa07a5a, 0xf6e6d2]);
gens.ruby_ore = (t) => oreOn(t, [0xff4a6a, 0xd8203a, 0x9a1028, 0xffb0c0]);
gens.verdite_ore = (t) => oreOn(t, [0x6affb0, 0x22d07a, 0x0f9a5a, 0xc8ffe4]);
function facets(t, base, hi, lo) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (x * 3 + y * 5) % 11 < 5, b = (x * 7 - y * 2 + 64) % 9 < 3; t.set(x, y, shade(base, (a ? 1.12 : 0.9) * (b ? 1.12 : 1) + (t.rnd() - 0.5) * 0.06)); }
  for (let i = 0; i < 6; i++) t.set(t.ri(16), t.ri(16), hi);
  for (let i = 0; i < S; i++) { t.set(i, 15, lo); t.set(15, i, lo); }
}
gens.amethyst = (t) => { facets(t, 0xa060e0, 0xf0d8ff, 0x6a32a8); for (let k = 0; k < 3; k++) { const x0 = t.ri(14), y0 = t.ri(14); t.set(x0, y0, 0xffffff); t.set(x0 + 1, y0 + 1, 0xe8c8ff); } };
gens.amethyst_cluster = (t) => {
  t.clear(); const spike = (cx, h, w, c1, c2) => { for (let i = 0; i < h; i++) { const ww = Math.max(0, Math.round(w * (1 - i / h))); for (let dx = -ww; dx <= ww; dx++) t.set(cx + dx, 15 - i, dx < 0 ? c1 : c2); } t.set(cx, 15 - h, 0xffffff); };
  spike(4, 9, 1.4, 0x8a4ad0, 0xb07aff); spike(9, 13, 1.8, 0x9a5ae0, 0xc89aff); spike(13, 7, 1.2, 0x7a3ac0, 0xa86af0); spike(6, 5, 1, 0x8a4ad0, 0xd0a8ff);
};
gens.granite = (t) => { t.palette([0xb07a6a, 0xa26c5c, 0xbe8a78, 0x9a6252]); for (let i = 0; i < 22; i++) t.set(t.ri(16), t.ri(16), [0x6a4038, 0xd8b0a0, 0x3a2a28][t.ri(3)]); };
gens.marble = (t) => {
  t.fill(0xeeece8, 0.03);
  for (let k = 0; k < 2; k++) { let y = t.rnd() * 16; const sl = (t.rnd() - 0.5) * 1.4; for (let x = 0; x < 16; x++) { y += sl + (t.rnd() - 0.5) * 0.9; const yy = ((Math.round(y) % 16) + 16) % 16; t.set(x, yy, 0xb8b6be); if (t.rnd() < 0.4) t.set(x, (yy + 1) % 16, 0xd0ced6); } }
};
gens.basalt = (t) => { for (let x = 0; x < S; x++) { const f = 0.85 + ((x >> 2) % 2) * 0.12 + (x % 4 === 3 ? -0.18 : 0); for (let y = 0; y < S; y++) t.set(x, y, shade(0x4a4a54, f + (t.rnd() - 0.5) * 0.08)); } };
gens.basalt_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x % 8 === 7 || y % 8 === 7 || (x + y) % 8 === 0; t.set(x, y, e ? 0x2e2e36 : shade(0x50505a, 1 + (t.rnd() - 0.5) * 0.08)); } };
function brickRows(t, c, mortar, w = 8) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 4), off = row % 2 ? w / 2 : 0; const m = y % 4 === 3 || (x + off) % w === w - 1; t.set(x, y, m ? shade(mortar, 1 + (t.rnd() - 0.5) * 0.06) : shade(c, 1 + (t.rnd() - 0.5) * 0.1 + ((x + off) % w === 0 ? 0.06 : 0))); } }
gens.stone_bricks = (t) => brickRows(t, 0x8e8e92, 0x5e5e62);
gens.mossy_bricks = (t) => { brickRows(t, 0x8a8c88, 0x5a5c58); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = Math.sin(x * 0.8 + y * 0.3) + Math.cos(y * 0.9 - x * 0.2); if (n > 0.9 && t.rnd() < 0.85) t.set(x, y, [0x5d7f3a, 0x6f9445, 0x4f6e31][t.ri(3)]); } };
function polished(t, c, edge) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15; const hl = (x === 1 || y === 1) && !e; t.set(x, y, e ? edge : hl ? shade(c, 1.12) : shade(c, 1 + (t.rnd() - 0.5) * 0.04 - y * 0.004)); } }
gens.polished_granite = (t) => { polished(t, 0xb47e6c, 0x8a5a4a); for (let i = 0; i < 6; i++) t.set(1 + t.ri(14), 1 + t.ri(14), 0x9a6252); };
gens.polished_marble = (t) => { polished(t, 0xf2f0ec, 0xc8c6ce); for (let x = 2; x < 14; x++) if (t.rnd() < 0.5) t.set(x, Math.round(6 + Math.sin(x * 0.6) * 2), 0xd8d6de); };
gens.marble_pillar = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const cap = y < 2 || y > 13; const flute = x % 4 === 1; t.set(x, y, cap ? shade(0xe4e2de, y === 1 || y === 14 ? 0.9 : 1.04) : shade(0xf0eee9, flute ? 0.84 : x % 4 === 3 ? 1.04 : 0.98)); } };
gens.marble_pillar_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - 7.5, y - 7.5); t.set(x, y, d > 7 ? 0xc8c6ce : shade(0xf0eee9, d < 3 ? 1.04 : d > 6 ? 0.92 : 1)); } };
function metal(t, c, rivet) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15; const seam = x === 7 || y === 7; t.set(x, y, e ? shade(c, 0.7) : seam ? shade(c, 0.82) : shade(c, 1.08 - (x + y) * 0.008 + (t.rnd() - 0.5) * 0.05)); } for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12], [5, 5], [9, 9]]) { t.set(x, y, rivet); t.set(x + 1, y + 1, shade(rivet, 0.7)); } }
gens.copper_block = (t) => metal(t, 0xd8804a, 0xffc890);
gens.iron_block = (t) => metal(t, 0xc8c8d0, 0xf4f4f8);
gens.ruby_block = (t) => facets(t, 0xd8203a, 0xffc0cc, 0x8a0a20);
gens.verdite_block = (t) => facets(t, 0x22c070, 0xc8ffe4, 0x0a7a48);
const STAIN = { red: [0xe8303a, 0xff8a8a], blue: [0x3a6ae8, 0x9ac0ff], green: [0x3ac85a, 0xa8ffb8], yellow: [0xf0c030, 0xfff0a0], purple: [0x9a4ae0, 0xd8b0ff] };
for (const [k, [c, hi]] of Object.entries(STAIN)) gens['stained_' + k] = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const lead = x === 0 || y === 0 || x === 15 || y === 15 || (x + y) % 8 === 0 || (x - y + 16) % 8 === 0;
    const cell = (Math.floor((x + y) / 8) + Math.floor((x - y + 16) / 8)) % 3;
    t.set(x, y, lead ? 0x2a2630 : shade(cell === 0 ? c : cell === 1 ? shade(c, 0.8) : hi, 1 + (t.rnd() - 0.5) * 0.06));
  }
};
const LAMPC = { cyan: [0x7ff6ff, 0x2ad0e0], pink: [0xffb0e8, 0xff5ac0], green: [0xb0ffa0, 0x4ae05a], gold: [0xfff0b0, 0xffb830] };
for (const [k, [a, b]] of Object.entries(LAMPC)) gens['lamp_' + k] = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const fr = x < 1 || x > 14 || y < 1 || y > 14; const d = Math.hypot(x - 7.5, y - 7.5); t.set(x, y, fr ? 0x4a4650 : d < 3 ? 0xffffff : d < 6 ? a : b); } };
gens.bookshelf = (t) => {
  gens.planks(t); const cols = [0xc83a3a, 0x3a6ac8, 0x3aa85a, 0xe0a030, 0x8a4ad0, 0x2a8a8a, 0xd87a2a];
  for (const y0 of [1, 9]) { let x = 1; while (x < 15) { const w = 1 + t.ri(2), h = 5 + t.ri(2), c = cols[t.ri(cols.length)]; for (let xx = x; xx < Math.min(15, x + w); xx++) for (let y = y0 + 6 - h; y < y0 + 6; y++) t.set(xx, y, shade(c, xx === x ? 1.1 : 0.92)); x += w; } for (let x2 = 0; x2 < 16; x2++) t.set(x2, y0 + 6, 0x6a4a2a); }
};
gens.bounce_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x < 1 || y < 1 || x > 14 || y > 14; const d = Math.hypot(x - 7.5, y - 7.5); const arrow = (y >= 3 && y <= 7 && Math.abs(x - 7.5) < y - 2.5) || (y > 7 && y < 13 && Math.abs(x - 7.5) < 1.6); t.set(x, y, e ? 0x3a3a42 : arrow ? 0xffffff : shade(d < 5 ? 0x8af05a : 0x5ad03a, 1 + (t.rnd() - 0.5) * 0.06)); } };
gens.bounce_side = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const top = y < 3; const coil = !top && y < 14 && (y + Math.floor(x / 2)) % 3 === 0; t.set(x, y, top ? 0x6ae04a : coil ? 0xd8d8e0 : y >= 14 ? 0x5a5a62 : 0x3a3a42); } };
gens.potion_flask = (t) => {
  t.clear(); for (let y = 4; y < 7; y++) for (let x = 7; x < 9; x++) t.set(x, y, 0xd8eaff); t.set(7, 3, 0x8a6038); t.set(8, 3, 0x8a6038);
  for (let y = 7; y < 15; y++) for (let x = 3; x < 13; x++) { const d = Math.hypot((x - 7.5) / 4.6, (y - 11) / 3.9); if (d > 1) continue; t.set(x, y, d > 0.82 ? 0xe8f4ff : y < 9 ? 0xffd0f0 : (x + y) % 5 === 0 ? 0xffffff : 0xff5ac0); }
  t.set(5, 9, 0xffffff); t.set(5, 10, 0xffffff);
};
gens.shrine = (t) => { brickRows(t, 0x9a9aa2, 0x6a6a72); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.6) t.set(x, y, d < 1.6 ? 0xffffff : y < 8 ? 0x7ff6e6 : 0x2fb8a8); if (d >= 4.6 && d < 5.4) t.set(x, y, 0xffc94a); } for (let x = 3; x < 13; x++) if (Math.hypot(x - 7.5, 0.5) < 4.6) t.set(x, 8, 0xffc94a); };
gens.shrine_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - 7.5, y - 7.5); t.set(x, y, d < 3 ? 0xffffff : d < 5.5 ? 0x7ff6e6 : d < 6.5 ? 0xffc94a : 0x8a8a92); } };
const CLOTHC = { white: 0xf2f2ee, red: 0xd83a3a, orange: 0xf08a2a, yellow: 0xf6d23a, green: 0x5ab84a, cyan: 0x3ac8d0, blue: 0x3a5ad8, purple: 0x8a4ad0, pink: 0xf08ab8, black: 0x2a2a32 };
for (const [k, c] of Object.entries(CLOTHC)) gens['cloth_' + k] = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const w = ((x >> 1) + (y >> 1)) % 2; t.set(x, y, shade(c, (w ? 1.05 : 0.93) + (t.rnd() - 0.5) * 0.05)); } };
// ---------- Lava Kingdom ----------
gens.lava = (t) => {
  // tileable swirls: sums of sines with whole-number frequencies wrap seamlessly across the 16px tile
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const a = (x / S) * Math.PI * 2, b = (y / S) * Math.PI * 2;
    const n = Math.sin(a + Math.sin(b * 2) * 0.9) * 0.5 + Math.sin(b * 2 + Math.sin(a * 3) * 0.7) * 0.35 + Math.sin((a + b) * 3) * 0.15;
    const k = n * 0.5 + 0.5;
    t.set(x, y, k > 0.9 ? 0xffe080 : k > 0.72 ? 0xffa82a : k > 0.48 ? 0xf06a14 : k > 0.26 ? 0xc8400e : 0x8a220a);
  }
};
gens.obsidian = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = (x * 5 + y * 3) % 13 < 3; t.set(x, y, shade(v ? 0x3a2a52 : 0x1e1628, 1 + (t.rnd() - 0.5) * 0.12)); } for (let i = 0; i < 6; i++) t.set(t.ri(16), t.ri(16), 0x6a4aa0); };
gens.ash = (t) => { t.palette([0x9a9694, 0x8e8a88, 0xa6a2a0, 0x86827e]); for (let i = 0; i < 12; i++) t.set(t.ri(16), t.ri(16), t.rnd() < 0.5 ? 0x6e6a68 : 0xc0bcb8); for (let i = 0; i < 2; i++) t.set(t.ri(16), t.ri(16), 0xff8a3a); };
gens.magma_rock = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0x3a302c, 1 + (t.rnd() - 0.5) * 0.16), 0);
  for (let k = 0; k < 3; k++) { let x = t.ri(16), y = 0; const dx = t.rnd() < 0.5 ? 1 : -1; while (y < 16) { t.set(((x % 16) + 16) % 16, y, [0xff6a1a, 0xff9a2a, 0xffc040][t.ri(3)], 255); if (t.rnd() < 0.5) x += dx; y++; } }
};
gens.magma_brick = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 4), off = row % 2 ? 4 : 0; const m = y % 4 === 3 || (x + off) % 8 === 7; t.set(x, y, m ? (t.rnd() < 0.7 ? 0xff7a1a : 0xffb040) : shade(row % 2 ? 0x4a2a26 : 0x3e2420, 1 + (t.rnd() - 0.5) * 0.12), m ? 255 : 0); } };
gens.fire_flower = (t) => { t.clear(); stem(t, 8, 8); for (let a = 0; a < 6; a++) { const ang = (a / 6) * Math.PI * 2; for (let r = 1; r <= 3; r++) t.set(Math.round(8 + Math.cos(ang) * r), Math.round(6 + Math.sin(ang) * r * 0.9), r === 3 ? 0xffd040 : 0xff5a1a); } t.set(8, 6, 0xfff2a0); t.set(8, 5, 0xffffff); };
gens.charred_log = (t) => { logSide(t, 0x2a2422, 0x16120f); for (let i = 0; i < 5; i++) { const x = t.ri(15), y = t.ri(16); t.set(x, y, 0xff7a2a); } };
gens.charred_log_top = (t) => logTop(t, 0x4a3a32, 0x3a2e28, 0x1a1512);
gens.ember_leaves = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (t.rnd() < 0.06) { t.set(x, y, 0, 0); continue; } const r = t.rnd(); t.set(x, y, r < 0.15 ? 0xffd04a : r < 0.5 ? 0xff7a2a : r < 0.8 ? 0xe0461a : 0xa82a12, r < 0.15 ? 255 : 200); } };
function tntSticks(t, band) {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const sx = x % 4; let c = sx === 0 ? 0x8a1616 : sx === 3 ? 0xb02020 : sx === 1 ? 0xe23a30 : 0xd02c26;
    if (band && y >= 6 && y <= 9) { c = y === 6 || y === 9 ? 0xb89a68 : 0xe8d4a0; if ((y === 7 || y === 8) && (x % 4 === 1 || x % 4 === 2) && ((x >> 2) & 1)) c = 0x2a2420; }
    t.set(x, y, shade(c, 1 + (t.rnd() - 0.5) * 0.08));
  }
}
gens.tnt_side = (t) => tntSticks(t, true);
gens.tnt_bottom = (t) => tntSticks(t, false);
gens.tnt_top = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cx = (x % 4) - 1.5, cy = (y % 4) - 1.5; const r = Math.hypot(cx, cy);
    t.set(x, y, shade(r > 1.9 ? 0x6a1010 : r > 1.2 ? 0xb02020 : 0xe8c890, 1 + (t.rnd() - 0.5) * 0.1));
  }
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) t.set(x, y, 0x2a2420); t.set(8, 6, 0x3a3430); t.set(9, 5, 0x3a3430);
};
// ---- Runeheim
// rune stone: grey granite with two glowing carved runes (alpha marks the glowing pixels)
const RUNE_GLYPHS = [
  [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [1, 1], [0, 0], [3, 1], [4, 0]],
  [[2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [1, 1], [0, 2], [3, 1], [4, 2]],
  [[2, 0], [1, 1], [3, 1], [0, 2], [4, 2], [1, 3], [3, 3], [2, 4], [0, 5], [4, 5], [1, 4], [3, 4]],
  [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [4, 0], [3, 1], [1, 3], [0, 4]],
];
gens.runestone = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade((x * 3 + y * 7) % 11 < 2 ? 0x6e7076 : 0x84868c, 1 + (t.rnd() - 0.5) * 0.16), 0);
  for (let i = 0; i < 10; i++) t.set(t.ri(16), t.ri(16), [0x5a5c62, 0x9a9ca2, 0x6a7a62][t.ri(3)], 0);
  for (let i = 0; i < 16; i++) { t.set(i, 0, 0x5e6066, 0); t.set(0, i, 0x6a6c72, 0); }
  const draw = (g, ox, oy) => { for (const [x, y] of RUNE_GLYPHS[g]) { t.set(ox + x + 1, oy + y + 1, 0x3a3c42, 0); } for (const [x, y] of RUNE_GLYPHS[g]) t.set(ox + x, oy + y, y % 2 ? 0x7ff6ff : 0xb8fbff, 255); };
  draw(0, 3, 1); draw(3, 9, 9);
};
gens.runestone_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0x8a8c92, 1 + (t.rnd() - 0.5) * 0.14 - (x === 0 || y === 0 ? 0.12 : 0)), 0); for (const [x, y] of [[7, 7], [8, 8], [7, 8], [8, 7]]) t.set(x, y, 0x9ff8ff, 255); };
gens.glacier = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const band = Math.sin((x * 0.5 + y * 1.3) * 0.9) * 0.08; t.set(x, y, shade(0x72bcec, 1 + band + (t.rnd() - 0.5) * 0.06)); }
  for (let k = 0; k < 4; k++) { let x = t.ri(16), y = t.ri(16); for (let i = 0; i < 6; i++) { t.set(x, y, 0xc8eeff); x = (x + 1) % 16; if (t.rnd() < 0.5) y = (y + 1) % 16; } }
  for (let k = 0; k < 3; k++) { const x = t.ri(16), y = t.ri(16); t.set(x, y, 0x4a90c8); t.set((x + 1) % 16, y, 0x5aa0d8); }
};
const RB = { red: 0xff4a5e, orange: 0xff9636, yellow: 0xffdc3e, green: 0x52d86a, blue: 0x46a6ff, violet: 0xa46aff };
for (const [name, c] of Object.entries(RB)) gens['rainbow_' + name] = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const e = x === 0 || x === 15 || y === 0 || y === 15; t.set(x, y, shade(c, (e ? 0.86 : 1.02) + Math.sin((x + y) * 0.7) * 0.04 + (t.rnd() - 0.5) * 0.05)); }
  for (let i = 0; i < 4; i++) { const x = 2 + t.ri(12), y = 2 + t.ri(12); t.set(x, y, 0xffffff); }
  for (let x = 2; x < 6; x++) t.set(x, 3 - (x >> 2), shade(c, 1.35));
};
gens.thatch = (t) => {
  const pal = [0xd8b45a, 0xc8a04a, 0xe6c66a, 0xb8923e, 0xd0aa52];
  for (let x = 0; x < S; x++) { let c = pal[t.ri(pal.length)]; for (let y = 0; y < S; y++) { if (t.rnd() < 0.18) c = pal[t.ri(pal.length)]; t.set(x, y, shade(c, y % 5 === 4 ? 0.72 : 1 - (y % 5) * 0.03)); } }
  for (let i = 0; i < 6; i++) t.set(t.ri(16), t.ri(16), 0xf2d88a);
};
gens.dark_planks = (t) => {
  for (let p = 0; p < 4; p++) { const f = 0.9 + t.rnd() * 0.18; const joint = t.ri(16);
    for (let y = p * 4; y < p * 4 + 4; y++) for (let x = 0; x < 16; x++) { let c = shade(0x5e4030, f + (t.rnd() - 0.5) * 0.08); if (y === p * 4 + 3) c = 0x2e1e16; if (x === joint && y !== p * 4 + 3) c = 0x3a281c; if ((x * 3 + y * 5) % 13 === 0) c = shade(c, 1.12); t.set(x, y, c); } }
};
gens.carved_wood = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0x5a3c2a, 1 + (t.rnd() - 0.5) * 0.1));
  // a carved band of linked diamonds between two raised borders
  for (let y = 0; y < S; y++) { t.set(3, y, 0x7a5638); t.set(12, y, 0x7a5638); t.set(4, y, 0x3e2818); t.set(11, y, 0x3e2818);
    const k = Math.abs(((y + 4) % 8) - 4); for (const x of [7.5 - k, 7.5 + k]) { t.set(Math.round(x - 0.5), y, 0xc8985a); } if (y % 8 === 4) t.set(7, y, 0xd8aa66), t.set(8, y, 0xd8aa66); }
  for (let i = 0; i < 16; i++) { t.set(0, i, 0x3a2618); t.set(15, i, 0x3a2618); }
};
gens.heather = (t) => {
  t.clear(); const pur = [0xb05ad0, 0xd078e0, 0x8a3ab0, 0xe0a0f0];
  for (let k = 0; k < 7; k++) { const x0 = 1 + t.ri(14), h = 6 + t.ri(7); for (let i = 0; i < h; i++) { const x = Math.round(x0 + Math.sin(i * 0.7 + k) * 0.6); t.set(x, 15 - i, i < h - 4 ? 0x5a6a3a : pur[t.ri(4)]); if (i >= h - 5 && t.rnd() < 0.6) t.set(x + (t.rnd() < 0.5 ? -1 : 1), 15 - i, pur[t.ri(4)]); } }
};
gens.frostbloom = (t) => {
  t.clear(); stem(t, 8, 8);
  for (let a = 0; a < 6; a++) { const ang = (a / 6) * Math.PI * 2; for (let r = 1; r <= 3; r++) t.set(Math.round(8 + Math.cos(ang) * r), Math.round(5 + Math.sin(ang) * r * 0.8), r === 3 ? 0xe0fbff : 0x8fe8ff); }
  t.set(8, 5, 0xffffff); t.set(7, 5, 0xd8f8ff);
};
gens.elder_log = (t) => {
  for (let x = 0; x < S; x++) { const f = 0.84 + t.rnd() * 0.26; const groove = t.rnd() < 0.25; for (let y = 0; y < S; y++) t.set(x, y, shade(groove ? 0x3a2c22 : 0x6a5442, f + (t.rnd() - 0.5) * 0.14), 0); }
  for (let i = 0; i < 9; i++) { const x = t.ri(16), y = t.ri(16); t.set(x, y, [0x5a7a3a, 0x6a8a44, 0x4a6a30][t.ri(3)], 0); t.set(x, (y + 1) % 16, 0x5a7a3a, 0); }
  // a thin golden vein that glows softly
  let x = 3 + t.ri(10); for (let y = 4; y < 13; y++) { t.set(x, y, y % 3 ? 0xd8b050 : 0xffe08a, y % 2 ? 255 : 0); if (t.rnd() < 0.35) x = Math.max(1, Math.min(14, x + (t.rnd() < 0.5 ? -1 : 1))); }
};
gens.elder_log_top = (t) => { logTop(t, 0x9a7a52, 0x86683f, 0x4a3a2c); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.setA(x, y, 0); };
gens.elder_leaves = (t) => {
  const pal = [0x347a2a, 0x3e8a30, 0x4a9a36, 0x2a6a24, 0x55a63e];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (t.rnd() < 0.05) { t.set(x, y, 0, 0); continue; } t.set(x, y, pal[t.ri(pal.length)]); }
  for (let i = 0; i < 6; i++) { const x = t.ri(15), y = t.ri(15); t.set(x, y, 0x9ad85a); t.set(x + 1, y + 1, 0x7ac84a); }
};
gens.golden_apple = (t) => {
  t.clear(); for (let y = 0; y < 5; y++) t.set(8, y, 0x6a4a2a); t.set(9, 3, 0x5aa83a); t.set(10, 3, 0x5aa83a); t.set(10, 2, 0x6ac84a);
  for (let y = 5; y < 13; y++) for (let x = 4; x < 13; x++) { const d = ((x - 8) / 4.3) ** 2 + ((y - 8.8) / 3.9) ** 2; if (d < 1) t.set(x, y, d < 0.25 && x < 8 ? 0xfff6c0 : d < 0.6 ? 0xffd23a : 0xe8a820); }
  t.set(6, 7, 0xffffff);
};
gens.ice_brick = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 4), off = row % 2 ? 4 : 0; const m = y % 4 === 3 || (x + off) % 8 === 7; t.set(x, y, m ? 0xeaf8ff : shade(row % 2 ? 0x9ad4f4 : 0xa8dcf8, 1 + (t.rnd() - 0.5) * 0.06 + (y % 4 === 0 ? 0.06 : 0))); } };
gens.cloud = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = Math.sin(x * 0.7) * Math.cos(y * 0.6) * 0.03; t.set(x, y, shade(0xf4f8ff, 1 + n + (t.rnd() - 0.5) * 0.025 - (y > 12 ? 0.03 : 0))); } };
// ---- farming
gens.farmland = (t) => { dirtBase(t); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const furrow = y % 4 === 1 || y % 4 === 2; const c = t.get(x, y); t.set(x, y, shade(c, furrow ? 0.62 : 0.88)); if (furrow && t.rnd() < 0.08) t.set(x, y, 0x4a2e18); } };
function sprout(t, x, h, col, lean = 0) { let fx = x; for (let i = 0; i < h; i++) { t.set(Math.round(fx), 15 - i, col[Math.min(col.length - 1, Math.floor(i / h * col.length))]); fx += lean; } }
gens.wheat_1 = (t) => { t.clear(); for (let i = 0; i < 6; i++) sprout(t, 1 + i * 2.6, 3 + t.ri(3), [0x4f8a2f, 0x6ab838], (t.rnd() - 0.5) * 0.3); };
gens.wheat_2 = (t) => { t.clear(); for (let i = 0; i < 7; i++) sprout(t, 1 + i * 2.2, 7 + t.ri(4), [0x4f8a2f, 0x6ab838, 0x8ad048], (t.rnd() - 0.5) * 0.25); };
gens.wheat_3 = (t) => { t.clear(); for (let i = 0; i < 7; i++) { const x = 1 + i * 2.2, h = 10 + t.ri(5); sprout(t, x, h, [0x9a8a3a, 0xc8b048, 0xe0c860], (t.rnd() - 0.5) * 0.2); for (let k = 0; k < 4; k++) { const y = 15 - h + k; t.set(Math.round(x), y, k % 2 ? 0xf0d878 : 0xd8b850); t.set(Math.round(x) + (k % 2 ? 1 : -1), y + 1, 0xe8c860); } } };
gens.carrot_1 = (t) => { t.clear(); for (const x of [3, 8, 12]) { sprout(t, x, 3, [0x4f9a30, 0x6ac040]); t.set(x - 1, 13, 0x6ac040); t.set(x + 1, 13, 0x6ac040); } };
gens.carrot_2 = (t) => { t.clear(); for (const x of [2, 6, 10, 13]) { for (let i = 0; i < 6; i++) { t.set(x + (i % 2), 15 - i, i > 3 ? 0x7ad048 : 0x4f9a30); t.set(x - 1 + (i % 3 === 0 ? 0 : 2), 14 - i, 0x6ac040); } } };
gens.carrot_3 = (t) => { t.clear(); for (const x of [2, 6, 10, 13]) { for (let i = 2; i < 9; i++) { t.set(x + (i % 2), 15 - i, i > 6 ? 0x8ae050 : 0x4f9a30); t.set(x - 1 + (i % 3 === 0 ? 0 : 2), 14 - i, 0x6ac040); } t.set(x, 15, 0xff8a1a); t.set(x + 1, 15, 0xff9a2a); t.set(x, 14, 0xff8a1a); t.set(x + 1, 14, 0xe06a10); } };
gens.pumpkin_1 = (t) => { t.clear(); sprout(t, 8, 4, [0x4f8a2f, 0x6ab838]); for (const [x, y] of [[6, 11], [7, 11], [9, 11], [10, 11], [5, 12], [11, 12]]) t.set(x, y, 0x6ac040); };
gens.pumpkin_2 = (t) => { t.clear(); for (let x = 1; x < 15; x++) t.set(x, 15 - Math.round(Math.sin(x * 0.7) * 0.8), 0x3f7a28); for (const cx of [4, 11]) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 1; dy++) if (dx * dx + dy * dy < 5) t.set(cx + dx, 11 + dy, dy < 0 ? 0x6ac040 : 0x4f9a30); t.set(8, 10, 0xffe040); t.set(7, 10, 0xffd020); t.set(9, 10, 0xffd020); t.set(8, 9, 0xffd020); };
gens.pumpkin_3 = (t) => { t.clear(); for (let x = 0; x < 16; x++) t.set(x, 15, 0x3f7a28); for (const cx of [2, 13]) for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 1; dy++) if (dx * dx + dy * dy < 5) t.set(cx + dx, 12 + dy, 0x4f9a30); for (let y = 8; y < 16; y++) for (let x = 4; x < 12; x++) { const dx = (x - 7.5) / 4, dy = (y - 12) / 3.8; if (dx * dx + dy * dy <= 1) t.set(x, y, (x === 6 || x === 9) ? 0xd86a10 : y < 10 ? 0xffa030 : 0xff8a1a); } t.set(7, 7, 0x5a8a2a); t.set(8, 6, 0x5a8a2a); };
gens.sapling = (t) => { t.clear(); for (let i = 0; i < 9; i++) t.set(8, 15 - i, 0x6a4a2a); for (const [cx, cy, r] of [[8, 5, 3], [5, 8, 2], [11, 7, 2]]) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) if (dx * dx + dy * dy <= r * r + 1 && t.rnd() < 0.85) t.set(cx + dx, cy + dy, t.rnd() < 0.3 ? 0x7ad048 : 0x4f9a30); };
// ---- Olympus
gens.marble_column = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const flute = x % 4 === 0; t.set(x, y, shade(flute ? 0xd8d6de : 0xf4f2ee, 1 + (t.rnd() - 0.5) * 0.04)); } for (let x = 0; x < S; x++) { t.set(x, 0, 0xe8e6e0); t.set(x, 15, 0xe8e6e0); } };
gens.gold_trim = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0xe8b830, 1 + (t.rnd() - 0.5) * 0.06), 255); const key = [[2, 4], [2, 11], [5, 11], [5, 7], [9, 7], [9, 11], [13, 11], [13, 4]]; for (let i = 0; i < key.length - 1; i++) { const [x0, y0] = key[i], [x1, y1] = key[i + 1]; for (let k = 0; k <= 8; k++) { const x = Math.round(x0 + (x1 - x0) * k / 8), y = Math.round(y0 + (y1 - y0) * k / 8); t.set(x, y, 0xfff0a0, 255); } } for (let x = 0; x < S; x++) { t.set(x, 1, 0xa87818); t.set(x, 14, 0xa87818); } };
for (let s = 0; s < 8; s++) {
  gens['crack' + s] = (t) => {
    t.clear(); const r = mulberry32(99);
    const segs = [];
    for (let k = 0; k < 6; k++) { let x = 8, y = 8, a = r() * Math.PI * 2; for (let i = 0; i < 9; i++) { segs.push([Math.round(x), Math.round(y)]); x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1; a += (r() - 0.5) * 1.2; } }
    const n = Math.floor(segs.length * (s + 1) / 8);
    for (let i = 0; i < n; i++) t.set(segs[i][0], segs[i][1], 0x101010, 210);
  };
}

// ---- Egypt
gens.sandstone_brick = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = y >> 2; const off = row % 2 ? 4 : 0; const mortar = y % 4 === 3 || (x + off) % 8 === 7; t.set(x, y, shade(mortar ? 0xb89c62 : y % 4 === 0 ? 0xead8a2 : 0xdcc690, 1 + (t.rnd() - 0.5) * 0.07)); }
};
gens.hieroglyph = (t) => {
  // carved sandstone with two columns of little painted glyphs: a bird, water, an ankh, an eye, a reed, the sun and a basket
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0xdcc690, 1 + (t.rnd() - 0.5) * 0.06));
  for (let y = 0; y < S; y++) { t.set(0, y, 0xc4a870); t.set(8, y, 0xc4a870); }
  const ink = 0x6a4a2a, blue = 0x3a6ab8, red = 0xb8482a, green = 0x4a8a4a;
  for (const [x, y] of [[3, 1], [4, 1], [2, 2], [3, 2], [4, 2], [5, 2], [3, 3], [4, 3], [6, 2], [2, 4], [4, 4]]) t.set(x, y, ink);
  for (let x = 2; x <= 6; x++) t.set(x, 6 + (x % 2), blue);
  for (const [x, y] of [[4, 9], [3, 10], [5, 10], [4, 11], [2, 12], [3, 12], [4, 12], [5, 12], [6, 12], [4, 13], [4, 14]]) t.set(x, y, y === 12 ? red : ink);
  for (const [x, y] of [[10, 2], [11, 1], [12, 1], [13, 1], [14, 2], [13, 3], [12, 3], [11, 3]]) t.set(x, y, ink); t.set(12, 2, blue); t.set(11, 4, ink);
  for (const [x, y] of [[12, 5], [12, 6], [11, 6], [12, 7], [13, 7]]) t.set(x, y, green);
  for (const [x, y] of [[11, 9], [12, 9], [10, 10], [13, 10], [11, 11], [12, 11]]) t.set(x, y, red); t.set(11, 10, 0xe8a040); t.set(12, 10, 0xe8a040);
  for (let x = 10; x <= 14; x++) t.set(x, 14, blue); t.set(10, 13, blue); t.set(14, 13, blue);
};
gens.lapis_tile = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const edge = x % 8 === 0 || y % 8 === 0; t.set(x, y, shade(edge ? 0x2a4a9a : 0x1e3a8a, 1 + (t.rnd() - 0.5) * 0.12)); } for (let i = 0; i < 9; i++) t.set(t.ri(15), t.ri(15), 0xffd24a); };
gens.palm_log = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const band = y % 4; const dia = (x + y * 2) % 6 === 0; t.set(x, y, shade(band === 0 ? 0x6a4a2a : dia ? 0x8a6a42 : 0xa0804e, 1 + (t.rnd() - 0.5) * 0.08)); } };
gens.palm_log_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - 7.5, y - 7.5); t.set(x, y, shade(Math.floor(d) % 3 === 0 ? 0x8a6a42 : 0xb8955e, 1 + (t.rnd() - 0.5) * 0.06)); } };
gens.palm_leaves = (t) => {
  // long fronds: diagonal ribs with rows of narrow leaflets, and gaps of sky between them
  t.clear(); const dark = 0x2e7a2a, mid = 0x46a23a, lite = 0x72cc4e;
  for (const off of [-10, -2, 6]) {
    for (let k = 0; k < 22; k++) { const x = k + off, y = k; if (x < 0 || x >= S || y < 0 || y >= S) continue; t.set(x, y, 0x8a9a3a);
      if (k % 2 === 0) for (let l = 1; l <= 3; l++) { t.set(x - l, y + l - 1, l === 3 ? lite : mid); t.set(x + l, y - l + 1, l === 1 ? mid : l === 3 ? dark : mid); } }
  }
  for (let i = 0; i < 18; i++) { const x = t.ri(15), y = t.ri(15); if (t.alpha(x, y)) t.set(x, y, shade(mid, 1 + (t.rnd() - 0.5) * 0.3)); }
};
gens.papyrus = (t) => { t.clear(); for (const x of [3, 7, 12]) { const top = 3 + t.ri(3); for (let y = top + 2; y < S; y++) t.set(x, y, y % 5 === 0 ? 0x3a8a3a : 0x4aa84a); for (let k = -3; k <= 3; k++) { t.set(x + k, top + Math.abs(k) * 0.5, 0x8ad85a); t.set(x + k, top + 1 + Math.abs(k) * 0.5, 0x6ac84a); } t.set(x, top - 1, 0xc8e87a); } };
gens.mud_brick = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = y >> 2; const off = row % 2 ? 3 : 0; const mortar = y % 4 === 3 || (x + off) % 6 === 5; t.set(x, y, shade(mortar ? 0x8a6a48 : 0xb8926a, 1 + (t.rnd() - 0.5) * 0.1)); } };
gens.chest_gold = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const band = x <= 1 || x >= 14 || y === 6 || y === 7; t.set(x, y, shade(band ? 0x8a5a1a : 0xe8b830, 1 + (t.rnd() - 0.5) * 0.08), 255); } for (const [x, y] of [[7, 8], [8, 8], [7, 9], [8, 9]]) t.set(x, y, 0x2a5aff, 255); t.set(7, 10, 0x1a1a1a); t.set(8, 10, 0x1a1a1a); };
gens.chest_gold_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const band = x <= 1 || x >= 14 || y <= 1 || y >= 14; t.set(x, y, shade(band ? 0x8a5a1a : 0xf0c840, 1 + (t.rnd() - 0.5) * 0.08), 255); } for (const [x, y] of [[6, 6], [9, 6], [7, 7], [8, 7], [7, 8], [8, 8], [6, 9], [9, 9]]) t.set(x, y, 0xff5a3a, 255); };
gens.obelisk = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0xd8c48a, 1 + (t.rnd() - 0.5) * 0.05)); for (const [x, y] of [[7, 2], [8, 2], [7, 3], [8, 3], [6, 6], [7, 6], [8, 6], [9, 6], [7, 7], [8, 7], [7, 10], [8, 11], [7, 12], [8, 13]]) t.set(x, y, 0x6a4a22); };
gens.pyramid_stone = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = y >> 3; const off = row % 2 ? 8 : 0; const seam = y % 8 === 7 || (x + off) % 16 === 15; t.set(x, y, shade(seam ? 0xbf9f6a : y % 8 === 0 ? 0xf6e4b4 : 0xead096, 1 + (t.rnd() - 0.5) * 0.06)); } for (let i = 0; i < 6; i++) t.set(t.ri(15), t.ri(15), 0xd6b67e); };
gens.tomb_seal = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15; t.set(x, y, shade(edge ? 0x8a6a2a : 0x3a3048, 1 + (t.rnd() - 0.5) * 0.08)); }
  // a golden eye with a teardrop line under it
  for (let x = 3; x <= 12; x++) { const k = Math.round(2.4 * Math.sin(((x - 3) / 9) * Math.PI)); t.set(x, 7 - k, 0xffd24a); t.set(x, 7 + k, 0xffd24a); }
  for (const [x, y] of [[7, 6], [8, 6], [7, 7], [8, 7], [7, 8], [8, 8]]) t.set(x, y, 0x2a5aff);
  t.set(7, 7, 0xffffff); for (let y = 10; y <= 13; y++) t.set(6 - (y > 11 ? 1 : 0), y, 0xffd24a); t.set(10, 10, 0xffd24a); t.set(11, 11, 0xffd24a); t.set(12, 11, 0xffd24a);
  for (let x = 4; x <= 11; x++) t.set(x, 3, 0xffd24a);
};
gens.lotus = (t) => { t.clear(); for (let y = 9; y < S; y++) t.set(7, y, 0x3a8a3a); for (const [x, y] of [[5, 12], [4, 11], [9, 13], [10, 12]]) t.set(x, y, 0x4aa84a); const pet = [[7, 3], [6, 4], [8, 4], [5, 5], [9, 5], [4, 6], [10, 6], [6, 6], [8, 6], [7, 5], [7, 6], [7, 4], [5, 7], [9, 7], [6, 7], [8, 7], [7, 7], [4, 7], [10, 7], [6, 8], [7, 8], [8, 8]]; for (const [x, y] of pet) t.set(x, y, y < 5 ? 0xffd8f0 : x === 7 ? 0xff9ad0 : 0xffb8e0); t.set(7, 7, 0xffd24a); };
// the beach: a scallop shell lying on the sand, and grey-brown sun-bleached dock planks with nail heads
gens.seashell = (t) => {
  t.clear(); const rows = [[9, 1], [10, 2], [11, 3], [12, 4], [13, 4], [14, 3]];
  for (const [y, hw] of rows) for (let x = 7 - hw; x <= 8 + hw; x++) { const rib = (x + 16) % 2 === 0; t.set(x, y, y === 9 ? 0xffffff : rib ? 0xffc0b0 : y < 12 ? 0xfff4ee : 0xffe2d6); }
  t.set(6, 15, 0xffb4a0); t.set(7, 15, 0xffc8b8); t.set(8, 15, 0xffc8b8); t.set(9, 15, 0xffb4a0); t.set(7, 10, 0xffffff); t.set(6, 11, 0xffffff);
  for (const [x, y, c] of [[2, 13, 0xf6e6c8], [3, 13, 0xe8c8a0], [3, 14, 0xd8b088], [2, 14, 0xf6e6c8], [13, 14, 0xa8d8e8], [14, 14, 0x88c0d8], [14, 13, 0xc8e8f0]]) t.set(x, y, c);
};
gens.dock_plank = (t) => {
  const tones = [0xa08e74, 0x8e7e68, 0xa89882, 0x94826c];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = y >> 2, off = (row * 7) % 16; const gap = y % 4 === 3, seam = (x + off) % 16 === 0; const grain = ((x * 5 + row * 3) % 9) === 0 ? -0.07 : 0; t.set(x, y, gap ? 0x4a4036 : seam ? shade(tones[row], 0.72) : shade(tones[row], 1 + (t.rnd() - 0.5) * 0.1 + grain)); }
  for (let row = 0; row < 4; row++) { const off = (row * 7) % 16; t.set((off + 2) % 16, row * 4 + 1, 0x5a5048); t.set((off + 13) % 16, row * 4 + 1, 0x5a5048); }
};
// v1.14 Dino Island: dark mossy jungle bark, broad jungle leaves, hanging vines, wet mud, fossils and amber in the rock,
// giant ferns, bone, feathery fern fronds, igloo snow bricks, riveted bunker steel, horsetail reeds and speckled dino eggs
gens.jungle_log = (t) => {
  logSide(t, 0x5a4630, 0x3e3020);
  for (let i = 0; i < 4; i++) { const x = t.ri(16), y = t.ri(13); for (let k = 0; k < 3 + t.ri(3); k++) t.set((x + (k % 2)) % 16, y + k, [0x4e7a32, 0x5f8e3a, 0x3f6a2a][t.ri(3)]); }
  for (let i = 0; i < 3; i++) { const x = t.ri(15), y = t.ri(15); t.set(x, y, 0x2e2418); t.set(x + 1, y, 0x2e2418); }
};
gens.jungle_log_top = (t) => logTop(t, 0xa8865a, 0x947248, 0x4a3a26);
gens.jungle_leaves = (t) => {
  // big glossy leaves: oval blades with a pale midrib, a few gaps of shade between them
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.grey(x, y, 150 + (t.rnd() - 0.5) * 30);
  for (let k = 0; k < 7; k++) {
    const cx = t.rnd() * 16, cy = t.rnd() * 16, a = t.rnd() * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx > 8) dx -= 16; if (dx < -8) dx += 16; if (dy > 8) dy -= 16; if (dy < -8) dy += 16;
      const u = dx * ca + dy * sa, v = -dx * sa + dy * ca; const e = (u * u) / 20 + (v * v) / 4.5; if (e > 1) continue;
      t.grey(x, y, Math.abs(v) < 0.5 ? 236 : 205 + (1 - e) * 26 + (t.rnd() - 0.5) * 12);
    }
  }
  for (let i = 0; i < 9; i++) t.set(t.ri(16), t.ri(16), 0, 0);
};
gens.vines = (t) => {
  t.clear();
  for (const x0 of [2, 6, 10, 13]) { let x = x0; const len = 9 + t.ri(7); for (let y = 0; y < len; y++) { t.grey(x, y, 150 + (y % 3) * 10); if (y % 3 === 1) { t.grey(x - 1, y, 200); t.grey(x + 1, y + 1, 190); } if (t.rnd() < 0.25) x += t.rnd() < 0.5 ? -1 : 1; x = Math.max(1, Math.min(14, x)); } }
};
gens.mud = (t) => {
  t.palette([0x4a3626, 0x523c2a, 0x45321f, 0x56402c]);
  for (let i = 0; i < 6; i++) { const x = t.ri(14), y = t.ri(15); t.set(x, y, 0x7a6a58); t.set(x + 1, y, 0x6a5a48); }
  for (let i = 0; i < 5; i++) { const x = t.ri(13), y = t.ri(16); for (let k = 0; k < 3; k++) t.set(x + k, y, 0x3a2a1a); }
};
function stoneBase(t) { t.palette([0x8a8a8c, 0x828284, 0x919193, 0x868688]); for (let i = 0; i < 10; i++) t.set(t.ri(16), t.ri(16), 0x9d9da0); }
gens.fossil_ore = (t) => {
  stoneBase(t); const bone = 0xf2e8d2, shadow = 0xc8b89a;
  for (let x = 2; x <= 13; x++) { t.set(x, 7, bone); t.set(x, 8, shadow); }
  for (const x of [3, 6, 9, 12]) { for (let y = 3; y <= 6; y++) t.set(x - Math.round((6 - y) * 0.4), y, bone); for (let y = 9; y <= 12; y++) t.set(x - Math.round((y - 9) * 0.4), y, y === 12 ? shadow : bone); }
  for (const [x, y] of [[12, 5], [13, 5], [14, 6], [14, 7], [13, 4]]) t.set(x, y, bone);
  t.set(14, 7, 0x2a2420);
};
gens.amber_ore = (t) => {
  stoneBase(t);
  for (const [cx, cy, r] of [[5, 5, 2.6], [11, 10, 2.2], [4, 12, 1.4]]) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < r) t.set(x, y, d < r * 0.45 ? 0xffd070 : d > r - 0.7 ? 0xb85a10 : 0xf09a28); }
  t.set(5, 5, 0x3a2410); t.set(4, 5, 0x5a3a1a); t.set(6, 4, 0x5a3a1a);
};
gens.giant_fern = (t) => {
  t.clear();
  for (const [x0, lean] of [[3, -0.55], [8, 0], [12, 0.5], [6, -0.25], [10, 0.25]]) {
    let x = x0; for (let i = 0; i < 15; i++) { const y = 15 - i; t.grey(Math.round(x), y, 140 + i * 5); if (i > 3 && i % 2 === 0) { const w = Math.min(3, 1 + ((15 - i) >> 2)); for (let k = 1; k <= w; k++) { t.grey(Math.round(x) - k, y + (k > 1 ? 1 : 0), 175 + k * 6); t.grey(Math.round(x) + k, y + (k > 1 ? 1 : 0), 168 + k * 6); } } x += lean * 0.55; }
  }
};
gens.bone_side = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) t.set(x, y, shade(0xe8dcc0, 1 + (t.rnd() - 0.5) * 0.08));
  for (let i = 0; i < 5; i++) { const x = t.ri(16); for (let y = 0; y < S; y++) if (t.rnd() < 0.7) t.set(x, y, 0xd4c6a4); }
  for (let i = 0; i < 6; i++) t.set(t.ri(16), t.ri(16), 0xbfae88);
};
gens.bone_top = (t) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - 7.5, y - 7.5); t.set(x, y, shade(d < 3 ? 0xc8a878 : d < 6.5 ? 0xece2c8 : 0xd8caa8, 1 + (t.rnd() - 0.5) * 0.1)); } for (let i = 0; i < 8; i++) { const x = 6 + t.ri(4), y = 6 + t.ri(4); t.set(x, y, 0xa88a5a); } };
gens.fern_leaves = (t) => {
  // feathery fronds: a rib with rows of tiny leaflets
  t.clear();
  for (const [x0, y0, dx, dy] of [[0, 3, 1, 0.35], [0, 11, 1, -0.3], [3, 0, 0.3, 1], [12, 0, -0.25, 1], [0, 7, 1, 0.05]]) {
    let x = x0, y = y0; for (let k = 0; k < 18; k++) { const xi = Math.round(x), yi = Math.round(y); if (xi >= 0 && xi < S && yi >= 0 && yi < S) { t.grey(xi, yi, 160); if (k % 2 === 0) { t.grey(xi - Math.round(dy), yi + Math.round(dx), 205); t.grey(xi + Math.round(dy), yi - Math.round(dx), 215); t.grey(xi - Math.round(dy * 2), yi + Math.round(dx * 2), 192); } } x += dx; y += dy; }
  }
};
gens.snow_brick = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = y >> 2, off = row % 2 ? 4 : 0; const seam = y % 4 === 3 || (x + off) % 8 === 7; t.set(x, y, shade(seam ? 0xb8cce0 : 0xf2f6fc, 1 + (t.rnd() - 0.5) * 0.05)); }
  for (let i = 0; i < 6; i++) t.set(t.ri(16), t.ri(16), 0xffffff);
};
gens.bunker_steel = (t) => {
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const seam = x === 0 || y === 0 || x === 8; t.set(x, y, shade(seam ? 0x2e3430 : 0x56605a, 1 + (t.rnd() - 0.5) * 0.08 + (y < 2 ? 0.08 : 0))); }
  for (const [x, y] of [[2, 2], [6, 2], [10, 2], [14, 2], [2, 13], [6, 13], [10, 13], [14, 13]]) { t.set(x, y, 0x9aa49e); t.set(x, y + 1, 0x343a36); }
  for (let x = 1; x < S; x++) if ((x >> 1) % 2 === 0) { t.set(x, 7, 0xd8b830); t.set(x, 8, 0xd8b830); } else { t.set(x, 7, 0x242424); t.set(x, 8, 0x242424); }
};
gens.horsetail = (t) => {
  t.clear();
  for (const x of [2, 6, 9, 13]) { const top = 1 + t.ri(5); for (let y = top; y < S; y++) t.set(x, y, (y - top) % 3 === 0 ? 0x2a4a1e : 0x5a8a3a); for (let y = top + 2; y < S - 2; y += 3) { t.set(x - 1, y + 1, 0x6a9a42); t.set(x + 1, y + 1, 0x6a9a42); } t.set(x, top, 0x9a8a4a); t.set(x, top + 1, 0x8a7a3a); }
};
gens.dino_egg = (t) => {
  t.clear();
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (x + 0.5 - 8) / 4.6, dy = (y + 0.5 - 9.8) / (y < 10 ? 6.2 : 5); if (dx * dx + dy * dy > 1) continue; t.set(x, y, shade(0xf2e6c8, 1.06 - (x - 6) * 0.02 - (y - 6) * 0.012)); }
  for (const [x, y] of [[6, 6], [9, 8], [7, 11], [10, 12], [5, 13], [8, 4], [11, 10]]) t.set(x, y, 0x7a9a5a);
  for (const [x, y] of [[9, 5], [6, 9], [8, 14]]) t.set(x, y, 0x5a7a3a);
  t.set(6, 5, 0xffffff); t.set(6, 4, 0xffffff);
};
repaint(gens); // the calm palette (paint.js) takes over from the older painters above
paintDrac(gens); // Transylvania's own blocks
export const TEX_NAMES = Object.keys(gens);
export const TEX_INDEX = {}; TEX_NAMES.forEach((n, i) => (TEX_INDEX[n] = i));
export const TEX_DATA = {};
// which way round a texture may be turned: 3 = any of the four ways, 2 = only upside down
export const TURNS = new Uint8Array(256); for (const n of ['grass_top', 'dirt', 'sand', 'gravel', 'snow', 'ash', 'mud', 'clay', 'granite', 'obsidian', 'bedrock', 'leaves', 'pine_leaves', 'jungle_leaves', 'cherry_leaves', 'elder_leaves', 'ember_leaves', 'basalt_top', 'sandstone_top', 'cobble', 'marble', 'magma_rock']) TURNS[TEX_INDEX[n]] = 3; for (const n of ['stone', 'glacier', 'ice', 'mossy_cobble', 'basalt', 'oak_log', 'pine_log', 'cherry_log', 'jungle_log', 'birch_log']) TURNS[TEX_INDEX[n]] = 2;

// The atlas is 64 × 64 for every texture. At first each painted pixel simply becomes a small square, which takes no time at all, so that the game can
// start; then every texture is drawn again in full detail (hd.js), a few at a time, while the title screen or the loading screen is up.
export function buildAtlas(renderer) {
  const layers = TEX_NAMES.length, N = S * HD, data = new Uint8Array(N * N * 4 * layers), flat = flatOnes();
  TEX_NAMES.forEach((name, i) => {
    const t = new Tex(1000 + i * 77);
    gens[name](t);
    TEX_DATA[name] = t.d; if (t.h) RELIEF[name] = t.h;
    // texture rows are drawn top-down; flip so v=1 is the top of the face
    const o = new Uint32Array(data.buffer, i * N * N * 4, N * N), q = new Uint32Array(t.d.buffer); for (let y = 0; y < N; y++) { const r = ((y / HD) | 0) * S, w = (N - 1 - y) * N; for (let x = 0; x < N; x++) o[w + x] = q[r + ((x / HD) | 0)]; }
  });
  const make = (d, srgb) => { const t = new THREE.DataArrayTexture(d, N, N, layers); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  const tex = make(data, true), norm = new Uint8Array(N * N * 4 * layers), nt = make(norm, false); tex.userData.norm = nt; for (let i = 0; i < layers; i++) for (let k = 0, o = i * N * N * 4; k < N * N; k++, o += 4) { norm[o] = norm[o + 1] = 128; norm[o + 3] = 20; }
  // per-block face layers
  for (const d of BLOCKS) {
    if (!d || !d.tex) continue;
    const t = d.tex;
    const top = t.top || t.all, side = t.side || t.all, bottom = t.bottom || t.all;
    d.layers = [TEX_INDEX[side], TEX_INDEX[side], TEX_INDEX[top], TEX_INDEX[bottom], TEX_INDEX[t.front || side], TEX_INDEX[side]]; // +x -x +y -y +z -z
  }
  const one = (i) => { const name = TEX_NAMES[i], f = finer(TEX_DATA[name], RELIEF[name] || null, name, !flat.has(name), i + 5); const o = new Uint32Array(data.buffer, i * N * N * 4, N * N), q = new Uint32Array(f.px.buffer); for (let y = 0; y < N; y++) o.set(q.subarray(y * N, y * N + N), (N - 1 - y) * N); catchLight(norm, i, name, f.px, f.h, flat.has(name)); };
  // hurry: with a loading screen up there is no need to be polite
  const job = { i: 0, hurry: false, done: null }; tex.userData.job = job; job.done = (async () => { let t0 = performance.now(), slice = 9; for (; job.i < layers; job.i++) { one(job.i); const t1 = performance.now(); if (t1 - t0 > slice) { await new Promise((r) => setTimeout(r, job.hurry ? 0 : 4)); t0 = performance.now(); slice = job.hurry ? 60 : Math.max(9, Math.min(200, (t0 - t1) * 0.3)); /* (a slow device gets bigger bites, or it would take minutes) */ } } tex.needsUpdate = true; nt.needsUpdate = true; return true; })();
  return tex;
}
// textures of plants, bars and other things that are not a full block: they don't repeat
const flatOnes = () => { const flat = new Set(); for (const d of BLOCKS) if (d && d.tex && (d.cutout || d.kind !== 'cube')) for (const v of Object.values(d.tex)) flat.add(v); for (const n of TEX_NAMES) if (n.endsWith('leaves')) flat.delete(n); return flat; };

// ---------- how each texture catches the light ----------
// Every texture has a matching layer: red and green = the slope of its surface, taken from the painted relief (with a soft edge
// round built blocks), blue = how metallic, alpha = how smooth. Rough things scatter light, smooth ones mirror the sky.
const SMOOTH = {
  ice: 0.86, glacier: 0.8, ice_brick: 0.7, glass: 0.92, crystal: 0.8, amethyst: 0.74, amethyst_cluster: 0.7, obsidian: 0.82, ruby_block: 0.82, verdite_block: 0.82, gold_block: 0.8, gold_trim: 0.8, iron_block: 0.68, copper_block: 0.6, bunker_steel: 0.46, chest_gold: 0.68, chest_gold_top: 0.68,
  polished_granite: 0.72, polished_marble: 0.78, marble: 0.42, marble_pillar: 0.5, marble_pillar_top: 0.5, marble_column: 0.56, lapis_tile: 0.74, arena_tile: 0.56, arena_line: 0.5, star: 0.5, candy: 0.7, candy_top: 0.7, gift: 0.42, gift_top: 0.42, snow: 0.3, snow_side: 0.18, snow_brick: 0.36, snowman_face: 0.28,
  stained_red: 0.84, stained_blue: 0.84, stained_green: 0.84, stained_yellow: 0.84, stained_purple: 0.84, lamp_cyan: 0.6, lamp_pink: 0.6, lamp_green: 0.6, lamp_gold: 0.6, lantern: 0.5, lantern_top: 0.5, water: 0.95, lava: 0.3, basalt: 0.3, basalt_top: 0.34, dark_brick: 0.34, bricks: 0.2, stone_bricks: 0.24, mossy_bricks: 0.18, stone: 0.16, cobble: 0.2, mossy_cobble: 0.16, granite: 0.26,
  planks: 0.22, dark_planks: 0.26, carved_wood: 0.32, dock_plank: 0.12, bookshelf: 0.24, crate: 0.22, crate_top: 0.22, shrine: 0.4, shrine_top: 0.5, tomb_seal: 0.5, hieroglyph: 0.16, obelisk: 0.3, pyramid_stone: 0.2, sandstone_brick: 0.18, bone_side: 0.3, bone_top: 0.26, runestone: 0.26, runestone_top: 0.26, jungle_leaves: 0.42, leaves: 0.26, pine_leaves: 0.2, cherry_leaves: 0.2, palm_leaves: 0.34, elder_leaves: 0.32, fern_leaves: 0.26, cactus: 0.3, cactus_top: 0.3,
  rainbow_red: 0.72, rainbow_orange: 0.72, rainbow_yellow: 0.72, rainbow_green: 0.72, rainbow_blue: 0.72, rainbow_violet: 0.72, bounce_top: 0.5, bounce_side: 0.4, clay: 0.14, mud: 0.5, mud_brick: 0.1, cloud: 0.04, tnt_side: 0.24, tnt_top: 0.2, tnt_bottom: 0.2, potion_flask: 0.8,
  castle_window: 0.42, cosy_window: 0.4, stained_rose: 0.84, stained_moon: 0.84, iron_bars: 0.6, iron_fence: 0.6, chain: 0.6, roof_red: 0.24, roof_dark: 0.42, roof_wood: 0.12, castle_stone: 0.18, castle_dark: 0.3, limestone: 0.12, checker: 0.62, street: 0.3, paving: 0.26, runway: 0.24, runway_line: 0.3, carved_oak: 0.3, jack: 0.4, jack_top: 0.4, beech_log: 0.2, gnarled_log: 0.16,
};
const METAL = { gold_block: 1, gold_trim: 1, iron_block: 1, copper_block: 1, bunker_steel: 0.75, chest_gold: 0.95, chest_gold_top: 0.95 };
// ground that nature made has no edges round each block, so fields and beaches flow on
const NATURAL = new Set(['limestone', 'runway', 'cloud', 'sand', 'grass_top', 'grass_side', 'dirt', 'snow', 'snow_side', 'gravel', 'clay', 'sandstone_top', 'ash', 'lava', 'mud', 'stone', 'granite', 'marble', 'basalt', 'basalt_top', 'farmland', 'glacier', 'ice', 'bedrock', 'magma_rock', 'obsidian']);
function catchLight(out, li, name, src, relief, isFlat) {
  const N = S * HD, h = new Float32Array(N * N), painted = !!RELIEF[name], bevel = !isFlat && !name.startsWith('crack') && name !== 'water' && !NATURAL.has(name) && !name.includes('log') && !name.endsWith('leaves'); let mean = 0;
  for (let i = 0; i < N * N; i++) mean += relief[i]; mean /= N * N; let v = 0; for (let i = 0; i < N * N; i++) v += (relief[i] - mean) ** 2; const sd = Math.sqrt(v / (N * N)) || 1, k = painted ? 1 : Math.min(1.2, 0.1 / sd); // even out bumpiness between busy and calm textures
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let hh = (relief[y * N + x] - mean) * k; if (bevel) { const e = Math.min(x, y, N - 1 - x, N - 1 - y); if (e < 3) hh -= 0.16 * (1 - e / 3); } h[y * N + x] = hh; }
  let base = SMOOTH[name]; if (base === undefined) base = name.startsWith('crest_') ? 0.6 : name.endsWith('_ore') ? 0.2 : name.startsWith('cloth_') ? 0.06 : name.includes('log') ? 0.12 : 0.08;
  const ore = name.endsWith('_ore') && name !== 'fossil_ore', shiny = METAL[name] || 0, metalOre = name === 'copper_ore' || name === 'iron_ore' || name === 'sun_ore', wrap = !isFlat, str = painted ? 2.7 : 3.4, M = N - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const xl = wrap ? (x + M) % N : Math.max(0, x - 1), xr = wrap ? (x + 1) % N : Math.min(M, x + 1), yu = wrap ? (y + M) % N : Math.max(0, y - 1), yd = wrap ? (y + 1) % N : Math.min(M, y + 1);
    const dx = (h[y * N + xr] - h[y * N + xl]) * 0.5, dy = (h[yd * N + x] - h[yu * N + x]) * 0.5; let nx = -dx * str, ny = dy * str; const L = Math.hypot(nx, ny, 1); nx /= L; ny /= L;
    const si = (y * N + x) * 4, r = src[si] / 255, g = src[si + 1] / 255, b = src[si + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b); let gl = base * (0.72 + (mx + mn) * 0.28), me = shiny * (mx > 0.3 ? 1 : 0.4);
    if (ore && mx - mn > 0.22 && mx > 0.35) { gl = Math.max(gl, 0.72); if (metalOre) me = 0.8; } // flecks of ore glint
    const di = li * N * N * 4 + ((N - 1 - y) * N + x) * 4; out[di] = Math.round((nx * 0.5 + 0.5) * 255); out[di + 1] = Math.round((ny * 0.5 + 0.5) * 255); out[di + 2] = Math.round(clamp(me, 0, 1) * 255); out[di + 3] = Math.round(clamp(gl, 0, 1) * 255);
  }
}

// ---------- UI icons ----------
const TINT_ICON = { grass: 0x7fc85a, foliage: 0x5fae3e, autumn: 0xe8892e, pine: 0x4a7f55, birch: 0x80b860 };
const iconTex = new Map(); // (the last few textures in full detail: one block often needs the same one three times)
function texCanvas(name, f = 1, tint = null, forceCut = false) {
  const N = S * HD, c = document.createElement('canvas'); c.width = c.height = N;
  const isCut = forceCut || name.includes('leaves') || name === 'tall_grass' || name === 'fern' || name === 'glass' || name === 'lights' || name === 'snowy_pine'; let src = iconTex.get(name); if (!src) { src = finer(TEX_DATA[name], RELIEF[name] || null, name, !forceCut, TEX_INDEX[name] + 5).px; if (iconTex.size > 6) iconTex.clear(); iconTex.set(name, src); }
  const g = c.getContext('2d'), img = g.createImageData(N, N), tr = tint ? hexRgb(tint) : null;
  for (let i = 0; i < N * N; i++) {
    let r = src[i * 4], gg = src[i * 4 + 1], b = src[i * 4 + 2], a = src[i * 4 + 3];
    const tintMask = tr && (isCut || a > 128);
    if (tintMask) { r = r * tr[0] / 255; gg = gg * tr[1] / 255; b = b * tr[2] / 255; }
    img.data[i * 4] = r * f; img.data[i * 4 + 1] = gg * f; img.data[i * 4 + 2] = b * f;
    img.data[i * 4 + 3] = isCut ? a : 255;
  }
  g.putImageData(img, 0, 0); return c;
}
const iconCache = {};
export function blockIcon(id) {
  if (iconCache['b' + id]) return iconCache['b' + id];
  const d = BLOCKS[id], c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const T = (...m) => g.setTransform(...m.map((v) => v * 2)), put = (q) => g.drawImage(q, 0, 0, S, S); T(1, 0, 0, 1, 0, 0);
  const t = d.tex; const top = t.top || t.all, side = t.side || t.all; const tint = d.tint ? TINT_ICON[d.tint] : null;
  if (d.kind === 'cross' || d.kind === 'pane' || d.kind === 'hang') g.drawImage(texCanvas(top, 1, tint, true), 8, 8, 48, 48);
  else if (d.kind === 'flat') { T(1.75, -0.875, 1.75, 0.875, 4, 34); put(texCanvas(top)); }
  else if (d.kind === 'fence') { const q = texCanvas(top, 1), k = texCanvas(top, 0.72); for (const [x, w] of [[8, 11], [45, 11]]) { g.drawImage(q, x, 8, w, 50); g.drawImage(k, x + w - 3, 8, 3, 50); } for (const y of [19, 38]) { g.drawImage(q, 19, y, 26, 8); g.drawImage(k, 19, y + 6, 26, 2); } }
  else { T(1.75, -0.875, 1.75, 0.875, 4, 18); put(texCanvas(top, 1.0, tint)); T(1.75, 0.875, 0, 1.75, 4, 18); put(texCanvas(side, 0.78, tint)); T(1.75, -0.875, 0, 1.75, 32, 32); put(texCanvas(side, 0.6, tint)); }
  return (iconCache['b' + id] = c.toDataURL());
}
export function itemIcon(key) {
  if (key.startsWith('b:')) return blockIcon(+key.slice(2));
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.scale(2, 2); if (hasArmIcon(key)) { armIcon(g, key); return (iconCache[key] = c.toDataURL()); }
  // a glossy solid orb with a star on the front and a little gem on top (no rings)
  const orb = (hi, mid, low, starCol, starEdge, gemCol, seamCol) => {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(33, 57, 16, 4, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createRadialGradient(24, 22, 2, 32, 34, 25); gr.addColorStop(0, hi); gr.addColorStop(0.45, mid); gr.addColorStop(1, low);
    g.fillStyle = gr; g.beginPath(); g.arc(32, 34, 22, 0, Math.PI * 2); g.fill();
    // the thin gold seam where the two halves meet
    g.strokeStyle = seamCol; g.lineWidth = 2.2; g.beginPath(); g.ellipse(32, 35, 22, 6, 0, 0.05, Math.PI - 0.05); g.stroke();
    g.save(); g.translate(33, 25); g.scale(0.78, 0.78); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.2 : 9.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = starCol; g.fill(); g.lineWidth = 1.2; g.strokeStyle = starEdge; g.stroke(); g.restore();
    g.fillStyle = gemCol; g.beginPath(); g.moveTo(32, 6); g.lineTo(37, 12); g.lineTo(32, 17); g.lineTo(27, 12); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(32, 6); g.lineTo(34.5, 10); g.lineTo(32, 12); g.lineTo(29.5, 10); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(24, 24, 6.5, 3.8, -0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(41, 22, 1.8, 0, Math.PI * 2); g.fill();
  };
  const gem = (c1, c2, c3) => { g.fillStyle = c2; g.beginPath(); g.moveTo(32, 6); g.lineTo(52, 26); g.lineTo(40, 58); g.lineTo(24, 58); g.lineTo(12, 26); g.closePath(); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(32, 6); g.lineTo(40, 28); g.lineTo(32, 58); g.lineTo(24, 28); g.closePath(); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(32, 6); g.lineTo(12, 26); g.lineTo(24, 28); g.closePath(); g.fill(); };
  if (key === 'orb') orb('#ffb0a0', '#e8202a', '#7a0810', '#ffd34a', '#a86a10', '#ffe27a', '#ffc84a');
  else if (key === 'prism') orb('#ffb0c8', '#a8124a', '#36041e', '#f4f0ff', '#b8a8d8', '#ffd8ff', '#ece6ff');
  else if (key === 'berry') {
    g.fillStyle = '#3f8f3a'; g.beginPath(); g.ellipse(36, 14, 12, 5, -0.5, 0, Math.PI * 2); g.fill();
    for (const [x, y] of [[24, 36], [40, 40], [32, 26]]) { const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 12); gr.addColorStop(0, '#ffd0e0'); gr.addColorStop(0.3, '#ff4a7a'); gr.addColorStop(1, '#a01040'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); }
  }
  else if (key === 'cobalt') gem('#a8d0ff', '#3f7bff', '#1f3f9a');
  else if (key === 'sunstone') gem('#fff2c0', '#ffb32a', '#c06a10');
  else if (key === 'crystal') gem('#f0e4ff', '#9b6bff', '#5a32b8');
  else if (key === 'coal') { g.fillStyle = '#1c1c22'; g.beginPath(); g.moveTo(14, 40); g.lineTo(22, 16); g.lineTo(44, 12); g.lineTo(54, 34); g.lineTo(40, 54); g.lineTo(20, 52); g.closePath(); g.fill(); g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(22, 16); g.lineTo(44, 12); g.lineTo(34, 30); g.closePath(); g.fill(); }
  else if (key === 'stick') { g.strokeStyle = '#8a6038'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 50); g.lineTo(48, 14); g.stroke(); g.strokeStyle = '#b5834d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 46); g.lineTo(45, 15); g.stroke(); }
  else if (key === 'copper' || key === 'iron') { const [a, b, c] = key === 'copper' ? ['#ffc890', '#d8783a', '#8a4a20'] : ['#f6ecdc', '#c8a888', '#7a5a40']; g.fillStyle = c; g.beginPath(); g.moveTo(12, 42); g.lineTo(20, 18); g.lineTo(42, 12); g.lineTo(54, 30); g.lineTo(46, 52); g.lineTo(22, 54); g.closePath(); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(16, 40); g.lineTo(22, 20); g.lineTo(42, 16); g.lineTo(50, 31); g.lineTo(43, 48); g.lineTo(23, 50); g.closePath(); g.fill(); g.fillStyle = a; g.beginPath(); g.moveTo(22, 20); g.lineTo(42, 16); g.lineTo(34, 30); g.closePath(); g.fill(); }
  else if (key === 'ruby') gem('#ffc0cc', '#e8203a', '#8a0a20');
  else if (key === 'verdite') gem('#c8ffe4', '#22c070', '#0a6a40');
  else if (key === 'amethyst') { for (const [x, h, w2, c] of [[22, 34, 7, '#9a5ae0'], [36, 46, 9, '#b07aff'], [48, 28, 6, '#8a4ad0']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w2, 58); g.lineTo(x - w2 * 0.6, 58 - h * 0.75); g.lineTo(x, 58 - h); g.lineTo(x + w2 * 0.6, 58 - h * 0.75); g.lineTo(x + w2, 58); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x - 2, 58 - h * 0.8, 3, h * 0.5); } }
  else if (key === 'fiber') { g.strokeStyle = '#6ab84a'; g.lineWidth = 3.5; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(18 + i * 5, 56); g.quadraticCurveTo(14 + i * 6, 32, 24 + i * 4, 8 + (i % 2) * 6); g.stroke(); } g.strokeStyle = '#c8a050'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 38); g.lineTo(48, 34); g.stroke(); }
  else if (key === 'star_snack') { g.save(); g.translate(32, 33); g.fillStyle = '#ffd24a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 11 : 25; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = '#ffeea0'; g.beginPath(); g.arc(-5, -5, 6, 0, 6.3); g.fill(); g.fillStyle = '#ff6aa8'; for (const [x, y] of [[6, 4], [-8, 6], [2, -10]]) { g.beginPath(); g.arc(x, y, 2.2, 0, 6.3); g.fill(); } g.restore(); }
  else if (key === 'evo_crystal') { const gr = g.createLinearGradient(14, 8, 50, 58); gr.addColorStop(0, '#ff9ae0'); gr.addColorStop(0.35, '#ffe07a'); gr.addColorStop(0.65, '#7ff6e6'); gr.addColorStop(1, '#9a6aff'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 4); g.lineTo(50, 24); g.lineTo(40, 60); g.lineTo(24, 60); g.lineTo(14, 24); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(32, 4); g.lineTo(38, 26); g.lineTo(32, 56); g.lineTo(26, 26); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  else if (['cure', 'power_potion', 'guard_potion', 'swift_potion', 'golden_revive', 'team_tonic'].includes(key)) {
    const [c1, c2] = { cure: ['#a8fff0', '#18b8a0'], power_potion: ['#ffb0a0', '#e8302a'], guard_potion: ['#b0d0ff', '#2a5ad8'], swift_potion: ['#d8ffa0', '#5ac81a'], golden_revive: ['#fff6c0', '#e0a010'], team_tonic: ['#ffd0f0', '#b02ad8'] }[key];
    g.fillStyle = '#d8eaff'; g.fillRect(26, 6, 12, 12); g.fillStyle = '#8a6038'; g.fillRect(25, 3, 14, 6);
    const gr = g.createLinearGradient(0, 20, 0, 60); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = 'rgba(220,240,255,0.9)'; g.beginPath(); g.moveTo(26, 18); g.lineTo(38, 18); g.lineTo(52, 44); g.quadraticCurveTo(54, 60, 32, 60); g.quadraticCurveTo(10, 60, 12, 44); g.closePath(); g.fill();
    g.fillStyle = gr; g.beginPath(); g.moveTo(22, 30); g.lineTo(42, 30); g.lineTo(49, 45); g.quadraticCurveTo(50, 56, 32, 56); g.quadraticCurveTo(14, 56, 15, 45); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(22, 44, 3, 7, 0.3, 0, Math.PI * 2); g.fill();
    const sym = { cure: '+', power_potion: '▲', guard_potion: '◆', swift_potion: '»', golden_revive: '★', team_tonic: '♥' }[key]; g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText(sym, 32, 50);
  }
  else if (key.startsWith('pick_')) {
    const col = { pick_wood: ['#b5834d', '#8a6038'], pick_stone: ['#a8a8ac', '#6d6d72'], pick_iron: ['#f0e6dc', '#b8a898'], pick_cobalt: ['#7fb4ff', '#2a52c8'], pick_sun: ['#ffe58a', '#e0901a'], pick_ruby: ['#ff8aa0', '#d8203a'] }[key];
    g.strokeStyle = '#7a5230'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 54); g.lineTo(42, 22); g.stroke();
    g.strokeStyle = col[1]; g.lineWidth = 11; g.beginPath(); g.arc(44, 22, 20, Math.PI * 0.72, Math.PI * 1.78); g.stroke(); g.strokeStyle = col[0]; g.lineWidth = 6; g.beginPath(); g.arc(44, 22, 20, Math.PI * 0.76, Math.PI * 1.74); g.stroke();
  }
  else if (key === 'tonic') { g.fillStyle = '#d8eaff'; g.fillRect(26, 6, 12, 10); g.fillStyle = '#8a6038'; g.fillRect(27, 4, 10, 6); const gr = g.createLinearGradient(0, 18, 0, 58); gr.addColorStop(0, '#ff8ac8'); gr.addColorStop(1, '#d81a6a'); g.fillStyle = 'rgba(220,240,255,0.9)'; g.beginPath(); g.arc(32, 40, 18, 0, Math.PI * 2); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(32, 42, 15, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(25, 36, 4, 7, -0.4, 0, Math.PI * 2); g.fill(); }
  else if (key === 'revive') { const gr = g.createRadialGradient(28, 26, 2, 32, 34, 22); gr.addColorStop(0, '#fffbd0'); gr.addColorStop(0.4, '#c8f060'); gr.addColorStop(1, '#3a8a30'); g.fillStyle = gr; g.beginPath(); g.ellipse(32, 36, 15, 20, 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = '#4f9a40'; g.beginPath(); g.ellipse(42, 12, 9, 4, -0.6, 0, Math.PI * 2); g.fill(); }
  else if (key === 'lure') { g.fillStyle = '#e86aa8'; g.beginPath(); g.moveTo(14, 26); g.quadraticCurveTo(32, 64, 50, 26); g.closePath(); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(14, 22, 36, 6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 46); g.bezierCurveTo(22, 38, 26, 30, 32, 36); g.bezierCurveTo(38, 30, 42, 38, 32, 46); g.fill(); }
  else if (key.startsWith('badge_')) {
    const t = key.slice(6); const [col, glyph] = CREST[t] || [0xffd24a, 'star']; const hex = '#' + col.toString(16).padStart(6, '0');
    const gr = g.createLinearGradient(0, 4, 0, 60); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.45, '#ffc83a'); gr.addColorStop(1, '#9a6410');
    const hexPath = (r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); };
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 4; g.shadowOffsetY = 2; hexPath(29); g.fillStyle = gr; g.fill(); g.shadowColor = 'transparent';
    hexPath(22); const gi = g.createRadialGradient(26, 24, 2, 32, 32, 24); gi.addColorStop(0, '#ffffff'); gi.addColorStop(0.35, hex); gi.addColorStop(1, '#' + shade(col, 0.45).toString(16).padStart(6, '0')); g.fillStyle = gi; g.fill();
    g.save(); g.translate(32 - 13, 32 - 13); g.scale(26 / 24, 26 / 24); g.fillStyle = 'rgba(255,255,255,0.95)'; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 3; g.fill(new Path2D(GLYPH[glyph])); g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; hexPath(26); g.stroke();
  }
  else if (key === 'hero_medal') {
    g.fillStyle = '#c8202a'; g.beginPath(); g.moveTo(20, 4); g.lineTo(44, 4); g.lineTo(38, 26); g.lineTo(26, 26); g.closePath(); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(30, 4, 4, 22);
    const gr = g.createRadialGradient(28, 36, 2, 32, 42, 20); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffb02a'); gr.addColorStop(1, '#b8500e'); g.fillStyle = gr; g.beginPath(); g.arc(32, 42, 18, 0, 6.3); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a2 = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4.5 : 10; g.lineTo(32 + Math.cos(a2) * r, 42 + Math.sin(a2) * r); } g.closePath(); g.fill();
  }
  else if (key === 'crown') {
    const gr = g.createLinearGradient(0, 14, 0, 52); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffc83a'); gr.addColorStop(1, '#b07a12'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(10, 48); g.lineTo(8, 20); g.lineTo(22, 32); g.lineTo(32, 12); g.lineTo(42, 32); g.lineTo(56, 20); g.lineTo(54, 48); g.closePath(); g.fill();
    for (const [x, y, c] of [[32, 38, '#4ff0d8'], [19, 41, '#ff5f6d'], [45, 41, '#a07aff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
  }
  else drawNewIcon(g, key);
  return (iconCache[key] = c.toDataURL());
}
// little face portraits for Hera, Maisie, Dora and Tata (HUD and menus)
const DRAGON_ICON = { ember: ['#d8402e', '#8a2018', '#ffd070', '#ff8a4a'], frost: ['#3a90e0', '#1e4a90', '#d8f4ff', '#8ad8ff'], forest: ['#40a850', '#1e6a2a', '#f0e890', '#9ae870'], gold: ['#f0c030', '#b07a18', '#fff4c0', '#ffe080'], star: ['#7040b8', '#3a1e70', '#e0c0ff', '#b080ff'], wild: ['#4e6c76', '#24363e', '#a8c0b4', '#6e8e8c'] };
export function petIcon(id, variant = '') {
  const key = 'pet_' + id + (variant ? '_' + variant : ''); if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const circle = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); };
  if (id === 'hera') {
    g.fillStyle = '#9a6a36'; g.beginPath(); g.ellipse(13, 30, 8, 16, 0.25, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(51, 30, 8, 16, -0.25, 0, 6.3); g.fill();
    circle(32, 32, 21, '#c8904a'); g.fillStyle = '#f2dcb4'; g.beginPath(); g.ellipse(32, 44, 13, 10, 0, 0, 6.3); g.fill();
    circle(24, 28, 3.4, '#1a120c'); circle(40, 28, 3.4, '#1a120c'); circle(25, 27, 1.1, '#fff'); circle(41, 27, 1.1, '#fff');
    g.fillStyle = '#1e1612'; g.beginPath(); g.ellipse(32, 38, 5, 3.6, 0, 0, 6.3); g.fill(); g.fillStyle = '#e86a7a'; g.beginPath(); g.ellipse(32, 49, 3.6, 4.5, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#e03a6a'; g.fillRect(18, 57, 28, 5); circle(32, 61, 3, '#ffd24a');
  } else if (id === 'maisie' || id === 'dora') {
    const C = id === 'maisie' ? ['#a8703e', '#704622', '#f0d8b4', '#6ad86a'] : ['#6a4228', '#4a2c18', '#d8b088', '#f2b42a'];
    g.fillStyle = C[0]; g.beginPath(); g.moveTo(12, 30); g.lineTo(14, 6); g.lineTo(28, 18); g.closePath(); g.fill(); g.beginPath(); g.moveTo(52, 30); g.lineTo(50, 6); g.lineTo(36, 18); g.closePath(); g.fill();
    g.fillStyle = '#f0a0b0'; g.beginPath(); g.moveTo(16, 24); g.lineTo(17, 12); g.lineTo(24, 19); g.closePath(); g.fill(); g.beginPath(); g.moveTo(48, 24); g.lineTo(47, 12); g.lineTo(40, 19); g.closePath(); g.fill();
    circle(32, 36, 21, C[0]); if (id === 'maisie') { g.fillStyle = C[1]; for (const x of [26, 32, 38]) g.fillRect(x - 1.5, 16, 3, 9); }
    g.fillStyle = C[2]; g.beginPath(); g.ellipse(32, 46, 12, 9, 0, 0, 6.3); g.fill();
    g.fillStyle = C[3]; g.beginPath(); g.ellipse(23, 33, 4.5, 5, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(41, 33, 4.5, 5, 0, 0, 6.3); g.fill();
    g.fillStyle = '#1a120c'; g.fillRect(22, 29, 2, 8); g.fillRect(40, 29, 2, 8); circle(32, 42, 2.6, '#e88a9a');
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; for (const s of [-1, 1]) for (const dy of [-2, 2]) { g.beginPath(); g.moveTo(32 + s * 8, 45 + dy * 0.5); g.lineTo(32 + s * 22, 44 + dy * 2); g.stroke(); }
  } else if (id === 'tata') {
    g.fillStyle = '#1e3a8a'; g.fillRect(8, 50, 48, 14); g.fillStyle = '#ffd24a'; g.fillRect(8, 50, 48, 3);
    g.fillStyle = '#e2b48a'; g.fillRect(16, 12, 32, 36); g.fillStyle = '#2a1e16'; g.fillRect(14, 8, 36, 10); g.fillRect(14, 12, 4, 14); g.fillRect(46, 12, 4, 14);
    g.fillRect(16, 34, 32, 16); g.fillRect(14, 26, 4, 14); g.fillRect(46, 26, 4, 14); g.fillStyle = '#e2b48a'; g.fillRect(24, 36, 16, 4);
    g.fillStyle = '#2a2030'; g.fillRect(22, 24, 5, 5); g.fillRect(37, 24, 5, 5); g.fillStyle = '#fff'; g.fillRect(23, 24, 2, 2); g.fillRect(38, 24, 2, 2);
    g.fillStyle = '#c88a70'; g.fillRect(30, 29, 4, 4); g.fillStyle = '#6a4030'; g.fillRect(27, 37, 10, 2);
  } else if (id === 'dragon') {
    if (variant === 'balaur') { // ears, red eyes and fangs
      g.fillStyle = '#7a3050'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 12, 34); g.lineTo(32 + s * 31, 14); g.quadraticCurveTo(32 + s * 27, 26, 32 + s * 31, 32); g.quadraticCurveTo(32 + s * 24, 32, 32 + s * 24, 42); g.closePath(); g.fill(); }
      for (const [k, c0] of [[1, '#2f2740'], [0.62, '#b06a80']]) { g.fillStyle = c0; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * (15 - 8 * k), 24); g.quadraticCurveTo(32 + s * (15 + 1 * k), 24 - 22 * k, 32 + s * (19 + 2 * k), 24 - 23 * k); g.quadraticCurveTo(32 + s * (20 + 5 * k), 14, 32 + s * (15 + 5 * k), 27); g.closePath(); g.fill(); } }
      circle(32, 34, 16, '#2f2740'); g.fillStyle = '#2f2740'; g.beginPath(); g.ellipse(32, 46, 11, 9, 0, 0, 6.3); g.fill(); g.fillStyle = '#6a5478'; g.beginPath(); g.ellipse(32, 50, 8, 5.5, 0, 0, 6.3); g.fill(); g.fillStyle = '#7a3050'; g.beginPath(); g.moveTo(28, 44); g.lineTo(32, 36); g.lineTo(36, 44); g.closePath(); g.fill();
      for (const s of [-1, 1]) { g.save(); g.shadowColor = '#ff4030'; g.shadowBlur = 7; g.fillStyle = '#ff4a34'; g.beginPath(); g.ellipse(32 + s * 8, 32, 4.6, 3.6, s * 0.4, 0, 6.3); g.fill(); g.restore(); circle(32 + s * 8, 32, 1.5, '#2a0a10'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32 + s * 3, 50); g.lineTo(32 + s * 7, 50); g.lineTo(32 + s * 5, 58); g.closePath(); g.fill(); }
      return (iconCache[key] = c.toDataURL());
    }
    const [b, d, l, wg] = DRAGON_ICON[variant] || DRAGON_ICON.ember;
    g.fillStyle = wg; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 10, 30); g.lineTo(32 + s * 31, 10); g.lineTo(32 + s * 27, 26); g.lineTo(32 + s * 30, 34); g.closePath(); g.fill(); }
    g.fillStyle = '#fff2d8'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 9, 16); g.lineTo(32 + s * 16, 3); g.lineTo(32 + s * 15, 17); g.closePath(); g.fill(); }
    circle(32, 30, 18, b); g.fillStyle = b; g.beginPath(); g.ellipse(32, 44, 13, 11, 0, 0, 6.3); g.fill(); g.fillStyle = l; g.beginPath(); g.ellipse(32, 49, 10, 7, 0, 0, 6.3); g.fill();
    circle(24, 27, 5, '#fff'); circle(40, 27, 5, '#fff'); circle(25, 28, 3, '#1a1420'); circle(41, 28, 3, '#1a1420'); circle(26, 26.5, 1.2, '#fff'); circle(42, 26.5, 1.2, '#fff');
    circle(28, 44, 1.8, d); circle(36, 44, 1.8, d); g.fillStyle = d; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(26 + i * 6, 12); g.lineTo(29 + i * 6, 6); g.lineTo(32 + i * 6, 12); g.fill(); }
  } else if (id === 'coin') { /* drawn by itemIcon */ }
  return (iconCache[key] = c.toDataURL());
}
const RUNE_GLYPH = {
  rune_fire: 'M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.6 2.4-5.4.4 1.6 1.3 2.5 2.1 2.9C11.3 8.4 11 6 12 3z',
  rune_frost: 'M11 2h2v5l3-3 1.4 1.4L13 9.8V11h1.2l4.4-4.4L20 8l-3 3h5v2h-5l3 3-1.4 1.4-4.4-4.4H13v1.2l4.4 4.4L16 20l-3-3v5h-2v-5l-3 3-1.4-1.4L11 14.2V13H9.8l-4.4 4.4L4 16l3-3H2v-2h5L4 8l1.4-1.4L9.8 11H11V9.8L6.6 5.4 8 4l3 3z',
  rune_storm: 'M13 2L5 13h6l-2 9 9-12h-6l3-8z',
  rune_heal: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
  rune_swift: 'M4 5l7 7-7 7V5zm8 0l7 7-7 7V5z',
  rune_treasure: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z',
  rune_light: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4.2 5.6l1.4-1.4 2.8 2.8L7 8.4zm11.4 11.4l1.4-1.4 2.8 2.8-1.4 1.4zM4.2 18.4l2.8-2.8 1.4 1.4-2.8 2.8zM15.6 7l2.8-2.8 1.4 1.4L17 8.4z',
  rune_shield: 'M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z',
  rune_calm: 'M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z',
};
const RUNE_HEX = { rune_fire: '#ff6a2a', rune_frost: '#7fe6ff', rune_storm: '#ffe04a', rune_heal: '#6aff8a', rune_swift: '#4ff0d8', rune_treasure: '#ffc83a', rune_light: '#fff6d0', rune_shield: '#a89aff', rune_calm: '#ff8ad8' };
function bottle(g, c1, c2, sym, big) {
  const s = big ? 1.12 : 1; g.save(); g.translate(32, 34); g.scale(s, s); g.translate(-32, -34);
  g.fillStyle = '#d8eaff'; g.fillRect(26, 6, 12, 12); g.fillStyle = big ? '#ffd24a' : '#8a6038'; g.fillRect(25, 3, 14, 6);
  g.fillStyle = 'rgba(220,240,255,0.9)'; g.beginPath(); g.moveTo(26, 18); g.lineTo(38, 18); g.lineTo(52, 44); g.quadraticCurveTo(54, 60, 32, 60); g.quadraticCurveTo(10, 60, 12, 44); g.closePath(); g.fill();
  const gr = g.createLinearGradient(0, 28, 0, 58); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.moveTo(22, 30); g.lineTo(42, 30); g.lineTo(49, 45); g.quadraticCurveTo(50, 56, 32, 56); g.quadraticCurveTo(14, 56, 15, 45); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(21, 44, 3, 7, 0.3, 0, Math.PI * 2); g.fill();
  if (sym) sym(); g.restore();
}
function heart(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.7, y - r * 1.2, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); g.fill(); }
// a rounded rectangle path (older phone browsers lack ctx.roundRect)
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawNewIcon(g, key) {
  const P = (d, x, y, sc, fill) => { g.save(); g.translate(x, y); g.scale(sc, sc); g.fillStyle = fill; g.fill(new Path2D(d)); g.restore(); };
  if (key === 'coin') { const gr = g.createRadialGradient(26, 24, 3, 32, 32, 26); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffc83a'); gr.addColorStop(1, '#b07a12'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 26, 0, 6.3); g.fill(); g.strokeStyle = '#8a5a0a'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 20, 0, 6.3); g.stroke(); P(RUNE_GLYPH.rune_treasure, 20, 20, 1.0, '#a86a0a'); return; }
  if (RUNE_GLYPH[key]) {
    const col = RUNE_HEX[key];
    g.fillStyle = '#3a3448'; g.beginPath(); g.moveTo(16, 6); g.lineTo(48, 6); g.quadraticCurveTo(58, 6, 58, 18); g.lineTo(56, 50); g.quadraticCurveTo(55, 60, 44, 60); g.lineTo(20, 60); g.quadraticCurveTo(9, 60, 8, 50); g.lineTo(6, 18); g.quadraticCurveTo(6, 6, 16, 6); g.fill();
    g.fillStyle = '#5a5270'; g.beginPath(); g.moveTo(16, 9); g.lineTo(48, 9); g.quadraticCurveTo(55, 9, 55, 18); g.lineTo(53, 48); g.quadraticCurveTo(52, 56, 44, 56); g.lineTo(20, 56); g.quadraticCurveTo(12, 56, 11, 48); g.lineTo(9, 18); g.quadraticCurveTo(9, 9, 16, 9); g.fill();
    g.shadowColor = col; g.shadowBlur = 12; P(RUNE_GLYPH[key], 14, 14, 1.5, col); P(RUNE_GLYPH[key], 14, 14, 1.5, col); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(12, 11, 20, 3);
    return;
  }
  if (key === 'health_potion' || key === 'big_health_potion') return bottle(g, '#ff8a9a', '#d8102a', () => { heart(g, 32, 44, 7, '#fff'); if (key === 'big_health_potion') { g.fillStyle = '#ffe680'; for (const [x, y] of [[44, 24], [18, 30]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 2 : 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } } }, key === 'big_health_potion');
  if (key === 'cat_potion') return bottle(g, '#f0b8ff', '#8a3ad8', () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(24, 50); g.lineTo(24, 38); g.lineTo(28, 42); g.lineTo(36, 42); g.lineTo(40, 38); g.lineTo(40, 50); g.quadraticCurveTo(32, 56, 24, 50); g.fill(); g.fillStyle = '#8a3ad8'; g.fillRect(27, 45, 3, 2); g.fillRect(34, 45, 3, 2); });
  if (key === 'dragonfang') {
    g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4); g.shadowColor = '#6ad8ff'; g.shadowBlur = 10;
    const gr = g.createLinearGradient(-6, 0, 6, 0); gr.addColorStop(0, '#f4f8ff'); gr.addColorStop(1, '#8aa8cc'); g.fillStyle = gr; g.beginPath(); g.moveTo(-6, 6); g.lineTo(-6, -20); g.lineTo(0, -30); g.lineTo(6, -20); g.lineTo(6, 6); g.closePath(); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#6ad8ff'; for (let y = -22; y < 4; y += 5) g.fillRect(-1.5, y, 3, 3);
    g.fillStyle = '#ffc83a'; g.beginPath(); g.moveTo(-16, 4); g.quadraticCurveTo(-8, 12, 0, 8); g.quadraticCurveTo(8, 12, 16, 4); g.lineTo(14, 12); g.quadraticCurveTo(0, 16, -14, 12); g.closePath(); g.fill();
    g.fillStyle = '#7a2020'; g.fillRect(-3, 13, 6, 12); g.fillStyle = '#ffc83a'; g.fillRect(-3, 17, 6, 2); g.fillStyle = '#ff3a3a'; g.shadowColor = '#ff3a3a'; g.shadowBlur = 8; g.beginPath(); g.arc(0, 28, 4.5, 0, 6.3); g.fill(); g.shadowBlur = 0; g.restore(); return;
  }
  if (key.startsWith('egg_')) {
    const C = { ember: ['#ffd070', '#d8402e', '#ff8a4a'], frost: ['#d8f4ff', '#3a90e0', '#8ad8ff'], forest: ['#f0e890', '#40a850', '#9ae870'], gold: ['#fff4c0', '#f0c030', '#ffe080'], star: ['#e0c0ff', '#7040b8', '#b080ff'] }[key.slice(4)] || ['#f0e2c8', '#e0603a', '#3a90e0'];
    const gr = g.createRadialGradient(26, 24, 3, 32, 34, 26); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, C[0]);
    g.shadowColor = C[2]; g.shadowBlur = 12; g.fillStyle = gr; g.beginPath(); g.ellipse(32, 34, 19, 25, 0, 0, 6.3); g.fill(); g.shadowBlur = 0;
    for (const [x, y, k] of [[24, 24, 1], [38, 30, 2], [28, 44, 1], [40, 46, 2], [33, 17, 1], [22, 36, 2]]) { g.fillStyle = C[k]; g.beginPath(); g.arc(x, y, 3.2, 0, 6.3); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(25, 24, 4, 7, 0.4, 0, 6.3); g.fill(); return;
  }
  if (key === 'dragon_egg' || key === 'egg') {
    const big = key === 'dragon_egg'; const gr = g.createRadialGradient(26, 24, 3, 32, 34, 26); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, big ? '#e8d4a8' : '#f0e2c8');
    if (big) { g.shadowColor = '#ffd070'; g.shadowBlur = 10; } g.fillStyle = gr; g.beginPath(); g.ellipse(32, 34, big ? 19 : 15, big ? 25 : 20, 0, 0, 6.3); g.fill(); g.shadowBlur = 0;
    if (big) { for (const [x, y, c] of [[24, 24, '#e0603a'], [38, 30, '#3a90e0'], [28, 44, '#50b050'], [40, 46, '#b070e0'], [33, 17, '#e0603a'], [22, 36, '#3a90e0']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 3, 0, 6.3); g.fill(); } }
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(25, 24, 4, 7, 0.4, 0, 6.3); g.fill(); return;
  }
  if (key === 'dragon_scale') {
    const gr = g.createLinearGradient(10, 10, 54, 54); gr.addColorStop(0, '#d8f0e8'); gr.addColorStop(0.5, '#6e9e98'); gr.addColorStop(1, '#2a4a50'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(58, 20, 50, 40); g.quadraticCurveTo(42, 56, 32, 60); g.quadraticCurveTo(22, 56, 14, 40); g.quadraticCurveTo(6, 20, 32, 6); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 12); g.lineTo(32, 52); g.moveTo(20, 26); g.quadraticCurveTo(32, 34, 44, 26); g.moveTo(22, 40); g.quadraticCurveTo(32, 46, 42, 40); g.stroke(); return;
  }
  if (key === 'restore_potion') return bottle(g, '#b8ffd8', '#18b878', () => { g.fillStyle = '#fff'; g.fillRect(29, 38, 6, 16); g.fillRect(24, 43, 16, 6); g.fillStyle = '#ffd24a'; for (const [x, y] of [[44, 24], [18, 28]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 2 : 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } });
  if (key === 'milk') { g.fillStyle = '#e8f0ff'; g.beginPath(); g.moveTo(18, 14); g.lineTo(46, 14); g.lineTo(50, 58); g.lineTo(14, 58); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(18, 22, 28, 30); g.fillStyle = '#3a90e0'; g.fillRect(14, 8, 36, 7); g.fillStyle = '#3a90e0'; g.beginPath(); g.arc(32, 38, 7, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('MILK', 32, 41); return; }
  if (key === 'berry_cake') {
    g.fillStyle = '#f4e0c0'; g.beginPath(); g.ellipse(32, 46, 24, 9, 0, 0, 6.3); g.fill(); g.fillRect(8, 28, 48, 18); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(32, 28, 24, 9, 0, 0, 6.3); g.fill();
    g.fillStyle = '#ff6aa8'; g.fillRect(8, 36, 48, 4); for (const [x, y] of [[20, 26], [32, 23], [44, 27], [27, 31], [39, 31]]) { g.fillStyle = '#4ff0d8'; g.shadowColor = '#4ff0d8'; g.shadowBlur = 6; g.beginPath(); g.arc(x, y, 3.4, 0, 6.3); g.fill(); g.shadowBlur = 0; } return;
  }
  if (key === 'thunderbolt') { g.shadowColor = '#bfe0ff'; g.shadowBlur = 12; g.fillStyle = '#fff6a0'; g.beginPath(); g.moveTo(38, 4); g.lineTo(16, 34); g.lineTo(30, 34); g.lineTo(22, 60); g.lineTo(48, 26); g.lineTo(34, 26); g.lineTo(44, 4); g.closePath(); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#ffc83a'; g.lineWidth = 2; g.stroke(); return; }
  if (key === 'trident') { g.save(); g.translate(32, 32); g.rotate(Math.PI / 4); g.fillStyle = '#ffd24a'; g.fillRect(-2, -12, 4, 42); g.fillStyle = '#3ad8e8'; g.shadowColor = '#3ad8e8'; g.shadowBlur = 8; g.beginPath(); g.moveTo(-12, -12); g.lineTo(-12, -24); g.lineTo(-9, -30); g.lineTo(-7, -18); g.lineTo(-2, -18); g.lineTo(-2, -26); g.lineTo(0, -33); g.lineTo(2, -26); g.lineTo(2, -18); g.lineTo(7, -18); g.lineTo(9, -30); g.lineTo(12, -24); g.lineTo(12, -12); g.closePath(); g.fill(); g.shadowBlur = 0; g.restore(); return; }
  if (key === 'owl_charm') { g.fillStyle = '#c8a060'; g.beginPath(); g.arc(32, 34, 22, 0, 6.3); g.fill(); g.fillStyle = '#e8d0a0'; g.beginPath(); g.ellipse(32, 40, 13, 14, 0, 0, 6.3); g.fill(); g.fillStyle = '#c8a060'; g.beginPath(); g.moveTo(14, 18); g.lineTo(20, 8); g.lineTo(26, 16); g.fill(); g.beginPath(); g.moveTo(50, 18); g.lineTo(44, 8); g.lineTo(38, 16); g.fill(); for (const x of [24, 40]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 28, 7, 0, 6.3); g.fill(); g.fillStyle = '#ffb020'; g.beginPath(); g.arc(x, 28, 4, 0, 6.3); g.fill(); g.fillStyle = '#1a1420'; g.beginPath(); g.arc(x, 28, 2, 0, 6.3); g.fill(); } g.fillStyle = '#ff9a2a'; g.beginPath(); g.moveTo(29, 34); g.lineTo(35, 34); g.lineTo(32, 40); g.fill(); return; }
  if (key === 'winged_sandals') { g.fillStyle = '#c88a40'; g.beginPath(); g.ellipse(30, 48, 22, 8, -0.1, 0, 6.3); g.fill(); g.strokeStyle = '#8a5a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 46); g.lineTo(26, 30); g.moveTo(32, 46); g.lineTo(30, 30); g.stroke(); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(46 + i * 2, 36 - i * 6, 10, 3.5, -0.6 - i * 0.15, 0, 6.3); g.fill(); } return; }
  // ---- Sunsand Egypt
  if (key === 'sun_staff') {
    g.save(); g.translate(32, 32); g.rotate(Math.PI / 4);
    const sg = g.createLinearGradient(-3, 0, 3, 0); sg.addColorStop(0, '#a87010'); sg.addColorStop(0.5, '#ffe27a'); sg.addColorStop(1, '#a87010'); g.fillStyle = sg; g.fillRect(-2.5, -6, 5, 36);
    g.fillStyle = '#2a5ad8'; for (const y of [2, 12, 22]) g.fillRect(-3.5, y, 7, 3);
    g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(-10, -8); g.quadraticCurveTo(-12, -22, 0, -24); g.quadraticCurveTo(12, -22, 10, -8); g.lineTo(6, -8); g.quadraticCurveTo(8, -18, 0, -19); g.quadraticCurveTo(-8, -18, -6, -8); g.closePath(); g.fill();
    g.shadowColor = '#ff8a2a'; g.shadowBlur = 12; const rg = g.createRadialGradient(-2, -17, 1, 0, -15, 8); rg.addColorStop(0, '#fff6c0'); rg.addColorStop(0.5, '#ff8a2a'); rg.addColorStop(1, '#d83a10'); g.fillStyle = rg; g.beginPath(); g.arc(0, -15, 7, 0, 6.3); g.fill(); g.shadowBlur = 0;
    g.restore(); return;
  }
  if (key === 'golden_scarab') {
    const gr = g.createLinearGradient(14, 10, 50, 56); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.5, '#ffc83a'); gr.addColorStop(1, '#a86a10'); g.fillStyle = gr;
    g.beginPath(); g.ellipse(32, 36, 15, 19, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(32, 15, 9, 6, 0, 0, 6.3); g.fill();
    g.strokeStyle = '#8a5a10'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 22); g.lineTo(32, 55); g.moveTo(17, 30); g.lineTo(47, 30); g.stroke();
    g.lineWidth = 3; for (const s of [-1, 1]) for (const y of [28, 38, 48]) { g.beginPath(); g.moveTo(32 + s * 14, y); g.lineTo(32 + s * 22, y + 4 * (y > 34 ? 1 : -1)); g.stroke(); }
    g.fillStyle = '#2a5ad8'; g.beginPath(); g.arc(32, 41, 4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(25, 30, 3, 6, 0.4, 0, 6.3); g.fill(); return;
  }
  if (key === 'gold_bar') {
    const gr = g.createLinearGradient(0, 20, 0, 50); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(1, '#c8861a'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(16, 24); g.lineTo(48, 24); g.lineTo(56, 48); g.lineTo(8, 48); g.closePath(); g.fill(); g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(16, 24); g.lineTo(48, 24); g.lineTo(44, 30); g.lineTo(20, 30); g.closePath(); g.fill();
    g.strokeStyle = '#a86a10'; g.lineWidth = 2; g.strokeRect(22, 35, 20, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(18, 26, 10, 2); return;
  }
  if (key === 'lapis') { const c1 = '#8ab0ff', c2 = '#2a4ab8', c3 = '#10205a'; g.fillStyle = c2; g.beginPath(); g.moveTo(32, 6); g.lineTo(52, 26); g.lineTo(40, 58); g.lineTo(24, 58); g.lineTo(12, 26); g.closePath(); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(32, 6); g.lineTo(40, 28); g.lineTo(32, 58); g.lineTo(24, 28); g.closePath(); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(32, 6); g.lineTo(12, 26); g.lineTo(24, 28); g.closePath(); g.fill(); g.fillStyle = '#ffd24a'; for (const [x, y] of [[26, 30], [36, 40], [30, 46], [38, 26]]) g.fillRect(x, y, 2, 2); return; }
  if (key === 'golden_mask') {
    g.fillStyle = '#2a4ab8'; g.beginPath(); g.moveTo(10, 18); g.quadraticCurveTo(32, 2, 54, 18); g.lineTo(58, 52); g.lineTo(44, 58); g.lineTo(20, 58); g.lineTo(6, 52); g.closePath(); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; for (let y = 22; y <= 52; y += 7) { g.beginPath(); g.moveTo(8, y); g.lineTo(18, y); g.moveTo(46, y); g.lineTo(56, y); g.stroke(); }
    const gr = g.createLinearGradient(20, 10, 44, 58); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.5, '#ffc83a'); gr.addColorStop(1, '#b0700a'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(20, 18); g.quadraticCurveTo(32, 10, 44, 18); g.lineTo(44, 44); g.quadraticCurveTo(32, 58, 20, 44); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.fillRect(23, 27, 7, 4); g.fillRect(34, 27, 7, 4); g.fillStyle = '#1a1420'; g.fillRect(25, 27, 3, 4); g.fillRect(36, 27, 3, 4); g.fillRect(22, 26, 9, 1); g.fillRect(33, 26, 9, 1);
    g.fillStyle = '#c8861a'; g.fillRect(30, 32, 4, 6); g.fillStyle = '#b05a2a'; g.fillRect(28, 42, 8, 2); g.fillStyle = '#2a4ab8'; g.fillRect(30, 50, 4, 8); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(32, 14, 3, 0, 6.3); g.fill(); return;
  }
  if (key === 'dates') {
    g.strokeStyle = '#c8a050'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 20); g.stroke();
    for (const [x, y] of [[24, 26], [40, 26], [32, 30], [20, 38], [44, 38], [28, 42], [38, 44], [32, 52], [22, 50], [42, 52]]) { const gr = g.createRadialGradient(x - 2, y - 3, 1, x, y, 7); gr.addColorStop(0, '#e89a4a'); gr.addColorStop(0.6, '#a8501a'); gr.addColorStop(1, '#5a2a0a'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, 5, 7, 0, 0, 6.3); g.fill(); }
    return;
  }
  if (key === 'ankh') {
    g.shadowColor = '#ffd24a'; g.shadowBlur = 8; g.strokeStyle = '#ffc83a'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(32, 18, 9, 12, 0, 0, 6.3); g.stroke(); g.beginPath(); g.moveTo(14, 34); g.lineTo(50, 34); g.moveTo(32, 30); g.lineTo(32, 58); g.stroke(); g.shadowBlur = 0;
    g.strokeStyle = '#fff6c0'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 36); g.lineTo(30, 54); g.stroke(); return;
  }
  if (key === 'cat_charm') {
    g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(32, 36, 23, 0, 6.3); g.fill(); g.fillStyle = '#2a2630';
    g.beginPath(); g.moveTo(20, 30); g.lineTo(18, 14); g.lineTo(28, 24); g.lineTo(36, 24); g.lineTo(46, 14); g.lineTo(44, 30); g.quadraticCurveTo(46, 50, 32, 52); g.quadraticCurveTo(18, 50, 20, 30); g.fill();
    g.fillStyle = '#6aff8a'; g.beginPath(); g.ellipse(26, 34, 4, 3, 0, 0, 6.3); g.ellipse(38, 34, 4, 3, 0, 0, 6.3); g.fill(); g.fillStyle = '#1a1420'; g.fillRect(25, 31, 2, 6); g.fillRect(37, 31, 2, 6);
    g.fillStyle = '#ff8aa0'; g.beginPath(); g.moveTo(30, 41); g.lineTo(34, 41); g.lineTo(32, 44); g.fill(); g.fillStyle = '#ffd24a'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('9', 32, 62); return;
  }
  if (key === 'thoth_scroll') {
    g.fillStyle = '#f4e8c8'; g.fillRect(12, 16, 40, 34); g.fillStyle = '#c8a870'; g.fillRect(8, 12, 8, 42); g.fillRect(48, 12, 8, 42); g.fillStyle = '#8a6a3a'; g.fillRect(10, 10, 4, 46); g.fillRect(50, 10, 4, 46);
    g.fillStyle = '#3a2a1a'; for (const [x, y] of [[20, 22], [28, 22], [36, 22], [20, 32], [32, 32], [40, 32], [24, 42], [36, 42]]) g.fillRect(x, y, 5, 4); g.fillStyle = '#2a5ad8'; g.fillRect(28, 32, 3, 4); g.fillStyle = '#d83a2a'; g.fillRect(44, 22, 3, 4); return;
  }
  if (key === 'sun_disc') {
    g.shadowColor = '#ff9a2a'; g.shadowBlur = 16; const gr = g.createRadialGradient(28, 26, 2, 32, 32, 22); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.45, '#ff9a2a'); gr.addColorStop(1, '#d8401a'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 20, 0, 6.3); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 21, 0, 6.3); g.stroke(); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(28, 56); g.quadraticCurveTo(32, 46, 36, 56); g.lineTo(34, 62); g.lineTo(30, 62); g.closePath(); g.fill(); return;
  }
  if (key === 'pharaoh_crown') {
    g.fillStyle = '#2a4ab8'; g.beginPath(); g.moveTo(14, 56); g.lineTo(18, 18); g.quadraticCurveTo(32, 6, 46, 18); g.lineTo(50, 56); g.closePath(); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; for (let y = 24; y <= 50; y += 7) { g.beginPath(); g.moveTo(16, y); g.lineTo(48, y); g.stroke(); }
    g.fillStyle = '#ffd24a'; g.fillRect(14, 50, 36, 6); g.fillStyle = '#ff5a2a'; g.beginPath(); g.arc(32, 22, 4, 0, 6.3); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(31, 10, 2, 8); return;
  }
  // ---- boats and fishing
  const fishShape = (body, belly, fin, deco) => {
    g.fillStyle = fin; g.beginPath(); g.moveTo(14, 32); g.lineTo(3, 20); g.lineTo(6, 32); g.lineTo(3, 44); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(28, 21); g.quadraticCurveTo(34, 10, 42, 19); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, 18, 0, 46); gr.addColorStop(0, body); gr.addColorStop(0.62, body); gr.addColorStop(1, belly);
    g.fillStyle = gr; g.beginPath(); g.ellipse(33, 32, 21, 12.5, 0, 0, Math.PI * 2); g.fill();
    if (deco) deco();
    g.fillStyle = fin; g.beginPath(); g.moveTo(30, 36); g.quadraticCurveTo(36, 46, 40, 38); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(45, 28, 4.2, 0, 6.3); g.fill(); g.fillStyle = '#18121c'; g.beginPath(); g.arc(46, 28, 2.4, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(46.8, 27, 0.9, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.5; g.beginPath(); g.arc(40, 32, 7, -0.9, 0.9); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(31, 25, 9, 2.6, -0.15, 0, 6.3); g.fill();
  };
  if (key === 'fish') { fishShape('#8fb8d8', '#eef6fa', '#5a86b0', () => { g.fillStyle = 'rgba(70,110,160,.35)'; for (const x of [22, 28, 34]) { g.beginPath(); g.ellipse(x, 30, 1.8, 7, 0, 0, 6.3); g.fill(); } }); return; }
  if (key === 'salmon') { fishShape('#f08a7a', '#ffe0d4', '#c85a50', () => { g.fillStyle = '#b84a44'; for (const [x, y] of [[22, 26], [28, 24], [34, 25], [25, 30], [31, 29]]) { g.beginPath(); g.arc(x, y, 1.4, 0, 6.3); g.fill(); } }); return; }
  if (key === 'golden_fish') { g.shadowColor = '#ffd24a'; g.shadowBlur = 10; fishShape('#ffd24a', '#fff2b0', '#e0a010', () => { g.fillStyle = 'rgba(255,255,255,.5)'; for (const x of [21, 27, 33]) { g.beginPath(); g.ellipse(x, 31, 1.6, 7, 0, 0, 6.3); g.fill(); } }); g.shadowBlur = 0; g.fillStyle = '#fff'; for (const [x, y, r] of [[52, 12, 3], [12, 50, 2.4], [56, 46, 1.8]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } return; }
  if (key === 'tropical_fish') { fishShape('#3ab8ff', '#e8fbff', '#ff5a8a', () => { g.save(); g.beginPath(); g.ellipse(33, 32, 21, 12.5, 0, 0, Math.PI * 2); g.clip(); for (const [x, c] of [[18, '#ffd24a'], [25, '#ff7a3a'], [32, '#ff5a8a'], [39, '#9a6aff']]) { g.fillStyle = c; g.fillRect(x, 18, 4, 30); } g.restore(); }); return; }
  if (key === 'cooked_fish') { g.fillStyle = '#f4f0ea'; g.beginPath(); g.ellipse(32, 46, 27, 9, 0, 0, 6.3); g.fill(); g.fillStyle = '#d8d0c4'; g.beginPath(); g.ellipse(32, 47, 21, 6, 0, 0, 6.3); g.fill(); g.save(); g.translate(0, -4); fishShape('#c87a3a', '#e8a860', '#9a5a2a', () => { g.strokeStyle = '#6a3a1a'; g.lineWidth = 2.4; for (const x of [20, 28, 36]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 6, 42); g.stroke(); } }); g.restore(); g.fillStyle = '#5ac84a'; g.beginPath(); g.ellipse(50, 44, 5, 2.4, 0.5, 0, 6.3); g.fill(); return; }
  if (key === 'pufferfish') {
    g.fillStyle = '#d8a020'; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; g.beginPath(); g.moveTo(32 + Math.cos(a - 0.12) * 18, 33 + Math.sin(a - 0.12) * 18); g.lineTo(32 + Math.cos(a) * 27, 33 + Math.sin(a) * 27); g.lineTo(32 + Math.cos(a + 0.12) * 18, 33 + Math.sin(a + 0.12) * 18); g.fill(); }
    const gr = g.createRadialGradient(27, 26, 3, 32, 33, 21); gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.6, '#ffd24a'); gr.addColorStop(1, '#e0a020'); g.fillStyle = gr; g.beginPath(); g.arc(32, 33, 20, 0, 6.3); g.fill();
    g.fillStyle = '#fff4dc'; g.beginPath(); g.ellipse(32, 42, 13, 8, 0, 0, 6.3); g.fill(); g.fillStyle = '#c8701a'; for (const [x, y] of [[22, 22], [30, 18], [40, 22], [44, 30]]) { g.beginPath(); g.arc(x, y, 2, 0, 6.3); g.fill(); }
    for (const x of [24, 40]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 31, 5, 0, 6.3); g.fill(); g.fillStyle = '#18121c'; g.beginPath(); g.arc(x + 1, 31, 3, 0, 6.3); g.fill(); }
    g.fillStyle = '#ff7a8a'; g.beginPath(); g.ellipse(32, 40, 4, 3, 0, 0, 6.3); g.fill(); return;
  }
  if (key === 'fishing_rod') {
    g.strokeStyle = '#3a2a1c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 58); g.lineTo(52, 8); g.stroke();
    g.strokeStyle = '#a86a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 58); g.lineTo(22, 44); g.stroke();
    g.fillStyle = '#c8ccd4'; g.beginPath(); g.arc(19, 44, 6, 0, 6.3); g.fill(); g.fillStyle = '#6a7080'; g.beginPath(); g.arc(19, 44, 2.4, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(52, 8); g.quadraticCurveTo(60, 30, 50, 46); g.stroke();
    g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(50, 49, 5, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(50, 49, 5, 0, Math.PI); g.fill(); return;
  }
  if (key === 'old_boot') {
    g.fillStyle = '#6a4a2e'; g.beginPath(); g.moveTo(16, 8); g.lineTo(34, 8); g.lineTo(34, 36); g.lineTo(54, 42); g.quadraticCurveTo(58, 52, 50, 54); g.lineTo(14, 54); g.closePath(); g.fill();
    g.fillStyle = '#4a321e'; g.fillRect(12, 52, 44, 6); g.fillStyle = '#8a6a48'; g.fillRect(16, 8, 18, 5);
    g.strokeStyle = '#d8c8a0'; g.lineWidth = 1.6; for (let y = 18; y <= 32; y += 5) { g.beginPath(); g.moveTo(22, y); g.lineTo(30, y + 2); g.stroke(); }
    g.strokeStyle = '#3aa850'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 10); g.quadraticCurveTo(18, 2, 26, -2); g.moveTo(28, 10); g.quadraticCurveTo(36, 4, 32, -2); g.stroke(); return;
  }
  if (key === 'golden_whistle') { g.save(); g.translate(32, 34); g.rotate(-0.35); const gr = g.createLinearGradient(0, -18, 0, 18); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.45, '#f0be3c'); gr.addColorStop(1, '#a86a14'); g.fillStyle = gr; g.beginPath(); g.arc(-8, 5, 15, 0, 6.3); g.fill(); rrect(g, -9, -10, 36, 13, 3); g.fill(); g.fillStyle = '#5a3a0c'; g.fillRect(2, -10, 7, 6); g.beginPath(); g.arc(-8, 5, 5.5, 0, 6.3); g.fill(); g.fillStyle = '#c8502a'; g.beginPath(); g.arc(-8, 5, 3.4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(11, -8, 14, 2.4); g.strokeStyle = '#d8402a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, 3); g.quadraticCurveTo(-32, -14, -18, -24); g.stroke(); g.restore(); return; }
  if (key === 'message_bottle') {
    g.save(); g.translate(32, 32); g.rotate(-0.6); g.fillStyle = 'rgba(160,220,200,.55)'; rrect(g, -11, -14, 22, 36, 8); g.fill(); g.fillRect(-5, -24, 10, 12);
    g.fillStyle = '#a8784a'; g.fillRect(-5, -29, 10, 7); g.fillStyle = '#f4e8c8'; g.fillRect(-6, -8, 12, 22); g.strokeStyle = '#c8a878'; g.lineWidth = 1.2; for (let y = -4; y <= 10; y += 4) { g.beginPath(); g.moveTo(-4, y); g.lineTo(4, y); g.stroke(); }
    g.strokeStyle = '#d8402a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, 3); g.lineTo(6, 3); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-8, -10, 3, 24); g.restore(); return;
  }
  if (key === 'mega_nuke') {
    g.save(); g.translate(32, 33); g.rotate(-0.7);
    g.fillStyle = '#3a3a44'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 7, 14); g.lineTo(s * 15, 24); g.lineTo(s * 7, 22); g.closePath(); g.fill(); }
    const gr = g.createLinearGradient(-8, 0, 8, 0); gr.addColorStop(0, '#d8dce4'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#b8bcc8'); g.fillStyle = gr; rrect(g, -8, -16, 16, 38, 4); g.fill();
    g.fillStyle = '#e8303a'; g.beginPath(); g.moveTo(-8, -15); g.quadraticCurveTo(0, -32, 8, -15); g.closePath(); g.fill();
    g.fillStyle = '#ffd24a'; g.fillRect(-8, -2, 16, 12); g.fillStyle = '#1a1a22'; g.beginPath(); g.arc(0, 4, 1.6, 0, 6.3); g.fill();
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * (Math.PI * 2 / 3); g.beginPath(); g.moveTo(0, 4); g.arc(0, 4, 5.2, a - 0.5, a + 0.5); g.closePath(); g.fill(); }
    g.fillStyle = '#ffb43a'; g.beginPath(); g.moveTo(-5, 22); g.lineTo(0, 31); g.lineTo(5, 22); g.closePath(); g.fill(); g.restore(); return;
  }
  if (key === 'kit_bunker') {
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(32, 32, 30, 0, 6.3); g.fill();
    g.fillStyle = '#6aa84a'; g.fillRect(4, 26, 56, 6); g.fillStyle = '#7a5a3a'; g.fillRect(4, 32, 56, 28);
    g.fillStyle = '#5a6068'; rrect(g, 12, 38, 40, 18, 2); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(16, 42, 32, 10); g.fillStyle = '#3a3a44'; for (let x = 18; x < 48; x += 8) g.fillRect(x, 42, 4, 10);
    g.fillStyle = '#5a6068'; g.fillRect(24, 14, 16, 12); g.fillStyle = '#ffd24a'; g.fillRect(24, 14, 16, 3); g.fillStyle = '#1a1a22'; g.fillRect(28, 19, 8, 7); return;
  }
  if (key === 'kit_castle') {
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(32, 32, 30, 0, 6.3); g.fill();
    g.fillStyle = '#a8a8b4'; g.fillRect(12, 30, 40, 28); for (const x of [6, 46]) { g.fillRect(x, 18, 12, 40); for (let k = 0; k < 3; k++) g.fillRect(x + k * 4.5, 13, 3, 6); }
    for (let k = 0; k < 4; k++) g.fillRect(18 + k * 8, 25, 5, 6); g.fillStyle = '#5a3a24'; g.beginPath(); g.arc(32, 50, 7, Math.PI, 0); g.fill(); g.fillRect(25, 50, 14, 8);
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 25); g.lineTo(32, 4); g.stroke(); g.fillStyle = '#e8303a'; g.beginPath(); g.moveTo(32, 4); g.lineTo(46, 8); g.lineTo(32, 12); g.closePath(); g.fill();
    g.fillStyle = '#2a3a5a'; g.fillRect(9, 26, 6, 7); g.fillRect(49, 26, 6, 7); return;
  }
  // ---- Dino Island
  if (key === 'fossil') {
    g.save(); g.translate(32, 32); g.rotate(-0.6); g.fillStyle = '#e8dcc0'; g.strokeStyle = '#8a7a5a'; g.lineWidth = 2;
    g.beginPath(); g.rect(-16, -5, 32, 10); for (const [x, y] of [[-18, -7], [-18, 7], [18, -7], [18, 7]]) { g.moveTo(x + 7, y); g.arc(x, y, 7, 0, 6.3); } g.fill(); g.stroke();
    g.fillStyle = '#c8b890'; g.fillRect(-12, -2, 24, 3); g.restore(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(20, 22, 4, 2, -0.6, 0, 6.3); g.fill(); return;
  }
  if (key === 'amber') {
    g.shadowColor = '#ffb43a'; g.shadowBlur = 12; const gr = g.createRadialGradient(26, 24, 2, 32, 34, 24); gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.5, '#ffb43a'); gr.addColorStop(1, '#b05a10'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(54, 24, 50, 42); g.quadraticCurveTo(44, 58, 32, 58); g.quadraticCurveTo(20, 58, 14, 42); g.quadraticCurveTo(10, 24, 32, 6); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(90,50,10,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(27, 44); g.lineTo(37, 32); g.moveTo(32, 38); g.lineTo(28, 34); g.moveTo(34, 35); g.lineTo(39, 38); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(24, 26, 3, 7, 0.4, 0, 6.3); g.fill(); return;
  }
  if (key === 'dino_egg') {
    const gr = g.createRadialGradient(26, 22, 3, 32, 34, 26); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.6, '#e8dcc0'); gr.addColorStop(1, '#b8a888'); g.fillStyle = gr;
    g.beginPath(); g.ellipse(32, 35, 18, 24, 0, 0, 6.3); g.fill();
    g.fillStyle = '#5aa86a'; for (const [x, y, r] of [[25, 24, 3.5], [38, 30, 4.5], [29, 41, 3], [40, 46, 3.2], [22, 37, 2.5], [33, 16, 2.2]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.ellipse(24, 22, 4, 7, 0.3, 0, 6.3); g.fill(); return;
  }
  if (key === 'hot_cocoa') {
    g.fillStyle = 'rgba(255,255,255,.5)'; for (const x of [24, 34]) { g.beginPath(); g.moveTo(x, 18); g.quadraticCurveTo(x - 5, 11, x, 6); g.quadraticCurveTo(x + 5, 1, x + 1, -2); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(); }
    g.fillStyle = '#d83a3a'; rrect(g, 12, 20, 34, 36, 6); g.fill(); g.strokeStyle = '#d83a3a'; g.lineWidth = 5; g.beginPath(); g.arc(48, 36, 8, -1.3, 1.3); g.stroke();
    g.fillStyle = '#ffffff'; for (let x = 15; x <= 41; x += 8) g.fillRect(x, 30, 4, 4); g.fillStyle = '#6a3a20'; g.beginPath(); g.ellipse(29, 21, 16, 4, 0, 0, 6.3); g.fill();
    g.fillStyle = '#fff6f0'; for (const [x, y] of [[23, 19], [31, 18], [36, 21]]) g.fillRect(x, y, 6, 5); return;
  }
  if (key === 'kit_igloo') {
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(32, 32, 30, 0, 6.3); g.fill();
    g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(30, 48, 24, Math.PI, 0); g.fill(); g.fillRect(44, 38, 16, 10); g.strokeStyle = '#b8cce0'; g.lineWidth = 1.6;
    for (const y of [32, 40]) { g.beginPath(); g.moveTo(8, y); g.lineTo(52, y); g.stroke(); } for (const [x, y0, y1] of [[18, 32, 40], [30, 24, 32], [42, 32, 40], [24, 40, 48], [38, 40, 48]]) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); }
    g.fillStyle = '#2a3a5a'; g.beginPath(); g.arc(54, 48, 6, Math.PI, 0); g.fill(); g.fillStyle = '#9ad8ff'; g.fillRect(26, 34, 7, 5); return;
  }
  if (key === 'starfish') {
    g.fillStyle = '#ff7a9a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 26; g.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = '#ffd0dc'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; for (const r of [8, 14, 19]) { g.beginPath(); g.arc(32 + Math.cos(a) * r, 34 + Math.sin(a) * r, 1.8, 0, 6.3); g.fill(); } } return;
  }
  if (key === 'pearl') {
    g.fillStyle = '#e8d8c8'; g.beginPath(); g.ellipse(32, 46, 24, 9, 0, 0, 6.3); g.fill(); g.fillStyle = '#c8b0a0'; g.beginPath(); g.ellipse(32, 46, 18, 5, 0, 0, 6.3); g.fill();
    g.shadowColor = '#ffffff'; g.shadowBlur = 10; const gr = g.createRadialGradient(27, 31, 2, 32, 36, 13); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#f4eef8'); gr.addColorStop(1, '#c8c0d8'); g.fillStyle = gr; g.beginPath(); g.arc(32, 36, 12, 0, 6.3); g.fill(); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(28, 31, 3, 2, -0.5, 0, 6.3); g.fill(); return;
  }
  if (key === 'seashell') {
    const gr = g.createLinearGradient(0, 10, 0, 56); gr.addColorStop(0, '#fff2ea'); gr.addColorStop(1, '#f6a890'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(32, 54); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; g.quadraticCurveTo(32 + Math.cos(a - 0.2) * 30, 52 + Math.sin(a - 0.2) * 44, 32 + Math.cos(a) * 26, 52 + Math.sin(a) * 40); } g.closePath(); g.fill();
    g.strokeStyle = '#e08a72'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { const a = Math.PI + (i / 8) * Math.PI; g.beginPath(); g.moveTo(32, 54); g.lineTo(32 + Math.cos(a) * 25, 52 + Math.sin(a) * 38); g.stroke(); }
    g.fillStyle = '#f0a08a'; g.fillRect(24, 52, 16, 6); return;
  }
  if (key === 'boat') {
    g.fillStyle = '#7fd0ff'; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(32, 52, 30, 6, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#f6f6fa'; g.beginPath(); g.moveTo(4, 34); g.lineTo(60, 34); g.quadraticCurveTo(58, 46, 46, 50); g.lineTo(12, 50); g.closePath(); g.fill();
    g.fillStyle = '#e8303a'; g.beginPath(); g.moveTo(5, 38); g.lineTo(59, 38); g.lineTo(57, 42); g.lineTo(7, 42); g.closePath(); g.fill();
    g.fillStyle = '#2a6ad8'; g.fillRect(10, 30, 40, 4); g.fillStyle = 'rgba(160,220,255,.85)'; g.beginPath(); g.moveTo(34, 30); g.lineTo(40, 20); g.lineTo(46, 20); g.lineTo(44, 30); g.closePath(); g.fill();
    g.fillStyle = '#3a3a44'; g.fillRect(2, 26, 6, 16); g.fillStyle = '#ffd24a'; g.fillRect(14, 26, 10, 5); g.fillStyle = '#fff'; for (const x of [8, 16, 50]) { g.beginPath(); g.arc(x, 54, 2.2, 0, 6.3); g.fill(); } return;
  }
  if (key === 'jetski') {
    g.fillStyle = '#7fd0ff'; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(32, 52, 28, 5, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#ffd024'; g.beginPath(); g.moveTo(6, 38); g.lineTo(58, 36); g.quadraticCurveTo(56, 46, 46, 48); g.lineTo(10, 48); g.closePath(); g.fill();
    g.fillStyle = '#18b8c8'; g.beginPath(); g.moveTo(8, 42); g.lineTo(58, 40); g.lineTo(54, 45); g.lineTo(10, 46); g.closePath(); g.fill();
    g.fillStyle = '#26262e'; rrect(g, 14, 30, 22, 8, 4); g.fill(); g.fillStyle = '#ffd024'; g.beginPath(); g.moveTo(36, 38); g.lineTo(44, 26); g.lineTo(52, 30); g.lineTo(50, 38); g.closePath(); g.fill();
    g.strokeStyle = '#26262e'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 22); g.lineTo(52, 22); g.stroke(); g.beginPath(); g.moveTo(46, 22); g.lineTo(46, 28); g.stroke();
    g.fillStyle = '#fff'; for (const [x, y] of [[4, 44], [8, 50], [2, 50]]) { g.beginPath(); g.arc(x, y, 2.4, 0, 6.3); g.fill(); } return;
  }
  if (key === 'laurel') { g.strokeStyle = '#3aa850'; g.lineWidth = 3; g.beginPath(); g.arc(32, 34, 20, Math.PI * 0.75, Math.PI * 2.25); g.stroke(); g.fillStyle = '#5ad86a'; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.8 + i * Math.PI * 0.18; g.beginPath(); g.ellipse(32 + Math.cos(a) * 20, 34 + Math.sin(a) * 20, 6, 3, a + 1.2, 0, 6.3); g.fill(); } g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(32, 14, 4, 0, 6.3); g.fill(); return; }
  if (key.startsWith('armor_') || key === 'sky_suit') {
    const A = { armor_copper: ['#f0a060', '#c8682a', '#7a3a14', '#ffd8a8'], armor_iron: ['#f2f4f8', '#b8bec8', '#6a7280', '#ffffff'], armor_ruby: ['#ff6a78', '#d02838', '#6a0a16', '#ffd24a'], armor_dragon: ['#7aaab4', '#4e7c86', '#1e3038', '#ffb84a'], sky_suit: ['#eef2f6', '#b4bcc8', '#4a5868', '#4ff0e0'] }[key];
    const gr = g.createLinearGradient(14, 10, 50, 58); gr.addColorStop(0, A[0]); gr.addColorStop(0.5, A[1]); gr.addColorStop(1, A[2]);
    if (key === 'sky_suit') {
      // a rounded flight helmet with a glowing visor
      g.fillStyle = gr; g.beginPath(); g.moveTo(10, 40); g.quadraticCurveTo(8, 8, 32, 6); g.quadraticCurveTo(56, 8, 54, 40); g.lineTo(50, 54); g.lineTo(14, 54); g.closePath(); g.fill();
      g.fillStyle = '#2a3444'; g.beginPath(); g.moveTo(14, 26); g.lineTo(50, 26); g.lineTo(48, 38); g.lineTo(16, 38); g.closePath(); g.fill();
      g.shadowColor = A[3]; g.shadowBlur = 10; g.fillStyle = A[3]; g.fillRect(18, 29, 28, 6); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(20, 30, 8, 2);
      g.fillStyle = A[2]; g.fillRect(28, 44, 8, 3); g.fillRect(28, 49, 8, 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(22, 15, 7, 3, -0.5, 0, 6.3); g.fill(); return;
    }
    // a chest plate with shoulder guards and a trim line
    g.fillStyle = gr; g.beginPath(); g.moveTo(6, 16); g.lineTo(22, 8); g.quadraticCurveTo(32, 16, 42, 8); g.lineTo(58, 16); g.lineTo(54, 30); g.lineTo(48, 28); g.lineTo(46, 56); g.lineTo(18, 56); g.lineTo(16, 28); g.lineTo(10, 30); g.closePath(); g.fill();
    g.strokeStyle = A[2]; g.lineWidth = 2; g.stroke(); g.strokeStyle = A[3]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(32, 18); g.lineTo(32, 54); g.moveTo(18, 44); g.lineTo(46, 44); g.stroke();
    if (key === 'armor_ruby' || key === 'armor_dragon') { g.fillStyle = key === 'armor_ruby' ? '#ff9aa8' : '#ff7a3a'; g.shadowColor = g.fillStyle; g.shadowBlur = 8; g.beginPath(); g.moveTo(32, 24); g.lineTo(37, 30); g.lineTo(32, 36); g.lineTo(27, 30); g.closePath(); g.fill(); g.shadowBlur = 0; }
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(22, 22, 5, 2.5, -0.5, 0, 6.3); g.fill(); return;
  }
  if (key.startsWith('kit_')) {
    const K = { kit_cabin: ['#c8904a', '#8a5a2a', '#9ad8ff'], kit_cottage: ['#a8a8b0', '#6a4a3a', '#9ad8ff'], kit_longhouse: ['#7a5030', '#d8b060', '#ffd24a'], kit_kennel: ['#d8a868', '#e8403a', '#3a2a20'], kit_cathouse: ['#f0b8d8', '#a05ad8', '#3a2a20'], kit_roost: ['#7a5030', '#d8b060', '#ff7a3a'], kit_garden: ['#c8904a', '#5ab83a', '#ff6aa8'] }[key] || ['#c8904a', '#8a5a2a', '#9ad8ff'];
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(32, 32, 30, 0, 6.3); g.fill();
    if (key === 'kit_garden') { g.fillStyle = K[1]; g.fillRect(6, 44, 52, 12); g.fillStyle = K[0]; for (let x = 8; x <= 54; x += 9) g.fillRect(x, 26, 5, 22); g.fillRect(6, 30, 52, 4); g.fillRect(6, 40, 52, 4); g.fillStyle = K[2]; for (const x of [18, 32, 46]) { g.beginPath(); g.arc(x, 46, 4, 0, 6.3); g.fill(); } return; }
    if (key === 'kit_roost') { g.fillStyle = K[0]; g.fillRect(10, 26, 6, 30); g.fillRect(48, 26, 6, 30); g.fillStyle = K[1]; g.beginPath(); g.moveTo(4, 28); g.lineTo(32, 8); g.lineTo(60, 28); g.closePath(); g.fill(); g.fillStyle = '#c8a050'; g.beginPath(); g.ellipse(32, 52, 18, 6, 0, 0, 6.3); g.fill(); g.fillStyle = K[2]; g.beginPath(); g.ellipse(32, 46, 6, 8, 0, 0, 6.3); g.fill(); return; }
    if (key === 'kit_bridge') {
      g.fillStyle = '#4ab8ff'; g.globalAlpha = 0.7; g.fillRect(4, 44, 56, 14); g.globalAlpha = 1; g.fillStyle = '#7a6a5a'; g.fillRect(2, 36, 10, 22); g.fillRect(52, 36, 10, 22);
      g.fillStyle = '#c8904a'; g.beginPath(); g.moveTo(4, 36); g.quadraticCurveTo(32, 22, 60, 36); g.lineTo(60, 41); g.quadraticCurveTo(32, 28, 4, 41); g.closePath(); g.fill();
      g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.4; for (let x = 10; x <= 54; x += 7) { const y = 36 - Math.sin((x - 4) / 56 * Math.PI) * 11; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 9); g.stroke(); }
      g.beginPath(); g.moveTo(8, 27); g.quadraticCurveTo(32, 11, 56, 27); g.stroke(); return;
    }
    if (key === 'kit_treehouse') {
      g.fillStyle = '#7a5030'; g.fillRect(28, 30, 9, 28); g.fillStyle = '#5a3a20'; g.fillRect(24, 54, 17, 4);
      g.fillStyle = '#3aa850'; g.beginPath(); g.arc(32, 16, 17, 0, 6.3); g.fill(); g.fillStyle = '#4ac860'; g.beginPath(); g.arc(22, 20, 10, 0, 6.3); g.arc(43, 20, 10, 0, 6.3); g.fill();
      g.fillStyle = '#c8904a'; g.fillRect(14, 28, 36, 13); g.fillStyle = '#8a5a2a'; g.fillRect(10, 40, 44, 4); g.fillStyle = '#9ad8ff'; g.fillRect(19, 31, 7, 6); g.fillRect(38, 31, 7, 6); g.fillStyle = '#5a3a20'; g.fillRect(29, 32, 6, 8);
      g.strokeStyle = '#8a5a2a'; g.lineWidth = 2; for (const y of [46, 51]) { g.beginPath(); g.moveTo(40, y); g.lineTo(46, y); g.stroke(); } g.beginPath(); g.moveTo(40, 44); g.lineTo(40, 58); g.moveTo(46, 44); g.lineTo(46, 58); g.stroke(); return;
    }
    if (key === 'kit_lighthouse') {
      g.fillStyle = 'rgba(255,230,120,.35)'; g.beginPath(); g.moveTo(32, 12); g.lineTo(2, 4); g.lineTo(2, 20); g.closePath(); g.fill(); g.beginPath(); g.moveTo(32, 12); g.lineTo(62, 4); g.lineTo(62, 20); g.closePath(); g.fill();
      for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#f4f4f4' : '#e8303a'; g.beginPath(); const y0 = 20 + k * 9, y1 = y0 + 9, w0 = 9 + k * 1.6, w1 = 9 + (k + 1) * 1.6; g.moveTo(32 - w0, y0); g.lineTo(32 + w0, y0); g.lineTo(32 + w1, y1); g.lineTo(32 - w1, y1); g.closePath(); g.fill(); }
      g.fillStyle = '#5a5a62'; g.fillRect(18, 56, 28, 4); g.fillStyle = '#3a3a42'; g.fillRect(21, 16, 22, 4);
      g.shadowColor = '#ffd24a'; g.shadowBlur = 10; g.fillStyle = '#ffe680'; g.fillRect(26, 9, 12, 7); g.shadowBlur = 0; g.fillStyle = '#e8303a'; g.beginPath(); g.moveTo(24, 9); g.lineTo(32, 2); g.lineTo(40, 9); g.closePath(); g.fill(); return;
    }
    if (key === 'kit_bouncy') {
      const C = ['#e8303a', '#ffd24a', '#3a8aff', '#3ad86a']; g.fillStyle = '#ff8ad8'; g.fillRect(8, 48, 48, 10);
      for (let i = 0; i < 4; i++) { g.fillStyle = C[i]; g.fillRect(8 + i * 12, 28 + (i % 2) * 4, 12, 20 - (i % 2) * 4); }
      for (const x of [6, 46]) { g.fillStyle = C[x < 20 ? 0 : 2]; g.fillRect(x, 14, 12, 34); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(x - 2, 15); g.lineTo(x + 6, 4); g.lineTo(x + 14, 15); g.closePath(); g.fill(); }
      g.fillStyle = '#3a2a5a'; g.beginPath(); g.arc(32, 48, 7, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 22, 3, 0, 6.3); g.fill(); return;
    }
    if (key === 'kit_pool') {
      g.fillStyle = '#f0f0f4'; rrect(g, 4, 16, 56, 40, 6); g.fill(); g.fillStyle = '#2a6ad8'; rrect(g, 10, 22, 44, 28, 4); g.fill();
      g.fillStyle = '#6ad8ff'; rrect(g, 12, 24, 40, 24, 3); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (const y of [30, 38]) { g.beginPath(); g.moveTo(16, y); g.quadraticCurveTo(22, y - 3, 28, y); g.quadraticCurveTo(34, y + 3, 40, y); g.stroke(); }
      g.fillStyle = '#c8904a'; g.fillRect(38, 10, 20, 5); g.fillStyle = '#5a5a62'; g.fillRect(52, 10, 4, 12); g.fillStyle = '#ff6a9a'; g.beginPath(); g.arc(16, 12, 7, Math.PI, 0); g.fill(); g.fillStyle = '#8a5a2a'; g.fillRect(15, 12, 2, 10); return;
    }
    const small = key === 'kit_kennel' || key === 'kit_cathouse'; const x0 = small ? 14 : 10, x1 = small ? 50 : 54, y0 = small ? 32 : 28;
    g.fillStyle = K[0]; g.fillRect(x0, y0, x1 - x0, 58 - y0); g.fillStyle = K[1]; g.beginPath(); g.moveTo(x0 - 6, y0 + 2); g.lineTo(32, small ? 12 : 6); g.lineTo(x1 + 6, y0 + 2); g.closePath(); g.fill();
    if (small) { g.fillStyle = K[2]; g.beginPath(); g.arc(32, 50, 8, Math.PI, 0); g.fill(); g.fillRect(24, 50, 16, 8); } else { g.fillStyle = '#5a3a20'; g.fillRect(27, 42, 10, 16); g.fillStyle = K[2]; g.fillRect(x0 + 5, y0 + 7, 9, 8); g.fillRect(x1 - 14, y0 + 7, 9, 8); }
    if (key === 'kit_longhouse') { g.strokeStyle = '#ffd24a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(26, 9); g.lineTo(20, 2); g.moveTo(38, 9); g.lineTo(44, 2); g.stroke(); }
    return;
  }
  if (key.startsWith('sword_')) {
    const [a, b] = { sword_wood: ['#d8a868', '#9a6a38'], sword_stone: ['#c8c8cc', '#7a7a80'], sword_iron: ['#ffffff', '#b8c4d0'], sword_ruby: ['#ffb0c0', '#e8203a'], sword_lava: ['#ffe080', '#ff5a14'] }[key];
    g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4);
    if (key === 'sword_lava') { g.shadowColor = '#ff7a2a'; g.shadowBlur = 10; }
    const gr = g.createLinearGradient(-5, 0, 5, 0); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.beginPath(); g.moveTo(-5, 8); g.lineTo(-5, -20); g.lineTo(0, -28); g.lineTo(5, -20); g.lineTo(5, 8); g.closePath(); g.fill(); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-1, -22, 2, 28);
    g.fillStyle = key === 'sword_ruby' || key === 'sword_lava' ? '#ffd24a' : '#6a4a2a'; g.fillRect(-12, 8, 24, 5);
    g.fillStyle = '#7a4a26'; g.fillRect(-3, 13, 6, 13); g.fillStyle = key === 'sword_ruby' ? '#e8203a' : key === 'sword_lava' ? '#ff7a2a' : '#ffd24a'; g.beginPath(); g.arc(0, 28, 4, 0, 6.3); g.fill();
    g.restore(); return;
  }
  if (key === 'blaster' || key === 'freeze_ray') {
    const fr = key === 'freeze_ray'; const body = fr ? '#dff4ff' : '#f2f2f6', acc = fr ? '#3ab8ff' : '#18c8b0';
    g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(20, 34); g.lineTo(30, 34); g.lineTo(26, 54); g.lineTo(16, 54); g.closePath(); g.fill();
    g.fillStyle = body; g.beginPath(); g.moveTo(8, 22); g.lineTo(46, 20); g.quadraticCurveTo(52, 22, 50, 32); g.lineTo(10, 36); g.quadraticCurveTo(6, 30, 8, 22); g.fill();
    g.fillStyle = acc; g.fillRect(12, 26, 30, 4); g.fillStyle = '#3a3a44'; g.fillRect(48, 23, 10, 7);
    if (fr) { g.fillStyle = '#9ae8ff'; g.beginPath(); g.ellipse(58, 26, 4, 9, 0, 0, 6.3); g.fill(); } else { g.fillStyle = '#7ffff0'; g.shadowColor = '#4ff0d8'; g.shadowBlur = 8; g.beginPath(); g.arc(59, 26, 3.5, 0, 6.3); g.fill(); g.shadowBlur = 0; }
    g.fillStyle = acc; g.beginPath(); g.arc(18, 22, 4, Math.PI, 0); g.fill(); return;
  }
  if (key === 'flamethrower') {
    g.fillStyle = '#c8302a'; g.beginPath(); g.ellipse(16, 38, 9, 14, 0, 0, 6.3); g.fill(); g.fillStyle = '#ff6a4a'; g.fillRect(12, 28, 3, 18);
    g.fillStyle = '#5a5a64'; g.fillRect(22, 30, 30, 8); g.fillStyle = '#3a3a44'; g.fillRect(50, 28, 6, 12); g.fillRect(30, 38, 6, 12);
    g.shadowColor = '#ffa030'; g.shadowBlur = 10; g.fillStyle = '#ffb030'; g.beginPath(); g.moveTo(56, 26); g.quadraticCurveTo(66, 34, 56, 42); g.quadraticCurveTo(62, 34, 56, 26); g.fill(); g.shadowBlur = 0; return;
  }
  if (key === 'rocket_launcher') {
    g.save(); g.translate(32, 32); g.rotate(-0.35); g.fillStyle = '#4a7a3a'; g.fillRect(-28, -7, 54, 14); g.fillStyle = '#3a5a2a'; g.fillRect(-28, -7, 54, 4); g.fillStyle = '#2a2a30'; g.fillRect(24, -9, 6, 18); g.fillRect(-30, -9, 5, 18);
    g.fillStyle = '#3a3a44'; g.fillRect(-6, 7, 6, 12); g.fillRect(8, 7, 5, 9); g.fillStyle = '#e8302a'; g.beginPath(); g.moveTo(30, -5); g.lineTo(36, 0); g.lineTo(30, 5); g.fill(); g.restore(); return;
  }
  if (key === 'energy_cell') { g.fillStyle = '#3a3a44'; g.fillRect(26, 6, 12, 6); g.fillStyle = '#d8e0ee'; g.fillRect(18, 10, 28, 48); const gr = g.createLinearGradient(0, 14, 0, 54); gr.addColorStop(0, '#7ffff0'); gr.addColorStop(1, '#10a090'); g.fillStyle = gr; g.fillRect(22, 14, 20, 40); P('M13 2L5 13h6l-2 9 9-12h-6l3-8z', 20, 22, 1.0, '#ffffff'); return; }
  if (key === 'fuel') { g.fillStyle = '#d8302a'; g.beginPath(); g.moveTo(14, 18); g.lineTo(44, 18); g.lineTo(50, 26); g.lineTo(50, 58); g.lineTo(14, 58); g.closePath(); g.fill(); g.fillStyle = '#a82020'; g.fillRect(14, 18, 36, 5); g.fillStyle = '#3a3a44'; g.fillRect(40, 8, 8, 12); g.fillRect(18, 10, 16, 6); P(RUNE_GLYPH.rune_fire, 20, 26, 1.0, '#ffd24a'); return; }
  if (key === 'rocket' || key === 'firework') {
    const fw = key === 'firework'; g.save(); g.translate(32, 32); g.rotate(Math.PI / 4);
    g.fillStyle = fw ? '#3a6ad8' : '#e8e8ec'; g.fillRect(-6, -14, 12, 30); g.fillStyle = fw ? '#ffd24a' : '#e8302a'; g.beginPath(); g.moveTo(-6, -14); g.lineTo(0, -26); g.lineTo(6, -14); g.fill();
    g.fillStyle = fw ? '#ff5aa8' : '#3a5ad8'; g.beginPath(); g.moveTo(-6, 6); g.lineTo(-12, 18); g.lineTo(-6, 16); g.fill(); g.beginPath(); g.moveTo(6, 6); g.lineTo(12, 18); g.lineTo(6, 16); g.fill();
    if (fw) { g.fillStyle = '#ffffff'; g.fillRect(-6, -4, 12, 3); g.fillRect(-6, 4, 12, 3); g.strokeStyle = '#8a6038'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 16); g.lineTo(0, 28); g.stroke(); } else { g.fillStyle = '#ffa030'; g.beginPath(); g.moveTo(-4, 16); g.lineTo(0, 26); g.lineTo(4, 16); g.fill(); }
    g.restore(); return;
  }
  if (key === 'bat_cape') { g.fillStyle = '#17141f'; g.beginPath(); g.moveTo(24, 10); g.lineTo(40, 10); g.lineTo(62, 48); g.lineTo(52, 44); g.lineTo(46, 56); g.lineTo(38, 48); g.lineTo(32, 60); g.lineTo(26, 48); g.lineTo(18, 56); g.lineTo(12, 44); g.lineTo(2, 48); g.closePath(); g.fill(); g.fillStyle = '#a3142a'; g.beginPath(); g.moveTo(27, 15); g.lineTo(37, 15); g.lineTo(48, 42); g.lineTo(39, 40); g.lineTo(32, 50); g.lineTo(25, 40); g.lineTo(16, 42); g.closePath(); g.fill(); g.fillStyle = '#17141f'; g.beginPath(); g.moveTo(20, 4); g.lineTo(27, 12); g.lineTo(24, 20); g.lineTo(17, 13); g.closePath(); g.fill(); g.beginPath(); g.moveTo(44, 4); g.lineTo(37, 12); g.lineTo(40, 20); g.lineTo(47, 13); g.closePath(); g.fill(); g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(32, 14, 3.6, 0, 6.3); g.fill(); return; }
  if (key === 'catapult') { const L = (a, b, c, d, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }; L(8, 54, 56, 54, 5, '#5a3c22'); L(14, 53, 34, 22, 4.5, '#7a5230'); L(54, 53, 34, 22, 4.5, '#7a5230'); L(12, 42, 46, 15, 5, '#96683c'); g.fillStyle = '#5a3c22'; g.fillRect(42, 12, 15, 14); g.fillStyle = '#454b58'; g.fillRect(41, 15, 17, 2.6); g.fillRect(41, 21, 17, 2.6); g.fillStyle = '#c99458'; g.beginPath(); g.moveTo(2, 34); g.lineTo(20, 38); g.lineTo(17, 48); g.lineTo(5, 45); g.closePath(); g.fill(); g.fillStyle = '#d8402f'; g.beginPath(); g.moveTo(1, 32); g.lineTo(21, 36.500); g.lineTo(20.500, 40); g.lineTo(1, 35.500); g.closePath(); g.fill(); g.fillStyle = '#454b58'; g.beginPath(); g.arc(34, 23, 3.6, 0, 6.3); g.fill(); for (const x of [16, 50]) { g.fillStyle = '#3d2a18'; g.beginPath(); g.arc(x, 56, 6, 0, 6.3); g.fill(); g.fillStyle = '#96683c'; g.beginPath(); g.arc(x, 56, 3.6, 0, 6.3); g.fill(); } return; }
  if (key === 'glider') { g.fillStyle = '#e03a2e'; g.beginPath(); g.moveTo(32, 8); g.lineTo(3, 34); g.lineTo(32, 26); g.closePath(); g.fill(); g.fillStyle = '#ffb020'; g.beginPath(); g.moveTo(32, 8); g.lineTo(61, 34); g.lineTo(32, 26); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 9, 16); g.lineTo(32 + s * 16, 22.500); g.lineTo(32 + s * 16, 30.200); g.lineTo(32 + s * 9, 28.300); g.closePath(); g.fill(); } g.strokeStyle = '#d5dbe6'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 25); g.lineTo(22, 47); g.lineTo(42, 47); g.closePath(); g.stroke(); g.fillStyle = '#2a8f88'; g.fillRect(27, 40, 10, 9); g.fillStyle = '#f0b890'; g.fillRect(28, 33, 8, 7); g.fillStyle = '#5a3218'; g.fillRect(27, 31, 10, 4); g.fillStyle = '#34507e'; g.fillRect(28, 49, 3.6, 9); g.fillRect(32.600, 49, 3.6, 9); return; }
  if (key === 'motorbike') { for (const x of [14, 50]) { g.fillStyle = '#22242a'; g.beginPath(); g.arc(x, 45, 11.500, 0, 6.3); g.fill(); g.fillStyle = '#c9d2e0'; g.beginPath(); g.arc(x, 45, 7.200, 0, 6.3); g.fill(); g.fillStyle = '#22242a'; g.beginPath(); g.arc(x, 45, 5, 0, 6.3); g.fill(); g.fillStyle = '#ffc83a'; g.beginPath(); g.arc(x, 45, 2.600, 0, 6.3); g.fill(); } g.strokeStyle = '#c9d2e0'; g.lineWidth = 3.200; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, 45); g.lineTo(42, 22); g.stroke(); g.strokeStyle = '#2c2f38'; g.lineWidth = 4; g.beginPath(); g.moveTo(14, 45); g.lineTo(30, 42); g.lineTo(42, 26); g.stroke(); g.fillStyle = '#6b7280'; g.fillRect(24, 34, 12, 11); g.fillStyle = '#e03a2e'; g.beginPath(); g.moveTo(6, 25); g.lineTo(22, 28); g.lineTo(30, 23); g.lineTo(43, 24); g.lineTo(38, 35); g.lineTo(24, 35); g.lineTo(18, 31); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(28, 28, 8, 4); g.fillStyle = '#1c1d23'; g.beginPath(); g.moveTo(12, 24.500); g.lineTo(29, 22.500); g.lineTo(27, 27); g.lineTo(15, 28); g.closePath(); g.fill(); g.strokeStyle = '#1a1b20'; g.lineWidth = 3.200; g.beginPath(); g.moveTo(41, 21); g.lineTo(34, 16); g.stroke(); g.fillStyle = '#fff4cc'; g.beginPath(); g.arc(46, 24, 3.600, 0, 6.3); g.fill(); return; }
  if (key === 'stunt_car') { g.strokeStyle = '#ffc83a'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 31); g.lineTo(20, 14); g.lineTo(36, 14); g.lineTo(43, 31); g.stroke(); g.fillStyle = '#20222a'; g.fillRect(2, 17, 13, 3.500); g.fillRect(7, 19, 3, 12); g.fillStyle = '#ffb020'; g.beginPath(); g.moveTo(6, 46); g.lineTo(6, 31); g.lineTo(42, 29); g.lineTo(60, 38); g.lineTo(61, 46); g.closePath(); g.fill(); g.fillStyle = '#20222a'; g.beginPath(); g.moveTo(43, 30); g.lineTo(47, 32); g.lineTo(50, 46); g.lineTo(46, 46); g.closePath(); g.fill(); g.beginPath(); g.arc(28, 38, 5.500, 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(27, 34.500, 2.500, 7); g.fillStyle = '#fff4cc'; g.fillRect(57, 38, 4.500, 4); g.fillStyle = '#f0b890'; g.fillRect(24, 19, 8, 7); g.fillStyle = '#e03a2e'; g.fillRect(23, 16, 10, 5); for (const [x, r] of [[15, 12], [50, 10.500]]) { g.fillStyle = '#1e2026'; g.beginPath(); g.arc(x, 48, r, 0, 6.3); g.fill(); g.fillStyle = '#e03a2e'; g.beginPath(); g.arc(x, 48, r * 0.55, 0, 6.3); g.fill(); g.fillStyle = '#d5dbe6'; g.beginPath(); g.arc(x, 48, r * 0.26, 0, 6.3); g.fill(); } return; }
  if (key === 'elephant') { const el = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 6.3); g.fill(); }; el(14, 30, 12, 15, '#746f7c'); el(50, 30, 12, 15, '#746f7c'); el(15, 30, 8, 11, '#c4989a'); el(49, 30, 8, 11, '#c4989a'); el(32, 28, 16, 18, '#948f9c'); g.fillStyle = '#948f9c'; g.beginPath(); g.moveTo(24, 36); g.lineTo(40, 36); g.lineTo(38, 52); g.quadraticCurveTo(38, 61, 47, 57); g.lineTo(48, 61); g.quadraticCurveTo(31, 67, 29, 52); g.closePath(); g.fill(); g.strokeStyle = '#746f7c'; g.lineWidth = 1.6; for (const y of [42, 46.5, 51]) { g.beginPath(); g.moveTo(27, y); g.lineTo(39, y); g.stroke(); } g.fillStyle = '#c3242f'; g.beginPath(); g.moveTo(17, 20); g.quadraticCurveTo(32, 2, 47, 20); g.lineTo(38, 22); g.lineTo(32, 31); g.lineTo(26, 22); g.closePath(); g.fill(); g.strokeStyle = '#f0b93a'; g.lineWidth = 2.4; g.stroke(); el(32, 20, 3.4, 3.4, '#3ad8c8'); for (const x of [23.5, 40.5]) { el(x, 30, 2.6, 3, '#1a1420'); el(x - 0.8, 29, 0.9, 1, '#ffffff'); } g.strokeStyle = '#f6eed8'; g.lineWidth = 4.6; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 9, 40); g.quadraticCurveTo(32 + s * 13, 51, 32 + s * 21, 47); g.stroke(); } g.lineCap = 'butt'; }
  if (key === 'bombard') { g.fillStyle = '#4e2f18'; g.fillRect(6, 46, 50, 7); g.fillStyle = '#6e4526'; g.fillRect(8, 40, 34, 8); g.save(); g.translate(28, 32); g.rotate(-0.3); g.fillStyle = '#b8803a'; g.fillRect(-24, -8, 14, 16); g.fillRect(-12, -11, 42, 22); g.fillRect(28, -14, 8, 28); g.fillStyle = '#0a0806'; g.fillRect(34, -9, 3, 18); g.fillStyle = '#f0c050'; for (const x of [-12, 0, 12, 24]) g.fillRect(x, -12, 3.4, 24); g.beginPath(); g.arc(-26, 0, 4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-11, -8, 40, 4); g.restore(); for (const x of [14, 46]) { g.fillStyle = '#3d424e'; g.beginPath(); g.arc(x, 54, 8.4, 0, 6.3); g.fill(); g.fillStyle = '#7a4d2a'; g.beginPath(); g.arc(x, 54, 6, 0, 6.3); g.fill(); g.fillStyle = '#f0c050'; g.beginPath(); g.arc(x, 54, 2, 0, 6.3); g.fill(); } }
  if (key === 'cannon') { g.fillStyle = '#54331b'; g.beginPath(); g.moveTo(8, 52); g.lineTo(8, 42); g.lineTo(20, 40); g.lineTo(20, 33); g.lineTo(42, 30); g.lineTo(46, 52); g.closePath(); g.fill(); g.fillStyle = '#7a4d2a'; g.fillRect(10, 44, 34, 5); g.save(); g.translate(26, 32); g.rotate(-0.42); g.fillStyle = '#2f323c'; g.beginPath(); g.moveTo(-19, -9); g.lineTo(27, -6); g.lineTo(27, 6); g.lineTo(-19, 9); g.arc(-19, 0, 9, Math.PI / 2, Math.PI * 1.5); g.fill(); g.fillRect(27, -8, 7, 16); g.fillStyle = '#0a0a0c'; g.fillRect(33, -4, 2, 8); g.fillStyle = '#d8a542'; for (const x of [-15, -2, 12]) g.fillRect(x, -9 + (x + 19) * 0.06, 3.4, 18 - (x + 19) * 0.12); g.beginPath(); g.arc(-29, 0, 3.4, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-18, -6, 44, 3); g.restore(); for (const x of [16, 40]) { g.fillStyle = '#3d424e'; g.beginPath(); g.arc(x, 54, 7.4, 0, 6.3); g.fill(); g.fillStyle = '#8a5a34'; g.beginPath(); g.arc(x, 54, 5.2, 0, 6.3); g.fill(); g.fillStyle = '#d8a542'; g.beginPath(); g.arc(x, 54, 1.9, 0, 6.3); g.fill(); } return; }
  if (key === 'tank') { g.fillStyle = '#26272d'; g.beginPath(); g.moveTo(8, 44); g.lineTo(15, 38); g.lineTo(52, 38); g.lineTo(59, 44); g.lineTo(52, 57); g.lineTo(14, 57); g.closePath(); g.fill(); g.fillStyle = '#77844c'; for (const x of [17, 26, 35, 44]) { g.beginPath(); g.arc(x + 1.5, 50, 4.3, 0, 6.3); g.fill(); } g.fillStyle = '#5f6b3c'; g.beginPath(); g.moveTo(8, 40); g.lineTo(12, 31); g.lineTo(50, 31); g.lineTo(60, 40); g.closePath(); g.fill(); g.fillStyle = '#77844c'; g.fillRect(12, 31, 38, 2.6); g.fillStyle = '#56622f'; g.fillRect(40, 20, 22, 5); g.fillStyle = '#4b505a'; g.fillRect(58, 18.5, 5, 8); g.fillStyle = '#5f6b3c'; g.beginPath(); g.moveTo(16, 31); g.lineTo(20, 17); g.lineTo(38, 17); g.lineTo(44, 31); g.closePath(); g.fill(); g.fillStyle = '#454f2c'; g.fillRect(22, 13, 11, 4.4); g.fillStyle = '#8a4f2a'; g.fillRect(13, 35, 7, 3); g.fillRect(36, 26, 5, 3); g.fillStyle = '#f0ead8'; g.beginPath(); g.moveTo(28, 28); g.lineTo(26, 24.5); g.lineTo(21.500, 22); g.lineTo(25, 22.800); g.lineTo(28, 21.500); g.lineTo(31, 22.800); g.lineTo(34.500, 22); g.lineTo(30, 24.500); g.closePath(); g.fill(); g.strokeStyle = '#1d1f25'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(20, 17); g.lineTo(17, 3); g.stroke(); return; }
  if (key === 'kart') { g.fillStyle = '#e8403a'; g.beginPath(); g.moveTo(6, 40); g.lineTo(14, 30); g.lineTo(40, 30); g.lineTo(46, 22); g.lineTo(56, 22); g.lineTo(60, 40); g.closePath(); g.fill(); g.fillStyle = '#2a2a34'; g.fillRect(24, 22, 12, 9); g.fillStyle = '#ffd24a'; g.fillRect(6, 34, 6, 4); g.fillStyle = '#3a3a42'; for (const x of [12, 46]) g.fillRect(x, 40, 12, 6); g.fillStyle = '#6affe8'; g.shadowColor = '#6affe8'; g.shadowBlur = 8; for (const x of [12, 46]) g.fillRect(x, 46, 12, 3); g.shadowBlur = 0; g.fillStyle = '#fff'; g.fillRect(16, 33, 22, 2); return; }
  if (key === 'heli') { g.fillStyle = '#2a2a30'; g.fillRect(4, 10, 56, 3); g.fillRect(30, 12, 4, 6); g.fillStyle = '#ffc83a'; g.beginPath(); g.ellipse(26, 32, 18, 13, 0, 0, 6.3); g.fill(); g.fillRect(36, 28, 22, 5); g.fillRect(54, 20, 5, 13); g.fillStyle = '#9ad8ff'; g.beginPath(); g.ellipse(18, 30, 9, 8, 0, Math.PI, Math.PI * 2.2); g.fill(); g.fillStyle = '#3a3a42'; g.fillRect(12, 50, 30, 3); g.fillRect(16, 44, 3, 7); g.fillRect(34, 44, 3, 7); return; }
  if (key === 'plane') { g.fillStyle = '#f4f4f6'; g.beginPath(); g.ellipse(32, 34, 26, 6, 0, 0, 6.3); g.fill(); g.fillStyle = '#2a6ad8'; g.fillRect(10, 33, 44, 2); g.fillStyle = '#e8e8ee'; g.beginPath(); g.moveTo(26, 34); g.lineTo(36, 34); g.lineTo(28, 54); g.lineTo(20, 54); g.closePath(); g.fill(); g.beginPath(); g.moveTo(26, 32); g.lineTo(34, 32); g.lineTo(30, 16); g.lineTo(24, 16); g.closePath(); g.fill(); g.fillStyle = '#e8302a'; g.beginPath(); g.moveTo(8, 32); g.lineTo(4, 20); g.lineTo(12, 30); g.fill(); g.fillRect(56, 30, 4, 8); g.fillStyle = '#9ad8ff'; g.fillRect(40, 29, 8, 3); return; }
  if (key === 'jet') { g.save(); g.translate(32, 32); g.rotate(-0.62); g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(-27, 0); g.lineTo(-17, -4); g.lineTo(-17, 4); g.fill(); g.fillStyle = '#c9d2e2'; g.beginPath(); g.moveTo(4, 0); g.lineTo(-15, 22); g.lineTo(-20, 22); g.lineTo(-10, 0); g.lineTo(-20, -22); g.lineTo(-15, -22); g.closePath(); g.fill(); g.fillStyle = '#e2332e'; g.fillRect(-20, 19, 6, 4); g.fillRect(-20, -23, 6, 4); g.fillStyle = '#23345e'; g.beginPath(); g.moveTo(-11, 0); g.lineTo(-22, 10); g.lineTo(-22, -10); g.fill(); g.fillStyle = '#f3f5fa'; g.beginPath(); g.moveTo(29, 0); g.quadraticCurveTo(14, -7, -18, -5); g.lineTo(-18, 5); g.quadraticCurveTo(14, 7, 29, 0); g.fill(); g.fillStyle = '#e2332e'; g.beginPath(); g.moveTo(29, 0); g.quadraticCurveTo(24, -3, 19, -3.4); g.lineTo(19, 3.4); g.quadraticCurveTo(24, 3, 29, 0); g.fill(); g.fillStyle = '#5ab8f0'; g.beginPath(); g.ellipse(7, 0, 7, 2.6, 0, 0, 6.3); g.fill(); g.restore(); return; }
  if (key === 'balloon') { const c = ['#e8403a', '#ffd24a', '#e8403a', '#ffd24a', '#e8403a']; for (let i = 0; i < 5; i++) { g.fillStyle = c[i]; g.beginPath(); g.ellipse(32, 24, 20 - i * 4.4, 21, 0, 0, 6.3); g.fill(); } g.fillStyle = '#f6f2e6'; g.beginPath(); g.moveTo(12.6, 22); for (let i = 0; i <= 8; i++) g.lineTo(12.6 + i * 4.85, i & 1 ? 26 : 21); g.lineTo(51, 30); g.quadraticCurveTo(32, 36, 13.4, 30); g.closePath(); g.fill(); g.strokeStyle = '#5a3a20'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(21, 40); g.lineTo(26, 51); g.moveTo(43, 40); g.lineTo(38, 51); g.stroke(); g.fillStyle = '#9a6a3a'; g.fillRect(25, 50, 14, 11); g.fillStyle = '#5a3a20'; g.fillRect(24, 49, 16, 3); g.fillStyle = '#7a5028'; g.fillRect(25, 55, 14, 1.5); return; }
  if (key === 'golden_apple') {
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 18); g.lineTo(34, 6); g.stroke(); g.fillStyle = '#5ab83a'; g.beginPath(); g.ellipse(43, 10, 9, 4.5, -0.4, 0, 6.3); g.fill();
    const gr = g.createRadialGradient(24, 28, 3, 32, 38, 24); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, '#ffd84a'); gr.addColorStop(1, '#c88a10');
    g.shadowColor = '#ffd84a'; g.shadowBlur = 10; g.fillStyle = gr; g.beginPath(); g.moveTo(32, 20); g.bezierCurveTo(10, 8, 6, 46, 22, 56); g.quadraticCurveTo(32, 62, 42, 56); g.bezierCurveTo(58, 46, 54, 8, 32, 20); g.fill(); g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(22, 32, 4, 7, 0.4, 0, 6.3); g.fill(); return;
  }
  if (key === 'honey_cake') {
    g.fillStyle = '#c88a3a'; g.beginPath(); g.ellipse(32, 46, 24, 10, 0, 0, 6.3); g.fill(); g.fillRect(8, 30, 48, 16); g.fillStyle = '#e8b058'; g.beginPath(); g.ellipse(32, 30, 24, 10, 0, 0, 6.3); g.fill();
    g.fillStyle = '#ffc83a'; g.beginPath(); g.ellipse(32, 28, 18, 6.5, 0, 0, 6.3); g.fill(); for (const x of [16, 26, 40, 48]) { g.beginPath(); g.ellipse(x, 34 + (x % 3), 3, 6, 0, 0, 6.3); g.fill(); }
    g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(28, 26, 6, 2, 0, 0, 6.3); g.fill(); return;
  }
  if (key === 'rune_medal') {
    g.fillStyle = '#2a6ad8'; g.beginPath(); g.moveTo(20, 4); g.lineTo(44, 4); g.lineTo(38, 26); g.lineTo(26, 26); g.closePath(); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(30, 4, 4, 22);
    const gr = g.createRadialGradient(28, 36, 2, 32, 42, 20); gr.addColorStop(0, '#f0fdff'); gr.addColorStop(0.5, '#8fd8f8'); gr.addColorStop(1, '#2a78b8'); g.shadowColor = '#7ff6ff'; g.shadowBlur = 10; g.fillStyle = gr; g.beginPath(); g.arc(32, 42, 18, 0, 6.3); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(29, 31); g.lineTo(29, 53); g.moveTo(29, 34); g.lineTo(38, 40); g.moveTo(29, 42); g.lineTo(38, 48); g.stroke(); return;
  }
  if (key === 'gloom_shard' || key === 'frost_core' || key === 'ember_core') {
    if (key === 'gloom_shard') { g.fillStyle = '#4e3a80'; g.beginPath(); g.moveTo(32, 4); g.lineTo(46, 30); g.lineTo(34, 60); g.lineTo(20, 32); g.closePath(); g.fill(); g.fillStyle = '#b08aff'; g.beginPath(); g.moveTo(32, 4); g.lineTo(38, 30); g.lineTo(34, 60); g.lineTo(28, 30); g.closePath(); g.fill(); return; }
    const [a, b] = key === 'ember_core' ? ['#fff2a0', '#ff5a14'] : ['#ffffff', '#3ab8ff']; const gr = g.createRadialGradient(28, 26, 2, 32, 32, 22); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.shadowColor = b; g.shadowBlur = 12; g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 18, 0, 6.3); g.fill(); g.shadowBlur = 0; if (key === 'frost_core') P(RUNE_GLYPH.rune_frost, 20, 20, 1.0, 'rgba(255,255,255,0.85)'); else P(RUNE_GLYPH.rune_fire, 20, 20, 1.0, 'rgba(255,240,180,0.85)'); return;
  }
  if (key === 'treasure_map') {
    // an old rolled-out map with a dotted path and a red X
    g.save(); g.translate(32, 33); g.rotate(-0.12);
    g.fillStyle = '#e8d098'; g.beginPath(); g.moveTo(-24, -20); g.lineTo(24, -22); g.lineTo(26, 20); g.lineTo(-22, 22); g.closePath(); g.fill();
    g.fillStyle = '#c8a868'; g.fillRect(-26, -24, 6, 48); g.fillRect(22, -26, 6, 48); g.fillStyle = '#a8844a'; g.fillRect(-26, -24, 6, 3); g.fillRect(22, 19, 6, 3);
    g.fillStyle = '#7ac86a'; g.beginPath(); g.ellipse(-6, 4, 12, 9, 0.3, 0, 6.3); g.fill(); g.fillStyle = '#5aa8e8'; g.fillRect(-18, -16, 8, 5);
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(-14, 14); g.quadraticCurveTo(-4, -10, 10, -6); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#e8203a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, -12); g.lineTo(18, -2); g.moveTo(18, -12); g.lineTo(8, -2); g.stroke(); g.restore(); return;
  }
  if (key === 'bubble_wand') {
    g.strokeStyle = '#ff8ad8'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 56); g.lineTo(34, 30); g.stroke();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 4; g.beginPath(); g.arc(40, 22, 10, 0, 6.3); g.stroke();
    for (const [x, y, r, c] of [[44, 22, 7, 'rgba(160,230,255,.55)'], [54, 8, 5, 'rgba(255,180,240,.55)'], [24, 12, 4, 'rgba(180,255,200,.55)'], [56, 30, 3, 'rgba(255,240,160,.6)']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, Math.max(1, r * 0.25), 0, 6.3); g.fill(); }
    return;
  }
  if (key === 'confetti') {
    // a party popper cone with confetti bursting out
    g.fillStyle = '#3a8aff'; g.beginPath(); g.moveTo(10, 56); g.lineTo(34, 24); g.lineTo(42, 32); g.closePath(); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 47); g.lineTo(27, 45); g.moveTo(22, 40); g.lineTo(32, 37); g.stroke();
    const C = ['#ff3a5a', '#ffd24a', '#3ad86a', '#ff8ad8', '#9a5aff', '#2ad8d8']; for (let i = 0; i < 14; i++) { const a = -1.4 + i * 0.13, r = 12 + (i * 7) % 16; g.save(); g.translate(40 + Math.cos(a) * r, 26 + Math.sin(a) * r * 0.9); g.rotate(i); g.fillStyle = C[i % C.length]; g.fillRect(-3, -1.5, 6, 3); g.restore(); }
    return;
  }
  if (key === 'ball') {
    const gr = g.createRadialGradient(24, 24, 3, 32, 34, 24); gr.addColorStop(0, '#ffb0c0'); gr.addColorStop(0.5, '#ff3a5a'); gr.addColorStop(1, '#a8102a');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 34, 22, 0, 6.3); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 5; g.beginPath(); g.ellipse(32, 34, 22, 8, -0.4, 0, 6.3); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(24, 24, 6, 3.5, -0.6, 0, 6.3); g.fill(); return;
  }
  if (key === 'smoothie') {
    g.fillStyle = 'rgba(220,240,255,.55)'; g.beginPath(); g.moveTo(16, 14); g.lineTo(48, 14); g.lineTo(43, 58); g.lineTo(21, 58); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, 22, 0, 58); gr.addColorStop(0, '#ff8ad8'); gr.addColorStop(1, '#c82a8a'); g.fillStyle = gr; g.beginPath(); g.moveTo(17.5, 22); g.lineTo(46.5, 22); g.lineTo(42.5, 56); g.lineTo(21.5, 56); g.closePath(); g.fill();
    g.fillStyle = '#ffe8f4'; g.beginPath(); g.ellipse(32, 22, 15, 4, 0, 0, 6.3); g.fill();
    g.strokeStyle = '#3ad8d8'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(36, 26); g.lineTo(44, 4); g.lineTo(52, 4); g.stroke();
    g.fillStyle = '#ff3a5a'; g.beginPath(); g.arc(24, 18, 5, 0, 6.3); g.fill(); g.fillStyle = '#3f8f3a'; g.fillRect(23, 10, 2, 5); return;
  }
  if (key === 'pizza') {
    g.fillStyle = '#d8964a'; g.beginPath(); g.moveTo(32, 58); g.lineTo(6, 12); g.quadraticCurveTo(32, 2, 58, 12); g.closePath(); g.fill();
    g.fillStyle = '#ffd84a'; g.beginPath(); g.moveTo(32, 52); g.lineTo(11, 15); g.quadraticCurveTo(32, 7, 53, 15); g.closePath(); g.fill();
    g.fillStyle = '#e8403a'; for (const [x, y] of [[24, 20], [38, 18], [31, 32], [24, 30], [38, 30], [31, 43]]) { g.beginPath(); g.arc(x, y, 3.6, 0, 6.3); g.fill(); }
    g.fillStyle = '#3aa850'; for (const [x, y] of [[30, 22], [20, 23], [43, 24]]) g.fillRect(x, y, 3, 2); return;
  }
  if (key === 'ice_pop') {
    g.fillStyle = '#d8b078'; g.fillRect(29, 42, 6, 18);
    const gr = g.createLinearGradient(0, 6, 0, 46); gr.addColorStop(0, '#ff6a9a'); gr.addColorStop(0.5, '#ffd24a'); gr.addColorStop(1, '#4ad8f0'); g.fillStyle = gr; rrect(g, 19, 6, 26, 40, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(23, 11, 4, 26); g.fillStyle = '#4ad8f0'; g.beginPath(); g.arc(40, 50, 2.5, 0, 6.3); g.fill(); return;
  }
  if (key === 'sushi') {
    for (const [x, y] of [[20, 38], [44, 38]]) {
      g.fillStyle = '#1e3a2a'; g.beginPath(); g.ellipse(x, y + 4, 14, 14, 0, 0, 6.3); g.fill(); g.fillStyle = '#f8f4ec'; g.beginPath(); g.ellipse(x, y, 11, 10, 0, 0, 6.3); g.fill();
      g.fillStyle = '#ff8a6a'; g.beginPath(); g.ellipse(x, y, 5, 5, 0, 0, 6.3); g.fill(); g.fillStyle = '#7ad86a'; g.fillRect(x - 1, y - 2, 3, 3);
    }
    g.fillStyle = '#ff8a6a'; g.beginPath(); g.ellipse(32, 16, 16, 7, 0, 0, 6.3); g.fill(); g.fillStyle = '#f8f4ec'; g.fillRect(18, 18, 28, 7); g.strokeStyle = '#ffd0c0'; g.lineWidth = 1.5; for (const x of [24, 30, 36, 42]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x - 3, 22); g.stroke(); }
    return;
  }
  if (key === 'cupcake') {
    g.fillStyle = '#ff8ab8'; g.beginPath(); g.moveTo(14, 36); g.lineTo(50, 36); g.lineTo(45, 60); g.lineTo(19, 60); g.closePath(); g.fill();
    g.strokeStyle = '#e0609a'; g.lineWidth = 2; for (const x of [22, 28, 34, 40]) { g.beginPath(); g.moveTo(x, 38); g.lineTo(x + 1, 58); g.stroke(); }
    g.fillStyle = '#fff0f6'; g.beginPath(); g.ellipse(32, 34, 21, 9, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(32, 26, 15, 9, 0, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(32, 18, 9, 7, 0, 0, 6.3); g.fill();
    const C = ['#ff3a5a', '#3ad86a', '#3a8aff', '#ffd24a']; for (let i = 0; i < 10; i++) { g.fillStyle = C[i % 4]; g.fillRect(16 + ((i * 13) % 32), 22 + ((i * 7) % 14), 3, 1.6); }
    g.fillStyle = '#e8102a'; g.beginPath(); g.arc(32, 9, 5, 0, 6.3); g.fill(); g.strokeStyle = '#3f8f3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 5); g.quadraticCurveTo(36, 0, 40, 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(30.5, 7.5, 1.5, 0, 6.3); g.fill(); return;
  }
}
