import { B, BLOCKS, IS_OPAQUE, IS_CUBE, IS_AO, IS_CROSS } from './blocks.js';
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
const LIT = [255, 0, 0, 0];
export function meshChunk(world, cx, cz, geos) {
  const [go, gc, gw] = geos; go.n = go.ni = gc.n = gc.ni = gw.n = gw.ni = 0;
  const data = world.data, L = world.light.L, x0 = cx * CS, z0 = cz * CS;
  // the light in a corner of a face: the average of the open cells that meet there
  let ls = 0, lr = 0, lg = 0, lb = 0, ln = 0;
  const lamp = (x, y, z) => { if (y >= H || x < 0 || z < 0 || x >= W || z >= D) { ls += 15; ln++; return true; } if (y < 0) return false; const i = (x * D + z) * H + y; if (DIM[data[i]] >= 15) return false; const v = L[i]; ls += v & 15; lr += (v >> 4) & 15; lg += (v >> 8) & 15; lb += v >> 12; ln++; return true; };
  const corner = (nx, ny, nz, ux, uy, uz, vx, vy, vz) => { ls = lr = lg = lb = ln = 0; lamp(nx, ny, nz); const a = lamp(nx + ux, ny + uy, nz + uz), b = lamp(nx + vx, ny + vy, nz + vz); if (a || b) lamp(nx + ux + vx, ny + uy + vy, nz + uz + vz); const m = ln ? 17 / ln : 0; LIT[0] = ls * m; LIT[1] = lr * m; LIT[2] = lg * m; LIT[3] = lb * m; return LIT; };
  const cell = (x, y, z) => { ls = lr = lg = lb = ln = 0; lamp(x, y, z); LIT[0] = ls * 17; LIT[1] = lr * 17; LIT[2] = lg * 17; LIT[3] = lb * 17; return LIT; };
  // how deep the water is under its surface at y
  const deep = (x, y, z) => { let k = 0; while (k < 16 && get(x, y - k, z) === B.WATER) k++; if (x < 0 || z < 0 || x >= W || z >= D) return 16; return k; };
  const get = (x, y, z) => { if (y < 0) return B.BEDROCK; if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return B.AIR; return data[(x * D + z) * H + y]; };
  const occ = (x, y, z) => IS_AO[get(x, y, z)];
  const seed = world.seed;
  let ymax = 1;
  for (let x = x0; x < x0 + CS; x++) for (let z = z0; z < z0 + CS; z++) { const base = (x * D + z) * H; for (let y = H - 1; y > ymax; y--) if (data[base + y] !== B.AIR) { ymax = y; break; } }
  const tint = [255, 255, 255];
  for (let x = x0; x < x0 + CS; x++) {
    for (let z = z0; z < z0 + CS; z++) {
      const col = x * D + z, base = col * H;
      for (let y = 0; y <= ymax; y++) {
        const b = data[base + y]; if (b === B.AIR) continue;
        const d = BLOCKS[b];
        const lx = x - x0, lz = z - z0;
        const vr = 0.97 + hash3(x, y, z, seed) * 0.06;
        // tint
        if (d.tint === 'grass') { tint[0] = world.grassTint[col * 3]; tint[1] = world.grassTint[col * 3 + 1]; tint[2] = world.grassTint[col * 3 + 2]; }
        else if (d.tint === 'foliage') { tint[0] = world.foliageTint[col * 3]; tint[1] = world.foliageTint[col * 3 + 1]; tint[2] = world.foliageTint[col * 3 + 2]; }
        else if (d.tint === 'birch') { tint[0] = Math.min(255, world.foliageTint[col * 3] * 1.25 + 12); tint[1] = Math.min(255, world.foliageTint[col * 3 + 1] * 1.2); tint[2] = world.foliageTint[col * 3 + 2]; }
        else if (d.tint === 'pine') { tint[0] = (PINE[0] * 0.7 + world.foliageTint[col * 3] * 0.3); tint[1] = (PINE[1] * 0.7 + world.foliageTint[col * 3 + 1] * 0.3); tint[2] = (PINE[2] * 0.7 + world.foliageTint[col * 3 + 2] * 0.3); }
        else if (d.tint === 'autumn') { const P = world.norse ? GOLDEN : AUTUMN; const a = P[Math.floor(hash3(x >> 2, y >> 1, z >> 2, seed + 9) * P.length)]; tint[0] = a[0]; tint[1] = a[1]; tint[2] = a[2]; }
        else { tint[0] = tint[1] = tint[2] = 255; }
        const tr = Math.min(255, tint[0] * vr) | 0, tg = Math.min(255, tint[1] * vr) | 0, tb = Math.min(255, tint[2] * vr) | 0;
        const emit = Math.round(d.emissive * 255);
        if (d.kind === 'cube') {
          const g = d.cutout ? gc : go; const sway = Math.round(d.sway * 255); const drop = d.liquidTop && get(x, y + 1, z) !== b ? d.liquidTop : 0;
          for (let f = 0; f < 6; f++) {
            const F = FACES[f]; const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
            const nb = get(nx, ny, nz);
            if (IS_OPAQUE[nb]) continue;
            if (nb === b && (d.cutout || d.liquidTop)) continue;
            if (y === 0 && f === 3) continue;
            const layer = d.layers[f];
            let fr = tr, fg = tg, fb = tb;
            if (b === B.GRASS && f === 3) { fr = fg = fb = 255; }
            g.ensure(4, 6);
            const ao = [0, 0, 0, 0];
            for (let k = 0; k < 4; k++) {
              if (!d.ao) { ao[k] = 3; continue; }
              const su = CU[k] ? 1 : -1, sv = CV[k] ? 1 : -1;
              const ux = F.U[0] * su, uy = F.U[1] * su, uz = F.U[2] * su, vx = F.V[0] * sv, vy = F.V[1] * sv, vz = F.V[2] * sv;
              const s1 = occ(nx + ux, ny + uy, nz + uz), s2 = occ(nx + vx, ny + vy, nz + vz), cc = occ(nx + ux + vx, ny + uy + vy, nz + uz + vz);
              ao[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
            }
            const kind = d.cutout ? (nb === B.WATER ? 150 : 100) : nb === B.WATER ? 255 : 0;
            // natural ground is turned a different way in every block, so that no pattern repeats across a field
            const turns = TURNS[layer], rot = turns ? Math.floor(hash3(x * 3 + f, y, z * 5 + f, seed + 21) * 4) & turns : 0;
            for (let k = 0; k < 4; k++) {
              const c = F.c[k], su = CU[k] ? 1 : -1, sv = CV[k] ? 1 : -1, q = (k + rot) & 3;
              g.v(lx + c[0], y + c[1] - (c[1] ? drop : 0), lz + c[2], F.n[0] * 127, F.n[1] * 127, F.n[2] * 127, CU[q] * 255, CV[q] * 255, fr, fg, fb, AO_LUT[ao[k]], d.cutout ? sway : rot * 85, emit, layer, kind, corner(nx, ny, nz, F.U[0] * su, F.U[1] * su, F.U[2] * su, F.V[0] * sv, F.V[1] * sv, F.V[2] * sv));
            }
            g.quad(ao[0] + ao[2] < ao[1] + ao[3]);
          }
        } else if (d.kind === 'cross') {
          const layer = d.layers[0];
          const ox = (hash3(x, y, z, seed + 1) - 0.5) * 0.3, oz = (hash3(x, y, z, seed + 2) - 0.5) * 0.3;
          const hgt = b === B.TALL_GRASS || b === B.FERN ? 0.72 + hash3(x, y, z, seed + 3) * 0.3 : 0.92;
          const s = Math.round(d.sway * 255);
          const below = get(x, y - 1, z); const aoB = IS_AO[below] ? 150 : 220; const wet = get(x, y + 1, z) === B.WATER ? 150 : 100; const lit = cell(x, y, z);
          for (let q = 0; q < 2; q++) {
            const ax = q ? 0.08 : 0.08, az = q ? 0.92 : 0.08, bx = 0.92, bz = q ? 0.08 : 0.92;
            gc.ensure(4, 6);
            gc.v(lx + ax + ox, y, lz + az + oz, 0, 127, 0, 0, 0, tr, tg, tb, aoB, 0, emit, layer, wet, lit);
            gc.v(lx + bx + ox, y, lz + bz + oz, 0, 127, 0, 255, 0, tr, tg, tb, aoB, 0, emit, layer, wet, lit);
            gc.v(lx + bx + ox, y + hgt, lz + bz + oz, 0, 127, 0, 255, 255, tr, tg, tb, 255, s, emit, layer, wet, lit);
            gc.v(lx + ax + ox, y + hgt, lz + az + oz, 0, 127, 0, 0, 255, tr, tg, tb, 255, s, emit, layer, wet, lit);
            gc.quad(false);
          }
        } else if (d.kind === 'liquid') {
          const above = get(x, y + 1, z); const surf = above !== B.WATER && above !== B.ICE;
          const top = surf ? 0.875 : 1;
          for (let f = 0; f < 6; f++) {
            const F = FACES[f]; const nb = get(x + F.n[0], y + F.n[1], z + F.n[2]);
            if (nb === B.WATER || IS_OPAQUE[nb] || nb === B.ICE) continue;
            if (f === 3 && nb !== B.AIR) continue;
            gw.ensure(4, 6);
            for (let k = 0; k < 4; k++) {
              const c = F.c[k]; const yy = c[1] === 1 ? top : 0;
              // shoreline: any non-water block touching this corner of the surface makes foam
              let sh = 0; if (f === 2 && surf) { const qx = x + c[0], qz = z + c[2]; for (let i = -1; i <= 0 && !sh; i++) for (let j = -1; j <= 0; j++) { const nb2 = get(qx + i, y, qz + j); if (nb2 !== B.WATER && nb2 !== B.AIR && nb2 !== B.ICE) { sh = 255; break; } } }
              let dp = 0; if (surf && c[1] === 1) { const qx = x + c[0], qz = z + c[2]; for (let i = -1; i <= 0; i++) for (let j = -1; j <= 0; j++) dp += deep(qx + i, y, qz + j); dp = Math.min(255, dp * 0.25 * 15.94); } const su = CU[k] ? 1 : -1, sv = CV[k] ? 1 : -1;
              gw.v(lx + c[0], y + yy, lz + c[2], F.n[0] * 127, F.n[1] * 127, F.n[2] * 127, CU[k] * 255, CV[k] * 255, 255, 255, 255, 255, c[1] === 1 && surf ? 255 : 0, dp, 0, sh, corner(x + F.n[0], y + F.n[1], z + F.n[2], F.U[0] * su, F.U[1] * su, F.U[2] * su, F.V[0] * sv, F.V[1] * sv, F.V[2] * sv));
            }
            gw.quad(false);
          }
        }
      }
    }
  }
}
