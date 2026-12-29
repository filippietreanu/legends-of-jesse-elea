// What fast flying looks like: wind streaks rushing past, ribbons curling off the wing tips, and a ring of cloud with a bang when a
// dragon goes faster than sound. Used by dragons, and by anything else that goes really fast (rides, the jet).
import * as THREE from 'three';
import { mulberry32, clamp, damp } from './util.js';

const N = 30; // points in one ribbon
const VS = `attribute vec4 aRnd; uniform vec3 uDir, uBox; uniform float uLen, uK; varying float vA; varying vec2 vQ;
void main() {
  vec3 p = mod(aRnd.xyz * uBox - cameraPosition, uBox) - uBox * 0.5; float far = length(p); vec3 w = p + cameraPosition; vec3 side = normalize(cross(uDir, p) + 1e-5);
  w += side * position.x * 0.022 * (1.0 + far * 0.09) + uDir * position.y * uLen * (0.6 + 0.8 * aRnd.w);
  float ahead = dot(normalize(p), uDir); vQ = position.xy; vA = uK * smoothstep(1.6, 5.0, far) * (1.0 - smoothstep(uBox.x * 0.34, uBox.x * 0.5, far)) * step(aRnd.w, 0.35 + uK) * smoothstep(-0.9, 0.2, ahead + 0.6);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const FS = 'uniform vec3 uCol; varying float vA; varying vec2 vQ; void main() { float a = (1.0 - abs(vQ.x) * 2.0) * smoothstep(0.5, 0.0, abs(vQ.y)); gl_FragColor = vec4(uCol, a * vA * 0.5); }';
const RVS = 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const RFS = 'uniform vec3 uCol; varying float vA; void main() { gl_FragColor = vec4(uCol, vA); }';

class Ribbon {
  constructor(scene) {
    this.pts = []; this.k = 0; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 6); this.al = new Float32Array(N * 2); const idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(1, 1, 1) } }, vertexShader: RVS, fragmentShader: RFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh); this.geo = g;
  }
  // p: where the wing tip is now; k: how strong (0 lets it fade away)
  push(p, k, w = 0.1) { this.k = k; this.w = w; const L = this.pts[0]; if (!L || (L.x - p.x) ** 2 + (L.y - p.y) ** 2 + (L.z - p.z) ** 2 > 0.3) { if (L && (L.x - p.x) ** 2 + (L.y - p.y) ** 2 + (L.z - p.z) ** 2 > 900) this.pts.length = 0; this.pts.unshift({ x: p.x, y: p.y, z: p.z, a: k, t: 0 }); if (this.pts.length > N) this.pts.pop(); } else { L.x = p.x; L.y = p.y; L.z = p.z; } this.fresh = true; }
  update(dt, cam) {
    const P = this.pts; if (!P.length) { if (this.mesh.visible) this.mesh.visible = false; return; } if (!this.fresh) { this.idle = (this.idle || 0) + dt; } else this.idle = 0; this.fresh = false; for (const q of P) q.t += dt; while (P.length && P[P.length - 1].t > 0.7) P.pop(); if (P.length < 2) { this.mesh.visible = false; return; }
    const c = cam.position; for (let i = 0; i < P.length; i++) { const q = P[i], r = P[Math.min(P.length - 1, i + 1)], s = P[Math.max(0, i - 1)]; let dx = s.x - r.x, dy = s.y - r.y, dz = s.z - r.z; const vx = q.x - c.x, vy = q.y - c.y, vz = q.z - c.z; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, u = 1 - q.t / 0.7, w = this.w * (0.35 + 0.65 * u); nx *= w / l; ny *= w / l; nz *= w / l; this.pos.set([q.x - nx, q.y - ny, q.z - nz, q.x + nx, q.y + ny, q.z + nz], i * 6); const a = q.a * u * u * (i === 0 ? 0.3 : 1); this.al[i * 2] = this.al[i * 2 + 1] = a; }
    this.geo.setDrawRange(0, (P.length - 1) * 6); this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aA.needsUpdate = true; this.mesh.visible = true;
  }
}
export class FlightFX {
  constructor(scene) {
    this.scene = scene; const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const R = mulberry32(5), a = new Float32Array(170 * 4); for (let i = 0; i < a.length; i++) a[i] = R(); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(a, 4)); geo.instanceCount = 170;
    this.u = { uDir: { value: new THREE.Vector3(0, 0, 1) }, uBox: { value: new THREE.Vector3(34, 24, 34) }, uLen: { value: 2 }, uK: { value: 0 }, uCol: { value: new THREE.Color(1.5, 1.6, 1.8) } };
    this.st = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.st.frustumCulled = false; this.st.renderOrder = 6; this.st.visible = false; scene.add(this.st); this.k = 0; this.want = 0;
    this.rib = new Map(); this.rings = []; this.ringGeo = new THREE.TorusGeometry(1, 0.12, 6, 40);
  }
  // how hard the wind blows past (0 to 1) and which way we are going
  wind(k, vx, vy, vz) { this.want = clamp(k, 0, 1); const l = Math.hypot(vx, vy, vz); if (l > 1) this.u.uDir.value.set(vx / l, vy / l, vz / l); this.speed = l; }
  ribbon(id, p, k, col, w) { let r = this.rib.get(id); if (!r) { r = new Ribbon(this.scene); this.rib.set(id, r); } if (col) r.mat.uniforms.uCol.value.setRGB(col[0], col[1], col[2]); r.push(p, k, w); }
  // the bang: rings of cloud that open up behind you
  boom(p, h, pitch = 0, col = [2.2, 2.4, 2.8]) { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...col), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.copy(p); m.rotation.order = 'YXZ'; m.rotation.set(-pitch, h, 0); m.renderOrder = 6; m.visible = false; this.scene.add(m); this.rings.push({ m, t: -i * 0.09, T: 0.75, R: 11 - i * 2.5 }); } }
  update(dt, cam) {
    this.k = damp(this.k, this.want, this.want > this.k ? 5 : 3, dt); this.want = 0; const on = this.k > 0.02; this.st.visible = on; if (on) { this.u.uK.value = this.k; this.u.uLen.value = 0.8 + Math.min(6, (this.speed || 0) * 0.075); }
    for (const r of this.rib.values()) r.update(dt, cam); for (let i = this.rings.length - 1; i >= 0; i--) { const q = this.rings[i]; q.t += dt; const k = q.t / q.T; q.m.visible = k > 0; if (k >= 1) { this.scene.remove(q.m); q.m.material.dispose(); this.rings.splice(i, 1); continue; } if (k > 0) { const e = 1 - (1 - k) ** 2; q.m.scale.setScalar(0.6 + e * q.R); q.m.material.opacity = (1 - k) * 0.85; } }
  }
  clear() { this.k = this.want = 0; this.st.visible = false; for (const r of this.rib.values()) { r.pts.length = 0; r.mesh.visible = false; } for (const q of this.rings) { this.scene.remove(q.m); q.m.material.dispose(); } this.rings = []; }
}
