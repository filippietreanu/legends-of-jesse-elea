// Where the twelve old weapons lie: each on a mossy stone with a thin beam of light over it, so that you can see from afar that something is there.
// Everybody finds their own (dracS.me.war.a). The bag has a page with a riddle for each one that is still missing.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { armGeo } from '../drac/armmodels.js';
import { ITEMS } from '../blocks.js';
import { clamp, damp, hash2, rand } from '../util.js';
import { ARMS2, ARM2_ITEMS, RIDDLES } from './moreitems.js';
import { CAMP, FIELD, LAKE, SHEEPFOLD } from '../drac/plan.js';
import { SUMMIT, TERRACE } from './sites.js';
import { B as BL, IS_SOLID } from '../blocks.js';

const tv = new THREE.Vector3(), blockSolid = (w, x, y, z) => IS_SOLID[w.get(Math.floor(x), Math.floor(y), Math.floor(z))] === 1, wet = (w, x, y, z) => w.get(Math.floor(x), Math.floor(y), Math.floor(z)) === BL.WATER;
// x, z and the height to start looking for a floor from. lie: it rests on the stone instead of standing in it
export function spots(w) {
  const den = w.bearDen || { x: 308, y: 46, z: 134 }, sm = w.smugglers || { x: 138.5, y: 33, z: 137.5 }, cc = w.crystalCave || { x: 220, y: 51, z: 48 }, T = w.treasureIsle || { x: 336, y: 40, z: 352 }, N = (w.war && w.war.nest) || { x: 60.5, z: 216.5, y: 36 };
  return { battle_axe: [CAMP.x + 21.5, CAMP.z - 11.5, 70], lance: [FIELD.x + 0.5, FIELD.z + 0.5, 60], hand_cannon: [TERRACE.x + 2.6, TERRACE.z - 2.4, TERRACE.y + 3, 1], daggers: [184.5, 146.5, 44], throwing_axe: [SHEEPFOLD.x - 8.5, SHEEPFOLD.z - 7.5, 60], scythe: [N.x + 17.5, N.z + 15.5, 60], greatsword: [LAKE.x - LAKE.rx - 3.5, LAKE.z + 5.5, 76], fire_pot: [sm.x - 1.5, sm.z + 0.5, sm.y + 2, 1], mace: [den.x - 0.5, den.z + 0.5, den.y + 2], spear: [SUMMIT.x1 - 2.5, SUMMIT.z0 + 3.5, SUMMIT.y + 6], grapple: [cc.x + 1.5, cc.z + 1.5, cc.y + 4, 1], war_horn: [T.x + 3.5, T.z - 2.5, T.y + 12, 1] };
}
let rockGeo = null; function rock() { if (rockGeo) return rockGeo; const S = new Shape(); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.32 + hash2(k, 1, 3) * 0.22 : 0; S.ball(Math.cos(a) * r, 0.1 + (k ? 0 : 0.12) + hash2(k, 2, 3) * 0.08, Math.sin(a) * r, 0.24 + hash2(k, 3, 3) * 0.16 + (k ? 0 : 0.14), [0x7d7f86, 0x6c6e76, 0x8c8e94][k % 3], 0, 0.8, 7); } for (let k = 0; k < 14; k++) { const a = hash2(k, 5, 7) * 6.28, r = hash2(k, 6, 7) * 0.5; S.ball(Math.cos(a) * r, 0.36 - r * 0.32, Math.sin(a) * r, 0.09 + hash2(k, 7, 7) * 0.06, k & 1 ? 0x4f7f34 : 0x5d8f3c, 0, 0.5, 6); } return (rockGeo = S.geo()); }

// a shaft of light: bright in the middle, nothing at its edge, fading towards the sky
const shaft = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0.3 } }, vertexShader: 'attribute vec3 color; varying vec3 vN, vV; varying float vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vA = color.r; vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 vN, vV; varying float vA; uniform float uK; void main() { float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(1.5, 1.2, 0.55) * e * e * vA * vA * uK, 1.0); }' });
export class Stash {
  constructor(g, me) { this.g = g; this.me = me; this.root = new THREE.Group(); g.scene.add(this.root); this.L = []; this.t = 0; this.mat = (Shape.mat = Shape.mat || new Shape().mesh().material); const S = spots(g.world); this.beamG = new THREE.CylinderGeometry(0.1, 0.34, 16, 10, 1, true).translate(0, 8, 0); { const p = this.beamG.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 - p.getY(i) / 16; c.set([k, k, k], i * 3); } this.beamG.setAttribute('color', new THREE.BufferAttribute(c, 3)); } for (const k of ARMS2) if (!me.a[k]) this.put(k, S[k]); }
  put(k, [x, z, y0, lie]) {
    const g = this.g, w = g.world, B = blockSolid; let y = 0; /* the nearest spot where you can stand next to it (in a cave: with the roof above it) */
    out: for (let r = 0; r < 6; r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const f = w.floorBelow(x + a, y0, z + c, 60); if (!(f > 0) || f > y0 || B(w, x + a, f + 0.5, z + c) || B(w, x + a, f + 1.5, z + c) || wet(w, x + a, f + 0.4, z + c) || (r < 5 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => { const e = w.floorBelow(x + a + i, f + 1.3, z + c + j, 3); return Math.abs(e - f) < 1.2 && !B(w, x + a + i, e + 1.5, z + c + j); }))) continue; x += a; z += c; y = f; break out; } if (!y) y = y0 - 3; const G = new THREE.Group(); G.position.set(x, y, z); const r = new THREE.Mesh(rock(), this.mat); r.castShadow = r.receiveShadow = true; r.rotation.y = hash2(Math.floor(x), Math.floor(z), 4) * 6; G.add(r); const m = new THREE.Mesh(armGeo(k), this.mat); m.castShadow = true; const top = { greatsword: 1.62, lance: 1.35, spear: 1.35, battle_axe: 1.18, scythe: 1.25, mace: 1.02, daggers: 0.82, throwing_axe: 0.72 }[k]; if (lie) { m.position.set(0, k === 'hand_cannon' ? 0.62 : k === 'war_horn' ? 0.86 : k === 'grapple' ? 0.78 : 0.52, 0); if (k === 'grapple') m.rotation.set(0.5, 0, 0.3); if (k === 'hand_cannon') m.rotation.set(-0.35, 0.6, 0); } else { m.position.set(0, top, 0); m.rotation.set(Math.PI + 0.13, 0.5, 0.1); } if (k === 'scythe') { m.rotation.set(0.12, 0.6, 0.22); m.position.y = 1.2; } G.add(m); if (k === 'daggers') { const q = m.clone(); q.position.set(0.24, 0.8, 0.08); q.rotation.set(Math.PI - 0.12, 1.2, -0.28); G.add(q); }
    const b = new THREE.Mesh(this.beamG, shaft()); b.position.y = 0.5; G.add(b); this.root.add(G); this.L.push({ k, x, y, z, G, m, b, y0: m.position.y });
  }
  near(P, r = 2.6) { let best = null, bd = r; for (const s of this.L) { const d = Math.hypot(s.x - P.x, s.z - P.z) + Math.max(0, Math.abs(s.y - P.y) - 1.6); if (d < bd) { bd = d; best = s; } } return best; }
  prompt(P) { const s = this.near(P); return s ? [['E', `Take the ${ARM2_ITEMS[s.k].name}!`]] : []; }
  interact(P) { const s = this.near(P); if (!s) return false; this.take(s); return true; }
  get found() { return ARMS2.filter((k) => this.me.a[k]).length; }
  take(s) {
    const g = this.g, it = ARM2_ITEMS[s.k]; this.me.a[s.k] = 1; this.L.splice(this.L.indexOf(s), 1); this.root.remove(s.G); const n = this.found, at = tv.set(s.x, s.y + 1, s.z); g.inv.add(s.k, 1); if (g.inv.assign) g.inv.assign(s.k); { const i = g.inv.slots.indexOf(s.k); if (i >= 0) g.inv.sel = i; } g.audio.sfx('fanfare'); g.audio.sfx('clang', 1.1); g.player.throwT = 0.5; g.vfx.burst('success', at, 34, { speed: 0.9 }); if (g.lights) g.lights.flash(s.x, s.y + 1.4, s.z, 0xffd070, 7, 16, 0.7); g.addCoins(40); g.ui.badgeCard(s.k, `${it.name}!`, it.desc, `Old weapon ${n} of ${ARMS2.length}. The riddles for the others are in your bag: Journal, Old weapons`); if (n === ARMS2.length && !this.me.all) { this.me.all = 1; setTimeout(() => { g.addCoins(600); g.inv.add('prism', 5); g.inv.add('ruby', 5); g.audio.sfx('evolve'); g.ui.banner('Master of Arms!', 'You found all twelve old weapons of Transylvania! +600 coins, 5 rubies and 5 Prism Orbs', 6000); }, 5600); } if (g.save) g.save();
  }
  update(dt) {
    const g = this.g, P = g.player.pos; this.t += dt; let near = null, nd = 26; for (const s of this.L) { const d = Math.hypot(s.x - P.x, s.z - P.z); s.G.visible = d < 260; s.b.material.uniforms.uK.value = clamp((d - 5) / 9, 0, 1) * (0.34 + (g.sky.isNight ? 0 : 0.2) + Math.sin(this.t * 1.7) * 0.05); s.b.visible = d > 5; if (d > 120) continue; s.b.scale.x = s.b.scale.z = 1 + Math.sin(this.t * 2 + s.x) * 0.14 + Math.min(1.6, d / 60); if (d < nd) { nd = d; near = s; } if (d < 46 && Math.random() < dt * 5) g.vfx.glow.add(s.x + rand(-0.6, 0.6), s.y + rand(0.3, 1.4), s.z + rand(-0.6, 0.6), 0, rand(0.3, 1), 0, rand(0.8, 1.6), rand(0.04, 0.09), 2.6, 2, 0.8, 0, 1); }
    if (near && g.lights) g.lights.setExtra('stash', near.x, near.y + 1.6, near.z, 0xffd890, 2.2 * clamp((26 - nd) / 10, 0, 1), 9); else if (this.lit && g.lights) g.lights.clearExtra('stash'); this.lit = !!near; if (near && nd < 24 && !this.told && !this.me.tipA) { this.told = true; this.me.tipA = 1; g.ui.hint('See that beam of light? Something very old is waiting there!', 6000); }
  }
  clear() { if (this.g.lights) this.g.lights.clearExtra('stash'); this.g.scene.remove(this.root); this.beamG.dispose(); }
}
export const armsList = (me) => ARMS2.map((k) => ({ k, name: ARM2_ITEMS[k].name, got: !!(me && me.a && me.a[k]), hint: RIDDLES[k] }));
void damp; void ITEMS;
