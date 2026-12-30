// Jesse's dragon. A speckled egg sits in a nest at the very top of the World Tree in Runeheim. Put it down anywhere and
// tap it until it cracks open: out pops a baby dragon that follows you like Hera, puffs little fireballs at night
// monsters and helps in battles. Feed it and take it on adventures and it grows into a young dragon, then a big grown
// dragon you can climb on and fly. Grown dragons breathe fire that burns and melts whatever it hits, and shoot fireballs.
// Like the other pets it can be sent home, and if it gets hurt it needs a Restore Potion before it can fly again.
// Every dragon has its own character, a bond with you and three flying tricks (bond.js); what it gets up to on the ground is in petlife.js.
//
// Also here: Dragonfang, the wild dragons' sword, which sits in a stone at their lair (see monsters.js for the dragons).
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { B, IS_SOLID, ITEMS, isLeaves, RUNES, RUNE_COLOR } from './blocks.js';
import { angleDiff, clamp, damp, rand, hash3 } from './util.js';
import { W, D, H, SEA } from './world.js';
import { Nav, Escort, escortSpot, followers, inTheWay, aimedAt } from './nav.js';
import { PERS, PERS_KEYS, TRICKS, BOND_NAME, levelOf, persFor, newPers } from './bond.js';
import { DragonLife, poseAct } from './petlife.js';
import { icon } from './icons.js';
import { BALAUR, BALAUR_POWER, batHead, batWings, napCloud } from './drac/balaur.js';

export const DRAGON_COLORS = {
  ember: { name: 'Ember Red', body: 0xd8402e, dark: 0x8a2018, belly: 0xffd070, belly2: 0xf0b050, wing: 0xff8a4a, wing2: 0xd85a2a, spike: 0xffe0a0, horn: 0xfff2d8, eye: 0xffe040, css: '#e04a32' },
  frost: { name: 'Frost Blue', body: 0x3a90e0, dark: 0x1e4a90, belly: 0xd8f4ff, belly2: 0xb0e0f8, wing: 0x8ad8ff, wing2: 0x4aa8e8, spike: 0xffffff, horn: 0xffffff, eye: 0x9affff, css: '#3a90e0' },
  forest: { name: 'Forest Green', body: 0x40a850, dark: 0x1e6a2a, belly: 0xf0e890, belly2: 0xd8d070, wing: 0x9ae870, wing2: 0x58b848, spike: 0xfff0a0, horn: 0xfff4d0, eye: 0xffe040, css: '#40a850' },
  gold: { name: 'Sunny Gold', body: 0xf0c030, dark: 0xb07a18, belly: 0xfff4c0, belly2: 0xffe090, wing: 0xffe080, wing2: 0xf0a830, spike: 0xffffff, horn: 0xffffff, eye: 0xff6a20, css: '#f0c030' },
  star: { name: 'Starry Purple', body: 0x7040b8, dark: 0x3a1e70, belly: 0xe0c0ff, belly2: 0xc8a0f0, wing: 0xb080ff, wing2: 0x8050d8, spike: 0xfff0ff, horn: 0xfff0ff, eye: 0x7fffd0, css: '#7040b8' },
  balaur: BALAUR, // the Night Balaur only ever hatches from the black egg in Transylvania
};
// the wild dragons that guard Dragonfang: stormy grey-green with fiery eyes
// v1.14: every colour of dragon has its own power (eggs on each island hatch into one kind; the World Tree egg lets you choose)
export const DRAGON_POWERS = {
  ember: { name: 'Fire', icon: '🔥', desc: 'Fire breath that burns night monsters.', rgb: [3, 0.9, 0.15], rgb2: [3, 2.1, 0.35], light: 0xff8a30 },
  frost: { name: 'Ice', icon: '❄️', desc: 'Icy breath that freezes night monsters so they can hardly move.', rgb: [0.6, 1.6, 3], rgb2: [1.6, 2.6, 3], light: 0x8ad8ff },
  forest: { name: 'Healing', icon: '🌿', desc: 'Leafy breath, and while it is close by it slowly heals you and your pets.', rgb: [0.6, 2.4, 0.6], rgb2: [1.8, 2.8, 0.8], light: 0x8aff8a },
  gold: { name: 'Lightning', icon: '⚡', desc: 'Crackling lightning breath that hits extra hard and stuns monsters.', rgb: [2.6, 2.4, 0.6], rgb2: [3, 3, 1.6], light: 0xffe86a },
  star: { name: 'Stardust', icon: '✨', desc: 'Sparkly stardust breath that sends night monsters to sleep.', rgb: [1.6, 0.8, 3], rgb2: [2.6, 2, 3], light: 0xc89aff },
  balaur: BALAUR_POWER,
};
// runes a dragon can wear (Pets): two slots. Each one tints its colours and gives it a new power
export const DRAGON_RUNES = {
  rune_fire: 'Hotter breath that sets monsters on fire', rune_frost: 'Its breath and fireballs freeze foes', rune_storm: 'Lightning jumps from foe to foe',
  rune_heal: 'Heals itself and you, even while flying', rune_swift: 'Flies much faster', rune_shield: 'Takes only half the damage',
  rune_light: 'Glows like a lantern after dark', rune_treasure: 'Monsters it beats drop extra coins and gems', rune_calm: 'Ptero Raiders and wild dragons leave it alone unless you attack',
};
const mixHex = (a, b, t) => { const ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255; return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t); };
// a dragon's colours with its runes mixed in: the first rune tints the wings and body, the second the spikes, horns and eyes
export function runeColors(C, runes) {
  if (!runes || !runes.length) return C; const r1 = RUNE_COLOR[runes[0]] || 0xffffff, r2 = RUNE_COLOR[runes[1] || runes[0]] || r1;
  return Object.assign({}, C, { body: mixHex(C.body, r1, 0.22), dark: mixHex(C.dark, r1, 0.2), wing: mixHex(C.wing, r1, 0.62), wing2: mixHex(C.wing2, r1, 0.55), belly: mixHex(C.belly, r2, 0.25), belly2: mixHex(C.belly2, r2, 0.25), spike: mixHex(C.spike, r2, 0.7), horn: mixHex(C.horn, r2, 0.55), eye: mixHex(C.eye, r2, 0.75) });
}
// which egg waits on top of each island's castle
export const ISLE_EGG = { classic: 'forest', xmas: 'frost', lava: 'ember', norse: 'star', egypt: 'gold', dino: 'ember', dracula: 'balaur' };
// upgrades you can buy for a dragon (Pets): three levels each
export const DRAGON_UPS = {
  power: { name: 'Power', icon: '💥', desc: 'stronger breath and fireballs', cost: [[['ruby', 2], ['crystal', 2]], [['ruby', 3], ['sunstone', 3]]] },
  wings: { name: 'Wings', icon: '🪽', desc: 'flies faster when you ride it', cost: [[['copper', 6], ['crystal', 1]], [['iron', 6], ['sunstone', 2]]] },
  scales: { name: 'Scales', icon: '🛡️', desc: 'more health', cost: [[['iron', 5], ['amethyst', 2]], [['iron', 8], ['ruby', 2]]] },
};
export const WILD_COLORS = { body: 0x4e6c76, dark: 0x24363e, belly: 0xa8c0b4, belly2: 0x90aa9e, wing: 0x6e8e8c, wing2: 0x4a6a6e, spike: 0xd0e4e0, horn: 0xe8eee4, eye: 0xff7a3a };
export const NAME_IDEAS = ['Sparky', 'Blaze', 'Ember', 'Frosty', 'Comet', 'Pebble', 'Ziggy', 'Toast'];
// sizes are in voxels (14 to a block); each stage is drawn from its own hand-tuned numbers so the baby looks like a baby
// body: ellipsoids [x,y,z, rx,ry,rz]; neck: bezier start/bend/end + radii; head: skull ellipsoid; sn: snout box; jaw: lower jaw box
// legs: pivot height, front/back z, inner x, width; tail: start/end z, height, rise, radius; wing: spread wing; fold: folded wing
export const STAGES = [
  { name: 'Baby Dragon', hp: 30, scale: 0.8,
    body: [[0, 5.6, -0.4, 3.5, 3.3, 4.4]], belly: [5.4, 0.45], back: 8.4,
    neck: [[0, 7.4, 2.2], [0, 8.8, 2.8], [0, 9.4, 3.3], 2.4, 2.2], n1: [0, 9.4, 3.3],
    head: [0, 11.5, 4.2, 3.9, 3.5, 3.5], sn: { x: 2, y0: 9, y1: 10, z0: 5, z1: 8 }, jaw: { y0: 8, y1: 8, z0: 4, z1: 7 }, eyes: 'baby', eyeY: 12,
    legs: { top: 4, fz: 2.4, bz: -2.6, fx: 1, bx: 1, w: 3, thigh: [1.6, 1.9, 1.8] }, toes: 'paw',
    tail: { z0: -4, z1: -11, y0: 4.6, dy: [-1.2, 3.6], r: 1.9, spade: 1.6 },
    wing: { x: 2, y: 8, z: 1, span: 6, chord: 5 }, fold: { zf: 1.2, zw: -0.6, zb: -3, yw: 9.4, yb: 7.8, low: 6.2 },
    horn: 2, spike: 1, frill: true },
  { name: 'Young Dragon', hp: 50, scale: 0.85,
    body: [[0, 8.4, -0.8, 4.2, 4.0, 7.0], [0, 8.9, 2.3, 4.6, 4.4, 4.6]], belly: [7.6, 0.3], back: 13.2,
    neck: [[0, 11, 4.6], [0, 15.6, 6.2], [0, 17.2, 9.6], 2.6, 2.0], n1: [0, 17.2, 9.6],
    head: [0, 18.6, 12.4, 3.3, 3.0, 3.6], sn: { x: 2, y0: 16, y1: 18, z0: 13, z1: 18 }, jaw: { y0: 14, y1: 15, z0: 11, z1: 17 }, eyes: 'young', eyeY: 19,
    legs: { top: 7, fz: 3.4, bz: -4.6, fx: 2, bx: 2, w: 3, thigh: [2.1, 2.8, 2.5], shoulder: [1.7, 2.2, 1.9] },
    tail: { z0: -7, z1: -24, y0: 8.4, dy: [-3, 1.6], r: 2.7, spade: 2 },
    wing: { x: 3, y: 12, z: 3.5, span: 13, chord: 8 }, fold: { zf: 3.5, zw: -0.5, zb: -7, yw: 16.2, yb: 10.4, low: 7.2 },
    horn: 4, spike: 1, frill: true },
  { name: 'Grown Dragon', hp: 80, scale: 1.0,
    body: [[0, 12, -1, 5.6, 5.3, 9.6], [0, 12.6, 3.4, 6.1, 5.9, 6.1]], belly: [10.6, 0.3], back: 18.4,
    neck: [[0, 15, 7], [0, 22, 9.4], [0, 24.6, 14.4], 3.4, 2.4], n1: [0, 24.6, 14.4],
    head: [0, 26.4, 17.8, 4.4, 3.8, 4.8], sn: { x: 3, y0: 23, y1: 26, z0: 19, z1: 27 }, jaw: { y0: 21, y1: 22, z0: 16, z1: 26 }, eyes: 'grown', eyeY: 27,
    legs: { top: 10, fz: 4.6, bz: -6.8, fx: 3, bx: 3, w: 4, thigh: [2.8, 3.8, 3.4], shoulder: [2.5, 3.1, 2.8] },
    tail: { z0: -9.5, z1: -35, y0: 11.4, dy: [-5.4, 2.4], r: 3.7, spade: 3 },
    wing: { x: 4, y: 16.5, z: 5, span: 24, chord: 14 }, fold: { zf: 5, zw: -1.5, zb: -10, yw: 22.5, yb: 14.5, low: 10 },
    horn: 8, spike: 2 },
];
for (const T of STAGES) T.mouth = [0, T.sn.y0 - 0.4, T.sn.z1 + 1.3];
export const GROW = [120, 360];
export const FOODS = { berry: 12, honey_cake: 25, ember_core: 30, golden_apple: 80, star_snack: 60, cooked_fish: 16, cupcake: 22, sushi: 24, pizza: 32, smoothie: 22, berry_cake: 34, bread: 14, pumpkin_pie: 28, hot_cocoa: 24, fish: 8, salmon: 10, carrot: 8 };
const EYE_IN = 0.78 / 14;
const S = 1 / 14;
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
const EYE_DARK = 0x1a1420;

// where the fire comes out (in model voxels), shared by the model builder and the fire breath
export function snout(T) { return { mouth: T.mouth }; }
const bez = (a, c, b, u, i) => (1 - u) * (1 - u) * a[i] + 2 * (1 - u) * u * c[i] + u * u * b[i];
// o.fold: also build the tidy folded wings shown on the ground (the wild dragons only ever fly)
export function dragonBuilder(C, st, o = {}) {
  const T = STAGES[st];
  return (m) => {
    const X = (s, x) => (s < 0 ? -x - 1 : x);
    // ---- body: plated belly, darker scales along the back and a ridge of spikes
    const body = m.part('body', { pivot: [0, T.body[0][1], 0] });
    for (const e of T.body) body.ell(...e, C.body);
    const [by0, bk] = T.belly;
    body.paint((x, y, z) => {
      const ax = Math.abs(x + 0.5);
      if (y < by0 + Math.max(0, z) * bk && ax < T.body[0][3] * 0.62) return (y + 64) % 2 ? C.belly : C.belly2;
      if (y > T.back - 3 && ((x + 64 + (z + 64) * 3) % 5) === 0) return C.dark;
      return null;
    });
    const rows = new Map(); // the body's outer edge on each row, so the folded wings can hug it
    for (const v of body.vox.values()) { const k = v[1] * 1000 + v[2]; const r = rows.get(k); if (!r) rows.set(k, [v[0], v[0]]); else { r[0] = Math.min(r[0], v[0]); r[1] = Math.max(r[1], v[0]); } }
    const topAt = (P, x, z) => { let y = 60; while (y > -2 && !P.has(x, y, z)) y--; return y; };
    let zmin = 99, zmax = -99; for (const v of body.vox.values()) { zmin = Math.min(zmin, v[2]); zmax = Math.max(zmax, v[2]); }
    const spikeRow = (P, z0, z1, hmax, col) => {
      for (let z = z1; z >= z0; z -= 2) {
        const k = (z1 - z) / Math.max(1, z1 - z0); const h = Math.max(1, Math.round(hmax * (0.55 + 0.6 * Math.sin(k * Math.PI))));
        for (const x of [-1, 0]) { const y = topAt(P, x, z); if (y < 0) continue; for (let i = 1; i <= h; i++) P.set(x, y + i, z, col); if (h > 1) for (let i = 1; i < h; i++) if (!P.has(x, y + i, z - 1)) P.set(x, y + i, z - 1, col); }
      }
    };
    if (st > 0 && !C.bat) spikeRow(body, zmin + 2, zmax - 3, T.spike, C.spike);
    // ---- neck: a curved column of scales with a pale throat and spikes down the back
    const [na, nc, nb, nr0, nr1] = T.neck;
    const neck = m.part('neck', { parent: 'body', pivot: na });
    const NS = 14;
    for (let i = 0; i <= NS; i++) { const u = i / NS; const r = nr0 + (nr1 - nr0) * u; neck.ell(0, bez(na, nc, nb, u, 1), bez(na, nc, nb, u, 2), r, r, r, C.body); }
    neck.paint((x, y, z) => ((!neck.has(x, y - 1, z) || !neck.has(x, y, z + 1)) && Math.abs(x + 0.5) < nr1 * 0.75 ? C.belly : null));
    for (let i = 1; i < NS && st > 0 && !C.bat; i += 2) {
      const u = i / NS; const r = nr0 + (nr1 - nr0) * u; const ty = 2 * (1 - u) * (nc[1] - na[1]) + 2 * u * (nb[1] - nc[1]), tz = 2 * (1 - u) * (nc[2] - na[2]) + 2 * u * (nb[2] - nc[2]);
      const L = Math.hypot(ty, tz) || 1; const ny = tz / L, nz = -ty / L; const cy = bez(na, nc, nb, u, 1), cz = bez(na, nc, nb, u, 2);
      for (let k = 0; k < T.spike; k++) for (const x of [-1, 0]) neck.set(x, Math.round(cy + ny * (r + 0.6 + k)), Math.round(cz + nz * (r + 0.6 + k)), C.spike);
    }
    // ---- head: skull, snout with nostrils, eyes, horns and frills
    const [hx, hy, hz, hw, hh, hl] = T.head; const sn = T.sn;
    const head = m.part('head', { parent: 'neck', pivot: T.n1 });
    head.ell(hx, hy, hz, hw, hh, hl, C.body);
    head.box(-sn.x, sn.y0, sn.z0, sn.x - 1, sn.y1, sn.z1, st === 0 ? C.belly : C.body);
    if (st > 0) for (let z = sn.z1 - 1; z <= sn.z1; z++) { head.del(-sn.x, sn.y1, z).del(sn.x - 1, sn.y1, z); }
    else head.del(-sn.x, sn.y1, sn.z1).del(sn.x - 1, sn.y1, sn.z1).del(-sn.x, sn.y0, sn.z1).del(sn.x - 1, sn.y0, sn.z1);
    for (const s of [-1, 1]) head.set(X(s, sn.x - 1), st === 0 ? sn.y1 : sn.y1 - 1, sn.z1, st === 0 ? C.body : C.dark);
    if (st > 0) { head.paint((x, y, z) => (y === sn.y0 && z >= sn.z0 ? C.belly2 : y === sn.y1 && z >= sn.z0 && z < sn.z1 - 1 && (x === -1 || x === 0) ? C.dark : null)); }
    const front = (x, y) => { let z = Math.ceil(hz + hl) + 2; while (z > hz - hl && !head.has(x, y, z)) z--; return z; };
    const side = (y, z, s) => { let x = s > 0 ? Math.ceil(hw) + 1 : -Math.ceil(hw) - 2; while (Math.abs(x) > 0 && !head.has(x, y, z)) x -= s; return x; };
    const ey = T.eyeY;
    for (const s of [-1, 1]) {
      if (T.eyes === 'baby') {
        // big round baby eyes on the front of the face: dark with a sparkle, coloured at the bottom
        const E = m.part(s < 0 ? 'eyeL' : 'eyeR', { parent: 'head', pivot: [X(s, 1) + (s < 0 ? 0 : 1), ey + 0.5, front(X(s, 1), ey) + 1] });
        for (const [i, dy, col, gl] of [[1, 1, 0xffffff, 0.6], [2, 1, EYE_DARK, 0], [1, 0, EYE_DARK, 0], [2, 0, EYE_DARK, 0], [1, -1, C.eye, 0.35], [2, -1, C.eye, 0.35]]) {
          const x = X(s, i); const y = ey + dy; E.set(x, y, front(x, y) + 1, col, gl);
        }
      } else {
        const ez = Math.round(hz + hl * (st === 1 ? 0.5 : 0.42));
        const E = m.part(s < 0 ? 'eyeL' : 'eyeR', { parent: 'head', pivot: [side(ey, ez, s) + (s < 0 ? 0 : 1), ey + (st === 1 ? 1 : 0.5), ez] });
        for (const z of [ez, ez - 1]) { const x = side(ey, z, s) + s; E.set(x, ey, z, st === 1 ? (z === ez ? C.eye : EYE_DARK) : z === ez ? C.eye : EYE_DARK, z === ez ? 0.95 : 0); if (st === 1) E.set(x, ey + 1, z, z === ez ? 0xffffff : C.eye, z === ez ? 0.5 : 0.95); }
        // a brow ridge over each eye
        for (const z of [ez + 1, ez, ez - 1]) { const x = side(ey + (st === 1 ? 2 : 1), z, s); head.set(x + s, ey + (st === 1 ? 2 : 1), z, C.dark); }
      }
      // horns sweep back from the top of the head
      const hb = st === 0 ? 1 : st === 1 ? 1 : 2; const hz0 = Math.round(hz - hl * 0.25); let y0 = topAt(head, X(s, hb), hz0);
      for (let k = 0; k < (C.bat ? 0 : T.horn); k++) {
        const x = X(s, hb + Math.round(k * (st === 0 ? 0 : 0.28))); const y = st === 0 ? y0 + 1 + k : y0 + Math.round(k * 0.55 - k * k * 0.015) + 1; const z = st === 0 ? hz0 - (k > 0 ? 1 : 0) : hz0 - k;
        const col = k === T.horn - 1 ? C.spike : C.horn; head.set(x, y, z, col);
        if (st > 0 && k < T.horn * 0.5) { head.set(x, y - 1, z, C.horn); if (st === 2) head.set(x - s, y, z, C.horn).set(x - s, y - 1, z, C.horn); }
        else if (st === 2 && k < T.horn - 1) head.set(x, y - 1, z, C.horn);
      }
      // little fin frills where ears would be (baby and young), cheek spikes when grown
      if (C.bat) { /* it has ears instead (see balaur.js) */ } else if (T.frill) { const fz = Math.round(hz - hl * 0.35); const fx = side(ey, fz, s); head.set(fx + s, ey, fz, C.wing).set(fx + s, ey + 1, fz - 1, C.wing).set(fx + s * 2, ey + 1, fz - 1, C.wing2).set(fx + s, ey - 1, fz, C.wing2); }
      else { const fz = Math.round(hz - hl * 0.55); const fy = Math.round(hy - hh * 0.35); const fx = side(fy, fz, s); for (let k = 0; k < 3; k++) head.set(fx + s * (k > 1 ? 2 : 1), fy + (k > 0 ? 1 : 0), fz - k, k === 2 ? C.spike : C.wing2); }
    }
    if (st > 0 && !C.bat) spikeRow(head, Math.round(hz - hl), Math.round(hz - hl * 0.1), 1, C.spike);
    // ---- lower jaw (opens to breathe fire); grown-ups show two fangs
    const J = T.jaw;
    const jaw = m.part('jaw', { parent: 'head', pivot: [0, J.y1 + 0.5, J.z0] });
    jaw.box(-sn.x, J.y0, J.z0, sn.x - 1, J.y1, J.z1, C.belly2);
    if (st > 0) { jaw.box(-sn.x, J.y0, J.z0, sn.x - 1, J.y0, J.z1, C.body); jaw.del(-sn.x, J.y0, J.z1).del(sn.x - 1, J.y0, J.z1); }
    if (st > 0) for (const s of [-1, 1]) head.set(X(s, sn.x - 1), sn.y0 - 1, sn.z1, 0xffffff);
    // ---- wings spread for flying: bony front edge with a thumb claw, finger bones and a scalloped membrane
    const Wg = T.wing; if (C.bat) batWings(m, T, st, C);
    for (const s of C.bat ? [] : [-1, 1]) {
      const x0 = Wg.x; const zf = Wg.z, zb = zf - Wg.chord; const tipZ = zf - Math.round(Wg.chord * 0.4);
      const wp = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s < 0 ? -x0 : x0, Wg.y, zf] });
      const wy = (k) => Wg.y + Math.round(Math.sin(k * Math.PI * 0.8) * Wg.span * 0.12);
      for (let i = 0; i <= Wg.span; i++) {
        const k = i / Wg.span; const x = X(s, x0 + i); const y = wy(k);
        const fr = zf - Math.round(k * k * Wg.chord * 0.4);
        let back = Math.round(zb + (tipZ - zb) * Math.pow(k, 1.3) + Math.abs(Math.sin(k * Math.PI * 3)) * Wg.chord * 0.14);
        if (i === Wg.span) back = fr; if (back > fr) back = fr;
        for (let z = back; z <= fr; z++) wp.set(x, y, z, z === fr ? C.dark : z - back < 2 ? C.wing2 : C.wing);
        if (st > 0 && (i === Math.round(Wg.span * 0.42) || i === Math.round(Wg.span * 0.72))) for (let z = back; z < fr; z++) wp.set(x, y, z, C.dark);
        if (st === 2 && i < Wg.span * 0.42) wp.set(x, y + 1, fr, C.dark);
      }
      const wi = Math.round(Wg.span * 0.42); wp.set(X(s, x0 + wi), wy(wi / Wg.span), zf - Math.round((wi / Wg.span) ** 2 * Wg.chord * 0.4) + 1, C.horn);
      wp.set(X(s, x0 + Wg.span), wy(1) + 1, tipZ, C.horn);
    }
    // ---- folded wings: the bony arm rises to a clawed wrist above the back and the membrane drapes down the side
    if (o.fold !== false) {
      const F = T.fold;
      for (const s of [-1, 1]) {
        const sh = rows.get(Math.round(F.yw - 3) * 1000 + Math.round(F.zf)); const px = sh ? (s > 0 ? sh[1] : sh[0]) : X(s, 2);
        const fp = m.part(s < 0 ? 'foldL' : 'foldR', { parent: 'body', pivot: [px + (s > 0 ? 1 : 0), F.yw - 3, F.zf] });
        const armY = (z) => (z >= F.zw ? F.yw - (F.yw - (F.yw - 3)) * (z - F.zw) / Math.max(1, F.zf - F.zw) : F.yb + (F.yw - F.yb) * (z - F.zb) / (F.zw - F.zb));
        for (let z = Math.round(F.zb); z <= Math.round(F.zf); z++) {
          const top = Math.round(armY(z)); const u = (z - F.zb) / (F.zf - F.zb);
          const low = Math.min(top - 1, Math.round(F.low + Math.abs(Math.sin(u * Math.PI * 2.5)) * (st + 1) * 0.9 + (1 - u) * 1.5 + (u > 0.8 ? (u - 0.8) * 12 : 0)));
          let lastX = null;
          for (let y = low; y <= top; y++) {
            const r = rows.get(y * 1000 + z); let x = r ? (s > 0 ? r[1] + 1 : r[0] - 1) : lastX; if (x === null) continue;
            if (lastX !== null && x !== lastX) { const d = x > lastX ? 1 : -1; for (let xx = lastX + d; xx !== x; xx += d) fp.set(xx, y, z, C.wing); }
            const finger = st > 0 && (z - F.zb) % 4 === 0 && y < top;
            fp.set(x, y, z, y === top ? (st ? C.dark : C.wing2) : y === low || finger ? C.wing2 : C.wing); lastX = x;
          }
          if (st > 0 && lastX !== null && Math.abs(z - F.zw) < 0.6) { fp.set(lastX, top + 1, z, C.horn); fp.set(lastX, top + 1, z + 1, C.horn); }
        }
      }
    }
    // ---- four legs: chunky thighs, sturdy shins and clawed feet
    const Lg = T.legs;
    for (const [n, s, f] of [['legFL', -1, 1], ['legFR', 1, 1], ['legBL', -1, 0], ['legBR', 1, 0]]) {
      const xi = f ? Lg.fx : Lg.bx; const xa = X(s, xi), xb = X(s, xi + Lg.w - 1); const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      const zc = f ? Lg.fz : Lg.bz; const z0 = Math.round(zc) - Math.floor((Lg.w - 1) / 2), z1 = z0 + Lg.w - 1;
      const L = m.part(n, { parent: 'body', pivot: [(x0 + x1 + 1) / 2, Lg.top, (z0 + z1 + 1) / 2] });
      const tr = f ? Lg.shoulder : Lg.thigh;
      if (tr) L.ell((x0 + x1 + 1) / 2, Lg.top - tr[1] * 0.35, (z0 + z1 + 1) / 2 - (f ? 0 : 0.4), tr[0], tr[1], tr[2], C.body);
      L.box(x0, 1, z0, x1, Lg.top, z1, C.body);
      L.box(x0, 0, z0, x1, 0, z1 + 1, st === 0 ? C.body : C.dark);
      const claws = new Set([x0, x0 + Math.round((Lg.w - 1) / 2), x1]); for (let x = x0; x <= x1; x++) if (st === 0 || claws.has(x)) L.set(x, 0, z1 + 2, st === 0 ? C.belly : C.horn);
      if (st === 0) L.box(x0, 0, z1 + 1, x1, 0, z1 + 1, C.belly);
    }
    // ---- tail in two bendy pieces with spikes along the top, ending in a spade
    const Tl = T.tail; const tm = Math.round((Tl.z0 + Tl.z1) / 2);
    const ty = (z) => { const u = (Tl.z0 - z) / (Tl.z0 - Tl.z1); return Tl.y0 + Tl.dy[0] * u + Tl.dy[1] * u * u; };
    const trad = (z) => Math.max(0.75, Tl.r * (1 - ((Tl.z0 - z) / (Tl.z0 - Tl.z1)) * 0.78));
    const t1 = m.part('tail1', { parent: 'body', pivot: [0, ty(Tl.z0), Tl.z0 + 1] });
    for (let z = Math.round(Tl.z0); z >= tm; z--) t1.ell(0, ty(z), z + 0.5, trad(z), trad(z), 0.9, C.body);
    const t2 = m.part('tail2', { parent: 'tail1', pivot: [0, ty(tm), tm] });
    for (let z = tm - 1; z >= Math.round(Tl.z1); z--) t2.ell(0, ty(z), z + 0.5, trad(z), trad(z), 0.9, C.body);
    const sy = Math.round(ty(Tl.z1)); const sc = Math.round(Tl.z1) - Math.ceil(Tl.spade);
    for (let x = -5; x <= 4; x++) for (let z = sc - 5; z <= sc + 5; z++) { const d = Math.abs(x + 0.5) + Math.abs(z - sc) * (z > sc ? 1.4 : 1); if (d <= Tl.spade + 0.5) { t2.set(x, sy, z, C.dark); if (d <= Tl.spade - 0.8) t2.set(x, sy + 1, z, C.dark); } }
    for (const P of [t1, t2]) { P.paint((x, y, z) => (!P.has(x, y - 1, z) && Math.abs(x + 0.5) < 1.2 && z > sc + 1 ? C.belly : null)); }
    if (st > 0 && !C.bat) { spikeRow(t1, tm, Math.round(Tl.z0) - 1, T.spike, C.spike); spikeRow(t2, sc + 3, tm - 1, Math.max(1, T.spike - 1), C.spike); }
    if (C.bat) batHead(m, T, st, C);
  };
}
// the dragon egg: cream with colourful speckles; cracks spread with every tap
function eggBuilder(crack, kind) {
  return (m) => {
    const e = m.part('egg', { pivot: [0, 0, 0] }); const C = kind && DRAGON_COLORS[kind];
    e.ell(0, 6.5, 0, 4.6, 6.5, 4.6, C ? (C.bat ? 0x1c1628 : C.belly) : 0xf2e6cc); if (C && C.bat) { e.paint((x, y, z) => { const h = hash3(x + 7, y, z, 11); return h < 0.2 ? 0x2e2440 : h < 0.26 ? 0x5a1c34 : null; }); for (const s of [-1, 1]) for (const [x, y] of [[-2, 7], [-3, 8], [-2, 8]]) { let zz = 6; const X0 = s < 0 ? x : -x - 1; while (zz > 0 && !e.has(X0, y, zz)) zz--; e.set(X0, y, zz, 0xff3020, 1.5); } } else
    if (C) e.paint((x, y, z) => { const h = hash3(x + 7, y, z, 11); return h < 0.16 ? C.body : h < 0.24 ? C.wing : h < 0.27 ? [C.eye, 0.6] : null; });
    else e.paint((x, y, z) => { const h = hash3(x + 7, y, z, 11); return h < 0.1 ? 0xe0603a : h < 0.17 ? 0x3a90e0 : h < 0.23 ? 0x50b050 : h < 0.27 ? 0xb070e0 : null; });
    if (crack > 0) {
      const reach = [0, 0.9, 2.1, 3.3][crack];
      e.paint((x, y, z) => {
        if (!e.surface(x, y, z)) return null; const a = Math.atan2(z + 0.5, x + 0.5); const da = Math.abs(angleDiff(a, Math.PI / 2));
        const yy = 6 + Math.round(Math.sin(a * 7) * 1.3); if (da > reach) return null;
        if (y === yy || (crack >= 2 && y === yy + 1 && (x + z) % 3 === 0)) return crack >= 3 ? [0xffd070, 0.9] : 0x4a3424;
        return null;
      });
      if (crack >= 3) e.del(-1, 12, 0).del(0, 12, -1);
    }
  };
}
// Dragonfang: a blue-silver blade with a glowing rune line, a wing-shaped golden guard and a red jewel
function fangBuilder(m) {
  const p = m.part('sword', { pivot: [0, 0, 0] });
  p.box(-2, -3, 0, 0, 17, 0, 0xd8e4f0); p.box(-2, -3, 0, -2, 17, 0, 0xa8bcd4); p.set(-1, -4, 0, 0xd8e4f0);
  for (let y = -1; y <= 16; y += 2) p.set(-1, y, 0, 0x6ad8ff, 0.9);
  for (let x = -7; x <= 5; x++) { p.set(x, 18, 0, 0xffc83a); if (Math.abs(x + 1) >= 3) p.set(x, 19, 0, 0xffc83a); }
  p.set(-8, 19, 0, 0xffc83a).set(-8, 20, 0, 0xfff0a0).set(6, 19, 0, 0xffc83a).set(6, 20, 0, 0xfff0a0); p.set(-1, 18, 0, 0xff3a3a, 0.9);
  p.box(-2, 19, 0, 0, 19, 0, 0xffc83a); p.box(-1, 20, 0, -1, 25, 0, 0x7a2020); for (const y of [21, 23, 25]) p.set(-1, y, 0, 0xffc83a);
  p.box(-2, 26, 0, 0, 27, 0, 0xff3a3a, 0.9); p.set(-1, 28, 0, 0xffc83a);
  // give it some thickness from the side
  for (const v of [...p.vox.values()]) if (v[1] >= 18) p.set(v[0], v[1], 1, v[3], v[4]);
}

export function dragonfangModel() { const inst = instantiate('dragonfang_stone', fangBuilder, makeCreatureMaterial()); inst.root.scale.setScalar(0.75); return inst.root; }
const ACTS = ['guard', 'show', 'shake', 'stretch', 'nuzzle', 'look', 'bow', 'spin', 'hop', 'sneeze', 'roll', 'tease', 'hide', 'preen', 'yawn', 'sniff', 'scratch', 'dance', 'roarback', 'beg'];
const MOUNT = { seat: [0, 1.4, 0.3], cam: 10, half: [1.3, 2.2] };
const HOME_OFF = [[-2.6, 2.4], [-3.6, 3.2], [-6, 4.5]];
export const stageOf = (xp) => (xp >= GROW[1] ? 2 : xp >= GROW[0] ? 1 : 0);

export class Dragon {
  constructor(g, o = {}) {
    this.g = g; this.id = 'dragon'; this.kind = 'dragon'; this.type = 'dragon'; this.isDog = false; this.isDragon = true; this.ownMode = true; this.key = 'R';
    this.name = String(o.name || 'Sparky').slice(0, 14); this.color = DRAGON_COLORS[o.color] ? o.color : 'ember';
    this.xp = o.xp || 0; this.stage = clamp(o.stage ?? stageOf(this.xp), 0, 2);
    this.mode = ['follow', 'attack', 'stay'].includes(o.mode) ? o.mode : 'follow'; this.with = !o.home; this.injured = !!o.injured;
    this.runes = Array.isArray(o.runes) ? o.runes.filter((r) => RUNES.includes(r)).slice(0, 2) : []; this.summonT = 0; this.sparkT = 0; this.runeHealT = 2; this.mat = makeCreatureMaterial(); this.pos = new THREE.Vector3(); this.yaw = 0; this.h = 0; this.pitch = 0; this.roll = 0; this.t = rand(0, 10);
    this.speed = 0; this.vy = 0; this.vel = new THREE.Vector3(); this.onGround = true; this.air = false; this.flapT = 0; this.flapAmp = 0; this.climbT = 0;
    this.happyT = 0; this.sitT = 0; this.napT = 0; this.regenT = 0; this.xpT = 0; this.atkT = 1.5; this.breathT = 0; this.breathing = false; this.target = null; this.retargetT = 0;
    this.wanderT = 0; this.wanderTo = null; this.leaveT = 0; this.stuckT = 0; this.lunge = false; this.fire = 1; this.fireCool = 0; this.growT = 0; this.pendingGrow = false; this.rider = false;
    this.thr = 0; this.spin = 0; this.jaw = 0; this.idleT = 0; this.lastP = new THREE.Vector3(); this.flapSnd = 0; this.ownFire = 0;
    this.pers = PERS[o.pers] ? o.pers : persFor(this.name, this.color); this.fav = !!o.fav; this.bond = Number.isFinite(o.bond) ? Math.max(0, o.bond) : Math.min(110, Math.round(this.xp * 0.12 + this.stage * 18 + (o.up ? (o.up.power | 0) + (o.up.wings | 0) + (o.up.scales | 0) : 0) * 8)); if (o.fresh) { this.pers = newPers(o.used || []); this.bond = 0; }
    this.cds = [0, 0, 0]; this.gain = {}; this.tum = 0; this.snackT = 0; this.wetK = 0; this.act = null; this.actT = 0; this.actK = 0; this.openW = 0; this.shut = 0; this.blinkT = rand(1, 4); this.blink = 0; this.lookAt = null; this.FOODS = FOODS; this.life = new DragonLife(this);
    this.mom = 0; this.turnV = 0; this.bank = 0; this.tuck = 0; this.tuckT = 0; this.sup = 0; this.supT = 0; this.supOn = false; this.brl = null; this.safeT = 0; this.fastT = 0; this.fastK = 1; this.auto = null; this.skim = 0; this.glide = 0; this.autoRoll = rand(14, 30); this.swoop = null;
    const up = o.up || {}; this.up = { power: clamp(up.power | 0, 0, 2), wings: clamp(up.wings | 0, 0, 2), scales: clamp(up.scales | 0, 0, 2) }; this.healT = 4;
    this.buildModel();
    this.maxHp = this.hpFor(this.stage); this.hp = this.injured ? 0 : clamp(o.hp ?? this.maxHp, 1, this.maxHp);
  }
  get C() { return DRAGON_COLORS[this.color]; }
  get P() { return PERS[this.pers]; }
  get level() { return levelOf(this.bond); }
  // ---- the bond: it only ever grows.  why: each kind of thing you do together counts again after `cd` seconds
  love(n, why, cd = 0) {
    const g = this.g; if (this.puppet || n <= 0 || (this.gain[why] || 0) > this.t) return 0; if (cd) this.gain[why] = this.t + cd; const was = this.level; this.bond += n; g.ui.petsKey = ''; if (this.level > was) this.levelUp(); return n;
  }
  levelUp() {
    const g = this.g, l = this.level, n = this.name, T = l >= 2 && l <= 4 ? TRICKS[this.color][l - 2] : null, touch = g.touchUI && g.touchUI.on; this.happyT = 5; if (!this.air && this.root.visible && g.riding !== this) this.life.go('dance');
    g.audio.sfx('levelup'); this.voice('show'); g.vfx.burst('hearts', this.center(tv).setY(this.pos.y + this.height + 0.4), 24); g.vfx.burst('success', this.center(tv), 40, { speed: 0.8 });
    const text = T ? `It learned a flying trick: <b>${T.name}</b>. ${this.stage < 2 ? `You can use it as soon as ${n} is big enough to ride.` : touch ? 'Tap its picture while you fly.' : `Press ${l - 1} while you fly.`}` : l >= 5 ? `${touch ? 'Keep the stick pushed right up' : 'Keep Shift down'} and ${n} flies faster than sound. ${touch ? 'Tap the whistle' : 'Whistle with Z'} and it comes, wherever it is. Fall, and it catches you.` : '';
    setTimeout(() => { if (g.ui.hud && g.ui.hud.card) g.ui.hud.card(g.petIcon('dragon', this.color), `You and ${n}`, BOND_NAME[l - 1], text, { ms: 6500, long: true }); }, 500); g.save && g.save();
  }
  get power() { return DRAGON_POWERS[this.color] || DRAGON_POWERS.ember; }
  hpFor(st) { return Math.round(STAGES[st].hp * (1 + 0.3 * (this.up ? this.up.scales : 0))); }
  // buy the next level of an upgrade with gems from your bag
  upgrade(k) {
    const g = this.g, U = DRAGON_UPS[k]; if (!U) return false; const lv = this.up[k]; if (lv >= 2) return false; const need = U.cost[lv];
    if (!need.every(([it, n]) => g.inv.count(it) >= n)) { g.ui.toast(`You need ${need.map(([it, n]) => `${n} ${ITEMS[it].name}`).join(' and ')}`, 'fail'); return false; }
    for (const [it, n] of need) g.inv.take(it, n); this.up[k] = lv + 1;
    if (k === 'scales') { const f = this.hp / this.maxHp; this.maxHp = this.hpFor(this.stage); if (!this.injured) this.hp = Math.max(1, Math.round(this.maxHp * f)); }
    g.audio.sfx('evolve'); g.vfx.burst('success', this.center(tv), 40, { speed: 1 }); g.ui.toast(`${this.name}'s ${U.name} is now level ${lv + 2}!`, 'bonus'); g.ui.petsKey = ''; g.save && g.save(); return true;
  }
  get def() { return MOUNT; }
  get tired() { return this.injured; }
  get stageName() { return STAGES[this.stage].name; }
  get canRide() { return this.stage >= 2 && !this.injured && this.growT <= 0; }
  get nextXp() { return this.stage < 2 ? GROW[this.stage] : null; }
  canFight() { return !this.injured && this.hp > 0 && this.growT <= 0; }
  buildModel() {
    const g = this.g; const keep = this.root ? this.pos.clone() : null; const vis = this.root ? this.root.visible : true;
    if (this.root) g.scene.remove(this.root);
    const soft = this.C.bat && g.settings.spooky === 'gentle', base = soft ? { ...this.C, eye: 0xffd070 } : this.C; // (Spooky: Gentle gives it friendly amber eyes)
    const inst = instantiate(`dragon_${this.color}${soft ? '_soft' : ''}_${this.stage}${this.runes.length ? '_' + this.runes.join('-') : ''}`, dragonBuilder(runeColors(base, this.runes), this.stage), this.mat);
    const sc = STAGES[this.stage].scale; this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.root.scale.setScalar(sc); this.root.rotation.order = 'YXZ';
    this.height = inst.height * sc; this.radius = [0.55, 0.95, 1.8][this.stage];
    if (keep) this.root.position.copy(keep); this.pos = this.root.position; this.root.rotation.y = this.yaw; this.root.visible = vis;
    this.mouthLocal = STAGES[this.stage].mouth;
    g.scene.add(this.root);
  }
  setColor(c) { if (!DRAGON_COLORS[c] || c === this.color) return; this.color = c; this.buildModel(); this.g.ui.petsKey = ''; }
  hasRune(r) { return this.runes.includes(r); }
  setRunes(list) { this.runes = list.filter((r) => RUNES.includes(r)).slice(0, 2); this.buildModel(); this.g.ui.petsKey = ''; this.g.vfx.burst('success', this.center(tv), 30, { speed: 0.8 }); }
  // rune magic that works whether it is following you or carrying you: sparkles, healing and a lantern glow at night
  runeTick(dt) {
    const g = this.g; if (!this.runes.length) return;
    this.sparkT -= dt; if (this.sparkT < 0) { this.sparkT = 0.25; const r = this.runes[Math.floor(Math.random() * this.runes.length)]; const c = RUNE_COLOR[r] || 0xffffff; const k = [0.4, 0.8, 1.6][this.stage]; g.vfx.glow.add(this.pos.x + rand(-k, k), this.pos.y + rand(0.3, 1.4) * (1 + this.stage * 0.6), this.pos.z + rand(-k, k), 0, rand(0.3, 0.8), 0, rand(0.8, 1.4), rand(0.06, 0.12), ((c >> 16) & 255) / 110, ((c >> 8) & 255) / 110, (c & 255) / 110, -0.2, 1.2); }
    if (this.hasRune('rune_heal') && !this.injured) { this.runeHealT -= dt; if (this.runeHealT <= 0) { this.runeHealT = 4; if (this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + Math.max(1, Math.round(this.maxHp * 0.04))); const P = g.player.pos; if (g.health && !g.health.full && g.health.down <= 0 && (g.riding === this || this.pos.distanceTo(P) < 9)) { g.health.heal(1); g.vfx.burst('heal', tv.set(P.x, P.y + 1, P.z), 6); } } }
    if (g.lights) { if (this.hasRune('rune_light') && g.sky && g.sky.isNight && (this.with || g.riding === this) && this.root.visible) g.lights.setExtra('dragonglow', this.pos.x, this.pos.y + 1.5 + this.stage * 0.6, this.pos.z, 0xfff0c8, 2.6, 15); else g.lights.clearExtra('dragonglow'); }
  }
  // what the runes add to its breath and fireballs
  runeFx() { return { burn: this.hasRune('rune_fire'), mult: this.hasRune('rune_fire') ? 1.35 : 1, freeze: this.hasRune('rune_frost') ? 2 : 0, zap: this.hasRune('rune_storm') }; }
  center(v) { return v.set(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z); }
  hitTest(p) { return this.root.visible && this.center(tv3).distanceTo(p) < this.radius + 0.3; }
  mouth(out) {
    this.root.updateMatrixWorld(); const M = this.mouthLocal, hp = STAGES[this.stage].n1;
    return this.parts.head.localToWorld(out.set((M[0] - hp[0]) * S, (M[1] - hp[1]) * S, (M[2] - hp[2]) * S));
  }
  // where the dragon sleeps: just beside the pets' garden
  homeSpot() { const own = this.g.homes && this.g.homes.spotFor('dragon'); if (own) return own; const Hm = (this.owner || this.g.pets).home; const o = HOME_OFF[this.stage]; return { x: Hm.x + o[0], y: Hm.y, z: Hm.z + o[1] }; }
  goHomeNow() {
    const g = this.g; g.vfx.burst('sparkle', this.center(tv), 14); const s = this.homeSpot(); const f = g.world.floorBelow(s.x, s.y + 4, s.z, 10);
    this.pos.set(s.x, f > 0 ? f : s.y, s.z); this.vy = 0; this.air = false; this.target = null; this.wanderTo = null; this.wanderT = rand(3, 8); this.leaveT = 0; this.stopBreath();
  }
  // how it walks with you: on your left and a little behind, further out the bigger it gets
  get wide() { return [0.5, 1.0, 2.0][this.stage]; }
  walking() { if (!this.nav) { this.nav = new Nav({ up: 1, down: 5, swim: true }); this.esc = new Escort({}); } const st = this.stage; Object.assign(this.esc.o, { side: -1, dist: [2.6, 3.9, 6.2][st], size: this.wide, tall: st ? 2 : 1, up: 1, ang: [122, 124, 130][st], leash: [1.6, 2.4, 3.6][st] }); return this.esc; }
  place(P = this.g.player.pos, dist = [2.4, 3.2, 4.6][this.stage]) {
    const g = this.g; if (P === g.player.pos) { const e = this.walking(); e.reset(); const s = escortSpot(g, P, { ...e.o, others: followers(g, this) }); if (s) { this.pos.set(s.x, s.y, s.z); this.vy = 0; this.air = false; this.yaw = g.player.yaw + Math.PI; return; } }
    const a = g.player.yaw - Math.PI * 0.28; const x = clamp(P.x + Math.sin(a) * dist, 2, W - 2), z = clamp(P.z + Math.cos(a) * dist, 2, D - 2);
    const f = g.world.floorBelow(x, P.y + 3, z, 14); this.pos.set(x, f > 0 ? f : P.y, z); this.vy = 0; this.air = false; this.yaw = g.player.yaw + Math.PI;
  }
  comeBack() {
    const g = this.g, P = g.player.pos; const a = g.player.yaw + rand(-0.5, 0.5); const x = clamp(P.x + Math.sin(a) * 14, 2, W - 2), z = clamp(P.z + Math.cos(a) * 14, 2, D - 2);
    const f = g.world.floorBelow(x, P.y + 8, z, 24); if (this.stage > 0 && !this.injured) { this.pos.set(x, Math.max(f, P.y) + 6, z); this.air = true; } else if (f > 0 && Math.abs(f - P.y) < 6) this.pos.set(x, f, z); else this.place();
    this.vy = 0; this.happyT = 2; this.napT = 0; this.sitT = 0; g.vfx.burst('sparkle', this.center(tv), 14);
  }
  sendHome() { this.stopBreath(); }
  // its own voice: the brave one roars deep, the cheeky one trills, the sleepy one can hardly be bothered
  voice(what) { const g = this.g, v = this.P.voice, st = this.stage; if (what !== 'attack' && this.pers === 'cheeky') { g.audio.sfx('trill', st === 0 ? 1.5 : st === 1 ? 1 : 0.7); return; } if (what !== 'attack' && this.pers === 'sleepy') { g.audio.sfx('yawn', v * [1.9, 1.3, 1][st]); return; } if (st === 0) g.audio.sfx('chirp', (what === 'attack' ? 1.2 : 1) * v); else g.audio.sfx('roar', (st === 1 ? 1.5 : what === 'attack' ? 1 : 1.2) * v); }
  // a stroke, or whatever tasty thing you are holding out
  pet() {
    const g = this.g, k = g.inv.selected(); if (k && FOODS[k] && g.inv.count(k) > 0) return this.feed(k, true);
    this.happyT = 3; this.sitT = 0; this.napT = 0; if (this.stage === 0) { g.audio.sfx('chirp', 1.1 * this.P.voice); g.audio.sfx('purr'); } else { g.audio.sfx('purr'); this.voice('pet'); }
    g.vfx.burst('hearts', this.center(tv).setY(this.pos.y + this.height + 0.3), 10); this.love(3, 'stroke', 18); if (this.life.k !== 'dance') this.life.go({ brave: 'nuzzle', cheeky: 'roll', shy: 'nuzzle', proud: 'show', greedy: 'nuzzle', sleepy: 'yawn' }[this.pers], {}); g.quests && g.quests.add('pet', 1); return true;
  }
  // ---- health
  hurt(n) {
    const g = this.g; if (this.injured || this.growT > 0 || this.safeT > 0) return; if (this.hasRune('rune_shield')) n = Math.ceil(n / 2); this.hp = Math.max(0, this.hp - n);
    const u = this.mat.userData.u; u.uFlashColor.value.setRGB(2, 0.4, 0.4); u.uFlash.value = 1.2;
    if (this.hp <= 0) {
      this.injured = true; this.target = null; this.stopBreath(); g.audio.sfx('whimper'); g.ui.petsKey = '';
      g.ui.toast(g.riding === this ? `${this.name} is hurt and glides down to the ground! It needs a Restore Potion before it can fly again.` : `${this.name} is hurt! Give ${this.name} a Restore Potion to make it better.`, 'fail', g.itemIcon('restore_potion'));
    }
  }
  heal(frac) { if (this.injured) return false; this.hp = Math.min(this.maxHp, this.hp + Math.ceil(this.maxHp * frac)); this.g.vfx.burst('heal', this.center(tv), 16); return true; }
  restore() { this.injured = false; this.hp = this.maxHp; this.happyT = 2.5; this.g.vfx.burst('heal', this.center(tv), 30); this.g.vfx.burst('hearts', this.center(tv).setY(this.pos.y + this.height + 0.3), 10); this.g.ui.petsKey = ''; }
  // ---- growing up
  gainXP(n) { if (n <= 0) return; this.xp += n; if (this.stage < 2 && this.xp >= GROW[this.stage]) this.pendingGrow = true; this.g.ui.petsKey = ''; }
  // hand: you hold it out yourself (it means more than something from the menu)
  feed(k, hand = false) {
    const g = this.g; if (!FOODS[k]) return false; if (!g.inv.take(k)) { g.ui.toast(`You don't have any ${ITEMS[k].name}`, 'fail'); return false; } const n = this.name, fav = this.P.food === k, full = this.tum >= 5; this.tum += 1; const it = ITEMS[k].name;
    this.happyT = fav ? 5 : 3; g.audio.sfx('nibble', 0.6); setTimeout(() => { g.audio.sfx('nibble', 0.7); this.voice('show'); }, 250); this.jaw = 1; g.vfx.burst('hearts', this.center(tv).setY(this.pos.y + this.height + 0.3), fav ? 22 : 8); if (this.pers === 'greedy' || fav) this.snackT = 60;
    if (k === 'ember_core') g.vfx.burst('ember', this.center(tv), 16, { speed: 1 }); if (this.injured && k === 'golden_apple') this.restore(); else if (!this.injured) this.hp = Math.min(this.maxHp, this.hp + Math.ceil(this.maxHp * 0.3));
    if (hand && g.quests) g.quests.add('feed', 1); const before = this.stage; this.gainXP(FOODS[k]); this.love((fav ? 14 : k === 'golden_apple' || k === 'star_snack' ? 9 : 4) * (hand ? 1.25 : 1) * (full && !fav ? 0.25 : 1), 'feed');
    if (fav && !this.fav) { this.fav = true; g.ui.toast(`${it} is ${n}'s favourite food!`, 'bonus', g.itemIcon(k)); } else if (full && !fav) { g.audio.sfx('burp', this.P.voice); g.vfx.burst('smoke', this.mouth(tv), 3); g.ui.toast(`${n} is full up!`, '', g.itemIcon(k)); } else g.ui.toast(this.stage >= 2 ? `Yum! ${n} loves it` : `${n} grows a bit (+${FOODS[k]})`, 'bonus', g.itemIcon(k));
    if (fav && !this.air) this.life.go('dance'); if (before < 2 && this.pendingGrow) g.ui.hint(`${n} is ready to grow! Close the window to watch.`, 4000);
    return true;
  }
  evolveNow() { if (this.stage >= 2) return false; this.xp = Math.max(this.xp, GROW[this.stage]); this.pendingGrow = true; return true; }
  startGrow() { const g = this.g; this.pendingGrow = false; this.growT = 3; this.grew = false; this.stopBreath(); this.air = false; g.audio.sfx('evolve'); g.ui.banner(`${this.name} is growing!`, 'Look at it glow…', 2600); }
  growing(dt) {
    const g = this.g; this.growT -= dt; const u = this.mat.userData.u; u.uFlashColor.value.setRGB(2.2, 2.1, 1.6); u.uFlash.value = 0.6 + Math.abs(Math.sin(this.growT * 7)) * (this.growT < 1.2 ? 1.6 : 0.8);
    this.yaw += dt * (4 - this.growT) * 1.4; this.root.rotation.set(0, this.yaw, 0);
    if (Math.random() < dt * 30) g.vfx.burst('sparkle', this.center(tv), 1, { speed: 0.6 });
    if (!this.grew && this.growT < 1) {
      this.grew = true; this.stage = Math.min(2, stageOf(this.xp)); const f = this.hp / this.maxHp; this.buildModel(); this.maxHp = this.hpFor(this.stage); this.hp = Math.max(1, Math.round(this.maxHp * Math.max(f, 0.6)));
      g.vfx.burst('success', this.center(tv), 60, { speed: 1 }); g.vfx.burst('ember', this.center(tv), 30, { speed: 1.4 }); g.audio.sfx('roar', this.stage === 2 ? 0.9 : 1.4); g.audio.sfx('fanfare'); g.shake = Math.max(g.shake || 0, 0.4);
      g.ui.banner(`${this.name} grew into a ${this.stageName}!`, this.stage === 2 ? `Press ${g.touchUI && g.touchUI.on ? '✋' : 'E'} next to ${this.name} to climb on and fly!` : 'It can fly a little now, and its fireballs are bigger!', 4200);
      g.save && g.save(); g.ui.petsKey = '';
    }
    if (this.growT <= 0) { this.growT = 0; u.uFlash.value = 0; this.happyT = 3; if (this.stage === 2 && !g._rideTip) { g._rideTip = true; g.ui.hint(`Walk up to ${this.name} and press ${g.touchUI && g.touchUI.on ? '✋' : 'E'} to fly! Hold click to breathe fire, right-click for fireballs.`, 9000); } }
    this.animate(dt);
  }
  get might() { const S = this.owner && this.owner.sense; return (this.C.bat ? (this.g.sky.isNight ? 1.4 : 0.9) : 1) * this.P.fight.dmg * (1 + 0.06 * (this.level - 1)) * (this.pers === 'shy' && S && S.weak ? 1.7 : 1); }
  // ---- fire
  stopBreath() { if (this.breathing) { this.breathing = false; this.g.audio.flame(false); } this.g.combat && this.g.combat.stopBreath(); }
  breathe(dt, on, aim) {
    const g = this.g; this.ownFire = Math.max(0, this.ownFire - dt);
    if (!on || !this.canFight() || this.fire <= 0.02 || this.stage === 0) { if (this.breathing) this.stopBreath(); if (!on) this.fire = Math.min(1, this.fire + dt * 0.2); else if (this.fire <= 0.02 && g.riding === this) this.outOfFire(); return false; }
    if (!this.breathing) { this.breathing = true; g.audio.flame(true); g.audio.sfx('roar', this.stage === 2 ? 1 : 1.4); }
    this.fire = Math.max(0, this.fire - dt * 0.2); this.jaw = 1; this.ownFire = 0.2;
    const from = this.mouth(tv).clone(); const dir = aim ? tv2.copy(aim).sub(from).normalize() : tv2.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch) - 0.2, Math.cos(this.yaw) * Math.cos(this.pitch)).normalize();
    g.combat.breath(from, dir, dt, (this.stage === 2 ? 11 : 6.5) * (1 + 0.15 * this.up.power), ((this.stage === 2 ? 2 : 1) + this.up.power * 0.5) * this.might, 'dragon', this.color, this.runeFx());
    return true;
  }
  outOfFire() { const g = this.g; if (performance.now() - (this._oofT || 0) > 3000) { this._oofT = performance.now(); g.ui.toast(`${this.name} is out of puff! Its fire comes back in a moment.`, 'fail'); } }
  shoot(at, riding = false) {
    const g = this.g; if (this.fireCool > 0 || !this.canFight()) return false; const cost = 0.12;
    if (this.fire < cost) { if (riding) this.outOfFire(); return false; }
    const st = this.stage; this.fire -= cost; this.fireCool = (riding ? 0.5 : [1.5, 1.2, 0.9][st]) / (riding ? 1 : this.P.fight.rate);
    const from = this.mouth(tv).clone(); const dir = tv2.copy(at).sub(from).normalize();
    const fx = this.runeFx();
    g.combat.spawn('fireball', from, dir.multiplyScalar([16, 22, 32][st]), { owner: 'player', by: 'dragon', dmg: Math.round([2, 4, 8][st] * (1 + 0.4 * this.up.power) * (this.color === 'gold' ? 1.25 : 1) * fx.mult * (fx.zap ? 1.15 : 1) * this.might), blast: st ? [0, 1.1, 2.0][st] : undefined, freeze: Math.max(this.color === 'frost' ? 2 : this.color === 'star' ? 1.5 : 0, fx.freeze) });
    g.audio.sfx('fx_ember', 0.9); if (st && Math.random() < 0.5) g.audio.sfx('roar', st === 2 ? 1.1 : 1.5); this.jaw = 1;
    return true;
  }
  // ---- which monster to go after: night monsters near you, or a wild dragon that is cross with you
  pickTarget() {
    const g = this.g, P = g.player.pos; if (!g.monsters) return null; let best = null, bd = 1e9;
    for (const m of g.monsters.list) {
      if (!m.alive || m.leaving) continue; const wild = !!m.def.dragon; const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z);
      if (wild ? !(m.angry > 0) || d > 40 : d > 18 || Math.abs(m.pos.y - P.y) > 8) continue;
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }
  // ---------------------------------------------------------------- pet brain
  update(dt, c) {
    const g = this.g; if (g.riding === this) { if (c) this.fly(dt, c); return; }
    this.clocks(dt); this.sup = 0; this.supOn = false; this.supT = 0; this.mom = 0; this.brl = null; this.auto = null; this.openW = 0; this.shut = 0; this.lookAt = null; if (this.happyT > 0) this.happyT -= dt; if (this.fireCool > 0) this.fireCool -= dt; if (this.atkT > 0) this.atkT -= dt; this.jaw = Math.max(0, this.jaw - dt * 2);
    if (this.growT > 0) return this.growing(dt);
    if (this.lunge) { this.animate(dt); return; }
    const riding = !!g.riding && this.with; this.root.visible = !riding; if (riding) { if (this.life.k) this.life.end(); this.stopBreath(); if (g.lights) g.lights.clearExtra('dragonglow'); return; }
    this.runeTick(dt);
    const w = g.world, P = g.player.pos, S = this.owner && this.owner.sense, M = this.P; const busy = g.state === 'battle'; if (busy && this.life.k) this.life.end();
    if (this.pendingGrow && g.state === 'play' && !busy) this.startGrow();
    this.regenT += dt; if (this.regenT > 3) { this.regenT = 0; if (!this.injured && this.hp < this.maxHp) this.hp++; }
    if (this.with && !this.injured && g.state === 'play') { this.xpT += dt; if (this.xpT > 15) { this.xpT = 0; this.gainXP(1); this.love(0.5, 'time'); } }
    // rain on a fire dragon turns to steam
    if (S && S.rain && !this.air) { const open = !w.light || (w.light.get(Math.floor(this.pos.x), Math.min(95, Math.floor(this.pos.y + this.height)), Math.floor(this.pos.z)) & 15) > 13; if (open) { this.wetK = Math.min(1, this.wetK + dt * 0.1); if (this.color === 'ember' && Math.random() < dt * 5) g.vfx.soft.add(this.pos.x + rand(-0.6, 0.6) * (this.stage + 0.6), this.pos.y + this.height * 0.75, this.pos.z + rand(-0.6, 0.6) * (this.stage + 0.6), rand(-0.2, 0.2), rand(0.8, 1.5), rand(-0.2, 0.2), rand(0.7, 1.3), rand(0.12, 0.22), 0.95, 0.97, 1, -0.3, 0.8, 0.5); } } else this.wetK = Math.max(0, this.wetK - dt * 0.03);
    if (!this.breathing) this.fire = Math.min(1, this.fire + dt * 0.15);
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz);
    // a forest dragon close by slowly heals you and your pets
    if (this.color === 'forest' && this.with && !this.injured && g.state === 'play') { this.healT -= dt; if (this.healT <= 0) { this.healT = 5; if (d < 8 && g.health && !g.health.full && g.health.down <= 0) { g.health.heal(1 + this.up.power); g.vfx.burst('heal', tv.set(P.x, P.y + 1, P.z), 8); } if (g.pets) for (const p of g.pets.list) if (p !== this && p.with && !p.injured && p.hp < p.maxHp && p.pos.distanceTo(this.pos) < 8) p.heal(0.08); } }
    const moved = this.lastP.distanceTo(P); this.lastP.copy(P); this.idleT = moved < dt * 0.6 ? this.idleT + dt : 0;
    if (this.snatch) { g.claws.snatching(this, dt); return; } if (this.grip) this.grip = 0; if (this.swoop) { this.swooping(dt); return; }
    if (this.with && this.mode !== 'stay' && (d > 44 || Math.abs(P.y - this.pos.y) > 22) && !busy && this.leaveT <= 0) { if (this.life.k) this.life.end(); this.place(); return; }
    const canFly = this.stage > 0 && !this.injured; let goal = null, want = 0, fly = false, ty = null, face = null; let breath = false;
    const floorAt = (x, z, y) => { const f = w.floorBelow(x, y + 2, z, 40); const wat = w.get(Math.floor(x), SEA, Math.floor(z)) === B.WATER && f <= SEA + 0.1; return wat ? SEA + 0.35 : f; };
    if (this.leaveT > 0) {
      if (this.life.k) this.life.end(); this.leaveT -= dt; const hs = this.homeSpot(); goal = hs; want = canFly ? 10 : 5; fly = canFly; ty = floorAt(this.pos.x, this.pos.z, this.pos.y) + 9;
      if (this.leaveT <= 0 || d > 22 || Math.hypot(hs.x - this.pos.x, hs.z - this.pos.z) < 3) { this.goHomeNow(); return; }
    } else if (!this.with) {
      // at home: snooze by the garden, wander a little, look up when you visit
      const hs = this.homeSpot(); if (Math.hypot(hs.x - this.pos.x, hs.z - this.pos.z) > 30) { this.goHomeNow(); return; }
      this.wanderT -= dt;
      if (d < 6 && !busy) { face = Math.atan2(dx, dz); this.sitT += dt; this.napT = 0; }
      else if (this.wanderTo) { goal = this.wanderTo; want = 1.4; if (Math.hypot(goal.x - this.pos.x, goal.z - this.pos.z) < 0.9) { this.wanderTo = null; this.wanderT = rand(6, 16); } }
      else if (this.wanderT < 0) { const a = rand(0, Math.PI * 2), r = rand(0, 4); this.wanderTo = { x: hs.x + Math.cos(a) * r, z: hs.z + Math.sin(a) * r }; }
      else { this.sitT += dt; if (this.sitT > (this.C.bat ? (g.sky.isNight ? 1e9 : 5) : 10)) this.napT += dt; }
    } else if (busy) { this.sitT = 0; face = this.yaw; }
    else {
      if (this.mode === 'attack' && this.canFight()) { this.retargetT -= dt; if (this.retargetT <= 0 || (this.target && !this.target.alive)) { this.retargetT = 0.5; const had = this.target; this.target = this.pickTarget(); if (had && !had.alive && !this.target) { if (this.pers === 'proud' && !this.air) this.life.go('show'); else if (this.pers === 'cheeky' && !this.air) this.life.go('spin'); } } }
      else this.target = null;
      const T = this.target, F = M.fight; if (T && this.life.k) this.life.end();
      if (T) {
        const tc = T.center(tv3).clone(); const R = [3, 6, 9][this.stage] * F.range + (T.radius || 0.5); const tdx = tc.x - this.pos.x, tdz = tc.z - this.pos.z, td = Math.hypot(tdx, tdz);
        face = Math.atan2(tdx, tdz); this.sitT = 0; this.napT = 0; if (this.stage === 2 && g.claws && g.claws.wants(this, T)) return; /* (down it swoops, and up they go) */
        if (td > R) { goal = { x: tc.x - tdx / td * (R - 1), z: tc.z - tdz / td * (R - 1) }; want = [5, 8, 11][this.stage]; }
        // the cheeky one dances round it; the shy one keeps you in between (until you are the one who needs help)
        else if (this.pers === 'cheeky') { const a = Math.atan2(this.pos.x - tc.x, this.pos.z - tc.z) + 0.9; goal = { x: tc.x + Math.sin(a) * (R - 0.8), z: tc.z + Math.cos(a) * (R - 0.8) }; want = [3, 5, 7][this.stage]; }
        if (this.pers === 'shy' && S && !S.weak && this.level < 4) { const a = Math.atan2(P.x - tc.x, P.z - tc.z), r = [1.6, 2.6, 4.4][this.stage], x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (Math.hypot(x - this.pos.x, z - this.pos.z) > 1) { goal = { x, z }; want = [5, 7, 9][this.stage]; } else { goal = null; want = 0; } }
        // the sleepy one yawns so well that monsters nod off
        if (this.pers === 'sleepy' && this.atkT <= 0 && td < R + 3 && Math.random() < 0.3) { this.atkT = 2.4; this.voice('show'); this.jaw = 1; for (const m of g.monsters.list) if (m.alive && !m.leaving && m.pos.distanceTo(this.pos) < R + 3) m.hurt(1, { from: this.pos, by: 'dragon', freeze: 2.6, soft: true }); g.vfx.burst('sparkle', tc, 14); }
        fly = canFly && (this.stage === 2 || td > 10 || tc.y - this.pos.y > 2.5); ty = fly ? Math.max(tc.y + [0, 1.5, 3][this.stage], floorAt(this.pos.x, this.pos.z, this.pos.y) + 2) : null;
        if (this.stage === 2 && td < R + 3.5 && this.fire > 0.1) { breath = this.breathT > 0 || this.atkT <= 0; if (this.atkT <= 0 && this.breathT <= 0) { this.breathT = 1.3; this.atkT = 2.6; } }
        else if (td < R + 9 && this.atkT <= 0) { if (this.shoot(tc)) this.atkT = [1.6, 1.3, 1.1][this.stage] / F.rate; }
        if (this.breathT > 0) { this.breathT -= dt; breath = true; }
        if (breath) this.breathe(dt, true, tc); else if (this.breathing) this.stopBreath();
      } else {
        if (this.breathing) this.stopBreath(); this.breathT = 0;
        // nothing to fight: it gets up to something of its own, or walks with you
        let L = null; if (S && this.mode !== 'stay' && !this.air) { const wy = this.life.k && !['nuzzle', 'beg', 'hide', 'guard', 'dance'].includes(this.life.k) ? inTheWay(g, this.pos, this.wide * 0.8) : 0; this.wayT = wy === 2 || wy === 3 ? (this.wayT || 0) + dt : 0; if (this.wayT > 0.7) { this.life.end(); this.wayT = 0; this.life.next = rand(3, 6); } L = this.life.update(dt, S, this.sitT, d); }
        if (this.mode === 'stay') { this.sitT += dt; face = Math.atan2(dx, dz); }
        else if (L) { if (L.to) { goal = L.to; want = L.sp; this.sitT = Math.min(this.sitT, 1.3); } else { if (L.look !== undefined) face = L.look; this.sitT += dt; } this.napT = 0; }
        else {
          // follow: walk at your side, or (once it can fly) swoop along above you
          const esc = this.walking(); const sp = esc.update(g, this, dt); let gx = this.pos.x, gz = this.pos.z;
          if (sp) { gx = sp.x; gz = sp.z; }
          else if (esc.stuck && (d > 11 || esc.way > 0.4)) { const a = g.player.yaw - Math.PI * 0.24; gx = P.x + Math.sin(a) * 9; gz = P.z + Math.cos(a) * 9; } // no room to stand (a castle, a cave mouth): circle above instead
          const gd = Math.hypot(gx - this.pos.x, gz - this.pos.z);
          const pf = floorAt(P.x, P.z, P.y); const playerUp = P.y - pf > 2.5; const overWater = w.get(Math.floor(this.pos.x), SEA, Math.floor(this.pos.z)) === B.WATER;
          fly = canFly && (this.stage === 2 ? (gd > 9 || playerUp || overWater || (esc.stuck && gd > 1) || (this.air && this.idleT < 2.5)) : (gd > 13 || overWater || (this.air && gd > 4)));
          if (gd > 0.5) { goal = { x: gx, z: gz }; want = clamp(gd * 1.7, 0, d > 12 ? (fly ? 15 : 9) : (fly ? 8 : 5.5)) * M.walk; this.sitT = 0; this.napT = 0; } else { face = Math.atan2(dx, dz); this.sitT += dt; if ((this.pers === 'sleepy' && this.sitT > 9) || (this.C.bat && !g.sky.isNight && this.sitT > 12)) this.napT += dt; }
          if (fly) ty = Math.max(P.y + (this.stage === 2 ? 3 : 1.5), floorAt(this.pos.x, this.pos.z, this.pos.y) + (this.stage === 2 ? 3.5 : 2));
        }
      }
      if (this.injured) want = Math.min(want, 2.4);
    }
    // ---- steering
    if (goal) { if (!fly && !this.air) { this.walking(); goal = this.nav.steer(w, this.pos, goal, dt) || goal; } const gx = goal.x - this.pos.x, gz = goal.z - this.pos.z; if (Math.hypot(gx, gz) > 0.3) this.yaw += angleDiff(this.yaw, Math.atan2(gx, gz)) * Math.min(1, dt * (fly ? 3 : 6)); }
    else if (face !== null) this.yaw += angleDiff(this.yaw, face) * Math.min(1, dt * 3);
    this.speed += (want - this.speed) * Math.min(1, dt * (fly ? 2.5 : 6));
    this.move(dt, fly, ty, floorAt);
    if (this.breathing && !breath) this.stopBreath();
    this.root.rotation.set(-this.pitch, this.yaw, this.roll);
    if ((this.injured || this.napT > 1.5) && Math.random() < dt * 0.8) g.vfx.burst('sparkle', tv.set(this.pos.x, this.pos.y + this.height + 0.3, this.pos.z), 1);
    if (this.stage === 0 && this.happyT > 0 && Math.random() < dt * 3) g.vfx.burst('smoke', this.mouth(tv), 1);
    this.animate(dt);
  }
  move(dt, fly, ty, floorAt) {
    const g = this.g, w = g.world; const solid = (x, y, z) => { const b = w.get(Math.floor(x), Math.floor(y), Math.floor(z)); return IS_SOLID[b] && !isLeaves(b); };
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    if (fly) {
      // flying: hold a height above the ground, climb over anything in the way
      if (!this.air) { this.air = true; this.vy = 5; this.g.audio.sfx('flap', this.stage === 2 ? 0.8 : 1.2, this.pos); }
      const nx = clamp(this.pos.x + fx * this.speed * dt, 2, W - 2), nz = clamp(this.pos.z + fz * this.speed * dt, 2, D - 2);
      const bump = solid(nx + fx * this.radius, this.pos.y + 0.6, nz + fz * this.radius) || solid(nx, this.pos.y + this.height * 0.7, nz);
      if (!bump) { this.pos.x = nx; this.pos.z = nz; } else this.climbT = 1.2;
      if (this.climbT > 0) { this.climbT -= dt; ty = (ty ?? this.pos.y) + 4; }
      const f = floorAt(this.pos.x, this.pos.z, this.pos.y); const want = Math.min(H + 20, Math.max(ty ?? f + 3, f + 1.2));
      this.vy = damp(this.vy, clamp((want - this.pos.y) * 2.2, -7, 8), 4, dt); this.pos.y += this.vy * dt; if (this.pos.y < f) this.pos.y = f;
      this.pitch = damp(this.pitch, clamp(this.vy * 0.04, -0.3, 0.35), 4, dt); this.roll = damp(this.roll, 0, 3, dt); this.onGround = false;
      return;
    }
    // walking (or a flutter down to land)
    if (this.air) { const f = floorAt(this.pos.x, this.pos.z, this.pos.y); this.vy = damp(this.vy, -6, 3, dt); this.pos.y += this.vy * dt; this.pos.x += fx * this.speed * dt * 0.6; this.pos.z += fz * this.speed * dt * 0.6; if (this.pos.y <= f + 0.05) { this.pos.y = f; this.air = false; this.vy = 0; g.audio.sfx('land', 1, this.pos); } this.pitch = damp(this.pitch, 0, 4, dt); return; }
    this.pitch = damp(this.pitch, 0, 6, dt); this.roll = damp(this.roll, 0, 6, dt);
    if (this.speed > 0.05) {
      const nx = this.pos.x + fx * this.speed * dt, nz = this.pos.z + fz * this.speed * dt; const step = [1.25, 1.3, 1.35][this.stage];
      const f = floorAt(nx, nz, this.pos.y + step); const hot = f > 0 && w.get(Math.floor(nx), Math.floor(f - 0.5), Math.floor(nz)) === B.LAVA;
      if (!hot && f > 0 && f - this.pos.y <= step && !solid(nx, f + 0.5, nz)) { this.pos.x = nx; this.pos.z = nz; if (f > this.pos.y + 0.2) this.vy = Math.max(this.vy, f - this.pos.y > 1.1 ? 8 : 5.5); this.stuckT = 0; }
      else { this.stuckT += dt; if (this.stuckT > 1.4) { this.stuckT = 0; if (this.stage > 0 && !this.injured) { this.air = true; this.vy = 6; } else if (this.with && this.leaveT <= 0) this.place(); else this.wanderTo = null; } }
    }
    const fl = floorAt(this.pos.x, this.pos.z, this.pos.y + 0.6); this.vy -= 22 * dt; this.pos.y += this.vy * dt; if (fl > 0 && this.pos.y <= fl) { this.pos.y = fl; this.vy = 0; }
    this.onGround = true; if (this.pos.y < -5) this.place();
  }
  // things that run on by themselves, on the ground and in the air
  clocks(dt) { this.t += dt; for (let i = 0; i < 3; i++) if (this.cds[i] > 0) this.cds[i] = Math.max(0, this.cds[i] - dt); if (this.tum > 0) this.tum = Math.max(0, this.tum - dt / 35); if (this.snackT > 0) this.snackT -= dt; if (this.safeT > 0) this.safeT -= dt; if (this.fastT > 0) this.fastT -= dt; if (this.tuckT > 0) this.tuckT -= dt; }
  // ---------------------------------------------------------------- riding a grown dragon
  solidAt(x, y, z) { const b = this.g.world.get(Math.floor(x), Math.floor(y), Math.floor(z)); return IS_SOLID[b] && !isLeaves(b); }
  floorUnder(x, z) { const w = this.g.world, f = w.floorBelow(x, this.pos.y + 0.9, z, 60); return w.get(Math.floor(x), SEA, Math.floor(z)) === B.WATER && f <= SEA + 1 ? SEA + 0.6 : f; }
  // move by this speed for dt, in small steps so that nothing is skipped at full tilt. Tells what it bumped into
  step(dt, vx, vy, vz) {
    const v = Math.hypot(vx, vy, vz), n = Math.max(1, Math.ceil(v * dt / 0.8)), q = dt / n, r = { hit: false, floor: false, roof: false }; const fx = Math.sin(this.h), fz = Math.cos(this.h), rx = -fz, rz = fx, hw = MOUNT.half[0], hl = MOUNT.half[1], S0 = (x, y, z) => this.solidAt(x, y, z);
    const blocked = (x, y, z) => S0(x, y + 0.9, z) || S0(x + fx * hl, y + 0.9, z + fz * hl) || S0(x - fx * hl, y + 0.9, z - fz * hl) || S0(x, y + 2.3, z) || S0(x + fx * hl, y + 1.8, z + fz * hl);
    for (let i = 0; i < n; i++) {
      const nx = clamp(this.pos.x + vx * q, 3, W - 3), nz = clamp(this.pos.z + vz * q, 3, D - 3); if (!blocked(nx, this.pos.y, this.pos.z)) this.pos.x = nx; else { r.hit = r.hitX = true; vx = 0; } if (!blocked(this.pos.x, this.pos.y, nz)) this.pos.z = nz; else { r.hit = r.hitZ = true; vz = 0; }
      const f = Math.max(this.floorUnder(this.pos.x, this.pos.z), this.floorUnder(this.pos.x + rx * hw, this.pos.z + rz * hw), this.floorUnder(this.pos.x - rx * hw, this.pos.z - rz * hw)); r.f = f; const ny = this.pos.y + vy * q; if (vy <= 0 || !S0(this.pos.x, ny + 2.6, this.pos.z)) this.pos.y = Math.min(ny, H + 40); else r.roof = true; if (f > 0 && this.pos.y <= f) { this.pos.y = f; r.floor = true; }
    } return r;
  }
  fly(dt, c) {
    const g = this.g, w = g.world, Q = this.P.fly; this.clocks(dt); if (this.fireCool > 0) this.fireCool -= dt; if (this.happyT > 0) this.happyT -= dt; this.jaw = Math.max(0, this.jaw - dt * 2); this.openW = 0; this.shut = 0; this.act = null; if (this.life.k) this.life.end();
    this.root.visible = true; const hurt = this.injured; this.runeTick(dt); if (!this.breathing) this.fire = Math.min(1, this.fire + dt * 0.12);
    const air = !this.onGround, pl = g.player; let turn = angleDiff(this.h, c.yaw);
    // some tricks fly by themselves for a moment
    if (this.auto) { const go = this.auto(dt); if (!go) this.auto = null; this.after(dt, c, 0, this.vel.y); this.dress(dt, c); return; }
    // ---- which way: lean into the turn. Near the edge of the island it banks round by itself in a wide curve
    const sup = this.sup, rate = (2.9 - 1.1 * sup) * Q.turn, cap = 2.7 * Q.turn - 1.45 * sup; let dh = clamp(turn * rate, -cap, cap); const sp = this.speed;
    if (air && sp > 11) { const far = 5 + sp * (0.75 + 0.22 * sup), ex = this.pos.x + Math.sin(this.h) * far, ez = this.pos.z + Math.cos(this.h) * far; const rim = 7 + 27 * sup; if (ex < rim || ez < rim || ex > W - rim || ez > D - rim) { if (!this.edge) this.edge = Math.sign(angleDiff(this.h, Math.atan2(W / 2 - this.pos.x, D / 2 - this.pos.z))) || 1; dh = this.edge * Math.max(cap, 1.35); pl.yaw += dh * dt; } else this.edge = 0; } else this.edge = 0;
    this.h += dh * dt; this.turnV = damp(this.turnV, dh, 7, dt); const fx = Math.sin(this.h), fz = Math.cos(this.h), rx = -fz, rz = fx;
    // ---- how fast: diving gathers speed, climbing uses it up again
    const ground = this.onGround && !c.up; if (air && !hurt) { this.mom = clamp(this.mom + (this.vy < -1 ? -this.vy * 0.05 * Q.dive : this.vy > 3 ? -this.vy * 0.03 : 0) * dt, 0, 1.2) * Math.exp(-dt * 0.4 * Q.keep); } else this.mom = 0;
    const own = hurt || ground ? 1 : (1 + 0.22 * this.up.wings) * (this.hasRune('rune_swift') ? 1.3 : 1) * Q.top * (this.snackT > 0 ? 1.12 : 1) * (this.fastT > 0 ? this.fastK : 1); let top = (hurt ? 5 : ground ? 7 : c.boost ? 27 : 17) * own * (1 + this.mom * 0.85 + (this.skim > 0.4 ? 0.12 : 0));
    // one heart: keep it going flat out and it breaks through
    const full = c.boost && air && c.fwd > 0.5 && this.level >= 5 && !hurt; this.supT = full ? this.supT + dt : 0; if (full && this.supT > 1 && !this.supOn) { this.supOn = true; this.boom(); } if (!full) this.supOn = false; this.sup = damp(this.sup, this.supOn ? 1 : 0, this.supOn ? 2.4 : 1.8, dt); if (this.sup < 0.01 && !this.supOn) this.sup = 0; top += (82 * (1 + 0.05 * this.up.wings) - top) * this.sup;
    // ---- up and down: the buttons, or simply look where you want to go
    let vyWant = 0; if (hurt) vyWant = -2.6; else if (c.up || c.down) vyWant = (c.up ? 8.5 + this.mom * 9 + sup * 14 : 0) - (c.down ? 9 + (c.boost ? 8 : 0) + sup * 14 : 0); else if (air) { const lp = c.look > 0.24 ? c.look - 0.24 : c.look < -0.3 ? c.look + 0.3 : 0; vyWant = c.fwd > 0.3 && !c.aim && lp ? Math.sin(clamp(lp * 1.3, -1.25, 0.95)) * sp : Math.sin(this.t * 1.6) * 0.5; }
    // it minds where it is going: over hills, walls and towers instead of into them
    let slow = 1; if (air && c.fwd > 0.4 && sp > 8 && !hurt && !c.down) { const L = 3 + sp * (0.5 + 0.45 * sup), lead = w.rayClear(this.pos.x, this.pos.y + 1.1, this.pos.z, fx, clamp(this.vy / Math.max(sp, 1), -0.5, 0) * 0.6, fz, L, true); if (lead < L - 0.2) { vyWant = Math.max(vyWant, clamp(sp * (0.75 + 0.35 * sup), 9, 62)); slow = clamp((lead - 2.2) / (sp * 0.32), 0.12, 1); this.over = 0.3; } } if (this.over > 0) { this.over -= dt; vyWant = Math.max(vyWant, 6); }
    this.vy = damp(this.vy, vyWant, this.over > 0 ? 7 : 3 + sup * 2, dt);
    // ---- barrel roll: a quick sideways dodge, and nothing can hit you while it lasts
    let roll = 0, side = 0; if (this.brl) { const b = this.brl; b.t += dt; const k = clamp(b.t / b.T, 0, 1), e = k * k * (3 - 2 * k); roll = b.dir * Math.PI * 2 * e; side = b.soft ? 0 : b.dir * 13 * Math.sin(k * Math.PI); this.tuckT = Math.max(this.tuckT, 0.1); if (k >= 1) this.brl = null; } else if (air && this.pers === 'cheeky' && !this.breathing && c.fwd > 0.5 && this.vy > -4) { this.autoRoll -= dt; if (this.autoRoll <= 0) { this.autoRoll = rand(16, 34); this.roll360(Math.random() < 0.5 ? 1 : -1, true); } }
    const st = c.strafe * (ground ? 3 : 9), fw = c.fwd * top * slow; const wantX = fx * fw + rx * (st + side), wantZ = fz * fw + rz * (st + side), ease = ground ? 4 : 1.5 + sup * 1.2 + (side ? 5 : 0); this.vel.x = damp(this.vel.x, wantX, ease, dt); this.vel.z = damp(this.vel.z, wantZ, ease, dt);
    const r = this.step(dt, this.vel.x, this.vy, this.vel.z); if (r.hitX) { if (Math.abs(this.vel.x) > 9) g.audio.sfx('bump'); this.vel.x *= -0.15; } if (r.hitZ) { if (Math.abs(this.vel.z) > 9) g.audio.sfx('bump'); this.vel.z *= -0.15; } if (r.hit && c.fwd > 0.4 && air) this.over = 0.45; if (r.roof) this.vy = Math.min(0, this.vy);
    if (r.floor) { if (sup > 0.3) { this.pos.y += 0.4; this.vy = Math.max(this.vy, 7); this.onGround = false; } else { if (this.vy < -6) { g.audio.sfx('land'); g.vfx.burst('dust', tv.set(this.pos.x, this.pos.y + 0.1, this.pos.z), 12); } if (this.vy < 0) this.vy = 0; this.onGround = true; } } else this.onGround = false;
    if (this.onGround && c.up && !hurt) { this.vy = 8; this.onGround = false; g.audio.sfx('flap', 0.8); g.vfx.burst('dust', tv.set(this.pos.x, this.pos.y + 0.2, this.pos.z), 14); }
    this.vel.y = this.vy; this.after(dt, c, roll, this.vy, r.f, st);
    if (hurt && this.onGround) { g.vehicles.dismount(); g.ui.toast(`${this.name} needs a Restore Potion before it can fly again.`, 'fail', g.itemIcon('restore_potion')); return; } this.dress(dt, c);
  }
  // how the body lies in the air
  after(dt, c, roll, vy, f = 0, st = 0) {
    const hs = Math.hypot(this.vel.x, this.vel.z), air = !this.onGround, Q = this.P.fly; this.speed = hs; this.air = air; this.yaw = this.h; if (!this.auto) { const up = air ? clamp(Math.atan2(vy, Math.max(7, hs)) * 0.95 + (hs < 6 && !this.injured ? 0.16 : 0), -1.15, 0.85) : 0; this.pitch = damp(this.pitch, up, 4.5, dt); this.bank = damp(this.bank, air ? clamp(-this.turnV * 0.4 * Math.min(1, hs / 13) * Q.lean + st * 0.03, -1.15, 1.15) : 0, 4.5, dt); this.roll = this.bank + roll; }
    this.root.rotation.set(-this.pitch, this.h, this.roll); this.alt = this.pos.y - f;
  }
  // everything you see and hear of the speed
  dress(dt, c) {
    const g = this.g, fx = Math.sin(this.h), fz = Math.cos(this.h), rx = -fz, rz = fx, sp = Math.hypot(this.speed, this.vy * 0.7), air = !this.onGround, F = g.flightfx, w = g.world; const f = this.floorUnder(this.pos.x, this.pos.z), wet = w.get(Math.floor(this.pos.x), SEA, Math.floor(this.pos.z)) === B.WATER && f <= SEA + 1, alt = this.pos.y - f; this.alt = alt;
    this.tuck = damp(this.tuck, Math.max(this.sup, this.tuckT > 0 ? 0.85 : 0, air && this.vy < -11 ? clamp(-this.vy / 26, 0, 0.8) : 0), 6, dt); g.audio.rush && g.audio.rush(air ? clamp((sp - 9) / 62, 0, 1) : 0);
    if (F && air) { F.wind(clamp((sp - 19) / 46, 0, 1), this.vel.x, this.vy, this.vel.z); const k = clamp((sp - 21) / 30, 0, 0.8) + (this.brl ? 0.6 : 0) + (Math.abs(this.bank) > 0.55 && sp > 15 ? 0.35 : 0), col = this.power.rgb2; if (k > 0.03) { this.root.updateMatrixWorld(); for (const s of [-1, 1]) { const b = s < 0 ? this.parts.wingL : this.parts.wingR; b.localToWorld(tv.set(s * 1.72, 0.12, -0.35)); F.ribbon('dr' + s, tv, k * 0.55, [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5], 0.09 + this.sup * 0.05); } } }
    // skimming the water: two feet in it, two lines of spray
    if (air && wet && alt < 2.4 && sp > 9) { this.skim = Math.min(6, this.skim + dt); this.skimS = (this.skimS || 0) - dt; if (this.skimS <= 0) { this.skimS = 0.22; g.audio.sfx('splash', 0.5 + Math.random() * 0.3); } const n = 2 + Math.round(sp / 14); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const b = rand(0, 1.6), o = 0.9 + this.sup * 1.4; g.vfx.soft.add(this.pos.x + rx * s * o - fx * b, SEA + 1.0, this.pos.z + rz * s * o - fz * b, rx * s * rand(1.5, 4 + sp * 0.08) + this.vel.x * 0.12, rand(2.5, 5 + sp * 0.09), rz * s * rand(1.5, 4 + sp * 0.08) + this.vel.z * 0.12, rand(0.4, 0.8), rand(0.09, 0.2), 0.82, 0.93, 1, 13, 0.6); } if (this.skim > 2.5) this.love(2, 'skim', 22); } else this.skim = Math.max(0, this.skim - dt * 3);
    if (air && !this.auto) { this.flapSnd -= dt * (c.up ? 1.6 : 1) * (this.flapAmp > 0.4 ? 1 : 0.15) * this.P.fly.flap; if (this.flapSnd <= 0) { this.flapSnd = 0.62; if (this.sup < 0.4) g.audio.sfx('flap', 0.75); } }
    if (this.onGround && this.speed > 1 && Math.random() < 0.3) g.vfx.burst('dust', tv.set(this.pos.x - fx * 1.5, this.pos.y + 0.1, this.pos.z - fz * 1.5), 1);
    if (air && !wet && alt < 3 && Math.random() < 0.5) { const a = rand(0, 6.28), r = rand(1.5, 3.5); g.vfx.burst('dust', tv.set(this.pos.x + Math.cos(a) * r, f + 0.1, this.pos.z + Math.sin(a) * r), 1); }
    // flying together is what brings you closest
    if (air && sp > 6) { this.flown = (this.flown || 0) + sp * dt; if (this.flown > 110) { this.flown = 0; this.love(1, 'fly'); } } if (air && this.vy < -17 && !this.auto) this.love(2, 'dive', 20); this.animate(dt, c);
  }
  // faster than sound
  boom() { const g = this.g, at = tv2.set(this.pos.x, this.pos.y + 1.5, this.pos.z).clone(); g.audio.sfx('sonic'); this.voice('attack'); if (g.flightfx) g.flightfx.boom(at, this.h, this.pitch); g.shake = Math.max(g.shake || 0, 0.45); g.buzz && g.buzz(60); this.love(3, 'super', 30); if (g.tricks) g.tricks.tell('boom', at, null, this.h); if (g.quests) g.quests.add('super', 1); }
  roll360(dir, soft = false) { if (this.brl || this.onGround || this.injured || this.auto) return false; this.brl = { t: 0, T: soft ? 0.95 : 0.72, dir, soft }; if (!soft) { this.safeT = 0.75; this.love(2, 'roll', 9); } this.g.audio.sfx('swing', 0.7); this.g.audio.sfx('whoosh', 1.2); return true; }
  // ---------------------------------------------------------------- whistle, and it comes (one heart)
  come() {
    const g = this.g, P = g.player.pos; const back = !this.with; this.with = true; this.leaveT = 0; if (this.mode === 'stay') this.mode = 'follow'; if (this.life.k) this.life.end(); this.stopBreath(); this.target = null; const d = this.pos.distanceTo(P); this.root.visible = true;
    if (back || d > 55 || d < 0.1) { const a = g.player.yaw + rand(-0.5, 0.5); this.pos.set(clamp(P.x + Math.sin(a) * 42, 4, W - 4), Math.min(H + 30, P.y + 30), clamp(P.z + Math.cos(a) * 42, 4, D - 4)); } else if (d < 7 && !this.air) { this.happyT = 3; this.life.go('hop'); this.voice('show'); return; }
    this.swoop = { t: 0, from: this.pos.clone() }; this.air = true; this.vy = 0; g.ui.petsKey = ''; setTimeout(() => this.voice('attack'), 350);
  }
  swooping(dt) {
    const g = this.g, P = g.player, s = this.swoop; s.t += dt; if (!s.to || s.t < 0.9) { const e = this.walking(), q = escortSpot(g, P.pos, { ...e.o, others: followers(g, this) }); s.to = q ? new THREE.Vector3(q.x, q.y, q.z) : new THREE.Vector3(P.pos.x + 3, P.pos.y + 3, P.pos.z); } const T = clamp(s.from.distanceTo(s.to) / 24, 1.1, 2.6), k = clamp(s.t / T, 0, 1), e = k * k * (3 - 2 * k), q = 1 - e; const mid = tv.set((s.from.x + s.to.x) / 2, Math.min(s.from.y, s.to.y) + 5, (s.from.z + s.to.z) / 2); const x = q * q * s.from.x + 2 * q * e * mid.x + e * e * s.to.x, y = q * q * s.from.y + 2 * q * e * mid.y + e * e * s.to.y, z = q * q * s.from.z + 2 * q * e * mid.z + e * e * s.to.z;
    const dx = x - this.pos.x, dy = y - this.pos.y, dz = z - this.pos.z, h = Math.hypot(dx, dz); if (h > 0.01) this.yaw = this.yaw + angleDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); this.speed = h / Math.max(dt, 0.001); this.vy = dy / Math.max(dt, 0.001); this.pos.set(x, y, z); this.pitch = damp(this.pitch, k > 0.8 ? 0.3 : clamp(Math.atan2(dy, Math.max(0.05, h)), -0.9, 0.6), 6, dt); this.roll = damp(this.roll, 0, 4, dt); this.tuck = damp(this.tuck, k < 0.6 ? 0.6 : 0, 6, dt); this.root.rotation.set(-this.pitch, this.yaw, this.roll); this.animate(dt);
    if (k >= 1) { this.swoop = null; this.air = false; this.vy = 0; this.speed = 0; this.pitch = 0; this.happyT = 3; this.sitT = 0; g.audio.sfx('land'); g.vfx.burst('dust', this.pos, 16); g.shake = Math.max(g.shake || 0, 0.15); }
  }
  seatWorld(out) { const s = this.def.seat; this.root.updateMatrixWorld(); return out.set(s[0], s[1], s[2]).applyMatrix4(this.root.matrixWorld); }
  // ---------------------------------------------------------------- battles: a puff of fire at the foe
  async battleLunge(ent) {
    const g = this.g; const to = ent.center ? ent.center(new THREE.Vector3()) : ent.pos.clone(); this.lunge = true; this.happyT = 1;
    this.yaw = Math.atan2(to.x - this.pos.x, to.z - this.pos.z); this.root.rotation.set(0, this.yaw, 0);
    g.audio.sfx('roar', this.stage === 2 ? 1 : this.stage ? 1.4 : 2); const t0 = performance.now(); const T = 0.75;
    await new Promise((res) => {
      const step = () => {
        const k = (performance.now() - t0) / 1000; this.jaw = 1; this.animate(0.016);
        if (this.stage === 0) { if (Math.random() < 0.6) g.vfx.burst('ember', this.mouth(tv), 2, { speed: 1.2 }); g.vfx.burst('smoke', this.mouth(tv), 1); }
        else g.combat.breathFx(this.mouth(tv).clone(), tv2.copy(to).sub(tv).normalize(), this.stage === 2 ? 1.6 : 1);
        if (k < T) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    g.vfx.burst('ember', to, 14, { speed: 1.2 }); this.lunge = false; this.jaw = 0;
  }
  // ---------------------------------------------------------------- animation
  animate(dt, c) {
    const p = this.parts, t = this.t, S = Math.sin, M = this.P, fl = M.fly, ridden = this.g.riding === this, air = this.air || (ridden && !this.onGround), tuck = this.tuck; if (!ridden && !this.swoop && !this.puppet) this.tuck = damp(tuck, 0, 5, dt);
    const run = clamp(this.speed / 5, 0, 1), ph = t * (5 + this.speed * 1.3), vy = this.vy || 0, turnV = ridden ? this.turnV : 0;
    // wings: hard work when it climbs or hovers, long glides once it has speed, swept back when it dives or goes flat out
    const climb = air && (c ? c.up || vy > 4 : vy > 1.5), fast = this.speed > 11; this.glideT = (this.glideT || 0) - dt; if (this.glideT <= 0) { this.gliding = !this.gliding; this.glideT = this.gliding ? rand(1.2, 2.4) / fl.flap : rand(1.1, 2) * fl.flap; } const glide = air && fast && !climb && (this.gliding || vy < -5);
    const rate = !air ? 2 : (climb ? 11 : glide ? 3.5 : fast ? 6.8 : 8) * (0.7 + fl.flap * 0.3), amp = !air ? (this.happyT > 0 ? 0.35 : 0.06) : (climb ? 0.98 : glide ? 0.05 : fast ? 0.62 : 0.88) * fl.amp; this.flapT += dt * rate; this.flapAmp = damp(this.flapAmp, amp * (1 - tuck * 0.93), 5, dt);
    const open = this.act || this.openW ? this.openW : 0; const fold = damp(this._fold ?? (air ? 0 : 1), air ? 0 : 1 - open, air ? 5 : 8, dt); this._fold = fold; const flap = S(this.flapT) * this.flapAmp + (air ? 0.12 + (glide ? 0.07 : 0) : 0.1 * (1 - fold)) * (1 - tuck);
    if (!ridden) { if (air && S(this.flapT) > 0.97 && this.flapAmp > 0.3 && Math.random() < 0.2) this.g.audio.sfx('flap', this.stage === 2 ? 0.8 : 1.2, this.pos); }
    const sweep = 0.9 * fold + 1.08 * tuck, lift = flap - 0.42 * fold * (1 - open * 2) - 0.1 * tuck; p.wingR.rotation.set(0, sweep, lift); p.wingL.rotation.set(0, -sweep, -lift);
    // on the ground the wings tuck away neatly along the sides (a separate folded shape); they flutter when happy
    const folded = fold > 0.88 && !!p.foldL; const sc = (b, on) => b.scale.setScalar(on ? 1 : 0.001);
    sc(p.wingL, !folded); sc(p.wingR, !folded); if (p.foldL) { sc(p.foldL, folded); sc(p.foldR, folded); const q = this.happyT > 0 ? Math.abs(S(t * 14)) * 0.2 : S(t * 1.3) * 0.02; p.foldR.rotation.z = q; p.foldL.rotation.z = -q; }
    const nap = this.napT > 1.5 ? Math.min(1, (this.napT - 1.5) * 1.5) : 0; const sit = !air && this.speed < 0.3 && (this.sitT > 2 || this.mode === 'stay' || this.injured) && !this.lunge && !this.act ? 1 : 0; const sk = (this._sit = damp(this._sit || 0, sit, 7, dt));
    if (this.C.bat) this.batPose(dt, p, nap, air, ridden);
    const legRun = air ? 0 : run; const hang = air ? (this.speed < 6 || (vy < -1.5 && this.alt < 5) ? 0.2 : 1) : 0; const lg = (this._leg = damp(this._leg || 0, hang, 4, dt)) * (air ? 1 : 0), skim = this.skim > 0.1 && air ? 0.5 : 0;
    p.legFL.rotation.x = S(ph) * 0.6 * legRun + lg * (0.9 + tuck * 0.35) - nap * 1.2; p.legFR.rotation.x = S(ph + Math.PI) * 0.6 * legRun + lg * (0.9 + tuck * 0.35) - nap * 1.2;
    p.legBL.rotation.x = S(ph + Math.PI) * 0.6 * legRun + lg * (1 + tuck * 0.35) - skim - sk * 1.0 + nap * 1.2; p.legBR.rotation.x = S(ph) * 0.6 * legRun + lg * (1 + tuck * 0.35) - skim - sk * 1.0 + nap * 1.2;
    const gr = this.grip || 0; if (gr > 0.01) for (const [k, a, s] of [['legFL', -0.3, 1], ['legFR', -0.3, -1], ['legBL', 0.28, 1], ['legBR', 0.28, -1]]) { const L = p[k]; if (!L) continue; L.rotation.x += (a - L.rotation.x) * gr; L.rotation.z = -0.16 * s * gr; } else if (p.legFL.rotation.z) for (const k of ['legFL', 'legFR', 'legBL', 'legBR']) p[k].rotation.z = 0;
    p.body.rotation.set(-sk * 0.22, 0, 0); p.body.position.y = p.body.userData.base.y + S(t * 2) * 0.012 + Math.abs(S(ph)) * 0.03 * legRun - nap * 0.12 - sk * 0.05 - (air ? S(this.flapT) * this.flapAmp * 0.06 : 0);
    const sway = (air ? 0.12 : 0.25) * (air ? 1 : M.tail); p.tail1.rotation.set((air ? 0.12 + clamp(vy * 0.012, -0.25, 0.25) - tuck * 0.06 : -nap * 0.2), S(t * 1.7 * (air ? 1 : 0.7 + M.tail * 0.3)) * sway + (this.happyT > 0 ? S(t * 9) * 0.2 * M.tail : 0) - turnV * 0.16, 0); p.tail2.rotation.set(0, S(t * 1.7 - 1) * sway * 1.5 * (1 - tuck * 0.7) - turnV * 0.2, 0);
    const fire = this.breathing || this.jaw > 0.05, T = this.target && this.target.alive ? this.target.pos : this.lookAt; const look = T ? clamp(angleDiff(this.yaw, Math.atan2(T.x - this.pos.x, T.z - this.pos.z)), -1, 1) : ridden ? 0 : S(t * 0.4) * 0.25 * (1 - nap);
    p.neck.rotation.set((fire ? 0.25 : S(t * 1.1) * 0.05) + nap * 0.5 + (this.injured ? 0.3 : 0) + (air ? -0.15 + tuck * 0.5 : M.neck * (1 - nap)), look * 0.5 + turnV * 0.17, 0);
    p.head.rotation.set((fire ? -0.1 : 0) + nap * 0.3 - (air ? tuck * 0.3 : M.neck * 0.5) + (this.happyT > 0 && !air ? S(t * 6) * 0.08 : 0), look * 0.5 + turnV * 0.14, this.happyT > 0 ? S(t * 5) * 0.1 : 0);
    p.jaw.rotation.x = Math.max(this.jaw, fire ? 1 : 0) * 0.5 + (this.happyT > 0 && this.stage === 0 ? Math.max(0, S(t * 8)) * 0.2 : 0);
    if (this.act || this.actK > 0.01) poseAct(this, p, this.actT, dt);
    // eyes that blink, narrow in a fight and fall shut when it dozes off
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 0.15; this.blinkT = Math.random() < 0.2 ? 0.3 : rand(2, 6) * (this.pers === 'sleepy' ? 0.5 : 1); } if (this.blink > 0) this.blink -= dt; const eye = this.blink > 0 || nap > 0.4 ? 0.1 : Math.min(1 - 0.88 * this.shut, this.target ? 0.62 : this.happyT > 0.5 ? 0.6 : tuck > 0.5 ? 0.5 : this.pers === 'sleepy' ? 0.62 : 1); for (const [e, d] of [[p.eyeL, 1], [p.eyeR, -1]]) if (e) { e.scale.y = damp(e.scale.y, eye, 22, dt); if (this.stage === 0) e.position.z = e.userData.base.z - EYE_IN; else e.position.x = e.userData.base.x + d * EYE_IN; }
    const fu = this.mat.userData.u; if (fu.uFlash.value > 0 && this.growT <= 0 && !(this.g.cloakT > 0 && ridden)) fu.uFlash.value = Math.max(0, fu.uFlash.value - dt * 3);
  }
  // ears that never keep still, and at nap time it hangs upside down from a little black cloud
  batPose(dt, p, nap, air, ridden) {
    const t = this.t, k = (this.hangK = damp(this.hangK || 0, nap > 0.3 && !air && !ridden && !this.injured && this.stage < 3 ? 1 : 0, 2.4, dt)), I = this.root.children[0], sc = this.root.scale.x || 1, e = k * k * (3 - 2 * k); if (I) { I.rotation.z = Math.PI * e; I.position.y = (this.height * 1.02 + 0.55) * e / sc; } if (k > 0.02 && (!this.cloud || this.cloud.parent !== this.root)) { this.cloud = napCloud(); this.root.add(this.cloud); } if (this.cloud) { this.cloud.visible = k > 0.05; this.cloud.scale.setScalar((0.5 + this.stage * 0.35) * k / sc); this.cloud.position.set(Math.sin(t * 0.7) * 0.05, ((this.height * 1.02 + 0.62) * e + 0.12 + Math.sin(t * 1.3) * 0.04) / sc, 0); }
    for (const [q, s] of [[p.earL, -1], [p.earR, 1]]) if (q) { const tw = Math.max(0, Math.sin(t * 1.7 + s) - 0.86) * 5; q.rotation.set((air ? -0.35 - this.tuck * 0.5 : 0.06) + Math.sin(t * 2.3 + s) * 0.05 - e * 0.25, tw * 0.3 * s, s * (0.05 + (this.happyT > 0 ? Math.abs(Math.sin(t * 8)) * 0.25 : 0) - tw * 0.2)); }
  }
  get poseCode() { return this.act ? ACTS.indexOf(this.act) + 1 : 0; }
  set poseCode(n) { const k = n > 0 ? ACTS[n - 1] || null : null; if (k !== this.act) { this.act = k; this.actT = 0; } }
  toJSON() { return { name: this.name, color: this.color, xp: Math.round(this.xp), stage: this.stage, mode: this.mode, home: !this.with, hp: this.hp, injured: this.injured, up: Object.assign({}, this.up), runes: this.runes.slice(), pers: this.pers, bond: Math.round(this.bond * 10) / 10, fav: this.fav }; }
  dispose() { this.stopBreath(); if (this.g.lights) this.g.lights.clearExtra('dragonglow'); this.g.scene.remove(this.root); this.mat.dispose(); }
}

// ---------------------------------------------------------------- the egg, the nest, Dragonfang in its stone, and hatching
export class DragonKeeper {
  constructor(g) { this.g = g; this.nestEgg = null; this.isleEgg = null; this.sword = null; this.egg = null; this.t = 0; this.build(); }
  build() {
    const g = this.g, w = g.world; this.clear();
    const N = w.worldTree && w.worldTree.nest;
    if (N && !g.eggTaken && !(g.pets && g.pets.dragon) && !g.eggPlaced) this.nestEgg = this.makeEgg(N.x, N.y, N.z, 0);
    const L = w.dragonLair; if (L && !g.swordTaken) {
      const mat = makeCreatureMaterial(); const inst = instantiate('dragonfang_stone', fangBuilder, mat); inst.root.position.set(L.sword.x, L.sword.y - 0.05, L.sword.z); inst.root.rotation.y = 0.6;
      inst.root.scale.setScalar(0.75); g.scene.add(inst.root); this.sword = { root: inst.root, mat, pos: inst.root.position };
    }
    if (g.eggPlaced) { const e = g.eggPlaced; this.egg = this.makeEgg(e.x, e.y, e.z, e.cracks || 0, e.kind); }
    // v1.14: every island's castle has a dragon egg of its own kind waiting in a nest on the roof
    const K = (w.sites || []).find((A) => A.site && A.site.k === 'castle' && A.eggSpot); const kind = ISLE_EGG[w.theme];
    if (w.dracula && w.castle && !(g.dragonEggs && g.dragonEggs.dracula)) { const p = w.castle.spots.egg; this.isleEgg = this.makeEgg(p[0], p[1], p[2], 0, 'balaur'); this.isleEgg.root.rotation.z = Math.PI; this.isleEgg.root.scale.setScalar(1.35); this.isleEgg.hung = true; }
    if (K && kind && !(g.dragonEggs && g.dragonEggs[w.theme])) { const p = K.eggSpot; this.isleEgg = this.makeEgg(p.x, p.y, p.z, 0, kind); }
  }
  makeEgg(x, y, z, cracks, kind = null) {
    const g = this.g; const mat = makeCreatureMaterial(); const inst = instantiate('dragon_egg_' + cracks + (kind ? '_' + kind : ''), eggBuilder(cracks, kind), mat); inst.root.position.set(x, y, z); inst.root.scale.setScalar(0.9);
    g.scene.add(inst.root); return { root: inst.root, mat, pos: inst.root.position, cracks, wob: 0, kind };
  }
  dropEgg(e) { if (!e) return; this.g.scene.remove(e.root); e.mat.dispose(); }
  clear() { this.dropEgg(this.nestEgg); this.dropEgg(this.egg); this.dropEgg(this.isleEgg); this.nestEgg = null; this.egg = null; this.isleEgg = null; if (this.sword) { this.g.scene.remove(this.sword.root); this.sword.mat.dispose(); this.sword = null; } }
  near(o, P, r) { return o && Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < r && Math.abs(o.pos.y - P.y) < 3; }
  prompt(P) {
    const g = this.g, items = []; const tap = g.touchUI && g.touchUI.on ? 'Tap ✋' : 'Press E';
    if (this.near(this.nestEgg, P, 3)) items.push(['E', 'Take the dragon egg']);
    if (this.near(this.isleEgg, P, 3)) items.push(['E', `Take the ${DRAGON_POWERS[this.isleEgg.kind].name} dragon egg`]);
    if (this.near(this.sword, P, 3.6)) items.push(['E', 'Pull out Dragonfang']);
    if (this.near(this.egg, P, 3)) items.push(['E', this.egg.cracks >= 2 ? 'Tap the egg: it\'s hatching!' : 'Tap the egg']);
    const d = g.pets && g.pets.dragon; if (d && this.rideable(P)) { items.push(['E', `Ride ${d.name}`]); if (this.strokeable(P)) items.push(['F', this.strokeLabel(d)]); }
    void tap; return items;
  }
  rideable(P) { const d = this.g.pets && this.g.pets.dragon; return !!(d && d.with && d.canRide && d.root.visible && !this.g.riding && Math.hypot(d.pos.x - P.x, d.pos.z - P.z) < 4.2 && Math.abs(d.pos.y - P.y) < 4 && !(this.g.eFor && !aimedAt(this.g, d.pos, d.height, d.wide))); }
  // looking right at your dragon from close by: a stroke, or whatever tasty thing you are holding (F for one you can ride, E for a little one)
  strokeable(P) { const d = this.g.pets && this.g.pets.dragon; return !!(d && d.root.visible && !d.air && !this.g.riding && Math.hypot(d.pos.x - P.x, d.pos.z - P.z) < d.wide + 2.6 && Math.abs(d.pos.y - P.y) < 3 && aimedAt(this.g, d.pos, d.height, d.wide)); }
  strokeLabel(d) { const g = this.g, k = g.inv.selected(); return k && FOODS[k] && g.inv.count(k) > 0 ? `Give ${d.name} a ${ITEMS[k].name}` : `Stroke ${d.name}`; }
  stroke(P) { if (!this.strokeable(P) || !this.rideable(P)) return false; this.g.pets.dragon.pet(); return true; }
  // E pressed: returns true when the dragon stuff handled it
  interact(P) {
    const g = this.g;
    if (this.near(this.nestEgg, P, 3)) return this.takeEgg();
    if (this.near(this.isleEgg, P, 3)) return this.takeIsleEgg();
    if (this.near(this.sword, P, 3.6)) return this.pullSword();
    if (this.near(this.egg, P, 3)) return this.tapEgg();
    if (this.rideable(P)) { const d = g.pets.dragon; d.stopBreath(); d.target = null; d.h = d.yaw; d.vel.set(0, 0, 0); g.vehicles.mount(d); return true; }
    return false;
  }
  takeEgg() {
    const g = this.g; const e = this.nestEgg; g.vfx.burst('sparkle', tv.set(e.pos.x, e.pos.y + 0.6, e.pos.z), 30); this.dropEgg(e); this.nestEgg = null; g.eggTaken = true;
    g.inv.add('dragon_egg', 1); g.inv.assign && g.inv.assign('dragon_egg'); g.audio.sfx('shrine'); g.audio.sfx('pickup');
    g.ui.banner('You found a dragon egg!', 'It feels warm… something is moving inside!', 3600);
    g.ui.hint(`Put it down somewhere safe (select it and ${g.touchUI && g.touchUI.on ? 'tap Place' : 'right-click the ground'}), then tap it to help it hatch!`, 10000); g.save && g.save(); return true;
  }
  takeIsleEgg() {
    const g = this.g; const e = this.isleEgg; const kind = e.kind; g.vfx.burst('sparkle', tv.set(e.pos.x, e.pos.y + 0.6, e.pos.z), 30); this.dropEgg(e); this.isleEgg = null;
    g.dragonEggs = g.dragonEggs || {}; g.dragonEggs[g.world.theme] = true; const item = 'egg_' + kind;
    g.inv.add(item, 1); g.inv.assign && g.inv.assign(item); g.audio.sfx('shrine'); g.audio.sfx('pickup');
    g.ui.banner(`You found a ${DRAGON_POWERS[kind].name} dragon egg! ${DRAGON_POWERS[kind].icon}`, DRAGON_POWERS[kind].desc, 4200);
    g.ui.hint(`Put it down somewhere safe (select it and ${g.touchUI && g.touchUI.on ? 'tap Place' : 'right-click the ground'}), then tap it to help it hatch! Every island's castle has its own kind of egg.`, 10000); g.save && g.save(); return true;
  }
  placeEgg(bt, item = 'dragon_egg') {
    const g = this.g; if (this.egg) { g.ui.toast('One egg at a time: tap the one that is waiting to hatch!', 'fail'); return false; }
    const kind = item.startsWith('egg_') && DRAGON_COLORS[item.slice(4)] ? item.slice(4) : null;
    if (!bt || bt.ny !== 1) { g.ui.toast('Aim at the top of a block to put the egg down', 'fail'); return false; }
    const x = bt.x + 0.5, y = bt.y + 1, z = bt.z + 0.5; const w = g.world;
    if (IS_SOLID[w.get(bt.x, bt.y + 1, bt.z)] || IS_SOLID[w.get(bt.x, bt.y + 2, bt.z)]) { g.ui.toast('Not enough room there', 'fail'); return false; }
    if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 1) { g.ui.toast('Step back a little first', 'fail'); return false; }
    if (!g.inv.take(item)) return false;
    this.egg = this.makeEgg(x, y, z, 0, kind); g.eggPlaced = { x, y, z, cracks: 0, kind }; g.audio.sfx('place'); g.vfx.burst('sparkle', tv.set(x, y + 0.6, z), 16);
    g.ui.toast(`Now tap the egg (${g.touchUI && g.touchUI.on ? '✋' : 'E'}) to help your dragon hatch!`, 'bonus'); g.save && g.save(); return true;
  }
  tapEgg() {
    const g = this.g; const e = this.egg; const n = e.cracks + 1; const at = tv.set(e.pos.x, e.pos.y + 0.6, e.pos.z).clone();
    g.audio.sfx('crack'); g.vfx.burst('block', tv2.set(e.pos.x - 0.5, e.pos.y + 0.2, e.pos.z - 0.5), 6, { color: [0.95, 0.9, 0.8] });
    if (n < 3 || (n === 3 && false)) { const p = e.pos.clone(); this.dropEgg(e); this.egg = this.makeEgg(p.x, p.y, p.z, n, e.kind); this.egg.wob = 1; g.eggPlaced.cracks = n; g.ui.toast(['', 'Crack! The egg wobbles…', 'Crack, crack! A tiny claw pokes out!'][n], 'bonus'); return true; }
    if (n === 3 && e.cracks < 3) { const p = e.pos.clone(); this.dropEgg(e); this.egg = this.makeEgg(p.x, p.y, p.z, 3, e.kind); this.egg.wob = 1.5; this.egg.hatchT = 1.4; g.eggPlaced.cracks = 3; g.ui.toast('It\'s hatching!!', 'bonus'); g.audio.sfx('roar', 2.2); return true; }
    void at; return true;
  }
  hatch() {
    const g = this.g; const e = this.egg; const p = e.pos.clone(); this.dropEgg(e); this.egg = null; g.eggPlaced = null;
    g.audio.sfx('hatch'); g.audio.sfx('pop'); g.vfx.burst('success', tv.set(p.x, p.y + 0.6, p.z), 60, { speed: 1 }); g.vfx.burst('block', tv.set(p.x - 0.5, p.y, p.z - 0.5), 18, { color: [0.95, 0.9, 0.8] }); g.vfx.burst('hearts', tv.set(p.x, p.y + 1.2, p.z), 12);
    const kind = e.kind && DRAGON_COLORS[e.kind] ? e.kind : null; const names = { ember: 'Blaze', frost: 'Frosty', forest: 'Leafy', gold: 'Zappy', star: 'Twinkle', balaur: 'Noctis' };
    const used = [g.pets.dragon, ...(g.pets.roost || [])].filter(Boolean).map((q) => q.pers); const d = new Dragon(g, { name: kind ? names[kind] : 'Sparky', color: kind || 'ember', fresh: true, used }); d.pos.set(p.x, p.y, p.z); d.pickColour = !kind; d.yaw = Math.atan2(g.player.pos.x - p.x, g.player.pos.z - p.z); d.happyT = 4;
    g.pets.addDragon(d); g.quests && g.quests.add('pet', 1); g.save && g.save();
    setTimeout(() => this.namePanel(d), 900);
  }
  pullSword() {
    const g = this.g; const s = this.sword; const at = tv.set(s.pos.x, s.pos.y + 1, s.pos.z).clone();
    g.scene.remove(s.root); s.mat.dispose(); this.sword = null; g.swordTaken = true;
    g.inv.add('dragonfang', 1); g.inv.assign && g.inv.assign('dragonfang');
    g.vfx.burst('success', at, 50, { speed: 1 }); g.vfx.burst('spark', at, 20, { color: [0.4, 0.9, 1] }); g.audio.sfx('fanfare'); g.post && g.post.flash && g.post.flash(0.3); if (g.lights) g.lights.flash(at.x, at.y, at.z, 0x7fd8ff, 8, 20, 0.6);
    g.ui.banner('You pulled out Dragonfang!', 'The legendary dragon sword is yours', 3600);
    const angry = g.monsters && g.monsters.provokeGuards ? g.monsters.provokeGuards() : 0;
    if (angry) setTimeout(() => { g.ui.banner('The wild dragons ROAR!', 'They want their sword back. Fight them off or run!', 3200); g.audio.sfx('roar', 0.8); }, 1600);
    else if (g.settings.peaceful) setTimeout(() => g.ui.toast('The wild dragons grumble, but in Peaceful mode they leave you alone.', 'good'), 1600);
    g.save && g.save(); return true;
  }
  namePanel(d) {
    const g = this.g; if (g.state !== 'play') { setTimeout(() => this.namePanel(d), 1000); return; }
    const el = document.getElementById('dragon-panel'); if (!el) return; g.state = 'menu'; g.menuKind = 'dragon'; g.suppressPause = true; document.exitPointerLock && document.pointerLockElement && document.exitPointerLock();
    const render = () => {
      el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2 style="margin-top:0">Your dragon hatched! 🥚</h2>
        <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><img id="dh-img" src="${g.petIcon('dragon', d.color)}" style="width:96px;height:96px">
        <div style="flex:1;min-width:220px"><div style="font-weight:800;color:#c8d4ec;margin-bottom:6px">What will you call your dragon?</div>
        <input id="dh-name" maxlength="14" value="${d.name}" autocomplete="off" style="width:100%;font-size:var(--s1);font-weight:800;padding:8px 10px;border-radius:10px;border:2px solid #4a5a80;background:#0e1628;color:#fff">
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${NAME_IDEAS.map((n) => `<button class="btn small" data-nm="${n}">${n}</button>`).join('')}</div></div></div>
${d.pickColour ? `        <div style="font-weight:800;color:#c8d4ec;margin:14px 0 6px">Pick a colour</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${Object.entries(DRAGON_COLORS).filter(([, c]) => !c.bat).map(([k, c]) => `<button class="btn small${d.color === k ? ' primary' : ''}" data-col="${k}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c.css};margin-right:6px;vertical-align:-2px;border:2px solid #fff"></span>${c.name}</button>`).join('')}</div>` : `<div style="font-weight:800;color:#c8d4ec;margin:14px 0 6px">${d.power.icon} ${d.power.name} dragon</div><div style="font-size:var(--s3);color:#ffd0a0;font-weight:800">${d.power.desc}</div>`}
        <div class="zone" style="margin-top:14px;display:flex;gap:12px;align-items:center">${icon(d.P.icon, 'big')}<div><b style="font-size:var(--s2)">It is a ${d.P.name.toLowerCase()} one!</b><div style="color:var(--muted)">${d.P.line}</div></div></div>
        <div style="margin-top:12px;color:#9fb0cc;font-weight:700;font-size:var(--s3);line-height:1.5">Feed it, stroke it and take it on adventures. It grows up into a dragon you can fly, and the closer you get, the more tricks it learns.</div>
        <div class="menu"><button class="btn primary" id="dh-ok">Hello, ${d.name}!</button></div>`;
      const inp = el.querySelector('#dh-name'); inp.oninput = () => { el.querySelector('#dh-ok').textContent = `Hello, ${inp.value.trim() || 'Sparky'}!`; };
      el.querySelectorAll('[data-nm]').forEach((b) => b.onclick = () => { inp.value = b.dataset.nm; inp.oninput(); g.audio.sfx('click'); });
      el.querySelectorAll('[data-col]').forEach((b) => b.onclick = () => { d.name = (inp.value.trim() || 'Sparky').slice(0, 14); d.setColor(b.dataset.col); g.audio.sfx('chirp'); render(); });
      const done = () => { d.name = (inp.value.trim() || 'Sparky').slice(0, 14); g.ui.show('dragon-panel', false); g.closeMenus(); g.ui.petsKey = ''; g.ui.banner(`Welcome, ${d.name}!`, `Your ${DRAGON_COLORS[d.color].name} baby dragon`, 3000); g.audio.sfx('chirp', 1.1); g.save && g.save();
        if (!g._dragonTip) { g._dragonTip = true; g.ui.hint(`${d.name} follows you around. Open your bag and choose Pets to feed it, or to tell it to follow, fight, stay or go home.`, 10000); } };
      el.querySelector('#dh-ok').onclick = () => { g.audio.sfx('click'); done(); }; el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); done(); };
      inp.onkeydown = (ev) => { if (ev.key === 'Enter') done(); };
    };
    render(); g.ui.show('dragon-panel'); g.ui.show('dim');
  }
  // can you whistle for it?  (one heart, grown up and well)
  get whistler() { const d = this.g.pets && this.g.pets.dragon; return d && d.canRide && d.level >= 5 ? d : null; }
  whistle() { const g = this.g, d = this.whistler; if (!d || g.riding || g.state !== 'play') return false; if (this.whT > 0) return false; this.whT = 2.5; g.audio.sfx('whistle'); g.player.throwT = 0.25; d.come(); return true; }
  // falling out of the sky: it is under you before you know it
  rescue(dt) {
    const g = this.g, P = g.player; if (this.whT > 0) this.whT -= dt; const falling = !g.riding && !P.onGround && P.vel.y < -9 && !P.inWater && !(g.armor && g.armor.flying) && !(g.chute && g.chute.open); this.fallT = falling ? (this.fallT || 0) + dt : 0; if (!falling || this.fallT < 0.55) return; const d = this.whistler; if (!d) return; const w = g.world, f = w.floorBelow(P.pos.x, P.pos.y, P.pos.z, 90); if (P.pos.y - Math.max(f, SEA) < 8) return; if (w.light && P.pos.y < H - 1 && (w.light.get(Math.floor(P.pos.x), Math.floor(P.pos.y + 1), Math.floor(P.pos.z)) & 15) < 14) return;
    if (d.life.k) d.life.end(); const vy = P.vel.y, vx = P.vel.x, vz = P.vel.z; d.with = true; d.leaveT = 0; d.swoop = null; if (d.mode === 'stay') d.mode = 'follow'; d.pos.set(P.pos.x, P.pos.y - 1.4, P.pos.z); d.h = d.yaw = P.yaw + Math.PI; d.vel.set(vx, vy, vz); d.vy = vy; d.air = true; d.onGround = false; d.tuckT = 0.4; d.over = 0.5; g.vehicles.mount(d); d.pitch = -0.7; d.vel.set(Math.sin(d.h) * 12, vy, Math.cos(d.h) * 12); d.safeT = 1;
    g.audio.sfx('whoosh', 0.7); g.audio.sfx('flap', 0.6); g.shake = Math.max(g.shake || 0, 0.3); g.ui.toast(`${d.name} has got you!`, 'bonus', g.petIcon('dragon', d.color)); d.love(4, 'rescue', 40); if (g.quests) g.quests.add('saved', 1);
  }
  update(dt) {
    const g = this.g; this.t += dt; if (g.state === 'play') this.rescue(dt);
    for (const e of [this.nestEgg, this.egg, this.isleEgg]) {
      if (!e) continue; e.wob = Math.max(0, e.wob - dt * 1.5); const k = e.cracks >= 3 ? 1 : e.wob;
      e.root.rotation.z = Math.sin(this.t * (e.cracks >= 3 ? 24 : 14)) * 0.18 * k + (e === this.nestEgg || e === this.isleEgg ? Math.sin(this.t * 0.9) * 0.03 : 0) + (e.hung ? Math.PI : 0); if (e.hung) { const P = g.player.pos, a = Math.atan2(P.x - e.pos.x, P.z - e.pos.z); e.root.rotation.y += angleDiff(e.root.rotation.y, a) * Math.min(1, dt * 1.4); } // (the black one follows you with its eyes)
      if (Math.random() < dt * (e.cracks >= 2 ? 6 : 1.2)) g.vfx.burst('sparkle', tv.set(e.pos.x + rand(-0.4, 0.4), e.pos.y + rand(0.3, 1.1), e.pos.z + rand(-0.4, 0.4)), 1);
      if (e.hatchT > 0) { e.hatchT -= dt; if (e.hatchT <= 0) { this.hatch(); break; } }
    }
    if (this.sword) {
      const s = this.sword; if (Math.random() < dt * 4) g.vfx.glow.add(s.pos.x + rand(-0.3, 0.3), s.pos.y + rand(0.2, 1.8), s.pos.z + rand(-0.3, 0.3), 0, rand(0.2, 0.6), 0, rand(0.6, 1), rand(0.06, 0.1), 0.6, 2.2, 3, -0.2, 1);
      if (g.lights && Math.hypot(s.pos.x - g.player.pos.x, s.pos.z - g.player.pos.z) < 60) g.lights.setExtra('dragonfang', s.pos.x, s.pos.y + 1.2, s.pos.z, 0x7fd8ff, 2.2, 9); else if (g.lights) g.lights.clearExtra('dragonfang');
    } else if (g.lights) g.lights.clearExtra('dragonfang');
  }
}
