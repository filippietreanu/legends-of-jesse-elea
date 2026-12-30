import * as THREE from 'three';
import { hash3, hexRgb, srgbToLin } from '../util.js';
import { attach } from '../look.js';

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
// plain: simple studio light, for the little pictures in the menus
export function makeCreatureMaterial(plain = false) {
  const u = { uGlow: { value: 2.2 }, uFlash: { value: 0 }, uRadiant: { value: 0 }, uFlashColor: { value: new THREE.Color(1, 1, 1) }, uFade: { value: 1 }, uRim: RIM, uSoot: { value: 0 } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.u = u;
  if (plain) m.defines = { PLAIN_LIGHT: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); attach(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow; uniform float uFlash; uniform float uRadiant; uniform vec3 uFlashColor; uniform float uRim; uniform float uSoot; varying float vGlow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (uRadiant > 0.5) { vec3 c = diffuseColor.rgb; diffuseColor.rgb = vec3(c.b * 1.05 + c.r * 0.2, c.r * 0.85 + 0.06, c.g * 0.9 + c.b * 0.15); }\nif (uSoot > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) * 0.16 + 0.006), uSoot);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uGlow * (1.0 - uSoot) + uFlashColor * uFlash;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0) * uRim;\n#ifdef LOOK_LIT\nreflectedLight.indirectDiffuse += diffuseColor.rgb * rim * (skyIrr(vec3(0.0, 1.0, 0.0)) * lvl(lookLV.r) * 1.4 + lvl3(lookLV.gba) * uLampK);\n#else\nreflectedLight.indirectDiffuse += diffuseColor.rgb * rim;\n#endif\n}');
  };
  m.customProgramCacheKey = () => 'creature-v4';
  return m;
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
    { const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, b = p.box, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, rx = Math.max(0.001, b.max.x - cx), ry = Math.max(0.001, b.max.y - cy), rz = Math.max(0.001, b.max.z - cz), soft = Math.min(1, Math.min(rx, ry, rz) / (scale * 2)) * 0.42;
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
    const parts = mb.parts.map((p) => { const geo = meshPart(p, mb.scale); geo.computeBoundingBox(); return { name: p.name, parent: p.parent, pivot: p.pivot, anim: p.anim, geo, box: geo.boundingBox.clone() }; });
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
