// What makes people and things in hands look alive: faces that blink, look about and talk, a body that leans, breathes and lands
// softly, and held items as little solid models instead of flat pictures.
import { armGeo, firstArm, isArmModel, thirdArm } from './drac/armmodels.js';
import * as THREE from 'three';
import { Part, meshPart } from './creatures/voxmodel.js';
import { BLOCKS } from './blocks.js';
import { TEX_DATA } from './textures.js';
import { clamp, damp, rand, hexRgb, srgbToLin } from './util.js';
import { Shape } from './drac/kit.js';
import { shared } from './look.js';
import { lvl, lampPower } from './light.js';
import { W, D, H } from './world.js';

// ---- faces
export class Face {
  constructor(parts) { this.p = parts; this.t = rand(1, 4); this.b = 0; this.lx = 0; this.glance = 0; this.gt = rand(1, 3); this.m = 0; }
  // o: look (−1 to 1, where the eyes go), talk (0 to 1), happy, asleep
  update(dt, o = {}) {
    const { lids, pupils, mouth } = this.p; if (!lids) return; this.t -= dt; if (this.t <= 0) { this.b = 0.15; this.t = Math.random() < 0.2 ? 0.28 : rand(1.8, 5.5); } if (this.b > 0) this.b -= dt;
    this.gt -= dt; if (this.gt <= 0) { this.gt = rand(1.2, 4); this.glance = Math.random() < 0.5 ? 0 : rand(-1, 1); } const want = o.look !== undefined ? clamp(o.look, -1, 1) : this.glance; this.lx = damp(this.lx, want, 14, dt);
    const shut = o.asleep || this.b > 0 ? 1 : o.happy ? 0.42 : 0.001; lids.scale.set(1, shut, 1); if (pupils) { pupils.position.x = pupils.userData.base.x + this.lx * 0.45 / 14; pupils.scale.set(1, 1, 1); }
    if (mouth) { const open = o.talk ? (0.35 + 0.65 * Math.abs(Math.sin(performance.now() * 0.011) * Math.sin(performance.now() * 0.0043 + 1))) * o.talk : o.happy ? 0.55 : 0; this.m = damp(this.m, open, 22, dt); mouth.scale.set(1, Math.max(0.001, this.m), 1); }
  }
}
// ---- walking, running, jumping, falling and swimming, for you and for your friends' figures
// ph: step phase, a: how much they are walking, run / air / swim: 0 to 1, vy: speed up or down, hold: something in the hand
export function poseBody(P, o) {
  const { ph, a, t } = o, run = o.run || 0, k = o.air || 0, w = o.swim || 0, S = Math.sin(ph), up = clamp((o.vy || 0) * 0.1, -0.6, 0.6), br = Math.sin(t * 1.9) * 0.03; const legs = (0.8 + run * 0.25) * a * (1 - k) * (1 - w), arms = (0.7 + run * 0.4) * a * (1 - k) * (1 - w);
  P.legL.rotation.set(S * legs + k * (0.25 + up * 0.5) + w * Math.sin(t * 9) * 0.5, 0, 0); P.legR.rotation.set(-S * legs - k * (0.35 - up * 0.3) - w * Math.sin(t * 9) * 0.5, 0, 0);
  P.armL.rotation.set(-S * arms - k * (0.5 + up * 0.8) + w * (-1.6 + Math.sin(t * 4) * 1.3) + br * (1 - a) - (o.hold ? 0.32 * (1 - k) * (1 - a * 0.5) : 0), 0, -0.05 - run * 0.1 - k * 0.55 - Math.abs(br)); P.armR.rotation.set(S * arms - k * (0.3 + up * 0.6) + w * (-1.6 - Math.sin(t * 4) * 1.3) - br * (1 - a), 0, 0.05 + run * 0.1 + k * 0.45 + Math.abs(br));
  P.torso.position.y = P.torso.userData.base.y + Math.abs(S) * (0.05 + run * 0.03) * a * (1 - k) - (o.crouch ? 0.18 : 0) + Math.sin(t * 1.9) * 0.008 * (1 - a); P.torso.rotation.x = (o.crouch ? 0.35 : a * 0.06 + run * 0.16) + w * 0.95; P.torso.rotation.y = S * 0.1 * a * (1 - w);
  if (o.hang) { const q = Math.sin(t * 1.7) * 0.12; P.armL.rotation.set(-2.75, 0, -0.22); P.armR.rotation.set(-2.75, 0, 0.22); P.legL.rotation.set(-0.35 + q, 0, 0); P.legR.rotation.set(-0.15 - q, 0, 0); P.torso.rotation.x = 0; P.torso.rotation.y = 0; } // under a parachute
}
// ---- how bright it is at a place, for the few things that are drawn without light of their own
export function lightHere(world, x, y, z, out = new THREE.Color()) {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const v = y >= H || x < 0 || z < 0 || x >= W || z >= D ? 15 : y < 0 || !world.light ? 0 : world.light.L[(x * D + z) * H + y]; const s = lvl((v & 15) / 15), S = shared, k = S.uLampK.value;
  out.copy(S.uIrrUp.value).multiplyScalar(s); const up = s > 0.9 ? 0.4 : 0; out.r += S.uSunCol.value.r * up + lampPower((v >> 4) & 15) * k + 0.02; out.g += S.uSunCol.value.g * up + lampPower((v >> 8) & 15) * k + 0.02; out.b += S.uSunCol.value.b * up + lampPower(v >> 12) * k + 0.025; for (let i = 0; i < S.uDynN.value; i++) { const p = S.uDynPos.value[i], c = S.uDynCol.value[i], d2 = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2; const f = Math.max(0, 1 - d2 / (p.w * p.w)); out.r += c.r * f * f / (1 + d2 * 0.22); out.g += c.g * f * f / (1 + d2 * 0.22); out.b += c.b * f * f / (1 + d2 * 0.22); } return out;
}
// ---- things you hold, as small solid models
const cache = new Map(), N = 22;
const TINT = { grass: [112, 150, 54], foliage: [95, 132, 49], birch: [120, 158, 60], pine: [60, 95, 58], autumn: [214, 120, 36] };
function blockGeo(id) {
  const d = BLOCKS[id]; if (!d || d.kind !== 'cube') return null; const t = d.tex, p = new Part('b', { pivot: [4, 4, 4] }), tint = d.tint ? TINT[d.tint] : null; const px = (name, u, v, side) => { const q = TEX_DATA[name]; if (!q) return null; const x = u * 2 + 1, y = v * 2 + 1, i = (y * 16 + x) * 4; if (d.cutout && q[i + 3] < 128) return null; let c = [q[i], q[i + 1], q[i + 2]]; if (tint && (!side || d.tint !== 'grass' || q[i + 3] > 128)) c = c.map((w, k) => (w * tint[k]) / 255); return [(Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2]), d.emissive && (d.cutout ? q[i + 3] > 230 : q[i + 3] > 128) ? d.emissive : 0]; };
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) for (let z = 0; z < 8; z++) { if (x && y && z && x < 7 && y < 7 && z < 7) continue; const c = y === 7 ? px(t.top || t.all, x, 7 - z, false) : y === 0 ? px(t.bottom || t.all, x, z, true) : z === 7 || z === 0 ? px((z === 7 && t.front) || t.side || t.all, x, 7 - y, true) : px(t.side || t.all, z, 7 - y, true); if (c) p.set(x, y, z, c[0], c[1]); }
  return { geo: meshPart(p, 1 / 8), block: true };
}
// orbs and berries are round, so they are not cut out of their picture
const ROUND = {
  orb(S) { ball2(S, [0xff6a58, 0xe01c26, 0x8c0c14]); trim(S, 0xffc84a, 0xffd34a, 0xffe890); }, prism(S) { ball2(S, [0xff6a9a, 0xb0144e, 0x42062a]); trim(S, 0xd8d2ff, 0xf4f0ff, 0xc8a0ff); },
  berry(S) { for (const [x, y, z, r] of [[-0.21, -0.1, 0.02, 0.25], [0.22, -0.06, -0.04, 0.24], [0.02, 0.14, 0.12, 0.25]]) { S.ball(x, y, z, r, 0xff2f68, 0.12, 1, 14); S.ball(x + 0.06, y + 0.12, z + 0.17, 0.045, 0xffc6da, 0.5, 1, 6); } for (const [a, l] of [[0.5, 0.34], [2.5, 0.36], [4.4, 0.3]]) { const c = Math.cos(a), s = Math.sin(a), p = (r, w, y) => [c * r - s * w, y, s * r + c * w]; const A = p(0.02, 0, 0.36), B = p(l * 0.55, 0.11, 0.44), C = p(l, 0, 0.33), D2 = p(l * 0.55, -0.11, 0.44); S.quad(A, B, C, D2, 0x4fae3a); S.quad(D2, C, B, A, 0x3a8a2c); } S.pole([0, 0.3, 0], [0.02, 0.52, 0], 0.025, 0x4a7a2a); },
};
function ball2(S, [hi, mid, low]) { const n0 = S.p.length / 3, c = [hi, mid, low].map((q) => hexRgb(q).map(srgbToLin)); S.ball(0, 0, 0, 0.44, mid, 0, 1, 26); for (let k = n0; k < S.p.length / 3; k++) { const y = S.p[k * 3 + 1] / 0.44, t = y > 0 ? c[0] : c[2], f = Math.abs(y) * (y > 0 ? 0.55 : 1); for (let q = 0; q < 3; q++) S.c[k * 3 + q] = c[1][q] + (t[q] - c[1][q]) * f; } }
function trim(S, seam, star, gem) { S.ring([0, 0, 0], 0.445, 0.035, 0.05, seam, { n: 40 }); S.ball(0, 0.46, 0, 0.06, gem, 0.9, 1.3, 6); for (const s of [1, -1]) { const e = 0.56, P = (x, y) => { const u = [x, Math.sin(e) + y * Math.cos(e), Math.cos(e) - y * Math.sin(e)], l = Math.hypot(...u) || 1; return u.map((v, i) => (v / l) * 0.452 * (i === 1 ? 1 : s)); }, O = P(0, 0); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, b = a + Math.PI / 5, r = k & 1 ? 0.13 : 0.28, q = k & 1 ? 0.28 : 0.13; S.tri(O, P(-Math.cos(a) * r, -Math.sin(a) * r), P(-Math.cos(b) * q, -Math.sin(b) * q), star, 0.3); } } for (const [x, y, z, r] of [[-0.24, 0.3, 0.17, 0.05], [-0.31, 0.2, 0.19, 0.026]]) S.ball(x, y, z, r, 0xffffff, 0.55, 1, 8); /* (a little shine) */ }
export function heldModel(key, url, done) {
  if (cache.has(key)) { done(cache.get(key)); return; } if (ROUND[key]) { const S = new Shape(); ROUND[key](S); const r = { geo: S.geo(), block: false, round: true }; cache.set(key, r); done(r); return; } if (key.startsWith('b:')) { let r = null; try { r = blockGeo(+key.slice(2)); } catch (e) { r = null; } if (r) { cache.set(key, r); done(r); return; } }
  const im = new Image(); im.onload = () => { try {
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, N, N); const q = g.getImageData(0, 0, N, N).data, p = new Part('i', { pivot: [N / 2, N / 2, 0.5] });
    // tools and swords are painted leaning either way: turn them all the same way, handle at the bottom left
    let mx = 0, my = 0, n = 0, cov = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (q[(y * N + x) * 4 + 3] > 130) { mx += x; my += y; n++; } mx /= n || 1; my /= n || 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (q[(y * N + x) * 4 + 3] > 130) cov += (x - mx) * (y - my); const flip = LONG.test(key) && cov > 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + (flip ? N - 1 - x : x)) * 4; if (q[i + 3] < 130) continue; const r = Math.round(q[i] / 6) * 6, gg = Math.round(q[i + 1] / 6) * 6, b = Math.round(q[i + 2] / 6) * 6; p.set(x, N - 1 - y, 0, (Math.min(255, r) << 16) | (Math.min(255, gg) << 8) | Math.min(255, b)); }
    const r = { geo: meshPart(p, 1 / N), block: false }; cache.set(key, r); done(r); } catch (e) { done(null); } }; im.onerror = () => done(null); im.src = url;
}
// one hand's worth: a mesh that changes with what is held. Tools and swords point forwards and up, blocks sit on the palm.
const LONG = /^(sword|pick_|.*staff|trident|dragonfang|fishing|bubble_wand|stick|blaster|flamethrower|rocket_launcher|freeze_ray|.*sword|.*hammer|flail|halberd|crossbow|longbow|longsword|morning_star)/;
export class Held {
  constructor(mat) { this.key = null; this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.visible = false; this.ready = false; this.mesh.rotation.order = 'YXZ'; }
  set(key, url) { if (key === this.key) return; this.key = key; this.ready = false; this.arm = null; this.mesh.visible = false; if (!key || !url) return; if (isArmModel(key)) { this.arm = key; this.v = ''; this.mesh.geometry = armGeo(key); this.block = false; this.long = true; this.ready = true; return; } heldModel(key, url, (r) => { if (this.key !== key || !r) return; this.mesh.geometry = r.geo; this.block = r.block; this.round = !!r.round; this.long = LONG.test(key); this.ready = true; }); }
  get show() { return this.ready; }
  // the longbow bends as you draw it, the flail loses its ball while it whirls, the crossbow loads itself again
  shape(A) { if (!this.arm || !A) return; const k = this.arm, v = k === 'longbow' ? (A.draw > 0.02 ? String(Math.ceil(A.draw * 4) / 4) : '') : k === 'flail' ? (A.ball ? 'out' : '') : k === 'crossbow' ? (A.reload > 0.35 ? 'loose' : '') : A.two ? A.two.shape(k) : ''; if (A.two) this.mesh.material.visible = !A.two.hides(k); if (v !== this.v) { this.v = v; this.mesh.geometry = armGeo(k, v); } }
  first(cam, bob, sw, t, A) { const m = this.mesh; if (m.parent !== cam) cam.add(m); if (this.arm) { firstArm(m, this.arm, bob, sw, t, A); return; } if (m.rotation.order !== 'YXZ') m.rotation.order = 'YXZ'; const sway = Math.sin(t * 1.4) * 0.004; if (this.block) { m.scale.setScalar(0.2); m.position.set(0.38 - sw * 0.16, -0.31 + bob + sway - sw * 0.06, -0.62 - sw * 0.12); m.rotation.set(0.12 - sw * 0.9, 0.72, 0); } else if (this.round) { m.scale.setScalar(0.25); m.position.set(0.36 - sw * 0.24, -0.29 + bob + sway - sw * 0.05, -0.8 - sw * 0.14); m.rotation.set(0.25 - sw * 0.5, -0.32 + sw * 0.35, -0.1); } else { m.scale.setScalar(this.long ? 0.5 : 0.27); m.position.set(0.4 - sw * 0.24, (this.long ? -0.2 : -0.26) + bob + sway - sw * 0.05, (this.long ? -0.72 : -0.6) - sw * 0.12); m.rotation.set(-sw * 0.5, this.long ? 1.95 - sw * 0.25 : -0.5 + sw * 0.35, this.long ? 0.1 - sw * 1.0 : 0.05); } }
  third(arm, A) { const m = this.mesh; if (m.parent !== arm) arm.add(m); if (this.arm) { thirdArm(m, this.arm, A); return; } if (m.rotation.order !== 'YXZ') m.rotation.order = 'YXZ'; if (this.block) { m.scale.setScalar(0.32); m.position.set(0.04, -0.6, 0.19); m.rotation.set(0, 0.6, 0); } else if (this.long) { m.scale.setScalar(0.8); m.position.set(0.1, -0.27, 0.27); m.rotation.set(0, -Math.PI / 2 + 0.7, 0.1); } else { m.scale.setScalar(0.42); m.position.set(0.08, -0.55, 0.2); m.rotation.set(0.1, -0.5, 0); } }
}
void hexRgb;
