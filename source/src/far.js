// The rest of the island. Blocks are drawn one by one only up to the view distance; beyond that every four by four columns become one simple
// block with the right height, the right colours and the light of its lamps. So the castle, the volcano and the mountains stand on the horizon
// wherever you are, on a phone too, for the price of one small drawing. Where the real blocks end this begins, chunk by chunk.
import * as THREE from 'three';
import { B, BLOCKS, IS_CROSS, IS_SOLID, isLeaves, isLog } from './blocks.js';
import { LOOK, attach } from './look.js';
import { D, H, SEA, W } from './world.js';

const C = 4, NX = W / C, NZ = D / C, CH = 16, NC = W / CH, MAX = 13000, GAP = 7;
const VERT = `precision highp float; attribute vec4 aCell; attribute vec3 aTop, aSide, aGlow; uniform float uRd; varying vec3 vW, vN, vC, vG;
void main() {
  vec2 cc = (floor((aCell.xy + 2.0) / 16.0) + 0.5) * 16.0; float d = distance(cc, cameraPosition.xz), low = d < uRd ? 1.8 : 0.0; // (under the real blocks at the seam, so that no crack shows)
  vec3 p = vec3(aCell.x + position.x * 4.0, position.y > 0.5 ? max(aCell.w - low, aCell.z + 0.5) : aCell.z, aCell.y + position.z * 4.0); vW = p; vN = normal; vC = pow(normal.y > 0.5 ? aTop : aSide, vec3(2.2)); vG = aGlow;
  gl_Position = d < uRd - 26.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = `#define FAR_STEPS 7
${LOOK}
varying vec3 vW, vN, vC, vG;
void main() {
  vec3 n = normalize(vN), q = floor(vW - n * 0.02); float r = h21(n.y > 0.5 ? q.xz : vec2(q.x + q.z * 1.7, q.y * 1.3)); vec3 alb = vC * (0.8 + 0.34 * r) * (0.9 + 0.2 * vnoise(vec2(vW.x + vW.z, vW.y + vW.x * 0.3) * 0.33)); if (uSnowK > 0.01) alb = mix(alb, vec3(0.82, 0.87, 0.95), uSnowK * 0.6 * max(n.y, 0.0));
  float ndl = max(dot(n, uSunDir), 0.0), sun = ndl > 0.0 ? farSun(vW, n) * cloudSun(vW) : 0.0; vec3 g = lvl3(vG);
  vec3 c = alb * (uSunCol * sun * ndl + skyIrr(n) * (n.y > 0.5 ? 0.96 : 0.8) + g * uLampK * 1.4 + uAmbMin) + g * uLampK * uNight * 0.12;
  if (vG.r > vG.g * 2.5 + 0.1 && n.y < 0.5) c += vec3(3.4, 0.4, 0.16) * uWinK * 0.8 * step(0.9, h21(vec2((q.x + q.z) * 1.37, floor(q.y * 0.5) * 3.1))); // (the windows of the castle)
  gl_FragColor = vec4(air(c, vW, 1.0), 1.0);
}`;

export class FarIsland {
  constructor(world, scene, waterMat, topColor) {
    this.w = world; this.scene = scene; this.topColor = topColor; this.dirty = new Set(); this.t = 0; this.key = ''; this.on = true; this.cells = new Array(NX * NZ).fill(null); this.H = new Uint8Array(NX * NZ);
    // one block without its underside
    const pos = [], nor = [], idx = []; for (const [n, u, v, o] of [[[0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], [0, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0]]]) { const b = pos.length / 3; for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(o[0] + u[0] * a + v[0] * c, o[1] + u[1] * a + v[1] * c, o[2] + u[2] * a + v[2] * c); nor.push(...n); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const geo = (this.geo = new THREE.InstancedBufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const at = (name, A, n, norm) => { const q = new THREE.InstancedBufferAttribute(A, n, norm); q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, q); return A; }; this.P = at('aCell', new Float32Array(MAX * 4), 4, false); this.A = at('aTop', new Uint8Array(MAX * 3), 3, true); this.S = at('aSide', new Uint8Array(MAX * 3), 3, true); this.G = at('aGlow', new Uint8Array(MAX * 3), 3, true); geo.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ fog: false, uniforms: { uRd: { value: 200 } }, vertexShader: VERT, fragmentShader: FRAG }); attach(this.mat); this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; scene.add(this.mesh);
    // the water out there: one quad for every chunk, shown where the real water is not
    const wp = [], wn = [], wu = [], wi = [], wl = []; for (let x = 0; x < NC; x++) for (let z = 0; z < NC; z++) for (const [a, c] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { wp.push((x + a) * CH, SEA + 0.845, (z + c) * CH); wn.push(0, 127, 0); wu.push(0, 0); wi.push(255, 255, 0, 0); wl.push(255, 0, 0, 0); }
    const g = (this.wgeo = new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(wn), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(wu), 2, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(wi), 4, true)); g.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(wl), 4, true)); this.I = new Uint16Array(NC * NC * 6); g.setIndex(new THREE.BufferAttribute(this.I, 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.water = new THREE.Mesh(g, waterMat); this.water.frustumCulled = false; this.water.renderOrder = 2; scene.add(this.water); this.wet = new Uint8Array(NC * NC);
    for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) this.scan(x, z); this.write();
  }
  // what stands on these sixteen columns: [height, colours, light], and once more for what hangs in the air above it
  scan(cx, cz) {
    const w = this.w, data = w.data, T = []; let sea = 0; for (let a = 0; a < C; a++) for (let c = 0; c < C; c++) {
      const x = cx * C + a, z = cz * C + c, o = (x * D + z) * H; let y = H - 1, b = 0; while (y > 0 && ((b = data[o + y]) === B.AIR || IS_CROSS[b])) y--; if (b === B.WATER) { sea++; T.push([y, x, z, y, 0]); continue; }
      let e = y, gap = 0; while (e > 1) { const q = data[o + e - 1]; if (IS_SOLID[q] || q === B.WATER) { if (gap) { if (gap > GAP) break; gap = 0; } e--; } else { gap++; e--; if (gap > GAP) break; } } /* dark in there? then it is a hollow tower or a house, not something that floats */ const air = gap > GAP && (isLeaves(b) || isLog(b) || !(w.light && (w.light.get(x, e + (gap >> 1), z) & 15) < 9)); T.push([y, x, z, air ? e + gap : 0, 1]);
    }
    if (sea) this.wet[Math.floor((cx * C) / CH) * NC + Math.floor((cz * C) / CH)] = 1; if (sea > 9) { this.cells[cx * NZ + cz] = null; this.H[cx * NZ + cz] = SEA; return; }
    const L = T.filter((q) => q[4]).sort((p, q) => q[0] - p[0]), out = [], air = L.filter((q) => q[3] > 0), low = air.length > 7 ? air : null; const one = (Q) => { const m = Q[Q.length >> 1], [y, x, z] = m, c = this.topColor(x, z), top = [c[0], c[1], c[2]], o = (x * D + z) * H; let u = data[o + y - 2]; if (!IS_SOLID[u]) u = data[o + y - 1]; if (!IS_SOLID[u]) u = data[o + y]; const s = BLOCKS[u] && u !== B.WATER ? BLOCKS[u].mapColor || top : top; let r = 0, g = 0, b = 0; if (w.light) for (const [yy, xx, zz] of Q) { const v = w.light.get(xx, Math.min(H - 1, yy + 1), zz); r += (v >> 4) & 15; g += (v >> 8) & 15; b += (v >> 12) & 15; } r /= Q.length; g /= Q.length; b /= Q.length; /* Dracula's windows are red all night */ const K = w.castle; if (K && y > K.F + 5 && Math.abs(x - 118) < 28 && Math.abs(z - 106) < 26) { r = Math.max(r, 6); g = Math.min(g, 1); b = Math.min(b, 1); } return { y: y + 1, top, side: [s[0], s[1], s[2]], glow: [r * 17, g * 17, b * 17] }; };
    if (low) { const m = one(low), y0 = low.map((q) => q[3]).sort((p, q) => p - q)[low.length >> 1]; out.push({ ...m, y0 }); const under = low.map(([, x, z, e]) => { const o = (x * D + z) * H; let y = e - 1; while (y > 1 && !IS_SOLID[data[o + y]] && data[o + y] !== B.WATER) y--; return [y, x, z, data[o + y]]; }).sort((p, q) => q[0] - p[0]), u = under[under.length >> 1]; if (u[3] !== B.WATER) { const c = BLOCKS[u[3]].mapColor || [110, 110, 100]; out.push({ y: u[0] + 1, top: [c[0], c[1], c[2]], side: [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], glow: [0, 0, 0] }); this.H[cx * NZ + cz] = u[0] + 1; } else this.H[cx * NZ + cz] = SEA; }
    else { const m = one(L); out.push(m); this.H[cx * NZ + cz] = m.y; }
    this.cells[cx * NZ + cz] = out;
  }
  write() {
    const HH = this.H, P = this.P, A = this.A, S = this.S, G = this.G; let n = 0; for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) { const k = x * NZ + z, L = this.cells[k]; if (!L) continue; let lo = HH[k]; if (x > 0) lo = Math.min(lo, HH[k - NZ]); if (x < NX - 1) lo = Math.min(lo, HH[k + NZ]); if (z > 0) lo = Math.min(lo, HH[k - 1]); if (z < NZ - 1) lo = Math.min(lo, HH[k + 1]); if (x === 0 || z === 0 || x === NX - 1 || z === NZ - 1) lo = SEA; for (const q of L) { if (n >= MAX) break; P[n * 4] = x * C; P[n * 4 + 1] = z * C; P[n * 4 + 2] = q.y0 || Math.max(4, lo - 4); P[n * 4 + 3] = q.y; for (let i = 0; i < 3; i++) { A[n * 3 + i] = q.top[i]; S[n * 3 + i] = q.side[i]; G[n * 3 + i] = q.glow[i]; } n++; } }
    this.n = n; this.geo.instanceCount = n; for (const k of ['aCell', 'aTop', 'aSide', 'aGlow']) this.geo.attributes[k].needsUpdate = true;
  }
  touch(x, z) { this.dirty.add(Math.floor(x / C) * NZ + Math.floor(z / C)); }
  box(x0, z0, x1, z1) { for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x += C) for (let z = Math.max(0, z0); z <= Math.min(D - 1, z1); z += C) this.touch(x, z); }
  update(cam, rd) {
    this.mat.uniforms.uRd.value = rd; this.mesh.visible = this.on; const k = `${cam.x >> 2},${cam.z >> 2},${rd}`; if (k !== this.key) { this.key = k; let n = 0; const I = this.I; for (let x = 0; x < NC; x++) for (let z = 0; z < NC; z++) { if (!this.wet[x * NC + z] || ((x + 0.5) * CH - cam.x) ** 2 + ((z + 0.5) * CH - cam.z) ** 2 < rd * rd) continue; const b = (x * NC + z) * 4; I[n] = b; I[n + 1] = b + 1; I[n + 2] = b + 2; I[n + 3] = b; I[n + 4] = b + 2; I[n + 5] = b + 3; n += 6; } this.wgeo.setDrawRange(0, n); this.wgeo.index.needsUpdate = true; this.water.visible = n > 0 && this.on; }
    if (this.dirty.size && ++this.t > 90) { this.t = 0; for (const q of this.dirty) this.scan(Math.floor(q / NZ), q % NZ); this.dirty.clear(); this.write(); }
  }
  dispose() { this.scene.remove(this.mesh, this.water); this.geo.dispose(); this.wgeo.dispose(); this.mat.dispose(); }
}
