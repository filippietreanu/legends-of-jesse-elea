// The light and the air that everything on screen shares: blocks, water, creatures, people, dragons and rides are all lit by the
// same sun, sky, lamps and bounced light, and fade into the same haze. Blocks carry their light level in every corner; anything
// that moves looks its light up in a small 3D map of the island. three.js's own materials are taught the same rules here.
import * as THREE from 'three';
import { W, D, H, SEA } from './world.js';
import { DIM } from './light.js';

const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), col = (r = 0, g = 0, b = 0) => ({ value: new THREE.Color(r, g, b) }), num = (v = 0) => ({ value: v });
const one = (r, g, b, a) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
const one3 = () => { const t = new THREE.Data3DTexture(new Uint8Array([255, 0, 0, 0]), 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
export const shared = {
  uTime: num(), uWind: num(1), uEmit: num(2.2), uAtlas: num(null), uNormAtlas: num(null),
  uCloudTex: num(one(0, 0, 0, 255)), uCloudOffset: { value: new THREE.Vector2() }, uCloudScale: num(1 / 1600), uCloudShadow: num(0.5), uCloudCut: num(0.6),
  uSunDir: v3(0, 1, 0), uSunCol: col(1, 1, 1), uSunReal: v3(0, 1, 0), uSunGlow: col(), uSkyTop: col(0.2, 0.4, 0.8), uSkyHor: col(0.6, 0.8, 1), uSkyGlow: col(1, 0.5, 0.2), uTwi: num(), uNight: num(), uWinK: num(),
  uIrrUp: col(0.5, 0.6, 0.8), uIrrSide: col(0.4, 0.45, 0.5), uIrrDown: col(0.2, 0.18, 0.14), uAmbMin: col(0.012, 0.014, 0.02), uLampK: num(1.5),
  uFogFar: num(170), uEdge: num(170), uHaze: num(0.0016), uMist: num(0.2), uMistBase: num(SEA), uWet: num(), uSnowK: num(), uBolt: num(), uUnder: num(), uCover: num(24), uFoot: v3(0, -99, 0),
  uHeightTex: num(one(0, 0, 0, 255)), uTopTex: num(one(90, 120, 80, 255)), uLV: num(one3()), uDynN: num(0), uDynPos: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uDynCol: { value: Array.from({ length: 4 }, () => new THREE.Color(0, 0, 0)) },
  uCamPos: v3(), uRtOn: num(0), uRtA: num(one(0, 0, 0, 255)), uRtB: num(one(0, 0, 0, 255)), uRtR: num(one(0, 0, 0, 0)), uRtG: num(one(128, 128, 255, 0)), uRtSize: { value: new THREE.Vector2(1, 1) }, uRtScale: { value: new THREE.Vector2(1, 1) },
  uVox: num(null), uPal: num(null), uWaterDeep: col(0.01, 0.05, 0.09), uWaterShallow: col(0.05, 0.32, 0.36),
};
export const UNI = Object.keys(shared);
export const attach = (s) => { for (const k of UNI) s.uniforms[k] = shared[k]; };

// full-screen passes are drawn with a camera of their own: this gives them the real one
export const REAL_CAMERA = 'uniform vec3 uCamPos;\n#define cameraPosition uCamPos\n';
// ---- shader code shared by everything
export const LOOK = /* glsl */`
#ifndef LOOK_LIB
#define LOOK_LIB
precision highp sampler3D;
precision highp sampler2DArray;
#define WSIZE vec3(${W}.0, ${H}.0, ${D}.0)
#define SEA_Y ${(SEA + 0.875).toFixed(3)}
uniform float uTime, uCloudScale, uCloudShadow, uCloudCut, uTwi, uWinK, uNight, uLampK, uFogFar, uEdge, uHaze, uMist, uMistBase, uWet, uSnowK, uBolt, uUnder, uRtOn;
uniform vec2 uCloudOffset, uRtSize, uRtScale;
uniform vec3 uWaterDeep, uWaterShallow, uSunDir, uSunCol, uSunReal, uSunGlow, uSkyTop, uSkyHor, uSkyGlow, uIrrUp, uIrrSide, uIrrDown, uAmbMin;
uniform sampler2D uCloudTex, uHeightTex, uTopTex, uRtA, uRtB, uRtR, uRtG;
uniform sampler3D uLV;
uniform int uDynN; uniform vec4 uDynPos[4]; uniform vec3 uDynCol[4];
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
// a light level (0 to 1) as brightness: strong near the source, then fading away gently
float lvl(float l) { l = clamp(l, 0.0, 1.0); return l / (4.0 - 3.0 * l); } // (at the very edge of a triangle the graphics chip reaches a little beyond its corners: more than full light would tear holes into the picture)
vec3 lvl3(vec3 l) { return max(exp2((min(l, 1.0) - 1.0) * 4.829) - 0.0352, 0.0) * 1.036; } // each step away from a lamp keeps its colour and takes a fifth of its light
// the colour of the air in a direction, without the sun itself
vec3 skyAt(vec3 d) {
  float h = clamp(d.y, 0.0, 1.0); float face = dot(normalize(d.xz + 1e-4), normalize(uSunReal.xz + 1e-4)) * 0.5 + 0.5; float f3 = face * face * face;
  vec3 hz = mix(uSkyHor, uSkyGlow, uTwi * (0.12 + 0.88 * f3) * exp(-h * 2.2)); vec3 c = mix(hz, uSkyTop, 1.0 - exp(-h * 3.6));
  c += vec3(0.34, 0.13, 0.24) * uTwi * (1.0 - face) * exp(-(h - 0.17) * (h - 0.17) * 70.0) * 0.55;
  float s = max(dot(d, uSunReal), 0.0); c += uSunGlow * (pow(s, 6.0) * 0.16 + pow(s, 48.0) * 0.3); return c + vec3(0.55, 0.6, 0.8) * uBolt * (0.5 + 0.5 * h);
}
// daylight from the whole sky (and light thrown back by the ground) on a surface facing n
vec3 skyIrr(vec3 n) { vec3 c = n.y > 0.0 ? mix(uIrrSide, uIrrUp, n.y) : mix(uIrrSide, uIrrDown, -n.y); vec2 s = normalize(uSunReal.xz + 1e-4); return c + uSkyGlow * uTwi * max(dot(n.xz, s), 0.0) * 0.16 + vec3(0.7, 0.75, 1.0) * uBolt; }
float cloudSun(vec3 p) { vec2 c = (p.xz + uSunDir.xz / max(uSunDir.y, 0.15) * (150.0 - p.y) + uCloudOffset) * uCloudScale; return 1.0 - smoothstep(uCloudCut - 0.02, uCloudCut + 0.07, texture2D(uCloudTex, c).r) * uCloudShadow; }
// sunshine further away than the shadow map reaches: walk towards the sun over the shape of the island
#ifndef FAR_STEPS
#define FAR_STEPS 12
#endif
#if FAR_STEPS < 11
#define FAR_NOISE 0.12
#define FAR_GROW 1.36
#else
#define FAR_NOISE 0.4
#define FAR_GROW 1.3
#endif
#ifndef LOOK_VERT
float farSun(vec3 p, vec3 n) {
  float hl = length(uSunDir.xz); if (hl < 0.03) return 1.0; vec2 dir = uSunDir.xz / hl; float rise = max(uSunDir.y, 0.02) / hl; p += n * 0.35; float lit = 1.0, t = 0.75 + ign(gl_FragCoord.xy) * FAR_NOISE;
  for (int i = 0; i < FAR_STEPS; i++) { float y = p.y + rise * t; if (y > 96.0) break; float g = texture2D(uHeightTex, (p.xz + dir * t) / WSIZE.xz).r * 255.0; lit = min(lit, (y - g + 0.45) / (0.35 + t * 0.045)); if (lit < 0.0) break; t = t * FAR_GROW + 0.6; }
  return smoothstep(0.0, 1.0, lit);
}
#endif
// a few lights that move: a torch in your hand, dragon fire, bangs
vec3 dynLight(vec3 p, vec3 n) {
  vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { if (i >= uDynN) break; vec3 l = uDynPos[i].xyz - p; float d2 = dot(l, l), r = uDynPos[i].w; float k = max(0.0, 1.0 - d2 / (r * r)); if (k <= 0.0) continue; s += uDynCol[i] * (k * k / (1.0 + d2 * 0.22)) * (0.35 + 0.65 * max(dot(n, l) * inversesqrt(d2 + 0.01), 0.0)); } return s;
}
// haze over distance, mist lying in the valleys, and the rim of what is drawn melting into the sky
vec3 air(vec3 c, vec3 wp, float sky) {
  vec3 v = wp - cameraPosition; float dist = length(v);
  if (uUnder > 0.5) { vec3 f = mix(uWaterShallow, uWaterDeep, 0.55) * (uIrrUp * 1.1 + uSunCol * max(uSunDir.y, 0.0) * 0.5 + uAmbMin) * (0.65 + 0.35 * v.y / max(dist, 0.01)); return mix(c * exp(-dist * vec3(0.12, 0.035, 0.022)), f, 1.0 - exp(-dist * 0.055)); } vec3 d = v / max(dist, 0.001); float edge = smoothstep(uEdge * 0.7, uEdge, dist); float haze = 1.0 - exp(-dist * uHaze);
  float k = 0.12, a = exp(-max(cameraPosition.y - uMistBase, 0.0) * k), b = exp(-max(wp.y - uMistBase, 0.0) * k); float dy = wp.y - cameraPosition.y; float dens = abs(dy) < 0.6 ? 0.5 * (a + b) : clamp((a - b) / (dy * k), 0.0, 1.0);
  float mist = 1.0 - exp(-uMist * dens * max(dist - 7.0, 0.0) * 0.014 * (0.75 + 0.5 * vnoise(wp.xz * 0.035 + uTime * 0.04))); float f = (1.0 - (1.0 - haze) * (1.0 - mist)) * (0.12 + 0.88 * sky);
  vec3 fogC = skyAt(normalize(vec3(d.x, max(d.y, 0.0) * 0.4 + 0.02, d.z))); fogC = mix(fogC, vec3(dot(fogC, vec3(0.3, 0.45, 0.25))) * vec3(1.02, 1.05, 1.06), smoothstep(0.9, 2.2, uMist) * 0.92 * (1.0 - uNight) * sqrt(mist)); // thick mist is white, not blue
  c = mix(c, fogC + vec3(0.022, 0.028, 0.05) * uNight * mist * smoothstep(0.5, 1.3, uMist), f);
  return edge > 0.002 ? mix(c, skyAt(normalize(vec3(d.x, max(d.y, 0.02), d.z))), edge) : c; // at the rim a tower melts into the very sky behind it
}
// ray traced light, worked out at half size: pick the neighbours that belong to the same surface
#ifndef LOOK_VERT
struct Rt { vec3 gi; float sun; vec3 lamp; float ao; };
Rt rtLight(vec3 wp, vec3 n) {
  vec2 uv = gl_FragCoord.xy * uRtScale, st = uv * uRtSize - 0.5, b = floor(st), f = st - b; float dist = length(wp - cameraPosition); vec4 A = vec4(0.0), B = vec4(0.0); float w = 0.0;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)); ivec2 q = ivec2(clamp(b + o, vec2(0.0), uRtSize - 1.0)); vec4 g = texelFetch(uRtG, q, 0); float k = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y) + 0.02; k *= pow(max(dot(normalize(g.xyz + vec3(0.0, 1e-5, 0.0)), n), 0.0), 6.0) + 0.002; k *= exp(-abs(g.w - dist) / (0.05 + dist * 0.02)) + 0.0005; A += texelFetch(uRtA, q, 0) * k; B += texelFetch(uRtB, q, 0) * k; w += k; }
  A /= w; B /= w; Rt r; r.gi = A.rgb; r.sun = A.a; r.lamp = B.rgb; r.ao = B.a; return r;
}
#endif
#endif
`;

// ---- teach three.js's own lit materials (creatures, people, boats, props…) the same light and haze
const C = THREE.ShaderChunk; let taught = false;
export function teachMaterials() {
  if (taught) return; taught = true;
  C.lights_pars_begin = C.lights_pars_begin + '\n' + LOOK + `
#ifndef PLAIN_LIGHT
#define LOOK_LIT
vec3 lookPos, lookNor; vec4 lookLV; Rt lookRt; bool lookRtOn;
void lookInit(vec3 viewPos, vec3 n) { lookPos = cameraPosition + (vec4(-viewPos, 0.0) * viewMatrix).xyz; lookNor = normalize((vec4(n, 0.0) * viewMatrix).xyz); lookLV = texture(uLV, (lookPos + lookNor * 0.45 + vec3(0.0, 0.25, 0.0)) / WSIZE); if (lookPos.y > 95.0) lookLV = vec4(1.0, 0.0, 0.0, 0.0); lookRtOn = uRtOn > 0.5; if (lookRtOn) lookRt = rtLight(lookPos, lookNor); }
float lookSun() { if (lookRtOn) return lookRt.sun * cloudSun(lookPos); float s = cloudSun(lookPos); s *= mix(1.0, smoothstep(0.0, 0.45, lookLV.r), 0.85); return s; }
#endif
`;
  const at = 'getDirectionalLightInfo( directionalLight, directLight );'; if (!C.lights_fragment_begin.includes(at)) console.warn('look: three.js changed its lights');
  C.lights_fragment_begin = '#ifdef LOOK_LIT\nlookInit( vViewPosition, normal );\n#endif\n' + C.lights_fragment_begin.replace(at, at + '\n#ifdef LOOK_LIT\n\t\tdirectLight.color *= lookSun();\n#endif');
  C.lights_fragment_end = `
#if defined( RE_IndirectDiffuse ) && defined( LOOK_LIT )
{ vec3 e; vec3 lf = lvl3(lookLV.gba) * uLampK; if (lookRtOn) e = lookRt.gi + mix(lookRt.lamp + lf * 0.32, lf, smoothstep(15.0, 24.0, length(vViewPosition))); else e = skyIrr(lookNor) * lvl(lookLV.r) + lf; irradiance = (e + uAmbMin + dynLight(lookPos, lookNor)) * PI; }
#endif
` + C.lights_fragment_end;
  C.fog_fragment = `#ifdef LOOK_LIT
  gl_FragColor.rgb = air(gl_FragColor.rgb, lookPos, max(lookLV.r, 0.0));
#else
${C.fog_fragment}
#endif`;
  for (const M of [THREE.MeshLambertMaterial, THREE.MeshPhongMaterial, THREE.MeshStandardMaterial]) { M.prototype.onBeforeCompile = function (s) { attach(s); }; M.prototype.customProgramCacheKey = function () { return 'look1'; }; }
}

// ---- textures made from the light of the island ----
// height map (where full daylight ends, for shadows far away and reflections), colours from above, and the 3D light map
const LX = W / 2, LY = H / 2, LZ = D / 2;
export class LightMaps {
  constructor(renderer) {
    this.r = renderer; this.hData = new Uint8Array(W * D); this.hTex = new THREE.DataTexture(this.hData, W, D, THREE.RedFormat, THREE.UnsignedByteType); this.hTex.minFilter = this.hTex.magFilter = THREE.LinearFilter; this.hTex.unpackAlignment = 1; shared.uHeightTex.value = this.hTex;
    this.cData = new Uint8Array(W * D * 4); this.cTex = new THREE.DataTexture(this.cData, W, D, THREE.RGBAFormat, THREE.UnsignedByteType); this.cTex.minFilter = this.cTex.magFilter = THREE.LinearFilter; this.cTex.colorSpace = THREE.SRGBColorSpace; shared.uTopTex.value = this.cTex;
    this.vData = new Uint8Array(LX * LY * LZ * 4); this.vTex = new THREE.Data3DTexture(this.vData, LX, LY, LZ); this.vTex.format = THREE.RGBAFormat; this.vTex.type = THREE.UnsignedByteType; this.vTex.minFilter = this.vTex.magFilter = THREE.LinearFilter; this.vTex.wrapS = this.vTex.wrapT = this.vTex.wrapR = THREE.ClampToEdgeWrapping; this.vTex.unpackAlignment = 1; shared.uLV.value = this.vTex; this.dirtyH = false;
  }
  // light: a LightField; colours: (x, z) → [r, g, b] seen from above
  build(light, world, topColor) {
    this.light = light; this.world = world; this.topColor = topColor; for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) this.column(x, z); this.hTex.needsUpdate = true; this.cTex.needsUpdate = true; this.volume(0, 0, 0, LX - 1, LY - 1, LZ - 1); this.vTex.needsUpdate = true;
  }
  column(x, z) { const o = z * W + x; const t = this.light.top[x * D + z]; this.hData[o] = t; const c = this.topColor(x, z); this.cData[o * 4] = c[0]; this.cData[o * 4 + 1] = c[1]; this.cData[o * 4 + 2] = c[2]; this.cData[o * 4 + 3] = 255; }
  // each point of the 3D map is the average light of the open cells in its 2×2×2 corner; solid ones borrow from a neighbour
  volume(x0, y0, z0, x1, y1, z1) {
    const L = this.light.L, V = this.vData, data = this.world.data, dim = DIM; const solid = [];
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let n = 0, s = 0, r = 0, g = 0, b = 0; for (let k = 0; k < 8; k++) { const i = ((x * 2 + (k & 1)) * D + z * 2 + ((k >> 1) & 1)) * H + y * 2 + (k >> 2); if (dim[data[i]] >= 15) continue; const v = L[i]; n++; s += v & 15; r += (v >> 4) & 15; g += (v >> 8) & 15; b += v >> 12; }
      const o = (z * LX * LY + y * LX + x) * 4; if (n) { const m = 17 / n; V[o] = s * m; V[o + 1] = r * m; V[o + 2] = g * m; V[o + 3] = b * m; } else { V[o] = V[o + 1] = V[o + 2] = V[o + 3] = 0; solid.push(x, y, z); }
    }
    const src = []; for (let q = 0; q < solid.length; q += 3) { const x = solid[q], y = solid[q + 1], z = solid[q + 2]; let n = 0, a = 0, r = 0, g = 0, b = 0; const add = (X, Y, Z) => { if (X < 0 || Y < 0 || Z < 0 || X >= LX || Y >= LY || Z >= LZ) return; const o = (Z * LX * LY + Y * LX + X) * 4; const t = V[o] + V[o + 1] + V[o + 2] + V[o + 3]; if (!t) return; n++; a += V[o]; r += V[o + 1]; g += V[o + 2]; b += V[o + 3]; }; add(x, y + 1, z); add(x - 1, y, z); add(x + 1, y, z); add(x, y, z - 1); add(x, y, z + 1); add(x, y - 1, z); if (n) src.push((z * LX * LY + y * LX + x) * 4, a / n, r / n, g / n, b / n); }
    for (let q = 0; q < src.length; q += 5) { const o = src[q]; V[o] = src[q + 1]; V[o + 1] = src[q + 2]; V[o + 2] = src[q + 3]; V[o + 3] = src[q + 4]; }
  }
  // blocks changed inside this box: refresh just that corner
  change(x0, y0, z0, x1, y1, z1) {
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) this.column(x, z); this.dirtyH = true; const a = [Math.max(0, (x0 >> 1) - 1), Math.max(0, (y0 >> 1) - 1), Math.max(0, (z0 >> 1) - 1), Math.min(LX - 1, (x1 >> 1) + 1), Math.min(LY - 1, (y1 >> 1) + 1), Math.min(LZ - 1, (z1 >> 1) + 1)]; this.volume(...a);
    const gl = this.r.getContext(), p = this.r.properties.get(this.vTex); if (!p.__webglTexture) { this.vTex.needsUpdate = true; return; } const [ax, ay, az, bx, by, bz] = a, sx = bx - ax + 1, sy = by - ay + 1, sz = bz - az + 1; const out = new Uint8Array(sx * sy * sz * 4); let k = 0; for (let z = az; z <= bz; z++) for (let y = ay; y <= by; y++) { const o = (z * LX * LY + y * LX + ax) * 4; out.set(this.vData.subarray(o, o + sx * 4), k); k += sx * 4; }
    this.r.state.activeTexture(gl.TEXTURE0); this.r.state.bindTexture(gl.TEXTURE_3D, p.__webglTexture); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage3D(gl.TEXTURE_3D, 0, ax, ay, az, sx, sy, sz, gl.RGBA, gl.UNSIGNED_BYTE, out); this.r.state.unbindTexture();
  }
  dispose() { this.hTex.dispose(); this.cTex.dispose(); this.vTex.dispose(); }
  flush() { if (this.dirtyH) { this.dirtyH = false; this.hTex.needsUpdate = true; this.cTex.needsUpdate = true; } }
}
