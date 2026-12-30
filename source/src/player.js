import { Cape } from './war/cape.js';
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { Face, Held, poseBody } from './life.js';
import { input, down, hit } from './input.js';
import { B, IS_SOLID, BLOCKS, isLeaves } from './blocks.js';
import { clamp, damp, lerp, angleDiff, shade } from './util.js';
import { W, D, H } from './world.js';

const M = (x, s) => (s < 0 ? x : -x - 1);
// jacket colours players can pick (others see you in yours when playing together)
export const PLAYER_COLORS = [0x2a9d8f, 0xe8403a, 0x3a6ad8, 0xf0b020, 0x9a4ad8, 0xff7ab0, 0x40b850, 0xff8a30];
const DEFAULT_OUTFIT = { skin: 0xf2c8a0, jacket: 0x2a9d8f, jacketD: 0x1f7a70, pants: 0x3a4a5e, boot: 0x6b4a2e, hair: 0x5a3a24, hat: 0xc8a06a, hatD: 0x9a7448, scarf: 0xf08a3a, style: 'explorer', pack: true };
export function humanBuilder(o = {}) {
  const P = Object.assign({}, DEFAULT_OUTFIT, o);
  return (m) => {
    const { skin, jacket, jacketD, pants, boot, hair } = P;
    const torso = m.part('torso', { pivot: [0, 8, 0], anim: { type: 'torso' } });
    const shirt = P.shirt || 0xe8e0c8;
    torso.box(-4, 8, -2, 3, 15, 1, jacket);
    // an open jacket over a shirt, with darker edges, pockets, side seams and a belt with a gold buckle
    torso.paint((x, y, z) => (y === 8 ? 0x5a3e2a : z === 1 && (x === -1 || x === 0) && y > 8 ? shirt : z === 1 && (x === -2 || x === 1) && y > 8 ? jacketD : z === 1 && y === 10 && (x === -4 || x === 3) ? jacketD : (x === -4 || x === 3) && z === -2 && y > 8 ? jacketD : null));
    torso.set(-1, 8, 1, 0xffcf4a).set(0, 8, 1, 0xffcf4a);
    if (P.collar) {
      // a broad Egyptian bead collar: rows of gold, lapis, turquoise and carnelian round the shoulders
      const rows = [0xffd24a, 0x2a5ad8, 0x3ad8c8, 0xffd24a];
      for (let k = 0; k < 4; k++) { const y = 15 - k, hw = 4 - (k >= 2 ? k - 1 : 0); for (let x = -hw; x <= hw - 1; x++) { torso.set(x, y, 1, rows[k], k === 0 ? 0.25 : 0); torso.set(x, y, -2, rows[k]); } torso.set(-4, y, 0, rows[k]).set(3, y, 0, rows[k]).set(-4, y, -1, rows[k]).set(3, y, -1, rows[k]); }
      for (let x = -4; x <= 3; x++) for (let z = -2; z <= 1; z++) torso.set(x, 15, z, rows[0], 0.2);
      for (const x of [-3, -1, 1]) torso.set(x, 11, 1, 0xd8402a);
    } else {
      torso.box(-4, 15, -2, 3, 15, 1, P.scarf); torso.box(-1, 13, 2, 0, 14, 2, P.scarf); torso.set(-1, 12, 2, shade(P.scarf, 0.85));
      torso.set(2, 13, 2, P.pin || 0x4ff0d8, 0.8);
    }
    if (P.trim) { torso.box(-4, 8, -2, 3, 8, 1, P.trim); torso.box(-1, 9, 1, 0, 14, 1, P.trim); }
    if (P.belt) { torso.box(-4, 10, -2, 3, 10, 1, P.belt); torso.box(-1, 10, 1, 0, 10, 1, 0xffd24a, 0.4); }
    if (P.apron) { torso.box(-3, 7, 2, 2, 14, 2, P.apron); }
    if (P.pack) {
      // a backpack with straps over the shoulders, a front pocket with buckles and a rolled-up blanket on top
      torso.box(-3, 9, -5, 2, 14, -3, 0x8a5a34); torso.box(-3, 14, -5, 2, 14, -3, 0x7a4c2a); torso.box(-2, 10, -6, 1, 12, -6, 0x6e4626); torso.set(-2, 12, -6, 0xffcf4a).set(1, 12, -6, 0xffcf4a);
      torso.box(-4, 15, -5, 3, 16, -4, 0x6a8a4a); torso.set(-4, 15, -5, 0x587838).set(3, 16, -4, 0x587838).set(-1, 16, -5, 0x8a5a34).set(0, 16, -5, 0x8a5a34);
      for (const x of [-3, 2]) { torso.box(x, 9, 2, x, 14, 2, 0x6e4626); torso.set(x, 15, 1, 0x6e4626); }
    }
    if (P.cape) { torso.box(-4, 3, -3, 3, 15, -3, P.cape); torso.paint((x, y, z) => (z === -3 && (y === 3 || x === -4 || x === 3) ? (P.capeD || P.cape) : null)); }
    const head = m.part('head', { parent: 'torso', pivot: [0, 16, 0], anim: { type: 'phead' } });
    head.box(-4, 16, -4, 3, 23, 3, skin);
    head.paint((x, y, z) => (z <= -2 || y >= 22 || ((x === -4 || x === 3) && y >= 19 && z <= 1) ? hair : null));
    const hs = P.hairStyle || 'short';
    if (hs === 'long') { head.box(-4, 11, -5, 3, 22, -5, hair); head.box(-5, 12, -4, -5, 22, 0, hair); head.box(4, 12, -4, 4, 22, 0, hair); head.box(-4, 21, 3, 3, 21, 3, hair); }
    if (hs === 'messy') { for (const [x, z] of [[-3, -1], [0, 1], [2, -2], [-1, -3], [1, 2], [-4, 0], [3, 0], [-2, 2]]) head.set(x, 24, z, hair); head.box(-4, 21, 3, 3, 21, 3, hair); head.set(-3, 20, 3, hair).set(1, 20, 3, hair); }
    if (hs === 'bun') head.box(-2, 23, -4, 1, 25, -1, hair);
    if (hs === 'wig') {
      // a straight black bob with a fringe, cut level at the shoulders, with little gold beads at the ends
      head.box(-5, 15, -5, 4, 24, -4, hair); head.box(-5, 15, -3, -5, 24, 1, hair); head.box(4, 15, -3, 4, 24, 1, hair); head.box(-4, 24, -4, 3, 24, 3, hair); head.box(-4, 22, 4, 3, 23, 4, hair); head.set(-5, 23, 2, hair).set(4, 23, 2, hair);
      for (let x = -5; x <= 4; x += 2) head.set(x, 15, -5, 0xffd24a, 0.3); head.set(-5, 15, 1, 0xffd24a, 0.3).set(4, 15, 1, 0xffd24a, 0.3);
    }
    if (hs === 'braids') { head.box(-4, 11, -5, 3, 22, -5, hair); head.box(-5, 15, -4, -5, 22, 0, hair); head.box(4, 15, -4, 4, 22, 0, hair); head.box(-4, 21, 3, 3, 21, 3, hair); for (const sd of [-1, 1]) { for (let y = 9; y <= 18; y++) head.set(M(-5, sd), y, 1 + (y % 2), hair); head.set(M(-5, sd), 8, 1, P.clip || 0xffd24a); } }
    if (hs === 'hero') {
      // swept-up hair with a little quiff at the front and a few lighter strands catching the sun
      const hl = shade(hair, 1.22);
      head.box(-4, 24, -4, 3, 24, 2, hair); head.box(-3, 25, -3, 2, 25, 1, hair); head.box(-4, 22, 4, 1, 24, 4, hair); head.box(-3, 25, 2, 0, 25, 4, hair); head.set(-2, 26, 3, hair).set(-1, 26, 4, hair).set(-3, 26, 2, hair);
      head.box(-4, 21, 4, -3, 21, 4, hair); head.box(-4, 16, -5, 3, 23, -5, hair); head.box(-5, 18, -4, -5, 23, -1, hair); head.box(4, 18, -4, 4, 23, -1, hair);
      for (const [x, y, z] of [[-2, 25, 0], [1, 24, -2], [-1, 26, 4], [-3, 24, 1], [0, 25, 3], [2, 24, 1]]) head.set(x, y, z, hl);
    }
    if (hs === 'spiky') for (const [x, z, h] of [[-3, -2, 3], [0, -1, 4], [2, 1, 3], [-2, 2, 2], [1, -3, 3], [-4, 1, 2], [3, -2, 2]]) head.box(x, 24, z, x, 23 + h, z, hair);
    if (P.clip) head.box(2, 22, 2, 3, 23, 3, P.clip);
    if (P.ears === 'pointy') for (const sd of [-1, 1]) { head.box(M(-5, sd), 19, 0, M(-5, sd), 21, 1, skin); head.set(M(-6, sd), 21, 0, skin).set(M(-6, sd), 22, 0, skin); }
    // the face: eyes with whites and coloured irises, eyebrows, a nose, a smile, rosy cheeks and ears
    const brow = shade(hair, 0.8);
    for (const sd of [-1, 1]) {
      head.box(M(-3, sd), 19, 3, M(-3, sd), 20, 3, 0xf8f6f2); head.box(M(-2, sd), 19, 3, M(-2, sd), 20, 3, 0xf8f6f2);
      head.set(M(-3, sd), 21, 3, brow).set(M(-2, sd), 21, 3, brow); head.set(M(-4, sd), 18, 3, P.cheek || 0xf0a890);
      head.box(M(-5, sd), 18, 0, M(-5, sd), 19, 0, skin); head.set(M(-5, sd), 18, 0, shade(skin, 0.9));
    }
    if (!P.beast) {
      // eyes that look about, eyelids and a mouth: thin plates just in front of the face (life.js moves them)
      const pu = m.part('pupils', { parent: 'head', pivot: [0, 20, 4] }), li = m.part('lids', { parent: 'head', pivot: [0, 21, 4.08] }), mo = m.part('mouth', { parent: 'head', pivot: [0, 17.95, 4.02] });
      for (const sd of [-1, 1]) { pu.set(M(-2, sd), 20, 4, P.eye || 0x2a2030).set(M(-2, sd), 19, 4, P.iris || 0x4a7ac8); for (const x of [-3, -2]) for (const y of [19, 20]) li.set(M(x, sd), y, 4, shade(skin, y === 19 ? 0.8 : 0.93)); }
      mo.set(-1, 17, 4, 0x7a2c30).set(0, 17, 4, 0x7a2c30); if (P.beard) mo.vox.clear(), mo.set(-1, 17, 5, 0x5a2420).set(0, 17, 5, 0x5a2420);
    }
    head.set(-1, 18, 3, shade(skin, 0.9)).set(0, 18, 3, shade(skin, 0.9)); head.set(-1, 17, 3, shade(skin, 0.66)).set(0, 17, 3, shade(skin, 0.66)); head.set(-2, 18, 3, shade(skin, 0.86)).set(1, 18, 3, shade(skin, 0.86));
    if (hs === 'short' || hs === 'messy' || hs === 'spiky') { head.box(-4, 21, 3, -2, 21, 3, hair); head.set(-4, 20, 3, hair); head.box(-4, 22, 4, 1, 22, 4, hair); head.set(-4, 21, 4, hair); }
    if (P.beard) {
      const bd = P.beard; head.box(-4, 16, 3, 3, 18, 3, bd); head.box(-4, 16, 0, -4, 19, 2, bd); head.box(3, 16, 0, 3, 19, 2, bd); head.box(-3, 14, 3, 2, 16, 4, bd); head.box(-2, 13, 4, 1, 14, 4, bd);
      head.set(-1, 17, 3, 0x6a4030).set(0, 17, 3, 0x6a4030); head.box(-3, 18, 4, 2, 18, 4, P.mustache || bd);
    }
    if (P.style === 'explorer') {
      head.box(-6, 23, -6, 5, 23, 5, P.hat); head.carve((x, y, z) => y === 23 && Math.abs(x + 0.5) > 5 && Math.abs(z + 0.5) > 5);
      head.box(-4, 24, -4, 3, 26, 3, P.hat); head.box(-4, 24, -4, 3, 24, 3, P.hatD);
      head.box(-3, 25, 4, -2, 25, 4, 0x8fd8ff, 0.25); head.box(1, 25, 4, 2, 25, 4, 0x8fd8ff, 0.25); head.box(-1, 25, 4, 0, 25, 4, 0x4a3a2a);
    } else if (P.style === 'cap') {
      head.box(-4, 23, -4, 3, 25, 3, P.hat); head.box(-4, 23, -4, 3, 23, 3, P.hatD); head.box(-3, 23, 4, 2, 23, 6, P.hatD); head.set(-1, 25, 0, P.hatD).set(0, 25, 0, P.hatD);
    } else if (P.style === 'beanie') {
      head.box(-4, 22, -4, 3, 22, 3, P.hatD); head.box(-4, 23, -4, 3, 25, 3, P.hat); head.box(-3, 26, -3, 2, 26, 2, P.hat); head.box(-1, 27, -1, 0, 27, 0, P.hatD);
    } else if (P.style === 'santa') {
      head.box(-5, 22, -5, 4, 23, 4, 0xf4f4f4); head.box(-4, 24, -4, 3, 25, 3, 0xd8202a); head.box(-3, 26, -4, 2, 27, 2, 0xd8202a); head.box(-2, 28, -5, 1, 28, 0, 0xc81820); head.box(-2, 29, -7, 0, 29, -5, 0xc81820); head.box(-2, 28, -9, 0, 30, -7, 0xffffff);
    } else if (P.style === 'sunhat') {
      head.box(-7, 23, -7, 6, 23, 6, P.hat); head.carve((x, y, z) => y === 23 && Math.abs(x + 0.5) > 6 && Math.abs(z + 0.5) > 6);
      head.box(-4, 24, -4, 3, 25, 3, P.hat); head.box(-4, 24, -4, 3, 24, 3, P.hatD); head.set(3, 25, 2, 0xff5a7a, 0.2).set(3, 26, 2, 0xff8aa0, 0.2).set(2, 25, 3, 0xff5a7a, 0.2);
    } else if (P.style === 'headband') {
      head.box(-4, 21, -4, 3, 21, 3, P.hat); head.box(-1, 19, -5, 0, 21, -5, P.hat); head.set(-2, 18, -5, P.hat).set(1, 18, -5, P.hat);
    } else if (P.style === 'goggles') {
      head.box(-4, 22, -4, 3, 22, 3, 0x3a3030); for (const x0 of [-3, 1]) { head.box(x0, 22, 4, x0 + 1, 23, 4, 0x8fd8ff, 0.35); head.box(x0, 21, 4, x0 + 1, 21, 4, 0x5a4a3a); }
    } else if (P.style === 'helmet') {
      head.box(-5, 22, -5, 4, 25, 4, P.hat); head.box(-5, 22, 5, 4, 22, 6, P.hatD); head.box(-1, 26, -4, 0, 26, 3, P.hatD); head.set(-1, 24, 5, 0xfff2a0, 0.8).set(0, 24, 5, 0xfff2a0, 0.8);
    } else if (P.style === 'viking') {
      head.box(-5, 22, -5, 4, 24, 4, P.hat); head.box(-4, 25, -4, 3, 25, 3, P.hat); head.box(-2, 26, -2, 1, 26, 1, P.hat); head.box(-5, 22, -5, 4, 22, 4, P.hatD);
      head.box(-1, 18, 4, 0, 22, 4, P.hatD); head.box(-1, 23, -1, 0, 26, 0, P.hatD); head.set(-1, 26, 4, P.hatD).set(0, 26, 4, P.hatD);
    } else if (P.style === 'circlet') {
      head.box(-4, 22, -4, 3, 22, 3, P.hat); head.set(-1, 22, 4, 0x7ff6ff, 0.8).set(0, 22, 4, 0x7ff6ff, 0.8); head.set(-1, 23, 3, P.hat).set(0, 23, 3, P.hat);
    } else if (P.style === 'beret') {
      head.box(-5, 23, -5, 4, 24, 3, P.hat); head.box(-4, 25, -4, 2, 25, 2, P.hat); head.set(-1, 26, -1, P.hatD);
    } else if (P.style === 'hood') {
      head.box(-5, 17, -5, 4, 24, -2, P.hat); head.box(-5, 23, -1, 4, 24, 3, P.hat); head.box(-5, 17, -1, -5, 22, 3, P.hat); head.box(4, 17, -1, 4, 22, 3, P.hat); head.box(-5, 24, 4, 4, 24, 4, P.hatD);
    } else if (P.style === 'bandana') {
      head.box(-4, 22, -4, 3, 23, 3, P.hat); head.box(-4, 21, -4, 3, 21, 3, P.hatD); head.box(-1, 19, -5, 0, 22, -5, P.hat);
    } else if (P.style === 'greek') {
      // a bronze helmet with cheek guards and a tall plume
      head.box(-5, 21, -5, 4, 24, 4, P.hat); head.box(-5, 17, -5, -5, 21, 1, P.hat); head.box(4, 17, -5, 4, 21, 1, P.hat); head.box(-5, 21, 4, 4, 21, 4, P.hatD); head.box(-1, 19, 4, 0, 20, 4, P.hat);
      head.box(-1, 25, -7, 0, 27, 3, P.plume || 0xd8302a); head.box(-1, 28, -6, 0, 28, 1, P.plume || 0xd8302a);
    } else if (P.style === 'winged') {
      // a round cap with little white wings
      head.box(-4, 22, -4, 3, 24, 3, P.hat); head.box(-5, 22, -5, 4, 22, 4, P.hatD); head.set(-1, 25, 0, P.hat).set(0, 25, 0, P.hat);
      for (const sd of [-1, 1]) { head.box(M(-5, sd), 23, -2, M(-5, sd), 24, 1, 0xffffff); head.box(M(-6, sd), 24, -3, M(-6, sd), 26, 0, 0xffffff); head.box(M(-7, sd), 25, -4, M(-7, sd), 27, -1, 0xffffff); head.set(M(-8, sd), 27, -3, 0xffffff); }
    } else if (P.style === 'laurel') {
      // a golden laurel wreath
      for (const sd of [-1, 1]) { head.box(M(-5, sd), 22, -4, M(-5, sd), 22, 2, P.hat, 0.3); for (const z of [-3, -1, 1]) head.set(M(-6, sd), 23, z, 0xffe070, 0.3); }
      head.box(-4, 22, -5, 3, 22, -5, P.hat, 0.3); head.set(-2, 23, -6, 0xffe070, 0.3).set(1, 23, -6, 0xffe070, 0.3);
    } else if (P.style === 'seacrown') {
      // a crown of coral points
      head.box(-4, 22, -4, 3, 22, 3, P.hat); for (const [x, z, h] of [[-4, 3, 2], [-1, 3, 3], [0, 3, 3], [3, 3, 2], [-4, -1, 2], [3, -1, 2], [-4, -4, 1], [3, -4, 1], [-1, -4, 2], [0, -4, 2]]) head.box(x, 23, z, x, 22 + h, z, P.hat);
      head.set(-1, 22, 4, P.gem || 0x7ffff0, 0.9).set(0, 22, 4, P.gem || 0x7ffff0, 0.9);
    } else if (P.style === 'diadem') {
      // a golden band with a rearing cobra at the front
      head.box(-5, 22, -5, 4, 22, 4, P.hat, 0.25); head.set(-1, 23, 5, P.hat, 0.3).set(0, 23, 5, P.hat, 0.3); head.set(-1, 24, 5, 0xd8402a, 0.5).set(0, 24, 5, P.hat, 0.3); head.set(-1, 22, 5, P.hat, 0.3).set(0, 22, 5, P.hat, 0.3);
      if (P.gem) head.set(-1, 21, 5, P.gem, 0.8).set(0, 21, 5, P.gem, 0.8);
    } else if (P.style === 'nemes') {
      // the royal striped headcloth, with lappets falling onto the chest
      const st = (y) => ((y & 1) ? P.hat : P.hatD);
      head.box(-5, 21, -5, 4, 24, 4, P.hat); head.paint((x, y, z) => (y >= 21 && (x === -5 || x === 4 || z === -5 || y === 24) ? st(y) : null));
      for (const sd of [-1, 1]) for (let y = 13; y <= 21; y++) { head.set(M(-5, sd), y, 1, st(y)).set(M(-5, sd), y, 2, st(y)); head.set(M(-6, sd), y, 0, st(y)); }
      head.box(-5, 21, 5, 4, 21, 5, 0xffd24a, 0.25); head.set(-1, 22, 5, 0xffd24a, 0.4).set(0, 22, 5, 0xffd24a, 0.4).set(-1, 23, 5, 0xd8402a, 0.5);
    } else if (P.style === 'captain') {
      // a white sailor's cap with a dark band and peak, and a gold anchor badge on the front
      head.box(-5, 22, -5, 4, 24, 4, P.hat); head.box(-4, 25, -4, 3, 25, 3, P.hat); head.box(-5, 22, -5, 4, 22, 4, P.hatD);
      head.box(-4, 21, 4, 3, 21, 6, P.hatD); head.carve((x, y, z) => y === 21 && z === 6 && (x === -4 || x === 3));
      head.set(-1, 24, 5, 0xffd24a, 0.4).set(0, 24, 5, 0xffd24a, 0.4).set(-1, 23, 5, 0xffd24a, 0.3).set(0, 23, 5, 0xffd24a, 0.3).set(-2, 23, 5, 0xffd24a, 0.3).set(1, 23, 5, 0xffd24a, 0.3);
    } else if (P.style === 'elf') {
      head.box(-5, 22, -5, 4, 22, 4, P.hatD); for (let k = 0; k < 6; k++) { const r = 4 - Math.floor(k * 0.7); head.box(-r, 23 + k, -r - Math.floor(k / 2), r - 1, 23 + k, r - 1 - Math.floor(k / 2), P.hat); } head.box(-1, 29, -5, 0, 29, -4, 0xffd24a, 0.6);
    }
    for (const sd of [-1, 1]) {
      const a = m.part(sd < 0 ? 'armL' : 'armR', { parent: 'torso', pivot: [sd * 5, 14.5, -0.5], anim: { type: 'arm', side: sd } });
      const ax0 = Math.min(M(-6, sd), M(-5, sd)), ax1 = Math.max(M(-6, sd), M(-5, sd));
      a.box(ax0, 9, -1, ax1, 15, 0, jacket); a.box(ax0, 9, -1, ax1, 9, 0, jacketD); a.box(ax0, 14, -1, ax1, 15, 0, shade(jacket, 0.92)); a.box(ax0, 7, -1, ax1, 8, 0, skin); a.set(sd < 0 ? ax1 : ax0, 8, 1, skin);
      const l = m.part(sd < 0 ? 'legL' : 'legR', { pivot: [sd * 2, 7.5, -0.5], anim: { type: 'pleg', side: sd } });
      l.box(Math.min(M(-4, sd), M(-1, sd)), 0, -2, Math.max(M(-4, sd), M(-1, sd)), 7, 1, pants);
      const lx0 = Math.min(M(-4, sd), M(-1, sd)), lx1 = Math.max(M(-4, sd), M(-1, sd));
      l.paint((x, y, z) => (y === 0 ? shade(boot, 0.62) : y <= 2 ? boot : y === 3 ? shade(pants, 0.82) : (x === (sd < 0 ? lx0 : lx1) && z === -2) ? shade(pants, 0.88) : null)); l.box(lx0, 0, 2, lx1, 1, 2, boot); l.box(lx0, 0, 2, lx1, 0, 2, shade(boot, 0.62));
      l.set(sd < 0 ? lx0 + 1 : lx1 - 1, 2, 2, 0xd8cfc2).set(sd < 0 ? lx0 + 2 : lx1 - 2, 2, 2, 0xd8cfc2);
    }
    if (P.armband) for (const n of ['armL', 'armR']) { const a = m.byName[n]; a.paint((x, y) => (y === 13 ? P.armband : y === 8 ? P.armband : null)); }
    if (P.beast) beastHead(m.byName.head, P);
    if (P.armor) armorOverlay(m, P.armor);
    if (P.extra) P.extra(m); // anything else someone wears
  };
}
// Animal heads for the gods of Egypt (original designs from public-domain myth): a jackal, a cat, an ibis and a falcon.
// They all wear the striped headdress, and some a crown on top.
function beastHead(H, P) {
  H.carve(() => true);
  const gold = 0xffd24a, lap = 0x2a5ad8;
  const lappets = (c1, c2) => {
    const st = (y) => ((y & 1) ? c1 : c2);
    for (let x = -5; x <= 4; x++) for (let y = 13; y <= 22; y++) H.set(x, y, -5, st(y));
    for (const sd of [-1, 1]) for (let y = 13; y <= 22; y++) for (let z = -4; z <= 0; z++) if (z <= -2 || y <= 19) H.set(M(-5, sd), y, z, st(y));
  };
  if (P.beast === 'jackal') {
    const fur = 0x1c1a22, furL = 0x34303e;
    H.box(-4, 17, -4, 3, 23, 2, fur); H.carve((x, y, z) => (y === 23 || y === 17) && (x === -4 || x === 3) && (z === -4 || z === 2));
    H.box(-2, 17, 3, 1, 20, 4, fur); H.box(-2, 17, 5, 1, 19, 6, fur); H.box(-1, 17, 7, 0, 18, 7, fur); H.set(-1, 19, 7, 0x0a0a0e).set(0, 19, 7, 0x0a0a0e); H.box(-1, 18, 8, 0, 18, 8, 0x0a0a0e);
    H.box(-2, 17, 5, 1, 17, 6, furL); H.set(-1, 16, 4, 0xd8402a);
    for (const sd of [-1, 1]) {
      H.set(M(-3, sd), 20, 3, gold, 0.3).set(M(-2, sd), 20, 3, 0xffb020, 0.6).set(M(-4, sd), 20, 2, gold, 0.3).set(M(-2, sd), 21, 3, gold, 0.3);
      for (let y = 24; y <= 29; y++) { const w = y < 26 ? 3 : y < 28 ? 2 : 1; for (let k = 0; k < w; k++) { H.set(M(-4 + k, sd), y, -1, fur); H.set(M(-4 + k, sd), y, 0, k === w - 1 || y === 29 ? fur : 0x6a4a5a); } }
    }
    lappets(gold, lap); H.box(-4, 23, -4, 3, 23, 2, fur);
  } else if (P.beast === 'cat') {
    const fur = 0x2a2630, furL = 0x4a4452;
    H.box(-4, 16, -3, 3, 22, 3, fur); H.carve((x, y, z) => (y === 22 || y === 16) && (x === -4 || x === 3) && (z === -3 || z === 3));
    H.box(-2, 16, 4, 1, 18, 4, furL); H.set(-1, 18, 5, 0xff8aa0).set(0, 18, 5, 0xff8aa0); H.set(-1, 16, 5, furL).set(0, 16, 5, furL);
    for (const sd of [-1, 1]) {
      H.set(M(-3, sd), 19, 4, 0x6aff8a, 0.6).set(M(-2, sd), 19, 4, 0x1a1420).set(M(-3, sd), 20, 4, 0x6aff8a, 0.6).set(M(-2, sd), 20, 4, 0x1a1420).set(M(-4, sd), 20, 3, gold, 0.25);
      for (let y = 23; y <= 26; y++) { const w = 27 - y; for (let k = 0; k < Math.min(3, w); k++) H.set(M(-4 + k, sd), y, 0, k === 1 && y < 25 ? 0xff9ab0 : fur); }
      H.set(M(-5, sd), 18, 0, gold, 0.5).set(M(-5, sd), 17, 0, gold, 0.5);
    }
    H.box(-4, 21, -4, 3, 21, -4, gold, 0.2);
  } else if (P.beast === 'ibis') {
    const fe = 0x1e2236, feL = 0x2e3450, bk = 0x26262e;
    H.box(-3, 17, -3, 2, 22, 2, fe); H.box(-2, 16, -2, 1, 16, 1, fe); H.carve((x, y, z) => y === 22 && (x === -3 || x === 2) && (z === -3 || z === 2));
    for (const sd of [-1, 1]) H.set(M(-3, sd), 20, 1, 0xffffff).set(M(-3, sd), 20, 2, 0x1a1420);
    for (const [z, y0] of [[3, 19], [4, 19], [5, 18], [6, 18], [7, 17], [8, 17], [9, 16], [10, 16]]) { H.set(-1, y0, z, bk).set(0, y0, z, bk); if (z < 6) H.set(-1, y0 + 1, z, bk).set(0, y0 + 1, z, bk); }
    H.set(-1, 15, 11, bk).set(0, 15, 11, bk); H.set(-1, 20, 3, feL).set(0, 20, 3, feL);
    lappets(lap, gold); H.box(-3, 23, -3, 2, 23, 2, fe);
    // the moon crown: a silver crescent holding a shining disc
    for (const [x, y] of [[-4, 25], [3, 25], [-3, 24], [2, 24], [-2, 24], [1, 24], [-1, 24], [0, 24]]) H.set(x, y, 0, 0xd8e0f0, 0.3);
    for (let x = -3; x <= 2; x++) for (let y = 25; y <= 30; y++) { const d = Math.hypot(x + 0.5, y - 27.5); if (d <= 2.9) H.set(x, y, 0, d < 1.7 ? 0xffffff : 0xe8eefa, 0.7); }
  } else if (P.beast === 'falcon') {
    const fe = 0x3a4256, cheek = 0xf0ece0, stripe = 0x1a1e2a;
    H.box(-4, 16, -3, 3, 22, 3, fe); H.carve((x, y, z) => (y === 22 || y === 16) && (x === -4 || x === 3) && (z === -3 || z === 3));
    for (const sd of [-1, 1]) { H.set(M(-4, sd), 17, 3, cheek).set(M(-3, sd), 17, 3, cheek).set(M(-4, sd), 18, 3, cheek); H.set(M(-3, sd), 18, 3, stripe).set(M(-3, sd), 19, 3, stripe); H.set(M(-3, sd), 20, 3, 0xffd040, 0.4).set(M(-2, sd), 20, 3, 0x1a1420).set(M(-2, sd), 21, 3, 0xffd040, 0.4); }
    H.box(-1, 19, 4, 0, 19, 4, 0xffd040); H.box(-1, 18, 4, 0, 18, 5, 0x2a2a30); H.box(-1, 17, 5, 0, 17, 6, 0x2a2a30); H.set(-1, 16, 6, 0x2a2a30).set(0, 16, 6, 0x2a2a30);
    lappets(gold, lap); H.box(-4, 23, -3, 3, 23, 3, fe);
    // the blazing sun disc with a golden cobra in front
    for (let x = -5; x <= 4; x++) for (let y = 24; y <= 33; y++) { const d = Math.hypot(x + 0.5, y - 28.5); if (d <= 4.8) { H.set(x, y, -1, d > 3.9 ? 0xffc040 : 0xff5a1a, d > 3.9 ? 0.9 : 0.75); if (d <= 3.9) H.set(x, y, -2, 0xd8401a, 0.5); } }
    H.set(-1, 24, 1, gold, 0.4).set(-1, 25, 1, gold, 0.4).set(-1, 26, 1, 0xd8402a, 0.4).set(0, 24, 1, gold, 0.4);
  }
}
// armour drawn over the body: a helmet, chest and back plates, shoulder guards, bracers, greaves and boots.
// The Sky Suit (a.suit) is a full steel suit: a visor helmet, a glowing chevron on the chest, a little jetpack and rocket boots.
function armorOverlay(m, A) {
  const { col, colD, trim } = A; const suit = !!A.suit; const T = m.byName.torso, Hd = m.byName.head;
  if (suit) T.carve((x, y, z) => z <= -3 || y > 15 || z >= 2);
  T.box(-4, 9, 2, 3, 14, 2, col); T.box(-4, 9, -3, 3, 14, -3, col);
  T.paint((x, y, z) => ((z === 2 || z === -3) && (x === -4 || x === 3 || y === 9) ? colD : null));
  T.box(-4, 15, -2, 3, 15, 1, colD); T.box(-4, 8, -2, 3, 8, 2, trim); T.box(-1, 8, 2, 0, 8, 2, colD);
  if (suit) {
    for (const [x, y] of [[-2, 13], [1, 13], [-1, 12], [0, 12]]) T.set(x, y, 2, A.gem, 0.95);
    T.box(-1, 10, 2, 0, 10, 2, trim, 0.6);
    for (const x0 of [-3, 1]) { T.box(x0, 9, -5, x0 + 1, 14, -4, colD); T.box(x0, 8, -5, x0 + 1, 8, -4, 0x2a2e36); T.set(x0 + (x0 < 0 ? 0 : 1), 12, -5, trim, 0.8); }
    T.box(-1, 10, -4, 0, 13, -4, col);
  } else {
    T.box(-1, 10, 2, 0, 13, 2, trim); if (A.gem) { T.set(-1, 12, 2, A.gem, 0.6).set(0, 12, 2, A.gem, 0.6); }
  }
  // helmet: a shell one voxel outside the head (hair and hats tucked away inside)
  Hd.carve((x, y, z) => x < -4 || x > 3 || y > 23 || z < -4 || z > 3);
  for (let x = -5; x <= 4; x++) for (let y = 17; y <= 24; y++) for (let z = -5; z <= 4; z++) if (x === -5 || x === 4 || y === 24 || z === -5 || z === 4) Hd.set(x, y, z, y === 17 ? colD : col);
  if (suit) {
    Hd.box(-4, 19, 4, 3, 20, 4, trim, 0.9); Hd.box(-4, 21, 4, 3, 21, 4, colD); Hd.box(-4, 18, 4, 3, 18, 4, colD); Hd.box(-2, 17, 4, 1, 17, 4, colD); Hd.set(-1, 17, 4, 0x2a2e36).set(0, 17, 4, 0x2a2e36);
    Hd.box(-1, 25, -3, 0, 25, 2, colD); for (const x of [-6, 5]) { Hd.box(x, 18, -1, x, 20, 1, colD); Hd.set(x, 19, 0, trim, 0.8); }
  } else {
    Hd.carve((x, y, z) => z === 4 && x >= -3 && x <= 2 && y >= 17 && y <= 21); Hd.box(-1, 19, 4, 0, 21, 4, col);
    Hd.box(-1, 25, -4, 0, 25, 3, trim); Hd.box(-1, 26, -3, 0, 26, 1, trim); if (A.gem) Hd.set(-1, 23, 4, A.gem, 0.6).set(0, 23, 4, A.gem, 0.6);
  }
  for (const n of ['armL', 'armR']) {
    const a = m.byName[n]; const sd = n === 'armL' ? -1 : 1; const ax0 = sd < 0 ? -6 : 4, ax1 = sd < 0 ? -5 : 5;
    a.paint((x, y) => (x >= ax0 && x <= ax1 && y >= 9 ? (y === 9 || y === 11 ? colD : col) : suit && y <= 8 ? colD : null));
    const px0 = sd < 0 ? -7 : 3, px1 = sd < 0 ? -4 : 6; a.box(px0, 14, -2, px1, 16, 1, col); a.box(px0, 14, -2, px1, 14, 1, trim, suit ? 0.6 : 0);
  }
  for (const n of ['legL', 'legR']) {
    const l = m.byName[n]; const sd = n === 'legL' ? -1 : 1; const lx0 = sd < 0 ? -4 : 0, lx1 = sd < 0 ? -1 : 3;
    l.paint((x, y) => (y <= 2 ? colD : y === 3 ? trim : col)); l.box(lx0 + 1, 4, 2, lx1 - 1, 5, 2, col); l.box(lx0 + 1, 4, 2, lx1 - 1, 4, 2, colD);
    if (suit) { const ox = sd < 0 ? lx0 : lx1; l.box(ox, 1, -2, ox, 1, 1, trim, 0.8); l.box(lx0 + 1, 0, -1, lx1 - 1, 0, 0, 0x2a2e36); }
  }
}

export class Player {
  constructor(game) {
    this.g = game; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = Math.PI; this.pitch = -0.15; this.onGround = false; this.inWater = false; this.headInWater = false;
    this.crouch = false; this.sprinting = false; this.camMode = 'third'; this.camDist = 4.6; this.fov = 72; this.autoJump = true;
    this.mat = makeCreatureMaterial();
    this.buildModel(game.world && game.world.xmas);
    this.heldKey = null; this.heldTex = null;
    this.held = new Held(makeCreatureMaterial()); this.heldSwing = 0;
    this.walkPhase = 0; this.moveAmt = 0; this.throwT = 0; this.stepT = 0; this.bob = 0; this.camPos = new THREE.Vector3(); this.camInit = false;
    this.lookDir = new THREE.Vector3();
  }
  buildModel(xmas) {
    if (this.model) this.g.scene.remove(this.model);
    const ci = ((this.g.settings && this.g.settings.color) | 0) % PLAYER_COLORS.length; const jc = PLAYER_COLORS[ci];
    const look = ci ? { jacket: jc, jacketD: shade(jc, 0.75) } : {};
    const ar = this.g.armor ? this.g.armor.look() : null;
    const outfit = Object.assign({ style: 'none', hairStyle: 'hero' }, xmas ? { scarf: 0x2a9a4a } : {}, look, ar ? { armor: ar } : {});
    const key = 'hero_' + (xmas ? 'xmas' : 'isle') + (ci ? '_c' + ci : '') + (ar ? '_' + ar.key : '');
    const inst = instantiate(key, humanBuilder(outfit), this.mat);
    this.model = inst.root; this.parts = inst.parts; this.model.scale.setScalar(0.93); this.g.scene.add(this.model);
    this.heldKey = null; this.face = new Face(this.parts); if (this.held) this.held.key = null;
  }
  rebuild() { const keep = this.model ? this.model.visible : true; this.buildModel(this.g.world && this.g.world.xmas); this.model.visible = keep; this.bodyYaw = undefined; }
  setHeld(key, iconUrl) { if (key === this.heldKey) return; this.heldKey = key; this.held.set(key, iconUrl); }
  updateHeld(cam, dt) {
    const h = this.held; if (this.heldSwing > 0) this.heldSwing = Math.max(0, this.heldSwing - dt * (this.swingRate || 3.2)); if (!this.heldKey || !h.show) { h.mesh.visible = false; return; } const sw = Math.sin(Math.min(1, this.heldSwing) * Math.PI); h.shape(this.g.arms);
    if (this.camMode === 'first' && this.g.state === 'play') { const hs = Math.hypot(this.vel.x, this.vel.z); h.first(cam, this.onGround ? Math.sin(this.bob * 2) * 0.012 * Math.min(1, hs / 5) : 0, sw, performance.now() / 1000, this.g.arms); h.mesh.visible = true; } else { h.third(this.parts.armL, this.g.arms); h.mesh.visible = (this.g.state === 'play' || this.g.state === 'battle') && this.model.visible; }
  }
  get eye() { return this.crouch ? 1.32 : 1.62; }
  colliding(x, y, z) {
    const w = this.g.world, r = 0.3, h = this.crouch ? 1.5 : 1.8;
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + h - 1e-4), z0 = Math.floor(z - r), z1 = Math.floor(z + r - 1e-4);
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) if (IS_SOLID[w.get(a, b, c)]) return true;
    if (x < 0.4 || z < 0.4 || x > W - 0.4 || z > D - 0.4) return true;
    return false;
  }
  update(dt, controls) {
    const p = this.pos, v = this.vel, w = this.g.world;
    if (controls) {
      const sens = 0.0022 * input.sens;
      this.yaw -= input.dx * sens; this.pitch -= input.dy * sens * (input.invertY ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.5, 1.45);
    }
    // carried by a magic lift (lifts.js): it moves us, we just look around
    if (this.ride) { this.ride(dt); this.moveAmt = damp(this.moveAmt, 0, 10, dt); this.animateModel(dt); return; }
    let fwd = controls ? (down('KeyW') || down('ArrowUp') ? 1 : 0) - (down('KeyS') || down('ArrowDown') ? 1 : 0) : 0;
    let str = controls ? (down('KeyD') ? 1 : 0) - (down('KeyA') ? 1 : 0) : 0;
    // analog thumb-stick (touch): magnitude scales speed, pushing past the ring sprints
    let analog = 1;
    if (controls && !fwd && !str && (input.joyX || input.joyY)) { fwd = input.joyY; str = input.joyX; analog = Math.min(1, Math.hypot(fwd, str)); }
    const suitA = this.g.armor; const flying = !!(suitA && suitA.flying);
    this.crouch = !flying && controls && (down('KeyC') || down('ControlLeft'));
    this.sprinting = controls && (down('ShiftLeft') || input.joySprint) && fwd > 0.3 && !this.crouch;
    const feetB = w.getF(p.x, p.y + 0.3, p.z), bodyB = w.getF(p.x, p.y + 1.0, p.z);
    this.inWater = feetB === B.WATER || bodyB === B.WATER;
    this.headInWater = w.getF(p.x, p.y + this.eye, p.z) === B.WATER;
    const sandals = this.g.inv && this.g.inv.count('winged_sandals') > 0;
    let speed = (this.crouch ? 2.2 : this.sprinting ? 7.4 : 4.7) * (this.speedMul || 1) * (sandals ? 1.22 : 1); if (this.inWater) speed *= 0.62;
    if (flying) speed = this.sprinting ? 15 : 9.5;
    if (analog < 1 && !this.sprinting) speed *= Math.max(0.35, analog);
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let wx = -sy * fwd + cy * str, wz = -cy * fwd - sy * str; const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
    const chute = this.g.chute && this.g.chute.open ? this.g.chute : null; if (chute) speed = 7.2;
    /* fired from a cannon (or flung off a ramp): you keep the speed you have, and fall in a long curve */
    const shot = this.shotT > 0 && !chute && !flying && !this.inWater; if (this.shotT > 0) { this.shotT -= dt; if (this.onGround || chute || this.inWater) this.shotT = 0; }
    if (this.capeT > 0) speed = 10.5; const accel = this.capeT > 0 ? 2.2 : chute ? 1.5 : flying ? 5.5 : shot ? 0.1 : this.onGround ? 14 : this.inWater ? 6 : 4.5;
    v.x = damp(v.x, wx * speed, accel, dt); v.z = damp(v.z, wz * speed, accel, dt);
    if (flying) {
      // the Sky Suit: hover in place, hold Jump to rise and Sneak to sink; with no power left it glides gently down
      const up = controls && down('Space'), dn = controls && (down('KeyC') || down('ControlLeft')); const pw = suitA.power > 0;
      const tgt = !pw ? (dn ? -5 : -2.4) : up ? 7 : dn ? -7 : Math.sin(performance.now() * 0.002) * 0.25;
      v.y = damp(v.y, tgt, up || dn || !pw ? 5 : 3.5, dt);
      if (p.y > H - 4 && v.y > 0) v.y = 0;
    } else if (this.inWater) {
      // float gently at the surface (eyes above water); Space swims up/out, C dives
      let top = Math.floor(p.y + 0.3); while (w.get(Math.floor(p.x), top + 1, Math.floor(p.z)) === B.WATER && top < p.y + 4) top++;
      const surface = top + 0.875, rest = surface - 1.22;
      if (controls && down('Space')) v.y = Math.min(v.y + 26 * dt, 4.2);
      else if (this.crouch) v.y = damp(v.y, -2.6, 4, dt);
      else v.y = damp(v.y, clamp((rest - p.y) * 3.2, -3, 2.2), 6, dt);
    } else {
      v.y -= (shot ? 17 : 28) * dt; if (v.y < -40) v.y = -40; this.capeT = !chute && !this.onGround && v.y < 1 && controls && down('Space') && this.g.inv.count('bat_cape') > 0 ? (this.capeT || 0) + dt : 0; if (this.capeT > 0) { v.y = Math.max(v.y, damp(v.y, -2.6, 7, dt)); if (this.shotT > 0) this.shotT = 0; } if (chute) chute.steer(dt, v);
      if (controls && down('Space') && this.onGround) { v.y = sandals ? 11.2 : 8.6; this.onGround = false; this.g.audio?.sfx('jump'); if (sandals && Math.random() < 0.5) this.g.vfx?.burst('sparkle', this.pos.clone().setY(this.pos.y + 0.2), 4); }
    }
    // integrate per axis
    const steps = Math.ceil(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * dt / 0.3) || 1; const sdt = dt / steps;
    let blockedH = false; const wasGround = this.onGround; this.onGround = false;
    for (let s = 0; s < steps; s++) {
      let nx = p.x + v.x * sdt;
      if (this.colliding(nx, p.y, p.z)) { blockedH = true; v.x = 0; } else if (this.crouch && wasGround && !this.colliding(nx, p.y - 0.6, p.z) && !this.colliding(nx, p.y - 1.05, p.z) && this.edgeDrop(nx, p.z)) { v.x = 0; } else p.x = nx;
      let nz = p.z + v.z * sdt;
      if (this.colliding(p.x, p.y, nz)) { blockedH = true; v.z = 0; } else if (this.crouch && wasGround && this.edgeDrop(p.x, nz)) { v.z = 0; } else p.z = nz;
      let ny = p.y + v.y * sdt;
      if (this.colliding(p.x, ny, p.z)) { if (v.y < 0) { this.onGround = true; ny = Math.floor(ny) + 1 + 1e-4; if (this.colliding(p.x, ny, p.z)) ny = p.y; } else ny = p.y; if (v.y < -14) this.g.audio?.sfx('land'); v.y = 0; }
      p.y = ny;
    }
    if (this.g.floors) this.g.floors.hold(this);
    if (blockedH && this.autoJump && wasGround && (wl > 0) && !this.inWater) {
      const tx = p.x + wx * 0.45, tz = p.z + wz * 0.45;
      if (this.colliding(tx, p.y, tz) && !this.colliding(tx, p.y + 1.05, tz) && !this.colliding(p.x, p.y + 1.05, p.z)) { v.y = 8.0; this.onGround = false; }
    }
    if (this.inWater && blockedH && controls && wl > 0) { const tx = p.x + wx * 0.45, tz = p.z + wz * 0.45; if (!this.colliding(tx, p.y + 1.05, tz) || !this.colliding(tx, p.y + 0.6, tz)) v.y = Math.max(v.y, 5.2); }
    if (p.y < -10) { const s = this.g.world.spawn; p.set(s.x, s.y + 1, s.z); v.set(0, 0, 0); }
    // footsteps & dust
    const hs = Math.hypot(v.x, v.z);
    this.dustT = (this.dustT || 0) - dt;
    if (this.onGround && this.sprinting && hs > 5 && this.dustT < 0) { this.dustT = 0.09; const ub = w.getF(p.x, p.y - 0.5, p.z); const c = this.g.blockColor && this.g.blockColor[ub]; this.g.vfx?.burst('dust', p, 1, { color: c ? [Math.min(1, c.r * 1.3 + 0.2), Math.min(1, c.g * 1.3 + 0.2), Math.min(1, c.b * 1.3 + 0.2)] : null }); }
    if (this.onGround) {
      const under = w.getF(p.x, p.y - 0.5, p.z); const bd = BLOCKS[under]; const bp = bd && bd.bounce;
      if (bp) { v.y = bp; this.onGround = false; this.g.audio?.sfx('boing'); this.g.vfx?.burst('sparkle', p, 10); }
      else if (bd && bd.hot) {
        // lava is far too hot to stand on: hop back towards the last safe ground
        const sx = this.safe ? this.safe.x - p.x : -v.x, sz = this.safe ? this.safe.z - p.z : -v.z; const L = Math.hypot(sx, sz) || 1;
        v.x = (sx / L) * 6.5; v.z = (sz / L) * 6.5; v.y = 9.5; this.onGround = false; this.hotT = 0.5;
        this.g.vfx?.burst('ember', p, 16, { speed: 1.4 }); this.g.audio?.sfx('ouch');
        if (!this._hotMsgT || performance.now() - this._hotMsgT > 4000) { this._hotMsgT = performance.now(); this.g.ui?.toast('Ouch! Too hot! Lava is not for walking on.', 'fail'); }
      } else if (bd && bd.solid) { if (!this.safe) this.safe = { x: p.x, z: p.z }; this.safe.x = p.x; this.safe.z = p.z; }
    }
    if (this.hotT > 0) this.hotT -= dt;
    if (this.onGround && !wasGround && this.lastVy < -9) { const ub = w.getF(p.x, p.y - 0.5, p.z); const c = this.g.blockColor && this.g.blockColor[ub]; this.g.vfx?.burst('dust', p, 10, { color: c ? [Math.min(1, c.r * 1.3 + 0.2), Math.min(1, c.g * 1.3 + 0.2), Math.min(1, c.b * 1.3 + 0.2)] : null }); }
    this.lastVy = v.y < 0 && !this.onGround ? v.y : this.onGround ? this.lastVy : 0;
    if (this.onGround && hs > 0.5) { this.stepT -= dt * hs; if (this.stepT < 0) { this.stepT = 1.7; const under = w.getF(p.x, p.y - 0.5, p.z); this.g.audio?.step(BLOCKS[under]?.sound || 'stone'); } }
    this.moveAmt = damp(this.moveAmt, clamp(hs / 5, 0, 1.4), 10, dt);
    this.walkPhase += dt * hs * 1.9;
    if (this.throwT > 0) this.throwT -= dt;
    this.animateModel(dt);
  }
  edgeDrop(x, z) { const w = this.g.world; const y = Math.floor(this.pos.y - 0.5); for (const [ax, az] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) if (IS_SOLID[w.get(Math.floor(x + ax), y, Math.floor(z + az))]) return false; return true; }
  animateModel(dt) {
    const m = this.model; m.position.copy(this.pos);
    const hs = Math.hypot(this.vel.x, this.vel.z); const face = this.yaw + Math.PI;
    if (this.bodyYaw === undefined) this.bodyYaw = face;
    let target = this.bodyYaw;
    if (hs > 0.4) { let rel = angleDiff(face, Math.atan2(this.vel.x, this.vel.z)); if (Math.abs(rel) > 1.9) rel -= Math.sign(rel) * Math.PI; target = face + clamp(rel, -0.8, 0.8); }
    else { const d = angleDiff(face, this.bodyYaw); if (Math.abs(d) > 0.75) target = face + Math.sign(d) * 0.75; }
    if (this.throwT > 0 || this.g.state === 'battle') target = face;
    this.bodyYaw += angleDiff(this.bodyYaw, target) * Math.min(1, dt * 11);
    m.rotation.y = this.bodyYaw; if (this.tumbleT > 0) { this.tumbleT -= dt; this.tumble = (this.tumble || 0) + dt * 9; if (this.onGround) this.tumbleT = 0; } else if (this.tumble) { const q = Math.round(this.tumble / (Math.PI * 2)) * Math.PI * 2; this.tumble = Math.abs(this.tumble - q) < 0.03 ? 0 : damp(this.tumble, q, 12, dt); } const dive = this.shotT > 0 && !(this.tumbleT > 0) && !this.onGround ? clamp(1.35 - Math.atan2(this.vel.y, hs) * 0.9, 0, 2.2) : 0; this.diveK = damp(this.diveK || 0, dive, 6, dt); if (this.diveK > 0.01 || this.tumble) { m.rotation.order = 'YXZ'; m.rotation.x = (this.tumble || 0) + this.diveK; m.position.y += Math.abs(Math.sin(m.rotation.x / 2)) * 0.8; } else if (m.rotation.x) m.rotation.x = 0;
    const ph = this.walkPhase, a = this.moveAmt; const P = this.parts, t = performance.now() * 0.001, air = !this.onGround && !this.inWater && !(this.g.armor && this.g.armor.flying);
    const turn = clamp(angleDiff(this.lastBody ?? this.bodyYaw, this.bodyYaw) / Math.max(dt, 0.001), -6, 6); this.lastBody = this.bodyYaw; this.turnK = damp(this.turnK || 0, turn, 8, dt); this.airK = damp(this.airK || 0, air ? 1 : 0, 12, dt); this.swimK = damp(this.swimK || 0, this.inWater && !this.onGround ? 1 : 0, 6, dt); this.runK = damp(this.runK || 0, this.sprinting && hs > 5 ? 1 : 0, 6, dt);
    if (this.onGround && this.wasAir && this.fallV < -6) this.squash = Math.min(0.24, -this.fallV * 0.014); this.wasAir = air; if (air) this.fallV = this.vel.y; this.squash = damp(this.squash || 0, 0, 10, dt); this.idleT = hs < 0.2 && !air ? (this.idleT || 0) + dt : 0;
    const fly = this.g.armor && this.g.armor.flying;
    if (fly) {
      // flying pose: legs together pointing down and back, arms out a little, leaning into the direction of travel
      const lean = clamp(hs / 15, 0, 1);
      P.legL.rotation.x = 0.25 + lean * 0.5 + Math.sin(t * 3) * 0.05; P.legR.rotation.x = 0.25 + lean * 0.5 + Math.sin(t * 3 + 0.6) * 0.05;
      P.armL.rotation.x = 0.35 + lean * 0.6; P.armR.rotation.x = 0.35 + lean * 0.6; P.armL.rotation.z = -0.28; P.armR.rotation.z = 0.28;
    } else {
      poseBody(P, { ph, a, t, run: this.runK, air: this.airK, swim: this.swimK, vy: this.vel.y, hold: !!this.heldKey, crouch: this.crouch, hang: !!(this.g.chute && this.g.chute.open) });
    }
    if (this.capeT > 0 || (this.cape && this.cape.k > 0.03)) { if (!this.cape || this.cape.G.parent !== m) this.cape = new Cape(m); const k = this.cape.pose(this.capeT > 0, P, t, dt, this.vel.y); if (k > 0.01) { m.rotation.order = 'YXZ'; m.rotation.x = k * clamp(0.75 + hs * 0.035, 0, 1.15); m.position.y += k * 0.45; } }
    if (this.throwT > 0) { const k = this.throwT / 0.45; P.armL.rotation.x = k > 0.5 ? -2.6 * (1 - k) * 2 : -2.6 + (0.5 - k) * 4; }
    if (this.g.arms) { this.g.arms.posed(P, dt); const tb = this.g.arms.turnBody; if (tb) m.rotation.y += tb; }
    const sq = this.squash; if (fly) { P.torso.position.y = P.torso.userData.base.y; P.torso.rotation.x = clamp(hs / 15, 0, 1) * 0.55; P.torso.rotation.y = 0; } P.torso.rotation.z = -this.turnK * 0.028 * (0.4 + a) + Math.sin(ph) * 0.015 * a; m.scale.set(0.93 * (1 + sq * 0.5), 0.93 * (1 - sq), 0.93 * (1 + sq * 0.5));
    const headYaw = clamp(angleDiff(this.bodyYaw, this.yaw + Math.PI), -0.9, 0.9);
    // standing about for a while: look around, shift your weight
    const bored = clamp((this.idleT - 6) * 0.5, 0, 1); P.head.rotation.y = headYaw - P.torso.rotation.y + Math.sin(t * 0.7) * 0.35 * bored; P.head.rotation.x = clamp(-this.pitch * 0.6, -0.5, 0.5) - (this.crouch ? 0.3 : 0) - this.swimK * 0.75; P.head.rotation.z = Math.sin(t * 0.43) * 0.06 * bored - this.turnK * 0.012; if (this.face) this.face.update(dt, { look: Math.abs(headYaw) > 0.25 ? headYaw * 1.2 : undefined, talk: this.talking || 0, happy: this.happyT > 0 }); if (this.happyT > 0) this.happyT -= dt;
    m.visible = this.camMode === 'third' || this.g.state === 'battle';
  }
  viewDir(out) { const cp = Math.cos(this.pitch); return out.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp); }
  updateCamera(cam, dt) {
    const p = this.pos; const dir = this.viewDir(this.lookDir);
    const fovT = this.fov + (this.sprinting ? 7 : 0) + (this.flyFov || 0); const far = this.camDist + (this.flyDist || 0);
    cam.fov = damp(cam.fov, fovT, 6, dt); cam.updateProjectionMatrix();
    if (this.camMode === 'first') {
      const hs = Math.hypot(this.vel.x, this.vel.z); this.bob += dt * hs * 2.2;
      const by = this.onGround ? Math.sin(this.bob * 2) * 0.035 * Math.min(1, hs / 5) : 0;
      cam.position.set(p.x, p.y + this.eye + by, p.z);
      cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z);
      this.camInit = false; this.lean(cam, 0.5, dt);
      return;
    }
    /* on a big machine the camera looks past the machine, not past your head */
    const w = this.g.world, C = this.camPivot;
    const headY = C ? C.y : p.y + (this.crouch ? 1.35 : 1.6);
    if (!this.camInit || !Number.isFinite(this.pivotY) || !Number.isFinite(this.camDistCur)) { this.pivotY = headY; this.camDistCur = far; this.camInit = true; }
    if (!Number.isFinite(this.sideCur)) this.sideCur = undefined;
    // only the height is smoothed (soaks up auto-jumps and steps); x/z follow the player rigidly
    this.pivotY = Math.abs(this.pivotY - headY) > 2.5 ? headY : damp(this.pivotY, headY, 16, dt);
    const head = new THREE.Vector3(C ? C.x : p.x, this.pivotY, C ? C.z : p.z);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const sideClear = w.rayClear(head.x, head.y, head.z, right.x, 0, right.z, 0.9, true);
    const sideWant = Math.max(0, Math.min(0.55, sideClear - 0.25));
    this.sideCur = this.sideCur === undefined ? sideWant : damp(this.sideCur, sideWant, sideWant < this.sideCur ? 18 : 6, dt);
    const tgt = head.clone().addScaledVector(right, this.sideCur);
    const back = dir.clone().multiplyScalar(-1);
    // leaves don't push the camera in (it would pump constantly in forests); solid blocks do
    const free = w.rayClear(tgt.x, tgt.y, tgt.z, back.x, back.y, back.z, far + 0.4, true) - 0.3;
    const wantDist = clamp(free, 0.5, far);
    // pull in fast (but not in a single frame) when blocked, ease back out smoothly
    this.camDistCur = wantDist < this.camDistCur ? Math.max(wantDist, damp(this.camDistCur, wantDist, 30, dt)) : damp(this.camDistCur, wantDist, 4, dt);
    if (this.camDistCur > wantDist + 0.6) this.camDistCur = wantDist + 0.6;
    this.camPos.copy(tgt).addScaledVector(back, this.camDistCur);
    // never leave the camera buried inside foliage: step it toward the player until it is in the open
    for (let k = 0, kn = this.g.riding ? 24 : 8; k < kn && isLeaves(w.getF(this.camPos.x, this.camPos.y, this.camPos.z)) && this.camDistCur > 0.6; k++) { this.camDistCur -= 0.35; this.camPos.copy(tgt).addScaledVector(back, this.camDistCur); }
    if (!Number.isFinite(this.camPos.x + this.camPos.y + this.camPos.z)) { this.camPos.copy(head).addScaledVector(back, 2.5); this.camInit = false; this.sideCur = undefined; }
    cam.position.copy(this.camPos);
    cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z); this.lean(cam, 0.16, dt);
  }
  // the picture tips a little into a turn (never with a steady camera)
  lean(cam, k, dt) { const want = this.g.settings.steady ? 0 : (this.camBank || 0) * k; this.camRoll = damp(this.camRoll || 0, want, 5, dt); if (Math.abs(this.camRoll) > 0.002) cam.rotateZ(-this.camRoll); }
}
