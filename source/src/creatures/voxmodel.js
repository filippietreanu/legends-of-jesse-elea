import * as THREE from 'three';
import { hash3, hexRgb, srgbToLin } from '../util.js';
import { attach } from '../look.js';
import { meshSmooth } from './smooth.js';
import { disc, mixHex } from './fine.js';

const key = (x, y, z) => ((x + 128) << 16) | ((y + 128) << 8) | (z + 128);
export class Part {
  constructor(name, o = {}) { this.name = name; this.vox = new Map(); this.pivot = o.pivot || [0, 0, 0]; this.parent = o.parent || null; this.anim = o.anim || null; }
  set(x, y, z, c, g = 0) { x = Math.round(x); y = Math.round(y); z = Math.round(z); this.vox.set(key(x, y, z), [x, y, z, c, g]); return this; }
  del(x, y, z) { this.vox.delete(key(Math.round(x), Math.round(y), Math.round(z))); return this; }
  has(x, y, z) { return this.vox.has(key(x, y, z)); }
  get(x, y, z) { return this.vox.get(key(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, c, g = 0) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, c, g); return this; }
  ell(cx, cy, cz, rx, ry, rz, c, g = 0) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz; if (dx * dx + dy * dy + dz * dz <= 1) this.set(x, y, z, c, g);
    }
    return this;
  }
  paint(fn) { for (const v of this.vox.values()) { const r = fn(v[0], v[1], v[2], v[3]); if (r === null || r === undefined) continue; if (Array.isArray(r)) { v[3] = r[0]; v[4] = r[1]; } else v[3] = r; } return this; }
  carve(fn) { for (const [k, v] of [...this.vox]) if (fn(v[0], v[1], v[2])) this.vox.delete(k); return this; }
  surface(x, y, z) { return !this.has(x + 1, y, z) || !this.has(x - 1, y, z) || !this.has(x, y + 1, z) || !this.has(x, y - 1, z) || !this.has(x, y, z + 1) || !this.has(x, y, z - 1); }
}
export class ModelBuilder {
  constructor(scale = 1 / 14) { this.scale = scale; this.parts = []; this.byName = {}; }
  part(name, o = {}) { const p = new Part(name, o); this.parts.push(p); this.byName[name] = p; return p; }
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
const AOF = [0.5, 0.68, 0.85, 1.0];
const linCache = new Map();
function lin(hex) { let v = linCache.get(hex); if (!v) { const [r, g, b] = hexRgb(hex); v = [srgbToLin(r), srgbToLin(g), srgbToLin(b)]; linCache.set(hex, v); } return v; }

export function meshPart(part, scale) {
  const pos = [], nor = [], col = [], glow = [], idx = [];
  const [px, py, pz] = part.pivot;
  let n = 0;
  for (const v of part.vox.values()) {
    const [x, y, z, c, g] = v; const lc = lin(c); const vr = 0.955 + hash3(x, y, z, 7) * 0.09;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f]; const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
      if (part.has(nx, ny, nz)) continue;
      const ao = [];
      for (let k = 0; k < 4; k++) {
        const su = CU[k] ? 1 : -1, sv = CV[k] ? 1 : -1;
        const s1 = part.has(nx + F.U[0] * su, ny + F.U[1] * su, nz + F.U[2] * su) ? 1 : 0;
        const s2 = part.has(nx + F.V[0] * sv, ny + F.V[1] * sv, nz + F.V[2] * sv) ? 1 : 0;
        const cc = part.has(nx + F.U[0] * su + F.V[0] * sv, ny + F.U[1] * su + F.V[1] * sv, nz + F.U[2] * su + F.V[2] * sv) ? 1 : 0;
        ao[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
      }
      for (let k = 0; k < 4; k++) {
        const cc = F.c[k];
        pos.push((x + cc[0] - px) * scale, (y + cc[1] - py) * scale, (z + cc[2] - pz) * scale);
        nor.push(F.n[0], F.n[1], F.n[2]);
        const a = g > 0 ? 1 : AOF[ao[k]] * vr;
        col.push(lc[0] * a, lc[1] * a, lc[2] * a); glow.push(g);
      }
      if (ao[0] + ao[2] < ao[1] + ao[3]) idx.push(n + 1, n + 2, n + 3, n + 1, n + 3, n); else idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      n += 4;
    }
  }
  // a tiny white sparkle in the corner of every eye makes it look alive
  if (part.anim && part.anim.type === 'blink') { let top = null; for (const v of part.vox.values()) if (!top || v[1] > top[1] || (v[1] === top[1] && v[2] > top[2])) top = v; if (top) { const [x, y, z] = top, s = 0.4, x0 = x + 0.08, y0 = y + 0.52, zz = z + 1.05; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push((x0 + a * s - px) * scale, (y0 + b * s - py) * scale, (zz - pz) * scale); nor.push(0, 0, 1); col.push(1, 1, 1); glow.push(0.5); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  geo.setIndex(idx); geo.computeBoundingSphere();
  return geo;
}

// a soft rim highlight so Voxlings and people stand out from the scenery (shared by every creature material)
export const RIM = { value: 0.45 };
// the fine structure of fur, cloth and so on: 1 on, 0 off (low quality)
export const FINE_ON = { value: 1 };
const FINE = /* glsl */`
float fh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x), mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 fineSkin(vec3 c) {
  if (uFine < 0.5 || vKind < 0.5) return c; float d = length(vViewPosition), k = 1.0 - smoothstep(7.0, 20.0, d); int m = int(vKind + 0.5); if (m == 6) fineSpec = 0.9; else if (m == 11) fineSpec = 0.55; else if (m == 5) fineSpec = 0.17; else if (m == 2) fineSpec = 0.32; else if (m == 12) { fineSpec = 0.05; k = 1.0 - smoothstep(15.0, 40.0, d); } else if (m == 13) fineSpec = 0.42; if (k < 0.01) return c;
  vec3 an = abs(cross(dFdx(vObj), dFdy(vObj))), q = vObj; vec2 u = an.y > an.x && an.y > an.z ? q.xz : an.x > an.z ? q.zy : q.xy; float s = 1.0;
  if (m == 1) { u.x += sin(u.y * 0.9) * 0.3; s = 0.76 + 0.3 * fn(vec2(u.x * 4.6, u.y * 0.95)) + 0.22 * fn(vec2(u.x * 9.0, u.y * 1.9 + 7.0)); }
  else if (m == 2) { vec2 g = u * vec2(1.05, 1.25); g.x += mod(floor(g.y), 2.0) * 0.5; vec2 f = fract(g) - vec2(0.5, 1.0); float e = length(f * vec2(1.0, 0.86)); s = mix(1.1, 0.74, smoothstep(0.52, 0.86, e)) * (0.95 + 0.1 * fh(floor(g))); fineSpec *= 1.0 - smoothstep(0.5, 0.8, e) * 0.8; }
  else if (m == 3) { vec2 g = u * vec2(0.8, 0.62); g.x += mod(floor(g.y), 2.0) * 0.5; vec2 f = fract(g) - vec2(0.5, 1.0); float e = length(f * vec2(1.1, 0.9)); s = mix(1.07, 0.8, smoothstep(0.55, 0.95, e)) * (0.96 + 0.08 * fn(vec2(f.x * 16.0, g.y * 2.0))); }
  else if (m == 4) { s = 0.965 + 0.05 * sin(u.x * 15.7) * sin(u.y * 15.7) + 0.1 * (fn(u * vec2(0.9, 0.4)) - 0.5); }
  else if (m == 5) { u.x += sin(u.y * 0.6) * 0.25; float a = fn(vec2(u.x * 3.6, u.y * 0.3)); s = 0.74 + 0.36 * a + 0.2 * fn(vec2(u.x * 8.5, u.y * 0.5 + 3.0)); fineSpec *= a * 1.6; }
  else if (m == 6) { s = 0.95 + 0.1 * fn(vec2(u.x * 9.0, u.y * 0.6)); }
  else if (m == 7) { s = 0.985 + 0.03 * fn(u * 3.0); }
  else if (m == 8) { float a = fn(u * 1.3), b = fn(u * 2.9 + 5.0); s = 0.84 + 0.2 * smoothstep(0.02, 0.16, abs(a - 0.5)) + 0.12 * b; }
  else if (m == 9) { s = 0.8 + 0.24 * fn(u * 0.9) + 0.2 * fn(u * 3.4); }
  else if (m == 10) { float a = abs(fract(u.y * 0.55 + abs(fract(u.x * 0.25) - 0.5)) - 0.5); s = 0.9 + 0.16 * smoothstep(0.04, 0.12, a) + 0.06 * fn(u * 4.0); }
  else if (m == 11) { s = 0.93 + 0.12 * fn(u * vec2(0.7, 1.6)); }
  else if (m == 12) { // wood: long fibres, broader years, and now and then a knot
    vec2 w = an.y > an.x && an.y > an.z ? q.zx : an.x > an.z ? q.zy : q.xy; vec2 g = w * vec2(0.034, 0.17), h = fract(g) - 0.5; float r = fh(floor(g) + 3.0), o = r > 0.8 ? exp(-dot(h * vec2(1.0, 0.8), h) * 46.0) : 0.0; w.y += o * 2.6 * sign(h.y);
    s = 0.8 + 0.24 * fn(vec2(w.x * 0.07, w.y * 1.15)) + 0.17 * fn(vec2(w.x * 0.2, w.y * 4.6)) - 0.3 * o; }
  else if (m == 13) { s = 0.975 + 0.05 * fn(u * vec2(0.35, 0.8)); }
  return c * mix(1.0, s, k);
}
`;
// plain: simple studio light, for the little pictures in the menus
export function makeCreatureMaterial(plain = false) {
  const u = { uGlow: { value: 2.2 }, uFlash: { value: 0 }, uRadiant: { value: 0 }, uFlashColor: { value: new THREE.Color(1, 1, 1) }, uFade: { value: 1 }, uRim: RIM, uSoot: { value: 0 }, uFine: FINE_ON };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.u = u;
  if (plain) m.defines = { PLAIN_LIGHT: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); attach(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow, vKind; varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = floor(aGlow * 0.125 + 0.001); vGlow = aGlow - vKind * 8.0; vObj = position * 14.0;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; uniform float uFlash; uniform float uRadiant; uniform vec3 uFlashColor; uniform float uRim; uniform float uSoot; uniform float uFine; varying float vGlow, vKind; varying vec3 vObj; float fineSpec;')
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + FINE)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfineSpec = 0.0; diffuseColor.rgb = fineSkin(max(diffuseColor.rgb, 0.0));\nif (uRadiant > 0.5) { vec3 c = diffuseColor.rgb; diffuseColor.rgb = vec3(c.b * 1.05 + c.r * 0.2, c.r * 0.85 + 0.06, c.g * 0.9 + c.b * 0.15); }\nif (uSoot > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) * 0.16 + 0.006), uSoot);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * max(vGlow, 0.0) * uGlow * (1.0 - uSoot) + uFlashColor * uFlash;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0) * uRim;\n#ifdef LOOK_LIT\nreflectedLight.indirectDiffuse += diffuseColor.rgb * rim * (skyIrr(vec3(0.0, 1.0, 0.0)) * lvl(lookLV.r) * 1.4 + lvl3(lookLV.gba) * uLampK);\n#else\nreflectedLight.indirectDiffuse += diffuseColor.rgb * rim;\n#endif\n#ifdef LOOK_LIT\nif (fineSpec > 0.01) { vec3 vw = normalize(vViewPosition), sd = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz); float hl = pow(max(dot(normalize(normal), normalize(vw + sd)), 0.0), mix(18.0, 60.0, fineSpec)); reflectedLight.directDiffuse += uSunCol * hl * fineSpec * 0.5 * lvl(lookLV.r) + mix(vec3(0.6), diffuseColor.rgb, 0.5) * skyIrr(vec3(0.0, 1.0, 0.0)) * lvl(lookLV.r) * fineSpec * 0.35 * pow(1.0 - abs(dot(normalize(normal), vw)), 2.0); }\n#endif\n}');
  };
  m.customProgramCacheKey = () => 'creature-v6';
  return m;
}

// What a figure is made of. Every kind has its own fine structure, drawn by the graphics chip close to the camera: strands of fur, rows of scales,
// feathers, woven cloth, hair, polished metal, skin, thick hide, stone, bark and leaves. A builder can say it itself (m.kind = number or function),
// otherwise it follows from the name of the model.
export const K = { plain: 0, fur: 1, scales: 2, feathers: 3, cloth: 4, hair: 5, metal: 6, skin: 7, hide: 8, stone: 9, leaf: 10, wet: 11, wood: 12, paint: 13 };
export const SKIN = new Map(); // species id → kind (species.js)
const BY_NAME = [[/^animal_(chicken|duck|stork|rooster|goose|gull|owl|penguin|ibis)|^gull/, K.feathers], [/^animal_(fish|croc|turtle|frog|crab)|dolphin|whale|orca|shark/, K.wet], [/^animal_(elephant|hippo|rhino)|^war_elephant|^mon_(grumble|cinder)/, K.hide], [/^animal_|^dog_|^cat_/, K.fur], [/^dragon_egg/, K.stone], [/^dragon_|^mon_wilddragon|^mon_ptero/, K.scales], [/^mon_mummy|cape|^balloon/, K.cloth], [/^mon_/, K.skin]];
const CUBES = /^veh_|^proj_|^prop_|tnt|_statue|statue_|dragonfang|sun_staff|bobber|^fx_|crate|chest/; // these stay as they were built
const kindFor = (key) => { if (SKIN.has(key)) return SKIN.get(key); for (const [re, k] of BY_NAME) if (re.test(key)) return k; return K.plain; };
// eyes: every little group of cubes in a part that blinks is one eye, and gets a glint, a second small one, and a lighter ring below
function shineEyes(p) {
  const left = new Map(p.vox); while (left.size) { const [k0, v0] = left.entries().next().value, q = [v0], g = []; left.delete(k0); while (q.length) { const v = q.pop(); g.push(v); for (const [k, w] of [...left]) if (Math.abs(w[0] - v[0]) + Math.abs(w[1] - v[1]) + Math.abs(w[2] - v[2]) === 1) { left.delete(k); q.push(w); } }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z1 = -1e9; for (const v of g) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0] + 1); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1] + 1); z1 = Math.max(z1, v[2] + 1); } const w = x1 - x0, h = y1 - y0, r = Math.min(w, h), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = g[0][3], o = { on: p, z: z1 }; if (g.length > 60) continue;
    disc(p, cx, cy - h * 0.2, 0.02, w * 0.3, h * 0.2, mixHex(c, 0x9ad0ff, 0.34), { n: 10, ...o }); disc(p, cx + w * 0.12, cy + h * 0.2, 0.035, 0.16 * r + 0.1, 0.17 * r + 0.12, 0xffffff, { n: 9, g: 0.5, ...o }); disc(p, cx - w * 0.17, cy - h * 0.12, 0.035, 0.07 * r + 0.05, 0.07 * r + 0.05, 0xffffff, { n: 7, g: 0.3, ...o }); }
}

const geoCache = new Map();
function mergeSkinned(parts, scale) {
  // parts[i].geo positions are relative to the part pivot; move them to model space and tag each vertex with its bone
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geo.attributes.position.count; ni += p.geo.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), glow = new Float32Array(nv), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), idx = new Uint32Array(ni);
  let vo = 0, io = 0; let lo = 1e9, hi = -1e9; for (const p of parts) { lo = Math.min(lo, p.box.min.y + p.pivot[1] * scale); hi = Math.max(hi, p.box.max.y + p.pivot[1] * scale); } const tall = Math.max(0.01, hi - lo);
  parts.forEach((p, k) => {
    const g = p.geo, n = g.attributes.position.count; const px = p.pivot[0] * scale, py = p.pivot[1] * scale, pz = p.pivot[2] * scale;
    // round the light over each part a little, as if its edges were soft, and let it get lighter towards the top
    { const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, b = p.box, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, rx = Math.max(0.001, b.max.x - cx), ry = Math.max(0.001, b.max.y - cy), rz = Math.max(0.001, b.max.z - cz), soft = p.geo.userData.round ? 0 : Math.min(1, Math.min(rx, ry, rz) / (scale * 2)) * 0.42;
      for (let i = 0; i < n; i++) { const x = N[i * 3] + ((P[i * 3] - cx) / rx) * soft, y = N[i * 3 + 1] + ((P[i * 3 + 1] - cy) / ry) * soft, z = N[i * 3 + 2] + ((P[i * 3 + 2] - cz) / rz) * soft, l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; const f = 0.9 + 0.15 * ((P[i * 3 + 1] + py - lo) / tall); C[i * 3] *= f; C[i * 3 + 1] *= f; C[i * 3 + 2] *= f; } }
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, L = g.attributes.aGlow.array, I = g.index.array;
    for (let i = 0; i < n; i++) { pos[(vo + i) * 3] = P[i * 3] + px; pos[(vo + i) * 3 + 1] = P[i * 3 + 1] + py; pos[(vo + i) * 3 + 2] = P[i * 3 + 2] + pz; si[(vo + i) * 4] = k + 1; sw[(vo + i) * 4] = 1; }
    nor.set(N, vo * 3); col.set(C, vo * 3); glow.set(L, vo);
    for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo;
    vo += n; io += I.length;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1)); geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.35;
  return geo;
}
// Builds one skinned mesh per model (a single draw call); every part is a bone that can be animated
function entryFor(cacheKey, buildFn) {
  let entry = geoCache.get(cacheKey);
  if (!entry) {
    const mb = new ModelBuilder(); buildFn(mb);
    const cubes = mb.hard ?? CUBES.test(cacheKey), kn = mb.kind ?? kindFor(cacheKey), kind = typeof kn === 'function' ? kn : () => kn; if (!cubes) for (const p of mb.parts) if (p.anim && p.anim.type === 'blink' && !p.fine) shineEyes(p);
    const parts = mb.parts.map((p) => { const geo = cubes || p.hard ? meshPart(p, mb.scale) : meshSmooth(p, mb.scale, { steps: mb.round, kind }); geo.computeBoundingBox(); return { name: p.name, parent: p.parent, pivot: p.pivot, anim: p.anim, geo, box: geo.boundingBox.clone() }; });
    let minY = 1e9, maxY = -1e9, maxR = 0;
    for (const p of mb.parts) for (const v of p.vox.values()) { minY = Math.min(minY, v[1]); maxY = Math.max(maxY, v[1] + 1); maxR = Math.max(maxR, Math.abs(v[0]) + 1, Math.abs(v[2]) + 1); }
    entry = { parts, merged: mergeSkinned(parts, mb.scale), scale: mb.scale, height: (maxY - Math.min(0, minY)) * mb.scale, radius: maxR * mb.scale };
    for (const p of parts) p.geo.dispose();
    geoCache.set(cacheKey, entry);
  }
  return entry;
}
// one static geometry for a model (all parts in place), for scenery drawn many times with an InstancedMesh
export function modelGeometry(cacheKey, buildFn) { return entryFor(cacheKey, buildFn).merged; }
export function instantiate(cacheKey, buildFn, material) {
  const entry = entryFor(cacheKey, buildFn);
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const s = entry.scale; const byName = {}; const boxes = {};
  const rootBone = new THREE.Bone(); const bones = [rootBone];
  for (const p of entry.parts) {
    const b = new THREE.Bone(); const par = p.parent ? byName[p.parent] : null; const pp = par ? par.userData.pivot : [0, 0, 0];
    b.position.set((p.pivot[0] - pp[0]) * s, (p.pivot[1] - pp[1]) * s, (p.pivot[2] - pp[2]) * s);
    b.userData = { pivot: p.pivot, anim: p.anim, base: b.position.clone() };
    (par || rootBone).add(b); bones.push(b); byName[p.name] = b; boxes[p.name] = p.box;
  }
  const mesh = new THREE.SkinnedMesh(entry.merged, material);
  mesh.add(rootBone); body.add(mesh); mesh.castShadow = true; mesh.receiveShadow = true;
  root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.boundingSphere = entry.merged.boundingSphere.clone();
  return { root, body, parts: byName, boxes, mesh, height: entry.height, radius: entry.radius };
}
