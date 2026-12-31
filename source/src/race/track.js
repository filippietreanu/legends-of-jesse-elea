// A road in the air. It is a closed line of points that becomes a real race track: a smooth surface that leans into the bends, kerbs, barriers with
// lights in them, and pillars down to the ground. It never touches a block, so nothing on the island changes: it looks for the highest ground under it,
// stays a little above that, and writes the heights down (extras.tracks), so that it is still in the same place after somebody has built a tower next to it.
import * as THREE from 'three';
import { clamp, smoothstep } from '../util.js';
import { W, D, SEA } from '../world.js';

const STEP = 1.25; // how far the rows of the road are apart
const wrapI = (i, n) => ((i % n) + n) % n;
// a closed curve through all the points, cut into equal pieces
function curve(pts) {
  const P = pts.map((p) => new THREE.Vector3(p[0], p[2] || 0, p[1])), c = new THREE.CatmullRomCurve3(P, true, 'centripetal'); c.arcLengthDivisions = 1200; const n = Math.round(c.getLength() / STEP), out = []; for (let i = 0; i < n; i++) { const p = c.getPointAt(i / n); out.push([p.x, p.z, p.y]); } return out;
}
export class Track {
  // def: { key, pts: [[x, z, extra height]…], w (half of its width), kerb, clear (how far above the ground), dirt, bank, jumps: [[from, to, height, kind]…], slope }
  constructor(world, def, ys) {
    this.world = world; this.def = def; this.w = def.w; this.kerb = def.kerb ?? 0.9; this.half = this.w + this.kerb; const C = curve(def.pts), n = this.n = C.length; this.X = new Float32Array(n); this.Z = new Float32Array(n); this.Y = new Float32Array(n); this.TX = new Float32Array(n); this.TZ = new Float32Array(n); this.K = new Float32Array(n); this.B = new Float32Array(n); this.S = new Float32Array(n); this.jump = new Float32Array(n);
    C.forEach((p, i) => { this.X[i] = p[0]; this.Z[i] = p[1]; }); let len = 0; for (let i = 0; i < n; i++) { this.S[i] = len; const j = (i + 1) % n; len += Math.hypot(this.X[j] - this.X[i], this.Z[j] - this.Z[i]); } this.len = len; this.ds = len / n;
    for (let i = 0; i < n; i++) { const a = wrapI(i - 1, n), b = wrapI(i + 1, n), dx = this.X[b] - this.X[a], dz = this.Z[b] - this.Z[a], l = Math.hypot(dx, dz) || 1; this.TX[i] = dx / l; this.TZ[i] = dz / l; }
    for (let i = 0; i < n; i++) { const a = wrapI(i - 3, n), b = wrapI(i + 3, n); this.K[i] = Math.atan2(this.TX[b] * this.TZ[a] - this.TZ[b] * this.TX[a], this.TX[a] * this.TX[b] + this.TZ[a] * this.TZ[b]) / (6 * this.ds); } this.K = this.blur(this.K, 4); // + turns left
    if (ys && ys.length === n) this.Y.set(ys.map((y) => y / 20)); else { this.lean(); this.findHeights(C); } this.jumps(); this.lean(); this.index();
  }
  blur(A, r, times = 1) { const n = this.n; let a = A; for (let t = 0; t < times; t++) { const o = new Float32Array(n); let s = 0; for (let k = -r; k <= r; k++) s += a[wrapI(k, n)]; for (let i = 0; i < n; i++) { o[i] = s / (r * 2 + 1); s += a[wrapI(i + r + 1, n)] - a[wrapI(i - r, n)]; } a = o; } return a; }
  // the ground under the road, stretched over the hills like a cloth
  findHeights(C) {
    const w = this.world, n = this.n, d = this.def, low = new Float32Array(n), h = this.half + 0.6, clear = d.clear ?? 1.1; const ground = d.ground || ((x, z) => w.groundAt(x, z)); const most = Math.ceil(h / 0.45); for (let i = 0; i < n; i++) { let m = SEA + (d.base ?? 1.4); const j = (i + 1) % n; for (const f of [0, 0.5]) for (let s = -most; s <= most; s++) { const l = (s / most) * h, X = this.X[i] + (this.X[j] - this.X[i]) * f, Z = this.Z[i] + (this.Z[j] - this.Z[i]) * f, g = ground(clamp(Math.floor(X + this.TZ[i] * l), 1, W - 2), clamp(Math.floor(Z - this.TX[i] * l), 1, D - 2)) + 1 - l * Math.tan(this.B[i]); if (g > m) m = g; } low[i] = m + clear + (C[i][2] || 0); } /* (every single column under the road, not just most of them) */
    const wide = new Float32Array(n), R = Math.round((d.reach || 7) / this.ds); for (let i = 0; i < n; i++) { let m = -1; for (let k = -R; k <= R; k++) m = Math.max(m, low[wrapI(i + k, n)]); wide[i] = m; } let y = wide; const r = Math.round((d.soft || 16) / this.ds / 2); for (let t = 0; t < 10; t++) { y = this.blur(y, r, 2); let up = 0; for (let i = 0; i < n; i++) up = Math.max(up, low[i] - y[i]); if (up <= 0.02) break; const e = new Float32Array(n); for (let i = 0; i < n; i++) e[i] = Math.max(0, low[i] - y[i]) * 1.15; const f = this.widen(e, r); for (let i = 0; i < n; i++) y[i] = Math.max(y[i] + f[i], 0); }
    // never steeper than a car likes
    const lim = (d.slope || 0.13) * this.ds; for (let t = 0; t < 3; t++) { for (let i = 0; i < n * 2; i++) { const a = wrapI(i, n), b = wrapI(i + 1, n); if (y[b] < y[a] - lim) y[b] = y[a] - lim; } for (let i = n * 2; i > 0; i--) { const a = wrapI(i, n), b = wrapI(i - 1, n); if (y[b] < y[a] - lim) y[b] = y[a] - lim; } } y = this.blur(y, Math.round(3 / this.ds), 2); for (let i = 0; i < n; i++) this.Y[i] = Math.max(y[i], low[i] - 0.35); this.Y = this.blur(this.Y, 2, 2);
  }
  widen(e, r) { const n = this.n, o = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let k = -r; k <= r; k++) m = Math.max(m, e[wrapI(i + k, n)] * (1 - Math.abs(k) / (r + 1) * 0.35)); o[i] = m; } return this.blur(o, Math.max(1, r >> 1), 2); }
  heights() { return Array.from(this.Y, (y) => Math.round(y * 20)); }
  // things to jump over (motocross): a table, a ramp with a gap, waves
  jumps() { for (const [from, long, high, kind] of this.def.jumps || []) { const a = Math.round((from * this.len) / this.ds), m = Math.round(long / this.ds); for (let k = 0; k <= m; k++) { const t = k / m, i = wrapI(a + k, this.n); let y = 0; if (kind === 'table') y = high * smoothstep(0, 0.34, t) * (1 - smoothstep(0.62, 1, t)); else if (kind === 'kick') y = t < 0.72 ? high * Math.pow(t / 0.72, 1.7) : high * (1 - smoothstep(0.72, 0.78, t)); else if (kind === 'waves') y = high * (0.5 - 0.5 * Math.cos(t * Math.PI * 2 * Math.round(long / 7))); else y = high * Math.sin(t * Math.PI); this.jump[i] = Math.max(this.jump[i], y); } } this.G = Float32Array.from(this.Y); for (let i = 0; i < this.n; i++) this.Y[i] += this.jump[i]; }
  lean() { const k = this.def.bank ?? 2.4, m = this.def.maxBank ?? 0.2; for (let i = 0; i < this.n; i++) this.B[i] = clamp(this.K[i] * k, -m, m); this.B = this.blur(this.B, Math.round(5 / this.ds), 2); }
  // where to look: every square of 8 × 8 knows the pieces of road in it
  index() { this.map = new Map(); this.x0 = 1e9; this.z0 = 1e9; this.x1 = -1e9; this.z1 = -1e9; const h = this.half + 3; for (let i = 0; i < this.n; i++) { const x = this.X[i], z = this.Z[i]; this.x0 = Math.min(this.x0, x - h); this.x1 = Math.max(this.x1, x + h); this.z0 = Math.min(this.z0, z - h); this.z1 = Math.max(this.z1, z + h); for (let a = Math.floor((x - h) / 8); a <= Math.floor((x + h) / 8); a++) for (let b = Math.floor((z - h) / 8); b <= Math.floor((z + h) / 8); b++) { const k = a * 4096 + b, L = this.map.get(k); if (L) L.push(i); else this.map.set(k, [i]); } } }
  // the piece of road closest to a place → { i, s (along), lat (to the right), y } or null. y: only look at roads near that height
  near(x, z, y, far = 0) {
    const L = this.map.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); let best = -1, bd = 1e9; if (L) for (const i of L) { if (y !== undefined && Math.abs(this.Y[i] - y) > 5) continue; const d = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } else if (far) for (let i = 0; i < this.n; i += 3) { const d = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } if (best < 0) return null;
    const i = best, dx = x - this.X[i], dz = z - this.Z[i], al = dx * this.TX[i] + dz * this.TZ[i], lat = dx * this.TZ[i] * -1 + dz * this.TX[i]; const j = al >= 0 ? (i + 1) % this.n : wrapI(i - 1, this.n), t = clamp(Math.abs(al) / this.ds, 0, 1); return { i, s: (this.S[i] + al + this.len) % this.len, lat, y: this.Y[i] + (this.Y[j] - this.Y[i]) * t, bank: this.B[i] + (this.B[j] - this.B[i]) * t };
  }
  // the surface for wheels and feet
  at(x, z, y) { const q = this.near(x, z, y); if (!q || Math.abs(q.lat) > this.half + 0.15) return null; return q.y - q.lat * Math.tan(q.bank); }
  // is this block in the space that belongs to the road? (nobody builds there)
  holds(x, y, z) { const q = this.near(x + 0.5, z + 0.5, y); if (!q || Math.abs(q.lat) > this.half + 0.6) return false; const r = q.y - q.lat * Math.tan(q.bank); return y + 1 > r + 0.1 && y < r + (this.def.head ?? 3.4); }
  // a place on the road: s along it, lat to the right
  pos(s, lat = 0, out = {}) { s = ((s % this.len) + this.len) % this.len; const f = s / this.ds, i = Math.floor(f) % this.n, j = (i + 1) % this.n, t = f - Math.floor(f), L = (A) => A[i] + (A[j] - A[i]) * t; let tx = L(this.TX), tz = L(this.TZ); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const b = L(this.B); out.x = L(this.X) - tz * lat; out.z = L(this.Z) + tx * lat; out.y = L(this.Y) - lat * Math.tan(b); out.tx = tx; out.tz = tz; out.h = Math.atan2(tx, tz); out.bank = b; out.k = L(this.K); out.slope = Math.atan2(this.Y[j] - this.Y[i], this.ds); return out; }
  // keeps a car between the barriers. Returns how hard it hit them
  keep(v, r = 1.0) { const q = this.near(v.pos.x, v.pos.z, v.pos.y); if (!q) return 0; const m = this.half - r; if (Math.abs(q.lat) <= m || Math.abs(q.lat) > this.half + 2.5 || v.pos.y > q.y + 2.2) return 0; const sd = Math.sign(q.lat), i = q.i, over = Math.abs(q.lat) - m; v.pos.x += this.TZ[i] * sd * over; v.pos.z -= this.TX[i] * sd * over; const th = Math.atan2(this.TX[i], this.TZ[i]), e = Math.atan2(Math.sin(v.h - th), Math.cos(v.h - th)), back = Math.abs(e) > Math.PI / 2, along = back ? Math.PI : 0, a = Math.atan2(Math.sin(e - along), Math.cos(e - along)); const hard = Math.abs(Math.sin(a)) * Math.abs(v.speed); if (Math.sign(a) === (back ? -1 : 1) * -sd || Math.abs(a) < 0.02) v.h -= a * 0.0; else v.h -= a * 0.35; v.speed *= 1 - clamp(hard * 0.012, 0, 0.3); return hard; }
  // ---------------------------------------------------------------- what it looks like
  // o: { road: material, mat: for kerbs and walls, kerbs: [colour, colour], wall: height, glow: colour, pillar: colour, skirt }
  build(o) {
    const root = new THREE.Group(), n = this.n, tv = []; const P = (i, lat, up = 0) => { i = wrapI(i, n); const b = this.B[i], tx = this.TX[i], tz = this.TZ[i]; return [this.X[i] - tz * lat, this.Y[i] - lat * Math.tan(b) + up, this.Z[i] + tx * lat]; }; void tv; const cuts = Math.max(6, Math.round(n / 70)), h = this.half, w = this.w;
    for (let c = 0; c < cuts; c++) {
      const a = Math.round((c * n) / cuts), b = Math.round(((c + 1) * n) / cuts), lats = this.def.dirt ? [-1, -0.66, -0.33, 0, 0.33, 0.66, 1] : [-1, -0.5, 0, 0.5, 1], pos = [], nor = [], uv = [], idx = [], col = []; let k = 0;
      for (let i = a; i <= b; i++) for (const l of lats) { const rut = this.def.dirt ? -0.09 * Math.pow(Math.max(0, 1 - Math.abs(l)), 0.5) + 0.05 * Math.sin(i * 0.9 + l * 7) * (1 - l * l) : 0; pos.push(...P(i, l * w, rut)); const y0 = this.Y[wrapI(i - 1, n)], y1 = this.Y[wrapI(i + 1, n)], sl = (y1 - y0) / (2 * this.ds), q = wrapI(i, n), bk = Math.tan(this.B[q]), nx = -this.TX[q] * sl - this.TZ[q] * bk, nz = -this.TZ[q] * sl + this.TX[q] * bk, nl = Math.hypot(nx, 1, nz); nor.push(nx / nl, 1 / nl, nz / nl); uv.push(l * 0.5 + 0.5, (i * this.ds) / 8); col.push(1, 1, 1); }
      const m = lats.length; for (let r = 0; r < b - a; r++) for (let q = 0; q < m - 1; q++) { k = r * m + q; idx.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const road = new THREE.Mesh(g, o.road); road.receiveShadow = true; root.add(road);
      const S = new o.Shape(), th = 0.55;
      for (let i = a; i < b; i++) { const j = i + 1, band = Math.floor((wrapI(i, n) * this.ds) / 2.5) & 1; if (!this.def.dirt) for (const s of [-1, 1]) { const A = P(i, s * w, 0.005), B2 = P(j, s * w, 0.005), C2 = P(j, s * h, 0.07), D2 = P(i, s * h, 0.07), cl = o.kerbs[band]; if (s < 0) S.quad(A, B2, C2, D2, cl); else S.quad(D2, C2, B2, A, cl); }
        // the edge of the slab and its underside
        if ((i - a) % 2 === 0) { const e = Math.min(b, i + 2); for (const s of [-1, 1]) { const A = P(i, s * h, 0.07), B2 = P(e, s * h, 0.07), C2 = P(e, s * h, -th), D2 = P(i, s * h, -th); if (s < 0) S.quad(A, B2, C2, D2, o.side); else S.quad(D2, C2, B2, A, o.side); } S.quad(P(i, -h, -th), P(e, -h, -th), P(e, h, -th), P(i, h, -th), o.under ?? o.side, 0, 0.7);
          // a dirt track is heaped up: its sides run down into the ground wherever that is not too far
          if (this.def.dirt) for (const s of [-1, 1]) { const foot = (k) => { const e0 = P(k, s * h, -0.3), q = P(k, s * (h + 1.9), 0), g0 = this.world.groundAt(clamp(Math.floor(q[0]), 0, W - 1), clamp(Math.floor(q[2]), 0, D - 1)) + 0.4; return g0 > SEA + 0.5 && e0[1] - g0 < 5.5 ? [q[0], Math.min(g0, e0[1] - 0.2), q[2]] : null; }, f0 = foot(i), f1 = foot(e); if (f0 && f1) { const A = P(i, s * h, 0.02), B2 = P(e, s * h, 0.02), c2 = (i >> 1) & 1 ? 0xb98a52 : 0xb0824b; if (s < 0) S.quad(A, B2, f1, f0, c2); else S.quad(f0, f1, B2, A, c2); } }
          // barriers: a wall with a strip of light on top
          if (o.wall) for (const s of [-1, 1]) { const q = Math.floor((wrapI(i, n) * this.ds) / 10) % o.wallCols.length, wc = o.wallCols[q], x0 = s * h, x1 = s * (h + 0.22), up = o.wall, F = [P(i, x0, 0), P(e, x0, 0), P(e, x0, up), P(i, x0, up)], R = [P(i, x1, 0), P(e, x1, 0), P(e, x1, up), P(i, x1, up)]; if (s > 0) { S.quad(F[1], F[0], F[3], F[2], wc); S.quad(R[0], R[1], R[2], R[3], wc, 0, 0.8); S.quad(F[3], R[3], R[2], F[2], o.glow, o.glowK ?? 1.4); } else { S.quad(F[0], F[1], F[2], F[3], wc); S.quad(R[1], R[0], R[3], R[2], wc, 0, 0.8); S.quad(R[3], F[3], F[2], R[2], o.glow, o.glowK ?? 1.4); } } } }
      // pillars
      const gap = Math.round((o.pillarGap || 13) / this.ds); for (let i = a; i < b; i++) { if (i % gap) continue; const q = P(i, 0, -th), gy = this.world.groundAt(clamp(Math.floor(q[0]), 0, W - 1), clamp(Math.floor(q[2]), 0, D - 1)) + 1, low = Math.max(gy - 0.6, SEA - 5); if (q[1] - low < 0.9) continue; const tx = this.TX[wrapI(i, n)], tz = this.TZ[wrapI(i, n)], wd = Math.min(1.5, 0.8 + (q[1] - low) * 0.03); S.beam([q[0], low, q[2]], [q[0], q[1] - 0.7, q[2]], wd, wd, o.pillar, 0, [tx, 0, tz]); S.beam(P(i, -h * 0.8, -th - 0.36), P(i, h * 0.8, -th - 0.36), 0.9, 0.7, o.pillar); /* (it leans with the road) */ }
      root.add(S.mesh(o.mat));
    }
    return root;
  }
}
