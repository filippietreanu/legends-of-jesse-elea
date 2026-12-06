import * as THREE from 'three';
import { shared } from './materials.js';
import { Simplex } from './noise.js';
import { mulberry32, smoothstep, clamp } from './util.js';
import { W, D, SEA } from './world.js';

const _up = new THREE.Vector3(0, 1, 0), _lx = new THREE.Vector3(), _ly = new THREE.Vector3(), _lz = new THREE.Vector3(), _sf = new THREE.Vector3();

const C = (h) => new THREE.Color(h);
const PAL = {
  dayTop: C(0x3a7ee6), dayHor: C(0xb4dcff), dayBot: C(0x7aa0c8),
  nightTop: C(0x040817), nightHor: C(0x101a36), nightBot: C(0x03060d),
  duskTop: C(0x34508f), duskHor: C(0xff8c4a), sunsetGlow: C(0xff6a2a),
};
// Lava Kingdom: a smoky orange sky that glows red on the horizon at night
const LAVA = { top: C(0x5a3022), hor: C(0xffa868), bot: C(0x5a2a1a), nightTop: C(0x12060a), nightHor: C(0x4a140a), cloud: new THREE.Color(0.3, 0.24, 0.22) };
// Runeheim: crisp cold blue days and deep blue nights full of aurora
const NORSE = { top: C(0x2a64cc), hor: C(0xd2ecff), bot: C(0x86aac8), nightTop: C(0x020818), nightHor: C(0x0a2234) };
// Sunsand Egypt: deep blue sky over a warm, hazy golden horizon; starry violet nights
const EGYPT = { top: C(0x2a78e0), hor: C(0xf4dcae), bot: C(0xd8b888), nightTop: C(0x060a22), nightHor: C(0x261c3a) };
// Dino Island: a warm, hazy jungle sky (volcano smoke on the horizon)
const DINO = { top: C(0x3a7ad0), hor: C(0xf0d4a8), bot: C(0x9aa878), nightTop: C(0x050c1a), nightHor: C(0x1c2420) };
const G = 160, CELL = 10, CLOUD_Y = 150;

export class Sky {
  constructor(scene) {
    this.scene = scene; this.time = 0.3; this.dayLength = 900; this.paused = false;
    this.sunDir = new THREE.Vector3(); this.moonDir = new THREE.Vector3();
    this.u = {
      uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }, uSunset: { value: new THREE.Color() },
      uTwilight: { value: 0 }, uSunDir: { value: this.sunDir }, uMoonDir: { value: this.moonDir }, uSunColor: { value: new THREE.Color(1, 0.9, 0.7) },
      uNight: { value: 0 }, uTime: shared.uTime, uSunVis: { value: 1 }, uAurora: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
      fragmentShader: `
        uniform vec3 uTop, uHorizon, uBottom, uSunset, uSunDir, uMoonDir, uSunColor; uniform float uTwilight, uNight, uTime, uSunVis, uAurora;
        varying vec3 vDir;
        float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        void main(){
          vec3 d = normalize(vDir); float h = d.y;
          vec2 dxz = normalize(d.xz + 1e-5); vec2 sxz = normalize(uSunDir.xz + 1e-5);
          float facing = max(dot(dxz, sxz), 0.0);
          vec3 hz = mix(uHorizon, uSunset, uTwilight * (0.25 + 0.75 * facing * facing));
          vec3 col = mix(hz, uTop, pow(clamp(h, 0.0, 1.0), 0.5));
          col = mix(col, uBottom, smoothstep(0.0, -0.3, h));
          float sd = max(dot(d, uSunDir), 0.0);
          col += uSunColor * (pow(sd, 6.0) * 0.18 + pow(sd, 48.0) * 0.5) * uSunVis;
          col += uSunColor * smoothstep(0.9988, 0.9994, sd) * 14.0 * uSunVis;
          float md = dot(d, uMoonDir);
          float moon = smoothstep(0.99935, 0.9996, md);
          col += vec3(0.82, 0.88, 1.0) * moon * 2.6 * uNight;
          col += vec3(0.25, 0.35, 0.6) * pow(max(md, 0.0), 40.0) * 0.35 * uNight;
          if (uNight > 0.01 && h > -0.05) {
            vec3 sp = d * 260.0; vec3 cell = floor(sp); float r = hash(cell);
            if (r > 0.9965) { vec3 f = fract(sp) - 0.5; float dd = length(f); float tw = 0.55 + 0.45 * sin(uTime * (2.0 + r * 3.0) + r * 91.0);
              vec3 sc = mix(vec3(1.0, 0.9, 0.8), vec3(0.75, 0.85, 1.0), fract(r * 37.0));
              col += sc * smoothstep(0.32, 0.0, dd) * tw * uNight * 2.2 * smoothstep(-0.05, 0.25, h); }
            float band = exp(-pow(dot(d, normalize(vec3(0.4, 0.2, 1.0))) * 3.5, 2.0));
            col += vec3(0.08, 0.09, 0.16) * band * uNight * (0.5 + 0.5 * hash(floor(d * 90.0)));
          }
          if (uAurora > 0.0 && uNight > 0.02 && h > 0.0) {
            float wav = sin(d.x * 3.0 + uTime * 0.07) * 0.08 + sin(d.z * 5.0 - uTime * 0.05) * 0.05;
            float aband = exp(-pow((h - 0.36 - wav) * 6.5, 2.0));
            float aband2 = exp(-pow((h - 0.56 + wav * 0.7) * 9.0, 2.0)) * 0.55 * smoothstep(1.0, 1.4, uAurora);
            float curtain = 0.5 + 0.5 * sin(d.x * 38.0 + d.z * 21.0 + uTime * 0.55) * sin(d.x * 11.0 - d.z * 7.0 - uTime * 0.27);
            float rays = 0.65 + 0.35 * sin(d.x * 93.0 + d.z * 61.0 + uTime * 0.8) * sin(d.x * 41.0 - d.z * 77.0 - uTime * 0.6);
            vec3 ac = mix(vec3(0.12, 1.0, 0.5), vec3(0.65, 0.3, 1.0), smoothstep(0.3, 0.62, h + wav * 1.5));
            col += ac * (aband + aband2) * (0.35 + curtain * 0.85) * rays * uAurora * uNight * 0.75;
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -56; sc.right = 56; sc.top = 56; sc.bottom = -56; sc.near = 1; sc.far = 400;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.045; this.sun.shadow.radius = 2;
    scene.add(this.sun); scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbfd9ff, 0x5a4a3a, 1.1); scene.add(this.hemi);
    scene.fog = new THREE.Fog(0xb4dcff, 70, 175);
    this.buildClouds();
    this.buildOcean();
  }
  buildClouds() {
    const n = new Simplex(mulberry32(4242)); const data = new Uint8Array(G * G);
    const cells = [];
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const v = n.fbm2(i * 0.09, j * 0.09, 3) + n.noise2(i * 0.35, j * 0.35) * 0.12;
      if (v > 0.2) { data[j * G + i] = 255; cells.push([i, j, v]); }
    }
    const tex = new THREE.DataTexture(data, G, G, THREE.RedFormat, THREE.UnsignedByteType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    shared.uCloudTex.value = tex; shared.uCloudScale.value = 1 / (G * CELL);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a7080, transparent: true, opacity: 0.92, depthWrite: false });
    // softer, more solid-looking clouds: each block is a little darker underneath and brighter on top
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCy = position.y * 0.5;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCy;').replace('#include <fog_fragment>', 'gl_FragColor.rgb *= mix(0.74, 1.07, smoothstep(-1.0, 1.0, vCy));\n#ifdef USE_FOG\nfloat fogFactor = smoothstep(350.0, 1250.0, vFogDepth);\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);\ngl_FragColor.a *= 1.0 - fogFactor;\n#endif');
    };
    mat.customProgramCacheKey = () => 'clouds-v2';
    this.cloudMat = mat;
    const geo = new THREE.BoxGeometry(CELL, 4, CELL);
    this.cloudGroup = new THREE.Group(); this.scene.add(this.cloudGroup);
    this.cloudOrigin = new THREE.Vector2(W / 2 - (G * CELL) / 2, D / 2 - (G * CELL) / 2);
    const m4 = new THREE.Matrix4();
    const puffs = cells.filter(([, , v]) => v > 0.33);
    for (let copy = 0; copy < 2; copy++) {
      const im = new THREE.InstancedMesh(geo, mat, cells.length);
      cells.forEach(([i, j, v], k) => { const th = 1 + Math.min(1.6, (v - 0.2) * 5); m4.makeScale(1, th, 1); m4.setPosition(i * CELL + CELL / 2 - copy * G * CELL, 0, j * CELL + CELL / 2); im.setMatrixAt(k, m4); });
      im.frustumCulled = false; im.renderOrder = 1; this.cloudGroup.add(im);
      // puffy tops on the thickest parts so the clouds look billowy rather than flat slabs
      const pf = new THREE.InstancedMesh(geo, mat, puffs.length);
      puffs.forEach(([i, j, v], k) => { const th = 1 + Math.min(1.6, (v - 0.2) * 5); const ph = 0.45 + Math.min(0.5, (v - 0.33) * 3); const sc = 0.62 + ((i * 7 + j * 13) % 5) * 0.05; m4.makeScale(sc, ph, sc); m4.setPosition(i * CELL + CELL / 2 - copy * G * CELL + (((i + j) % 3) - 1) * CELL * 0.12, 2 * th + 2 * ph - 0.4, j * CELL + CELL / 2 + (((i * 3 + j) % 3) - 1) * CELL * 0.12); pf.setMatrixAt(k, m4); });
      pf.frustumCulled = false; pf.renderOrder = 1; this.cloudGroup.add(pf);
    }
    this.cloudGroup.position.set(this.cloudOrigin.x, CLOUD_Y, this.cloudOrigin.y);
    this.cloudShift = 0;
  }
  buildOcean() {
    const y = SEA + 0.845, R = 2600; const pos = [], idx = [], tint = [], info = [], nor = [], uv = [];
    const rects = [[-R, -R, W + R, 0], [-R, D, W + R, D + R], [-R, 0, 0, D], [W, 0, W + R, D]];
    for (const [x0, z0, x1, z1] of rects) {
      const b = pos.length / 3;
      for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) { pos.push(x, y, z); nor.push(0, 127, 0); uv.push(0, 0); tint.push(18, 84, 150, 255); info.push(255, 0, 0, 0); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(uv), 2, true)); g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(tint), 4, true));
    g.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(info), 4, true)); g.setIndex(idx);
    this.oceanGeo = g;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 3, R * 3), new THREE.MeshLambertMaterial({ color: 0x8a8060 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, SEA - 16, D / 2); this.scene.add(floor);
  }
  setOceanTint(c) { const g = this.oceanGeo; if (!g) return; const a = g.getAttribute('aTint'); for (let i = 0; i < a.count; i++) a.setXYZW(i, c[0], c[1], c[2], 255); a.needsUpdate = true; }
  attachOcean(waterMat) { const m = new THREE.Mesh(this.oceanGeo, waterMat); m.renderOrder = 2; m.frustumCulled = false; this.scene.add(m); }
  setTheme(t) { this.u.uAurora.value = t === 'xmas' ? 1 : t === 'norse' ? 1.6 : 0; this.xmas = t === 'xmas'; this.lava = t === 'lava'; this.norse = t === 'norse'; this.egypt = t === 'egypt'; this.dino = t === 'dino'; this.setOceanTint(this.egypt ? [24, 124, 160] : [18, 84, 150]); if (this.cloudMat && this.cloudMat.color) this.cloudMat.color.setHex(this.lava ? 0x8a7a76 : 0xffffff); }
  get isNight() { return this.sunDir.y < -0.06; }
  get hour() { return (this.time * 24) % 24; }
  update(dt, focus, camera) {
    if (!this.paused) this.time = (this.time + dt / this.dayLength) % 1;
    const a = (this.time - 0.25) * Math.PI * 2;
    this.sunDir.set(Math.cos(a), Math.sin(a), -0.32).normalize();
    this.moonDir.copy(this.sunDir).negate();
    const e = this.sunDir.y;
    const day = smoothstep(-0.1, 0.25, e), night = 1 - smoothstep(-0.25, -0.02, e), tw = clamp(1 - Math.abs(e - 0.03) / 0.24, 0, 1);
    const u = this.u;
    u.uTop.value.copy(PAL.nightTop).lerp(PAL.dayTop, day).lerp(PAL.duskTop, tw * 0.45);
    u.uHorizon.value.copy(PAL.nightHor).lerp(PAL.dayHor, day);
    u.uBottom.value.copy(PAL.nightBot).lerp(PAL.dayBot, day);
    u.uSunset.value.copy(PAL.duskHor).lerp(PAL.sunsetGlow, 1 - smoothstep(-0.05, 0.15, e));
    if (this.lava) {
      u.uTop.value.lerp(LAVA.top, 0.82 * day).lerp(LAVA.nightTop, 0.6 * night);
      u.uHorizon.value.lerp(LAVA.hor, 0.78 * day).lerp(LAVA.nightHor, 0.75 * night);
      u.uBottom.value.lerp(LAVA.bot, 0.5);
    }
    if (this.norse) {
      u.uTop.value.lerp(NORSE.top, 0.45 * day).lerp(NORSE.nightTop, 0.55 * night);
      u.uHorizon.value.lerp(NORSE.hor, 0.4 * day).lerp(NORSE.nightHor, 0.6 * night);
      u.uBottom.value.lerp(NORSE.bot, 0.4 * day);
    }
    if (this.dino) {
      u.uTop.value.lerp(DINO.top, 0.3 * day).lerp(DINO.nightTop, 0.45 * night);
      u.uHorizon.value.lerp(DINO.hor, 0.5 * day).lerp(DINO.nightHor, 0.5 * night);
      u.uBottom.value.lerp(DINO.bot, 0.4 * day);
    }
    if (this.egypt) {
      u.uTop.value.lerp(EGYPT.top, 0.42 * day).lerp(EGYPT.nightTop, 0.5 * night);
      u.uHorizon.value.lerp(EGYPT.hor, 0.62 * day).lerp(EGYPT.nightHor, 0.5 * night);
      u.uBottom.value.lerp(EGYPT.bot, 0.5 * day);
    }
    u.uTwilight.value = tw * 0.95; u.uNight.value = night; u.uSunVis.value = smoothstep(-0.06, 0.02, e);
    const sunCol = u.uSunColor.value; sunCol.setRGB(1, 0.62 + 0.33 * smoothstep(0, 0.45, e), 0.38 + 0.52 * smoothstep(0.02, 0.5, e));
    if (this.lava) sunCol.setRGB(1, 0.58 + 0.22 * smoothstep(0, 0.45, e), 0.36 + 0.24 * smoothstep(0.02, 0.5, e));
    // lights
    const sunUp = smoothstep(-0.04, 0.16, e);
    const useMoon = e < -0.04;
    const ld = useMoon ? this.moonDir : this.sunDir;
    if (useMoon) { this.sun.color.setRGB(0.62, 0.72, 1.0); this.sun.intensity = 1.2 * night; }
    else { this.sun.color.copy(sunCol); this.sun.intensity = 3.7 * sunUp; }
    this.hemi.color.copy(u.uHorizon.value).lerp(u.uTop.value, 0.4).multiplyScalar(1.0);
    this.hemi.groundColor.setRGB(0.32, 0.27, 0.2).lerp(new THREE.Color(0.03, 0.04, 0.07), night);
    this.hemi.color.lerp(new THREE.Color(0.16, 0.2, 0.36), night * 0.85);
    this.hemi.intensity = 1.35 + 0.6 * day;
    if (this.lava) { this.hemi.groundColor.lerp(new THREE.Color(0.42, 0.16, 0.06), 0.55); this.hemi.color.lerp(new THREE.Color(0.55, 0.3, 0.22), 0.3 + 0.4 * night); }
    // stable shadows: snap the shadow centre to whole shadow-map texels in LIGHT space,
    // so shadow edges stay put instead of crawling while the player walks
    const texel = (this.sun.shadow.camera.right * 2) / this.sun.shadow.mapSize.x;
    const lz = _lz.copy(ld).normalize(), lx = _lx.crossVectors(_up, lz);
    if (lx.lengthSq() > 1e-6) {
      lx.normalize(); const ly = _ly.crossVectors(lz, lx);
      const px = Math.round(focus.dot(lx) / texel) * texel, py = Math.round(focus.dot(ly) / texel) * texel, pz = focus.dot(lz);
      _sf.copy(lx).multiplyScalar(px).addScaledVector(ly, py).addScaledVector(lz, pz);
    } else _sf.set(Math.round(focus.x / texel) * texel, focus.y, Math.round(focus.z / texel) * texel);
    this.sun.target.position.copy(_sf);
    this.sun.position.copy(_sf).addScaledVector(lz, 180);
    this.sun.target.updateMatrixWorld();
    shared.uSunDir.value.copy(ld); shared.uCloudShadow.value = useMoon ? 0 : 0.55 * sunUp;
    shared.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * (useMoon ? 0.25 : 1));
    shared.uMist.value = 0.14 + tw * 0.4 + night * 0.22 + (this.lava ? 0.18 : this.egypt ? 0.07 : this.dino ? 0.1 : 0);
    // fog & sky reflection
    const fog = this.scene.fog; fog.color.copy(u.uHorizon.value).lerp(u.uSunset.value, tw * 0.32);
    shared.uSkyColor.value.copy(fog.color).lerp(u.uTop.value, 0.35);
    // clouds
    this.cloudShift = (this.cloudShift + dt * 1.6) % (G * CELL);
    this.cloudGroup.position.x = this.cloudOrigin.x + this.cloudShift;
    shared.uCloudOffset.value.set(-(this.cloudOrigin.x + this.cloudShift), -this.cloudOrigin.y);
    this.cloudMat.emissive.setRGB(0.25 + 0.2 * day, 0.27 + 0.2 * day, 0.32 + 0.18 * day).lerp(new THREE.Color(0.012, 0.016, 0.035), night).lerp(new THREE.Color(0.55, 0.32, 0.25), tw * 0.5);
    if (this.lava) this.cloudMat.emissive.lerp(LAVA.cloud, 0.6 * day).lerp(new THREE.Color(0.12, 0.03, 0.02), 0.6 * night);
    this.dome.position.copy(camera.position);
    this.night = night;
    return { day, night, tw };
  }
}
