import { B, BLOCKS, IS_OPAQUE, IS_AO } from './blocks.js';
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

// aInfo.w says what a face is: 0 a solid block, 255 a solid block under water, 100 leaves and plants, 150 the same under water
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
export function meshChunk(world, cx, cz, geos) {
  const [go, gc, gw] = geos; go.n = go.ni = gc.n = gc.ni = gw.n = gw.ni = 0; const x0 = cx * CS, z0 = cz * CS, seed = world.seed, tint = [255, 255, 255]; fill(world, x0, z0);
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
        const g = d.cutout ? gc : go, sway = Math.round(d.sway * 255), drop = d.liquidTop && PB[i + 1] !== b ? d.liquidTop : 0;
        for (let f = 0; f < 6; f++) {
          const n = i + DI[f], nb = PB[n]; if (IS_OPAQUE[nb]) continue; if (nb === b && (d.cutout || d.liquidTop)) continue; if (y === 0 && f === 3) continue; const F = FACES[f], U = DU[f], V = DV[f], layer = d.layers[f]; let fr = tr, fg = tg, fb = tb; if (b === B.GRASS && f === 3) fr = fg = fb = 255; g.ensure(4, 6);
          for (let k = 0; k < 4; k++) { if (!d.ao) { AO[k] = 3; continue; } const u = CU[k] ? U : -U, v = CV[k] ? V : -V, s1 = IS_AO[PB[n + u]], s2 = IS_AO[PB[n + v]]; AO[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + IS_AO[PB[n + u + v]]); }
          // natural ground is turned a different way in every block, so that no pattern repeats across a field
          const kind = d.cutout ? (nb === B.WATER ? 150 : 100) : nb === B.WATER ? 255 : 0, turns = TURNS[layer], rot = turns ? Math.floor(hash3(x * 3 + f, y, z * 5 + f, seed + 21) * 4) & turns : 0;
          for (let k = 0; k < 4; k++) { const c = F.c[k], q = (k + rot) & 3; g.v(lx + c[0], y + c[1] - (c[1] ? drop : 0), lz + c[2], F.n[0] * 127, F.n[1] * 127, F.n[2] * 127, CU[q] * 255, CV[q] * 255, fr, fg, fb, AO_LUT[AO[k]], d.cutout ? sway : rot * 85, emit, layer, kind, corner(n, CU[k] ? U : -U, CV[k] ? V : -V)); }
          g.quad(AO[0] + AO[2] < AO[1] + AO[3]);
        }
      } else if (d.kind === 'cross') {
        const layer = d.layers[0], ox = (hash3(x, y, z, seed + 1) - 0.5) * 0.3, oz = (hash3(x, y, z, seed + 2) - 0.5) * 0.3, hgt = b === B.TALL_GRASS || b === B.FERN ? 0.72 + hash3(x, y, z, seed + 3) * 0.3 : 0.92, s = Math.round(d.sway * 255), aoB = IS_AO[PB[i - 1]] ? 150 : 220, wet = PB[i + 1] === B.WATER ? 150 : 100, L = PL[i]; LIT[0] = (L & 15) * 17; LIT[1] = ((L >> 4) & 15) * 17; LIT[2] = ((L >> 8) & 15) * 17; LIT[3] = (L >> 12) * 17;
        for (let q = 0; q < 2; q++) {
          const ax = 0.08, az = q ? 0.92 : 0.08, bx = 0.92, bz = q ? 0.08 : 0.92; gc.ensure(4, 6);
          gc.v(lx + ax + ox, y, lz + az + oz, 0, 127, 0, 0, 0, tr, tg, tb, aoB, 0, emit, layer, wet, LIT); gc.v(lx + bx + ox, y, lz + bz + oz, 0, 127, 0, 255, 0, tr, tg, tb, aoB, 0, emit, layer, wet, LIT); gc.v(lx + bx + ox, y + hgt, lz + bz + oz, 0, 127, 0, 255, 255, tr, tg, tb, 255, s, emit, layer, wet, LIT); gc.v(lx + ax + ox, y + hgt, lz + az + oz, 0, 127, 0, 0, 255, tr, tg, tb, 255, s, emit, layer, wet, LIT); gc.quad(false);
        }
      }
    }
  }
}
