import * as THREE from 'three';
import { BLOCKS, B } from './blocks.js';
import { mulberry32, clamp, shade, hexRgb } from './util.js';
import { GLYPH } from './glyphs.js';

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
for (let s = 0; s < 8; s++) {
  gens['crack' + s] = (t) => {
    t.clear(); const r = mulberry32(99);
    const segs = [];
    for (let k = 0; k < 6; k++) { let x = 8, y = 8, a = r() * Math.PI * 2; for (let i = 0; i < 9; i++) { segs.push([Math.round(x), Math.round(y)]); x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1; a += (r() - 0.5) * 1.2; } }
    const n = Math.floor(segs.length * (s + 1) / 8);
    for (let i = 0; i < n; i++) t.set(segs[i][0], segs[i][1], 0x101010, 210);
  };
}

export const TEX_NAMES = Object.keys(gens);
export const TEX_INDEX = {}; TEX_NAMES.forEach((n, i) => (TEX_INDEX[n] = i));
export const TEX_DATA = {};

export function buildAtlas(renderer) {
  const layers = TEX_NAMES.length;
  const data = new Uint8Array(S * S * 4 * layers);
  TEX_NAMES.forEach((name, i) => {
    const t = new Tex(1000 + i * 77);
    gens[name](t);
    TEX_DATA[name] = t.d;
    // texture rows are drawn top-down; flip so v=1 is the top of the face
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const si = (y * S + x) * 4, di = i * S * S * 4 + ((S - 1 - y) * S + x) * 4;
      data[di] = t.d[si]; data[di + 1] = t.d[si + 1]; data[di + 2] = t.d[si + 2]; data[di + 3] = t.d[si + 3];
    }
  });
  const tex = new THREE.DataArrayTexture(data, S, S, layers);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  // per-block face layers
  for (const d of BLOCKS) {
    if (!d || !d.tex) continue;
    const t = d.tex;
    const top = t.top || t.all, side = t.side || t.all, bottom = t.bottom || t.all;
    d.layers = [TEX_INDEX[side], TEX_INDEX[side], TEX_INDEX[top], TEX_INDEX[bottom], TEX_INDEX[t.front || side], TEX_INDEX[side]]; // +x -x +y -y +z -z
  }
  tex.userData.norm = buildNormalAtlas(renderer);
  return tex;
}

// ---------- normal + gloss maps ----------
// Each texture gets a matching layer: RGB = tangent-space normal from the pixel art's brightness
// (plus a soft bevel on block edges), A = glossiness for the specular highlight.
const GLOSS = { ice: 0.8, glass: 0.85, crystal: 0.75, gold_block: 0.9, arena_tile: 0.42, arena_line: 0.34, candy: 0.6, candy_top: 0.6, gift: 0.32, gift_top: 0.32, lantern: 0.45, lantern_top: 0.3, star: 0.65, snow: 0.26, snow_side: 0.16, stone: 0.13, cobble: 0.1, mossy_cobble: 0.08, bricks: 0.09, dark_brick: 0.18, sandstone: 0.09, sandstone_top: 0.09, clay: 0.12, sand: 0.07, gravel: 0.09, planks: 0.07, crate: 0.12, crate_top: 0.1, canvas: 0.03, dirt: 0.02, grass_top: 0.1, grass_side: 0.05, cactus: 0.18, cactus_top: 0.18, leaves: 0.2, cherry_leaves: 0.18, pine_leaves: 0.2, snowy_pine: 0.22, lights: 0.4, bedrock: 0.05 };
const NATURAL = new Set(['sand', 'grass_top', 'grass_side', 'dirt', 'snow', 'snow_side', 'gravel', 'clay', 'sandstone_top']);
function buildNormalAtlas(renderer) {
  const flat = new Set(); for (const d of BLOCKS) if (d && d.tex && (d.cutout || d.kind !== 'cube')) for (const v of Object.values(d.tex)) flat.add(v);
  const layers = TEX_NAMES.length; const out = new Uint8Array(S * S * 4 * layers);
  const h = new Float32Array(S * S);
  TEX_NAMES.forEach((name, li) => {
    const src = TEX_DATA[name]; const bevel = !flat.has(name) && !name.startsWith('crack') && name !== 'water';
    const soft = NATURAL.has(name) ? 0.3 : 1; // ground blocks get a gentler edge so beaches and fields don't look tiled
    let mean = 0;
    for (let i = 0; i < S * S; i++) { const l = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255; h[i] = l; mean += l; }
    mean /= S * S; let v = 0; for (let i = 0; i < S * S; i++) v += (h[i] - mean) ** 2; const sd = Math.sqrt(v / (S * S)) || 1;
    const k = Math.min(1.6, 0.16 / sd); // even out bumpiness between busy and calm textures
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x; let hh = (h[i] - mean) * k;
      if (bevel) { const e = Math.min(x, y, S - 1 - x, S - 1 - y); hh -= (e === 0 ? 0.42 : e === 1 ? 0.1 : 0) * soft; }
      h[i] = hh;
    }
    let base = GLOSS[name]; if (base === undefined) base = name.startsWith('crest_') ? 0.5 : name.endsWith('_ore') ? 0.14 : name.includes('log') ? 0.05 : 0.06;
    const ore = name.endsWith('_ore') || name === 'crystal';
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const H = (xx, yy) => h[Math.min(S - 1, Math.max(0, yy)) * S + Math.min(S - 1, Math.max(0, xx))];
      const dx = (H(x + 1, y) - H(x - 1, y)) * 0.5, dy = (H(x, y + 1) - H(x, y - 1)) * 0.5;
      const str = 2.4; let nx = -dx * str, ny = dy * str, nz = 1; const L = Math.hypot(nx, ny, nz); nx /= L; ny /= L; nz /= L;
      const si = (y * S + x) * 4; const r = src[si] / 255, g = src[si + 1] / 255, b = src[si + 2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      let gl = base * (0.55 + (mx + mn) * 0.45);
      if (ore && mx - mn > 0.3 && mx > 0.35) gl = Math.max(gl, 0.75); // metallic flecks glint
      const di = li * S * S * 4 + ((S - 1 - y) * S + x) * 4;
      out[di] = Math.round((nx * 0.5 + 0.5) * 255); out[di + 1] = Math.round((ny * 0.5 + 0.5) * 255); out[di + 2] = Math.round((nz * 0.5 + 0.5) * 255); out[di + 3] = Math.round(clamp(gl, 0, 1) * 255);
    }
  });
  const t = new THREE.DataArrayTexture(out, S, S, layers);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.NoColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

// ---------- UI icons ----------
const TINT_ICON = { grass: 0x7fc85a, foliage: 0x5fae3e, autumn: 0xe8892e, pine: 0x4a7f55, birch: 0x80b860 };
function texCanvas(name, f = 1, tint = null, forceCut = false) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); const img = g.createImageData(S, S); const src = TEX_DATA[name];
  const tr = tint ? hexRgb(tint) : null; const isCut = forceCut || name.includes('leaves') || name === 'tall_grass' || name === 'fern' || name === 'glass' || name === 'lights' || name === 'snowy_pine';
  for (let i = 0; i < S * S; i++) {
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
  const d = BLOCKS[id]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const t = d.tex; const top = t.top || t.all, side = t.side || t.all; const tint = d.tint ? TINT_ICON[d.tint] : null;
  if (d.kind === 'cross') { g.drawImage(texCanvas(top, 1, tint, true), 8, 8, 48, 48); }
  else {
    g.setTransform(1.75, -0.875, 1.75, 0.875, 4, 18); g.drawImage(texCanvas(top, 1.0, tint), 0, 0);
    g.setTransform(1.75, 0.875, 0, 1.75, 4, 18); g.drawImage(texCanvas(side, 0.78, d.tint === 'grass' ? tint : (d.tint ? tint : null)), 0, 0);
    g.setTransform(1.75, -0.875, 0, 1.75, 32, 32); g.drawImage(texCanvas(side, 0.6, d.tint ? tint : null), 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  return (iconCache['b' + id] = c.toDataURL());
}
export function itemIcon(key) {
  if (key.startsWith('b:')) return blockIcon(+key.slice(2));
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const orb = (a, b, ring) => {
    const gr = g.createRadialGradient(24, 22, 3, 32, 32, 24); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2); g.fill();
    g.strokeStyle = ring; g.lineWidth = 4; g.beginPath(); g.ellipse(32, 32, 23, 8, -0.35, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.ellipse(32, 32, 9, 23, -0.35, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(24, 21, 6, 3.5, -0.6, 0, Math.PI * 2); g.fill();
  };
  const gem = (c1, c2, c3) => { g.fillStyle = c2; g.beginPath(); g.moveTo(32, 6); g.lineTo(52, 26); g.lineTo(40, 58); g.lineTo(24, 58); g.lineTo(12, 26); g.closePath(); g.fill(); g.fillStyle = c1; g.beginPath(); g.moveTo(32, 6); g.lineTo(40, 28); g.lineTo(32, 58); g.lineTo(24, 28); g.closePath(); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(32, 6); g.lineTo(12, 26); g.lineTo(24, 28); g.closePath(); g.fill(); };
  if (key === 'orb') orb('#7ff6e6', '#0f6f78', '#ffcf4a');
  else if (key === 'prism') orb('#e2b8ff', '#5a2aa8', '#fff0a0');
  else if (key === 'berry') {
    g.fillStyle = '#3f8f3a'; g.beginPath(); g.ellipse(36, 14, 12, 5, -0.5, 0, Math.PI * 2); g.fill();
    for (const [x, y] of [[24, 36], [40, 40], [32, 26]]) { const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 12); gr.addColorStop(0, '#ffd0e0'); gr.addColorStop(0.3, '#ff4a7a'); gr.addColorStop(1, '#a01040'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); }
  }
  else if (key === 'cobalt') gem('#a8d0ff', '#3f7bff', '#1f3f9a');
  else if (key === 'sunstone') gem('#fff2c0', '#ffb32a', '#c06a10');
  else if (key === 'crystal') gem('#f0e4ff', '#9b6bff', '#5a32b8');
  else if (key === 'coal') { g.fillStyle = '#1c1c22'; g.beginPath(); g.moveTo(14, 40); g.lineTo(22, 16); g.lineTo(44, 12); g.lineTo(54, 34); g.lineTo(40, 54); g.lineTo(20, 52); g.closePath(); g.fill(); g.fillStyle = '#3a3a44'; g.beginPath(); g.moveTo(22, 16); g.lineTo(44, 12); g.lineTo(34, 30); g.closePath(); g.fill(); }
  else if (key === 'stick') { g.strokeStyle = '#8a6038'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 50); g.lineTo(48, 14); g.stroke(); g.strokeStyle = '#b5834d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 46); g.lineTo(45, 15); g.stroke(); }
  else if (key.startsWith('pick_')) {
    const col = { pick_wood: ['#b5834d', '#8a6038'], pick_stone: ['#a8a8ac', '#6d6d72'], pick_cobalt: ['#7fb4ff', '#2a52c8'], pick_sun: ['#ffe58a', '#e0901a'] }[key];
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
  else if (key === 'crown') {
    const gr = g.createLinearGradient(0, 14, 0, 52); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffc83a'); gr.addColorStop(1, '#b07a12'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(10, 48); g.lineTo(8, 20); g.lineTo(22, 32); g.lineTo(32, 12); g.lineTo(42, 32); g.lineTo(56, 20); g.lineTo(54, 48); g.closePath(); g.fill();
    for (const [x, y, c] of [[32, 38, '#4ff0d8'], [19, 41, '#ff5f6d'], [45, 41, '#a07aff']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill(); }
  }
  return (iconCache[key] = c.toDataURL());
}
