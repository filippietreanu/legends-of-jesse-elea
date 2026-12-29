// The weather: showers, storms, snow, falling ash, blowing sand and morning mist. Every day of an island has its own forecast,
// worked out from the island and the day, so friends playing together get the same rain at the same time. Rain makes the ground
// shiny with puddles that dry slowly, and when the sun comes out again there is a rainbow.
import * as THREE from 'three';
import { shared, attach, LOOK } from './look.js';
import { mulberry32, smoothstep, clamp, rand } from './util.js';
import { W, D, H, SEA } from './world.js';

// chance of each kind of spell in a day
const PLAN = {
  classic: [['rain', 0.34], ['storm', 0.1], ['cloudy', 0.26]], xmas: [['snow', 0.6], ['cloudy', 0.15]], lava: [['ash', 0.5], ['storm', 0.14]], norse: [['snow', 0.24], ['rain', 0.24], ['storm', 0.12], ['mist', 0.2]],
  egypt: [['dust', 0.34], ['rain', 0.06]], dino: [['rain', 0.42], ['storm', 0.2], ['mist', 0.24]], dracula: [['mist', 0.4], ['rain', 0.24], ['storm', 0.24]],
};
// what each kind does to the sky and what falls from it
const KIND = {
  cloudy: { cover: 0.85, grey: 0.35, dim: 0.1 }, rain: { cover: 1, grey: 0.75, dim: 0.25, fall: 'rain', k: 0.62, wet: 1 }, storm: { cover: 1.15, grey: 1, dim: 0.62, fall: 'rain', k: 1, wet: 1, bolts: 1 }, snow: { cover: 1, grey: 0.6, dim: 0.05, fall: 'snow', k: 0.8, snow: 1 },
  ash: { cover: 0.9, grey: 0.4, dim: 0.35, fall: 'ash', k: 0.8, mist: 0.12 }, dust: { cover: 0.3, grey: 0.22, dim: 0.1, fall: 'dust', k: 0.9, mist: 0.5 }, mist: { cover: 0.6, grey: 0.45, dim: 0.12, mist: 0.9 }, clear: { cover: 0.12, grey: 0, dim: 0 },
};
// what falls: speed (x, down, z), wobble, width, length, colour, how solid
const FALL = { rain: { v: [2.2, 19, 1.1], wob: 0, w: 0.017, l: 0.85, c: [0.66, 0.76, 0.92], a: 0.56, streak: 1 }, snow: { v: [0.9, 2.1, 0.4], wob: 0.55, w: 0.055, l: 0.055, c: [1, 1, 1], a: 0.95, streak: 0 }, ash: { v: [0.7, 0.9, 0.3], wob: 0.5, w: 0.05, l: 0.05, c: [0.32, 0.3, 0.29], a: 0.9, streak: 0 }, dust: { v: [9, 0.5, 3], wob: 0.3, w: 0.014, l: 0.6, c: [0.9, 0.74, 0.48], a: 0.3, streak: 1 } };
const VS = `#define LOOK_VERT
${LOOK}
attribute vec4 aRnd; uniform vec3 uVel, uBox; uniform vec2 uSize; uniform float uWob, uStreak, uAmount; varying float vA; varying vec2 vQ; varying vec3 vL;
void main() {
  vec3 v = uVel * (0.86 + 0.28 * aRnd.w); v.y = -v.y; vec3 p = aRnd.xyz * uBox + v * uTime; p.xz += vec2(sin(uTime * 1.1 + aRnd.w * 80.0), cos(uTime * 0.9 + aRnd.x * 70.0)) * uWob; p = mod(p - cameraPosition, uBox) - uBox * 0.5; float far = length(p); p += cameraPosition;
  ivec2 c = ivec2(floor(p.xz)); float top = c.x < 0 || c.y < 0 || c.x >= ${W} || c.y >= ${D} ? SEA_Y : texelFetch(uHeightTex, c, 0).r * 255.0; float keep = step(top - 0.02, p.y) * step(fract(aRnd.w * 7.31 + aRnd.y * 3.7), uAmount);
  vec3 dir = uStreak > 0.5 ? normalize(v) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec3 side = uStreak > 0.5 ? normalize(cross(dir, cameraPosition - p) + 1e-5) : vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); p += side * position.x * uSize.x * (1.0 + far * 0.03) + dir * position.y * uSize.y;
  vQ = position.xy; vA = keep * smoothstep(0.4, 1.6, far) * (1.0 - smoothstep(uBox.x * 0.36, uBox.x * 0.5, far)); vL = skyIrr(vec3(0.0, 1.0, 0.0)) * 0.9 + uSunCol * 0.22 + uAmbMin + dynLight(p, vec3(0.0, 1.0, 0.0)) * 0.6; gl_Position = keep > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FS = 'uniform vec4 uCol; uniform float uStreak; varying float vA; varying vec2 vQ; varying vec3 vL; void main() { float a = uStreak > 0.5 ? (1.0 - abs(vQ.x) * 2.0) * smoothstep(0.5, 0.1, abs(vQ.y)) * 1.6 : step(max(abs(vQ.x), abs(vQ.y)), 0.42); gl_FragColor = vec4(uCol.rgb * vL, a * uCol.a * vA); }';
// rings where drops land
const VS2 = `#define LOOK_VERT
${LOOK}
attribute vec4 aRnd; uniform float uAmount; varying float vT; varying vec2 vQ; varying vec3 vL;
float hh(float n) { return fract(sin(n) * 43758.5453); }
void main() { float cyc = uTime * 2.1 + aRnd.w * 17.0, id = floor(cyc); vT = fract(cyc); vec2 r = vec2(hh(id * 1.31 + aRnd.x * 91.7), hh(id * 2.17 + aRnd.y * 57.3)) * 22.0; vec2 q = mod(r - cameraPosition.xz, 22.0) - 11.0 + cameraPosition.xz; ivec2 c = ivec2(floor(q)); bool sea = c.x < 0 || c.y < 0 || c.x >= ${W} || c.y >= ${D}; float top = sea ? SEA_Y : texelFetch(uHeightTex, c, 0).r * 255.0; if (abs(top - ${SEA + 1}.0) < 0.1) top = SEA_Y; float keep = step(aRnd.z, uAmount) * step(abs(top - cameraPosition.y), 14.0); vQ = position.xy * 2.0; vec3 p = vec3(q.x + position.x * 0.34, top + 0.022, q.y + position.y * 0.34); vL = skyIrr(vec3(0.0, 1.0, 0.0)) + uSunCol * 0.2 + uAmbMin; gl_Position = keep > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`;
const FS2 = 'varying float vT; varying vec2 vQ; varying vec3 vL; void main() { float r = length(vQ), w = 0.12 + 0.1 * vT; float a = smoothstep(w, 0.0, abs(r - vT * 0.85)) * (1.0 - vT) * step(r, 1.0); gl_FragColor = vec4(vL * 0.95, a * 0.55); }';

export class Weather {
  constructor(g) {
    this.g = g; this.t = 0; this.day = -1; this.spells = []; this.forced = null; this.wet = 0; this.snowK = 0; this.bow = 0; this.bowWait = 0; this.boltT = 8; this.kind = 'clear'; this.k = 0; this.state = { cover: 0.2, grey: 0, dim: 0, rain: 0, bow: 0, mist: 0 }; this.bolts = [];
    const make = (n, vs, fs, u, tall) => { const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); const R = mulberry32(77), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R(); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(a, 4)); geo.instanceCount = n; const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); attach(m); Object.assign(m.uniforms, u); const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = tall ? 6 : 4; o.visible = false; g.scene.add(o); return o; };
    this.u = { uVel: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(26, 20, 26) }, uSize: { value: new THREE.Vector2() }, uWob: { value: 0 }, uStreak: { value: 1 }, uAmount: { value: 0 }, uCol: { value: new THREE.Vector4() } }; this.drops = make(1500, VS, FS, this.u, true); this.u2 = { uAmount: { value: 0 } }; this.rings = make(260, VS2, FS2, this.u2, false);
    this.boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 10, 14), fog: false });
  }
  // the forecast for one day: up to two spells, each with a start and an end (in parts of a day)
  plan(day, theme, seed) {
    const r = mulberry32((seed ^ (day * 7919) ^ 0x5bd1) >>> 0), out = [], P = PLAN[theme] || PLAN.classic; let at = day <= 1 ? 0.52 : 0.3; for (let i = 0; i < 2; i++) { const roll = r(); let s = 0, kind = null; for (const [k, p] of P) { s += p * (i ? 0.6 : 1); if (roll < s) { kind = k; break; } } const start = at + r() * 0.22, len = kind === 'storm' ? 0.1 : 0.11 + r() * 0.08; if (kind) out.push({ kind, a: start, b: Math.min(1.24, start + len), p: 0.75 + r() * 0.25 }); at = start + len + 0.12; if (at > 0.95) break; }
    this.base = 0.05 + r() * 0.5; return out;
  }
  // tests and the ride kit can ask for a certain weather: force('storm'), force(null) gives the forecast back
  force(kind) { this.forced = kind; }
  update(dt, camera) {
    const g = this.g, w = g.world, S = shared, st = this.state; const key = g.dayCount + ':' + w.seed + ':' + w.theme; if (key !== this.key) { this.key = key; this.spells = this.plan(g.dayCount, w.theme, w.seed); }
    // which spell is on, and how far into it we are (days run past midnight, so look at the time both ways)
    let kind = 'clear', k = 0, cloudK = 0; const t = g.sky.time < 0.24 ? g.sky.time + 1 : g.sky.time; if (this.forced) { kind = this.forced; k = cloudK = kind === 'clear' ? 0 : 1; } else for (const s of this.spells) { if (t > s.a - 0.03 && t < s.b + 0.05) { kind = s.kind; const e = Math.min(0.03, (s.b - s.a) * 0.3); k = smoothstep(s.a, s.a + e, t) * (1 - smoothstep(s.b - e, s.b, t)) * s.p; cloudK = smoothstep(s.a - 0.03, s.a + 0.01, t) * (1 - smoothstep(s.b, s.b + 0.05, t)); } }
    const K = KIND[kind] || KIND.clear, ease = (a, b, sp) => a + clamp(b - a, -sp * dt, sp * dt); this.kind = kind; this.k = k; const base = this.forced ? 0.2 : this.base;
    st.cover = ease(st.cover, base + (K.cover - base) * cloudK, 0.12); st.grey = ease(st.grey, K.grey * cloudK, 0.1); st.dim = ease(st.dim, K.dim * cloudK, 0.1); const wetK = K.wet ? k : 0; st.rain = ease(st.rain, wetK, 0.25); st.mist = ease(st.mist, (K.mist || 0) * k, 0.06);
    // wet ground dries slowly; snow settles a little and melts again
    this.wet = clamp(this.wet + (wetK > 0.05 ? wetK * dt / 9 : -dt / 45), 0, 1); this.snowK = clamp(this.snowK + (K.snow && k > 0.1 ? dt / 50 : -dt / 60), 0, 0.85); S.uWet.value = this.wet; S.uSnowK.value = this.snowK;
    // a rainbow when the sun comes out on rain that has only just passed
    const e = g.sky.sunDir.y, sunOut = e > 0.03 && e < 0.8 && st.grey < 0.5; if (wetK > 0.3) this.bowWait = 55; else this.bowWait = Math.max(0, this.bowWait - dt); const wantBow = this.bowWait > 0 && sunOut && w.theme !== 'lava' ? 1 : 0; this.bow = ease(this.bow, wantBow, 0.12); st.bow = this.bow * this.bow * (1 - st.grey); if (wantBow && this.bow > 0.5 && !this.bowSeen) { this.bowSeen = true; if (g.onRainbow) g.onRainbow(); } if (this.bow <= 0) this.bowSeen = false;
    Object.assign(g.sky.weather, st);
    // ---- what falls
    const f = K.fall ? FALL[K.fall] : this.lastFall, amount = K.fall ? k * K.k : 0; if (K.fall) this.lastFall = f; this.amount = ease(this.amount || 0, amount, 0.4); const on = f && this.amount > 0.01 && g.settings.quality !== undefined && camera.position.y < H + 40 && !g.player.headInWater; this.drops.visible = !!on; if (on) { const u = this.u; u.uVel.value.set(...f.v); u.uSize.value.set(f.w, f.l); u.uWob.value = f.wob; u.uStreak.value = f.streak; u.uCol.value.set(f.c[0], f.c[1], f.c[2], f.a); u.uAmount.value = this.amount * (g.settings.quality === 'low' ? 0.5 : 1); }
    this.u2.uAmount.value = this.amount; this.rings.visible = !!on && f === FALL.rain && g.settings.quality !== 'low';
    // ---- lightning far off: a flash, a crooked bolt, and the thunder a moment later
    S.uBolt.value = Math.max(0, S.uBolt.value - dt * 3.4); if (K.bolts && k > 0.5 && g.state !== 'menu') { this.boltT -= dt; if (this.boltT <= 0) { this.boltT = rand(7, 18); this.strike(camera); } } for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; b.m.visible = b.t > 0.14 || b.t < 0.08; if (b.t <= 0) { g.scene.remove(b.m); b.m.geometry.dispose(); this.bolts.splice(i, 1); } }
    if (g.audio.rain) g.audio.rain(this.roofed(camera) ? st.rain * 0.45 : st.rain, dt);
  }
  roofed(camera) { const p = camera.position, L = this.g.world.light; if (!L) return true; return L.get(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) % 16 < 12; }
  strike(camera) {
    const g = this.g, a = rand(0, 6.28), d = rand(60, 150), x = camera.position.x + Math.cos(a) * d, z = camera.position.z + Math.sin(a) * d, y0 = Math.max(SEA, g.world.groundAt(clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(z), 0, D - 1))); const pts = []; let px = x + rand(-14, 14), pz = z + rand(-14, 14); const n = 13; for (let i = 0; i <= n; i++) { const k = i / n; pts.push([px + (x - px) * k + rand(-5, 5) * (1 - k), 146 + (y0 - 146) * k, pz + (z - pz) * k + rand(-5, 5) * (1 - k)]); }
    const pos = [], idx = []; const seg = (p, q, w0) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1; for (const [ux, uz] of [[-dz / l, dx / l], [Math.sin(a), Math.cos(a)]]) { const b = pos.length / 3; pos.push(p[0] - ux * w0, p[1], p[2] - uz * w0, p[0] + ux * w0, p[1], p[2] + uz * w0, q[0] + ux * w0, q[1], q[2] + uz * w0, q[0] - ux * w0, q[1], q[2] - uz * w0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } void dy; }; const w0 = 0.24 + d * 0.0016; for (let i = 0; i < n; i++) { seg(pts[i], pts[i + 1], w0); if (i > 3 && i < n - 1 && Math.random() < 0.35) { let q = pts[i]; for (let j = 0; j < 3; j++) { const e = [q[0] + rand(-7, 7), q[1] - rand(5, 9), q[2] + rand(-7, 7)]; seg(q, e, w0 * 0.5); q = e; } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); this.boltMat.side = THREE.DoubleSide; const m = new THREE.Mesh(geo, this.boltMat); m.frustumCulled = false; g.scene.add(m); this.bolts.push({ m, t: 0.3 }); shared.uBolt.value = clamp(1.5 - d / 140, 0.4, 1.1); g.lights.flash(x, y0 + 8, z, 0xcfe0ff, 16, 60, 0.3); if (g.audio.thunder) g.audio.thunder(d / 120, clamp(1.3 - d / 160, 0.35, 1)); if (g.pets && g.pets.sense) g.pets.sense.thunder = -d / 120; // the pets hear it when the sound arrives
  }
}
