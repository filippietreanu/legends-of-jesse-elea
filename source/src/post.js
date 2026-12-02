import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';

// Cinematic grade (linear HDR, before tone mapping): sun shafts, split toning, vignette,
// subtle chromatic aberration, sharpening, film grain, underwater warp, flashes and letterbox.
function gradeShader(q) {
  const shafts = { low: 0, medium: 14, high: 22, ultra: 30 }[q];
  const fancy = q === 'high' || q === 'ultra' ? 1 : 0;
  return {
    defines: { SHAFTS: shafts, FANCY: fancy },
    uniforms: {
      tDiffuse: { value: null }, uVig: { value: 0.3 }, uSat: { value: 1.1 }, uContrast: { value: 1.05 }, uWater: { value: 0 }, uFlash: { value: 0 }, uTime: { value: 0 },
      uTint: { value: new THREE.Color(1, 1, 1) }, uAspect: { value: 1.7 }, uLetter: { value: 0 }, uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uShaft: { value: 0 },
      uShaftColor: { value: new THREE.Color(1, 0.85, 0.6) }, uTexel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) }, uSharp: { value: 0.18 }, uFlare: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uVig, uSat, uContrast, uWater, uFlash, uTime, uAspect, uLetter, uShaft, uSharp, uFlare; uniform vec3 uTint, uShaftColor; uniform vec2 uSunUV, uTexel; varying vec2 vUv;
      float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        if (uWater > 0.0) uv += vec2(sin(uv.y * 24.0 + uTime * 2.0), cos(uv.x * 20.0 + uTime * 1.7)) * 0.0025 * uWater;
        vec3 c = texture2D(tDiffuse, uv).rgb;
        #if FANCY == 1
          vec2 ca = (uv - 0.5) * 0.0018;
          c.r = mix(c.r, texture2D(tDiffuse, uv + ca).r, 0.85); c.b = mix(c.b, texture2D(tDiffuse, uv - ca).b, 0.85);
          vec3 nb = texture2D(tDiffuse, uv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, uv - vec2(0.0, uTexel.y)).rgb;
          c = max(c + (c * 4.0 - nb) * uSharp, 0.0);
        #endif
        #if SHAFTS > 0
          if (uShaft > 0.001) {
            vec2 dlt = (uSunUV - uv) / float(SHAFTS) * 0.9; vec2 st = uv; float ill = 0.0, dec = 1.0;
            float jit = hash(uv * 731.0 + uTime) * 0.45;
            st += dlt * jit;
            for (int i = 0; i < SHAFTS; i++) { st += dlt; vec3 sm = texture2D(tDiffuse, clamp(st, 0.001, 0.999)).rgb; ill += max(lum(sm) - 1.35, 0.0) * dec; dec *= 0.94; }
            c += uShaftColor * (ill / float(SHAFTS)) * uShaft * 1.1;
          }
        #endif
        #if FANCY == 1
          // subtle lens flare when the sun itself is in view and not hidden behind terrain
          if (uShaft > 0.02 && uFlare > 0.0) {
            float vis = 0.0;
            for (int k = 0; k < 5; k++) { vec2 o = vec2(float(k - 2) * 0.006, float(k % 2) * 0.006 - 0.003); vis += step(1.6, lum(texture2D(tDiffuse, clamp(uSunUV + o, 0.002, 0.998)).rgb)); }
            vis /= 5.0;
            if (vis > 0.0) {
              vec2 axis = vec2(0.5) - uSunUV; vec3 fc = vec3(0.0);
              for (int g = 1; g <= 4; g++) {
                float t = float(g) * 0.55; vec2 gp = uSunUV + axis * t * 1.45; float r = 0.018 + 0.016 * float((g * 7) % 3);
                float dd = length((uv - gp) * vec2(uAspect, 1.0));
                fc += (smoothstep(r, r * 0.55, dd) * 0.1 + smoothstep(r * 1.15, r, dd) * smoothstep(r * 0.8, r, dd) * 0.08) * mix(vec3(1.0, 0.62, 0.32), vec3(0.42, 0.75, 1.0), float(g) / 4.0);
              }
              float sy = abs(uv.y - uSunUV.y), sx = abs(uv.x - uSunUV.x) * uAspect;
              fc += vec3(1.0, 0.86, 0.7) * exp(-sy * 260.0) * exp(-sx * 2.6) * 0.32;
              c += fc * vis * uShaft * uFlare;
            }
          }
        #endif
        float L = lum(c);
        c = mix(vec3(L), c, uSat);
        c = (c - 0.18) * uContrast + 0.18; c = max(c, 0.0);
        c *= mix(vec3(0.93, 0.99, 1.07), vec3(1.06, 1.0, 0.93), smoothstep(0.04, 0.7, L));
        c *= uTint;
        if (uWater > 0.0) c = mix(c, c * vec3(0.25, 0.55, 0.85) + vec3(0.0, 0.03, 0.06), uWater * 0.8);
        vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0); float v = 1.0 - dot(d, d) * uVig * 1.1; c *= clamp(v, 0.0, 1.0);
        #if FANCY == 1
          c += (hash(vUv * 1000.0 + fract(uTime * 13.0)) - 0.5) * 0.012 * (1.0 - min(L, 1.0));
        #endif
        c += vec3(uFlash);
        if (uLetter > 0.0 && (vUv.y < uLetter * 0.11 || vUv.y > 1.0 - uLetter * 0.11)) c = vec3(0.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
  };
}

export class Post {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.flashV = 0; this.quality = 'high'; this.shaft = 0;
    this._v = new THREE.Vector3();
    this.build();
  }
  build() {
    const r = this.r; const size = r.getSize(new THREE.Vector2()); const pr = r.getPixelRatio();
    const q = this.quality; const keep = this.grade ? this.grade.uniforms : null;
    if (this.composer) { this.composer.renderTarget1.dispose(); this.composer.renderTarget2.dispose(); }
    // some mobile GPUs can't render to half-float targets: fall back to 8-bit (bloom then keys off a lower threshold)
    const ext = r.extensions; const hdr = !!(ext && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'))); this.hdr = hdr;
    const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: q === 'high' || q === 'ultra' ? 4 : 0 });
    this.composer = new EffectComposer(r, rt);
    this.composer.setPixelRatio(pr); this.composer.setSize(size.x, size.y);
    this.renderPass = new RenderPass(this.scene, this.camera); this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), q === 'medium' ? 0.4 : 0.48, 0.55, hdr ? 1.22 : 0.9);
    if (q !== 'low') this.composer.addPass(this.bloom);
    this.grade = new ShaderPass(gradeShader(q)); this.composer.addPass(this.grade);
    if (keep) for (const k of ['uLetter', 'uTime']) this.grade.uniforms[k].value = keep[k].value;
    this.composer.addPass(new OutputPass());
    if (q === 'medium') this.composer.addPass(new FXAAPass());
    this.setSize(size.x, size.y);
  }
  setQuality(q) { this.quality = q; this.build(); }
  setSize(w, h) {
    this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h);
    const u = this.grade.uniforms; u.uAspect.value = w / h; const pr = this.r.getPixelRatio(); u.uTexel.value.set(1 / (w * pr), 1 / (h * pr));
    u.uSharp.value = pr < 0.95 ? 0.32 : 0.16;
  }
  flash(v) { this.flashV = Math.max(this.flashV, v); }
  render(dt, o = {}) {
    const u = this.grade.uniforms; u.uTime.value += dt;
    this.flashV = Math.max(0, this.flashV - dt * 1.8); u.uFlash.value = this.flashV * this.flashV;
    u.uWater.value += ((o.underwater ? 1 : 0) - u.uWater.value) * Math.min(1, dt * 8);
    u.uLetter.value += ((o.letterbox ? 1 : 0) - u.uLetter.value) * Math.min(1, dt * 5); if (!o.letterbox && u.uLetter.value < 0.02) u.uLetter.value = 0;
    if (o.night !== undefined) { u.uSat.value = 1.1 - o.night * 0.16; u.uTint.value.setRGB(1 - o.night * 0.06, 1 - o.night * 0.03, 1 + o.night * 0.08); }
    // sun shafts: project the sun into screen space and fade when it is behind or off screen
    let shaft = 0;
    if (o.sunDir && o.sunUp > 0.01 && !o.underwater) {
      const cam = this.camera; const camDir = cam.getWorldDirection(this._v); const facing = camDir.dot(o.sunDir);
      if (facing > 0.1) {
        const p = this._v.copy(o.sunDir).multiplyScalar(500).add(cam.position).project(cam);
        u.uSunUV.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
        const off = Math.max(Math.abs(p.x), Math.abs(p.y));
        shaft = Math.min(1, (facing - 0.1) * 2.5) * (1 - Math.min(1, Math.max(0, off - 0.9) / 0.9)) * o.sunUp;
        if (o.sunColor) u.uShaftColor.value.copy(o.sunColor);
      }
    }
    this.shaft += (shaft - this.shaft) * Math.min(1, dt * 4); u.uShaft.value = this.shaft;
    this.composer.render(dt);
  }
}
