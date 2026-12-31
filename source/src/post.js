// From light to picture: the scene is drawn with real light levels, bright things get a soft glow, sunbeams are drawn in the air
// under trees and through windows, your eyes adjust to the dark, and one last pass turns it all into screen colours.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { shared, attach, LOOK, REAL_CAMERA } from './look.js';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOWN = `uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;
vec3 at(float x, float y) { return max(texture2D(tSrc, vUv + vec2(x, y) * uPx).rgb, 0.0); }
float w(vec3 c) { return 1.0 / (1.0 + max(c.r, max(c.g, c.b))); }
void main() {
  vec3 a = at(-2.0, 2.0), b = at(0.0, 2.0), c = at(2.0, 2.0), d = at(-2.0, 0.0), e = at(0.0, 0.0), f = at(2.0, 0.0), g = at(-2.0, -2.0), h = at(0.0, -2.0), i = at(2.0, -2.0), j = at(-1.0, 1.0), k = at(1.0, 1.0), l = at(-1.0, -1.0), m = at(1.0, -1.0);
  #ifdef FIRST
  vec3 p = (j + k + l + m) * 0.25, q = (a + b + d + e) * 0.25, r = (b + c + e + f) * 0.25, s = (d + e + g + h) * 0.25, t = (e + f + h + i) * 0.25; float wp = w(p) * 0.5, wq = w(q) * 0.125, wr = w(r) * 0.125, ws = w(s) * 0.125, wt = w(t) * 0.125; vec3 o = (p * wp + q * wq + r * wr + s * ws + t * wt) / (wp + wq + wr + ws + wt); gl_FragColor = vec4(min(o, vec3(24.0)), 1.0);
  #else
  gl_FragColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0);
  #endif
}`;
const UP = `uniform sampler2D tSrc; uniform vec2 uPx; uniform float uK; varying vec2 vUv;
void main() { vec2 p = uPx; vec3 c = texture2D(tSrc, vUv).rgb * 4.0; c += (texture2D(tSrc, vUv + vec2(p.x, 0.0)).rgb + texture2D(tSrc, vUv - vec2(p.x, 0.0)).rgb + texture2D(tSrc, vUv + vec2(0.0, p.y)).rgb + texture2D(tSrc, vUv - vec2(0.0, p.y)).rgb) * 2.0; c += texture2D(tSrc, vUv + p).rgb + texture2D(tSrc, vUv - p).rgb + texture2D(tSrc, vUv + vec2(p.x, -p.y)).rgb + texture2D(tSrc, vUv - vec2(p.x, -p.y)).rgb; gl_FragColor = vec4(c / 16.0 * uK, 1.0); }`;
// sunbeams: walk along each line of sight and add up the lit, slightly dusty air. Out in the open that is just haze, so beams show
// where the sky is partly covered: in woods, caves, rooms and through windows.
const BEAMS = `${REAL_CAMERA}${LOOK}
uniform highp sampler2DShadow uShadow; uniform mat4 uShadowM; uniform sampler2D tDepth; uniform mat4 uInv; varying vec2 vUv;
void main() {
  float z = texture2D(tDepth, vUv).r; vec4 q = uInv * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0); vec3 v = q.xyz / q.w - cameraPosition; float full = length(v), len = min(full, 52.0); vec3 d = v / full; float j = ign(gl_FragCoord.xy + 17.0), sum = 0.0, last = 0.0;
  for (int i = 0; i < STEPS; i++) { float k = (float(i) + j) / float(STEPS); float t = len * k * (0.35 + 0.65 * k); vec3 p = cameraPosition + d * t; float dt = t - last; last = t; vec4 l = texture(uLV, p / WSIZE); float shade = p.y > 95.0 ? 1.0 : l.r; vec4 c = uShadowM * vec4(p, 1.0); vec3 s = c.xyz / c.w; if (s.x < 0.01 || s.y < 0.01 || s.x > 0.99 || s.y > 0.99) continue; float lit = texture(uShadow, vec3(s.xy, s.z - 0.0008)); sum += lit * dt * mix(1.0, 0.02, smoothstep(0.4, 0.95, shade)) * (1.0 + 2.5 * uMist * exp(-max(p.y - uMistBase, 0.0) * 0.12)); }
  float c = max(dot(d, uSunDir), 0.0); float phase = 0.22 + 1.1 * pow(c, 5.0) + 0.35 * c; gl_FragColor = vec4(uSunCol * sum * 0.017 * phase * mix(1.0, 0.5, smoothstep(0.25, 0.8, uSunDir.y)), 1.0);
}`;
const FINAL = `
uniform sampler2D tScene, tBloom, tBeams; uniform float uBloom, uNorm, uExp, uWater, uFlash, uTime, uAspect, uLetter, uNightK, uVig, uSharp, uShaft; uniform vec2 uTexel, uSunUV; uniform vec3 uShaftCol; varying vec2 vUv;
float ig(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// a gentle film curve: straight in the middle, a soft roll-off for bright light, a small toe so shade keeps its colour
vec3 curve(vec3 x) { const float P = 1.0, a = 1.06, m = 0.24, l = 0.36, c = 1.2; float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P; vec3 w0 = 1.0 - smoothstep(0.0, m, x), w2 = step(m + l0, x), w1 = 1.0 - w0 - w2; vec3 T = m * pow(x / m, vec3(c)), Sx = P - (P - S1) * exp(CP * (x - S0)), Lx = m + a * (x - m); return T * w0 + Lx * w1 + Sx * w2; }
vec3 tone(vec3 c) { float l = max(lum(c), 1e-4); vec3 a = curve(c); vec3 b = c / l * curve(vec3(l)); vec3 t = mix(b, a, 0.72 + 0.28 * smoothstep(0.6, 3.0, l)); return clamp(t, 0.0, 1.0); }
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 sq(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 unsq(vec3 c) { return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.01); }
void main() {
  vec2 uv = vUv; if (uWater > 0.0) uv += vec2(sin(uv.y * 18.0 + uTime * 1.7), cos(uv.x * 15.0 + uTime * 1.4)) * 0.0022 * uWater; vec3 c;
  #ifdef SMOOTH_EDGES
  { vec3 m = sq(texture2D(tScene, uv).rgb), nw = sq(texture2D(tScene, uv + vec2(-1.0, 1.0) * uTexel).rgb), ne = sq(texture2D(tScene, uv + uTexel).rgb), sw = sq(texture2D(tScene, uv - uTexel).rgb), se = sq(texture2D(tScene, uv + vec2(1.0, -1.0) * uTexel).rgb); float a = sqrt(lum(nw)), b = sqrt(lum(ne)), d = sqrt(lum(sw)), e = sqrt(lum(se)), o = sqrt(lum(m)); float lo = min(o, min(min(a, b), min(d, e))), hi = max(o, max(max(a, b), max(d, e)));
    if (hi - lo > max(0.03, hi * 0.12)) { vec2 g = vec2((d + e) - (a + b), (a + d) - (b + e)); g /= min(abs(g.x), abs(g.y)) + max((a + b + d + e) * 0.03, 0.008); g = clamp(g, -6.0, 6.0) * uTexel; vec3 r1 = 0.5 * (sq(texture2D(tScene, uv - g / 6.0).rgb) + sq(texture2D(tScene, uv + g / 6.0).rgb)), r2 = r1 * 0.5 + 0.25 * (sq(texture2D(tScene, uv - g * 0.5).rgb) + sq(texture2D(tScene, uv + g * 0.5).rgb)); float l2 = sqrt(lum(r2)); m = l2 < lo || l2 > hi ? r1 : r2; } c = unsq(m); }
  #else
  c = texture2D(tScene, uv).rgb;
  if (uSharp > 0.0) { vec3 a = texture2D(tScene, uv + vec2(uTexel.x, 0.0)).rgb, b = texture2D(tScene, uv - vec2(uTexel.x, 0.0)).rgb, d = texture2D(tScene, uv + vec2(0.0, uTexel.y)).rgb, e = texture2D(tScene, uv - vec2(0.0, uTexel.y)).rgb; vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e))); vec3 k = clamp(min(lo, 2.0 - min(hi, 2.0)) / max(hi, 1e-4), 0.0, 1.0); k = -sqrt(k) * uSharp; c = clamp((c + (a + b + d + e) * k) / (1.0 + 4.0 * k), 0.0, 60.0); }
  #endif
  #ifdef BLOOM
  c = mix(c, texture2D(tBloom, uv).rgb * uNorm, uBloom);
  if (uShaft > 0.001) { vec2 dl = (uSunUV - uv) / 9.0; vec2 st = uv + dl * ig(gl_FragCoord.xy) * 0.9; float s = 0.0, k = 1.0; for (int i = 0; i < 9; i++) { s += min(max(lum(texture2D(tBloom, clamp(st, 0.002, 0.998)).rgb) * uNorm - 0.9, 0.0), 4.0) * k; k *= 0.9; st += dl; } c += uShaftCol * s * uShaft * 0.022; }
  #endif
  #ifdef HAS_BEAMS
  { vec2 p = uTexel * 1.6; c += (texture2D(tBeams, uv + vec2(p.x, p.y)).rgb + texture2D(tBeams, uv + vec2(-p.x, p.y)).rgb + texture2D(tBeams, uv + vec2(p.x, -p.y)).rgb + texture2D(tBeams, uv - p).rgb) * 0.25; }
  #endif
  c *= uExp; c += uFlash * vec3(1.0, 0.98, 0.94);
  if (uWater > 0.0) c = mix(c, c * vec3(0.55, 0.85, 1.02), uWater);
  float L = lum(c); c = mix(c, vec3(L) * vec3(0.78, 0.95, 1.3), uNightK * 0.34 * (1.0 - smoothstep(0.0, 0.16, L))); // at night the eye sees less colour
  vec2 d = (vUv - 0.5) * vec2(min(uAspect, 1.9), 1.0); c *= 1.0 - dot(d, d) * uVig;
  c = tone(max(c, 0.0)); float l2 = lum(c); c = mix(vec3(l2), c, 1.13); c = mix(c * vec3(0.985, 0.995, 1.025), c * vec3(1.02, 1.0, 0.965), smoothstep(0.1, 0.7, l2)); c = srgb(clamp(c, 0.0, 1.0));
  c += (ig(gl_FragCoord.xy + mod(uTime * 60.0, 64.0)) - 0.5) / 255.0; if (uLetter > 0.0 && (vUv.y < uLetter * 0.11 || vUv.y > 1.0 - uLetter * 0.11)) c = vec3(0.0); gl_FragColor = vec4(c, 1.0);
}`;

const LEVELS = { low: { bloom: 3, first: 4, msaa: 0, beams: 0, small: true }, medium: { bloom: 4, first: 4, msaa: 4, beams: 0, small: true }, high: { bloom: 6, first: 2, msaa: 4, beams: 12 }, ray: { bloom: 6, first: 2, msaa: 4, beams: 16 } };
export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.quality = 'high'; this.flashV = 0; this.water = 0; this.letter = 0; this.shaft = 0; this.exposure = 0; this.quad = new FullScreenQuad(); this._v = new THREE.Vector3(); this.tracer = null; this.sun = null; this.t = 0; this.bright = 1; this.hold = false;
    const mk = (fs, u, defines) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false });
    this.mFirst = mk(DOWN, { tSrc: { value: null }, uPx: { value: new THREE.Vector2() } }, { FIRST: 1 }); this.mDown = mk(DOWN, { tSrc: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.mUp = mk(UP, { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 } }); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.mBeams = mk(BEAMS, { uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, tDepth: { value: null }, uInv: { value: new THREE.Matrix4() } }, { STEPS: 12 }); attach(this.mBeams);
    this.mFinal = mk(FINAL, { tScene: { value: null }, tBloom: { value: null }, tBeams: { value: null }, uBloom: { value: 0.07 }, uNorm: { value: 1 }, uExp: { value: 1 }, uWater: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1.7 }, uLetter: { value: 0 }, uNightK: { value: 0 }, uVig: { value: 0.22 }, uSharp: { value: 0 }, uShaft: { value: 0 }, uTexel: { value: new THREE.Vector2() }, uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uShaftCol: { value: new THREE.Color(1, 1, 1) } });
  }
  // the most samples this device can use for smooth edges with a given picture format
  samples(want, small) { const gl = this.r.getContext(); if (!want) return 0; try { const n = gl.getInternalformatParameter(gl.RENDERBUFFER, small ? gl.R11F_G11F_B10F : gl.RGBA16F, gl.SAMPLES); let b = 0; for (const s of n || []) if (s <= want && s > b) b = s; return b; } catch (e) { return 0; } }
  build() {
    const r = this.r, Q = (this.Q = LEVELS[this.quality] || LEVELS.high), size = r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(4, size.x), h = Math.max(4, size.y); this.free(); this.w = w; this.h = h;
    const hdr = r.extensions.has('EXT_color_buffer_float'), half = !hdr && r.extensions.has('EXT_color_buffer_half_float'), small = Q.small && hdr; const type = small ? THREE.UnsignedInt101111Type : hdr || half ? THREE.HalfFloatType : THREE.UnsignedByteType, format = small ? THREE.RGBFormat : THREE.RGBAFormat; this.hdr = hdr || half;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type, format, samples: hdr ? this.samples(Q.msaa, small) : 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); const beams = Q.beams && this.hdr; if (beams) { this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); }
    const o = { type: small ? type : this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, format: small ? format : THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.chain = []; if (this.hdr) for (let i = 0, k = Q.first; i < Q.bloom; i++, k *= 2) { const a = Math.max(2, Math.round(w / k)), b = Math.max(2, Math.round(h / k)); if (Math.min(a, b) < 4) break; this.chain.push(new THREE.WebGLRenderTarget(a, b, o)); }
    this.beamT = beams ? new THREE.WebGLRenderTarget(Math.max(4, w >> 1), Math.max(4, h >> 1), o) : null; this.mBeams.defines.STEPS = Q.beams || 1; this.mBeams.needsUpdate = true;
    const D = {}; if (this.chain.length) D.BLOOM = 1; if (this.beamT) D.HAS_BEAMS = 1; if (!this.rt.samples) D.SMOOTH_EDGES = 1; this.mFinal.defines = D; this.mFinal.needsUpdate = true; const u = this.mFinal.uniforms; u.tScene.value = this.rt.texture; u.tBloom.value = this.chain.length ? this.chain[0].texture : null; u.tBeams.value = this.beamT ? this.beamT.texture : null; u.uTexel.value.set(1 / w, 1 / h); u.uAspect.value = w / h; u.uSharp.value = this.rt.samples ? (r.getPixelRatio() < 1 ? 0.16 : 0.09) : 0; if (this.tracer) this.tracer.setSize(w, h); shared.uRtScale.value.set(1 / w, 1 / h);
  }
  free() { for (const t of [this.rt, ...(this.chain || []), this.beamT]) if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } this.rt = this.beamT = null; this.chain = []; }
  setQuality(q) { this.quality = q; this.build(); }
  setSize() { const s = this.r.getDrawingBufferSize(new THREE.Vector2()); if (!this.rt || s.x !== this.w || s.y !== this.h) this.build(); }
  flash(v) { this.flashV = Math.max(this.flashV, v); }
  // a finished little picture from any camera (the photo on a ride). It is drawn once, so it costs one extra frame. Returns a data address
  photo(cam, w = 480, h = 320) {
    if (!this.rt) this.build(); const r = this.r, u = this.mFinal.uniforms, keep = { rtOn: shared.uRtOn.value, scene: u.tScene.value, beams: u.tBeams.value, bloom: u.uBloom.value, px: u.uTexel.value.clone(), asp: u.uAspect.value, flash: u.uFlash.value, let: u.uLetter.value, sh: u.uShaft.value, bl: u.tBloom.value };
    const type = this.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, A = new THREE.WebGLRenderTarget(w, h, { type, samples: this.hdr ? this.samples(4, false) : 0 }), B = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, depthBuffer: false }), black = (this.black = this.black || (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })()); let url = null;
    try {
      cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); shared.uRtOn.value = 0; shared.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); r.setRenderTarget(A); r.clear(); r.render(this.scene, cam); u.tScene.value = A.texture; u.tBeams.value = black; u.tBloom.value = black; u.uBloom.value = 0; u.uTexel.value.set(1 / w, 1 / h); u.uAspect.value = w / h; u.uFlash.value = 0; u.uLetter.value = 0; u.uShaft.value = 0; this.pass(this.mFinal, B);
      const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(B, 0, 0, w, h, px); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(d, 0, 0); url = c.toDataURL('image/jpeg', 0.86);
    } finally { shared.uRtOn.value = keep.rtOn; u.tScene.value = keep.scene; u.tBeams.value = keep.beams; u.tBloom.value = keep.bl; u.uBloom.value = keep.bloom; u.uTexel.value.copy(keep.px); u.uAspect.value = keep.asp; u.uFlash.value = keep.flash; u.uLetter.value = keep.let; u.uShaft.value = keep.sh; r.setRenderTarget(null); A.dispose(); B.dispose(); shared.uCamPos.value.setFromMatrixPosition(this.camera.matrixWorld); }
    return url;
  }
  pass(m, target) { this.r.setRenderTarget(target); this.quad.material = m; this.quad.render(this.r); }
  render(dt, o = {}) {
    if (!this.rt) this.build(); this.camera.updateMatrixWorld(); const r = this.r, u = this.mFinal.uniforms, cam = this.camera, c = this.chain; u.uTime.value = (u.uTime.value + dt) % 1000;
    this.flashV = Math.max(0, this.flashV - dt * 1.8); u.uFlash.value = this.flashV * this.flashV * 1.6; this.water += ((o.underwater ? 1 : 0) - this.water) * Math.min(1, dt * 8); u.uWater.value = this.water < 0.01 ? 0 : this.water; shared.uUnder.value = o.underwater ? 1 : 0;
    this.letter += ((o.letterbox ? 1 : 0) - this.letter) * Math.min(1, dt * 5); if (!o.letterbox && this.letter < 0.02) this.letter = 0; u.uLetter.value = this.letter;
    // eyes get used to the dark, and to bright light, over a second or two
    const want = o.exposure || 1; this.exposure = this.exposure ? this.exposure + (want - this.exposure) * Math.min(1, dt * (want < this.exposure ? 2.2 : 1.1)) : want; u.uExp.value = this.exposure * (o.brightness || 1); u.uNightK.value = o.night || 0;
    // beams straight at the sun, for phones (bigger devices draw real ones)
    let shaft = 0; if (!this.beamT && c.length && o.sunDir && o.sunUp > 0.01 && !o.underwater) { const f = cam.getWorldDirection(this._v).dot(o.sunDir); if (f > 0.15) { const p = this._v.copy(o.sunDir).multiplyScalar(500).add(cam.position).project(cam); u.uSunUV.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); const off = Math.max(Math.abs(p.x), Math.abs(p.y)); shaft = Math.min(1, (f - 0.15) * 2) * (1 - Math.min(1, Math.max(0, off - 0.8) / 0.8)) * o.sunUp; u.uShaftCol.value.copy(shared.uSunCol.value).multiplyScalar(0.4); } } this.shaft += (shaft - this.shaft) * Math.min(1, dt * 4); u.uShaft.value = this.shaft < 0.004 ? 0 : this.shaft;
    shared.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); if (this.tracer && this.tracer.ready) this.tracer.render(this.scene, cam);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, cam);
    if (this.beamT) { const sh = this.sun && this.sun.shadow; if (sh && sh.map && sh.map.depthTexture && r.shadowMap.enabled) { const b = this.mBeams.uniforms; b.uShadow.value = sh.map.depthTexture; b.uShadowM.value.copy(sh.matrix); b.tDepth.value = this.rt.depthTexture; b.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); this.pass(this.mBeams, this.beamT); } }
    if (c.length) {
      let src = this.rt.texture, sw = this.w, sh = this.h; for (let i = 0; i < c.length; i++) { const m = i ? this.mDown : this.mFirst; m.uniforms.tSrc.value = src; m.uniforms.uPx.value.set(1 / sw, 1 / sh); if (!i && this.Q.first > 2) m.uniforms.uPx.value.multiplyScalar(2); this.pass(m, c[i]); src = c[i].texture; sw = c[i].width; sh = c[i].height; }
      const auto = r.autoClear; r.autoClear = false; for (let i = c.length - 1; i > 0; i--) { this.mUp.uniforms.tSrc.value = c[i].texture; this.mUp.uniforms.uPx.value.set(1 / c[i].width, 1 / c[i].height); this.mUp.uniforms.uK.value = 0.9; this.pass(this.mUp, c[i - 1]); } r.autoClear = auto; let sum = 0; for (let i = 0; i < c.length; i++) sum += Math.pow(0.9, i); u.uBloom.value = o.bloom ?? 0.075; u.uNorm.value = 1 / sum; }
    this.pass(this.mFinal, null);
  }
}
