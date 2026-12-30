// A crowd: a hundred people and more, each with their own walk, swing and fall, drawn in a handful of draw calls. They are the same voxel people as
// everybody else on the islands. Those close to you are drawn in full, those further away with their flat sides joined together (a tenth of the triangles).
// The arms and legs are moved on the graphics card: every point knows which part it belongs to and round what that part turns.
import * as THREE from 'three';
import { ModelBuilder, Part, K, makeCreatureMaterial } from '../creatures/voxmodel.js';
import { meshSmooth } from '../creatures/smooth.js';
import { hexRgb, srgbToLin } from '../util.js';

// what a part does. 0 stands still, 1 trunk, 2 head, 3/4 legs, 5 the hand with the weapon, 6 the other hand, 7-10 a horse's legs, 11 its neck, 12 its tail, 14 cloth in the wind
export const PART = { torso: 1, cape: 1, head: 2, pupils: 2, mouth: 2, legL: 3, legR: 4, armL: 5, armR: 6 }, HORSE = { body: 0, head: 11, legFL: 7, legFR: 8, legBL: 9, legBR: 10, tail: 12 };
// how they fight: sword and shield, spear, bow, drum, flag, sword on horseback, lance on horseback, a weapon for two hands, wings
export const STYLE = { sword: 0, spear: 1, bow: 2, drum: 3, flag: 4, rsword: 5, lance: 6, two: 7, wings: 8, crew: 9 };

const PARS = /* glsl */`
attribute vec4 aPx; attribute vec3 aPiv; attribute vec4 iA, iB; uniform float uT;
mat3 cX(float a) { float s = sin(a), c = cos(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 cY(float a) { float s = sin(a), c = cos(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 cZ(float a) { float s = sin(a), c = cos(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void crowdPose(inout vec3 p, inout vec3 n) {
  float id = aPx.x, st = aPx.w, ph = iA.x, am = iA.y, sw = iA.z, up = iA.w, lean = iB.x, fl = iB.y, ch = iB.z, sd = iB.w; vec3 hip = vec3(0.0, aPx.y, aPx.z);
  float S = sin(ph), tw = uT + sd * 40.0; bool ride = st > 4.5 && st < 6.5; vec3 T = vec3(0.0); mat3 R = mat3(1.0);
  if (id > 13.5) { float d = max(0.0, (p.y - 0.571) * 0.949 - p.z * 0.315); p.x += sin(uT * 6.5 + sd * 9.0 - d * 4.5) * 0.13 * d; id = 5.0; }
  bool chain = id > 0.5 && (id < 2.5 || (id > 4.5 && id < 6.5)); vec3 c = aPiv; if (st > 3.5 && st < 4.5 && id > 4.5 && id < 5.5) c = vec3(-0.357, 1.036, -0.036);
  if (id > 2.5 && id < 4.5) { float s = id < 3.5 ? 1.0 : -1.0; R = cX(s * S * 0.85 * am * (1.0 - fl) + fl * sin(tw * 11.0 + s * 1.3) * 1.0 + (st > 7.5 && st < 8.5 ? 0.35 : 0.0)); }
  else if (id > 4.5 && id < 6.5) {
    bool w = id < 5.5; float s = w ? -1.0 : 1.0, x = s * S * 0.6 * am, z = w ? -0.07 : 0.07, y = 0.0, hit = smoothstep(0.0, 0.3, sw) * (1.0 - smoothstep(0.42, 0.68, sw));
    if (st < 0.5 || (st > 4.5 && st < 5.5)) { if (w) { x = -0.55 + x * 0.35 - 2.1 * hit; y = 0.5 * (smoothstep(0.3, 0.6, sw) - smoothstep(0.75, 1.0, sw)); } else { x = mix(-0.35 + x * 0.3, -0.65, up); y = -1.3 * up; z += 0.1; T += vec3(-0.12, 0.0, 0.14) * up; } }
    else if (st < 1.5) { if (w) { float lo = max(up, smoothstep(0.0, 0.22, sw) * (1.0 - smoothstep(0.82, 1.0, sw))); x = mix(-1.45 + x * 0.12, -0.1, lo); T.z += sin(clamp((sw - 0.3) / 0.4, 0.0, 1.0) * 3.1416) * 0.5; } else x = mix(-0.4 + x * 0.3, -0.75, up); }
    else if (st < 2.5) { x = mix(-0.25 + x * 0.6, -1.52, up); if (w) { y = -0.5 * up; T.z -= up * 0.1 + sw * 0.16; } else y = 0.12 * up; }
    else if (st < 3.5) { x = -0.85 - up * 0.45 * max(0.0, sin(uT * 7.4 + (w ? 0.0 : 3.1416))); y = w ? 0.35 : -0.35; }
    else if (st < 4.5) x = w ? -1.25 + sin(tw * 1.3) * 0.05 : -0.95;
    else if (st < 6.5) { if (w) { x = mix(-1.35, -0.08, up); T.z += hit * 0.35; } else x = -0.75; }
    else if (st < 7.5) { x = -0.75 + x * 0.2 - 2.2 * hit; y = w ? 0.42 : -0.42; }
    else if (st < 8.5) { float flap = sin(ph) * 0.55 * am; x = mix(0.1, -1.45, hit); z = s * mix(1.35 + flap, 0.25, hit); }
    else { x = -0.6 + x * 0.6 - up * (0.7 + 0.5 * sin(tw * 5.0)); y = w ? 0.25 : -0.25; }
    x = mix(x, -2.75 + sin(tw * 9.0 + s) * 0.35, ch); x = mix(x, -2.6 + sin(tw * 13.0 + s * 2.0) * 0.8, fl); z = mix(z, s * 0.5, fl); y *= 1.0 - max(ch, fl); R = cX(x) * cY(y) * cZ(z);
  }
  else if (id > 1.5 && id < 2.5) R = cX(-lean * 0.55 + sin(tw * 1.1) * 0.05) * cY(sin(tw * 0.6 + sin(tw * 0.37) * 2.0) * 0.5 * (1.0 - am) * (1.0 - up));
  else if (id > 6.5 && id < 10.5) { float o = id < 7.5 ? 0.0 : id < 8.5 ? 0.7 : id < 9.5 ? 3.0 : 3.8; R = cX(sin(ph + o) * (id < 8.5 ? 0.85 : 0.75) * am + (id < 8.5 ? -up * 0.0 : 0.0)); }
  else if (id > 10.5 && id < 11.5) R = cX(0.12 * am + sin(ph + 0.6) * 0.12 * am + sin(tw * 0.8) * 0.06 * (1.0 - am)); else if (id > 11.5) R = cX(0.7 * am) * cZ(sin(tw * 2.4) * 0.22);
  p = c + T + R * (p - c); n = R * n;
  if (chain) { mat3 L = cX(lean + am * (ride ? 0.18 : 0.07)) * cY(ride ? 0.0 : S * 0.1 * am - 0.35 * (st > 0.5 && st < 1.5 ? up : 0.0)); p = hip + L * (p - hip); n = L * n; }
  if (ride) { float b = sin(ph + 1.0) * am; mat3 L = cX(b * 0.05); p = L * p; n = L * n; p.y += (0.5 + 0.5 * sin(ph)) * 0.12 * am; } else if (st < 7.5 || st > 8.5) p.y += abs(S) * 0.05 * am + ch * abs(sin(tw * 5.5)) * 0.28 + sin(tw * 1.9) * 0.006;
}`;
const pose = (s, uT) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS); };
export function crowdMaterial(uT) {
  const m = makeCreatureMaterial(), old = m.onBeforeCompile; m.userData.crowd = true; m.onBeforeCompile = (s) => { old(s); pose(s, uT); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 crP = position; crowdPose(crP, objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = crP;'); }; m.customProgramCacheKey = () => 'crowd-v2'; return m;
}
export function crowdDepth(uT) { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { pose(s, uT); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 crN = vec3(0.0, 1.0, 0.0); crowdPose(transformed, crN);'); }; m.customProgramCacheKey = () => 'crowd-d1'; return m; }

// big flags on poles: the wind does the work, not the processor. w: how long the cloth is
export function windMaterial(uT, w, phase = 0) { const m = makeCreatureMaterial(), old = m.onBeforeCompile; m.side = THREE.DoubleSide; m.userData.crowd = true; m.onBeforeCompile = (s) => { old(s); s.uniforms.uT = uT; s.uniforms.uWind = { value: new THREE.Vector2(w, phase) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec2 uWind;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float u = transformed.x / uWind.x; transformed.z += sin(uT * 4.6 - u * 6.0 + uWind.y) * 0.28 * u; transformed.y -= u * u * 0.12; }'); }; m.customProgramCacheKey = () => 'wind-v2'; return m; }
// ---------------------------------------------------------------- the same model with equal neighbours joined into big rectangles
const memo = new Map(); const lin = (h) => { let v = memo.get(h); if (!v) { v = hexRgb(h).map(srgbToLin); memo.set(h, v); } return v; };
const DIRS = [[0, 1, 2], [0, -1, 2], [1, 1, 0], [1, -1, 0], [2, 1, 0], [2, -1, 0]]; // axis, side, and which axis runs along the rows
export function meshPlain(part, scale) {
  const pos = [], nor = [], col = [], glow = [], idx = [], pv = part.pivot; let n = 0;
  for (const [ax, sg, ua] of DIRS) {
    const va = 3 - ax - ua, planes = new Map(), N = [0, 0, 0]; N[ax] = sg; for (const v of part.vox.values()) { const q = [v[0], v[1], v[2]]; if (part.has(q[0] + N[0], q[1] + N[1], q[2] + N[2])) continue; const k = q[ax] + (sg > 0 ? 1 : 0); let P = planes.get(k); if (!P) planes.set(k, (P = new Map())); P.set((q[va] + 200) * 512 + q[ua] + 200, v[3] * 8 + Math.min(7, Math.round((v[4] || 0) * 4))); }
    for (const [k, P] of planes) { const keys = [...P.keys()].sort((a, b) => a - b), done = new Set(); for (const s of keys) {
      if (done.has(s)) continue; const c = P.get(s); let w = 1; while (P.get(s + w) === c && !done.has(s + w)) w++; let h = 1; for (;;) { let ok = true; for (let i = 0; i < w; i++) if (P.get(s + h * 512 + i) !== c || done.has(s + h * 512 + i)) { ok = false; break; } if (!ok) break; h++; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) done.add(s + j * 512 + i);
      const u0 = (s % 512) - 200, v0 = Math.floor(s / 512) - 200, L = lin(Math.floor(c / 8)), g = (c % 8) / 4, f = g > 0 ? 1 : ax === 1 ? (sg > 0 ? 0.98 : 0.72) : 0.9, C = [[u0, v0], [u0 + w, v0], [u0 + w, v0 + h], [u0, v0 + h]].map(([a, b]) => { const q = [0, 0, 0]; q[ax] = k; q[ua] = a; q[va] = b; return q; });
      const e1 = C[1].map((x, i) => x - C[0][i]), e2 = C[3].map((x, i) => x - C[0][i]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (cr[ax] * sg < 0) C.reverse(); for (const q of C) { pos.push((q[0] - pv[0]) * scale, (q[1] - pv[1]) * scale, (q[2] - pv[2]) * scale); nor.push(...N); col.push(L[0] * f, L[1] * f, L[2] * f); glow.push(g); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    } }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1)); G.setIndex(idx); return G;
}
// one geometry out of several models. L: [{ build, map, at, lo, skip, bake, more: [[shape, id, pivot]] }], style: see above, hip: the height the trunk bends at
export function crowdGeo(L, style, hip = [8 / 14, 0], lo = false) {
  const G = [], v = new THREE.Vector3(), e = new THREE.Euler(), m3 = new THREE.Matrix3(), m4 = new THREE.Matrix4();
  for (const o of L) {
    const at = o.at || [0, 0, 0]; if (o.build) {
      const mb = new ModelBuilder(); if (o.scale) mb.scale = o.scale; o.build(mb); const s = mb.scale; for (const p of mb.parts) {
        if (p.name === 'lids' || (o.skip && o.skip.includes(p.name)) || (!p.vox.size && !p.fine)) continue; if (lo && p.name === 'mouth') continue; let q = p; if (lo && p.name === 'pupils' && !p.vox.size) { q = new Part('pupils', { pivot: [0, 19.5, 4] }); for (const sd of [-3, 2]) for (const y of [19, 20]) q.set(sd, y, 4, 0xf4f2ee); for (const sd of [-2, 1]) q.set(sd, 20, 4, 0x181420).set(sd, 19, 4, p.fine[0].c, p.fine[0].g || 0); } /* (from far away two dots are enough for eyes) */ const kn = o.kind ?? mb.kind ?? K.fur, g = lo ? meshPlain(q, s) : meshSmooth(p, s, { steps: mb.round, kind: typeof kn === 'function' ? kn : () => kn }), P = g.attributes.position.array; if (q !== p) for (let i = 2; i < P.length; i += 3) P[i] = P[i] * 0.08 + 0.004; const N = g.attributes.normal.array, C = g.attributes.color.array, piv = q.pivot.map((v2, i) => v2 * s + at[i]); g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, rx = Math.max(0.001, b.max.x - cx), ry = Math.max(0.001, b.max.y - cy), rz = Math.max(0.001, b.max.z - cz), soft = g.userData.round ? 0 : Math.min(1, Math.min(rx, ry, rz) / (s * 2)) * 0.42, bk = o.bake && o.bake[p.name];
        for (let i = 0; i < P.length; i += 3) { const x = N[i] + ((P[i] - cx) / rx) * soft, y = N[i + 1] + ((P[i + 1] - cy) / ry) * soft, z = N[i + 2] + ((P[i + 2] - cz) / rz) * soft, l = Math.hypot(x, y, z) || 1; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; const f = 0.9 + 0.15 * Math.min(1, (P[i + 1] + p.pivot[1] * s) / 1.8); C[i] *= f; C[i + 1] *= f; C[i + 2] *= f; } if (bk) { m4.makeRotationFromEuler(e.set(bk[0], bk[1] || 0, bk[2] || 0)); m3.setFromMatrix4(m4); for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(m4).toArray(P, i); v.fromArray(N, i).applyMatrix3(m3).toArray(N, i); } }
        for (let i = 0; i < P.length; i += 3) { P[i] += piv[0]; P[i + 1] += piv[1]; P[i + 2] += piv[2]; } const on = (p.name === 'pupils' || p.name === 'mouth') && mb.byName.head ? mb.byName.head.pivot.map((v2, i) => v2 * s + at[i]) : piv; /* eyes and mouth turn with the head */ G.push({ g, id: bk ? 0 : (o.map || PART)[p.name] ?? 0, piv: on });
      }
    }
    for (const [S, id, piv] of o.more || []) { const g = S.geo(), P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { P[i] += at[0]; P[i + 1] += at[1]; P[i + 2] += at[2]; } G.push({ g, id, piv: (piv || [0, 0, 0]).map((q, i) => q + at[i]) }); }
  }
  let nv = 0, ni = 0; for (const q of G) { nv += q.g.attributes.position.count; ni += q.g.index.count; } const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), glow = new Float32Array(nv), px = new Float32Array(nv * 4), pi = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
  for (const { g, id, piv } of G) { const n = g.attributes.position.count, I = g.index.array; pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); col.set(g.attributes.color.array, vo * 3); glow.set(g.attributes.aGlow.array, vo); for (let i = 0; i < n; i++) { px[(vo + i) * 4] = id; px[(vo + i) * 4 + 1] = hip[0]; px[(vo + i) * 4 + 2] = hip[1]; px[(vo + i) * 4 + 3] = style; pi[(vo + i) * 3] = piv[0]; pi[(vo + i) * 3 + 1] = piv[1]; pi[(vo + i) * 3 + 2] = piv[2]; } for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo; vo += n; io += I.length; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); out.setAttribute('aPx', new THREE.BufferAttribute(px, 4)); out.setAttribute('aPiv', new THREE.BufferAttribute(pi, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}

// ---------------------------------------------------------------- all of them on the screen
export class Crowd {
  constructor(g) { this.g = g; this.uT = { value: 0 }; this.mat = crowdMaterial(this.uT); this.dep = crowdDepth(this.uT); this.root = new THREE.Group(); this.root.name = 'crowd'; g.scene.add(this.root); this.K = new Map(); this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere(new THREE.Vector3(), 2); this.shadows = true; this.n = 0; }
  // hi: () => geometry (or null: everybody is drawn plainly)
  kind(key, lo, max, hi = null, hiMax = 0) { const mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, this.mat, n), A = (name, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; }; const a = A('iA', 4), b = A('iB', 4); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.customDepthMaterial = this.dep; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; m.visible = false; this.root.add(m); return { m, a, b, n, k: 0 }; }; this.K.set(key, { lo: mk(lo(), max), hi: hi && hiMax ? mk(hi(), hiMax) : null }); }
  has(key) { return this.K.has(key); }
  begin(cam, near = 14) { this.uT.value = (this.uT.value + 0) % 1000; this.near = near; this.cam = cam; this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const q of this.K.values()) { q.lo.k = 0; if (q.hi) q.hi.k = 0; } this.n = 0; }
  // m: where (matrix), a: walk phase, how much it walks, swing, shield up. b: lean, flying limbs, cheering, seed. c: tint
  add(key, m, a, b, c, r = 1.5) { const q = this.K.get(key); if (!q) return; const x = m.elements[12], y = m.elements[13], z = m.elements[14]; this.sp.center.set(x, y + 1, z); this.sp.radius = r + 2.5; if (!this.fr.intersectsSphere(this.sp)) return; const p = this.cam.position, d = Math.hypot(p.x - x, p.y - y, p.z - z); let I = q.hi && d < this.near && q.hi.k < q.hi.n ? q.hi : q.lo; if (I.k >= I.n) return; const i = I.k++; m.toArray(I.m.instanceMatrix.array, i * 16); I.a.array.set(a, i * 4); I.b.array.set(b, i * 4); I.m.instanceColor.array.set(c, i * 3); this.n++; }
  end() { for (const q of this.K.values()) for (const I of [q.lo, q.hi]) { if (!I) continue; I.m.count = I.k; I.m.visible = I.k > 0; I.m.castShadow = this.shadows; if (!I.k) continue; for (const [t, w] of [[I.m.instanceMatrix, 16], [I.a, 4], [I.b, 4], [I.m.instanceColor, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, I.k * w); t.needsUpdate = true; } } }
  hide() { for (const q of this.K.values()) for (const I of [q.lo, q.hi]) if (I) { I.m.count = 0; I.m.visible = false; } }
  dispose() { for (const q of this.K.values()) for (const I of [q.lo, q.hi]) if (I) { I.m.geometry.dispose(); I.m.dispose(); } this.K.clear(); this.g.scene.remove(this.root); this.mat.dispose(); this.dep.dispose(); }
}
