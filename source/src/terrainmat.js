// The look of the blocks: calm pixel textures, physically based light (how rough, how shiny, how metallic each block is), soft sun
// shadows near and far, daylight and lamp light in every corner, leaves that glow against the sun, wet stone after rain, and light
// ripples on everything under water. TIER: 0 low, 1 medium, 2 high, 3 ray traced.
import * as THREE from 'three';
import { shared, attach, LOOK } from './look.js';

const SWAY = /* glsl */`{ float s = aInfo.x; float ph = uTime * 1.6 + worldPosition.x * 0.37 + worldPosition.z * 0.29; float sw = sin(ph) * 0.65 + sin(ph * 2.31 + worldPosition.y * 0.7) * 0.35; worldPosition.x += sw * 0.075 * s * uWind; worldPosition.z += cos(ph * 0.87 + 1.3) * 0.06 * s * uWind; }`;
const VERT = /* glsl */`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 aTint; attribute vec4 aInfo; attribute vec4 aLight; uniform float uTime, uWind;
#ifdef COVER
uniform float uCover; uniform vec3 uFoot;
#endif
varying vec3 vTint, vWPos, vNor; varying vec4 vLit; varying vec2 vTUv; varying vec4 vMisc;
void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  #ifdef COVER
  { float s = aInfo.x * 0.62; vec2 away = worldPosition.xz - uFoot.xz; float dd = length(away), st = smoothstep(0.85, 0.15, dd) * step(abs(uFoot.y - worldPosition.y), 1.3) * s; worldPosition.xz += away / max(dd, 0.05) * st * 0.75; worldPosition.y -= st * 0.55; worldPosition.y -= s * smoothstep(uCover * 0.62, uCover, length(worldPosition.xz - cameraPosition.xz)) + 0.02 * smoothstep(uCover * 0.8, uCover, length(worldPosition.xz - cameraPosition.xz)); }
  #endif
  #ifdef CUT
  ${SWAY}
  #endif
  vWPos = worldPosition.xyz; vNor = normal; vTUv = uv; vTint = aTint.rgb; vLit = aLight; 
  #ifdef CUT
  vMisc = vec4(aTint.a, aInfo.y, floor(aInfo.z * 255.0 + 0.5), aInfo.w);
  #else
  vMisc = vec4(aTint.a, aInfo.y, floor(aInfo.z * 255.0 + 0.5) + 256.0 * floor(aInfo.x * 255.0 + 0.5), aInfo.w);
  #endif
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  vDirectionalShadowCoord[0] = directionalShadowMatrix[0] * (worldPosition + vec4(normal * 0.1, 0.0));
  #endif
}`;
// what a mirror sees (medium and high): the ray is followed over the shape of the island
export const MIRROR = /* glsl */`
#if TIER == 1 || TIER == 2
#if TIER == 2
#define RS 26
#else
#define RS 13
#endif
// the shore mirrored in the water: follow the mirrored ray over the shape of the island
vec4 mirror(vec3 p, vec3 r) {
  float t = 0.35 + ign(gl_FragCoord.xy) * 0.2, last = 0.0; for (int i = 0; i < RS; i++) { vec3 q = p + r * t; if (q.y > 96.0 || q.x < 0.0 || q.z < 0.0 || q.x > WSIZE.x || q.z > WSIZE.z) break; float g = texture2D(uHeightTex, q.xz / WSIZE.xz).r * 255.0;
    if (q.y < g - 0.2) { float a = last, b = t; for (int k = 0; k < 4; k++) { float m = 0.5 * (a + b); vec3 w = p + r * m; if (w.y < texture2D(uHeightTex, w.xz / WSIZE.xz).r * 255.0 - 0.2) b = m; else a = m; } q = p + r * b; vec3 c = texture2D(uTopTex, q.xz / WSIZE.xz).rgb; vec3 s = uSunCol * (0.2 + 0.45 * max(dot(-r, uSunDir), 0.0)) * cloudSun(q) + uIrrSide * 0.85; return vec4(mix(c * s, skyAt(r), 1.0 - exp(-b * uHaze)), 1.0 - smoothstep(uFogFar * 0.55, uFogFar * 0.8, b)); }
    last = t; t = t * 1.2 + 0.35; } return vec4(0.0);
}
#endif
`;
export const NEAR_SUN = /* glsl */`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
// soft, clean shadows close by (a tent filter, so no grain): x = how much sun gets here, y = how sure we are (0 at the edge of the map)
vec2 nearSun(vec4 sc) {
  vec3 c = sc.xyz / sc.w; vec2 e2 = abs(c.xy * 2.0 - 1.0); float e = max(e2.x, e2.y); if (e >= 1.0 || c.z > 1.0) return vec2(1.0, 0.0); float z = c.z - 0.00022; vec2 size = directionalLightShadows[0].shadowMapSize, px = 1.0 / size, uv = c.xy * size, base = floor(uv + 0.5); vec2 f = uv + 0.5 - base; base = (base - 0.5) * px; float s;
  #define TAP(U, V) texture(directionalShadowMap[0], vec3(base + vec2(U, V) * px, z))
  #if TIER >= 2
  vec2 w0 = 4.0 - 3.0 * f, w2 = 1.0 + 3.0 * f, o0 = (3.0 - 2.0 * f) / w0 - 2.0, o1 = (3.0 + f) / 7.0, o2 = f / w2 + 2.0;
  s = (w0.x * TAP(o0.x, o0.y) + 7.0 * TAP(o1.x, o0.y) + w2.x * TAP(o2.x, o0.y)) * w0.y + (w0.x * TAP(o0.x, o1.y) + 7.0 * TAP(o1.x, o1.y) + w2.x * TAP(o2.x, o1.y)) * 7.0 + (w0.x * TAP(o0.x, o2.y) + 7.0 * TAP(o1.x, o2.y) + w2.x * TAP(o2.x, o2.y)) * w2.y; s /= 144.0;
  #else
  vec2 w0 = 3.0 - 2.0 * f, w1 = 1.0 + 2.0 * f, o0 = (2.0 - f) / w0 - 1.0, o1 = f / w1 + 1.0; s = (w0.x * TAP(o0.x, o0.y) + w1.x * TAP(o1.x, o0.y)) * w0.y + (w0.x * TAP(o0.x, o1.y) + w1.x * TAP(o1.x, o1.y)) * w1.y; s /= 16.0;
  #endif
  return vec2(s, 1.0 - smoothstep(0.86, 1.0, e));
}
#endif
`;
const FRAG = /* glsl */`
#include <common>
#include <shadowmap_pars_fragment>
${LOOK}
${MIRROR}
${NEAR_SUN}
uniform sampler2DArray uAtlas, uNormAtlas; uniform float uEmit;
varying vec3 vTint, vWPos, vNor; varying vec4 vLit; varying vec2 vTUv; varying vec4 vMisc;
// light ripples on the sea bed
float ripples(vec2 p) { p *= 0.9; vec2 i = p; float c = 1.0, t = uTime * 0.55; for (int n = 0; n < 3; n++) { float k = t * (1.0 - 3.5 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + k) / 0.045), p.y / (cos(i.y + k) / 0.045))); } c = 1.17 - pow(c / 3.0, 1.4); return clamp(pow(abs(c), 7.0), 0.0, 1.6); }
void main() {
  float layer = floor(vMisc.z + 0.5), turned = floor(layer / 256.0); layer -= turned * 256.0; float edges = floor(turned * 0.25); turned -= edges * 4.0; float bend = floor(edges / 16.0); edges -= bend * 16.0; vec3 N = normalize(vNor), V = normalize(cameraPosition - vWPos), alb; float lava = 0.0;
  #ifdef LAVA_LAYER
  lava = 1.0 - step(0.5, abs(layer - float(LAVA_LAYER)));
  #endif
  vec4 tx; if (lava > 0.5) { vec2 lu = vWPos.xz * 0.3 + vWPos.y * 0.1 + vec2(uTime * 0.045, uTime * 0.028); tx = textureGrad(uAtlas, vec3(fract(lu), layer), dFdx(lu), dFdy(lu)); } else tx = texture(uAtlas, vec3(vTUv, layer));
  float alpha = 1.0, glow;
  #ifdef CUT
    #ifdef SOFT_EDGE
    alpha = clamp((tx.a - 0.5) / max(fwidth(tx.a), 0.0001) + 0.5, 0.0, 1.0); if (alpha < 0.02) discard;
    #else
    if (tx.a < 0.5) discard;
    #endif
    bool twig = vMisc.w > 0.41 && vMisc.w < 0.47; if (twig) { vec2 q = vTUv * 2.0 - 1.0; if (dot(q, q) + (0.5 - dot(tx.rgb, vec3(0.3, 0.5, 0.2)) * 1.6) * 0.85 > 0.86) discard; }
    glow = step(0.9, tx.a) * vMisc.y; alb = tx.rgb * clamp(vTint, 0.0, 1.0);
  #else
    float tm = vMisc.y > 0.0 ? 0.0 : tx.a; glow = vMisc.y > 0.0 ? tx.a * vMisc.y : 0.0; alb = tx.rgb * mix(vec3(1.0), clamp(vTint, 0.0, 1.0), tm);
  #endif
  float smoothK = 0.0, metal = 0.0, pud = 0.0; vec3 G = N;
  #if TIER >= 1
    vec4 nm = lava > 0.5 ? vec4(0.5, 0.5, 0.0, 0.45) : texture(uNormAtlas, vec3(vTUv, layer)); smoothK = nm.a; metal = nm.b;
    #ifndef CUT
    { vec3 T = abs(G.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(G.z, 0.0, -G.x)), Bt = cross(G, T); vec2 m = nm.xy * 2.0 - 1.0; m = turned < 0.5 ? m : turned < 1.5 ? vec2(m.y, -m.x) : turned < 2.5 ? -m : vec2(-m.y, m.x); m *= (1.0 - smoothstep(26.0, 60.0, length(vWPos - cameraPosition))); N = normalize(T * m.x + Bt * m.y + G * sqrt(max(0.0, 1.0 - dot(m, m)))); }
    #endif
  #endif
  #ifndef CUT
  if (edges > 0.5) { // where a block ends in the open its edge is a little round: light catches it, and it is worn a bit paler
    vec2 fu = turned < 0.5 ? vTUv : turned < 1.5 ? vec2(vTUv.y, 1.0 - vTUv.x) : turned < 2.5 ? 1.0 - vTUv : vec2(1.0 - vTUv.y, vTUv.x); vec4 on = vec4(mod(edges, 2.0), mod(floor(edges * 0.5), 2.0), mod(floor(edges * 0.25), 2.0), floor(edges * 0.125)); float wd = bend < 0.5 ? 0.075 : bend < 1.5 ? 0.34 : 0.16, near = 1.0 - smoothstep(18.0, 46.0, length(vWPos - cameraPosition));
    vec4 e = on * smoothstep(vec4(1.0 - wd), vec4(1.0), vec4(fu.x, 1.0 - fu.x, fu.y, 1.0 - fu.y)); vec2 b = vec2(e.x - e.y, e.z - e.w) * near; vec3 T = abs(G.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(G.z, 0.0, -G.x)), Bt = cross(G, T); N = normalize(N + (T * b.x + Bt * b.y) * (bend > 0.5 && bend < 1.5 ? 1.25 : 0.95)); alb *= 1.0 + (bend > 0.5 ? 0.05 : 0.16) * max(max(e.x, e.y), max(e.z, e.w)) * near * (1.0 - metal);
  }
  #endif
  float sky = vLit.x, ao = clamp(vMisc.x, 0.0, 1.0), open = smoothstep(0.92, 1.0, sky), up = smoothstep(0.4, 0.9, G.y);
  // big soft patches so that fields and beaches don't look tiled
  alb *= 0.95 + 0.1 * vnoise(vWPos.xz * 0.06 + vWPos.y * 0.03);
  #if TIER >= 1
  if (uWet > 0.01) { float w = uWet * open * (0.45 + 0.55 * up); pud = up * smoothstep(0.46, 0.66, vnoise(vWPos.xz * 0.31) * 0.75 + vnoise(vWPos.xz * 1.1) * 0.25) * uWet * open; alb *= 1.0 - 0.36 * w * (1.0 - metal); smoothK = mix(smoothK, 0.72, w * 0.7); smoothK = mix(smoothK, 0.97, pud); N = normalize(mix(N, G, pud)); if (pud > 0.2) { vec2 rp = vWPos.xz * 7.0; N = normalize(N + vec3(sin(rp.x + uTime * 5.0) * 0.02, 0.0, cos(rp.y * 1.1 - uTime * 6.0) * 0.02) * pud); } }
  #endif
  if (uSnowK > 0.01) alb = mix(alb, vec3(0.82, 0.87, 0.95), uSnowK * open * up * smoothstep(0.35, 0.75, vnoise(vWPos.xz * 0.6) + uSnowK * 0.5));
  // ---- sun or moon
  #ifdef CUT
  bool plant = !twig && G.y > 0.9 && abs(dFdx(vWPos.y)) + abs(dFdy(vWPos.y)) > 0.0001; float inner = plant || twig || gl_FrontFacing ? 1.0 : 0.32; // (looking into a tree, it is dark between the leaves)
  float ndl = plant ? 0.62 + 0.3 * uSunDir.y : max(dot(N, uSunDir), 0.0);
  #else
  float ndl = max(dot(N, uSunDir), 0.0);
  #endif
  float sun = 0.0; vec3 amb, lamps;
  #if TIER == 3
  if (uRtOn > 0.5) {
    Rt rt = rtLight(vWPos, G); sun = rt.sun; amb = rt.gi * mix(1.0, ao, 0.25); lamps = lvl3(vLit.yzw) * uLampK * mix(ao, 1.0, 0.25); lamps = mix(rt.lamp + lamps * 0.32, lamps, smoothstep(15.0, 24.0, length(vWPos - cameraPosition)));
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    vec2 q = nearSun(vDirectionalShadowCoord[0]); sun *= mix(1.0, q.x, q.y);
    #endif
  } else
  #endif
  {
    if (dot(G, uSunDir) > 0.0 || ndl > 0.0) {
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      vec2 q = nearSun(vDirectionalShadowCoord[0]); sun = q.x; if (q.y < 1.0) sun = mix(farSun(vWPos, G), q.x, q.y);
      #else
      sun = farSun(vWPos, G);
      #endif
    }
    amb = skyIrr(N) * lvl(sky) * ao; lamps = lvl3(vLit.yzw) * uLampK * mix(ao, 1.0, 0.25);
  }
  sun *= cloudSun(vWPos); vec3 direct = uSunCol * sun; vec3 dyn = dynLight(vWPos, N);
  float under = vMisc.w; vec3 thru = vec3(1.0);
  if (under > 0.5) { float dep = max(SEA_Y - vWPos.y, 0.0); thru = exp(-dep * vec3(0.30, 0.085, 0.06)); direct *= thru; amb *= thru * 0.9;
    #if TIER >= 1
    direct *= 0.5 + 1.7 * ripples(vWPos.xz + uSunDir.xz * dep * 0.6) * exp(-dep * 0.1);
    #endif
  }
  vec3 diff = alb * (1.0 - metal); vec3 c = diff * (direct * ndl * mix(1.0, ao, 0.35) + amb + lamps + uAmbMin * ao + dyn);
  #ifdef CUT
  { float bl = pow(max(dot(-V, uSunDir), 0.0), 4.0); c += diff * vec3(1.05, 1.0, 0.55) * direct * (0.10 + 0.6 * bl) * step(vMisc.y, 0.001); c *= inner; }
  #endif
  // ---- shine
  #if TIER >= 1
  if (smoothK > 0.05) {
    vec3 F0 = mix(vec3(0.04), alb, metal); float rough = 1.0 - smoothK, a = max(rough * rough, 0.003); vec3 Hf = normalize(uSunDir + V); float nh = max(dot(N, Hf), 0.0), nv = max(dot(N, V), 0.02), vh = max(dot(V, Hf), 0.0); float d = nh * nh * (a * a - 1.0) + 1.0, D = a * a / (3.14159 * d * d); vec3 F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0);
    c += direct * ndl * min(D * 0.25 / max(ndl * nv * 2.0 + 0.1, 0.1), 2.0 + 40.0 * smoothK * smoothK * smoothK) * F;
    vec3 Fe = F0 + (max(vec3(smoothK), F0) - F0) * pow(1.0 - nv, 5.0); Fe = max(Fe, vec3(0.15 * pud)); vec3 R = reflect(-V, N); vec3 env = mix(uIrrDown * 0.8, skyAt(R), smoothstep(-0.12, 0.12, R.y)) * lvl(sky) + lvl3(vLit.yzw) * uLampK * 0.5; float k = smoothK * smoothK;
    #if TIER == 2
    if (pud > 0.25) { R.y = abs(R.y) + 0.01; vec4 h = mirror(vWPos + vec3(0.0, 0.1, 0.0), normalize(R)); env = mix(env, h.rgb, h.a * smoothstep(0.25, 0.6, pud)); }
    #endif
    #if TIER == 3
    if (uRtOn > 0.5 && smoothK > 0.4) { vec2 uv = gl_FragCoord.xy * uRtScale; vec4 rr = texture2D(uRtR, uv + (N.xz - G.xz) * 0.02); env = mix(env, rr.rgb, rr.a * smoothstep(0.4, 0.55, smoothK)); }
    #endif
    c += env * Fe * k * mix(0.55, 1.0, metal) * mix(ao, 1.0, 0.3);
  }
  #endif
  #ifndef CUT
  // windows that light up when it gets dark: red in the castle, warm and yellow in the village
  if (vMisc.w > 0.1 && vMisc.w < 0.45) {
    bool castle = vMisc.w < 0.3; // from the room you see the bright day outside, from the garden the light in the room
    if (vMisc.w > (castle ? 0.255 : 0.372)) c += tx.a * (1.0 - uWinK) * (uSkyHor * 0.95 + uSunCol * 0.14) * (0.62 + alb * 0.9);
    else { float w = tx.a * uWinK, f = 0.9 + 0.1 * sin(uTime * (3.1 + fract(floor(vWPos.x) * 0.37 + floor(vWPos.y) * 0.71 + floor(vWPos.z) * 0.53)) + floor(vWPos.x + vWPos.z)); c += w * f * (castle ? vec3(3.4, 0.36, 0.14) : vec3(3.2, 1.9, 0.72)) * (0.55 + alb * 1.4); }
  }
  #endif
  c += alb * glow * uEmit * (1.0 + lava * (0.12 * sin(uTime * 1.7 + vWPos.x * 0.5 + vWPos.z * 0.3) + 0.25));
  gl_FragColor = vec4(air(c, vWPos, under > 0.5 ? 0.0 : sky), alpha);
}`;

function make(cut, cover) {
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, side: cut ? THREE.DoubleSide : THREE.FrontSide, defines: { TIER: 2 } }); m.uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.lights); attach(m); if (cut) m.defines.CUT = 1; if (cover) m.defines.COVER = 1; m.forceSinglePass = true; m.userData.terrain = true; return m;
}
// tier: 0 low, 1 medium, 2 high, 3 ray traced; soft: leaves and grass get smooth edges (needs a picture with extra samples)
export function setTier(mats, tier, soft) {
  for (const m of [mats.opaque, mats.cutout, mats.water, mats.cover]) { m.defines.TIER = tier; m.defines.FAR_STEPS = [10, 10, 14, 14][tier]; m.needsUpdate = true; } if (soft) mats.cutout.defines.SOFT_EDGE = 1; else delete mats.cutout.defines.SOFT_EDGE; mats.cutout.alphaToCoverage = !!soft;
}
export function terrainMaterials(lava) {
  const opaque = make(false), cutout = make(true); opaque.shadowSide = THREE.FrontSide; if (lava !== undefined) opaque.defines.LAVA_LAYER = lava; const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => {
    for (const k of ['uAtlas', 'uTime', 'uWind']) s.uniforms[k] = shared[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo; varying float vLayer, vTwig; varying vec2 vTUv; uniform float uTime, uWind;').replace('#include <project_vertex>', `vLayer = floor(aInfo.z * 255.0 + 0.5); vTwig = aInfo.w; vTUv = uv; vec4 worldPosition = modelMatrix * vec4(transformed, 1.0); ${SWAY} vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uAtlas; varying float vLayer, vTwig; varying vec2 vTUv;').replace('#include <map_fragment>', 'vec4 lt = texture(uAtlas, vec3(vTUv, vLayer)); if (lt.a < 0.5) discard; if (vTwig > 0.41 && vTwig < 0.47) { vec2 q = vTUv * 2.0 - 1.0; if (dot(q, q) + (0.5 - dot(lt.rgb, vec3(0.3, 0.5, 0.2)) * 1.6) * 0.85 > 0.86) discard; }');
  };
  depth.customProgramCacheKey = () => 'terrain-depth-v3'; return { opaque, cutout, depth, cover: make(true, true) };
}
