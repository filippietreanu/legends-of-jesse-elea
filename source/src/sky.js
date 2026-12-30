// The sky and the light that comes from it: the path of the sun and the moon, sky colours through the day for every island,
// sunrise and sunset, stars, northern lights, clouds that catch the light, a rainbow after rain, and the sea around the island.
// Everything here ends up in the shared numbers of look.js, so blocks, water, creatures and haze always agree with the sky.
import * as THREE from 'three';
import { Part } from './creatures/voxmodel.js';
import { meshSmooth } from './creatures/smooth.js';
import { shared, attach, LOOK } from './look.js';
import { Simplex } from './noise.js';
import { mulberry32, smoothstep, clamp } from './util.js';
import { W, D, SEA } from './world.js';

const _up = new THREE.Vector3(0, 1, 0), _lx = new THREE.Vector3(), _ly = new THREE.Vector3(), _lz = new THREE.Vector3(), _sf = new THREE.Vector3();
const L = (r, g, b) => new THREE.Color().setRGB(r, g, b); // how bright the light is, not a screen colour
const HEX = (h) => new THREE.Color(h);
const mixTo = (c, d, k) => c.lerp(d, k);
// every island has its own air: colours overhead and at the horizon by day and by night, the glow of its sunsets, and its haze
const AIR = {
  classic: { top: HEX(0x2f74d8), hor: HEX(0xb7daf6), nTop: L(0.0042, 0.0085, 0.028), nHor: L(0.013, 0.024, 0.056), glow: L(1.35, 0.5, 0.16), sun: L(1, 1, 1), haze: 0.0011, mist: 0.1, ground: L(0.2, 0.2, 0.11) },
  xmas: { top: HEX(0x3b78cf), hor: HEX(0xcfe2f6), nTop: L(0.004, 0.009, 0.032), nHor: L(0.014, 0.028, 0.07), glow: L(1.3, 0.52, 0.3), sun: L(1, 0.98, 0.96), haze: 0.0014, mist: 0.16, ground: L(0.42, 0.45, 0.52) },
  lava: { top: HEX(0x5a4038), hor: HEX(0xe8a878), nTop: L(0.012, 0.006, 0.01), nHor: L(0.085, 0.02, 0.012), glow: L(1.5, 0.42, 0.1), sun: L(1, 0.82, 0.66), haze: 0.0034, mist: 0.2, ground: L(0.2, 0.1, 0.06) },
  norse: { top: HEX(0x2a66c4), hor: HEX(0xc4dff2), nTop: L(0.0028, 0.0085, 0.028), nHor: L(0.009, 0.03, 0.06), glow: L(1.25, 0.48, 0.26), sun: L(1, 0.98, 0.95), haze: 0.0012, mist: 0.2, ground: L(0.3, 0.32, 0.3) },
  egypt: { top: HEX(0x2f7cd8), hor: HEX(0xeadfc6), nTop: L(0.006, 0.0085, 0.03), nHor: L(0.03, 0.022, 0.05), glow: L(1.5, 0.56, 0.14), sun: L(1.04, 0.98, 0.9), haze: 0.0019, mist: 0.05, ground: L(0.42, 0.33, 0.2) },
  dracula: { top: HEX(0x2c70d4), hor: HEX(0xc2dcf0), nTop: L(0.0062, 0.0056, 0.027), nHor: L(0.028, 0.021, 0.06), glow: L(1.45, 0.46, 0.2), sun: L(1, 0.985, 0.95), haze: 0.0012, mist: 0.12, ground: L(0.2, 0.2, 0.11), fog: 1.5, base: 37 },
  dino: { top: HEX(0x3a7ac8), hor: HEX(0xd6e0d2), nTop: L(0.004, 0.01, 0.022), nHor: L(0.018, 0.03, 0.036), glow: L(1.4, 0.55, 0.16), sun: L(1, 0.97, 0.9), haze: 0.0024, mist: 0.22, ground: L(0.17, 0.2, 0.09) },
};
export const setAir = (name, o) => { AIR[name] = o; };
const G = 160, CELL = 10, CLOUD_Y = 150;

export class Sky {
  constructor(scene) {
    this.scene = scene; this.time = 0.3; this.dayLength = 900; this.paused = false; this.theme = 'classic'; this.night = 0; this.viewDist = 176;
    this.sunDir = new THREE.Vector3(); this.moonDir = new THREE.Vector3(); this.weather = { cover: 0.2, grey: 0, rain: 0, bow: 0, mist: 0, dim: 0 };
    this.u = { uMoonDir: { value: this.moonDir }, uDisc: { value: new THREE.Color() }, uMoonK: { value: 0 }, uStars: { value: 0 }, uAurora: { value: 0 }, uBow: { value: 0 }, uMoonPhase: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `
        ${LOOK}
        uniform vec3 uMoonDir, uDisc; uniform float uMoonK, uStars, uAurora, uBow, uMoonPhase; varying vec3 vDir;
        float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        vec3 stars(vec3 d, float scale, float cut) { vec3 p = d * scale, c = floor(p); float r = h31(c); if (r < cut) return vec3(0.0); vec3 o = vec3(h31(c + 7.1), h31(c + 13.7), h31(c + 29.3)) * 0.5 + 0.25; float l = length(fract(p) - o); float tw = 0.7 + 0.3 * sin(uTime * (1.5 + r * 40.0) + r * 900.0); vec3 tint = mix(vec3(1.0, 0.82, 0.65), vec3(0.7, 0.84, 1.0), fract(r * 431.0)); return tint * smoothstep(0.24, 0.02, l) * tw * (0.35 + 0.65 * fract(r * 97.0)); }
        void main() {
          vec3 d = normalize(vDir); vec3 c = skyAt(d); if (d.y < 0.0) c = mix(c, c * 0.72, smoothstep(0.0, -0.25, d.y));
          float s = dot(d, uSunReal); c += uDisc * (smoothstep(0.99925, 0.99955, s) * 9.0 + pow(max(s, 0.0), 700.0) * 0.6);
          if (uMoonK > 0.001) { // the moon, with its grey seas, waxing and waning over the days
            float m = dot(d, uMoonDir); c += vec3(0.3, 0.4, 0.62) * pow(max(m, 0.0), 60.0) * 0.05 * uMoonK + vec3(0.5, 0.6, 0.8) * pow(max(m, 0.0), 900.0) * 0.12 * uMoonK;
            if (m > 0.9985) { vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir)), y = cross(uMoonDir, x); vec2 q = vec2(dot(d, x), dot(d, y)) / 0.036; float r = length(q); float disc = smoothstep(1.0, 0.94, r); float sea = vnoise(q * 2.1 + 3.7) * 0.6 + vnoise(q * 5.3 + 9.1) * 0.4; vec3 nn = vec3(q, sqrt(max(0.0, 1.0 - r * r))); float a = uMoonPhase; float lit = smoothstep(-0.12, 0.2, dot(nn, vec3(sin(a), 0.12, cos(a)))); c = mix(c, vec3(0.8, 0.86, 1.0) * (0.62 + 0.5 * smoothstep(0.62, 0.35, sea)) * (0.05 + 1.25 * lit), disc * uMoonK); } }
          if (uStars > 0.01 && d.y > -0.05) { float k = uStars * smoothstep(-0.02, 0.3, d.y); c += (stars(d, 130.0, 0.988) * 1.1 + stars(d.zxy, 230.0, 0.992) * 0.5) * k; float band = exp(-pow(dot(d, normalize(vec3(0.42, 0.24, 0.9))) * 3.2, 2.0)); float dust = vnoise(d.xz * 9.0 + d.y * 5.0) * 0.6 + vnoise(d.zy * 21.0) * 0.4; c += (vec3(0.03, 0.034, 0.06) * dust + stars(d.yzx, 330.0, 0.988) * 0.3) * band * k * 1.3; }
          if (uAurora > 0.0 && uStars > 0.02 && d.y > 0.02) { // curtains of northern light
            vec3 ac = vec3(0.0); for (int i = 0; i < 3; i++) { float y = 0.26 + float(i) * 0.16; vec2 p = d.xz / (d.y + 0.12) * (0.5 + float(i) * 0.13); float w = p.y + sin(p.x * 1.7 + uTime * 0.09 + float(i) * 2.1) * 0.45 + sin(p.x * 4.1 - uTime * 0.07) * 0.14 - 0.5 + float(i) * 0.5; float fold = exp(-abs(w) * 5.5) * smoothstep(-0.05, 0.02, w + 0.05); float ray = 0.55 + 0.45 * vnoise(vec2(p.x * 9.0 + uTime * 0.22, float(i) * 7.0)); ac += mix(vec3(0.05, 0.85, 0.42), vec3(0.45, 0.16, 0.8), smoothstep(0.0, 0.35, w)) * fold * ray; }
            c += ac * uAurora * uStars * 0.24 * smoothstep(0.02, 0.2, d.y) * smoothstep(1.0, 0.55, d.y); }
          if (uBow > 0.001 && d.y > 0.0) { float a = degrees(acos(clamp(dot(d, -uSunReal), -1.0, 1.0))); float t = (a - 39.6) / 2.6; vec3 b = clamp(vec3(1.0 - abs(t - 0.95) * 2.4, 1.0 - abs(t - 0.56) * 2.6, 1.0 - abs(t - 0.2) * 2.8), 0.0, 1.0); float u2 = (54.6 - a) / 3.2; b += clamp(vec3(1.0 - abs(u2 - 0.95) * 2.4, 1.0 - abs(u2 - 0.56) * 2.6, 1.0 - abs(u2 - 0.2) * 2.8), 0.0, 1.0) * 0.3; c += b * uBow * 0.34 * smoothstep(0.0, 0.1, d.y) + vec3(0.05) * uBow * smoothstep(40.0, 37.0, a); }
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    attach(mat); Object.assign(mat.uniforms, this.u);
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -56; sc.right = 56; sc.top = 56; sc.bottom = -56; sc.near = 1; sc.far = 400;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.045; this.sun.shadow.radius = 2;
    scene.add(this.sun); scene.add(this.sun.target);
    scene.fog = new THREE.Fog(0xb4dcff, 70, 175);
    this.buildClouds(); this.buildOcean();
  }
  // ---------------------------------------------------------------- clouds
  // Big soft heaps, each a handful of balls run together and pulled smooth, flat underneath and billowing on top. A map of where the air is thick says
  // where they stand and how big they are; the same map throws their shadows on the ground. In bad weather there are more of them and they grow together.
  buildClouds() {
    const n = new Simplex(mulberry32(4242)), data = new Uint8Array(G * G), val = new Float32Array(G * G); const at = (i, j) => { const v = n.fbm2(i * 0.09, j * 0.09, 3) + n.noise2(i * 0.35, j * 0.35) * 0.12; return clamp(v * 0.5 + 0.5, 0, 1); };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const v = at(i, j); data[j * G + i] = v * 255; val[j * G + i] = v; }
    const tex = new THREE.DataTexture(data, G, G, THREE.RedFormat, THREE.UnsignedByteType); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; shared.uCloudTex.value = tex; shared.uCloudScale.value = 1 / (G * CELL);
    const V = (i, j) => val[((j + G) % G) * G + ((i + G) % G)], tops = []; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const v = V(i, j); if (v < 0.46) continue; let top = true; for (let b = -2; b <= 2 && top; b++) for (let a = -2; a <= 2; a++) if ((a || b) && V(i + a, j + b) > v) { top = false; break; } if (top) tops.push([i, j, v]); }
    tops.sort((a, b) => b[2] - a[2]); this.tops = tops; this.cu = { uWhite: { value: new THREE.Color(1, 1, 1) }, uDark: { value: new THREE.Color() }, uSunLit: { value: new THREE.Color() } };
    const vs = (solid) => `uniform float uTime; varying vec3 vP, vN; varying float vH; float cn(vec3 p) { return sin(p.x * 1.7 + sin(p.z * 1.3) * 1.5) * sin(p.y * 1.9 + p.x * 0.6) * sin(p.z * 1.5 + sin(p.y * 1.1) * 1.2); }
      void main() { vec3 q = position; float w = cn(q * 0.62 + instanceMatrix[3].xyz * 0.13) * 0.55 + cn(q * 1.5 + instanceMatrix[3].zyx * 0.1) * 0.24; q += normal * w * smoothstep(-0.2, 1.4, q.y); vec4 p = modelMatrix * instanceMatrix * vec4(q, 1.0); vec2 o = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz - cameraPosition.xz; p.xz += mod(o + ${(G * CELL) / 2}.0, ${G * CELL}.0) - ${(G * CELL) / 2}.0 - o; /* (the sky repeats: every heap stands where it is closest to you) */ vP = p.xyz; vN = normalize(mat3(instanceMatrix) * normal); vH = q.y; gl_Position = projectionMatrix * viewMatrix * p; }`;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, vertexShader: vs(false),
      fragmentShader: `${LOOK}
        uniform vec3 uWhite, uDark, uSunLit; varying vec3 vP, vN; varying float vH;
        void main() { vec3 v = vP - cameraPosition; float dist = length(v); vec3 d = v / dist, N = normalize(vN); float lump = vnoise(vP.xz * 0.21 + vP.y * 0.17) * 0.6 + vnoise(vP.xy * 0.47 + vP.z * 0.31) * 0.4; N = normalize(N + (lump - 0.5) * 0.5); float hang = clamp(vH / 5.0, 0.0, 1.0), nl = dot(N, uSunDir) * 0.5 + 0.5, through = pow(max(dot(d, uSunDir), 0.0), 8.0), edge = abs(dot(normalize(vN), d));
          vec3 c = mix(uDark, uWhite, 0.18 + 0.52 * hang + 0.3 * (N.y * 0.5 + 0.5)) + uSunLit * (nl * nl * 0.62 + 0.1 * hang + through * (1.0 - edge) * 1.1); c *= 0.93 + 0.12 * lump; float far = smoothstep(240.0, 1150.0, dist); c = mix(c, skyAt(d), far * 0.9);
          gl_FragColor = vec4(c, smoothstep(0.05, 0.42, edge + (lump - 0.5) * 0.25) * 0.97 * (1.0 - smoothstep(760.0, 1300.0, dist))); }` });
    attach(mat); Object.assign(mat.uniforms, this.cu); this.cloudMat = mat; this.cloudGroup = new THREE.Group(); this.scene.add(this.cloudGroup); this.cloudOrigin = new THREE.Vector2(W / 2 - (G * CELL) / 2, D / 2 - (G * CELL) / 2);
    // drawn twice: first only its depth, then its colour, so that you never see the inside of a cloud
    const solid = new THREE.ShaderMaterial({ vertexShader: vs(true), fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false, fog: false, transparent: true }); solid.uniforms = { uTime: { value: 0 } };
    this.heaps = []; const R = mulberry32(77), KINDS = 5; for (let k = 0; k < KINDS; k++) { const balls = 5 + k, B0 = []; for (let b = 0; b < balls; b++) { const u = (b / (balls - 1)) * 2 - 1, r = 2.2 + R() * 1.6 - Math.abs(u) * 1.1; B0.push([u * (4.2 + k * 0.7), r * 0.42, (R() - 0.5) * 3.4, r * 1.25, r, r * 1.15]); } B0.push([0, 0.6, 0, 5.4 + k * 0.6, 1.5, 3.1]); const heap = (f) => { const p = new Part('cloud', { pivot: [0, 0, 0] }); for (const e of B0) p.ell(...e.map((v) => v / f), 0xffffff); p.carve((x, y) => y < 0); p.round = f > 1 ? 3 : 5; return meshSmooth(p, f); }, g = heap(1); const cap = Math.ceil(tops.length / KINDS + 1), im = new THREE.InstancedMesh(g, mat, cap), d = new THREE.InstancedMesh(g, solid, cap); d.instanceMatrix = im.instanceMatrix; im.frustumCulled = d.frustumCulled = false; im.renderOrder = 1.2; d.renderOrder = 1.1; im.userData.solid = d; im.userData.make = heap; im.userData.fine = g; this.cloudGroup.add(d, im); this.heaps.push(im); }
    this.cloudGroup.position.set(this.cloudOrigin.x, CLOUD_Y, this.cloudOrigin.y); this.cloudShift = 0; this.setCover(0.2);
  }
  // old phones get clouds with a quarter of the faces
  setPlain(on) { if (on === !!this.plain) return; this.plain = on; for (const im of this.heaps) { const u = im.userData; if (on && !u.low) u.low = u.make(1.8); im.geometry = u.solid.geometry = on ? u.low : u.fine; } }
  // 0 = a few clouds, 1 = the whole sky covered
  setCover(c) {
    if (Math.abs(c - (this.cover ?? -1)) < 0.004) return; this.cover = c; const cut = 0.62 - c * 0.18; shared.uCloudCut.value = cut; const n = this.heaps.map(() => 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    this.tops.forEach(([i, j, v], k) => { const t = clamp((v - cut + 0.02) / 0.16, 0, 1); if (t <= 0) return; const im = this.heaps[k % this.heaps.length], z = (2.6 + 5.4 * Math.sqrt(t)) * (0.85 + ((i * 7 + j * 3) % 7) * 0.05); q.setFromAxisAngle(up, ((i * 13 + j * 29) % 16) * 0.39); s.set(z, z * (0.72 + ((i + j) % 3) * 0.1), z); p.set(i * CELL + CELL / 2, ((i * 5 + j * 11) % 9) * 2.4 - 6, j * CELL + CELL / 2); im.setMatrixAt(n[k % this.heaps.length]++, m4.compose(p, q, s)); });
    this.heaps.forEach((im, k) => { im.count = im.userData.solid.count = n[k]; im.instanceMatrix.needsUpdate = true; });
  }
  // ---------------------------------------------------------------- the open sea
  buildOcean() {
    const y = SEA + 0.845, R = 2600; const pos = [], idx = [], info = [], light = [], nor = [], uv = [];
    const rects = [[-R, -R, W + R, 0], [-R, D, W + R, D + R], [-R, 0, 0, D], [W, 0, W + R, D]];
    for (const [x0, z0, x1, z1] of rects) { const b = pos.length / 3; for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) { pos.push(x, y, z); nor.push(0, 127, 0); uv.push(0, 0); info.push(255, 255, 0, 0); light.push(255, 0, 0, 0); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(uv), 2, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(info), 4, true)); g.setAttribute('aLight', new THREE.BufferAttribute(new Uint8Array(light), 4, true)); g.setIndex(idx); this.oceanGeo = g;
    // the sea bed far below, fading into the haze like everything else (it also fills the gaps where far water is not drawn)
    const fm = new THREE.ShaderMaterial({ fog: false, vertexShader: 'varying vec3 vW; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vW = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `${LOOK} varying vec3 vW; void main() { gl_FragColor = vec4(air(uWaterDeep * (uIrrUp + uSunCol * 0.3) * 0.8, vW, 1.0), 1.0); }` }); attach(fm);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 3, R * 3), fm); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, SEA - 16, D / 2); this.scene.add(floor); this.floor = floor;
  }
  attachOcean(waterMat) { const m = new THREE.Mesh(this.oceanGeo, waterMat); m.renderOrder = 2; m.frustumCulled = false; this.scene.add(m); this.ocean = m; }
  setTheme(t) {
    this.theme = AIR[t] ? t : 'classic'; for (const k of ['xmas', 'lava', 'norse', 'egypt', 'dino', 'dracula']) this[k] = t === k; this.u.uAurora.value = t === 'xmas' ? 1 : t === 'norse' ? 1.6 : 0; const w = shared.uWaterDeep.value, s = shared.uWaterShallow.value;
    if (t === 'egypt') { w.setRGB(0.012, 0.085, 0.11); s.setRGB(0.07, 0.42, 0.4); } else if (t === 'lava') { w.setRGB(0.02, 0.035, 0.05); s.setRGB(0.09, 0.2, 0.2); } else if (t === 'dino') { w.setRGB(0.012, 0.065, 0.07); s.setRGB(0.07, 0.34, 0.27); } else if (t === 'xmas' || t === 'norse') { w.setRGB(0.008, 0.045, 0.1); s.setRGB(0.045, 0.27, 0.38); } else { w.setRGB(0.008, 0.055, 0.105); s.setRGB(0.05, 0.34, 0.38); }
  }
  get isNight() { return this.sunDir.y < -0.06; }
  get hour() { return (this.time * 24) % 24; }
  // ---------------------------------------------------------------- once a frame
  update(dt, focus, camera, day = 1) {
    if (!this.paused) this.time = (this.time + dt / this.dayLength) % 1;
    const a = (this.time - 0.25) * Math.PI * 2; this.sunDir.set(Math.cos(a), Math.sin(a), -0.32).normalize(); this.moonDir.copy(this.sunDir).negate();
    const e = this.sunDir.y, A = AIR[this.theme], wx = this.weather, grey = wx.grey, S = shared;
    const light = smoothstep(-0.16, 0.16, e), night = 1 - smoothstep(-0.25, -0.04, e), tw = clamp(1 - Math.abs(e - 0.02) / (e > 0.02 ? 0.3 : 0.24), 0, 1) ** 1.3;
    // ---- colours of the air
    const top = S.uSkyTop.value.copy(A.nTop).lerp(_c.copy(A.top).multiplyScalar(1.12), light * light), hor = S.uSkyHor.value.copy(A.nHor).lerp(_c.copy(A.hor).multiplyScalar(1.18), light); mixTo(top, _c.setRGB(0.1, 0.13, 0.36), tw * 0.35); mixTo(hor, _c.setRGB(0.62, 0.46, 0.46), tw * 0.4);
    S.uSkyGlow.value.copy(A.glow).multiplyScalar(0.8 * (0.35 + 0.65 * smoothstep(-0.2, 0.05, e))); S.uTwi.value = tw * (1 - grey * 0.75); S.uNight.value = night; S.uWinK.value = smoothstep(0.1, 0.75, night);
    if (grey > 0) { const g = (0.034 + 0.4 * light) * (1 - wx.dim * 0.5); mixTo(top, _c.setRGB(g * 0.8, g * 0.9, g * 1.08), grey * 0.9); mixTo(hor, _c.setRGB(g * 1.15, g * 1.24, g * 1.36), grey * 0.85); }
    // ---- the sun, redder the more air its light has to cross, or the moon
    const x = Math.max(e, 0) + 0.1, sun = _s.setRGB(Math.exp(-0.05 / x), Math.exp(-0.115 / x), Math.exp(-0.25 / x)).multiply(A.sun), up = smoothstep(-0.03, 0.12, e), clear = 1 - grey * 0.86; const useMoon = e < -0.035, ld = useMoon ? this.moonDir : this.sunDir;
    S.uSunReal.value.copy(this.sunDir); S.uSunDir.value.copy(ld); if (useMoon) S.uSunCol.value.setRGB(0.13, 0.19, 0.33).multiplyScalar(night * (1 - grey * 0.7) * 1.25); else S.uSunCol.value.copy(sun).multiplyScalar(3.25 * up * clear);
    S.uSunGlow.value.copy(sun).multiplyScalar(0.8 * smoothstep(-0.12, 0.06, e) * (1 - grey * 0.8) * (1 - 0.45 * smoothstep(0.1, 0.5, e))); this.u.uDisc.value.copy(sun).multiplyScalar(smoothstep(-0.05, 0.0, e) * (1 - grey));
    this.sun.color.copy(S.uSunCol.value); this.sun.intensity = Math.PI; this.sun.visible = true;
    // ---- daylight from the whole sky, and light thrown back up by the ground
    const amb = 1 + grey * 0.35 * (1 - wx.dim); S.uIrrUp.value.copy(top).lerp(hor, 0.42).multiplyScalar(1.12 * amb); S.uIrrSide.value.copy(top).lerp(hor, 0.6).multiplyScalar(0.7 * amb); const bounce = S.uIrrDown.value.copy(S.uSunCol.value).multiplyScalar(0.2 + 0.25 * Math.max(ld.y, 0)).add(_c.copy(S.uIrrUp.value).multiplyScalar(0.55)); bounce.multiply(_c.copy(A.ground).multiplyScalar(1.5)); S.uIrrSide.value.add(_c.copy(bounce).multiplyScalar(0.55));
    const n0 = night * (this.lava ? 1.5 : 1); S.uIrrUp.value.add(_c.setRGB(0.028, 0.041, 0.075).multiplyScalar(n0)); S.uIrrSide.value.add(_c.setRGB(0.022, 0.032, 0.056).multiplyScalar(n0)); S.uIrrDown.value.add(_c.setRGB(0.01, 0.013, 0.02).multiplyScalar(n0)); S.uAmbMin.value.setRGB(0.011, 0.0125, 0.016);
    S.uHaze.value = (A.haze + 0.0007 * tw + wx.rain * 0.004 + wx.mist * 0.004); S.uMist.value = A.mist + tw * 0.32 * (e > 0 && this.time < 0.5 ? 1.5 : 1) + night * (0.16 + (A.fog || 0) * (0.72 + 0.28 * Math.sin(this.time * 90))) + wx.mist + (this.localMist || 0); S.uMistBase.value = A.base || SEA; S.uFogFar.value = this.viewDist * 0.98; S.uEdge.value = this.whole ? 760 : S.uFogFar.value; /* (with the distant island there is no rim any more) */ S.uCloudShadow.value = useMoon ? 0 : 0.62 * up * (1 - grey);
    // ---- shadows that keep still: the middle of the shadow map moves in whole texels
    const cam = this.sun.shadow.camera, texel = (cam.right * 2) / this.sun.shadow.mapSize.x, lz = _lz.copy(ld).normalize(), lx = _lx.crossVectors(_up, lz);
    if (lx.lengthSq() > 1e-6) { lx.normalize(); const ly = _ly.crossVectors(lz, lx); const px = Math.round(focus.dot(lx) / texel) * texel, py = Math.round(focus.dot(ly) / texel) * texel, pz = focus.dot(lz); _sf.copy(lx).multiplyScalar(px).addScaledVector(ly, py).addScaledVector(lz, pz); } else _sf.set(Math.round(focus.x / texel) * texel, focus.y, Math.round(focus.z / texel) * texel);
    this.sun.target.position.copy(_sf); this.sun.position.copy(_sf).addScaledVector(lz, 180); this.sun.target.updateMatrixWorld();
    // ---- things that glow on their own fade into this colour far away
    const fog = this.scene.fog; fog.color.copy(hor).lerp(S.uSkyGlow.value, tw * 0.22); fog.near = this.viewDist * 0.55; fog.far = this.viewDist;
    // ---- clouds
    this.setCover(wx.cover); this.cloudShift = (this.cloudShift + dt * (1.6 + wx.rain * 2.5)) % (G * CELL); this.cloudGroup.position.x = this.cloudOrigin.x + this.cloudShift; S.uCloudOffset.value.set(-(this.cloudOrigin.x + this.cloudShift), -this.cloudOrigin.y);
    const C = this.cu; C.uWhite.value.copy(hor).lerp(top, 0.18).multiplyScalar(0.92).add(_c.setRGB(0.012, 0.016, 0.028)); C.uDark.value.copy(top).lerp(hor, 0.55).multiplyScalar(0.62 - grey * 0.14); if (this.lava) { C.uWhite.value.multiply(_c.setRGB(0.62, 0.5, 0.46)); C.uDark.value.multiply(_c.setRGB(0.6, 0.42, 0.38)).add(_c.setRGB(0.05, 0.012, 0.004)); } C.uSunLit.value.copy(S.uSunCol.value).multiplyScalar(0.26); if (!useMoon && tw > 0) C.uSunLit.value.add(_c.copy(A.glow).multiplyScalar(tw * 0.22 * (1 - grey)));
    // ---- night
    this.u.uStars.value = night * (1 - grey * 0.92); this.u.uMoonK.value = smoothstep(-0.02, -0.16, e) * (1 - grey * 0.85); this.u.uMoonPhase.value = ((day % 12) / 12 - 0.0) * Math.PI * 2 * 0.35 - 0.9; this.u.uBow.value = wx.bow;
    this.dome.position.copy(camera.position); this.night = night; this.light = light; this.tw = tw; return { day: light, night, tw };
  }
}
const _c = new THREE.Color(), _s = new THREE.Color();
