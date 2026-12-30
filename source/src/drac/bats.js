// Lots of little bats at once: the puff when a vampire is beaten, the cloud that comes out of the towers at dusk, and the Night Balaur's trick.
// Three instanced meshes (body, left wing, right wing), so that a hundred of them cost next to nothing.
import * as THREE from 'three';
import { Shape } from './kit.js';
import { rand } from '../util.js';

const m4 = new THREE.Matrix4(), w4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
const DARK = 0x3b3150, WING = 0x584a70, RIM = 0x2c2440;
function bodyGeo() { const S = new Shape(); S.ball(0, 0, 0, 0.16, DARK, 0, 1.15, 8); S.ball(0, 0.1, 0.14, 0.12, DARK, 0, 1, 8); for (const s of [-1, 1]) { S.tri([s * 0.03, 0.16, 0.13], [s * 0.13, 0.15, 0.13], [s * 0.1, 0.36, 0.12], DARK); S.tri([s * 0.13, 0.15, 0.13], [s * 0.03, 0.16, 0.13], [s * 0.1, 0.36, 0.12], WING); S.box(s * 0.05 - 0.018, 0.1, 0.24, s * 0.05 + 0.018, 0.135, 0.262, 0xff5a40, 1); } return S.geo(); }
function wingGeo(s) { const S = new Shape(), T = [[0.1, 0.06], [0.42, 0.2], [0.8, 0.08], [0.72, -0.16], [0.56, -0.05], [0.44, -0.2], [0.3, -0.06], [0.12, -0.16]]; for (let i = 1; i < T.length - 1; i++) { const a = T[0], b = T[i], c = T[i + 1], P = (v) => [v[0] * s, 0, v[1]]; S.tri(P(a), P(b), P(c), i < 2 ? RIM : WING); S.tri(P(a), P(c), P(b), i < 2 ? RIM : WING); } return S.geo(); }

export class Bats {
  constructor(g, max = 120) {
    this.g = g; this.max = max; this.list = []; this.t = 0; this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }); this.M = [bodyGeo(), wingGeo(1), wingGeo(-1)].map((geo) => { const m = new THREE.InstancedMesh(geo, this.mat, max); m.frustumCulled = false; m.count = 0; m.castShadow = false; m.visible = false; g.scene.add(m); return m; });
  }
  add(b) { if (this.list.length >= this.max) this.list.shift(); b.ph = rand(0, 6); b.age = 0; b.yaw = b.yaw ?? rand(0, 6.28); this.list.push(b); return b; }
  // a puff: they fly out in all directions and up into the sky
  burst(p, n = 9, o = {}) { for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(2.5, 6) * (o.speed || 1); this.add({ x: p.x + rand(-0.3, 0.3), y: p.y + rand(-0.3, 0.6), z: p.z + rand(-0.3, 0.3), vx: Math.sin(a) * v, vy: rand(1.5, 5) * (o.up ?? 1), vz: Math.cos(a) * v, life: rand(1.3, 2.4) * (o.life || 1), s: rand(0.55, 1) * (o.s || 1), away: true }); } }
  // a cloud that turns round a place (at: a function, so the place can move) until life is over
  cloud(at, n, o = {}) { const L = []; for (let i = 0; i < n; i++) { const c = at(); L.push(this.add({ x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0, life: o.life || 3, s: rand(0.6, 1.1) * (o.s || 1), at, a: rand(0, 6.283), r: rand(0.35, 1) * (o.r || 3), h: rand(-1, 1) * (o.h || 1.5), w: rand(1.6, 3.4) * (Math.random() < 0.5 ? -1 : 1) })); } return L; }
  clear() { this.list.length = 0; for (const m of this.M) { m.count = 0; m.visible = false; } }
  dispose() { for (const m of this.M) { this.g.scene.remove(m); m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
  update(dt) {
    const L = this.list, [B, WL, WR] = this.M; this.t += dt; if (!L.length) { if (B.visible) for (const m of this.M) { m.count = 0; m.visible = false; } return; }
    const g = this.g, k = g.sky ? 0.3 + 0.75 * (1 - (g.sky.night ?? (g.sky.isNight ? 1 : 0))) : 1; this.mat.color.setScalar(k);
    for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.age += dt; if (b.age >= b.life) { L.splice(i, 1); continue; } const ox = b.x, oz = b.z, oy = b.y; if (b.at) { const c = b.at(); b.a += b.w * dt; const out = Math.min(1, b.age * 2.5), tx = c.x + Math.cos(b.a) * b.r * out, tz = c.z + Math.sin(b.a) * b.r * out, ty = c.y + b.h * out + Math.sin(this.t * 3 + b.ph) * 0.35, f = 1 - Math.exp(-7 * dt); b.x += (tx - b.x) * f; b.y += (ty - b.y) * f; b.z += (tz - b.z) * f; } else { b.vx += rand(-9, 9) * dt; b.vz += rand(-9, 9) * dt; b.vy += (3.4 - b.vy) * dt * 0.9; b.x += b.vx * dt; b.y += (b.vy + Math.sin(this.t * 9 + b.ph) * 1.1) * dt; b.z += b.vz * dt; } const dx = b.x - ox, dz = b.z - oz; if (dx * dx + dz * dz > 1e-7) b.yaw = Math.atan2(dx, dz); b.pitch = Math.max(-0.7, Math.min(0.7, -(b.y - oy) / Math.max(1e-4, Math.hypot(dx, dz)) * 0.5)); }
    const n = L.length; for (let i = 0; i < n; i++) { const b = L[i], s = b.s * Math.min(1, b.age * 6) * Math.min(1, (b.life - b.age) * 3.2), fl = Math.sin(this.t * 19 + b.ph * 3) * 0.95 + 0.15; e.set(b.pitch, b.yaw, 0); q.setFromEuler(e); m4.compose(p3.set(b.x, b.y, b.z), q, s3.setScalar(Math.max(0.001, s))); B.setMatrixAt(i, m4); w4.makeRotationZ(fl).premultiply(m4); WL.setMatrixAt(i, w4); w4.makeRotationZ(-fl).premultiply(m4); WR.setMatrixAt(i, w4); }
    for (const m of this.M) { m.count = n; m.visible = true; m.instanceMatrix.needsUpdate = true; }
  }
}
