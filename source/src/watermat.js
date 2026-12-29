// Water: clear in the shallows, dark and blue-green where it is deep, with gentle waves, a real mirror of the shore and the sky,
// a path of light under the sun or the moon, and soft foam where it laps against the land.
import * as THREE from 'three';
import { attach, LOOK } from './look.js';
import { NEAR_SUN } from './terrainmat.js';
import { TRACE } from './trace.js';

const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 aInfo; attribute vec4 aLight; uniform float uTime; varying vec3 vWPos, vNor; varying vec4 vInfo, vLit;
void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0); float open = aInfo.x; worldPosition.y += ((sin(worldPosition.x * 0.9 + uTime * 1.4) + cos(worldPosition.z * 0.8 + uTime * 1.1)) * 0.022 - 0.03) * open; vWPos = worldPosition.xyz; vNor = normal; vInfo = aInfo; vLit = aLight; gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * worldPosition;
  #endif
}`;
const FRAG = /* glsl */`
#include <common>
#include <shadowmap_pars_fragment>
${LOOK}
${NEAR_SUN}
uniform vec3 uWaterDeep, uWaterShallow; varying vec3 vWPos, vNor; varying vec4 vInfo, vLit;
${TRACE}
vec2 slope(vec2 p, float t) { // two rolling swells, cross ripples and a little noise
  vec2 g = vec2(cos(p.x * 0.55 + p.y * 0.21 + t * 0.9), cos(p.y * 0.62 - p.x * 0.17 + t * 0.8)) * 0.045; g += vec2(cos(p.x * 1.7 + t * 1.9), sin(p.y * 1.5 + t * 1.6)) * 0.035; vec2 q = p * 1.3 + vec2(t * 0.35, -t * 0.28); float a = vnoise(q), b = vnoise(q + vec2(0.16, 0.0)), c = vnoise(q + vec2(0.0, 0.16)); g += vec2(b - a, c - a) * 0.42;
  #if TIER >= 1
  q = p * 4.1 - vec2(t * 0.7, t * 0.5); a = vnoise(q); b = vnoise(q + vec2(0.2, 0.0)); c = vnoise(q + vec2(0.0, 0.2)); g += vec2(b - a, c - a) * 0.16;
  #endif
  return g;
}
#if TIER == 1 || TIER == 2
#if TIER == 2
#define RS 26
#else
#define RS 13
#endif
// the shore mirrored in the water: follow the mirrored ray over the shape of the island
vec4 mirror(vec3 p, vec3 r) {
  float t = 0.35 + ign(gl_FragCoord.xy) * 0.5, last = 0.0; for (int i = 0; i < RS; i++) { vec3 q = p + r * t; if (q.y > 96.0 || q.x < 0.0 || q.z < 0.0 || q.x > WSIZE.x || q.z > WSIZE.z) break; float g = texture2D(uHeightTex, q.xz / WSIZE.xz).r * 255.0;
    if (q.y < g - 0.2) { float a = last, b = t; for (int k = 0; k < 4; k++) { float m = 0.5 * (a + b); vec3 w = p + r * m; if (w.y < texture2D(uHeightTex, w.xz / WSIZE.xz).r * 255.0 - 0.2) b = m; else a = m; } q = p + r * b; vec3 c = texture2D(uTopTex, q.xz / WSIZE.xz).rgb; vec3 s = uSunCol * (0.2 + 0.45 * max(dot(-r, uSunDir), 0.0)) * cloudSun(q) + uIrrSide * 0.85; return vec4(mix(c * s, skyAt(r), 1.0 - exp(-b * uHaze)), 1.0 - smoothstep(uFogFar * 0.55, uFogFar * 0.8, b)); }
    last = t; t = t * 1.2 + 0.35; } return vec4(0.0);
}
#endif
void main() {
  vec3 toCam = cameraPosition - vWPos; float dist = length(toCam); vec3 V = toCam / dist, G = normalize(vNor); bool top = vInfo.x > 0.5 && abs(G.y) > 0.5; float below = gl_FrontFacing ? 0.0 : 1.0; vec3 N = G; if (top) { vec2 s = slope(vWPos.xz, uTime) / (1.0 + dist * 0.012); N = normalize(vec3(-s.x, 1.0, -s.y)); } if (below > 0.5) N = -N;
  float sky = vLit.x, light = lvl(sky); float sun = cloudSun(vWPos);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  { vec2 q = nearSun(vDirectionalShadowCoord[0], 3.0); sun *= q.y < 1.0 ? mix(farSun(vWPos, G), q.x, q.y) : q.x; }
  #else
  sun *= farSun(vWPos, G);
  #endif
  vec3 lamps = lvl3(vLit.yzw) * uLampK; float depth = vInfo.y * 16.0, path = depth / max(abs(V.y), 0.3); if (!top) path = max(path, 1.5);
  float clear = exp(-path * 0.23) * 0.94; vec3 lit = uSunCol * sun * 0.42 + uIrrUp * light * 0.75 + lamps * 0.5 + uAmbMin; vec3 body = mix(uWaterShallow, uWaterDeep, 1.0 - exp(-path * 0.16)) * lit;
  float nv = clamp(dot(N, V), 0.0, 1.0); float F = 0.02 + 0.98 * pow(1.0 - nv, 5.0); F = min(F, 0.92); vec3 refl = vec3(0.0);
  if (below < 0.5) {
    vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.004; R = normalize(R); refl = skyAt(R) * mix(0.15, 1.0, light);
    #if TIER == 3
    { vec4 h = mirrorTrace(vWPos + vec3(0.0, 0.02, 0.0), R); refl = mix(refl, h.rgb, h.a); }
    #elif TIER >= 1
    if (sky > 0.3) { vec4 h = mirror(vWPos + vec3(0.0, 0.1, 0.0), R); refl = mix(refl, h.rgb, h.a); }
    #endif
    float s = max(dot(R, uSunDir), 0.0); refl += uSunCol * sun * (pow(s, 900.0) * 26.0 + pow(s, 120.0) * 0.9) * smoothstep(0.0, 0.06, uSunDir.y);
  } else { F = pow(1.0 - nv, 3.0) * 0.8; refl = uWaterDeep * lit * 1.4; clear = 0.62; body = uWaterShallow * lit; }
  // foam at the edges
  float foam = 0.0; if (top && below < 0.5) { float n = vnoise(vWPos.xz * 2.3 + vec2(uTime * 0.25, -uTime * 0.2)) * 0.6 + vnoise(vWPos.xz * 6.0 - uTime * 0.3) * 0.4; float w = vInfo.w + (sin(uTime * 1.1 + vWPos.x * 0.5 + vWPos.z * 0.4) * 0.5 + 0.5) * 0.16 * step(0.02, vInfo.w); foam = smoothstep(0.62, 0.98, w * 0.75 + n * 0.5) * smoothstep(0.1, 0.5, vInfo.w); }
  float keep = clear * (1.0 - F); vec3 c = body * (1.0 - clear) * (1.0 - F) + refl * F; vec3 white = vec3(0.86, 0.93, 0.96) * (uSunCol * sun * 0.7 + uIrrUp * light + lamps + uAmbMin); foam *= 0.8; c = mix(c, white, foam); keep *= 1.0 - foam;
  c = air(c, vWPos, sky) ; float f = 1.0 - exp(-dist * uHaze); keep *= 1.0 - max(smoothstep(uFogFar * 0.7, uFogFar, dist), f); gl_FragColor = vec4(c, 1.0 - keep);
}`;
export function waterMaterial() {
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, transparent: true, side: THREE.DoubleSide, depthWrite: true, defines: { TIER: 2 }, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }); m.uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.lights); attach(m); m.forceSinglePass = true; return m;
}
