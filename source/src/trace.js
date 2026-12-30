// Ray tracing through the blocks, for the "Ray Traced" graphics level. The whole island sits in a small 3D texture: a solid cell
// holds its block, an open cell holds how many blocks of free room there are around it, so a ray can leap through open air.
// Every frame, at half size: one ray to the sun (soft shadows at any distance), one bouncing off to see what light comes back
// (soft corners, coloured light from grass, brick and lava), one to a lamp nearby (lamps throw real shadows) and mirror rays for
// ice, gold, polished stone and wet ground. The result is steadied over time, smoothed along surfaces, and used by everything.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared, attach, LOOK, REAL_CAMERA } from './look.js';
import { BLOCKS, B } from './blocks.js';
import { TEX_DATA } from './textures.js';
import { GLOW, lampPower } from './light.js';
import { W, D, H } from './world.js';

const NOTHING = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); NOTHING.needsUpdate = true;
export const REACH = 15; // the furthest leap
export const TRACE = /* glsl */`
#if TIER == 3
uniform sampler3D uVox; uniform sampler2D uPal;
// follow a ray until it meets a solid block. Glass lets it through and colours it (tint).
bool walk(vec3 o, vec3 d, float far, int steps, out float t, out vec3 n, out float id, inout vec3 tint) {
  d = vec3(abs(d.x) < 1e-5 ? 1e-5 : d.x, abs(d.y) < 1e-5 ? 1e-5 : d.y, abs(d.z) < 1e-5 ? 1e-5 : d.z); vec3 inv = 1.0 / d, pos = step(vec3(0.0), d); t = 0.0; n = vec3(0.0, 1.0, 0.0); id = 0.0; bool inside = true;
  if (o.y >= 95.99) { if (d.y >= 0.0) return false; t = (95.98 - o.y) * inv.y; } vec3 c = floor(o + d * t);
  for (int i = 0; i < steps; i++) {
    if (c.x < 0.0 || c.z < 0.0 || c.x >= WSIZE.x || c.z >= WSIZE.z || c.y >= WSIZE.y || c.y < 0.0) return false;
    float v = floor(texelFetch(uVox, ivec3(c.y, c.z, c.x), 0).r * 255.0 + 0.5), room = 1.0;
    if (v < 200.0) { if (!inside) { vec4 p = texelFetch(uPal, ivec2(int(v), 0), 0); if (p.a > 0.9) { id = v; return true; } tint *= mix(vec3(0.94), p.rgb * p.rgb * 1.6, p.a * 2.0); } } else { inside = false; room = 255.0 - v; }
    vec3 lo = c - room + 1.0, hi = c + room, ts = (mix(lo, hi, pos) - o) * inv; float m = min(ts.x, min(ts.y, ts.z)); t = max(t, m); if (t > far) return false;
    vec3 ax = m == ts.x ? vec3(1.0, 0.0, 0.0) : m == ts.y ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0); c = mix(clamp(floor(o + d * t), lo, hi - 1.0), mix(lo - 1.0, hi, pos), ax); n = -sign(d) * ax;
  }
  return false;
}
vec3 blockColour(vec3 p, vec3 n, float id) { vec3 a = texelFetch(uPal, ivec2(int(id), n.y > 0.5 ? 0 : 1), 0).rgb; if (n.y > 0.5) { vec2 u = p.xz / WSIZE.xz; float g = texelFetch(uHeightTex, ivec2(p.xz), 0).r * 255.0; if (abs(g - p.y) < 0.6) a = texelFetch(uTopTex, ivec2(p.xz), 0).rgb; } return a; }
// how a block that a ray has met is lit
vec3 glowOf(float id) { return texelFetch(uPal, ivec2(int(id), 2), 0).rgb * 3.0; }
vec3 lightAt(vec3 p, vec3 n, float sunK) { vec4 l = texture(uLV, (p + n * 0.6) / WSIZE); return uSunCol * max(dot(n, uSunDir), 0.0) * sunK + skyIrr(n) * lvl(l.r) * 0.9 + lvl3(l.gba) * uLampK * 0.9 + uAmbMin; }
float sunRay(vec3 p, vec3 d, int steps) { float t; vec3 n; float id; vec3 tint = vec3(1.0); return walk(p, d, 230.0, steps, t, n, id, tint) ? 0.0 : dot(tint, vec3(0.333)); }
vec4 mirrorTrace(vec3 p, vec3 r) {
  float t; vec3 n; float id; vec3 tint = vec3(1.0); if (!walk(p, r, uFogFar, 72, t, n, id, tint)) return vec4(0.0); vec3 q = p + r * t; vec3 c = blockColour(q, n, id) * lightAt(q, n, dot(n, uSunDir) > 0.0 ? sunRay(q + n * 0.02, uSunDir, 40) * cloudSun(q) : 0.0) + glowOf(id);
  return vec4(mix(c * tint, skyAt(r), 1.0 - exp(-t * uHaze)), 1.0 - smoothstep(uFogFar * 0.6, uFogFar * 0.9, t));
}
#endif
`;

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = /* glsl */`
#define TIER 3
${REAL_CAMERA}
${LOOK}
${TRACE}
uniform sampler2D uG; uniform mat4 uInv; uniform vec2 uPx; uniform float uFrame; varying vec2 vUv;
bool surface(vec2 uv, out vec3 p, out vec3 n, out float gloss, out float dist) { vec4 g = texture2D(uG, uv); dist = g.w; if (dist <= 0.0) return false; float l = length(g.xyz); n = g.xyz / l; gloss = clamp((l - 0.5) * 2.0, 0.0, 1.0); vec4 q = uInv * vec4(uv * 2.0 - 1.0, 1.0, 1.0); p = cameraPosition + normalize(q.xyz / q.w - cameraPosition) * dist; return true; }
float rnd(float k) { return ign(gl_FragCoord.xy + vec2(k * 47.3, k * 17.9) + 5.588238 * mod(uFrame + k * 13.0, 64.0)); }
`;
const LAMPS = 16;
const FS_LIGHT = /* glsl */`
${HEAD}
uniform int uLampN; uniform vec4 uLampPos[${LAMPS}]; uniform vec3 uLampCol[${LAMPS}];
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB;
void main() {
  vec3 p, n; float gloss, dist; oA = vec4(0.0, 0.0, 0.0, 1.0); oB = vec4(0.0); if (!surface(vUv, p, n, gloss, dist)) return; vec3 o = p + n * (0.02 + dist * 0.0006); float t, id; vec3 hn, tint;
  // the sun (or the moon): a small disc, so shadows are sharp where they start and soft further away
  float sun = 0.0, ndl = dot(n, uSunDir); vec3 extra = vec3(0.0);
  if (ndl > -0.02) { float a = rnd(1.0) * 6.2832, r = sqrt(rnd(2.0)) * 0.022; vec3 u = normalize(cross(uSunDir, vec3(0.31, 0.2, 0.93))), v = cross(uSunDir, u); vec3 d = normalize(uSunDir + (u * cos(a) + v * sin(a)) * r); tint = vec3(1.0); if (!walk(o, d, 230.0, 60, t, hn, id, tint)) { sun = dot(tint, vec3(0.333)); extra = uSunCol * max(ndl, 0.0) * (tint - sun); } }
  // light bouncing about: one ray per pixel in a random direction
  float a = rnd(3.0) * 6.2832, z = sqrt(rnd(4.0)); vec3 u = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), v = cross(n, u); vec3 d = normalize((u * cos(a) + v * sin(a)) * z + n * sqrt(max(0.0, 1.0 - z * z)) + n * 0.001); tint = vec3(1.0); vec3 gi;
  if (walk(o, d, 60.0, 36, t, hn, id, tint)) { vec3 q = o + d * t; float s = dot(hn, uSunDir) > 0.0 ? sunRay(q + hn * 0.02, uSunDir, 40) * cloudSun(q) : 0.0; gi = blockColour(q, hn, id) * lightAt(q, hn, s) + min(glowOf(id), vec3(2.5)); } else gi = skyAt(d) + uAmbMin; gi *= tint; if (p.y < SEA_Y - 0.1) gi *= 0.7;
  // one lamp nearby, picked by how much light it could give here
  vec3 lamp = vec3(0.0); float sum = 0.0, w = 0.0, k = rnd(5.0); int pick = -1;
  for (int i = 0; i < ${LAMPS}; i++) { if (i >= uLampN) break; vec3 l = uLampPos[i].xyz - p; float d2 = dot(l, l), rr = uLampPos[i].w; float f = max(0.0, 1.0 - d2 / (rr * rr)); if (f <= 0.0) continue; float q = f * f / (1.0 + d2 * 0.06) * max(dot(n, l) * inversesqrt(d2) + 0.08, 0.0) * dot(uLampCol[i], vec3(0.34)); if (q <= 0.0) continue; sum += q; float c = q / sum; if (k < c) { pick = i; w = q; k /= c; } else k = (k - c) / (1.0 - c); }
  if (pick >= 0) { vec3 l = uLampPos[pick].xyz + (vec3(rnd(6.0), rnd(7.0), rnd(8.0)) - 0.5) * 0.3 - o; float dl = length(l); tint = vec3(1.0); if (!walk(o, l / dl, dl - 0.62, 32, t, hn, id, tint)) lamp = uLampCol[pick] / max(dot(uLampCol[pick], vec3(0.34)), 0.001) * sum * tint; }
  oA = vec4(min(gi, vec3(6.0)), sun); oB = vec4(min(lamp, vec3(8.0)) + extra, 0.0);
}`;
const FS_MIRROR = /* glsl */`
${HEAD}
void main() { vec3 p, n; float gloss, dist; gl_FragColor = vec4(0.0); if (!surface(vUv, p, n, gloss, dist) || gloss < 0.38) return; vec3 V = normalize(p - cameraPosition), r = reflect(V, n); float rough = 1.0 - gloss; r = normalize(r + (vec3(rnd(1.0), rnd(2.0), rnd(3.0)) - 0.5) * rough * rough * 0.7); if (dot(r, n) < 0.02) r = normalize(r + n * 0.1); gl_FragColor = mirrorTrace(p + n * 0.03, r); if (gl_FragColor.a > 0.0) gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(8.0)); }`;
// steady over time: find where this spot was on the last picture and mix the new light in
const FS_TIME = /* glsl */`
#define TIER 3
${REAL_CAMERA}
${LOOK}
uniform sampler2D uG, uG0, uA, uB, uA0, uB0; uniform mat4 uInv, uPrev; uniform vec3 uCam0; uniform vec2 uPx; varying vec2 vUv; layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB;
void main() {
  vec4 g = texture2D(uG, vUv), A = texture2D(uA, vUv), Bn = texture2D(uB, vUv); float n = 0.0; oA = A; oB = vec4(Bn.rgb, 1.0 / 64.0); if (g.w <= 0.0) return; vec4 q = uInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 p = cameraPosition + normalize(q.xyz / q.w - cameraPosition) * g.w; vec4 c = uPrev * vec4(p, 1.0); vec2 uv = c.xy / c.w * 0.5 + 0.5; if (c.w <= 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return;
  float want = length(p - uCam0); vec3 N = normalize(g.xyz); vec2 st = uv / uPx - 0.5, b = floor(st), f = st - b; vec4 a = vec4(0.0), bb = vec4(0.0); float w = 0.0; ivec2 mx = ivec2(1.0 / uPx + 0.5) - 1;
  for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1), t = clamp(ivec2(b) + o, ivec2(0), mx); vec4 h = texelFetch(uG0, t, 0); float k = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y); if (abs(h.w - want) > 0.06 + want * 0.03 || dot(normalize(h.xyz + 1e-5), N) < 0.8) k = 0.0; a += texelFetch(uA0, t, 0) * k; bb += texelFetch(uB0, t, 0) * k; w += k; }
  if (w < 0.05) return; a /= w; bb /= w; n = min(bb.a * 64.0, 40.0); float lo = 1.0, hi = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float s = texture2D(uA, vUv + vec2(x, y) * uPx).a; lo = min(lo, s); hi = max(hi, s); }
  float k = 1.0 / (n + 1.0); float sun = clamp(a.a, lo - 0.12, hi + 0.12); oA = vec4(mix(a.rgb, A.rgb, max(k, 0.035)), mix(sun, A.a, max(k, 0.09))); oB = vec4(mix(bb.rgb, Bn.rgb, max(k, 0.06)), (n + 1.0) / 64.0);
}`;
// smooth along surfaces, never across edges; fresh pixels borrow more from their neighbours
const FS_SMOOTH = /* glsl */`
precision highp float; uniform sampler2D uG, uA, uB; uniform vec2 uPx; uniform float uStep; varying vec2 vUv; layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB;
void main() {
  vec4 g = texture2D(uG, vUv), A = texture2D(uA, vUv), Bn = texture2D(uB, vUv); oA = A; oB = Bn; if (g.w <= 0.0) return; vec3 N = normalize(g.xyz); float n = Bn.a * 64.0, wide = mix(1.6, 0.75, clamp(n / 24.0, 0.0, 1.0)); vec4 a = A; vec3 b = Bn.rgb; float w = 1.0, ws = 1.0, s = A.a; float slope = 0.02 + g.w * 0.012 * uStep;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue; vec2 o = vec2(x, y) * uStep * uPx; vec4 h = texture2D(uG, vUv + o); if (h.w <= 0.0) continue; float k = (x == 0 || y == 0 ? 0.62 : 0.38) * wide; k *= pow(max(dot(normalize(h.xyz), N), 0.0), 16.0) * exp(-abs(h.w - g.w) / (slope * 3.0)); vec4 q = texture2D(uA, vUv + o); a.rgb += q.rgb * k; b += texture2D(uB, vUv + o).rgb * k; w += k; float ks = k * (uStep < 3.0 ? 1.0 : 0.35) * exp(-abs(q.a - A.a) * mix(1.0, 5.0, clamp(n / 16.0, 0.0, 1.0))); s += q.a * ks; ws += ks; }
  oA = vec4(a.rgb / w, s / ws); oB = vec4(b / w, Bn.a);
}`;
const PRE_VS = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aInfo; varying vec3 vN, vP; varying vec2 vT; varying vec2 vI;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wp = instanceMatrix * wp; objectNormal = mat3(instanceMatrix) * objectNormal;
  #endif
  wp = modelMatrix * wp; vN = mat3(modelMatrix) * objectNormal; vP = wp.xyz; vT = uv; vI = vec2(floor(aInfo.z * 255.0 + 0.5), aInfo.w); gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const PRE_FS = /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray uAtlas, uNormAtlas; varying vec3 vN, vP; varying vec2 vT; varying vec2 vI;
void main() { bool cut = vI.y > 0.02 && vI.y < 0.98; if (cut) { vec4 lt = texture(uAtlas, vec3(vT, vI.x)); if (lt.a < 0.5) discard; if (vI.y > 0.41 && vI.y < 0.47) { vec2 q = vT * 2.0 - 1.0; if (dot(q, q) + (0.5 - dot(lt.rgb, vec3(0.3, 0.5, 0.2)) * 1.6) * 0.85 > 0.86) discard; } } float gloss = vI.y < 0.02 ? texture(uNormAtlas, vec3(vT, vI.x)).a : 0.0; if (!cut && !gl_FrontFacing) discard; vec3 n = normalize(vN); gl_FragColor = vec4(n * (0.5 + 0.5 * gloss), length(vP - cameraPosition)); }`;

const lin = (v) => Math.pow(v / 255, 2.2);
export class Tracer {
  static works(r) { const gl = r.getContext(); return gl.getParameter(gl.MAX_3D_TEXTURE_SIZE) >= Math.max(W, D) && !!r.extensions.has('EXT_color_buffer_float'); }
  constructor(renderer) {
    this.r = renderer; this.quad = new FullScreenQuad(); this.frame = 0; this.w = this.h = 0; this.ready = false; this.fresh = true; this.lamps = { n: { value: 0 }, pos: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, col: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) } };
    this.inv = new THREE.Matrix4(); this.prev = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.cam0 = new THREE.Vector3(); this.vox = null; this.uVox = shared.uVox; this.uPal = shared.uPal;
    const own = { uInv: { value: this.inv }, uPx: { value: new THREE.Vector2() }, uFrame: { value: 0 }, uG: { value: null } }; this.own = own;
    const mk = (fs, u, mrt) => { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, glslVersion: mrt ? THREE.GLSL3 : null }); m.uniforms = Object.assign({}, u); attach(m); return m; };
    this.mLight = mk(FS_LIGHT, { ...own, uLampN: this.lamps.n, uLampPos: this.lamps.pos, uLampCol: this.lamps.col }, true); this.mMirror = mk(FS_MIRROR, own); this.mTime = mk(FS_TIME, { uInv: own.uInv, uPx: own.uPx, uG: own.uG, uG0: { value: null }, uA: { value: null }, uB: { value: null }, uA0: { value: null }, uB0: { value: null }, uPrev: { value: this.prev }, uCam0: { value: this.cam0 } }, true); this.mSmooth = mk(FS_SMOOTH, { uPx: own.uPx, uG: own.uG, uA: { value: null }, uB: { value: null }, uStep: { value: 1 } }, true);
    this.pre = new THREE.ShaderMaterial({ vertexShader: PRE_VS, fragmentShader: PRE_FS, side: THREE.DoubleSide, blending: THREE.NoBlending }); this.pre.uniforms.uAtlas = shared.uAtlas; this.pre.uniforms.uNormAtlas = shared.uNormAtlas; this.clear = new THREE.Color(0, 0, 0);
  }
  // ---- the island as a 3D texture
  setWorld(world) {
    this.world = world; const t0 = performance.now(); if (!this.solid) this.palette(); const N = W * D * H, v = (this.vox = this.vox || new Uint8Array(N)), data = world.data, solid = this.solid; for (let i = 0; i < N; i++) v[i] = solid[data[i]] ? data[i] : 255 - REACH;
    this.room(0, 0, 0, W - 1, H - 1, D - 1); if (this.tex) this.tex.dispose(); const t = (this.tex = new THREE.Data3DTexture(v, H, D, W)); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; this.uVox.value = t; this.ready = true; this.fresh = true; this.ms = performance.now() - t0;
  }
  // how much free room is around each open cell of a box (two sweeps, corners included); values are 255 − distance
  room(x0, y0, z0, x1, y1, z1) {
    const v = this.vox, X = D * H, Z = H; const at = (x, y, z) => (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H ? 255 - REACH : v[x * X + z * Z + y]); const val = (q) => (q < 200 ? 255 : q); // a solid cell counts as distance 0
    const sweep = (s) => {
      const xs = s > 0 ? [x0, x1 + 1, 1] : [x1, x0 - 1, -1], ys = s > 0 ? [y0, y1 + 1, 1] : [y1, y0 - 1, -1], zs = s > 0 ? [z0, z1 + 1, 1] : [z1, z0 - 1, -1];
      for (let x = xs[0]; x !== xs[1]; x += xs[2]) for (let z = zs[0]; z !== zs[1]; z += zs[2]) { const edgeXZ = x < 1 || z < 1 || x >= W - 1 || z >= D - 1, base = x * X + z * Z; const a = base - s * X, b = base - s * Z;
        for (let y = ys[0]; y !== ys[1]; y += ys[2]) { const i = base + y, c = v[i]; if (c < 200) continue; let m = c;
          if (edgeXZ || y < 1 || y >= H - 1) { for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) m = Math.max(m, val(at(x - s, y + p, z + q)) - 1); for (let p = -1; p <= 1; p++) m = Math.max(m, val(at(x, y + p, z - s)) - 1); m = Math.max(m, val(at(x, y - s, z)) - 1); }
          else { for (let k = a - Z + y - 1, r = 0; r < 3; r++, k += Z) { let q = v[k]; q = q < 200 ? 254 : q - 1; if (q > m) m = q; q = v[k + 1]; q = q < 200 ? 254 : q - 1; if (q > m) m = q; q = v[k + 2]; q = q < 200 ? 254 : q - 1; if (q > m) m = q; } for (let k = b + y - 1, r = 0; r < 3; r++, k++) { let q = v[k]; q = q < 200 ? 254 : q - 1; if (q > m) m = q; } let q = v[i - s]; q = q < 200 ? 254 : q - 1; if (q > m) m = q; }
          v[i] = m; } }
    }; sweep(1); sweep(-1);
  }
  // blocks that change in one frame are put together and worked out once
  touch(x, y, z) { const e = this.edit; if (!e) this.edit = [x, y, z, x, y, z]; else { e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.min(e[2], z); e[3] = Math.max(e[3], x); e[4] = Math.max(e[4], y); e[5] = Math.max(e[5], z); } }
  flush() { const e = this.edit; if (e) { this.edit = null; this.change(...e); } }
  change(x0, y0, z0, x1, y1, z1) {
    if (!this.ready) return; const R = REACH, a = [Math.max(0, x0 - R), Math.max(0, y0 - R), Math.max(0, z0 - R), Math.min(W - 1, x1 + R), Math.min(H - 1, y1 + R), Math.min(D - 1, z1 + R)], v = this.vox, data = this.world.data, solid = this.solid; const [ax, ay, az, bx, by, bz] = a;
    for (let x = ax; x <= bx; x++) for (let z = az; z <= bz; z++) { const b = (x * D + z) * H; for (let y = ay; y <= by; y++) v[b + y] = solid[data[b + y]] ? data[b + y] : 255 - R; } this.room(...a);
    const gl = this.r.getContext(), p = this.r.properties.get(this.tex); if (!p.__webglTexture) { this.tex.needsUpdate = true; return; } const sx = by - ay + 1, sy = bz - az + 1, sz = bx - ax + 1, out = new Uint8Array(sx * sy * sz); let k = 0; for (let x = ax; x <= bx; x++) for (let z = az; z <= bz; z++) { const b = (x * D + z) * H + ay; out.set(v.subarray(b, b + sx), k); k += sx; }
    this.r.state.activeTexture(gl.TEXTURE0); this.r.state.bindTexture(gl.TEXTURE_3D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage3D(gl.TEXTURE_3D, 0, ay, az, ax, sx, sy, sz, gl.RED, gl.UNSIGNED_BYTE, out); this.r.state.unbindTexture();
  }
  // average colour of every block (from above, from the side), its glow, and how see-through it is
  palette() {
    this.solid = new Uint8Array(256); const d = new Float32Array(256 * 3 * 4); const TINT = { grass: [0.5, 0.78, 0.36], foliage: [0.4, 0.68, 0.3], birch: [0.5, 0.75, 0.36], pine: [0.3, 0.48, 0.34], autumn: [0.92, 0.5, 0.2] }; const stained = new Set([B.STAINED_RED, B.STAINED_BLUE, B.STAINED_GREEN, B.STAINED_YELLOW, B.STAINED_PURPLE]);
    for (const b of BLOCKS) {
      if (!b || !b.tex || b.kind !== 'cube') continue; this.solid[b.id] = 1; const t = b.tex, avg = (name) => { const q = TEX_DATA[name]; let r = 0, g = 0, l = 0, n = 0; for (let i = 0; i < 256; i++) { if (b.cutout && q[i * 4 + 3] < 128) continue; r += lin(q[i * 4]); g += lin(q[i * 4 + 1]); l += lin(q[i * 4 + 2]); n++; } return n ? [r / n, g / n, l / n] : [0.5, 0.5, 0.5]; }; const k = b.tint ? TINT[b.tint].map((v) => Math.pow(v, 1.9)) : [1, 1, 1];
      const top = avg(t.top || t.all), side = avg(t.side || t.all), pass = b.id === B.GLASS ? 0 : stained.has(b.id) ? 0.5 : 1; for (let c = 0; c < 3; c++) { d[b.id * 4 + c] = top[c] * k[c]; d[(256 + b.id) * 4 + c] = side[c] * (b.id === B.GRASS ? 1 : k[c]); } d[b.id * 4 + 3] = d[(256 + b.id) * 4 + 3] = pass; const g = GLOW[b.id]; if (g) for (let c = 0; c < 3; c++) d[(512 + b.id) * 4 + c] = lampPower((g >> (4 + c * 4)) & 15) * 0.8;
    }
    const t = new THREE.DataTexture(d, 256, 3, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.uPal.value = t;
  }
  // ---- the pictures it works on
  setSize(w, h) {
    w = Math.max(8, Math.floor(w / 2)); h = Math.max(8, Math.floor(h / 2)); if (w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h; const o = (count, depth) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: !!depth, count }); this.g = [o(1, true), o(1, true)]; this.raw = o(2); this.hist = [o(2), o(2)]; this.tmp = [o(2), o(2)]; this.mir = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); this.own.uPx.value.set(1 / w, 1 / h); shared.uRtSize.value.set(w, h); this.fresh = true;
  }
  free() { for (const t of [...(this.g || []), this.raw, ...(this.hist || []), ...(this.tmp || []), this.mir]) if (t) t.dispose(); this.w = this.h = 0; }
  setLamps(list) { const L = this.lamps; L.n.value = Math.min(LAMPS, list.length); for (let i = 0; i < L.n.value; i++) { const e = list[i]; L.pos.value[i].set(e.x, e.y, e.z, e.r); L.col.value[i].setRGB(e.c[0], e.c[1], e.c[2]); } }
  // everything solid takes part: blocks, creatures, people, rides (but not glows, water or glassy things)
  mark(scene) { const seen = this.seen || (this.seen = new WeakMap()); scene.traverse((o) => { if (!o.isMesh || seen.get(o) === o.material) return; const m = o.material; seen.set(o, m); if (m && !m.transparent && !m.userData.crowd && !o.userData.cover && (m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial || m.userData.terrain)) o.layers.enable(2); else o.layers.disable(2); }); }
  pass(mat, target) { this.r.setRenderTarget(target); this.quad.material = mat; this.quad.render(this.r); }
  render(scene, camera) {
    if (!this.ready || !this.w) return; this.mark(scene); const r = this.r, f = this.frame++, G1 = this.g[f & 1], G0 = this.g[(f + 1) & 1], H1 = this.hist[f & 1], H0 = this.hist[(f + 1) & 1]; const keep = { layers: camera.layers.mask, auto: r.shadowMap.autoUpdate, ov: scene.overrideMaterial, bg: scene.background, tm: r.toneMapping, ac: r.autoClear, a: r.getClearAlpha() }; r.getClearColor(this.clear);
    camera.updateMatrixWorld(); this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.inv.copy(this.vp).invert(); if (this.fresh) { this.prev.copy(this.vp); this.cam0.copy(camera.position); }
    // who is where: distance and direction of every surface
    r.autoClear = true; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; camera.layers.set(2); scene.overrideMaterial = this.pre; scene.background = null; r.setClearColor(0x000000, 0); r.setRenderTarget(G1); r.clear(); r.render(scene, camera); scene.overrideMaterial = keep.ov; scene.background = keep.bg; camera.layers.mask = keep.layers;
    this.own.uG.value = G1.texture; this.own.uFrame.value = f % 1024; this.pass(this.mLight, this.raw); this.pass(this.mMirror, this.mir);
    const T = this.mTime.uniforms; T.uG0.value = this.fresh ? null : G0.texture; T.uA.value = this.raw.textures[0]; T.uB.value = this.raw.textures[1]; T.uA0.value = H0.textures[0]; T.uB0.value = H0.textures[1]; this.pass(this.mTime, H1);
    const S = this.mSmooth.uniforms; let src = H1; [1, 2, 4, 1].forEach((s, i) => { S.uA.value = src.textures[0]; S.uB.value = src.textures[1]; S.uStep.value = s; const dst = this.tmp[i & 1]; this.pass(this.mSmooth, dst); src = dst; });
    shared.uRtA.value = src.textures[0]; shared.uRtB.value = src.textures[1]; shared.uRtR.value = this.mir.texture; shared.uRtG.value = G1.texture; shared.uRtOn.value = 1; this.prev.copy(this.vp); this.cam0.copy(camera.position); this.fresh = false; r.setClearColor(this.clear, keep.a); r.shadowMap.autoUpdate = keep.auto; r.toneMapping = keep.tm; r.autoClear = keep.ac; r.setRenderTarget(null);
  }
  dispose() { this.free(); shared.uRtOn.value = 0; if (this.tex) this.tex.dispose(); this.tex = null; this.vox = null; this.ready = false; for (const k of ['uRtA', 'uRtB', 'uRtR', 'uRtG']) shared[k].value = NOTHING; if (this.uPal.value) this.uPal.value.dispose(); this.uPal.value = null; this.uVox.value = null; for (const m of [this.mLight, this.mMirror, this.mTime, this.mSmooth, this.pre]) m.dispose(); }
}
