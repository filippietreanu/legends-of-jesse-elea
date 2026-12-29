// Big shows for the dragons' tricks (and later for anything else that deserves one): walls of flame, whirlwinds, shells of lightning,
// crooked bolts, and icicles and stars that really fall. Simple shapes with a moving pattern on them, so they stay cheap on a phone.
import * as THREE from 'three';
import { rand, clamp } from './util.js';

const VS = 'varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
const FS = `uniform float uT, uA; uniform int uMode; uniform vec2 uScale, uScroll; uniform vec3 uC1, uC2; varying vec2 vUv; varying vec3 vN, vV;
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float w = uScale.x; float x0 = mod(i.x, w), x1 = mod(i.x + 1.0, w); return mix(mix(h2(vec2(x0, i.y)), h2(vec2(x1, i.y)), f.x), mix(h2(vec2(x0, i.y + 1.0)), h2(vec2(x1, i.y + 1.0)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.6 + vn(p * vec2(1.0, 2.0) + 7.3) * 0.4; }
void main() {
  float y = vUv.y, a = 0.0; vec3 c = uC1; vec2 p = vUv * uScale + uScroll * uT;
  if (uMode == 0) { float n = fb(p); a = smoothstep(0.02, 0.4, n * 1.35 - y * 1.05) * smoothstep(0.0, 0.06, y + 0.03); c = mix(uC1, uC2, clamp(y * 1.4 + 0.45 - n * 0.7, 0.0, 1.0)); }
  else if (uMode == 1) { float n = fb(vec2(p.x + y * uScale.x * 0.22, p.y)); a = smoothstep(0.46, 0.86, n) * smoothstep(0.0, 0.16, y) * smoothstep(1.0, 0.72, y); c = mix(uC2, uC1, n); }
  else if (uMode == 2) { float n = fb(p), r = 1.0 - abs(2.0 * n - 1.0), q = 1.0 - abs(2.0 * fb(p * 1.0 + vec2(3.0, uT * 1.7)) - 1.0); a = smoothstep(0.9, 1.0, r) + smoothstep(0.93, 1.0, q) + 0.07 + 0.28 * pow(1.0 - abs(dot(vN, vV)), 3.0); }
  else { a = (1.0 - y) * (0.55 + 0.45 * fb(p)); c = mix(uC1, uC2, y); }
  gl_FragColor = vec4(c, a * uA); }`;
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
const GEO = {};
const geo = (k) => GEO[k] || (GEO[k] = k === 'wall' ? new THREE.CylinderGeometry(1, 1, 1, 56, 1, true).translate(0, 0.5, 0) : k === 'funnel' ? lathe([[0.09, 0], [0.13, 0.15], [0.22, 0.35], [0.38, 0.58], [0.62, 0.8], [1, 1]]) : k === 'ball' ? new THREE.SphereGeometry(1, 36, 22) : k === 'shell' ? lathe([[0.02, -0.12], [0.62, 0], [0.98, 0.14], [1, 0.32], [0.72, 0.62], [0.3, 1]]) : k === 'disc' ? new THREE.RingGeometry(0.72, 1, 56).rotateX(-Math.PI / 2) : k === 'ice' ? new THREE.ConeGeometry(0.34, 2.3, 6).rotateX(Math.PI) : star());
function star() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15); }

// light that fades out right in front of the camera, so that a bolt never crosses the picture as a fat stripe
const faint = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= smoothstep(3.0, 9.0, 1.0 / gl_FragCoord.w);'); }; return m; };
export class Shows {
  constructor(scene) { this.scene = scene; this.list = []; this.t = 0; this.iceMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.75, 1.5, 2.1), transparent: true, opacity: 0.86, fog: false }); this.starMat = [[3, 2.5, 0.9], [2.1, 1.3, 3], [1.1, 2.6, 2.9]].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), fog: false })); this.boltMat = {}; }
  // a shape with a living pattern.  mode: 0 flames, 1 wind, 2 lightning, 3 a soft glow
  shape(kind, mode, c1, c2, o = {}) {
    const u = { uT: { value: rand(0, 50) }, uA: { value: o.a ?? 1 }, uMode: { value: mode }, uScale: { value: new THREE.Vector2(...(o.scale || [12, 3])) }, uScroll: { value: new THREE.Vector2(...(o.scroll || [0, -1.5])) }, uC1: { value: new THREE.Color(...c1) }, uC2: { value: new THREE.Color(...c2) } };
    const m = new THREE.Mesh(geo(kind), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; m.renderOrder = 6; this.scene.add(m); const e = { m, u, t: 0, T: o.T || 1e9, tick: o.tick, sp: o.speed || 1 }; this.list.push(e); return e;
  }
  drop(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); this.scene.remove(e.m); if (e.u) e.m.material.dispose(); if (e.own) e.m.geometry.dispose(); }
  // a crooked bolt of light from a to b that flickers and is gone
  bolt(a, b, w = 0.16, col = [6, 5.4, 2.4], T = 0.32) {
    const key = col.join(','), mat = this.boltMat[key] || (this.boltMat[key] = faint(new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); const L = a.distanceTo(b), n = clamp(Math.round(L / 1.6), 4, 22), pos = [], idx = []; const seg = (p, q, k) => { const d = new THREE.Vector3().subVectors(q, p).normalize(), s1 = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), s2 = new THREE.Vector3().crossVectors(d, s1); for (const s of [s1, s2]) { const i = pos.length / 3; for (const [e, f] of [[p, -1], [p, 1], [q, 1], [q, -1]]) pos.push(e.x + s.x * k * f, e.y + s.y * k * f, e.z + s.z * k * f); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); } };
    let p = a.clone(); const j = Math.min(1.5, L * 0.055); for (let i = 1; i <= n; i++) { const k = i / n, q = new THREE.Vector3().lerpVectors(a, b, k); if (i < n) q.add(new THREE.Vector3(rand(-j, j), rand(-j, j), rand(-j, j))); seg(p, q, w * (1 - k * 0.35)); if (i > 1 && i < n - 1 && Math.random() < 0.3) { let c = q.clone(); for (let z = 0; z < 2; z++) { const e = c.clone().add(new THREE.Vector3(rand(-j, j) * 2, rand(-j, j) * 2, rand(-j, j) * 2)).add(new THREE.Vector3().subVectors(b, a).multiplyScalar(0.06)); seg(c, e, w * 0.45); c = e; } } p = q; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 6; this.scene.add(m); this.list.push({ m, t: 0, T, own: true, tick: (e, k) => { m.visible = k < 0.45 || (k > 0.55 && k < 0.8) || Math.random() < 0.5; } });
  }
  // an icicle or a star that falls to (x, y, z), then `land`; an icicle stays stuck in the ground for a moment
  fall(kind, x, y, z, o = {}) {
    const m = new THREE.Mesh(geo(kind), kind === 'ice' ? this.iceMat : this.starMat[Math.floor(Math.random() * 3)]); m.frustumCulled = false; const s = o.size || 1, ox = o.ox || 0, oz = o.oz || 0, top = o.top || 24, T = o.T || 0.45, stay = o.stay || 0; m.scale.setScalar(s); if (kind === 'ice') m.rotation.set(rand(-0.12, 0.12), rand(0, 6), rand(-0.12, 0.12)); m.position.set(x + ox, y + top, z + oz); this.scene.add(m); let hit = false; const off = kind === 'ice' ? 0.75 * s : 0.5;
    this.list.push({ m, t: 0, T: T + stay, tick: (e) => { const k = Math.min(1, e.t / T), q = 1 - k * (kind === 'ice' ? k : 1); m.position.set(x + ox * q, y + off + top * q, z + oz * q); if (kind !== 'ice') { m.rotation.y += 0.2; m.rotation.z += 0.13; } if (o.trail && k < 1) o.trail(m.position); if (k >= 1 && !hit) { hit = true; if (o.land) o.land(); if (kind !== 'ice') m.visible = false; } if (hit && stay) m.scale.setScalar(s * (1 - clamp((e.t - T) / stay, 0, 1) ** 3)); } });
  }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const e = this.list[i]; if (!e) continue; e.t += dt; if (e.u) e.u.uT.value += dt * e.sp; if (e.t >= e.T) { if (e.tick) e.tick(e, 1, dt); this.drop(e); continue; } if (e.tick) e.tick(e, e.t / e.T, dt); } }
  clear() { for (const e of [...this.list]) this.drop(e); this.list = []; }
}
