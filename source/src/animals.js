// Farm animals: chickens, cows, pigs, sheep and rabbits wander the meadows. Pat them, collect eggs from the chickens,
// milk the cows, shear the sheep (their wool grows back) and ride the pigs! Feed one a Glowberry and it follows you for
// a while: lead it to your base (best of all into a Pet Garden) and it lives there like a little farm.
// A bonk from a sword just makes them dizzy and they run off; one of the big guns sends a wild one away in a puff of smoke.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { ball, beady, lock } from './creatures/fine.js';
import { B, IS_SOLID, isLeaves } from './blocks.js';
import { angleDiff, clamp, damp, rand, hash3 } from './util.js';
import { BIOME, W, D, SEA } from './world.js';
import { BEASTS, mind, pose } from './drac/beasts.js';
import { CASTLE, SHEEPFOLD, VILLAGE } from './drac/plan.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
function legs(m, pairs, x, h, w, col, foot) { for (const [n, lx, lz] of pairs) { const L = m.part(n, { parent: 'body', pivot: [lx + w / 2, h, lz + w / 2] }); L.box(lx, 0, lz, lx + w - 1, h, lz + w - 1, col); if (foot) L.box(lx, 0, lz, lx + w - 1, Math.min(1, h - 1), lz + w - 1, foot); } void x; }
// a box with its corners and (optionally) its vertical edges trimmed, so animals look soft rather than boxy
function rbox(P, x0, y0, z0, x1, y1, z1, col, edges = true) {
  P.box(x0, y0, z0, x1, y1, z1, col);
  P.carve((x, y, z) => { const bx = x === x0 || x === x1, by = y === y0 || y === y1, bz = z === z0 || z === z1; return (bx && by && bz) || (edges && bx && bz) || (edges && by && bx && (z === z0 + 1 || z === z1 - 1) && false); });
  return P;
}
const fluff = (P, col, col2, seed) => { // little wool bumps all over
  for (const v of [...P.vox.values()]) { if (!P.surface(v[0], v[1], v[2])) continue; const h = hash3(v[0], v[1], v[2], seed); if (h < 0.22) { const d = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]][Math.floor(h * 22.7) % 5]; const x = v[0] + d[0], y = v[1] + d[1], z = v[2] + d[2]; if (!P.has(x, y, z)) P.set(x, y, z, h < 0.11 ? col2 : col); } }
  P.paint((x, y, z) => (hash3(x, y, z, seed + 3) < 0.18 ? col2 : null));
};
function chicken(m) {
  const W = 0xfafaf6, W2 = 0xe8e8e0;
  const b = m.part('body', { pivot: [0, 4, 0] }); b.ell(0, 5.4, -0.6, 2.8, 2.6, 3.4, W);
  b.paint((x, y, z) => (y < 4 ? 0xf2efe6 : null));
  for (const s of [-1, 1]) { const x = s < 0 ? -3 : 2; b.box(x, 4, -2, x, 6, 1, W2); b.box(x, 5, -3, x, 6, -3, W2); b.set(x, 3, -1, W2); }
  b.box(-1, 6, -5, 0, 9, -5, W); b.box(-1, 7, -6, 0, 9, -6, W2); b.set(-1, 10, -5, W2).set(0, 10, -5, W2); // perky tail feathers
  const h = m.part('head', { parent: 'body', pivot: [0, 7.5, 2] }); h.ell(0, 9.6, 2.2, 1.9, 2.1, 1.9, W);
  h.box(-1, 9, 4, 0, 9, 5, 0xffb020); h.box(-1, 8, 4, 0, 8, 4, 0xffa018); // beak
  h.box(-1, 6, 3, 0, 7, 3, 0xe02a2a); // wattle
  h.box(-1, 11, 1, 0, 11, 3, 0xe02a2a); h.set(-1, 12, 1, 0xe83030).set(0, 12, 1, 0xe83030).set(-1, 12, 3, 0xe83030).set(0, 12, 3, 0xe83030); // comb
  for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; h.set(x, 10, 3, 0x1a1420); h.set(x, 10, 2, 0xffffff, 0.2); }
  beady(h, [1.7, 10.35, 3.15], [0.85, 0.1, 0.5], 0.56);
  for (const [n, lx] of [['legL', -2], ['legR', 1]]) { const L = m.part(n, { parent: 'body', pivot: [lx + 0.5, 3, 0.5] }); L.box(lx, 1, 0, lx, 2, 0, 0xffa020); L.box(lx - 1, 0, 1, lx + 1, 0, 1, 0xffa020); L.set(lx, 0, 0, 0xffa020).set(lx, 0, -1, 0xffa020); }
}
function cow(m) {
  const Wh = 0xf6f2ec, Bk = 0x2a2422;
  const b = m.part('body', { pivot: [0, 10, 0] }); rbox(b, -5, 7, -8, 4, 14, 7, Wh);
  // rounded black patches
  const spots = [[-5, 11, 2, 2.6], [4, 10, -4, 3], [-2, 14, -3, 2.6], [4, 12, 4, 2.2], [-5, 9, -6, 2.3], [1, 14, 4, 1.9], [0, 11, -8, 2.2], [-4, 14, 5, 1.5]];
  b.paint((x, y, z) => { const n = (hash3(x, y, z, 21) - 0.5) * 1.6; for (const [sx, sy, sz, r] of spots) if (Math.hypot(x - sx, (y - sy) * 1.15, z - sz) < r + n) return Bk; return null; });
  b.box(-2, 6, -5, 1, 6, -3, 0xf2b0b8); b.set(-2, 5, -5, 0xe898a4).set(1, 5, -5, 0xe898a4).set(-2, 5, -3, 0xe898a4).set(1, 5, -3, 0xe898a4); // udder
  const h = m.part('head', { parent: 'body', pivot: [0, 13, 7] }); rbox(h, -3, 10, 8, 2, 15, 11, Wh, false);
  h.paint((x, y, z) => (x <= -1 && y >= 13 && z <= 10 ? Bk : null)); // a patch over one eye
  rbox(h, -3, 9, 12, 2, 11, 13, 0xe8b4a8, false); h.set(-2, 11, 13, 0x6a3a34).set(1, 11, 13, 0x6a3a34); // pink muzzle with nostrils
  for (const s of [-1, 1]) {
    const x = s < 0 ? -3 : 2; h.set(x, 13, 11, 0x1a1420); h.set(x, 14, 11, s < 0 ? 0xffffff : 0xffffff, 0.15);
    const hx = s < 0 ? -4 : 3, hx2 = s < 0 ? -5 : 4; h.set(hx, 15, 9, 0xeee6d0).set(hx2, 15, 9, 0xeee6d0).set(hx2, 16, 9, 0xeee6d0).set(hx2, 17, 9, 0xd8ccb0); // horns
    h.box(hx, 13, 8, hx, 13, 9, s < 0 ? Bk : Wh).set(hx2, 13, 9, s < 0 ? Bk : Wh); // ears
  }
  beady(h, [2.7, 13.7, 11.5], [0.72, 0.05, 0.7], 0.8, { lid: 0x4a3c38 });
  legs(m, [['legFL', -5, 4], ['legFR', 2, 4], ['legBL', -5, -8], ['legBR', 2, -8]], 0, 7, 3, Wh, 0x3a3030);
  const t = m.part('tail', { parent: 'body', pivot: [0, 13, -8] }); t.box(-1, 8, -9, 0, 13, -9, Wh); t.box(-1, 6, -9, 0, 7, -9, Bk);
}
function sheep(shorn) {
  return (m) => {
    const F = 0x3a3230;
    const b = m.part('body', { pivot: [0, 8, 0] }); const wool = shorn ? 0xf2e6d8 : 0xfafaf4;
    if (shorn) { b.ell(0, 8.5, 0, 3.6, 3.2, 5.6, wool); b.paint((x, y, z) => (y < 7 ? 0xeadccc : null)); }
    else { b.ell(0, 9, 0, 4.8, 4.2, 6.3, wool); fluff(b, wool, 0xecebe2, 5); }
    const h = m.part('head', { parent: 'body', pivot: [0, 11, 5] }); rbox(h, -2, 9, 6, 1, 13, 9, F, false);
    for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; h.set(x, 12, 9, 0xf4f4f0).set(s < 0 ? -1 : 0, 12, 9, 0x1a1420); h.set(s < 0 ? -3 : 2, 12, 7, F).set(s < 0 ? -4 : 3, 11, 7, F).set(s < 0 ? -3 : 2, 12, 8, F); }
    h.set(-1, 9, 9, 0x5a4a48).set(0, 9, 9, 0x5a4a48); h.del(-2, 9, 9).del(1, 9, 9);
    if (!shorn) { h.ell(-0.0, 13.8, 7, 2.6, 1.3, 2.3, wool); fluff(h, wool, 0xecebe2, 9); h.carve((x, y, z) => z > 9 || (y < 13 && z > 6)); rbox(h, -2, 9, 6, 1, 12, 9, F, false); for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; h.set(x, 12, 9, 0xf4f4f0).set(s < 0 ? -1 : 0, 12, 9, 0x1a1420); } h.set(-1, 9, 9, 0x5a4a48).set(0, 9, 9, 0x5a4a48); h.del(-2, 9, 9).del(1, 9, 9); }
    legs(m, [['legFL', -3, 3], ['legFR', 1, 3], ['legBL', -3, -4], ['legBR', 1, -4]], 0, 5, 2, F, 0x241c1a);
    beady(h, [1.7, 12.1, 9.6], [0.66, 0.08, 0.75], 0.68, { iris: 0xf0d48a, not: 0xffffff, reach: 1.6 });
  };
}
function pig(m) {
  const P = 0xf6aab6, P2 = 0xf8c2ca, D = 0xe88898;
  const b = m.part('body', { pivot: [0, 7, 0] }); rbox(b, -4, 4, -6, 3, 10, 6, P); b.paint((x, y, z) => (y <= 4 ? P2 : null));
  const h = m.part('head', { parent: 'body', pivot: [0, 8, 6] }); rbox(h, -3, 5, 6, 2, 10, 10, P, false);
  ball(h, 0, 7.4, 11.1, 2.05, 1.6, 1.05, 0xff9aac, { n: 14, r: 8, tip: 0xffb4c0 }); for (const x of [-0.78, 0.78]) ball(h, x, 7.5, 12.06, 0.33, 0.52, 0.2, 0x9a4656, { n: 8, r: 5 }); // a snout with two nostrils
  for (const s of [-1, 1]) { h.set(s < 0 ? -3 : 2, 9, 10, 0xffffff).set(s < 0 ? -2 : 1, 9, 10, 0x1a1420); h.box(s < 0 ? -3 : 1, 11, 8, s < 0 ? -2 : 2, 11, 9, D); h.box(s < 0 ? -3 : 1, 10, 10, s < 0 ? -2 : 2, 10, 10, D); }
  h.set(-3, 9, 10, 0xffffff).set(2, 9, 10, 0xffffff);
  beady(h, [2.05, 9.35, 10.85], [0.4, 0.06, 0.9], 0.66, { lid: 0xe88898 });
  legs(m, [['legFL', -4, 3], ['legFR', 1, 3], ['legBL', -4, -6], ['legBR', 1, -6]], 0, 4, 3, P, 0xc07080);
  const t = m.part('tail', { parent: 'body', pivot: [0, 9, -6] }); t.set(-1, 9, -7, D).set(-1, 10, -8, D).set(0, 10, -8, D).set(0, 9, -8, D).set(0, 10, -7, D);
}
// a dromedary: long legs, one big hump, a curvy neck and a bright saddle blanket with tassels
function camel(m) {
  const C = 0xd8b07a, C2 = 0xc89a62, C3 = 0xe8c898, hoof = 0x5a4632;
  const b = m.part('body', { pivot: [0, 13, 0] }); rbox(b, -3, 10, -7, 2, 15, 6, C); b.paint((x, y) => (y <= 10 ? C3 : null));
  b.ell(-0.5, 16.5, -1, 2.6, 2.6, 3.4, C); b.paint((x, y, z) => (y >= 17 && ((x + z) & 3) === 0 ? C2 : null));
  for (let x = -4; x <= 3; x++) for (let z = -4; z <= 2; z++) { const edge = x === -4 || x === 3; if (z === -4 || z === 2 || edge) for (let y = edge ? 12 : 15; y <= 15; y++) if (!b.has(x, y + 1, z) || edge) b.set(x, y, z, ((x + z + 20) % 3 === 0) ? 0xffd24a : (z + 20) % 2 ? 0xd8302a : 0x2a5ad8); }
  for (const z of [-4, -1, 2]) for (const s of [-1, 1]) b.set(s < 0 ? -4 : 3, 11, z, 0xffd24a, 0.3);
  const h = m.part('head', { parent: 'body', pivot: [0, 15, 6] });
  for (let k = 0; k < 6; k++) h.box(-1, 14 + k, 6 + Math.floor(k * 0.55), 0, 15 + k, 7 + Math.floor(k * 0.55), C);
  rbox(h, -2, 19, 8, 1, 22, 13, C, false); h.box(-1, 19, 13, 0, 20, 14, C3); h.set(-1, 20, 14, 0x3a2a1a).set(0, 20, 14, 0x3a2a1a); h.box(-1, 19, 14, 0, 19, 14, 0x8a5a3a);
  for (const s of [-1, 1]) { h.set(s < 0 ? -2 : 1, 21, 11, 0x1a1420).set(s < 0 ? -2 : 1, 22, 11, 0x3a2418); h.set(s < 0 ? -2 : 1, 23, 9, C2); }
  beady(h, [1.9, 21.55, 11.6], [0.94, 0.06, 0.3], 0.72, { lid: 0x6a4a30, old: [0x1a1420, 0x3a2418] });
  h.box(-2, 20, 11, -2, 20, 13, 0xd8302a); h.box(1, 20, 11, 1, 20, 13, 0xd8302a); h.box(-1, 22, 11, 0, 22, 11, 0xd8302a);
  legs(m, [['legFL', -3, 3], ['legFR', 1, 3], ['legBL', -3, -6], ['legBR', 1, -6]], 0, 10, 2, C2, hoof);
  const t = m.part('tail', { parent: 'body', pivot: [0, 14, -7] }); t.set(-1, 13, -8, C2).set(-1, 12, -8, C2).set(-1, 11, -8, 0x5a4632);
}
// horses: five coats, a flowing mane and tail. A riding horse wears a saddle with gold stirrups; a chariot horse
// wears a gold collar, a striped blanket and a feather plume, Egyptian style.
const HORSE_COATS = [
  { c: 0x9a5a32, d: 0x7e4628, m: 0x3a2418, n: 0x5a3a26, sock: true }, // chestnut with white socks
  { c: 0x5e3a24, d: 0x4c2e1c, m: 0x1e1612, n: 0x2e2018, star: true }, // bay with a white star
  { c: 0xe6e2da, d: 0xc4beb2, m: 0xf8f6f0, n: 0xa8a098, dapple: true }, // dapple grey
  { c: 0x2c2826, d: 0x201c1a, m: 0x141010, n: 0x3a3430, sock: true, star: true }, // black with socks
  { c: 0xd8a858, d: 0xc08c40, m: 0xfaf0d8, n: 0xa87a40 }, // palomino
];
const GOLD = 0xffd24a;
function horseParts(m, k, oz, tack) {
  const C = k.c, Dk = k.d, M = k.m, hoof = 0x3a3028, white = 0xf4efe6;
  const b = m.part('body', { pivot: [0, 12, oz] });
  rbox(b, -3, 9, oz - 7, 2, 14, oz + 6, C); b.box(-2, 10, oz + 7, 1, 13, oz + 7, C); b.box(-2, 10, oz - 8, 1, 13, oz - 8, C);
  if (k.dapple) b.paint((x, y, z) => (hash3(x, y, z, 5) < 0.22 ? Dk : null)); else b.paint((x, y) => (y === 9 ? Dk : null));
  // the neck lives in the head part, so the whole head and neck dip down when it nibbles the grass
  const h = m.part('head', { parent: 'body', pivot: [0, 14, oz + 6] });
  for (let i = 0; i < 6; i++) { const f = Math.floor(i * 0.6); h.box(-2, 13 + i, oz + 5 + f, 1, 14 + i, oz + 7 + f, C); }
  rbox(h, -2, 18, oz + 8, 1, 21, oz + 11, C, false); rbox(h, -2, 16, oz + 11, 1, 18, oz + 14, C, false);
  h.box(-2, 16, oz + 14, 1, 16, oz + 14, k.n); h.set(-2, 17, oz + 14, 0x1a1210).set(1, 17, oz + 14, 0x1a1210);
  for (const x of [-2, 1]) { h.set(x, 20, oz + 10, 0x1a1420).set(x, 20, oz + 9, 0xffffff); h.set(x, 22, oz + 8, C).set(x, 23, oz + 8, Dk); }
  beady(h, [1.9, 20.6, oz + 10.5], [0.94, 0.04, 0.32], 0.74, { lid: k.d });
  if (k.star) h.set(-1, 20, oz + 11, white).set(0, 20, oz + 11, white).set(-1, 18, oz + 14, white).set(0, 18, oz + 14, white);
  for (const [y, z] of [[14, 4], [15, 4], [16, 5], [17, 5], [18, 6], [19, 7], [20, 7], [21, 7]]) { h.set(-1, y, oz + z, M).set(0, y, oz + z, M); h.set(-1, y + 1, oz + z, M); }
  h.set(-1, 22, oz + 9, M).set(0, 22, oz + 9, M);
  // legs with dark hooves (and white socks on some)
  for (const [n, lx, lz] of [['legFL', -3, oz + 3], ['legFR', 1, oz + 3], ['legBL', -3, oz - 6], ['legBR', 1, oz - 6]]) {
    const L = m.part(n, { parent: 'body', pivot: [lx + 1, 9, lz + 1] }); L.box(lx, 0, lz, lx + 1, 9, lz + 1, C); L.box(lx, 0, lz, lx + 1, 0, lz + 1, hoof);
    if (k.sock) L.box(lx, 1, lz, lx + 1, 2, lz + 1, white);
  }
  const t = m.part('tail', { parent: 'body', pivot: [0, 13, oz - 8] }); t.box(-1, 12, oz - 9, 0, 13, oz - 9, M); t.box(-1, 4, oz - 10, 0, 12, oz - 10, M); t.set(-1, 3, oz - 10, M);
  if (tack === 'saddle') {
    const L1 = 0x7a3a1e, L2 = 0x5a2a14;
    b.box(-3, 15, oz - 3, 2, 15, oz + 1, L1); b.box(-1, 16, oz + 1, 0, 16, oz + 1, L2); b.box(-2, 16, oz - 3, 1, 16, oz - 3, L2);
    for (const x of [-4, 3]) { b.box(x, 11, oz - 2, x, 15, oz, 0x2a5ad8); b.set(x, 11, oz - 1, GOLD); b.set(x, 9, oz - 1, GOLD); }
    h.paint((x, y, z) => (z === oz + 12 && y >= 16 && y <= 18 ? L2 : null)); // bridle
  } else if (tack === 'chariot') {
    h.paint((x, y, z) => (z === oz + 6 && y >= 13 && y <= 16 ? GOLD : null)); // gold collar
    h.paint((x, y, z) => (z === oz + 12 && y >= 16 && y <= 18 ? GOLD : null));
    h.box(-1, 22, oz + 9, 0, 24, oz + 9, 0xd8302a); h.set(-1, 25, oz + 9, 0x2a5ad8).set(0, 25, oz + 8, 0x2a5ad8).set(-1, 26, oz + 8, 0xd8302a); // feather plume
    for (let z = oz - 4; z <= oz + 3; z++) for (const x of [-4, 3]) for (let y = 10; y <= 14; y++) b.set(x, y, z, y === 10 ? GOLD : (z + 40) % 3 === 0 ? 0xd8302a : (z + 40) % 3 === 1 ? 0x2a5ad8 : 0x2ab8a8);
    b.box(-3, 15, oz - 4, 2, 15, oz + 3, 0x2a5ad8); b.paint((x, y, z) => (y === 15 && (x === -3 || x === 2) ? GOLD : null));
  }
  return b;
}
const horse = (k) => (m) => horseParts(m, k, 0, 'saddle');
export const ANIMAL_BUILD = { horse: (m, k) => horseParts(m, HORSE_COATS[k % HORSE_COATS.length], 0, 'saddle') };
// an Egyptian chariot: a red, blue and gold car with six-spoked wheels, pulled by a horse in its finest plume
function chariot(m) {
  const b = horseParts(m, HORSE_COATS[4], 9, 'chariot');
  const R = 0xb8302a, Bl = 0x2a4ab8, T = 0x2ab8a8, WD = 0x8a5a32, WD2 = 0x5a3a20;
  b.box(-4, 6, -12, 3, 6, -3, WD); b.box(-3, 5, -11, 2, 5, -4, WD2);
  for (let z = -12; z <= -3; z++) { const top = 7 + Math.round((z + 12) * 0.67); for (const x of [-4, 3]) for (let y = 7; y <= top; y++) b.set(x, y, z, y === top ? GOLD : (z + y + 40) % 4 === 0 ? T : R); }
  for (let x = -4; x <= 3; x++) for (let y = 7; y <= 13; y++) b.set(x, y, -3, y === 13 || y === 7 ? GOLD : Bl);
  for (let x = -3; x <= 2; x++) for (let y = 8; y <= 12; y++) { const r = Math.hypot(x + 0.5, y - 10); if (r < 2.1) b.set(x, y, -2, r < 1.1 ? 0xffe890 : GOLD); } // the sun disc
  for (let z = -2; z <= 12; z++) { const y = 8 + Math.round((z + 2) * 3 / 14); b.set(-4, y, z, WD2).set(3, y, z, WD2); } // shafts along the horse
  b.box(-4, 11, 13, -4, 15, 13, GOLD); b.box(3, 11, 13, 3, 15, 13, GOLD); b.box(-3, 16, 13, 2, 16, 13, GOLD); // the yoke over its shoulders
  b.box(-5, 6, -8, 4, 6, -8, WD2);
  const wheel = (n, x) => {
    const P = m.part(n, { parent: 'body', pivot: [x + 0.5, 6.5, -7.5] });
    for (let y = 0; y <= 12; y++) for (let z = -14; z <= -2; z++) {
      const dy = y - 6, dz = z + 8, r = Math.hypot(dy, dz); if (r > 6.3) continue;
      const s = Math.atan2(dy, dz) / (Math.PI / 3); const spoke = Math.abs(s - Math.round(s)) * (Math.PI / 3) * r < 0.66;
      if (r >= 5.1) P.set(x, y, z, (y + z + 40) % 3 === 0 ? GOLD : WD2); else if (r < 1.4) P.set(x, y, z, GOLD); else if (spoke) P.set(x, y, z, WD);
    }
  };
  wheel('wheelL', -6); wheel('wheelR', 5);
}
// a Transylvanian hay cart: four painted wheels, ladder sides and a soft heap of hay to sit on
function cart(m) {
  const b = horseParts(m, HORSE_COATS[1], 11, 'chariot'), WD = 0x9a6a3a, WD2 = 0x6a4626, R = 0xc83a34, H1 = 0xe2bf5a, H2 = 0xc79f3c, H3 = 0xf4da86; b.box(-5, 7, -17, 4, 7, -2, WD); b.box(-4, 6, -16, 3, 6, -3, WD2);
  for (let z = -17; z <= -2; z++) for (const x of [-6, 5]) { b.set(x, 8, z, WD2); b.set(x, 12, z, R); if (z % 3 === 0) for (let y = 9; y < 12; y++) b.set(x, y, z, WD); } for (let x = -5; x <= 4; x++) { b.set(x, 8, -18, WD2); b.set(x, 11, -18, R); if (x % 3 === 0) b.set(x, 9, -18, WD).set(x, 10, -18, WD); b.set(x, 8, -1, WD).set(x, 9, -1, WD); }
  for (let x = -5; x <= 4; x++) for (let z = -16; z <= -5; z++) { const top = 8 + Math.round(3.4 * Math.cos(((x + 0.5) / 5.6) * 1.35) * Math.cos(((z + 10.5) / 7.2) * 1.2) + hash3(x, 1, z, 4) * 1.2); for (let y = 8; y <= top; y++) { const n = hash3(x, y, z, 7); b.set(x, y, z, n < 0.3 ? H2 : n > 0.75 ? H3 : H1); } } b.box(-4, 9, -4, 3, 9, -2, WD); b.box(-4, 10, -4, 3, 10, -3, 0xb8302a);
  for (let z = -1; z <= 14; z++) { const y = 8 + Math.round((z + 1) * 3 / 15); b.set(-4, y, z, WD2).set(3, y, z, WD2); } const wheel = (n, x, zc, r) => { const P = m.part(n, { parent: 'body', pivot: [x + 0.5, r, zc + 0.5] }); for (let y = 0; y <= r * 2; y++) for (let z = zc - r; z <= zc + r; z++) { const dy = y - r, dz = z - zc, q = Math.hypot(dy, dz); if (q > r + 0.3) continue; const s = Math.atan2(dy, dz) / (Math.PI / 4), sp = Math.abs(s - Math.round(s)) * (Math.PI / 4) * q < 0.6; if (q >= r - 0.9) P.set(x, y, z, WD2); else if (q < 1.4) P.set(x, y, z, 0xffc83a); else if (sp) P.set(x, y, z, R); } }; wheel('wheelL', -8, -13, 5); wheel('wheelR', 7, -13, 5); wheel('wheelFL', -8, -3, 4); wheel('wheelFR', 7, -3, 4);
}
function rabbit(col) {
  return (m) => {
    const light = col === 0xf4f0ea ? 0xfffcf6 : 0xf2e6d4; const pink = 0xf6b8c4;
    const b = m.part('body', { pivot: [0, 3, 0] }); b.ell(0, 3.6, -0.8, 2.3, 2.3, 3, col);
    for (const s of [-1, 1]) b.ell(s * 1.7, 2.8, -2, 1.2, 1.8, 2, col); // haunches
    b.paint((x, y, z) => (y <= 2 && z > -2 ? light : null));
    b.box(-1, 4, -4, 0, 5, -4, 0xffffff); b.box(-1, 4, -5, 0, 4, -5, 0xffffff); // cotton tail
    const h = m.part('head', { parent: 'body', pivot: [0, 5, 2] }); h.ell(0, 6.2, 2.6, 2.1, 2, 2, col);
    h.set(-1, 5, 4, light).set(0, 5, 4, light); h.set(-1, 6, 5, pink).set(0, 6, 5, pink);
    for (const s of [-1, 1]) {
      const x = s < 0 ? -2 : 1; h.set(x, 7, 4, 0x1a1420); h.set(x, 7, 3, 0x1a1420);
      const ex = s < 0 ? -2 : 1; h.box(ex, 8, 2, ex, 12, 2, col); h.box(ex, 9, 3, ex, 11, 3, pink); h.set(ex, 12, 3, col);
    }
    beady(h, [1.75, 7.15, 3.95], [0.85, 0.1, 0.5], 0.64);
    for (const [n, lx, lz, long] of [['legFL', -2, 1, 0], ['legFR', 1, 1, 0], ['legBL', -2, -2, 1], ['legBR', 1, -2, 1]]) { const L = m.part(n, { parent: 'body', pivot: [lx + 0.5, 1.5, lz + 0.5] }); L.box(lx, 0, lz, lx, 1, lz, col); if (long) L.box(lx, 0, lz + 1, lx, 0, lz + 1, light); else L.set(lx, 0, lz + 1, light); if (long) { ball(L, lx + 0.5, 0.55, lz + 1.0, 0.68, 0.55, 1.75, col, { n: 9 }); ball(L, lx + 0.5, 0.42, lz + 2.0, 0.6, 0.42, 0.85, light, { n: 9 }); } else { ball(L, lx + 0.5, 1.0, lz + 0.5, 0.62, 1.25, 0.66, col, { n: 9 }); ball(L, lx + 0.5, 0.42, lz + 0.95, 0.6, 0.44, 0.85, light, { n: 9 }); } }
  };
}
// a little beach crab: a speckled orange shell, eyes on stalks, two big claws and three legs on each side. It is built
// facing +x, so walking "forwards" makes it scuttle sideways, the way crabs do.
function crab(m) {
  const shell = 0xe8562a, dark = 0xbe3a1a, belly = 0xf8d2a8, eye = 0x1a1420;
  const b = m.part('body', { pivot: [0, 2, 0] });
  b.ell(0, 3, 0, 2.9, 1.8, 4.3, shell);
  b.paint((x, y, z) => (y <= 1 ? belly : y >= 4 && hash3(x, y, z, 5) < 0.22 ? dark : null));
  for (const s of [-1, 1]) { const z = s < 0 ? -2 : 1, zo = s < 0 ? -3 : 2; b.box(2, 4, z, 2, 6, z, shell); ball(b, 2.9, 7.7, s * 2, 1.0, 1.05, 1.0, eye, { k: 11 }); ball(b, 3.55, 8.35, s * 2 + 0.25, 0.27, 0.27, 0.27, 0xffffff, { n: 6, r: 4, g: 0.5 }); void zo; }
  b.set(2, 3, -1, dark).set(2, 3, 0, dark); // a little mouth
  const mz = (s, z) => (s < 0 ? z : -1 - z); // mirror left to right
  for (const s of [-1, 1]) {
    const c = m.part(s < 0 ? 'clawL' : 'clawR', { parent: 'body', pivot: [2, 3, s * 3.5] });
    for (const [x, z] of [[2, -3], [2, -4], [3, -4], [3, -5]]) if (!b.has(x, 3, mz(s, z))) c.set(x, 3, mz(s, z), shell);
    // the pincer: a chunky palm, a long upper finger and a shorter lower one, with dark tips
    for (let z = -7; z <= -5; z++) { const zz = mz(s, z); c.box(4, 2, zz, 5, 4, zz, shell); c.set(6, 4, zz, shell).set(7, 4, zz, dark).set(6, 2, zz, dark); }
  }
  for (const s of [-1, 1]) {
    const L = m.part(s < 0 ? 'legL' : 'legR', { parent: 'body', pivot: [0, 2.5, s * 3.5] });
    for (const x of [-3, -1, 1]) { for (let z = -1; z >= -6; z--) if (!b.has(x, 2, mz(s, z))) L.set(x, 2, mz(s, z), shell); L.set(x, 1, mz(s, -7), shell).set(x, 0, mz(s, -7), dark); }
  }
}
export const ANIMALS = {
  chicken: { name: 'Chicken', build: chicken, size: 0.95, speed: 1.6, cry: 'cluck', pitch: 1, flee: 4.5, w: 3 },
  cow: { name: 'Cow', build: cow, size: 1.0, speed: 1.3, cry: 'moo', pitch: 1, flee: 4, w: 2 },
  sheep: { name: 'Sheep', build: sheep(false), size: 0.95, speed: 1.3, cry: 'baa', pitch: 1, flee: 4, w: 2 },
  pig: { name: 'Pig', build: pig, size: 1.0, speed: 1.5, cry: 'oink', pitch: 1, flee: 4.5, w: 2, cam: 5.5 },
  camel: { name: 'Camel', build: camel, size: 1.25, speed: 1.4, cry: 'moan', pitch: 0.55, flee: 4, w: 2, cam: 7.2, seat: [0, 1.32, -0.18], ride: [7, 10.5] },
  horse: { name: 'Horse', build: horse(HORSE_COATS[0]), size: 1.2, speed: 1.6, cry: 'neigh', pitch: 1, flee: 6, w: 2, cam: 7, seat: [0, 1.16, -0.07], ride: [8, 13.5], legsDown: true },
  chariot: { name: 'Chariot', build: chariot, size: 1.3, speed: 1.2, cry: 'neigh', pitch: 1.1, flee: 0, w: 0, cam: 8.5, seat: [0, 0.885, -0.55], ride: [7.5, 12.5], stand: true, park: true },
  cart: { name: 'Hay Cart', build: cart, size: 1.15, speed: 1.2, cry: 'neigh', pitch: 0.9, flee: 0, w: 0, cam: 9.5, seat: [0, 0.72, -0.25], ride: [7, 11.5], park: true },
  ...BEASTS,
  rabbit: { name: 'Rabbit', build: rabbit(0xb08860), size: 0.95, speed: 3, cry: 'squeak', pitch: 1.3, flee: 6.5, w: 2, hop: true, shy: true },
  crab: { name: 'Crab', build: crab, size: 1.0, speed: 1.9, cry: 'snip', pitch: 1, flee: 4.2, w: 2, shy: 'fast' }, // crabs only scuttle off if you run at them
};
const TYPES = Object.keys(ANIMALS);
const GRASSY = new Set([B.GRASS, B.SNOW_GRASS]);
const PIG_SEAT = { seat: [0, 0.8, -0.05], cam: 5.5, half: [0.45, 0.6] };
// each animal's favourite food (Glowberries work for everyone)
const FAV = { chicken: 'wheat_seeds', cow: 'wheat', sheep: 'wheat', pig: 'carrot', rabbit: 'carrot', camel: 'dates', crab: 'fish', horse: 'carrot', chariot: 'carrot', cart: 'carrot' };
for (const k in BEASTS) FAV[k] = BEASTS[k].fav;

export class Animal {
  constructor(g, type, pos, o = {}) {
    this.g = g; this.type = type; this.def = ANIMALS[type]; this.isAnimal = true; this.mat = makeCreatureMaterial();
    this.shorn = !!o.shorn; this.woolT = o.woolT || 0; this.tame = !!o.tame; this.eggT = o.eggT ?? rand(40, 100); this.milkT = o.milkT || 0; this.followT = 0; this.color = o.color || 0;
    this.pos = new THREE.Vector3(); this.build(); this.pos.copy(pos); this.yaw = o.yaw ?? rand(0, Math.PI * 2); this.h = this.yaw; this.pitch = 0; this.roll = 0;
    this.t = rand(0, 10); this.speed = 0; this.vy = 0; this.vel = new THREE.Vector3(); this.onGround = true; this.wanderT = rand(1, 5); this.goal = null; this.graze = 0;
    this.dizzyT = 0; this.fleeT = 0; this.from = null; this.happyT = 0; this.cryT = rand(6, 20); this.rider = false; this.hopT = 0; this.stuckT = 0;
  }
  get name() { return this.def.name; }
  build() {
    const g = this.g; const keep = this.root ? this.pos.clone() : null; if (this.root) g.scene.remove(this.root);
    const key = 'animal_' + this.type + (this.type === 'sheep' && this.shorn ? '_shorn' : '') + (this.type === 'rabbit' || this.type === 'horse' ? '_' + this.color : '');
    const fn = this.type === 'sheep' ? sheep(this.shorn) : this.type === 'rabbit' ? rabbit([0xb08860, 0xf4f0ea, 0x7a6a5a][this.color] || 0xb08860) : this.type === 'horse' ? horse(HORSE_COATS[this.color] || HORSE_COATS[0]) : this.def.build;
    const inst = instantiate(key, fn, this.mat); this.root = inst.root; this.parts = inst.parts; this.root.scale.setScalar(this.def.size); this.root.rotation.order = 'YXZ';
    this.height = inst.height * this.def.size; this.radius = Math.max(0.3, inst.radius * this.def.size * 0.8); if (keep) this.root.position.copy(keep); this.pos = this.root.position; g.scene.add(this.root);
  }
  center(v) { return v.set(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z); }
  // ---- what pressing E does
  action() {
    const g = this.g, sel = g.inv.selected(); const feed = !(this.def.park && !g.riding) && (sel === 'berry' || sel === FAV[this.type]) && g.inv.count(sel) > 0;
    if (this.call && !this.led) return ['call', 'Come home with me!']; if (this.led) return ['pat', 'Good sheep!'];
    /* Gheorghe's bear: a Glowberry from your bag will do, you need not hold it */ const bee = !feed && this.type === 'bear' && g.folk && g.folk.here && g.folk.q.bee === 1 && g.inv.count('berry') > 0; this.food = bee ? 'berry' : sel; if (bee) return ['feed', 'Give the bear a Glowberry'];
    if (feed) return ['feed', `Feed the ${this.name.toLowerCase()} ${sel === 'berry' ? 'a Glowberry' : 'some ' + (sel === 'wheat_seeds' ? 'seeds' : sel)}`];
    if (this.type === 'chicken' && this.eggT <= 0) return ['egg', 'Collect the egg'];
    if (this.type === 'cow' && this.milkT <= 0) return ['milk', 'Milk the cow'];
    if (this.type === 'sheep' && !this.shorn) return ['shear', 'Shear the sheep'];
    if ((this.type === 'pig' || this.def.ride) && !g.riding) return ['ride', this.type === 'chariot' ? 'Hop in the chariot!' : this.type === 'cart' ? 'Hop on the hay cart!' : `Ride the ${this.type}!`];
    return ['pat', `Pat the ${this.name.toLowerCase()}`];
  }
  interact() {
    const g = this.g; const [a] = this.action(); const at = this.center(tv).clone(); this.happyT = 2; this.fleeT = 0; this.cry();
    if (a === 'call') { this.call(); return; }
    if (a === 'feed') {
      if (g.folk) g.folk.fed(this);
      g.inv.take(this.food || g.inv.selected()); g.vfx.burst('hearts', at.setY(this.pos.y + this.height + 0.2), 8); this.followT = 40;
      g.ui.toast(this.tame ? `The ${this.name.toLowerCase()} munches happily.` : g.homes && g.homes.base ? `The ${this.name.toLowerCase()} follows you! Lead it to your base and it will live there.` : `The ${this.name.toLowerCase()} follows you around for a while!`, 'good');
      if (this.type === 'chicken') this.eggT = Math.min(this.eggT, 8); if (this.type === 'cow') this.milkT = Math.min(this.milkT, 10); return;
    }
    if (a === 'egg') { this.eggT = rand(60, 110); g.inv.add('egg', 1); g.ui.toast('+1 Egg', 'bonus', g.itemIcon('egg')); g.audio.sfx('pickup'); g.quests && g.quests.add('pet', 1); return; }
    if (a === 'milk') { this.milkT = 90; g.inv.add('milk', 1); g.ui.toast('+1 Milk', 'bonus', g.itemIcon('milk')); g.audio.sfx('drink'); return; }
    if (a === 'shear') { this.shorn = true; this.woolT = 180; this.build(); g.inv.add('b:' + B.CLOTH_WHITE, 2); g.ui.toast('+2 White Wool. It grows back in a few minutes!', 'bonus', g.itemIcon('b:' + B.CLOTH_WHITE)); g.vfx.burst('block', tv.set(this.pos.x - 0.5, this.pos.y + 0.3, this.pos.z - 0.5), 14, { color: [0.98, 0.98, 0.95] }); g.audio.sfx('swing'); return; }
    if (a === 'ride') { this.h = this.yaw; this.followT = 0; this.graze = 0; this.goal = null; g.vehicles.mount(this); return; }
    g.vfx.burst('hearts', at.setY(this.pos.y + this.height + 0.2), 5); g.quests && g.quests.add('pet', 1);
  }
  cry(p = 1) { this.g.audio.sfx(this.def.cry, this.def.pitch * p * rand(0.92, 1.08), this.pos); }
  // ---- bonks and scares: dizzy for a moment, then off they run
  bonk(from) { if (this.g.riding === this) return; this.dizzyT = 2.2; this.fleeT = 4; this.from = from.clone(); this.cry(1.2); this.vy = 4; this.followT = 0; }
  scare(from) { if (this.g.riding === this || this.fleeT > 1) return; this.fleeT = 3; this.from = from.clone(); if (Math.random() < 0.3) this.cry(1.15); }
  // ---------------------------------------------------------------- moving about
  update(dt, c) {
    const g = this.g; if (g.riding === this) { if (c) this.ride(dt, c); return; }
    this.t += dt; if (this.happyT > 0) this.happyT -= dt; if (this.cryT > 0) this.cryT -= dt; else { this.cryT = rand(10, 30); if (this.pos.distanceTo(g.player.pos) < 18) this.cry(); }
    if (this.type === 'chicken' && this.eggT > 0) this.eggT -= dt; if (this.milkT > 0) this.milkT -= dt;
    if (this.shorn) { this.woolT -= dt; if (this.woolT <= 0) { this.shorn = false; this.build(); } }
    if (this.followT > 0) this.followT -= dt; if (this.parkT > 0) this.parkT -= dt;
    const P = g.player.pos, w = g.world; const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz);
    let want = 0, face = null; const D0 = this.def; let M0 = null; if (D0.mind && this.dizzyT <= 0 && this.fleeT <= 0 && !(this.followT > 0)) M0 = mind(this, dt, d, dx, dz); else this.sit = this.up = this.howl = 0;
    if (this.dizzyT > 0) { this.dizzyT -= dt; if (Math.random() < dt * 6) g.vfx.burst('sparkle', tv.set(this.pos.x, this.pos.y + this.height + 0.2, this.pos.z), 1); }
    else if (this.fleeT > 0) { this.fleeT -= dt; const f = this.from || P; face = Math.atan2(this.pos.x - f.x, this.pos.z - f.z); want = D0.flee; }
    else if (M0) { face = M0.face; want = M0.want; this.graze = 0; this.goal = null; }
    else if (this.followT > 0 && !g.riding) {
      face = Math.atan2(dx, dz); want = d > 3 ? clamp(d, 0, this.led ? 7.5 : 4.5) : 0;
      // led home: it moves in at your base for good
      const Hs = this.homeSpot(); if (!this.tame && Hs && g.homes && g.homes.base && Math.hypot(Hs.x - this.pos.x, Hs.z - this.pos.z) < 7) this.settle();
    } else if (g.state === 'play' && (D0.shy === 'fast' ? d < 5 && (g.player.sprinting || g.riding) : D0.shy && d < 6 && !g.player.crouch)) { face = Math.atan2(-dx, -dz); want = D0.flee * 0.8; }
    else {
      // wander about (tame ones stay near home), now and then stop for a nibble of grass
      this.wanderT -= dt; const Hs = this.tame && !(this.parkT > 0) ? this.homeSpot() : null;
      if (D0.park && this.wanderT < 0) { this.wanderT = rand(4, 9); this.graze = rand(1.5, 3.5); this.goal = null; }
      if (Hs && Math.hypot(Hs.x - this.pos.x, Hs.z - this.pos.z) > 40) { this.pos.set(Hs.x + rand(-1, 1), Hs.y, Hs.z + rand(-1, 1)); const fl = w.floorBelow(this.pos.x, Hs.y + 3, this.pos.z, 8); if (fl > 0) this.pos.y = fl; }
      if (this.goal) { const gx = this.goal.x - this.pos.x, gz = this.goal.z - this.pos.z; if (Math.hypot(gx, gz) < 0.6 || this.wanderT < -6) { this.goal = null; this.wanderT = rand(2, 7); this.graze = rand(1.5, 4); } else { face = Math.atan2(gx, gz); want = D0.speed; } }
      else if (this.wanderT < 0) { const r = Hs ? (Hs.r || 4) : 7; const cx = Hs ? Hs.x : this.pos.x, cz = Hs ? Hs.z : this.pos.z; const a = rand(0, Math.PI * 2), rr = rand(1, r); this.goal = { x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr }; }
      if (this.graze > 0) this.graze -= dt;
      if (g.sky && g.sky.isNight && !this.goal && !D0.mind) want = 0;
      if (this.type === 'crab' && !this.goal && d < 4.5) face = Math.atan2(dx, dz) - Math.PI / 2; // crabs turn to look at you
    }
    if (face !== null) this.yaw += angleDiff(this.yaw, face) * Math.min(1, dt * 6);
    this.speed = damp(this.speed, want, 5, dt);
    this.walk(dt);
    this.root.rotation.set(0, this.yaw, 0); this.animate(dt);
  }
  homeSpot() { const H = this.g.homes; if (!H || !H.base) return null; const s = H.spotFor('garden'); return s || H.yard(); }
  settle() { const g = this.g; if (g.animals.tameCount() >= 14) return; this.tame = true; this.followT = 0; g.vfx.burst('hearts', this.center(tv).setY(this.pos.y + this.height + 0.3), 12); g.audio.sfx('levelup'); g.ui.toast(`The ${this.name.toLowerCase()} lives at your base now!`, 'bonus'); g.save && g.save(); }
  walk(dt) {
    const w = this.g.world; const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const floor = (x, z, y) => { const f = w.floorBelow(x, y + 1.6, z, 6); return f; };
    if (this.speed > 0.05 && (!this.def.hop || !this.onGround || this.hopT <= 0)) {
      const nx = clamp(this.pos.x + fx * this.speed * dt, 2, W - 2), nz = clamp(this.pos.z + fz * this.speed * dt, 2, D - 2); const f = floor(nx, nz, this.pos.y);
      const wet = w.get(Math.floor(nx), Math.floor(f - 0.5), Math.floor(nz)); const under = w.get(Math.floor(nx), SEA, Math.floor(nz));
      const ok = f > 0 && f - this.pos.y <= 1.05 && wet !== B.WATER && wet !== B.LAVA && !(under === B.WATER && f <= SEA + 1) && !IS_SOLID[w.get(Math.floor(nx), Math.floor(f + 0.5), Math.floor(nz))];
      if (ok) { this.pos.x = nx; this.pos.z = nz; if (f > this.pos.y + 0.1 && this.onGround) this.vy = 6; this.stuckT = 0; }
      else { this.stuckT += dt; if (this.stuckT > 0.6) { this.stuckT = 0; this.yaw += rand(1.5, 3); this.goal = null; } }
    }
    if (this.def.hop && this.onGround && this.speed > 0.4) { this.hopT -= this.g.state ? 0.016 : 0; if (this.hopT <= 0) { this.vy = 5; this.hopT = 0.25; this.onGround = false; } }
    const fl = floor(this.pos.x, this.pos.z, this.pos.y - 0.4); this.vy -= 22 * dt; this.pos.y += this.vy * dt; this.onGround = false;
    if (fl > 0 && this.pos.y <= fl) { this.pos.y = fl; this.vy = 0; this.onGround = true; } if (this.pos.y < 0) this.pos.y = Math.max(1, w.groundAt(this.pos.x, this.pos.z) + 1);
  }
  // ---------------------------------------------------------------- riding a pig
  seatWorld(out) { const s = this.def.seat || PIG_SEAT.seat; this.root.updateMatrixWorld(); return out.set(s[0], s[1], s[2]).applyMatrix4(this.root.matrixWorld); }
  ride(dt, c) {
    const g = this.g, w = g.world; this.t += dt; const turn = angleDiff(this.h, c.yaw); this.h += turn * Math.min(1, dt * 3);
    const lucky = g.dracS && g.dracS.me.q.carter === 3 ? 1.22 : 1; const top = this.def.ride ? this.def.ride[c.boost ? 1 : 0] * lucky : c.boost ? 8.5 : 5.5; const fx = Math.sin(this.h), fz = Math.cos(this.h);
    this.speed = damp(this.speed, Math.max(0, c.fwd) * top + Math.min(0, c.fwd) * 2.5, 4, dt);
    const nx = clamp(this.pos.x + fx * this.speed * dt, 2, W - 2), nz = clamp(this.pos.z + fz * this.speed * dt, 2, D - 2); const f = w.floorBelow(nx, this.pos.y + 1.6, nz, 6);
    const wet = w.get(Math.floor(nx), Math.floor(f - 0.5), Math.floor(nz));
    if (f > 0 && f - this.pos.y <= 1.05 && wet !== B.WATER && wet !== B.LAVA && !IS_SOLID[w.get(Math.floor(nx), Math.floor(f + 0.5), Math.floor(nz))] && !IS_SOLID[w.get(Math.floor(nx), Math.floor(f + 1.5), Math.floor(nz))]) { this.pos.x = nx; this.pos.z = nz; if (f > this.pos.y + 0.1 && this.onGround) this.vy = 6.5; }
    else this.speed *= 0.5;
    if (c.jump && this.onGround) { this.vy = 6.5; this.onGround = false; this.cry(1.2); }
    const fl = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 8); this.vy -= 22 * dt; this.pos.y += this.vy * dt; this.onGround = false; if (fl > 0 && this.pos.y <= fl) { this.pos.y = fl; this.vy = 0; this.onGround = true; }
    this.yaw = this.h; this.vel.set(fx * this.speed, this.vy, fz * this.speed); this.pitch = 0; this.roll = damp(this.roll, -turn * 0.15, 4, dt);
    this.root.rotation.set(0, this.h, this.roll); if (Math.random() < dt * 0.07) this.cry(); this.animate(dt);
  }
  hurt() { /* animals never get hurt */ }
  animate(dt) {
    const p = this.parts, t = this.t; const run = clamp(this.speed / 3, 0, 1); const ph = t * (6 + Math.min(this.speed, 7) * 2.5);
    if (p.wheelL) { this.wheelA = ((this.wheelA || 0) + this.speed * dt / (0.45 * this.def.size)) % (Math.PI * 2); p.wheelL.rotation.x = this.wheelA; p.wheelR.rotation.x = this.wheelA; if (p.wheelFL) p.wheelFL.rotation.x = p.wheelFR.rotation.x = this.wheelA * 1.25; }
    for (const [n, o] of [['legFL', 0], ['legBR', 0], ['legFR', Math.PI], ['legBL', Math.PI], ['legL', 0], ['legR', Math.PI]]) if (p[n]) p[n].rotation.x = Math.sin(ph + o) * 0.7 * run;
    const nib = this.graze > 0 && this.speed < 0.2 ? 1 : 0;
    if (p.head) { p.head.rotation.x = nib * (0.7 + Math.sin(t * 9) * 0.12) + (this.type === 'chicken' && this.speed > 0.2 ? Math.sin(ph * 2) * 0.2 : 0); p.head.rotation.z = this.dizzyT > 0 ? Math.sin(t * 9) * 0.3 : 0; }
    if (p.tail) p.tail.rotation.y = Math.sin(t * (this.happyT > 0 ? 12 : 3)) * 0.4;
    if (this.def.mind) pose(this, p, dt);
    if (p.clawL) { const wave = this.happyT > 0 ? 0.45 + Math.sin(t * 13) * 0.35 : this.fleeT > 0 ? 0.35 : Math.pow(Math.max(0, Math.sin(t * 1.3)), 8) * 0.35; p.clawL.rotation.z = wave; p.clawR.rotation.z = this.happyT > 0 ? 0.45 + Math.sin(t * 13 + 1.6) * 0.35 : wave; p.clawL.rotation.y = -Math.sin(t * 5) * 0.06 * run; p.clawR.rotation.y = Math.sin(t * 5) * 0.06 * run; }
    if (this.happyT > 1.5 && this.onGround) this.pos.y += Math.max(0, Math.sin(t * 12)) * 0.02;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
  toJSON() { return { t: this.type, x: +this.pos.x.toFixed(2), y: +this.pos.y.toFixed(2), z: +this.pos.z.toFixed(2), shorn: this.shorn, woolT: Math.round(this.woolT), color: this.color }; }
}

export class Animals {
  constructor(g) { this.g = g; this.list = []; this.spawnT = 2; }
  tameCount() { return this.list.filter((a) => a.tame).length; }
  load(arr) { this.clear(); for (const o of arr || []) if (ANIMALS[o.t]) this.list.push(new Animal(this.g, o.t, new THREE.Vector3(o.x, o.y, o.z), Object.assign({ tame: true }, o))); }
  toJSON() { return this.list.filter((a) => a.tame).map((a) => a.toJSON()); }
  clear() { if (this.g.riding && this.g.riding.isAnimal) this.g.vehicles.dismount(true); for (const a of this.list) a.dispose(); this.list = []; }
  near(P, r = 2.6) { let best = null, bd = r; for (const a of this.list) { if (this.g.riding === a) continue; const d = Math.hypot(a.pos.x - P.x, a.pos.z - P.z) + Math.max(0, Math.abs(a.pos.y - P.y) - 1); if (d < bd) { bd = d; best = a; } } return best; }
  hitAt(p, r) { for (const a of this.list) if (this.g.riding !== a && a.center(tv2).distanceTo(p) < a.radius + r) return a; return null; }
  inFront(eye, dir, reach) { for (const a of this.list) { if (this.g.riding === a) continue; const to = tv2.copy(a.pos).sub(eye).setY(0); const d = to.length() - a.radius; if (d > reach || Math.abs(a.pos.y - eye.y + 1.2) > 2.2) continue; if (d > 0.6 && to.normalize().dot(dir) < 0.45) continue; return a; } return null; }
  // a direct hit from something big: gone in a puff (another one comes along later). Your own animals only ever get dizzy
  shoot(a, n, from) { if (a.tame || this.g.riding === a) { this.bonk(a, from); return; } a.life = (a.life ?? 10 + a.radius * 12) - n; if (a.life > 0) { a.bonk(from); return; } this.puff(a); }
  puff(a) { const i = this.list.indexOf(a); if (i < 0) return; this.list.splice(i, 1); const g = this.g, p = a.pos; a.cry(1.2); g.audio.sfx('poof', 1, p); g.vfx.burst('smoke', tv.set(p.x, p.y + a.radius, p.z), 16, { color: [0.86, 0.86, 0.9] }); g.vfx.burst('sparkle', tv, 8); a.dispose(); }
  bonk(a, from) { a.bonk(from); if (performance.now() - (this._msgT || 0) > 6000) { this._msgT = performance.now(); this.g.ui.toast(`Bonk! The ${a.name.toLowerCase()} is a bit dizzy, but it's fine.`, ''); } }
  scare(from, dir, range) { for (const a of this.list) { const to = tv2.copy(a.center(tv)).sub(from); const d = to.length(); if (d < range + 1 && to.dot(dir) / (d || 1) > 0.8) a.scare(from); } }
  blast(pos, reach, dmg = 0) { for (const a of [...this.list]) { const d = a.pos.distanceTo(pos); if (d < reach + 1) { if (dmg) this.shoot(a, dmg * (1.2 - d / (reach + 1)), pos); else a.bonk(pos); } } }
  shore(x, z) { const w = this.g.world; for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [2, -2], [-2, 2], [-2, -2]]) if (w.get(x + dx, SEA, z + dz) === B.WATER) return true; return false; }
  // wild animals wander into the grassy places near you (never inside gyms or towns)
  trySpawn() {
    const g = this.g, w = g.world, P = g.player.pos; if (w.lava) return;
    if (this.chariotSpawn()) return; if (w.dracula && this.dracSpawn()) return;
    const a = rand(0, Math.PI * 2), d = rand(26, 54); const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
    if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || w.arenaAt(x, z, 4)) return; const c = w.camp; if (Math.hypot(x - c.x, z - c.z) < 14) return;
    const gy = w.groundAt(x, z); const top = w.get(x, gy, z);
    // little crabs on sandy shores right by the water
    if (top === B.SAND && gy >= SEA && gy <= SEA + 2 && w.get(x, gy + 1, z) === B.AIR && !IS_SOLID[w.get(x, gy + 2, z)] && this.shore(x, z)) {
      if (this.list.filter((a) => a.type === 'crab' && !a.tame).length >= 4) return;
      const n = 1 + (Math.random() < 0.45 ? 1 : 0); for (let i = 0; i < n; i++) { const px = x + 0.5 + rand(-1.5, 1.5), pz = z + 0.5 + rand(-1.5, 1.5); const f = w.floorBelow(px, gy + 3, pz, 6); if (f > SEA) this.list.push(new Animal(g, 'crab', new THREE.Vector3(px, f, pz))); } return;
    }
    if (gy <= SEA + 1) return;
    const dry = (top === B.SAND || top === B.GRAVEL) && !IS_SOLID[w.get(x, gy + 1, z)] && !IS_SOLID[w.get(x, gy + 2, z)] && !IS_SOLID[w.get(x, gy + 3, z)];
    if (dry && (w.egypt || w.biomeAt(x, z) === BIOME.DESERT)) {
      // camels roam the deserts (Egypt and the sandy deserts of the other islands); horses gallop over the Egyptian sands too
      const kind = w.egypt && Math.random() < 0.3 ? 'horse' : 'camel';
      if (this.wild(kind) >= (kind === 'camel' ? 3 : 4)) return;
      const n = 1 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) { const px = x + 0.5 + rand(-2, 2), pz = z + 0.5 + rand(-2, 2); const f = w.floorBelow(px, gy + 3, pz, 6); if (f > 0) this.list.push(new Animal(g, kind, new THREE.Vector3(px, f, pz), { color: Math.floor(Math.random() * 5) })); } return;
    }
    if (!GRASSY.has(top) || IS_SOLID[w.get(x, gy + 1, z)] || IS_SOLID[w.get(x, gy + 2, z)]) return; if (w.dracula && this.beastsAt(x, gy, z)) return;
    const b = w.biomeAt(x, z); if (!w.egypt && (b === BIOME.DESERT || b === BIOME.SNOWPEAK || b === BIOME.MOUNTAIN)) return;
    const r = Math.random(); let type = w.egypt ? (r < 0.4 ? 'chicken' : r < 0.7 ? 'cow' : r < 0.85 ? 'sheep' : 'camel') : b === BIOME.FOREST || b === BIOME.AUTUMN ? (r < 0.45 ? 'rabbit' : r < 0.7 ? 'pig' : 'chicken') : b === BIOME.TUNDRA ? (r < 0.6 ? 'sheep' : 'rabbit') : r < 0.26 ? 'chicken' : r < 0.46 ? 'cow' : r < 0.66 ? 'sheep' : r < 0.84 ? 'pig' : 'rabbit';
    // a little herd of horses grazes the open meadows (and the snowy ones too)
    if (b !== BIOME.FOREST && b !== BIOME.AUTUMN && Math.random() < 0.3 && this.wild('horse') < 4) type = 'horse';
    const n = type === 'chicken' || type === 'rabbit' ? 2 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) { const px = x + 0.5 + rand(-1.5, 1.5), pz = z + 0.5 + rand(-1.5, 1.5); const f = w.floorBelow(px, gy + 3, pz, 6); if (f <= 0) continue; this.list.push(new Animal(g, type, new THREE.Vector3(px, f, pz), { color: Math.floor(Math.random() * (type === 'horse' ? 5 : 3)) })); }
  }
  // ---- Transylvania: who lives where. True when somebody has been put down
  beastsAt(x, gy, z) {
    const g = this.g, w = g.world, b = w.biomeAt(x, z), r = Math.random(), F = (px, pz) => w.floorBelow(px, gy + 3, pz, 7), put = (t, px, pz, o = {}) => { const f = F(px, pz); if (f <= 0) return null; const a = new Animal(g, t, new THREE.Vector3(px, f, pz), o); this.list.push(a); return a; }; if (w.castle && Math.hypot(x - CASTLE.x, z - CASTLE.z) < 44) return false; if (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 52) return false;
    const woods = b === BIOME.FOREST || b === BIOME.CHERRY || b === BIOME.AUTUMN, high = b === BIOME.MOUNTAIN || b === BIOME.TUNDRA; if (woods && r < 0.3 && this.wild('bear') < 1) { const m = put('bear', x + 0.5, z + 0.5); if (m) { const n = 1 + (Math.random() < 0.6 ? 1 : 0); for (let i = 0; i < n; i++) { const c = put('cub', x + 0.5 + rand(-2, 2), z + 0.5 + rand(-2, 2)); if (c) c.leader = m; } } return !!m; }
    if ((woods || high) && r < (g.sky.isNight ? 0.75 : 0.5) && this.wild('wolf') < 1) { let L = null; const n = 3 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) { const a = put('wolf', x + 0.5 + rand(-3, 3), z + 0.5 + rand(-3, 3)); if (a) { if (!L) L = a; else a.leader = L; } } return !!L; }
    if ((woods || b === BIOME.MEADOW) && r < 0.85 && this.wild('stag') + this.wild('doe') < 3) { const L = put('stag', x + 0.5, z + 0.5); for (let i = 0; i < 2; i++) { const a = put('doe', x + 0.5 + rand(-3, 3), z + 0.5 + rand(-3, 3)); if (a) a.leader = L; } return !!L; } if ((woods || high) && this.wild('lynx') < 1) return !!put('lynx', x + 0.5, z + 0.5); if ((b === BIOME.RIVER || b === BIOME.MEADOW || b === BIOME.DESERT) && r < 0.6 && this.wild('stork') < 4) return !!put('stork', x + 0.5, z + 0.5); return false;
  }
  // the flock with its dogs, the storks on their nests and the carts have a place of their own
  dracSpawn() {
    const g = this.g, w = g.world, P = g.player.pos, V = w.romVillage, S = SHEEPFOLD, near = (x, z, a, b) => { const d = Math.hypot(P.x - x, P.z - z); return d > a && d < b; }; const add = (t, x, y, z, o) => { const f = w.floorBelow(x, y + 3, z, 8); if (f <= 0) return null; const a = new Animal(g, t, new THREE.Vector3(x, f, z), o); this.list.push(a); return a; }; if (near(S.x, S.z, 16, 84)) { const at = (t) => this.list.filter((a) => a.type === t && a.fold).length; if (at('sheepdog') < 2) { const a = add('sheepdog', S.x + 4, S.y + 1, S.z + at('sheepdog') * 3 - 1, {}); if (a) { a.fold = { x: S.x - 3, z: S.z, r: 11 }; return true; } } if (at('sheep') < 5) { const a = add('sheep', S.x - 3 + rand(-4, 4), S.y + 1, S.z + rand(-4, 4), {}); if (a) { a.fold = true; return true; } } }
    const D = w.bearDen; if (D && near(D.x, D.z, 14, 80) && this.wild('bear') < 1) { const m = add('bear', D.x + 0.5, D.y, D.z + 0.5, {}); if (m) { for (const o of [-1.6, 1.8]) { const c = add('cub', D.x + 0.5 + o, D.y, D.z + 1.4, {}); if (c) c.leader = m; } return true; } }
    if (V) for (const n of V.nests) if (near(n.x, n.z, 8, 84) && !this.list.some((a) => a.nest && Math.hypot(a.pos.x - n.x, a.pos.z - n.z) < 2)) { const a = new Animal(g, 'stork', new THREE.Vector3(n.x, n.y, n.z), { yaw: rand(0, 6.28) }); a.nest = true; this.list.push(a); return true; } return false;
  }
  wild(type) { let n = 0; for (const a of this.list) if (a.type === type && !a.tame) n++; return n; }
  // two chariots wait on the road outside the Egyptian village, ready to ride
  chariotSpots() {
    const w = this.g.world; if (this._cs && this._cs.w === w) return this._cs.list; const list = [];
    const A = w.egypt && w.egyptVillage ? w.arenas.find((q) => q.theme === 'village_e') : null;
    if (A) for (const [u, v] of [[-21, 4], [-21, -4], [-25, 4], [-25, -4], [-19, 9], [-19, -9]]) {
      const x = A.cx + u * A.ex - v * A.ez, z = A.cz + u * A.ez + v * A.ex; const ix = Math.floor(x), iz = Math.floor(z); if (ix < 4 || iz < 4 || ix >= W - 4 || iz >= D - 4) continue;
      const gy = w.groundAt(ix, iz); if (gy <= SEA + 1 || IS_SOLID[w.get(ix, gy + 1, iz)] || IS_SOLID[w.get(ix, gy + 2, iz)] || w.get(ix, gy, iz) === B.WATER) continue;
      list.push({ x: ix + 0.5, z: iz + 0.5, gy, yaw: Math.atan2(-A.ex, -A.ez) }); if (list.length >= 2) break;
    }
    if (w.dracula) for (const [x, z, yaw] of [[176.5, 240.5, -Math.PI / 2], [162.5, 108.5, Math.PI / 2], [193.5, 187.5, 0]]) { const gy = w.groundAt(Math.floor(x), Math.floor(z)); list.push({ x, z, gy, yaw, kind: 'cart' }); }
    this._cs = { w, list }; return list;
  }
  chariotSpawn() {
    const g = this.g, P = g.player.pos; const spots = this.chariotSpots(); if (!spots.length) return false;
    for (const s of spots) {
      const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > 84 || d < 18) continue;
      const kind = s.kind || 'chariot'; if (this.list.some((a) => a.type === kind && Math.hypot(a.pos.x - s.x, a.pos.z - s.z) < 10)) continue;
      if (this.wild(kind) >= 2) return false;
      const f = g.world.floorBelow(s.x, s.gy + 3, s.z, 6); if (f <= 0) continue;
      this.list.push(new Animal(g, kind, new THREE.Vector3(s.x, f, s.z), { yaw: s.yaw })); return true;
    }
    return false;
  }
  update(dt) {
    const g = this.g, P = g.player.pos; this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = 3; if (this.list.filter((a) => !a.tame).length < (g.touchCapable ? 7 : 10)) this.trySpawn(); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i]; if (a.held || a.falls) { a.root.visible = true; continue; } const far = Math.hypot(a.pos.x - P.x, a.pos.z - P.z);
      if (!a.tame && a.followT <= 0 && far > 90 && g.riding !== a) { a.dispose(); this.list.splice(i, 1); continue; }
      if (far < 120 || g.riding === a) a.update(dt); a.root.visible = far < 150;
    }
  }
}
void isLeaves; void tv2;
export { chicken, cow, sheep, pig, rabbit, crab };
