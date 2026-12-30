import { B, BLOCKS, IS_OPAQUE, IS_AO, isLeaves, isLog } from './blocks.js';
import { W, D, H } from './world.js';
import { hash3 } from './util.js';
import { DIM } from './light.js';
import { TURNS } from './textures.js';

export const CS = 32;
export class Geo {
  constructor(cap = 2048) { this.n = 0; this.ni = 0; this._alloc(cap, cap * 2); }
  _alloc(cap, icap) {
    const o = this;
    const np = new Float32Array(cap * 3), nn = new Int8Array(cap * 3), nu = new Uint8Array(cap * 2), nt = new Uint8Array(cap * 4), nf = new Uint8Array(cap * 4), nl = new Uint8Array(cap * 4), ni = new Uint32Array(icap);
    if (o.pos) { np.set(o.pos); nn.set(o.nor); nu.set(o.uv); nt.set(o.tint); nf.set(o.info); nl.set(o.light); ni.set(o.index); }
    o.pos = np; o.nor = nn; o.uv = nu; o.tint = nt; o.info = nf; o.light = nl; o.index = ni; o.cap = cap; o.icap = icap;
  }
  ensure(nv, nidx) { if (this.n + nv > this.cap || this.ni + nidx > this.icap) this._alloc(Math.max(this.cap * 2, this.n + nv + 16), Math.max(this.icap * 2, this.ni + nidx + 32)); }
  v(x, y, z, nx, ny, nz, u, vv, r, g, b, ao, sway, emit, layer, w, lit) {
    const n = this.n, p = n * 3, q = n * 4;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.nor[p] = nx; this.nor[p + 1] = ny; this.nor[p + 2] = nz;
    this.uv[n * 2] = u; this.uv[n * 2 + 1] = vv;
    this.tint[q] = r; this.tint[q + 1] = g; this.tint[q + 2] = b; this.tint[q + 3] = ao;
    this.info[q] = sway; this.info[q + 1] = emit; this.info[q + 2] = layer; this.info[q + 3] = w;
    this.light[q] = lit[0]; this.light[q + 1] = lit[1]; this.light[q + 2] = lit[2]; this.light[q + 3] = lit[3];
    this.n++;
  }
  // takes over everything another one has
  append(o) {
    this.ensure(o.n, o.ni); const n = this.n, m = o.n; this.pos.set(o.pos.subarray(0, m * 3), n * 3); this.nor.set(o.nor.subarray(0, m * 3), n * 3); this.uv.set(o.uv.subarray(0, m * 2), n * 2);
    for (const k of ['tint', 'info', 'light']) this[k].set(o[k].subarray(0, m * 4), n * 4); for (let i = 0; i < o.ni; i++) this.index[this.ni + i] = o.index[i] + n; this.n += m; this.ni += o.ni;
  }
  quad(flip) {
    const b = this.n - 4, i = this.ni, ix = this.index;
    if (flip) { ix[i] = b + 1; ix[i + 1] = b + 2; ix[i + 2] = b + 3; ix[i + 3] = b + 1; ix[i + 4] = b + 3; ix[i + 5] = b; }
    else { ix[i] = b; ix[i + 1] = b + 1; ix[i + 2] = b + 2; ix[i + 3] = b; ix[i + 4] = b + 2; ix[i + 5] = b + 3; }
    this.ni += 6;
  }
}

const FACES = [
  { n: [1, 0, 0], U: [0, 0, -1], V: [0, 1, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], U: [0, 0, 1], V: [0, 1, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], U: [1, 0, 0], V: [0, 0, -1], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], U: [1, 0, 0], V: [0, 0, 1], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], U: [1, 0, 0], V: [0, 1, 0], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], U: [-1, 0, 0], V: [0, 1, 0], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const CU = [0, 1, 1, 0], CV = [0, 0, 1, 1];
const AO_LUT = [100, 150, 205, 255];
const AUTUMN = [[226, 112, 28], [201, 62, 30], [236, 170, 40], [214, 120, 36], [190, 80, 40]].map((c) => c.map((v) => Math.round(Math.pow(v / 255, 2.2) * 255)));
const PINE = [44, 84, 54];
// Runeheim's birches turn gold rather than red
const GOLDEN = [[238, 196, 52], [226, 172, 34], [246, 214, 84], [214, 160, 40], [204, 184, 60]].map((c) => c.map((v) => Math.round(Math.pow(v / 255, 2.2) * 255)));

// aInfo.w says what a face is: 0 a solid block, 255 a solid block under water, 100 leaves and plants, 112 a twig of leaves, 150 plants under water
// The chunk and one block around it are first copied into a small padded box, so that looking at a neighbour is one step in an array.
const P = CS + 2, PY = H + 2, SX = P * PY, SZ = PY, PB = new Uint8Array(P * P * PY), PL = new Uint16Array(P * P * PY), LIT = [255, 0, 0, 0], AO = [0, 0, 0, 0];
const step = (v) => v[0] * SX + v[1] + v[2] * SZ, DI = FACES.map((f) => step(f.n)), DU = FACES.map((f) => step(f.U)), DV = FACES.map((f) => step(f.V));
function fill(world, x0, z0) {
  const data = world.data, L = world.light.L; for (let i = 0; i < P; i++) for (let j = 0; j < P; j++) { const x = x0 + i - 1, z = z0 + j - 1, o = (i * P + j) * PY; PB[o] = B.BEDROCK; PL[o] = 0; PB[o + PY - 1] = B.AIR; PL[o + PY - 1] = 15; if (x < 0 || z < 0 || x >= W || z >= D) { PB.fill(B.AIR, o + 1, o + PY - 1); PL.fill(15, o + 1, o + PY - 1); } else { const b = (x * D + z) * H; PB.set(data.subarray(b, b + H), o + 1); PL.set(L.subarray(b, b + H), o + 1); } }
}
// the light in a corner of a face: the average of the open cells that meet there
function corner(n, u, v) {
  let s = 0, r = 0, g = 0, b = 0, k = 0, q; if (DIM[PB[n]] < 15) { q = PL[n]; s = q & 15; r = (q >> 4) & 15; g = (q >> 8) & 15; b = q >> 12; k = 1; } const a = DIM[PB[n + u]] < 15, c = DIM[PB[n + v]] < 15; if (a) { q = PL[n + u]; s += q & 15; r += (q >> 4) & 15; g += (q >> 8) & 15; b += q >> 12; k++; } if (c) { q = PL[n + v]; s += q & 15; r += (q >> 4) & 15; g += (q >> 8) & 15; b += q >> 12; k++; } if ((a || c) && DIM[PB[n + u + v]] < 15) { q = PL[n + u + v]; s += q & 15; r += (q >> 4) & 15; g += (q >> 8) & 15; b += q >> 12; k++; } const m = k ? 17 / k : 0; LIT[0] = s * m; LIT[1] = r * m; LIT[2] = g * m; LIT[3] = b * m; return LIT;
}
// ---- shapes that are not plain cubes: roofs, fences, bars, carpets and things that hang on a wall
const KIND = new Uint8Array(256); for (const d of BLOCKS) if (d) KIND[d.id] = { roof: 4, fence: 5, pane: 6, flat: 7, hang: 8 }[d.kind] || (d.kind === 'cube' ? 1 : 0);
const packLit = (n) => { const q = PL[n]; LIT[0] = (q & 15) * 17; LIT[1] = ((q >> 4) & 15) * 17; LIT[2] = ((q >> 8) & 15) * 17; LIT[3] = (q >> 12) * 17; return LIT; };
// the lightest of some cells (a sloping roof lets no light through, so its own cell is dark)
const bestLit = (L) => { let b = L[0], v = -1; for (const n of L) { if (DIM[PB[n]] >= 15) continue; const q = PL[n], k = (q & 15) * 4 + ((q >> 4) & 15) + ((q >> 8) & 15) + (q >> 12); if (k > v) { v = k; b = n; } } return packLit(b); };
const RISE = [0, 0, 0, 0], TINT3 = [255, 255, 255];
// a flat face from three or four points, lit evenly; u runs level across the face and v runs up it
function face(g, lx, y, lz, P4, layer, ao, emit = 0, kind = 0, sway = 0, v0 = 0, vh = 1) {
  const [a, b, c] = P4; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
  const flat = Math.abs(ny) > 0.95, h = Math.hypot(nx, nz) || 1, tx = flat ? 1 : nz / h, tz = flat ? 0 : -nx / h; g.ensure(4, 6); for (let k = 0; k < 4; k++) { const p = P4[k] || P4[2]; const u = (p[0] - 0.5) * tx + (p[2] - 0.5) * tz + 0.5, v = flat ? (ny > 0 ? 1 - p[2] : p[2]) : (p[1] - v0) / vh; g.v(lx + p[0], y + p[1], lz + p[2], nx * 127, ny * 127, nz * 127, Math.max(0, Math.min(255, u * 255)), Math.max(0, Math.min(255, v * 255)), TINT3[0], TINT3[1], TINT3[2], ao, sway && p[1] < 0.5 ? sway : 0, emit, layer, kind, LIT); } g.quad(false);
}
function solidBox(g, lx, y, lz, x0, y0, z0, x1, y1, z1, layer, ao = 225, skip = 0) {
  const q = (...P4) => face(g, lx, y, lz, P4, layer, ao); if (!(skip & 1)) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); if (!(skip & 2)) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); if (!(skip & 4)) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (!(skip & 8)) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); if (!(skip & 16)) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); if (!(skip & 32)) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
}
const roofAt = (n) => KIND[PB[n]] === 4;
// which corners of a roof block stand high: the ones next to the next row up (or, for a lean-to, next to the wall)
function rise(i) {
  if (roofAt(i + 1) || IS_OPAQUE[PB[i + 1]]) { RISE.fill(1); return 4; } let n = 0; const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let k = 0; k < 4; k++) { const a = i + C[k][0] * SX, c = i + C[k][1] * SZ, e = a + C[k][1] * SZ; RISE[k] = roofAt(a + 1) || roofAt(c + 1) || roofAt(e + 1) ? 1 : 0; n += RISE[k]; } if (n) return n;
  for (let k = 0; k < 4; k++) { RISE[k] = IS_OPAQUE[PB[i + C[k][0] * SX]] || IS_OPAQUE[PB[i + C[k][1] * SZ]] ? 1 : 0; n += RISE[k]; } if (n && n < 4) return n; n = 0;
  for (let k = 0; k < 4; k++) { const a = i + C[k][0] * SX, c = i + C[k][1] * SZ; RISE[k] = roofAt(a) && roofAt(c) && roofAt(a + C[k][1] * SZ) ? 1 : 0; n += RISE[k]; } return n;
}
// steep roofs: where roof blocks stand on top of each other, the whole pile leans in as one smooth face, so that towers get tall spires
function steep(g, i, lx, y, lz, d) {
  let up = 0, dn = 0; while (up < 4 && roofAt(i + up + 1)) up++; while (dn < 4 && roofAt(i - dn - 1)) dn++; const n = up + dn + 1; if (n < 2 || n > 4) return false;
  const free = (m) => { for (let k = -dn; k <= up; k++) if (roofAt(i + m + k) || IS_OPAQUE[PB[i + m + k]]) return false; return !roofAt(i + m + up + 1); }; const E = free(SX), Wt = free(-SX), S = free(SZ), N = free(-SZ); if (!E && !Wt && !S && !N) return false;
  const f0 = dn / n, f1 = (dn + 1) / n, sx = E && Wt ? 0.5 : 1, sz = N && S ? 0.5 : 1; const x0b = Wt ? f0 * sx : 0, x0t = Wt ? f1 * sx : 0, x1b = E ? 1 - f0 * sx : 1, x1t = E ? 1 - f1 * sx : 1, z0b = N ? f0 * sz : 0, z0t = N ? f1 * sz : 0, z1b = S ? 1 - f0 * sz : 1, z1t = S ? 1 - f1 * sz : 1;
  const layer = d.layers[2], under = d.layers[3]; TINT3[0] = TINT3[1] = TINT3[2] = 255; bestLit([i + SX, i - SX, i + SZ, i - SZ, i + 1 + (up ? 0 : 0), i + up + 1]); const q = (P4, l = layer) => face(g, lx, y, lz, P4, l, 255);
  if (E) q([[x1b, 0, z1b], [x1b, 0, z0b], [x1t, 1, z0t], [x1t, 1, z1t]]); if (Wt) q([[x0b, 0, z0b], [x0b, 0, z1b], [x0t, 1, z1t], [x0t, 1, z0t]]); if (S) q([[x0b, 0, z1b], [x1b, 0, z1b], [x1t, 1, z1t], [x0t, 1, z1t]]); if (N) q([[x1b, 0, z0b], [x0b, 0, z0b], [x0t, 1, z0t], [x1t, 1, z0t]]);
  if (!up && x1t - x0t > 0.01 && z1t - z0t > 0.01) q([[x0t, 1, z1t], [x1t, 1, z1t], [x1t, 1, z0t], [x0t, 1, z0t]]);
  for (const [m, o, a, b, c, e] of [[SX, E, [1, 0, z1b], [1, 0, z0b], [1, 1, z0t], [1, 1, z1t]], [-SX, Wt, [0, 0, z0b], [0, 0, z1b], [0, 1, z1t], [0, 1, z0t]], [SZ, S, [x0b, 0, 1], [x1b, 0, 1], [x1t, 1, 1], [x0t, 1, 1]], [-SZ, N, [x1b, 0, 0], [x0b, 0, 0], [x0t, 1, 0], [x1t, 1, 0]]]) if (!o && !IS_OPAQUE[PB[i + m]] && !roofAt(i + m)) q([a, b, c, e], under);
  if (!dn && !IS_OPAQUE[PB[i - 1]]) { bestLit([i - 1, i + SX - 1, i - SX - 1, i + SZ - 1, i - SZ - 1]); q([[x0b, 0, z0b], [x1b, 0, z0b], [x1b, 0, z1b], [x0b, 0, z1b]], under); } return true;
}
function roof(g, i, lx, y, lz, d) {
  if ((roofAt(i + 1) || roofAt(i - 1)) && steep(g, i, lx, y, lz, d)) return;
  const layer = d.layers[2], under = d.layers[3], n = rise(i), h = RISE, c0 = [0, h[0], 0], c1 = [1, h[1], 0], c2 = [1, h[2], 1], c3 = [0, h[3], 1]; TINT3[0] = TINT3[1] = TINT3[2] = 255; const open = [i + 1, i + SX, i - SX, i + SZ, i - SZ]; const q = (...P4) => face(g, lx, y, lz, P4, layer, 255);
  bestLit(open);
  if (n === 0) { // the ridge at the very top, or a single block: a little peak
    const ax = roofAt(i + SX - 1) || roofAt(i - SX - 1), az = roofAt(i + SZ - 1) || roofAt(i - SZ - 1), x = 0.5;
    if (ax && !az) { q([0, 0, 0], [0, 0, 1], [x, 0.5, 1], [x, 0.5, 0]); q([1, 0, 1], [1, 0, 0], [x, 0.5, 0], [x, 0.5, 1]); q([0, 0, 1], [1, 0, 1], [x, 0.5, 1]); q([1, 0, 0], [0, 0, 0], [x, 0.5, 0]); }
    else if (az && !ax) { q([1, 0, 0], [0, 0, 0], [0, 0.5, x], [1, 0.5, x]); q([0, 0, 1], [1, 0, 1], [1, 0.5, x], [0, 0.5, x]); q([1, 0, 1], [1, 0, 0], [1, 0.5, x]); q([0, 0, 0], [0, 0, 1], [0, 0.5, x]); }
    else { const p = [x, ax ? 1 : 0.6, x]; q([0, 0, 1], [1, 0, 1], p); q([1, 0, 1], [1, 0, 0], p); q([1, 0, 0], [0, 0, 0], p); q([0, 0, 0], [0, 0, 1], p); }
  } else if (n === 4) q(c3, c2, c1, c0);
  else if (n === 2 && h[0] !== h[2]) q(c3, c2, c1, c0); // one even slope
  else { const odd = n === 1 ? h.indexOf(1) : n === 3 ? h.indexOf(0) : 0; if (odd % 2 === 0) { q(c3, c2, c0); q(c2, c1, c0); } else { q(c3, c2, c1); q(c3, c1, c0); } }
  // what is left of the upright sides, and the boards underneath
  const side = (m, a, b) => { if (IS_OPAQUE[PB[i + m]] || (a[1] === 0 && b[1] === 0)) return; bestLit([i + m, i - 1, i + m - 1]); const P4 = [[a[0], 0, a[2]], [b[0], 0, b[2]]]; if (b[1]) P4.push(b); if (a[1]) P4.push(a); face(g, lx, y, lz, P4, under, 190); };
  side(SX, c2, c1); side(-SX, c0, c3); side(SZ, c3, c2); side(-SZ, c1, c0); if (!IS_OPAQUE[PB[i - 1]]) { bestLit([i - 1, i + SX - 1, i - SX - 1, i + SZ - 1, i - SZ - 1]); face(g, lx, y, lz, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], under, 190); }
}
const joins = (b) => IS_OPAQUE[b] || KIND[b] === 5 || KIND[b] === 6;
// Trees are not cubes. The corners of leaf blocks are pulled towards the middle of the tree (where eight blocks meet, away from the empty ones) and
// pushed about a little, always the same way for the same corner, so that crowns get round and lumpy and no gap opens between two blocks.
const LEAF = new Uint8Array(256); for (const d of BLOCKS) if (d && isLeaves(d.id)) LEAF[d.id] = 1;
// how round the free edges of a block are: 0 a little (stones, planks), 1 like a tree trunk, 2 soft (earth, sand, snow)
const EDGE = new Uint8Array(256); for (const d of BLOCKS) if (d) EDGE[d.id] = isLog(d.id) ? 1 : ['grass', 'sand', 'snow', 'dirt'].includes(d.sound) ? 2 : 0;
const LV = [0, 0, 0]; export const LOOKS = { leaves: 2 }; // how fluffy: 0 cubes, 1 round, 2 round with twigs sticking out
function leafPos(i0, wx, wy, wz, seed) { // i0: the block of which this is the lowest corner (so the eight blocks round the corner are i0 and the ones before it)
  let dx = 0, dy = 0, dz = 0, n = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const q = PB[i0 - a * SX - b - c * SZ]; if (LEAF[q] || IS_OPAQUE[q]) { dx += a ? -1 : 1; dy += b ? -1 : 1; dz += c ? -1 : 1; n++; if (!LEAF[q]) { LV[0] = LV[1] = LV[2] = 0; return LV; } } }
  if (n === 8 || n === 0) { LV[0] = LV[1] = LV[2] = 0; return LV; } const k = 0.085, h = hash3(wx, wy, wz, seed + 77), h2 = hash3(wz, wx, wy, seed + 91); LV[0] = dx * k + (h - 0.5) * 0.22; LV[1] = dy * k * 0.9 + (h2 - 0.5) * 0.2; LV[2] = dz * k + (((h * 7.31) % 1) - 0.5) * 0.22; return LV;
}
// little twigs with leaves on, standing out of the crown. They come last in the piece of land they belong to, so that they can be left out far away (terrain.js)
const TW = new Geo(4096);
function twigs(g, i, lx, y, lz, wx, wz, seed, tr, tg, tb, layer, sway) {
  let ox = 0, oy = 0, oz = 0, n = 0, wood = 0; for (let f = 0; f < 6; f++) { const q = PB[i + DI[f]]; if (LEAF[q]) continue; if (IS_OPAQUE[q]) { wood++; continue; } ox += FACES[f].n[0]; oy += FACES[f].n[1]; oz += FACES[f].n[2]; n++; } if (!n) return;
  const l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l; let best = PL[i], v = -1; for (let f = 0; f < 6; f++) { const q = PB[i + DI[f]]; if (LEAF[q] || IS_OPAQUE[q]) continue; const u = PL[i + DI[f]], s = (u & 15) * 4 + ((u >> 4) & 15); if (s > v) { v = s; best = u; } } LIT[0] = (best & 15) * 17; LIT[1] = ((best >> 4) & 15) * 17; LIT[2] = ((best >> 8) & 15) * 17; LIT[3] = (best >> 12) * 17;
  for (let k = 0; k < 2; k++) { const h1 = hash3(wx, y * 2 + k, wz, seed + 5), h2 = hash3(wz, wx, y * 2 + k, seed + 6), h3 = (h1 * 13.7) % 1, a = h1 * 6.283 + k * 1.57, t = (h2 - 0.5) * 1.1, r = 0.62 + h3 * 0.2, ux = Math.cos(a), uz = Math.sin(a), vx = -Math.sin(a) * Math.sin(t), vy = Math.cos(t), vz = Math.cos(a) * Math.sin(t), cx = lx + 0.5 + ox * 0.3 + (h3 - 0.5) * 0.3, cy = y + 0.5 + oy * 0.28 + (h2 - 0.5) * 0.25, cz = lz + 0.5 + oz * 0.3 + (h1 - 0.5) * 0.3; const nx = ox * 0.8, ny = Math.max(oy, -0.2) * 0.8 + 0.42, nz = oz * 0.8, nl = 127 / (Math.hypot(nx, ny, nz) || 1), m = 0.92 + h3 * 0.16; g.ensure(4, 6);
    for (let c = 0; c < 4; c++) { const p = CU[c] * 2 - 1, q = CV[c] * 2 - 1; g.v(cx + (ux * p + vx * q) * r, cy + vy * q * r, cz + (uz * p + vz * q) * r, nx * nl, ny * nl, nz * nl, CU[c] * 255, CV[c] * 255, Math.min(255, tr * m), Math.min(255, tg * m), Math.min(255, tb * m), 235, sway, 0, layer, 112, LIT); } g.quad(false); }
}
function shape(go, gc, i, lx, y, lz, d, tr, tg, tb) {
  const k = KIND[d.id], layer = d.layers[0]; if (k === 4) { roof(go, i, lx, y, lz, d); return; } TINT3[0] = tr; TINT3[1] = tg; TINT3[2] = tb; packLit(i); if (DIM[d.id] >= 15) bestLit([i + 1, i + SX, i - SX, i + SZ, i - SZ]);
  const E = joins(PB[i + SX]), Wt = joins(PB[i - SX]), S = joins(PB[i + SZ]), N = joins(PB[i - SZ]);
  if (k === 5) { const w = d.wide ? 0.31 : 0.375, m = 1 - w, a = d.wide ? 0.34 : 0.44, b = 1 - a, straight = (E && Wt && !S && !N) || (S && N && !E && !Wt); if (!straight || !d.wide) solidBox(go, lx, y, lz, w, 0, w, m, 1, m, layer); for (const [y0, y1] of d.wide ? [[0, 0.14], [0.78, 0.96]] : [[0.36, 0.52], [0.74, 0.9]]) { if (E) solidBox(go, lx, y, lz, straight && d.wide ? 0.5 : m, y0, a, 1, y1, b, layer, 225, 3); if (Wt) solidBox(go, lx, y, lz, 0, y0, a, straight && d.wide ? 0.5 : w, y1, b, layer, 225, 3); if (S) solidBox(go, lx, y, lz, a, y0, straight && d.wide ? 0.5 : m, b, y1, 1, layer, 225, 48); if (N) solidBox(go, lx, y, lz, a, y0, 0, b, y1, straight && d.wide ? 0.5 : w, layer, 225, 48); } if (d.wide && straight) for (const t of [0.12, 0.62]) { if (E) solidBox(go, lx, y, lz, t, 0.14, 0.4, t + 0.26, 0.78, 0.6, layer, 215, 12); else solidBox(go, lx, y, lz, 0.4, 0.14, t, 0.6, 0.78, t + 0.26, layer, 215, 12); } return; }
  if (k === 6) { const any = E || Wt || S || N; const x0 = Wt || !any ? 0 : 0.5, x1 = E || !any ? 1 : 0.5, z0 = N || !any ? 0 : 0.5, z1 = S || !any ? 1 : 0.5; if (x1 > x0) { face(gc, lx, y, lz, [[x0, 0, 0.52], [x1, 0, 0.52], [x1, 1, 0.52], [x0, 1, 0.52]], layer, 235, 0, 100); face(gc, lx, y, lz, [[x1, 0, 0.48], [x0, 0, 0.48], [x0, 1, 0.48], [x1, 1, 0.48]], layer, 235, 0, 100); } if (z1 > z0) { face(gc, lx, y, lz, [[0.52, 0, z1], [0.52, 0, z0], [0.52, 1, z0], [0.52, 1, z1]], layer, 235, 0, 100); face(gc, lx, y, lz, [[0.48, 0, z0], [0.48, 0, z1], [0.48, 1, z1], [0.48, 1, z0]], layer, 235, 0, 100); } return; }
  if (k === 7) { solidBox(go, lx, y, lz, 0, 0, 0, 1, 0.055, 1, layer, 235, 8); return; }
  // hanging: on the first wall behind it, or from the ceiling. T turns "along the wall, up, away from the wall" into the block's own axes
  const wl = [[SZ, 0], [-SZ, 1], [SX, 2], [-SX, 3]].find(([m]) => IS_OPAQUE[PB[i + m]]), s = wl ? wl[1] : 1; const T = (u, h, w) => (s === 0 ? [1 - u, h, 1 - w] : s === 1 ? [u, h, w] : s === 2 ? [1 - w, h, u] : [w, h, 1 - u]); const sway = Math.round(d.sway * 255);
  if (d.sill) {
    const a = T(0.03, 0.5, 0.02), b = T(0.97, 0.74, 0.32); TINT3[0] = TINT3[1] = TINT3[2] = 255; solidBox(go, lx, y, lz, Math.min(a[0], b[0]), 0.5, Math.min(a[2], b[2]), Math.max(a[0], b[0]), 0.74, Math.max(a[2], b[2]), d.layers[0], 225);
    for (const w of [0.09, 0.25]) face(gc, lx, y, lz, [T(0, 0.66, w), T(1, 0.66, w), T(1, 1.4, w), T(0, 1.4, w)], d.layers[2], 255, 0, 100, 0, 0.66, 0.74); return;
  }
  if (wl) { face(gc, lx, y, lz, [T(0, 0, 0.05), T(1, 0, 0.05), T(1, 1, 0.05), T(0, 1, 0.05)], layer, 240, 0, 100, sway >> 1); return; }
  for (const w of [0.52, 0.48]) face(gc, lx, y, lz, w > 0.5 ? [[0, 0, w], [1, 0, w], [1, 1, w], [0, 1, w]] : [[1, 0, w], [0, 0, w], [0, 1, w], [1, 1, w]], layer, 240, 0, 100, sway);
}
export function meshChunk(world, cx, cz, geos) {
  const [go, gc, gw] = geos; go.n = go.ni = gc.n = gc.ni = gw.n = gw.ni = 0; TW.n = TW.ni = 0; const x0 = cx * CS, z0 = cz * CS, seed = world.seed, tint = [255, 255, 255]; fill(world, x0, z0);
  for (let lx = 0; lx < CS; lx++) for (let lz = 0; lz < CS; lz++) {
    const x = x0 + lx, z = z0 + lz, col = x * D + z, pc = ((lx + 1) * P + lz + 1) * PY + 1; let top = H - 1; while (top > 0 && PB[pc + top] === B.AIR) top--;
    for (let y = 0; y <= top; y++) {
      const i = pc + y, b = PB[i]; if (b === B.AIR) continue; const d = BLOCKS[b];
      // a block walled in on all sides has nothing to show
      if (d.opaque && IS_OPAQUE[PB[i + SX]] && IS_OPAQUE[PB[i - SX]] && IS_OPAQUE[PB[i + SZ]] && IS_OPAQUE[PB[i - SZ]] && IS_OPAQUE[PB[i + 1]] && IS_OPAQUE[PB[i - 1]]) continue;
      if (d.kind === 'liquid') {
        const above = PB[i + 1], surf = above !== B.WATER && above !== B.ICE, up = surf ? 0.875 : 1;
        for (let f = 0; f < 6; f++) {
          const F = FACES[f], n = i + DI[f], nb = PB[n]; if (nb === B.WATER || IS_OPAQUE[nb] || nb === B.ICE) continue; if (f === 3 && nb !== B.AIR) continue; gw.ensure(4, 6);
          for (let k = 0; k < 4; k++) {
            // shoreline: any solid block touching this corner of the surface makes foam; and how deep the water is here
            const c = F.c[k], u = CU[k] ? DU[f] : -DU[f], v = CV[k] ? DV[f] : -DV[f]; let sh = 0, dp = 0; if (surf && c[1] === 1) { const q = i + (c[0] - 1) * SX + (c[2] - 1) * SZ; for (let a = 0; a < 2; a++) for (let e = 0; e < 2; e++) { const w = q + a * SX + e * SZ, nb2 = PB[w]; if (f === 2 && nb2 !== B.WATER && nb2 !== B.AIR && nb2 !== B.ICE) sh = 255; let m = 0; if (nb2 === B.AIR && (x + c[0] - 1 + a < 0 || z + c[2] - 1 + e < 0 || x + c[0] - 1 + a >= W || z + c[2] - 1 + e >= D)) m = 16; else while (m < 16 && PB[w - m] === B.WATER) m++; dp += m; } dp = Math.min(255, dp * 3.985); }
            gw.v(lx + c[0], y + (c[1] === 1 ? up : 0), lz + c[2], F.n[0] * 127, F.n[1] * 127, F.n[2] * 127, CU[k] * 255, CV[k] * 255, 255, 255, 255, 255, c[1] === 1 && surf ? 255 : 0, dp, 0, sh, corner(n, u, v));
          } gw.quad(false);
        } continue;
      }
      const vr = 0.97 + hash3(x, y, z, seed) * 0.06, fo = world.foliageTint, q3 = col * 3;
      if (d.tint === 'grass') { tint[0] = world.grassTint[q3]; tint[1] = world.grassTint[q3 + 1]; tint[2] = world.grassTint[q3 + 2]; } else if (d.tint === 'foliage') { tint[0] = fo[q3]; tint[1] = fo[q3 + 1]; tint[2] = fo[q3 + 2]; }
      else if (d.tint === 'birch') { tint[0] = Math.min(255, fo[q3] * 1.25 + 12); tint[1] = Math.min(255, fo[q3 + 1] * 1.2); tint[2] = fo[q3 + 2]; } else if (d.tint === 'pine') { tint[0] = PINE[0] * 0.7 + fo[q3] * 0.3; tint[1] = PINE[1] * 0.7 + fo[q3 + 1] * 0.3; tint[2] = PINE[2] * 0.7 + fo[q3 + 2] * 0.3; }
      else if (d.tint === 'autumn') { const T = world.norse ? GOLDEN : AUTUMN, a = T[Math.floor(hash3(x >> 2, y >> 1, z >> 2, seed + 9) * T.length)]; tint[0] = a[0]; tint[1] = a[1]; tint[2] = a[2]; } else tint[0] = tint[1] = tint[2] = 255;
      const tr = Math.min(255, tint[0] * vr) | 0, tg = Math.min(255, tint[1] * vr) | 0, tb = Math.min(255, tint[2] * vr) | 0, emit = Math.round(d.emissive * 255);
      if (d.kind === 'cube') {
        const g = d.cutout ? gc : go, sway = Math.round(d.sway * 255), drop = d.liquidTop && PB[i + 1] !== b ? d.liquidTop : 0, soft = LEAF[b] && LOOKS.leaves > 0;
        for (let f = 0; f < 6; f++) {
          const n = i + DI[f], nb = PB[n]; if (IS_OPAQUE[nb]) continue; if (nb === b && (d.cutout || d.liquidTop)) continue; if (y === 0 && f === 3) continue; const F = FACES[f], U = DU[f], V = DV[f], layer = d.layers[f]; let fr = tr, fg = tg, fb = tb; if (b === B.GRASS && f === 3) fr = fg = fb = 255; g.ensure(4, 6);
          for (let k = 0; k < 4; k++) { if (!d.ao) { AO[k] = 3; continue; } const u = CU[k] ? U : -U, v = CV[k] ? V : -V, s1 = IS_AO[PB[n + u]], s2 = IS_AO[PB[n + v]]; AO[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + IS_AO[PB[n + u + v]]); }
          // natural ground is turned a different way in every block, so that no pattern repeats across a field
          const kind = d.cutout ? (nb === B.WATER ? 150 : 100) : nb === B.WATER ? 255 : d.night && f !== 2 && f !== 3 ? (d.night === 1 ? 60 : 90) + ((PL[n] & 15) + 1 < (PL[i - DI[f]] & 15) ? 10 : 0) : 0 /* + 10: this is the side in the room */, turns = TURNS[layer], rot = turns ? Math.floor(hash3(x * 3 + f, y, z * 5 + f, seed + 21) * 4) & turns : 0;
          if (soft) { for (let k = 0; k < 4; k++) { const c = F.c[k], q = (k + rot) & 3, L = leafPos(i + c[0] * SX + c[1] + c[2] * SZ, x + c[0], y + c[1], z + c[2], seed), ex = L[0], ey = L[1], ez = L[2], w = 0.62, nl = 127 / Math.hypot(F.n[0] - ex * 5 * w, F.n[1] - ey * 5 * w + 0.12, F.n[2] - ez * 5 * w); corner(n, CU[k] ? U : -U, CV[k] ? V : -V); g.v(lx + c[0] + ex, y + c[1] + ey, lz + c[2] + ez, (F.n[0] - ex * 5 * w) * nl, (F.n[1] - ey * 5 * w + 0.12) * nl, (F.n[2] - ez * 5 * w) * nl, CU[q] * 255, CV[q] * 255, fr, fg, fb, AO_LUT[AO[k]], sway, emit, layer, kind, LIT); } g.quad(AO[0] + AO[2] < AO[1] + AO[3]); continue; }
          // an edge with nothing behind it and nothing next to it catches the light (bits: right, left, top, bottom)
          const free = d.cutout ? 0 : (!IS_OPAQUE[PB[i + U]] && !IS_OPAQUE[PB[n + U]] ? 1 : 0) | (!IS_OPAQUE[PB[i - U]] && !IS_OPAQUE[PB[n - U]] ? 2 : 0) | (!IS_OPAQUE[PB[i + V]] && !IS_OPAQUE[PB[n + V]] ? 4 : 0) | (!IS_OPAQUE[PB[i - V]] && !IS_OPAQUE[PB[n - V]] ? 8 : 0);
          for (let k = 0; k < 4; k++) { const c = F.c[k], q = (k + rot) & 3; g.v(lx + c[0], y + c[1] - (c[1] ? drop : 0), lz + c[2], F.n[0] * 127, F.n[1] * 127, F.n[2] * 127, CU[q] * 255, CV[q] * 255, fr, fg, fb, AO_LUT[AO[k]], d.cutout ? sway : rot + free * 4 + (free ? EDGE[b] * 64 : 0), emit, layer, kind, corner(n, CU[k] ? U : -U, CV[k] ? V : -V)); }
          g.quad(AO[0] + AO[2] < AO[1] + AO[3]);
        }
        if (soft && LOOKS.leaves > 1 && PB[i + 1] !== B.WATER) twigs(TW, i, lx, y, lz, x, z, seed, tr, tg, tb, d.layers[0], sway);
      } else if (KIND[b] > 3) shape(go, gc, i, lx, y, lz, d, tr, tg, tb);
      else if (d.kind === 'cross') {
        const layer = d.layers[0], ox = d.straight ? 0 : (hash3(x, y, z, seed + 1) - 0.5) * 0.3, oz = d.straight ? 0 : (hash3(x, y, z, seed + 2) - 0.5) * 0.3, hgt = d.straight ? 1 : b === B.TALL_GRASS || b === B.FERN ? 0.72 + hash3(x, y, z, seed + 3) * 0.3 : 0.92, s = Math.round(d.sway * 255), aoB = IS_AO[PB[i - 1]] ? 150 : 220, wet = PB[i + 1] === B.WATER ? 150 : 100, L = PL[i]; LIT[0] = (L & 15) * 17; LIT[1] = ((L >> 4) & 15) * 17; LIT[2] = ((L >> 8) & 15) * 17; LIT[3] = (L >> 12) * 17;
        for (let q = 0; q < 2; q++) {
          const ax = 0.08, az = q ? 0.92 : 0.08, bx = 0.92, bz = q ? 0.08 : 0.92; gc.ensure(4, 6);
          gc.v(lx + ax + ox, y, lz + az + oz, 0, 127, 0, 0, 0, tr, tg, tb, aoB, 0, emit, layer, wet, LIT); gc.v(lx + bx + ox, y, lz + bz + oz, 0, 127, 0, 255, 0, tr, tg, tb, aoB, 0, emit, layer, wet, LIT); gc.v(lx + bx + ox, y + hgt, lz + bz + oz, 0, 127, 0, 255, 255, tr, tg, tb, 255, s, emit, layer, wet, LIT); gc.v(lx + ax + ox, y + hgt, lz + az + oz, 0, 127, 0, 0, 255, tr, tg, tb, 255, s, emit, layer, wet, LIT); gc.quad(false);
        }
      }
    }
  }
  gc.plain = gc.ni; if (TW.n) gc.append(TW);
}
