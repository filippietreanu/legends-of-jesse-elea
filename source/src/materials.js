import * as THREE from 'three';

export const shared = {
  uTime: { value: 0 }, uWind: { value: 1 }, uEmit: { value: 2.4 },
  uCloudTex: { value: null }, uCloudOffset: { value: new THREE.Vector2() }, uCloudScale: { value: 1 / 1600 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uCloudShadow: { value: 0.5 },
  uSkyColor: { value: new THREE.Color(0x9ccfff) }, uWaterDeep: { value: new THREE.Color(0x0e3a5e) }, uMist: { value: 0.2 },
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
uniform sampler2DArray uAtlas;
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
  for (const k of ['uTime', 'uWind', 'uEmit', 'uCloudTex', 'uCloudOffset', 'uCloudScale', 'uSunDir', 'uCloudShadow', 'uMist']) shader.uniforms[k] = shared[k];
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + VERT_PARS)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = aTint.rgb; vAO = aTint.a; vEmitV = aInfo.y; vLayer = floor(aInfo.z * 255.0 + 0.5); vTUv = uv;
      ${cutout ? SWAY : ''}
      vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
    .replace('#include <map_fragment>', `
      vec4 texel = texture(uAtlas, vec3(vTUv, vLayer));
      ${cutout ? 'if (texel.a < 0.5) discard; float tintMask = 1.0; float emitMask = step(0.9, texel.a);' : 'float tintMask = vEmitV > 0.0 ? 0.0 : texel.a; float emitMask = vEmitV > 0.0 ? texel.a : 0.0;'}
      vec3 baseCol = texel.rgb * mix(vec3(1.0), vTint, tintMask);
      diffuseColor.rgb *= baseCol * vAO;
    `)
    .replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance += baseCol * emitMask * vEmitV * uEmit;
    `)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec2 cp = (vWPos.xz + uSunDir.xz / max(uSunDir.y, 0.15) * (150.0 - vWPos.y) + uCloudOffset) * uCloudScale;
        float cs = texture2D(uCloudTex, cp).r;
        reflectedLight.directDiffuse *= 1.0 - cs * uCloudShadow;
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
  const opaque = new THREE.MeshLambertMaterial();
  opaque.onBeforeCompile = (s) => patchTerrain(s, false);
  opaque.customProgramCacheKey = () => 'terrain-opaque-v1';
  const cutout = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  cutout.onBeforeCompile = (s) => patchTerrain(s, true);
  cutout.customProgramCacheKey = () => 'terrain-cutout-v1';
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
      .replace('#include <common>', '#include <common>\nattribute vec4 aTint;\nattribute vec4 aInfo;\nvarying vec3 vTint;\nvarying vec3 vWPos2;\nvarying float vTop;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTint = aTint.rgb; vTop = aInfo.x;
        vec3 wq = (modelMatrix * vec4(transformed, 1.0)).xyz;
        transformed.y += (sin(wq.x * 0.9 + uTime * 1.4) * 0.5 + cos(wq.z * 0.8 + uTime * 1.1) * 0.5) * 0.045 * aInfo.x - 0.03 * aInfo.x;
        vWPos2 = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uSkyColor;\nuniform vec3 uWaterDeep;\nuniform float uMist;\nuniform sampler2DArray uAtlas;\nvarying vec3 vTint;\nvarying vec3 vWPos2;\nvarying float vTop;')
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\nfloat fogFactor = smoothstep(fogNear, fogFar, vFogDepth);\nfogFactor = clamp(max(fogFactor, exp(-max(vWPos2.y - 29.5, 0.0) * 0.12) * smoothstep(8.0, 75.0, vFogDepth) * uMist), 0.0, 1.0);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\n#endif')
      .replace('#include <map_fragment>', `
        float wpat = texture(uAtlas, vec3(fract(vWPos2.xz * 0.21 + vec2(uTime * 0.03, uTime * 0.017)), ${'WATER_LAYER'}.0)).r;
        float wpat2 = texture(uAtlas, vec3(fract(vWPos2.zx * 0.13 - vec2(uTime * 0.021, uTime * 0.012)), ${'WATER_LAYER'}.0)).r;
        diffuseColor.rgb *= vTint * (0.75 + 0.35 * wpat * wpat2);`)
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
        outgoingLight = mix(outgoingLight, uSkyColor * 0.9, fres * 0.55 * vTop);
        diffuseColor.a = mix(diffuseColor.a, 1.0, fres * 0.5);
        #include <opaque_fragment>`);
  };
  water.customProgramCacheKey = () => 'terrain-water-v1';
  return { opaque, cutout, depth, water };
}

export function setWaterLayer(material, layer) {
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => { prev(s, r); s.fragmentShader = s.fragmentShader.split('WATER_LAYER').join(String(layer)); };
}
