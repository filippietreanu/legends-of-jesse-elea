import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 }, uWind: { value: 1 }, uEmit: { value: 2.4 },
  uCloudTex: { value: null }, uCloudOffset: { value: new THREE.Vector2() }, uCloudScale: { value: 1 / 1600 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uCloudShadow: { value: 0.5 },
  uSkyColor: { value: new THREE.Color(0x9ccfff) }, uWaterDeep: { value: new THREE.Color(0x0e3a5e) }, uMist: { value: 0.2 },
  uNormAtlas: { value: null }, uBump: { value: 1 }, uSpec: { value: 0.55 }, uSunCol: { value: new THREE.Color(3, 2.8, 2.5) },
};

const VERT_PARS = /* glsl */`
attribute vec4 aTint;
attribute vec4 aInfo;
varying vec3 vTint;
varying float vAO;
varying float vEmitV;
varying float vLayer;
varying vec2 vTUv;
varying vec3 vWPos;
uniform float uTime;
uniform float uWind;
`;
const SWAY = /* glsl */`
{
  vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float s = aInfo.x;
  float ph = uTime * 1.6 + wp0.x * 0.37 + wp0.z * 0.29;
  float sw = sin(ph) * 0.65 + sin(ph * 2.31 + wp0.y * 0.7) * 0.35;
  transformed.x += sw * 0.075 * s * uWind;
  transformed.z += cos(ph * 0.87 + 1.3) * 0.06 * s * uWind;
}
`;
const FRAG_PARS = /* glsl */`
uniform float uTime;
uniform sampler2DArray uAtlas;
uniform sampler2DArray uNormAtlas;
uniform float uBump;
uniform float uSpec;
uniform vec3 uSunCol;
uniform float uEmit;
uniform sampler2D uCloudTex;
uniform vec2 uCloudOffset;
uniform float uCloudScale;
uniform vec3 uSunDir;
uniform float uCloudShadow;
uniform float uMist;
varying vec3 vTint;
varying float vAO;
varying float vEmitV;
varying float vLayer;
varying vec2 vTUv;
varying vec3 vWPos;
`;

function patchTerrain(shader, cutout) {
  shader.uniforms.uAtlas = shared.uAtlas;
  for (const k of ['uTime', 'uWind', 'uEmit', 'uCloudTex', 'uCloudOffset', 'uCloudScale', 'uSunDir', 'uCloudShadow', 'uMist', 'uNormAtlas', 'uBump', 'uSpec', 'uSunCol']) shader.uniforms[k] = shared[k];
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_PARS)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = aTint.rgb; vAO = aTint.a; vEmitV = aInfo.y; vLayer = floor(aInfo.z * 255.0 + 0.5); vTUv = uv;
      ${cutout ? SWAY : ''}
      vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
    .replace('#include <map_fragment>', `
      float lavaK = 0.0;
      #ifdef LAVA_LAYER
        lavaK = 1.0 - step(0.5, abs(vLayer - float(LAVA_LAYER)));
      #endif
      vec4 texel;
      if (lavaK > 0.5) { vec2 lu = vWPos.xz * 0.3 + vWPos.y * 0.1 + vec2(uTime * 0.045, uTime * 0.028); texel = textureGrad(uAtlas, vec3(fract(lu), vLayer), dFdx(lu), dFdy(lu)); }
      else texel = texture(uAtlas, vec3(vTUv, vLayer));
      ${cutout ? 'if (texel.a < 0.5) discard; float tintMask = 1.0; float emitMask = step(0.9, texel.a);' : 'float tintMask = vEmitV > 0.0 ? 0.0 : texel.a; float emitMask = vEmitV > 0.0 ? texel.a : 0.0;'}
      vec3 baseCol = texel.rgb * mix(vec3(1.0), vTint, tintMask);
      diffuseColor.rgb *= baseCol * vAO;
      #if BUMP == 1
        vec4 nmTex = lavaK > 0.5 ? vec4(0.5, 0.5, 1.0, 0.45) : texture(uNormAtlas, vec3(vTUv, vLayer));
        float gloss = nmTex.a;
      #else
        float gloss = 0.06;
      #endif
    `)
    .replace('#include <specularmap_fragment>', 'float specularStrength = gloss * uSpec * vAO;')
    .replace('#include <normal_fragment_maps>', `
      #if BUMP == 1
      {
        // cotangent frame from screen derivatives: no tangents needed, works for every face orientation
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(vTUv), st1 = dFdy(vTUv);
        vec3 Nn = normal; vec3 q1p = cross(q1, Nn), q0p = cross(Nn, q0);
        vec3 Tt = q1p * st0.x + q0p * st1.x, Bb = q1p * st0.y + q0p * st1.y;
        float det = max(dot(Tt, Tt), dot(Bb, Bb)); float isc = det == 0.0 ? 0.0 : inversesqrt(det);
        float fade = uBump * (1.0 - smoothstep(28.0, 64.0, length(vViewPosition)));
        vec3 mapN = nmTex.xyz * 2.0 - 1.0; mapN.xy *= fade;
        // crossed plant sprites carry an 'up' normal on vertical quads: leave those alone
        if (abs(dot(normalize(cross(q0, q1)), Nn)) > 0.6) normal = normalize(mat3(Tt * isc, Bb * isc, Nn) * mapN);
      }
      #endif`)
    .replace('#include <lights_phong_fragment>', `BlinnPhongMaterial material;
      material.diffuseColor = diffuseColor.rgb;
      material.specularColor = specular;
      material.specularShininess = mix(10.0, 120.0, gloss);
      material.specularStrength = specularStrength;`)
    .replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance += baseCol * emitMask * vEmitV * uEmit * (1.0 + lavaK * (0.12 * sin(uTime * 1.7 + vWPos.x * 0.5 + vWPos.z * 0.3) - 0.1));
    `)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec2 cp = (vWPos.xz + uSunDir.xz / max(uSunDir.y, 0.15) * (150.0 - vWPos.y) + uCloudOffset) * uCloudScale;
        float cs = texture2D(uCloudTex, cp).r;
        reflectedLight.directDiffuse *= 1.0 - cs * uCloudShadow;
        reflectedLight.directSpecular *= 1.0 - cs * uCloudShadow;
        ${cutout ? `// leaves and plants glow when the sun shines through them
        vec3 Vd = normalize(vWPos - cameraPosition); float bl = pow(max(dot(Vd, uSunDir), 0.0), 5.0);
        reflectedLight.directDiffuse += diffuseColor.rgb * uSunCol * bl * 0.5 * (1.0 - cs * uCloudShadow);` : ''}
      }`)
    .replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
        float hfog = exp(-max(vWPos.y - 29.5, 0.0) * 0.12) * smoothstep(8.0, 75.0, vFogDepth) * uMist;
        fogFactor = clamp(max(fogFactor, hfog), 0.0, 1.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
      #endif`);
}

export function createTerrainMaterials(atlas) {
  shared.uAtlas = { value: atlas };
  shared.uNormAtlas.value = atlas.userData.norm || null;
  const opaque = new THREE.MeshPhongMaterial({ specular: 0xffffff, shininess: 40 }); opaque.defines = { BUMP: 1 };
  opaque.onBeforeCompile = (s) => patchTerrain(s, false);
  opaque.customProgramCacheKey = () => 'terrain-opaque-v3-' + opaque.defines.BUMP + '-' + (opaque.defines.LAVA_LAYER ?? 'x');
  const cutout = new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, specular: 0xffffff, shininess: 30 }); cutout.defines = { BUMP: 1 };
  cutout.onBeforeCompile = (s) => patchTerrain(s, true);
  cutout.customProgramCacheKey = () => 'terrain-cutout-v2-' + cutout.defines.BUMP;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.uAtlas = shared.uAtlas; shader.uniforms.uTime = shared.uTime; shader.uniforms.uWind = shared.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aInfo;\nvarying float vLayer;\nvarying vec2 vTUv;\nuniform float uTime;\nuniform float uWind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = floor(aInfo.z * 255.0 + 0.5); vTUv = uv;\n' + SWAY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2DArray uAtlas;\nvarying float vLayer;\nvarying vec2 vTUv;')
      .replace('#include <map_fragment>', 'if (texture(uAtlas, vec3(vTUv, vLayer)).a < 0.5) discard;');
  };
  depth.customProgramCacheKey = () => 'terrain-depth-v1';

  const water = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, shininess: 140, specular: new THREE.Color(0xd8ecff), side: THREE.DoubleSide, depthWrite: true });
  water.onBeforeCompile = (shader) => {
    for (const k of ['uTime', 'uSkyColor', 'uAtlas', 'uWaterDeep', 'uMist']) shader.uniforms[k] = shared[k];
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aTint;\nattribute vec4 aInfo;\nvarying vec3 vTint;\nvarying vec3 vWPos2;\nvarying float vTop;\nvarying float vShore;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTint = aTint.rgb; vTop = aInfo.x; vShore = aInfo.w;
        vec3 wq = (modelMatrix * vec4(transformed, 1.0)).xyz;
        transformed.y += (sin(wq.x * 0.9 + uTime * 1.4) * 0.5 + cos(wq.z * 0.8 + uTime * 1.1) * 0.5) * 0.045 * aInfo.x - 0.03 * aInfo.x;
        vWPos2 = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uSkyColor;\nuniform vec3 uWaterDeep;\nuniform float uMist;\nuniform sampler2DArray uAtlas;\nvarying vec3 vTint;\nvarying vec3 vWPos2;\nvarying float vTop;\nvarying float vShore;')
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\nfloat fogFactor = smoothstep(fogNear, fogFar, vFogDepth);\nfogFactor = clamp(max(fogFactor, exp(-max(vWPos2.y - 29.5, 0.0) * 0.12) * smoothstep(8.0, 75.0, vFogDepth) * uMist), 0.0, 1.0);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif')
      .replace('#include <map_fragment>', `
        float wpat = texture(uAtlas, vec3(fract(vWPos2.xz * 0.21 + vec2(uTime * 0.03, uTime * 0.017)), ${'WATER_LAYER'}.0)).r;
        float wpat2 = texture(uAtlas, vec3(fract(vWPos2.zx * 0.13 - vec2(uTime * 0.021, uTime * 0.012)), ${'WATER_LAYER'}.0)).r;
        diffuseColor.rgb *= vTint * (0.75 + 0.35 * wpat * wpat2);
        // foam lapping at the shoreline
        float foamN = texture(uAtlas, vec3(fract(vWPos2.xz * 0.37 + vec2(uTime * 0.05, -uTime * 0.04)), ${'WATER_LAYER'}.0)).r;
        float foam = smoothstep(0.22, 0.8, vShore + (foamN - 0.5) * 0.7) * vTop;
        foam *= 0.7 + 0.3 * sin(uTime * 1.25 + vWPos2.x * 0.6 + vWPos2.z * 0.45);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.15, 1.18, 1.2), foam * 0.85);
        diffuseColor.a = mix(diffuseColor.a, 0.96, foam);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vTop > 0.5) {
          vec2 p = vWPos2.xz;
          float t = uTime;
          float dx = cos(p.x * 1.7 + t * 1.9) * 0.10 + cos(p.x * 3.1 - p.y * 1.3 + t * 2.7) * 0.06 + sin((p.x + p.y) * 6.0 + t * 3.5) * 0.03;
          float dz = sin(p.y * 1.5 + t * 1.6) * 0.10 + cos(p.y * 2.9 + p.x * 1.1 - t * 2.3) * 0.06 + cos((p.x - p.y) * 5.5 - t * 3.1) * 0.03;
          vec3 nw = normalize(vec3(dx, 1.0, dz));
          normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
          if (!gl_FrontFacing) normal = -normal;
        }`)
      .replace('#include <opaque_fragment>', `
        vec3 vdir = normalize(vViewPosition);
        float fres = pow(1.0 - clamp(abs(dot(vdir, normal)), 0.0, 1.0), 4.0);
        fres *= 1.0 - foam; // foam sits on top of the reflection
        outgoingLight = mix(outgoingLight, uSkyColor * 0.9, fres * 0.55 * vTop);
        // glitter: tiny cells that flash inside the sun's highlight
        vec2 gc = floor(vWPos2.xz * 9.0); float gh = fract(sin(dot(gc, vec2(12.9898, 78.233)) + floor(uTime * 7.0) * 1.7) * 43758.5453);
        outgoingLight += reflectedLight.directSpecular * step(0.965, gh) * 5.0 * vTop;
        diffuseColor.a = mix(diffuseColor.a, 1.0, fres * 0.5);
        #include <opaque_fragment>`);
  };
  water.customProgramCacheKey = () => 'terrain-water-v2';
  return { opaque, cutout, depth, water };
}

// low quality drops the per-pixel bumps (saves a texture fetch and some maths per pixel)
export function setTerrainDetail(mats, on) {
  for (const m of [mats.opaque, mats.cutout]) { const v = on ? 1 : 0; if (m.defines.BUMP !== v) { m.defines.BUMP = v; m.needsUpdate = true; } }
}
export function setWaterLayer(material, layer) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => { prev(s, r); s.fragmentShader = s.fragmentShader.split('WATER_LAYER').join(String(layer)); };
}

// lava flows and glows: tell the opaque terrain shader which atlas layer is lava
export function setLavaLayer(mats, layer) { mats.opaque.defines.LAVA_LAYER = layer; mats.opaque.needsUpdate = true; }
