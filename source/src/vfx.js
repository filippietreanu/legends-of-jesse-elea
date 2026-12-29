import * as THREE from 'three';
import { rand, clamp } from './util.js';
import { BIOME } from './world.js';
import { attach, LOOK } from './look.js';

class PointSystem {
  constructor(scene, max, blending) {
    this.max = max; this.n = 0;
    this.px = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.maxLife = new Float32Array(max); this.size = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.wob = new Float32Array(max);
    this.aPos = new Float32Array(max * 3); this.aCol = new Float32Array(max * 3); this.aSize = new Float32Array(max); this.aAlpha = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.aPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.aCol, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.aSize, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.aAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 }, uMax: { value: blending === THREE.AdditiveBlending ? 140 : 36 } }, transparent: true, depthWrite: false, blending,
      // glows shine on their own; smoke, spray, snow and dust are lit by whatever light there is where they float
      vertexShader: `${blending === THREE.AdditiveBlending ? '' : '#define LOOK_VERT\n' + LOOK} attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale; uniform float uMax;
        void main(){ vC = aColor; ${blending === THREE.AdditiveBlending ? '' : 'vec4 l = position.y > 95.0 ? vec4(1.0, 0.0, 0.0, 0.0) : texture(uLV, position / WSIZE); vC *= skyIrr(vec3(0.0, 1.0, 0.0)) * lvl(l.r) + uSunCol * 0.3 * smoothstep(0.75, 1.0, l.r) + lvl3(l.gba) * uLampK + dynLight(position, vec3(0.0, 1.0, 0.0)) + uAmbMin * 2.0;'} vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; vA = aAlpha * smoothstep(0.35, 2.4, d); gl_PointSize = clamp(aSize * uScale / d, 1.0, uMax); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: blending === THREE.AdditiveBlending
        ? `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); float a = smoothstep(0.5, 0.0, r); a = a * a; float core = smoothstep(0.18, 0.0, r); gl_FragColor = vec4(vC * (a + core * 1.5), 1.0) * vA; }`
        : `varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; if (max(abs(d.x), abs(d.y)) > 0.42) discard; gl_FragColor = vec4(vC, vA); }`,
    });
    if (blending !== THREE.AdditiveBlending) attach(this.mat);
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5; scene.add(this.points); this.geo = g;
  }
  add(x, y, z, vx, vy, vz, life, size, r, g, b, grav = 0, drag = 0, wob = 0) {
    if (this.n >= this.max) return; const i = this.n++;
    this.px[i * 3] = x; this.px[i * 3 + 1] = y; this.px[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = life; this.maxLife[i] = life; this.size[i] = size; this.col[i * 3] = r; this.col[i * 3 + 1] = g; this.col[i * 3 + 2] = b; this.grav[i] = grav; this.drag[i] = drag; this.wob[i] = wob;
  }
  update(dt, t) {
    let i = 0;
    while (i < this.n) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { const j = --this.n; if (i !== j) { for (let k = 0; k < 3; k++) { this.px[i * 3 + k] = this.px[j * 3 + k]; this.v[i * 3 + k] = this.v[j * 3 + k]; this.col[i * 3 + k] = this.col[j * 3 + k]; } this.life[i] = this.life[j]; this.maxLife[i] = this.maxLife[j]; this.size[i] = this.size[j]; this.grav[i] = this.grav[j]; this.drag[i] = this.drag[j]; this.wob[i] = this.wob[j]; } continue; }
      const d = Math.exp(-this.drag[i] * dt);
      this.v[i * 3] *= d; this.v[i * 3 + 2] *= d; this.v[i * 3 + 1] = this.v[i * 3 + 1] * d - this.grav[i] * dt;
      if (this.wob[i]) { this.v[i * 3] += Math.sin(t * 2.3 + i) * this.wob[i] * dt; this.v[i * 3 + 2] += Math.cos(t * 1.9 + i * 1.3) * this.wob[i] * dt; }
      this.px[i * 3] += this.v[i * 3] * dt; this.px[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.px[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      const k = this.life[i] / this.maxLife[i];
      this.aPos[i * 3] = this.px[i * 3]; this.aPos[i * 3 + 1] = this.px[i * 3 + 1]; this.aPos[i * 3 + 2] = this.px[i * 3 + 2];
      this.aCol[i * 3] = this.col[i * 3]; this.aCol[i * 3 + 1] = this.col[i * 3 + 1]; this.aCol[i * 3 + 2] = this.col[i * 3 + 2];
      this.aSize[i] = this.size[i] * (0.4 + 0.6 * Math.min(1, k * 2.5)); this.aAlpha[i] = Math.min(1, k * 3) * Math.min(1, (1 - k) * 8 + 0.2);
      i++;
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of ['position', 'aColor', 'aSize', 'aAlpha']) { const at = this.geo.attributes[a]; at.needsUpdate = true; at.clearUpdateRanges(); at.addUpdateRange(0, this.n * at.itemSize); }
  }
}

const COL = {
  sparkle: [[1, 0.95, 0.7], [0.7, 1, 1], [1, 1, 1]], hearts: [[1, 0.35, 0.6], [1, 0.6, 0.8]], capture: [[0.3, 1, 0.9], [0.6, 1, 1], [1, 1, 1]],
  success: [[1, 0.85, 0.3], [0.4, 1, 0.9], [1, 1, 1], [1, 0.6, 0.9]], fail: [[1, 1, 1], [0.8, 0.9, 1]], ember: [[1, 0.45, 0.1], [1, 0.7, 0.2], [1, 0.25, 0.05]],
  water: [[0.4, 0.75, 1], [0.7, 0.9, 1], [0.2, 0.55, 1]], leaf: [[0.4, 0.9, 0.35], [0.6, 1, 0.4], [0.9, 1, 0.5]], ice: [[0.7, 0.95, 1], [1, 1, 1], [0.5, 0.85, 1]],
  spark: [[1, 0.95, 0.4], [0.6, 0.95, 1], [1, 1, 1]], shade: [[0.6, 0.35, 1], [0.35, 0.2, 0.7], [0.85, 0.6, 1]], light: [[1, 0.85, 1], [0.8, 1, 1], [1, 1, 0.8]],
  wind: [[0.75, 1, 0.95], [1, 1, 1]], stone: [[0.75, 0.68, 0.6], [0.6, 0.55, 0.5]], heal: [[0.5, 1, 0.6], [1, 0.95, 0.5], [0.7, 1, 0.8]], firefly: [[0.85, 1, 0.4], [1, 0.95, 0.5]],
  dust: [[0.85, 0.8, 0.72]], smoke: [[0.35, 0.33, 0.32], [0.5, 0.48, 0.45]],
};
const CONFETTI = [0xff3a5a, 0xffd24a, 0x3ad86a, 0x3a8aff, 0xff8ad8, 0xff8a2a, 0x9a5aff, 0x2ad8d8];
const BUBBLE = [[0.8, 1.2, 1.5], [1.4, 0.9, 1.4], [1.0, 1.4, 1.1], [1.5, 1.3, 0.8], [1.2, 1.2, 1.5]];
export class VFX {
  constructor(scene) {
    this.scene = scene; this.t = 0;
    this.glow = new PointSystem(scene, 4000, THREE.AdditiveBlending);
    this.soft = new PointSystem(scene, 2500, THREE.NormalBlending);
    this.maxCubes = 700; this.cubes = [];
    this.cubeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), this.maxCubes);
    this.cubeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.cubeMesh.count = 0; this.cubeMesh.frustumCulled = false; this.cubeMesh.castShadow = false;
    this.cubeMesh.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(this.cubeMesh);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(); this._c = new THREE.Color(); this._p = new THREE.Vector3();
    this.ambT = 0;
  }
  setScale(h) { this.glow.mat.uniforms.uScale.value = h * 0.55; this.soft.mat.uniforms.uScale.value = h * 0.55; }
  cube(x, y, z, vx, vy, vz, life, size, color, grav = 22, flat = false, drag = 0) {
    if (this.cubes.length >= this.maxCubes) this.cubes.shift();
    this.cubes.push({ x, y, z, vx, vy, vz, life, max: life, size, color: typeof color === 'number' ? new THREE.Color(color) : Array.isArray(color) ? new THREE.Color(color[0], color[1], color[2]) : color && color.isColor ? color : new THREE.Color(0x888888), grav, rx: rand(0, 6), ry: rand(0, 6), sx: rand(-6, 6), sy: rand(-6, 6), flat, drag });
  }
  burst(kind, pos, n = 12, o = {}) {
    const x = pos.x, y = pos.y, z = pos.z; const pal = COL[kind] || COL.sparkle; const G = this.glow, S = this.soft;
    const c = () => pal[Math.floor(Math.random() * pal.length)];
    for (let i = 0; i < n; i++) {
      const cc = o.color || c(); const sp = o.speed || 1;
      switch (kind) {
        case 'sparkle': G.add(x + rand(-0.4, 0.4), y + rand(-0.3, 0.4), z + rand(-0.4, 0.4), rand(-0.3, 0.3), rand(0.2, 1), rand(-0.3, 0.3), rand(0.5, 1), rand(0.08, 0.16), cc[0] * 2, cc[1] * 2, cc[2] * 2, -0.3, 1); break;
        case 'hearts': G.add(x + rand(-0.3, 0.3), y, z + rand(-0.3, 0.3), rand(-0.4, 0.4), rand(1, 2), rand(-0.4, 0.4), rand(0.8, 1.3), 0.22, cc[0] * 1.6, cc[1] * 1.6, cc[2] * 1.6, 0.4, 1.5); break;
        case 'capture': { const a = rand(0, 6.28), r = rand(0.5, 1.4); G.add(x + Math.cos(a) * r, y + rand(-0.6, 0.8), z + Math.sin(a) * r, -Math.cos(a) * r * 2.4, rand(-0.5, 0.5), -Math.sin(a) * r * 2.4, rand(0.3, 0.5), rand(0.1, 0.2), cc[0] * 2.5, cc[1] * 2.5, cc[2] * 2.5, 0, 0.5); break; }
        case 'success': { const a = rand(0, 6.28), u = rand(-0.2, 1); G.add(x, y, z, Math.cos(a) * rand(2, 5) * sp, u * 5 * sp, Math.sin(a) * rand(2, 5) * sp, rand(0.7, 1.4), rand(0.12, 0.26), cc[0] * 2.5, cc[1] * 2.5, cc[2] * 2.5, 4, 2.2); break; }
        case 'fail': { const a = rand(0, 6.28); G.add(x, y, z, Math.cos(a) * rand(2, 4), rand(-1, 3), Math.sin(a) * rand(2, 4), rand(0.3, 0.6), rand(0.15, 0.3), 2.5, 2.5, 2.5, 2, 3); break; }
        case 'ember': G.add(x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + rand(-0.2, 0.2), rand(-1, 1) * sp, rand(0.5, 2.5) * sp, rand(-1, 1) * sp, rand(0.4, 0.9), rand(0.12, 0.3), cc[0] * 3, cc[1] * 3, cc[2] * 3, -1.5, 2); break;
        case 'smoke': S.add(x + rand(-0.2, 0.2), y + rand(0, 0.3), z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.6, 1.4), rand(-0.3, 0.3), rand(1, 2), rand(0.25, 0.45), cc[0], cc[1], cc[2], -0.2, 1.2, 0.5); break;
        case 'water': S.add(x, y, z, rand(-2, 2) * sp, rand(1, 4) * sp, rand(-2, 2) * sp, rand(0.5, 0.9), rand(0.08, 0.16), cc[0], cc[1], cc[2], 12, 0.5); break;
        case 'splash': for (let k = 0; k < 2; k++) S.add(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(-1.5, 1.5), rand(2, 5), rand(-1.5, 1.5), rand(0.4, 0.8), rand(0.08, 0.14), 0.75, 0.9, 1, 14, 0.3); break;
        case 'leaf': S.add(x + rand(-0.5, 0.5), y + rand(-0.5, 0.5), z + rand(-0.5, 0.5), rand(-3, 3) * sp, rand(-1, 3) * sp, rand(-3, 3) * sp, rand(0.6, 1.2), rand(0.1, 0.18), cc[0], cc[1], cc[2], 2, 1.5, 2); break;
        case 'ice': G.add(x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(-2, 2) * sp, rand(-1, 2) * sp, rand(-2, 2) * sp, rand(0.4, 0.8), rand(0.1, 0.22), cc[0] * 1.6, cc[1] * 1.6, cc[2] * 1.6, 3, 2); break;
        case 'spark': G.add(x, y, z, rand(-5, 5) * sp, rand(-2, 5) * sp, rand(-5, 5) * sp, rand(0.15, 0.4), rand(0.06, 0.14), cc[0] * 3, cc[1] * 3, cc[2] * 3, 10, 3); break;
        case 'shade': G.add(x + rand(-0.4, 0.4), y + rand(-0.4, 0.4), z + rand(-0.4, 0.4), rand(-1, 1) * sp, rand(-0.5, 1.5) * sp, rand(-1, 1) * sp, rand(0.5, 1), rand(0.16, 0.34), cc[0] * 1.4, cc[1] * 1.4, cc[2] * 1.4, -0.5, 1.5); break;
        case 'light': G.add(x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(-2, 2) * sp, rand(-1, 3) * sp, rand(-2, 2) * sp, rand(0.4, 0.9), rand(0.1, 0.24), cc[0] * 2.4, cc[1] * 2.4, cc[2] * 2.4, 0, 2); break;
        case 'wind': { const a = rand(0, 6.28); G.add(x + Math.cos(a) * 0.8, y + rand(-0.5, 1), z + Math.sin(a) * 0.8, -Math.sin(a) * 5 * sp, rand(0.5, 2), Math.cos(a) * 5 * sp, rand(0.3, 0.6), rand(0.06, 0.12), 1.4, 1.6, 1.5, 0, 1); break; }
        case 'dust': S.add(x + rand(-0.25, 0.25), y + rand(0, 0.15), z + rand(-0.25, 0.25), rand(-0.6, 0.6), rand(0.3, 1.0), rand(-0.6, 0.6), rand(0.5, 0.9), rand(0.12, 0.22), o.color ? o.color[0] : 0.78, o.color ? o.color[1] : 0.72, o.color ? o.color[2] : 0.62, 0.6, 2.2); break;
        case 'heal': G.add(x + rand(-0.6, 0.6), y + rand(-0.2, 0.6), z + rand(-0.6, 0.6), 0, rand(1, 2.4), 0, rand(0.7, 1.2), rand(0.1, 0.2), cc[0] * 2, cc[1] * 2, cc[2] * 2, -0.5, 0.5); break;
        case 'dirt': this.cube(x + rand(-0.4, 0.4), y + rand(0, 0.4), z + rand(-0.4, 0.4), rand(-2.5, 2.5), rand(2, 5), rand(-2.5, 2.5), rand(0.5, 1), rand(0.06, 0.14), [0x6b4a2e, 0x8a6a40, 0x4f3520][i % 3]); break;
        case 'block': this.cube(x + rand(0.1, 0.9), y + rand(0.1, 0.9), z + rand(0.1, 0.9), rand(-2.5, 2.5), rand(1.5, 4.5), rand(-2.5, 2.5), rand(0.45, 0.9), rand(0.07, 0.15), o.color || 0x888888); break;
        case 'confetti': { const dx = o.dir ? o.dir[0] : 0, dz = o.dir ? o.dir[1] : 0; const a = rand(0, 6.28), s2 = rand(0.6, 3); const f = rand(2, 7); this.cube(x, y, z, dx * f + Math.cos(a) * s2, rand(3, 8), dz * f + Math.sin(a) * s2, rand(2.2, 3.4), rand(0.08, 0.13), CONFETTI[i % CONFETTI.length], 7, true, 1.6); break; }
        case 'rock': this.cube(x + rand(-0.3, 0.3), y + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(-4, 4) * sp, rand(2, 6) * sp, rand(-4, 4) * sp, rand(0.6, 1.1), rand(0.12, 0.28), o.color || [0x8a8a8c, 0x6d6d70, 0xa59a8a][i % 3]); break;
      }
    }
  }
  trail(kind, pos, o = {}) { this.burst(kind, pos, 1, o); }
  // one soap bubble from the bubble wand: drifts along, wobbles and slowly floats up
  bubble(x, y, z, vx, vy, vz) { const c = BUBBLE[Math.floor(Math.random() * BUBBLE.length)]; this.glow.add(x, y, z, vx, vy, vz, rand(2, 3.4), rand(0.3, 0.52), c[0] * 1.5, c[1] * 1.5, c[2] * 1.5, -0.35, 0.9, 1.4); }
  ambient(dt, g) {
    this.ambT -= dt; if (this.ambT > 0) return; this.ambT = 0.05;
    const P = g.player.pos, b = g.world.biomeAt(P.x, P.z), night = g.sky.isNight;
    const r = (a) => rand(-a, a);
    const xmas = g.world.xmas;
    if (g.world.lava) {
      // drifting ash, and embers rising from any lava nearby
      for (let k = 0; k < 3; k++) this.soft.add(P.x + r(22), P.y + rand(2, 14), P.z + r(22), rand(0.2, 0.6), -rand(0.4, 0.9), r(0.3), rand(5, 8), rand(0.05, 0.09), 0.42, 0.38, 0.36, 0, 0, 0.6);
      for (let k = 0; k < 10; k++) {
        const x = Math.floor(P.x + r(16)), z = Math.floor(P.z + r(16)); const y0 = Math.floor(P.y) + 4;
        for (let y = y0; y > y0 - 12; y--) { const b = g.world.get(x, y, z); if (b === 0) continue; if (b === 107) { const c = Math.random(); this.glow.add(x + Math.random(), y + 0.9, z + Math.random(), r(0.25), rand(0.8, 2.2), r(0.25), rand(0.8, 1.8), rand(0.05, 0.11), 3, 1.2 + c * 1.2, 0.2, -0.3, 1.2, 0.5); } break; }
      }
    }
    if (night && !xmas && (b === BIOME.MEADOW || b === BIOME.FOREST || b === BIOME.CHERRY || b === BIOME.AUTUMN) && Math.random() < 0.7) {
      const x = P.x + r(18), z = P.z + r(18); const y = g.world.groundAt(x, z) + 1 + rand(0.3, 2.5);
      this.glow.add(x, y, z, r(0.3), r(0.15), r(0.3), rand(3, 6), rand(0.1, 0.16), 1.5, 2.4, 0.5, 0, 0.3, 1.2);
    }
    if (!xmas && (b === BIOME.CHERRY || (g.world.giant && Math.hypot(P.x - g.world.giant.x, P.z - g.world.giant.z) < 18))) for (let k = 0; k < 2; k++) {
      const x = P.x + r(16), z = P.z + r(16);
      this.cube(x, P.y + rand(4, 10), z, rand(0.3, 1.2), -rand(0.4, 0.9), rand(-0.4, 0.4), rand(5, 9), 0.09, [0xffc0d4, 0xff9ab8, 0xffe0ea][k % 3], 0, true);
    }
    if (b === BIOME.AUTUMN && Math.random() < 0.5) this.cube(P.x + r(16), P.y + rand(4, 9), P.z + r(16), rand(0.2, 1), -rand(0.5, 1), r(0.4), rand(5, 8), 0.1, [0xe8892e, 0xd9542b, 0xf0b43a][Math.floor(Math.random() * 3)], 0, true);
    if (xmas && Math.random() < 0.25) this.glow.add(P.x + r(14), P.y + rand(0.5, 4), P.z + r(14), r(0.1), rand(0.05, 0.15), r(0.1), rand(1.5, 3), 0.07, 2.2, 2.0, 1.2, 0, 0, 0.4);
    if (b === BIOME.TUNDRA || b === BIOME.SNOWPEAK || xmas) for (let k = 0; k < (xmas ? 7 : 5); k++) this.soft.add(P.x + r(22), P.y + rand(2, 14), P.z + r(22), rand(0.3, 0.8), -rand(1.2, 2.2), r(0.3), rand(4, 7), rand(0.06, 0.11), 0.95, 0.97, 1, 0, 0, 0.8);
    if (!night && Math.random() < 0.3) this.glow.add(P.x + r(10), P.y + rand(0.5, 4), P.z + r(10), r(0.1), rand(0.02, 0.1), r(0.1), rand(3, 5), 0.05, 0.6, 0.58, 0.5, 0, 0, 0.3);
  }
  update(dt) {
    this.t += dt; this.glow.update(dt, this.t); this.soft.update(dt, this.t);
    const cs = this.cubes, m = this._m;
    for (let i = cs.length - 1; i >= 0; i--) { const c = cs[i]; c.life -= dt; if (c.life <= 0) { cs.splice(i, 1); continue; } c.vy -= c.grav * dt; if (c.drag) { const k = Math.exp(-c.drag * dt); c.vx *= k; c.vz *= k; if (c.vy < -1.6) c.vy = -1.6; } c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.flat) { c.vx += Math.sin(this.t * 1.7 + i) * dt * 0.8; c.vz += Math.cos(this.t * 1.3 + i) * dt * 0.8; } c.rx += c.sx * dt; c.ry += c.sy * dt; }
    const n = Math.min(cs.length, this.maxCubes);
    for (let i = 0; i < n; i++) {
      const c = cs[i]; const k = Math.min(1, c.life / c.max * 3); const s = c.size * k;
      this._e.set(c.rx, c.ry, 0); this._q.setFromEuler(this._e); this._s.set(s, c.flat ? s * 0.25 : s, s);
      this._p.set(c.x, c.y, c.z); m.compose(this._p, this._q, this._s); this.cubeMesh.setMatrixAt(i, m); this.cubeMesh.setColorAt(i, c.color);
    }
    this.cubeMesh.count = n; this.cubeMesh.instanceMatrix.needsUpdate = true; if (this.cubeMesh.instanceColor) this.cubeMesh.instanceColor.needsUpdate = true;
  }
}
