// What bangs look like: rolling balls of fire that turn into smoke, flames that lick at the beams, blocks that fly, bounce and lie about,
// soot on the walls and a ring of pushed air. Everything of one kind is a single draw call, so that it also runs on a phone.
import * as THREE from 'three';
import { LOOK, attach, shared } from '../look.js';
import { B, BLOCKS, IS_CUBE, IS_OPAQUE, IS_SOLID } from '../blocks.js';
import { clamp, rand } from '../util.js';
import { W, D, H } from '../world.js';

const N3 = /* glsl */`
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }`;
const dyn = (a, n) => new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);

// ---------------------------------------------------------------- balls of fire and smoke
// Each one is a lumpy ball: white hot, then orange, then grey, until holes eat it up. They are solid (no see-through sorting), and the
// smoke stands in the same light as everything else. Steam, dust and spray (o.soft) are a second layer that you can really look through.
export class Blobs {
  constructor(scene, max = 150) { this.max = max; this.L = []; this.hard = new Layer(scene, max, false); this.soft = new Layer(scene, max, true); }
  // r0 → r1: how big it is and gets; heat 1: a ball of fire, 0: only smoke; c: the colour of the smoke
  add(x, y, z, vx, vy, vz, life, r0, r1, heat = 0, c = SMOKE, o = {}) { if (this.L.length >= this.max) this.L.splice(0, 1); this.L.push({ x, y, z, vx, vy, vz, t: -(o.wait || 0), life, r0, r1, heat, c, s: Math.random(), drag: o.drag ?? 1.6, up: o.up ?? 0.9, soft: o.soft || 0 }); }
  update(dt, cam) {
    const L = this.L, A = [], S = []; for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t += dt; if (b.t >= b.life) { L.splice(i, 1); continue; } if (b.t < 0) continue; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vz *= k; b.vy = b.vy * k + b.up * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.soft) { b.d = cam ? (b.x - cam.x) ** 2 + (b.y - cam.y) ** 2 + (b.z - cam.z) ** 2 : 0; S.push(b); } else A.push(b); }
    if (S.length > 1 && cam) S.sort((a, b) => b.d - a.d); this.hard.draw(A); this.soft.draw(S);
  }
  clear() { this.L.length = 0; this.hard.draw([]); this.soft.draw([]); }
}
class Layer {
  constructor(scene, max, soft) {
    const base = new THREE.SphereGeometry(1, 14, 10), g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
    this.p = new Float32Array(max * 4); this.a = new Float32Array(max * 4); this.c = new Float32Array(max * 3); g.setAttribute('iPos', dyn(this.p, 4)); g.setAttribute('iA', dyn(this.a, 4)); g.setAttribute('iC', dyn(this.c, 3)); g.instanceCount = 0; this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {}, ...(soft ? { transparent: true, depthWrite: false } : {}),
      vertexShader: `attribute vec4 iPos, iA; attribute vec3 iC; varying vec3 vN, vW, vO, vC; varying vec4 vA;${N3}
        void main() { vec3 n = normalize(position); float s = iA.z * 17.0; vec3 q = n * 1.7 + s + vec3(0.0, -iA.x * 1.1, 0.0); float d = n3(q), e = 0.12; vec3 gr = vec3(n3(q + vec3(e, 0.0, 0.0)), n3(q + vec3(0.0, e, 0.0)), n3(q + vec3(0.0, 0.0, e))) - d; vN = normalize(n - gr * 3.0); vO = n; vA = iA; vC = iC;
          float near = distance(iPos.xyz, cameraPosition); vW = iPos.xyz + n * iPos.w * smoothstep(0.7, 5.5, near - iPos.w * 0.5) * (0.72 + 0.56 * d); /* (smoke never fills the whole screen) */ gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
      fragmentShader: `${LOOK}${N3} varying vec3 vN, vW, vO, vC; varying vec4 vA;
        void main() {
          float s = vA.z * 17.0, age = vA.x; ${soft ? 'float al = min(1.0, vA.w * 1.15) * (1.0 - age * age) * smoothstep(0.02, 0.8, max(dot(vO, normalize(cameraPosition - vW)), 0.0)); if (al < 0.01) discard;' : ''} float n = n3(vO * 2.9 + s + vec3(0.0, -age * 1.8, 0.0)) * 0.65 + n3(vO * 6.3 - s) * 0.35; ${soft ? 'al *= smoothstep(0.0, 0.3, n + 0.12 - smoothstep(0.3, 1.0, age) * 0.9);' : 'if (n < smoothstep(0.42, 1.0, age) * 0.98) discard;'} vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
          vec4 l = vW.y > 95.0 ? vec4(1.0, 0.0, 0.0, 0.0) : texture(uLV, vW / WSIZE); float w = dot(N, uSunDir) * 0.5 + 0.5; vec3 li = skyIrr(N) * lvl(l.r) + uSunCol * w * w * 0.85 * smoothstep(0.55, 1.0, l.r) + lvl3(l.gba) * uLampK + dynLight(vW, N) + uAmbMin * 2.0;
          vec3 c = vC * (0.72 + 0.5 * n) * li; float h = vA.y * (1.0 - smoothstep(0.0, 0.62, age * 1.35 + (n - 0.5) * 0.55)); float f = h * (0.6 + 0.6 * n) + pow(max(dot(N, V), 0.0), 2.0) * h * 0.45;
          vec3 fire = mix(vec3(0.7, 0.05, 0.005), vec3(3.2, 0.85, 0.09), smoothstep(0.08, 0.5, f)); fire = mix(fire, vec3(6.5, 4.3, 1.5), smoothstep(0.55, 1.0, f)); c = mix(c, fire, smoothstep(0.02, 0.22, f)); gl_FragColor = vec4(air(c, vW, l.r), ${soft ? 'al' : '1.0'});
        }`,
    });
    attach(this.mat); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; if (soft) this.mesh.renderOrder = 3; scene.add(this.mesh); this.mesh.visible = false;
  }
  draw(L) {
    let n = 0; for (const b of L) { const k = b.t / b.life, e = 1 - (1 - k) * (1 - k) * (1 - k), i = n * 4; this.p[i] = b.x; this.p[i + 1] = b.y; this.p[i + 2] = b.z; this.p[i + 3] = b.r0 + (b.r1 - b.r0) * e; this.a[i] = k; this.a[i + 1] = b.heat; this.a[i + 2] = b.s; this.a[i + 3] = b.soft; this.c[n * 3] = b.c[0]; this.c[n * 3 + 1] = b.c[1]; this.c[n * 3 + 2] = b.c[2]; n++; }
    this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const k of ['iPos', 'iA', 'iC']) { const a = this.geo.attributes[k]; a.needsUpdate = true; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); }
  }
}
export const SMOKE = [0.17, 0.16, 0.16], DARK = [0.05, 0.047, 0.05], DUST = [0.52, 0.46, 0.38], SAND = [0.9, 0.7, 0.42], WHITE = [0.82, 0.82, 0.84], STEAM = [0.92, 0.94, 0.98];

// ---------------------------------------------------------------- flames that stay for a while
export class Flames {
  constructor(scene, max = 90) {
    this.max = max; this.L = []; const g = new THREE.InstancedBufferGeometry(), P = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI, c = Math.cos(a) * 0.62, s = Math.sin(a) * 0.62, o = P.length / 3; P.push(-c, 0, -s, c, 0, s, c, 1.5, s, -c, 1.5, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); this.p = new Float32Array(max * 4); this.k = new Float32Array(max * 2); g.setAttribute('iPos', dyn(this.p, 4)); g.setAttribute('iK', dyn(this.k, 2)); g.instanceCount = 0; this.geo = g;
    this.mat = new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 iPos; attribute vec2 iK; varying vec2 vU; varying vec2 vK; uniform float uTime; void main() { vU = uv; vK = iK; vec3 p = position * iPos.w; p.x += sin(uTime * 5.0 + iK.x * 40.0 + position.y * 3.0) * 0.08 * position.y; gl_Position = projectionMatrix * viewMatrix * vec4(p + iPos.xyz, 1.0); }',
      fragmentShader: `varying vec2 vU, vK; uniform float uTime; float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
        void main() { float t = uTime * 1.5 + vK.x * 9.0, y = vU.y; float n = n2(vec2(vU.x * 3.2 + vK.x * 31.0, y * 2.4 - t * 1.6)) * 0.6 + n2(vec2(vU.x * 7.0, y * 5.0 - t * 3.0)) * 0.4; float x = abs(vU.x - 0.5) * 2.0 + (n - 0.5) * 0.7 * y, w = (1.0 - y * 0.85) * (0.6 + n * 0.55); float f = smoothstep(w, w - 0.5, x) * smoothstep(1.0, 0.42, y + n * 0.4) * smoothstep(0.0, 0.1, y + 0.05); if (f < 0.02) discard; vec3 c = mix(vec3(0.9, 0.08, 0.01), vec3(3.0, 0.95, 0.12), smoothstep(0.1, 0.55, f)); c = mix(c, vec3(4.6, 3.2, 1.2), smoothstep(0.62, 1.0, f * (1.15 - y * 0.6))); gl_FragColor = vec4(c * f * vK.y, 1.0); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; scene.add(this.mesh);
  }
  update() { const L = this.L, n = Math.min(L.length, this.max); for (let i = 0; i < n; i++) { const f = L[i]; this.p[i * 4] = f.x; this.p[i * 4 + 1] = f.y; this.p[i * 4 + 2] = f.z; this.p[i * 4 + 3] = f.s; this.k[i * 2] = f.r; this.k[i * 2 + 1] = f.k; } this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.geo.attributes.iPos.needsUpdate = true; this.geo.attributes.iK.needsUpdate = true; } }
  clear() { this.L.length = 0; this.geo.instanceCount = 0; this.mesh.visible = false; }
}

// ---------------------------------------------------------------- soot: burnt patches on whatever is left standing
export class Soot {
  constructor(scene, max = 1400) {
    this.max = max; this.next = 0; this.n = 0; this.at = new Int32Array(max).fill(-1); this.f = new Uint8Array(max); this.scan = 0; const q = new THREE.PlaneGeometry(1, 1); this.c = new Float32Array(max * 4); this.b = new Float32Array(max); q.setAttribute('iC', dyn(this.c, 4)); q.setAttribute('iB', dyn(this.b, 1)); this.time = 0;
    this.mat = new THREE.ShaderMaterial({ uniforms: { uNow: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
      vertexShader: 'attribute vec4 iC; attribute float iB; varying vec3 vW; varying vec4 vC; varying float vB; void main() { vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; vC = iC; vB = iB; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${N3} varying vec3 vW; varying vec4 vC; varying float vB; uniform float uNow; void main() { vec3 q = floor(vW * 16.0) / 16.0; float n = n3(q * 1.7) * 0.6 + n3(q * 5.1) * 0.4, d = length(vW - vC.xyz) / vC.w; float a = smoothstep(1.0, 0.3, d + (n - 0.5) * 0.7); if (a < 0.02) discard; float t = uNow - vB, e = smoothstep(0.62, 0.8, n3(q * 3.3 + 9.0)) * smoothstep(9.0, 0.5, t) * a; float far = 1.0 - smoothstep(110.0, 170.0, length(vW - cameraPosition)); gl_FragColor = vec4(vec3(0.011, 0.009, 0.008) + vec3(2.2, 0.42, 0.03) * e * (0.6 + 0.4 * sin(uNow * 5.0 + n * 30.0)), a * 0.86 * far); }` });
    this.mesh = new THREE.InstancedMesh(q, this.mat, max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh); this.m = new THREE.Matrix4(); this.dirty = false;
  }
  // blacken what you can see of the blocks around a bang
  burn(w, x, y, z, r) {
    const R = Math.ceil(r), cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z); let left = Math.min(420, Math.floor(this.max / 3)); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) {
      const px = cx + a, py = cy + b, pz = cz + c; if (py < 1 || py >= H - 1 || Math.hypot(px + 0.5 - x, py + 0.5 - y, pz + 0.5 - z) > r + 0.6) continue; const id = w.get(px, py, pz); if (!IS_CUBE[id] || !IS_OPAQUE[id] || id === B.LAVA || id === B.ICE) continue;
      for (let f = 0; f < 6 && left > 0; f++) { const n = DIRS[f]; if (IS_OPAQUE[w.get(px + n[0], py + n[1], pz + n[2])]) continue; const ex = px + 0.5 + n[0] * 0.5 - x, ey = py + 0.5 + n[1] * 0.5 - y, ez = pz + 0.5 + n[2] * 0.5 - z; if (ex * n[0] + ey * n[1] + ez * n[2] > 0.6 * r) continue; this.put(px, py, pz, f, x, y, z, r); left--; }
    } this.dirty = true;
  }
  put(x, y, z, f, cx, cy, cz, r) { const i = this.next; this.next = (i + 1) % this.max; this.n = Math.min(this.max, this.n + 1); this.at[i] = (x * D + z) * H + y; this.f[i] = f; const n = DIRS[f], m = this.m.copy(TURN[f]); m.setPosition(x + 0.5 + n[0] * 0.504, y + 0.5 + n[1] * 0.504, z + 0.5 + n[2] * 0.504); this.mesh.setMatrixAt(i, m); this.c[i * 4] = cx; this.c[i * 4 + 1] = cy; this.c[i * 4 + 2] = cz; this.c[i * 4 + 3] = r; this.b[i] = this.time; }
  drop(i) { if (this.at[i] < 0) return; this.at[i] = -1; this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); this.dirty = true; }
  // the block is gone (or was put back): so is its soot
  check(w, all) { const n = all ? this.n : Math.min(this.n, 160); for (let k = 0; k < n; k++) { const i = all ? k : (this.scan = (this.scan + 1) % this.n), c = this.at[i]; if (c < 0) continue; const b = w.data[c]; if (!IS_CUBE[b] || !IS_OPAQUE[b] || !this.open(w, c, this.f[i])) this.drop(i); } }
  open(w, c, f) { const y = c % H, q = (c - y) / H, z = q % D, x = (q - z) / D, n = DIRS[f]; return !IS_OPAQUE[w.get(x + n[0], y + n[1], z + n[2])]; }
  update(dt, w) { this.time += dt; this.mat.uniforms.uNow.value = this.time; if (this.n) this.check(w, false); if (this.dirty) { this.dirty = false; this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.geometry.attributes.iC.needsUpdate = true; this.mesh.geometry.attributes.iB.needsUpdate = true; } this.mesh.visible = this.n > 0; }
  clear() { this.n = this.next = 0; this.at.fill(-1); this.mesh.count = 0; this.dirty = false; this.mesh.visible = false; }
}
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const TURN = DIRS.map((n) => new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n))));

// ---------------------------------------------------------------- blocks that fly, bounce and lie about
// They carry the picture of the block they came from.
export class Rubble {
  constructor(scene, max = 300) {
    this.max = max; this.L = []; const g = new THREE.BoxGeometry(1, 1, 1); this.layer = new Float32Array(max); g.setAttribute('iLayer', dyn(this.layer, 1)); const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = (s) => { attach(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iLayer; varying float vLayer; varying vec2 vBu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = iLayer; vBu = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray uAtlas; varying float vLayer; varying vec2 vBu;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec4 t = texture(uAtlas, vec3(vBu, floor(vLayer + 0.5))); diffuseColor.rgb *= t.rgb; }'); }; mat.customProgramCacheKey = () => 'rubble1';
    this.mesh = new THREE.InstancedMesh(g, mat, max); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true; scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.e = new THREE.Euler(); this.onHit = null;
  }
  add(x, y, z, vx, vy, vz, size, b, o = {}) {
    const d = BLOCKS[b]; if (!d || !d.layers) return null; if (this.L.length >= this.max) { let k = this.L.findIndex((r) => r.rest); if (k < 0) k = 0; this.L.splice(k, 1); }
    const r = { x, y, z, vx, vy, vz, size, life: o.life || rand(9, 16), rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), sx: rand(-9, 9), sz: rand(-9, 9), layer: d.layers[o.top ? 2 : 0] ?? 0, tint: o.tint || null, rest: false, hot: o.hot || 0, trail: 0, hits: 0 }; this.L.push(r); return r;
  }
  update(dt, w, blobs) {
    const L = this.L; for (let i = L.length - 1; i >= 0; i--) {
      const r = L[i]; r.life -= dt; if (r.life <= 0) { L.splice(i, 1); continue; } if (r.hot > 0) { r.hot -= dt; r.trail -= dt; if (r.trail <= 0 && blobs) { r.trail = 0.055; blobs.add(r.x, r.y, r.z, rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2), rand(0.5, 0.95), r.size * 0.45, r.size * 1.25, r.rest ? 0.25 : 0.85, SMOKE); } }
      if (r.rest) continue; r.vy -= 24 * dt; const h = r.size * 0.5; let nx = r.x + r.vx * dt, ny = r.y + r.vy * dt, nz = r.z + r.vz * dt; const solid = (a, b, c) => a >= 0 && c >= 0 && a < W && c < D && b < H && IS_SOLID[w.get(Math.floor(a), Math.floor(b), Math.floor(c))];
      if (solid(nx, r.y, r.z)) { r.vx *= -0.35; nx = r.x; } if (solid(r.x, r.y, nz)) { r.vz *= -0.35; nz = r.z; }
      if (r.vy < 0 && solid(nx, ny - h, nz)) { ny = Math.floor(ny - h) + 1 + h; r.hits++; if (r.vy < -5 && this.onHit) this.onHit(r); r.vy *= -0.32; r.vx *= 0.62; r.vz *= 0.62; r.sx *= 0.5; r.sz *= 0.5; if (Math.abs(r.vy) < 1.4) { r.rest = true; r.rx = Math.round(r.rx / 1.5708) * 1.5708; r.rz = Math.round(r.rz / 1.5708) * 1.5708; } } else if (r.vy > 0 && solid(nx, ny + h, nz)) { r.vy *= -0.2; ny = r.y; }
      if (w.get(Math.floor(nx), Math.floor(ny), Math.floor(nz)) === B.WATER) { r.vx *= 0.9; r.vz *= 0.9; r.vy = Math.max(r.vy, -2.4); r.hot = 0; r.life = Math.min(r.life, 2.5); } if (ny < 0) { L.splice(i, 1); continue; } r.x = nx; r.y = ny; r.z = nz; r.rx += r.sx * dt; r.rz += r.sz * dt;
    }
    const n = Math.min(L.length, this.max), M = this.mesh; for (let i = 0; i < n; i++) { const r = L[i], k = r.size * Math.min(1, r.life * 1.4); this.m.compose(this.v.set(r.x, r.y - (1 - Math.min(1, r.life * 1.4)) * r.size * 0.5, r.z), this.q.setFromEuler(this.e.set(r.rx, r.ry, r.rz)), this.s.set(k, k, k)); M.setMatrixAt(i, this.m); const t = r.tint; M.instanceColor.setXYZ(i, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1); this.layer[i] = r.layer; } M.count = n; M.visible = n > 0; if (n) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; M.geometry.attributes.iLayer.needsUpdate = true; }
  }
  clear() { this.L.length = 0; this.mesh.count = 0; this.mesh.visible = false; }
}

// ---------------------------------------------------------------- the ring of air
export class Rings {
  constructor(scene) { this.scene = scene; this.L = []; this.geo = new THREE.RingGeometry(0.8, 1, 48); }
  add(x, y, z, r, len = 0.45, c = [2.4, 1.8, 1.1], flat = true) { const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; m.scale.setScalar(0.1); this.scene.add(m); this.L.push({ m, r, len, t: 0 }); return m; }
  update(dt) { for (let i = this.L.length - 1; i >= 0; i--) { const q = this.L[i]; q.t += dt; const k = q.t / q.len; if (k >= 1) { this.scene.remove(q.m); q.m.material.dispose(); this.L.splice(i, 1); continue; } q.m.scale.setScalar(0.1 + q.r * (1 - (1 - k) * (1 - k))); q.m.material.opacity = 0.8 * (1 - k) * (1 - k); } }
  clear() { for (const q of this.L) { this.scene.remove(q.m); q.m.material.dispose(); } this.L = []; }
}
void clamp;
