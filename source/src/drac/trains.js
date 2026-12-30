// Tracks and the trains on them: how a track looks, its cars, the people in them, a coaster and the railway round the island.
import * as THREE from 'three';
import { Shape, sign } from './kit.js';
import { railTrack } from './coasters.js';
import { instantiate, makeCreatureMaterial } from '../creatures/voxmodel.js';
import { humanBuilder } from '../player.js';
import { clamp, rand } from '../util.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tm = new THREE.Matrix4();
const FR = { p: [0, 0, 0], t: [0, 0, 1], u: [0, 1, 0], v: 0 };
// where the track is at s: place and orientation (forward is +z, like every model in the game)
export function frameAt(T, s, pos, quat) { T.at(s, FR); pos.set(FR.p[0], FR.p[1], FR.p[2]); if (quat) { const t = tv.set(FR.t[0], FR.t[1], FR.t[2]).normalize(), u = tv2.set(FR.u[0], FR.u[1], FR.u[2]); const sx = u.y * t.z - u.z * t.y, sy = u.z * t.x - u.x * t.z, sz = u.x * t.y - u.y * t.x, l = Math.hypot(sx, sy, sz) || 1; const x = [sx / l, sy / l, sz / l], y = [t.y * x[2] - t.z * x[1], t.z * x[0] - t.x * x[2], t.x * x[1] - t.y * x[0]]; tm.set(x[0], y[0], t.x, 0, x[1], y[1], t.y, 0, x[2], y[2], t.z, 0, 0, 0, 0, 1); quat.setFromRotationMatrix(tm); } return FR; }

// ---------------------------------------------------------------- how a track looks
export const LOOKS = {
  steel: { rail: 0xe23b34, spine: 0xb92a2a, tie: 0xd8dde6, post: 0xe9edf4, foot: 0x9aa2ae, gauge: 0.52, every: 7 },
  wood: { rail: 0x5a5f68, spine: 0xa9794a, tie: 0x8a5f38, post: 0xc79b64, foot: 0x7a5a3a, gauge: 0.52, every: 3.2, wood: true },
  bat: { rail: 0x3b2c63, spine: 0x271c45, tie: 0x4a3a78, post: 0x3a2f52, foot: 0x2a2238, gauge: 0.52, every: 9, glow: [0xa45cff, 0x46e0ff] },
  kit: { rail: 0x2fa3e8, spine: 0x1d6fb8, tie: 0xffd24a, post: 0xf4f6fa, foot: 0x9aa2ae, gauge: 0.52, every: 6 },
  ghost: { rail: 0x8a8f9a, spine: 0, tie: 0x3a2f45, post: 0, foot: 0, gauge: 0.5, every: 0, ground: true },
  rail: { rail: 0x6b7078, spine: 0, tie: 0x6d4f35, post: 0, foot: 0, gauge: 0.78, every: 0, ground: true, bed: 0x837d73 },
};
export function trackMeshes(g, T, look, mat, o = {}) {
  const L = LOOKS[look], out = new THREE.Group(), w = g.world, N = T.n, step = L.ground ? 3 : 2, per = 56, P = new THREE.Vector3(), Q = new THREE.Quaternion(), a = new THREE.Vector3(); const pt = (i, x, y) => { T.at(i * T.ds, FR); const t = FR.t, u = FR.u, s = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; return [FR.p[0] + s[0] * x + u[0] * y, FR.p[1] + s[1] * x + u[1] * y, FR.p[2] + s[2] * x + u[2] * y]; };
  for (let c = 0; c < N; c += per) {
    const S = new Shape(), e = Math.min(N, c + per), I = []; for (let i = c; i < e; i += step) I.push(i); I.push(e); const line = (x, y) => I.map((i) => pt(i, x, y));
    if (L.bed) for (let k = 0; k < I.length - 1; k++) { const q = (i, x, y) => pt(i, x, y), a = I[k], b = I[k + 1], w0 = 1.42, w1 = 1.6; S.quad(q(a, w0, -0.2), q(a, -w0, -0.2), q(b, -w0, -0.2), q(b, w0, -0.2), L.bed); S.quad(q(a, w1, -1.3), q(a, w0, -0.2), q(b, w0, -0.2), q(b, w1, -1.3), L.bed, 0, 0.86); S.quad(q(a, -w0, -0.2), q(a, -w1, -1.3), q(b, -w1, -1.3), q(b, -w0, -0.2), L.bed, 0, 0.86); }
    if (L.ground) { for (const x of [-L.gauge, L.gauge]) S.tube(line(x, 0.02), 0.075, L.rail, { sides: 4 }); for (let i = c; i < e; i += 2) { S.beam(pt(i, -L.gauge - 0.37, -0.13), pt(i, L.gauge + 0.37, -0.13), 0.3, 0.16, L.tie, 0, FR.u.slice()); } }
    else if (L.wood) { for (const x of [-L.gauge, L.gauge]) { S.tube(line(x, 0.03), 0.07, L.rail, { sides: 4 }); S.tube(line(x, -0.16), 0.13, L.spine, { sides: 4 }); } for (let i = c; i < e; i += 2) S.beam(pt(i, -0.95, -0.34), pt(i, 0.95, -0.34), 0.24, 0.12, L.tie, 0, FR.u.slice()); for (const x of [-1.2, 1.2]) { S.tube(line(x, 0.42), 0.055, 0xf3efe6, { sides: 4 }); for (let i = c; i < e; i += 6) S.beam(pt(i, x, -0.34), pt(i, x, 0.45), 0.09, 0.09, 0xf3efe6); } }
    else { for (const x of [-L.gauge, L.gauge]) S.tube(line(x, 0), 0.085, L.rail, { sides: 5 }); S.tube(line(0, -0.52), 0.17, L.spine, { sides: 6 }); for (let i = c; i < e; i += 3) { const m = pt(i, 0, -0.46); for (const x of [-L.gauge, L.gauge]) S.beam(m, pt(i, x, -0.02), 0.09, 0.09, L.tie, 0, FR.t.slice()); } if (L.glow) for (const [k, x] of [[0, -0.66], [1, 0.66]]) S.tube(line(x, 0.02), 0.028, L.glow[k], { sides: 3, g: 1.5 }); }
    const m = S.mesh(mat); m.receiveShadow = true; out.add(m);
  }
  // legs: straight down to the ground, stepping aside where another piece of the track runs underneath
  if (L.every) {
    const S = new Shape(), n = Math.round(L.every / T.ds), near = (x, z, y) => { for (let i = 0; i < N; i += 2) { const dx = T.X[i * 3] - x, dz = T.X[i * 3 + 2] - z; if (dx * dx + dz * dz < 2.9 && T.X[i * 3 + 1] < y - 0.8) return true; } return false; }; let count = 0;
    for (let i = 0; i < N; i += n) {
      T.at(i * T.ds, FR); if (FR.tag === 'station' && !L.wood && i % (n * 2)) continue; const up = FR.u[1], p = FR.p.slice(), t = FR.t.slice(), h = Math.hypot(t[0], t[2]) || 1, sx = t[2] / h, sz = -t[0] / h; if (up < 0.25 && !(up < -0.8)) continue; const y = p[1] - (up > 0 ? 0.62 : -0.62); let off = null; const inverted = up < 0; for (const q of inverted ? [2.6, -2.6, 3.4, -3.4] : [0, 1.7, -1.7, 2.8, -2.8]) { const x = p[0] + sx * q, z = p[2] + sz * q; if (!near(x, z, y)) { off = q; break; } } if (off === null) continue;
      const x = p[0] + sx * off, z = p[2] + sz * off, gy = o.floor ? o.floor(x, z, y) : Math.max(w.groundAt(x, z) + 1, 26); if (y - gy < 0.4) continue; count++;
      if (L.wood) { const spread = Math.min(3.4, (y - gy) * 0.16), top = y - 0.05; for (const s of [-1, 1]) { const a1 = [x + sx * 0.75 * s, top, z + sz * 0.75 * s], b1 = [x + sx * (0.75 + spread) * s, gy, z + sz * (0.75 + spread) * s]; S.beam(a1, b1, 0.2, 0.2, L.post); } for (let q = gy + 2.4; q < top; q += 2.6) { const k = (top - q) / Math.max(1, top - gy), W = 0.75 + spread * k, k2 = Math.max(0, (top - q - 2.6) / Math.max(1, top - gy)), W2 = 0.75 + spread * k2; S.beam([x - sx * W, q, z - sz * W], [x + sx * W, q, z + sz * W], 0.14, 0.14, L.tie); if (q + 2.6 < top) S.beam([x - sx * W, q, z - sz * W], [x + sx * W2, q + 2.6, z + sz * W2], 0.1, 0.1, L.post); } }
      else { const r = y - gy > 22 ? 0.3 : 0.22; if (off) S.beam([x, y, z], [p[0], y, p[2]], 0.26, 0.26, L.post); if (y - gy > 14 && !off) { for (const s of [-1, 1]) { const b1 = [x + sx * s * Math.min(4, (y - gy) * 0.14), gy, z + sz * s * Math.min(4, (y - gy) * 0.14)]; S.pole([x, y, z], b1, r * 0.85, L.post, { sides: 6 }); S.box(b1[0] - 0.55, gy - 0.1, b1[2] - 0.55, b1[0] + 0.55, gy + 0.3, b1[2] + 0.55, L.foot); } } else { S.pole([x, y, z], [x, gy, z], r, L.post, { sides: 6 }); S.box(x - 0.6, gy - 0.1, z - 0.6, x + 0.6, gy + 0.3, z + 0.6, L.foot); } }
      if (S.p.length > 60000) { out.add(S.mesh(mat)); S.p = []; S.n = []; S.c = []; S.g = []; S.i = []; }
    }
    if (S.p.length) out.add(S.mesh(mat)); out.userData.legs = count;
  }
  void P; void Q; void a; return out;
}

// ---------------------------------------------------------------- the cars
function carShape(kind, first, last) {
  const S = new Shape(); const col = { bear: [0xa8693a, 0x7c4a28, 0xffd27a], zmeu: [0xd4342e, 0x8e1f1f, 0xffc23a], bat: [0x3a2a5c, 0x221838, 0xb46cff], ghost: [0x2b2540, 0x17131f, 0xff8a1e], kit: [0x2fa3e8, 0x1d5f9a, 0xffd24a] }[kind] || [0x2fa3e8, 0x1d5f9a, 0xffd24a]; const [A, D, E] = col;
  S.box(-0.72, 0.1, -0.85, 0.72, 0.34, 0.85, D); S.box(-0.78, 0.34, -0.85, -0.62, 0.78, 0.8, A); S.box(0.62, 0.34, -0.85, 0.78, 0.78, 0.8, A); S.box(-0.62, 0.34, 0.66, 0.62, 0.86, 0.82, A); S.box(-0.62, 0.34, -0.85, 0.62, 1.32, -0.68, A); // floor, sides, front and the high back of the seat
  S.box(-0.6, 0.34, -0.68, 0.6, 0.5, -0.08, 0x2c2a33); S.box(-0.03, 0.5, -0.68, 0.03, 0.72, -0.1, D); for (const x of [-0.32, 0.32]) S.box(x - 0.24, 0.5, -0.7, x + 0.24, 1.26, -0.6, 0x3a3742); S.box(-0.8, 0.62, -0.86, -0.77, 0.7, 0.82, E, kind === 'bat' ? 1.4 : 0.15); S.box(0.77, 0.62, -0.86, 0.8, 0.7, 0.82, E, kind === 'bat' ? 1.4 : 0.15);
  for (const x of [-0.6, 0.6]) for (const z of [-0.55, 0.55]) { S.box(x - 0.09, -0.06, z - 0.2, x + 0.09, 0.14, z + 0.2, 0x25262c); }
  if (!last) S.box(-0.08, 0.16, -1.2, 0.08, 0.26, -0.85, 0x4a4c55);
  if (first) {
    if (kind === 'bear') { S.box(-0.6, 0.3, 0.82, 0.6, 0.98, 1.24, A); S.box(-0.3, 0.38, 1.24, 0.3, 0.72, 1.42, 0xd9a878); S.box(-0.12, 0.6, 1.42, 0.12, 0.74, 1.48, 0x2a1c16); for (const s of [-1, 1]) { S.box(s * 0.36 - 0.09, 0.8, 1.24, s * 0.36 + 0.09, 0.97, 1.27, 0x1c1614); S.box(s * 0.33 - 0.03, 0.9, 1.27, s * 0.33 + 0.03, 0.95, 1.285, 0xffffff, 0.4); S.box(s * 0.52 - 0.13, 0.96, 0.92, s * 0.52 + 0.13, 1.18, 1.08, A); S.box(s * 0.52 - 0.07, 1.0, 1.08, s * 0.52 + 0.07, 1.12, 1.1, 0xd9a878); } }
    else if (kind === 'zmeu') { S.box(-0.5, 0.3, 0.82, 0.5, 0.96, 1.4, A); S.box(-0.38, 0.3, 1.4, 0.38, 0.74, 2.05, A); S.box(-0.38, 0.18, 1.3, 0.38, 0.3, 1.96, D); for (const s of [-1, 1]) { S.box(s * 0.3 - 0.09, 0.96, 1.2, s * 0.3 + 0.09, 1.14, 1.42, 0xffe27a, 0.9); S.box(s * 0.3 - 0.03, 0.98, 1.42, s * 0.3 + 0.03, 1.12, 1.44, 0x1a0d0d); S.box(s * 0.24 - 0.05, 0.74, 1.86, s * 0.24 + 0.05, 0.82, 1.98, 0x2a1010); S.beam([s * 0.44, 0.92, 1.02], [s * 0.74, 1.16, 0.62], 0.11, 0.11, 0xf2e6c4); for (const z of [1.5, 1.7, 1.9]) S.box(s * 0.33 - 0.04, 0.2, z - 0.04, s * 0.33 + 0.04, 0.32, z + 0.04, 0xffffff); } for (const z of [0.9, 1.2, 1.5]) S.box(-0.05, z > 1.3 ? 0.74 : 0.96, z - 0.1, 0.05, z > 1.3 ? 0.88 : 1.08, z + 0.1, E); }
    else if (kind === 'ghost') { S.ball(0, 0.72, 1.16, 0.5, 0xff8a1e, 0.35, 0.86, 12); S.box(-0.07, 1.1, 1.1, 0.07, 1.3, 1.22, 0x4a7a3a); for (const s of [-1, 1]) S.tri([s * 0.2 - 0.12, 0.76, 1.66], [s * 0.2 + 0.12, 0.76, 1.66], [s * 0.2, 0.98, 1.6], 0xfff0a0, 2.4); S.box(-0.26, 0.5, 1.6, 0.26, 0.6, 1.67, 0xfff0a0, 2.4); S.box(-0.5, 0.24, 0.82, 0.5, 0.36, 1.5, D); }
    else { S.box(-0.44, 0.3, 0.82, 0.44, 1.0, 1.36, A); S.box(-0.2, 0.44, 1.36, 0.2, 0.68, 1.5, D); for (const s of [-1, 1]) { S.box(s * 0.24 - 0.09, 0.74, 1.36, s * 0.24 + 0.09, 0.9, 1.39, 0xff4438, 1.6); S.beam([s * 0.34, 0.95, 1.1], [s * 0.42, 1.3, 1.06], 0.2, 0.09, A); S.tri([s * 0.12 - 0.05, 0.44, 1.5], [s * 0.12 + 0.05, 0.44, 1.5], [s * 0.12, 0.24, 1.48], 0xffffff, 0.3); S.tri([s * 0.12 + 0.05, 0.44, 1.49], [s * 0.12 - 0.05, 0.44, 1.49], [s * 0.12, 0.24, 1.47], 0xffffff, 0.3); const W = [[0.78, 0.8, 0.6], [1.9, 1.5, 0.3], [2.2, 0.8, -0.1], [1.5, 0.6, -0.2], [0.78, 0.4, -0.3]].map(([x, y, z]) => [x * s, y, z]); for (let k = 1; k < 4; k++) { S.tri(W[0], W[k], W[k + 1], D); S.tri(W[0], W[k + 1], W[k], D); } S.beam(W[0], W[1], 0.09, 0.09, A); S.beam(W[1], W[2], 0.07, 0.07, A); } }
  }
  return S;
}
function barShape(kind) { const S = new Shape(), c = kind === 'bat' ? 0xb46cff : 0xffd24a; S.tube([[-0.55, 0, 0], [-0.55, 0.05, 0.44], [0.55, 0.05, 0.44], [0.55, 0, 0]], 0.055, 0x3a3c44, { sides: 5 }); for (const x of [-0.32, 0.32]) S.box(x - 0.2, 0, 0.36, x + 0.2, 0.13, 0.52, c, kind === 'bat' ? 0.5 : 0); return S; }

// people who came to the park for the day
export const GUESTS = [
  { skin: 0xf0c39c, hair: 0x7a4a24, hairStyle: 'long', jacket: 0xe8517a, jacketD: 0xb43a5c, pants: 0x4a5a86, style: 'none' }, { skin: 0xd8a076, hair: 0x1f1712, hairStyle: 'short', jacket: 0x3f9ad8, jacketD: 0x2b6da0, pants: 0x3a3a44, style: 'cap', hat: 0xffd24a, hatD: 0xd09a20 }, { skin: 0xf6d2b0, hair: 0xe0b45a, hairStyle: 'short', jacket: 0x6bbf59, jacketD: 0x4a8d3c, pants: 0x6b4a34, style: 'none' }, { skin: 0xc08a5e, hair: 0x2a1a12, hairStyle: 'bun', jacket: 0xf0a030, jacketD: 0xb87418, pants: 0x35506b, style: 'none' },
];
export function guestModel(k, scale = 0.86) { const o = GUESTS[k % GUESTS.length], i = instantiate('park_guest' + (k % GUESTS.length), humanBuilder(Object.assign({ pack: false }, o)), makeCreatureMaterial()); i.root.scale.setScalar(0.93 * scale); i.k = k; return i; }
export function sitPose(P, up, t = 0) { P.legL.rotation.set(-1.45, 0, 0); P.legR.rotation.set(-1.45, 0, 0); const w = Math.sin(t * 9) * 0.12 * up; P.armL.rotation.set(-1.0 - up * 2.0 + w, 0, -0.1 - up * 0.25); P.armR.rotation.set(-1.0 - up * 2.0 - w, 0, 0.1 + up * 0.25); if (P.torso) P.torso.rotation.x = 0; }

// ---------------------------------------------------------------- a coaster with its train
export const GAP = 1.95;
export class Coaster {
  constructor(R, key, o) {
    const g = R.g; this.R = R; this.g = g; this.key = key; this.name = o.name; this.kind = 'coaster'; this.T = o.track; this.look = o.look; this.cars = []; this.group = new THREE.Group(); g.scene.add(this.group); this.mat = R.mat; this.at = o.at; this.seats = (o.cars || 5) * 2; this.rest = o.rest ?? 11; this.s = this.rest; this.v = 0; this.run = 0; this.state = 'wait'; this.wait = rand(6, 16); this.bar = 1; this.guests = []; this.tp = null; this.goal = 0; this.chainT = 0; this.shot = false; this.loud = 0; this.own = this.act = false; this.r = o.r || 3.4; this.mine = o.mine;
    this.track = trackMeshes(g, this.T, o.look, R.mat, o); this.group.add(this.track); const kind = o.car || key, n = o.cars || 5; for (let i = 0; i < n; i++) { const c = new THREE.Group(), body = carShape(kind, i === 0, i === n - 1).mesh(R.mat), bar = barShape(kind).mesh(R.mat); bar.position.set(0, 0.62, 0.02); c.add(body, bar); c.userData.bar = bar; this.group.add(c); this.cars.push(c); }
    if (o.guests !== false) for (let i = 0; i < Math.min(4, n - 1); i++) { const m = guestModel(i + key.length, i % 2 ? 0.7 : 0.86); m.seat = 2 + i * 2 + (i % 2); this.group.add(m.root); this.guests.push(m); } this.pose(0);
    // the photo is taken half-way down the steepest part
    let b = 0, bi = Math.floor(this.T.n * 0.4); for (let i = Math.floor(this.rest / this.T.ds) + 10; i < this.T.n; i++) { const e = -this.T.T[i * 3 + 1] * this.T.S[i]; if (this.T.V[i * 3 + 1] > 0.05 && e > b) { b = e; bi = i; } } this.photoS = bi * this.T.ds;
  }
  get moving() { return this.state === 'run'; }
  label() { return this.name; }
  dispose() { this.g.scene.remove(this.group); this.group.traverse((m) => { if (m.geometry && !m.isSkinnedMesh) m.geometry.dispose(); }); }
  // where seat k is: car k/2, left or right
  seat(k, pos, quat) { const i = Math.min(this.cars.length - 1, k >> 1); frameAt(this.T, this.s - i * GAP, pos, quat); tv.set(k & 1 ? -0.32 : 0.32, 0.52, -0.36).applyQuaternion(quat); pos.add(tv); return pos; }
  pose(up) { this.cars.forEach((c, i) => { frameAt(this.T, this.s - i * GAP, c.position, c.quaternion); c.userData.bar.rotation.x = -this.bar * 1.25; }); for (const m of this.guests) { const full = this.taken && this.taken.has(m.seat); m.root.visible = !full; if (full) continue; this.seat(m.seat, m.root.position, m.root.quaternion); tv.set(0, -0.52 * m.root.scale.y - 0.12 * (1 - m.root.scale.y / 0.8), 0).applyQuaternion(m.root.quaternion); m.root.position.add(tv); sitPose(m.parts, up, this.R.t + m.k); } }
  // the train must be waiting in the station with its bars up before anyone gets in
  ready() { this.s = this.rest; this.v = 0; this.state = 'wait'; this.wait = 1e9; this.bar = 1; } take() { this.act = true; } goData() { return {}; }
  left() { this.own = this.act = false; this.state = 'wait'; this.wait = rand(10, 22); this.s = this.rest; this.v = 0; this.bar = 1; }
  start(own, act = own) { this.state = 'run'; this.own = own; this.act = act; this.run = 0; this.v = 0; this.shot = false; this.bar = 0; this.goal = this.T.len; this.g.audio.sfx('clunk'); }
  update(dt, near) {
    if (this.state === 'wait') { this.wait -= dt; if (this.wait <= 0 && near && !this.act) { this.start(false); } if (near) this.pose(0); return; } if (this.state === 'end') { this.bar = Math.min(1, this.bar + dt * 1.6); this.pose(0); if (this.bar >= 1 && !this.act) { this.state = 'wait'; this.wait = rand(14, 30); } return; }
    if (!near && !this.act) { this.s = this.rest; this.state = 'wait'; this.wait = rand(4, 12); this.bar = 1; return; } // nobody is looking
    this.bar = Math.max(0, this.bar - dt * 2); const T = this.T, F = T.at(this.s, FR), left = this.goal - this.run; let v = F.v; v = Math.min(v, this.v + (F.tag === 'boost' ? 60 : 7) * dt, Math.sqrt(2 * 3.6 * Math.max(0, left)) + 0.18); this.v = Math.max(0.15, v); const go = Math.min(left, this.v * dt); this.run += go; this.s = (this.s + go) % T.len; this.tag = F.tag; this.dy = F.t[1] * this.v; this.upy = F.u[1]; this.pose(clamp(-this.dy / 6 - 0.4, 0, 1)); if (this.run >= this.goal - 0.01) { this.state = 'end'; this.v = 0; this.s = this.rest; }
    this.sounds(dt, near);
  }
  sounds(dt, near) {
    const g = this.g, A = g.audio, c = this.cars[0].position, d = c.distanceTo(g.camera.position); if (d > 60) return; const k = this.own ? 1 : clamp(1 - d / 60, 0, 1) ** 1.5 * 0.8; if (this.tag !== this.was) { if (this.tag === 'boost') { A.sfx('launch'); if (this.own) { g.shake = 0.5; } } else if (this.was === 'chain') { /* over the top */ } this.was = this.tag; }
    this.chainT -= dt; if (this.chainT <= 0) { if (this.tag === 'chain') { this.chainT = 0.2; A.sfx('clank', k); } else { this.chainT = clamp(2.6 / Math.max(2, this.v), 0.09, 0.8); A.sfx(this.look === 'wood' ? 'rattle' : 'wheels', k * clamp(this.v / 18, 0.25, 1)); } }
    this.loud -= dt; const wild = this.dy < -7 || this.upy < 0; if (wild && this.loud <= 0) { this.loud = rand(1.6, 3); A.sfx('whee', k); if (this.guests.length) setTimeout(() => A.sfx('whee2', k * 0.8), 160); } void near;
  }
  get speed() { return this.v; } get done() { return this.state === 'end'; } get over() { return this.state === 'end' && this.bar >= 1; }
}

// ---------------------------------------------------------------- the fast train round the island. Everybody sees it in the same place
export class Railway {
  constructor(R, w) {
    const g = R.g; this.R = R; this.g = g; this.key = 'train'; this.kind = 'train'; this.name = 'The Carpathian Express'; this.T = railTrack(); this.group = new THREE.Group(); g.scene.add(this.group); this.track = trackMeshes(g, this.T, 'rail', R.mat); this.group.add(this.track); this.cars = []; const n = 4; for (let i = 0; i < n; i++) { const m = trainCar(i === 0, i === n - 1, i).mesh(R.mat); this.group.add(m); this.cars.push(m); } this.stops = this.T.stops.map((q, k) => Object.assign({}, q, { st: w.stations[k] })); this.dwell = 9; this.guests = []; for (let i = 0; i < 5; i++) { const m = guestModel(i, i % 2 ? 0.7 : 0.88); m.seat = 2 + i * 3; this.group.add(m.root); this.guests.push(m); } this.s = 0; this.v = 0; this.clack = 0; this.stopped = -1; this.leaves = 0; this.at = null;
    const M = this.T, times = this.stops.map((q) => M.M[Math.min(M.n - 1, Math.round(q.s / M.ds))]), order = this.stops.map((q, i) => ({ i, t: times[i] })).sort((a, b) => a.t - b.t); this.order = order; this.total = M.time + order.length * this.dwell; this.signs = this.stops.map((q, k) => { const st = q.st; if (!st) return null; const m = sign(q.name, { w: 640, h: 128, width: 5.4, bg: '#7a2a24', edge: '#ffd98a', col: '#fff4d8' }); const f = this.T.at(q.s); m.position.set(st.x + (f.t[2] * st.side) * 1.2, st.y + 3.1, st.z - (f.t[0] * st.side) * 1.2); m.rotation.y = Math.atan2(-f.t[2] * st.side, f.t[0] * st.side); this.group.add(m); return m; }); void order;
  }
  label() { return this.name; }
  // the timetable follows the island's own clock, so friends share one train
  clock() { const n = this.g.net, c = n && n.role ? n.clock() : null; return ((c ?? this.R.t) % this.total + this.total) % this.total; }
  where(t) { let add = 0; for (const o of this.order) { const at = o.t + add; if (t < at) break; if (t < at + this.dwell) return { s: this.stops[o.i].s, v: 0, stop: o.i, left: at + this.dwell - t }; add += this.dwell; } const s = this.T.dist(t - add); return { s, v: this.T.at(s, FR).v, stop: -1 }; }
  seat(k, pos, quat) { const i = Math.min(this.cars.length - 1, Math.floor(k / 4)), c = this.cars[i]; quat.copy(c.quaternion); tv.set(k & 1 ? -0.68 : 0.68, 0.84, (k & 2 ? 1.1 : -0.7) - (i === 0 ? 0.6 : 0)).applyQuaternion(quat); pos.copy(c.position).add(tv); return pos; }
  update(dt, near) {
    const W = this.where(this.clock()); this.s = W.s; this.v = W.v; this.stopped = W.stop; this.leaves = W.left || 0; if (!near && !this.own) { this.group.visible = this.track.visible = true; } const L = 5.6; this.cars.forEach((c, i) => { const a = tv.clone(), b = new THREE.Vector3(); frameAt(this.T, this.s - i * L + 1.7, a, null); frameAt(this.T, this.s - i * L - 1.7, b, null); c.position.copy(a).add(b).multiplyScalar(0.5); const d = a.sub(b); c.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0, 'YXZ'); c.quaternion.setFromEuler(c.rotation); });
    for (const m of this.guests) { this.seat(m.seat, m.root.position, m.root.quaternion); tv.set(0, -0.5, 0).applyQuaternion(m.root.quaternion); m.root.position.add(tv); sitPose(m.parts, 0); }
    const d = this.cars[0].position.distanceTo(this.g.camera.position), k = clamp(1 - d / 70, 0, 1) ** 1.4; if (k > 0.02) { this.clack -= dt * this.v; if (this.clack <= 0 && this.v > 1) { this.clack = 5.6; this.g.audio.sfx('clack', k); setTimeout(() => this.g.audio.sfx('clack', k * 0.8), 90); } if (this.was !== W.stop) { if (W.stop < 0) this.g.audio.sfx('traintoot', k); else this.g.audio.sfx('hissing', k); this.was = W.stop; } }
  }
  get speed() { return this.v; } get done() { return false; } get over() { return false; } take() {} left() { this.own = false; }
  dispose() { this.g.scene.remove(this.group); this.group.traverse((m) => { if (m.geometry && !m.isSkinnedMesh) m.geometry.dispose(); }); }
}
function trainCar(first, last, i) {
  const S = new Shape(), A = 0xb3262e, D = 0x7c1a20, G = 0xf0d9a0, W = 0xf4ecd8, z0 = -2.55, z1 = first ? 1.7 : 2.55; S.box(-1.12, 0.3, z0, 1.12, 0.56, z1, 0x2f3038); S.box(-1.18, 0.56, z0, -1.04, 1.36, z1, A); S.box(1.04, 0.56, z0, 1.18, 1.36, z1, A); S.box(-1.04, 0.56, z0, 1.04, 1.36, z0 + 0.12, A); if (!first) S.box(-1.04, 0.56, z1 - 0.12, 1.04, 1.36, z1, A);
  S.box(-1.2, 1.3, z0, -1.02, 1.42, z1, G); S.box(1.02, 1.3, z0, 1.2, 1.42, z1, G); S.box(-1.19, 0.86, z0, -1.17, 0.96, z1, G); S.box(1.17, 0.86, z0, 1.19, 0.96, z1, G); // open sides with a golden rail: the view is the point of it
  for (const z of [z0 + 0.1, (z0 + z1) / 2, z1 - 0.1]) for (const x of [-1.1, 1.1]) S.box(x - 0.06, 1.36, z - 0.06, x + 0.06, 2.5, z + 0.06, G); for (const s of [-1, 1]) { S.box(Math.min(s * 1.34, s * 0.82), 2.5, z0 - 0.1, Math.max(s * 1.34, s * 0.82), 2.62, z1 + 0.1, W); S.box(Math.min(s * 1.36, s * 1.2), 2.62, z0 - 0.1, Math.max(s * 1.36, s * 1.2), 2.7, z1 + 0.1, D); } for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 4) S.box(-0.84, 2.52, z - 0.06, 0.84, 2.6, z + 0.06, W); for (const z of [-0.9, 0.9]) S.box(-0.12, 2.36, z - 0.12, 0.12, 2.5, z + 0.12, 0xffe2a0, 1.2);
  for (const z of first ? [-1.6, 0.2] : [-1.1, 0.7]) { S.box(-1.02, 0.56, z - 0.2, 1.02, 0.78, z + 0.36, 0x6a4a34); S.box(-1.02, 0.78, z - 0.3, 1.02, 1.24, z - 0.18, 0x7e5a40); } for (const z of [z0 + 0.8, z1 - 0.8]) for (const x of [-0.78, 0.78]) S.tube([[x - 0.1, 0.24, z], [x + 0.1, 0.24, z]], 0.3, 0x24252b, { sides: 8 });
  if (first) { S.box(-1.1, 0.56, 1.7, 1.1, 1.9, 2.1, A); S.box(-0.96, 0.5, 2.1, 0.96, 1.6, 2.6, A); S.box(-0.72, 0.42, 2.6, 0.72, 1.24, 3.0, D); S.box(-0.94, 1.36, 2.08, 0.94, 1.86, 2.13, 0x86c4e8, 0.15); S.box(-0.2, 0.86, 3.0, 0.2, 1.1, 3.05, 0xfff0c0, 2); for (const x of [-0.56, 0.56]) S.box(x - 0.1, 0.62, 3.0, x + 0.1, 0.8, 3.04, 0xfff0c0, 1.6); S.box(-0.86, 0.22, 2.5, 0.86, 0.42, 3.1, G); }
  if (last) S.box(-0.14, 1.0, z0 - 0.05, 0.14, 1.2, z0, 0xff3a2a, 1.6); void i; return S;
}

