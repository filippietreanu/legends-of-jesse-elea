// Night monsters: grumpy (but not too scary) critters that come out after dark. Fight them with swords, blasters
// and Hera; they poof into sparkles when beaten and leave useful bits behind. They melt away at sunrise.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { bead, beady } from './creatures/fine.js';
import { B, IS_SOLID, ITEMS, RUNES } from './blocks.js';
import { BIOME, SEA, W, D, H } from './world.js';
import { angleDiff, clamp, damp, rand, randInt } from './util.js';
import { dragonBuilder, WILD_COLORS, STAGES, snout } from './dragon.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
let NID = 1;
// the order is what friends' games go by, so new ones only ever go at the end
const TYPES = ['gloomlet', 'grumblestone', 'snowgrump', 'cinderimp', 'wilddragon', 'mummy', 'mummycaptain', 'pteroraider', 'vampire', 'vampire_lady', 'vampire_young', 'count', 'batmother', 'pirate_a', 'pirate_b', 'pirate_c', 'pirate_d', 'pirate_captain', 'robber_a', 'robber_b', 'robber_c', 'robber_boss', 'goblin_a', 'goblin_b', 'goblin_boss'];
export const MAKERS = {}; // monsters with a mind of their own (drac/vamps.js) say here how they are made
function gloomlet(m) {
  const body = m.part('body', { pivot: [0, 4, 0] });
  body.ell(0, 5, 0, 4.6, 4.3, 4.4, 0x3d2c62);
  m.kind = (x, y, z, c) => (c === 0x3d2c62 || c === 0x4e3a80 ? 1 : 0); // it is fluffy
  body.paint((x, y, z) => (y < 2 ? 0x2a1f46 : y > 7 && ((x * 3 + z) & 3) === 0 ? 0x4e3a80 : null));
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -3 : 1; bead(body, s, [1.95, 5.9, 3.3], [0.3, -0.06, 0.95], 1.5, { iris: 0xffcf2a, glow: 0.3, white: 0xfff6d8, wide: 0.44 });
    body.set(s < 0 ? x0 : x0 + 1, 7, 4, 0x1a1030).set(s < 0 ? x0 + 1 : x0, 7, 4, 0x1a1030).set(s < 0 ? x0 - 1 : x0 + 2, 8, 3, 0x1a1030);
  }
  body.box(-1, 3, 4, 0, 3, 4, 0x1a1030); body.set(-2, 4, 4, 0x1a1030).set(1, 4, 4, 0x1a1030);
  for (const [x, z] of [[-3, -1], [2, -1]]) body.box(x, 0, z, x + 1, 1, z + 2, 0x2a1f46);
  const tuft = m.part('tuft', { parent: 'body', pivot: [0, 9, 0] });
  tuft.set(-1, 9, 0, 0x4e3a80).set(-1, 10, -1, 0x4e3a80).set(0, 11, -1, 0xb08aff, 0.9);
}
function grumblestone(m) {
  const body = m.part('body', { pivot: [0, 6, 0] });
  body.box(-5, 6, -3, 4, 16, 2, 0x8a8a8c);
  body.paint((x, y, z) => { const h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 7; return y >= 15 ? (h < 5 ? 0x5d8a3a : 0x6f9445) : h === 0 ? 0x6d6d70 : h === 1 ? 0x9d9da0 : null; });
  body.box(-4, 13, 3, 3, 13, 3, 0x5a5a5e); body.box(-3, 12, 3, -2, 12, 3, 0xff8a2a, 0.95); body.box(1, 12, 3, 2, 12, 3, 0xff8a2a, 0.95);
  body.box(-2, 9, 3, 1, 9, 3, 0x3a3a3e); body.set(-3, 10, 3, 0x3a3a3e).set(2, 10, 3, 0x3a3a3e);
  for (const s of [-1, 1]) {
    const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 6, 15, 0] });
    const x0 = s < 0 ? -8 : 5; a.box(x0, 7, -2, x0 + 2, 15, 1, 0x7a7a7e); a.box(x0, 6, -2, x0 + 2, 7, 1, 0x6d6d70); a.box(x0, 15, -2, x0 + 2, 15, 1, 0x5d8a3a);
    const l = m.part(s < 0 ? 'legL' : 'legR', { pivot: [s * 2.5, 6, 0] });
    const lx = s < 0 ? -4 : 1; l.box(lx, 0, -2, lx + 2, 5, 1, 0x6d6d70);
  }
}
function snowgrump(m) {
  const body = m.part('body', { pivot: [0, 5, 0] });
  body.ell(0, 5, 0, 5, 5, 5, 0xf2f6ff); body.ell(0, 12.5, 0, 3.8, 3.6, 3.8, 0xf6f9ff);
  body.paint((x, y, z) => (y >= 9 && y <= 9 ? 0x2a6ad8 : null)); body.box(2, 6, 4, 2, 9, 4, 0x2a6ad8);
  for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; body.set(s < 0 ? x - 1 : x + 1, 14, 3, 0x22222a).set(x, 14, 4, 0x22222a); } beady(body, [1.45, 13.25, 3.55], [0.35, 0, 0.94], 0.68, { old: [], pupil: 0x1c1c24 });
  body.box(-1, 12, 4, 0, 12, 6, 0xff8a2a); body.box(-2, 10, 3, 1, 10, 3, 0x22222a);
  for (const y of [3, 5, 7]) body.set(-1, y, 5, 0x22222a);
  body.box(-3, 16, -3, 2, 16, 2, 0x3a7aff); body.box(-2, 17, -2, 1, 17, 1, 0x3a7aff); body.box(-1, 18, -1, 0, 18, 0, 0xffffff);
  for (const s of [-1, 1]) {
    const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 4, 10, 0] }); const X = (x) => (s < 0 ? x : -x - 1);
    for (const [x, y] of [[-5, 10], [-6, 11], [-7, 12], [-8, 13], [-7, 14], [-9, 13]]) a.set(X(x), y, 0, 0x6b4a2e);
  }
}
function cinderimp(m) {
  const body = m.part('body', { pivot: [0, 5, 0] });
  body.ell(0, 5.5, 0, 3.6, 4.4, 3.4, 0xff7a1a, 0.55);
  body.paint((x, y, z) => (y < 4 ? [0xffb02a, 0.7] : y > 7 && ((x + z) & 1) ? [0xff5a14, 0.5] : null));
  for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; void x; } beady(body, [1.5, 6.8, 2.85], [0.4, 0.04, 0.92], 0.95, { old: [], pupil: 0x240a06 });
  body.box(-1, 4, 3, 0, 4, 3, 0x2a1008); body.set(-2, 5, 3, 0x2a1008).set(1, 5, 3, 0x2a1008);
  const fl = m.part('flame', { parent: 'body', pivot: [0, 9, 0] });
  for (const [x, y, z, c] of [[-1, 10, 0, 0xffd040], [0, 10, 0, 0xffd040], [-1, 11, 0, 0xffe880], [0, 11, -1, 0xffd040], [-1, 12, -1, 0xfff2b0], [-2, 10, -1, 0xff9a2a], [1, 10, -1, 0xff9a2a], [-2, 11, -2, 0xffc040], [1, 11, -2, 0xffc040]]) fl.set(x, y, z, c, 0.95);
  for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 3.5, 6, 0] }); const x = s < 0 ? -5 : 4; a.set(x, 5, 0, 0xff9a2a, 0.6).set(s < 0 ? x - 1 : x + 1, 4, 0, 0xffd040, 0.8); }
}
// a shuffling mummy wrapped in old linen, arms out in front, with glowing green eyes. A big gold-collared captain guards the seal.
function mummyBuilder(captain) {
  return (m) => {
    const L = [0xe8dcc0, 0xd8caa8, 0xf2e8d2, 0xc8b890], dark = 0x2a2420; const band = (P, seed) => P.paint((x, y, z) => { if (!P.surface(x, y, z)) return null; const k = Math.floor(y + (x * 0.6) + (z * 0.3) + seed) % 3; const h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 15; return h === 0 ? 0x9a8a6a : L[(k + 3) % 3 + (h === 1 ? 1 : 0)]; });
    const torso = m.part('body', { pivot: [0, 8, 0] }); torso.box(-4, 8, -2, 3, 15, 1, L[0]); band(torso, 0);
    if (captain) { for (let x = -4; x <= 3; x++) { torso.set(x, 15, 2, 0xffd24a, 0.3); torso.set(x, 14, 2, x % 2 ? 0x2a5ad8 : 0x3ad8c8); } torso.set(-1, 13, 2, 0xffd24a, 0.4).set(0, 13, 2, 0xffd24a, 0.4); torso.box(-4, 8, -2, 3, 8, 1, 0xffd24a); }
    for (const [x, y, z] of [[-4, 12, 2], [3, 10, 2], [2, 13, -3], [-3, 9, -3]]) torso.set(x, y, z, L[3]);
    const head = m.part('head', { parent: 'body', pivot: [0, 16, 0] }); head.box(-3, 16, -3, 2, 22, 2, L[1]); band(head, 1);
    for (const x of [-2, 1]) { head.set(x, 19, 3, dark).set(x, 19, 3, 0x7aff6a, 0.95); head.set(x + (x < 0 ? 1 : -1), 19, 3, dark); }
    head.box(-2, 20, 3, 1, 20, 3, L[2]); head.box(-2, 18, 3, 1, 18, 3, L[2]); head.set(-1, 17, 3, dark).set(0, 17, 3, dark);
    if (captain) { head.box(-4, 21, -4, 3, 23, 3, 0x2a5ad8); head.paint((x, y, z) => (y >= 21 && ((y & 1) || z === -4) ? 0xffd24a : null)); for (const sd of [-1, 1]) for (let y = 14; y <= 20; y++) head.set(sd < 0 ? -4 : 3, y, -2, (y & 1) ? 0xffd24a : 0x2a5ad8); head.set(-1, 22, 3, 0xffd24a, 0.4).set(0, 22, 3, 0xffd24a, 0.4).set(-1, 23, 3, 0xd8402a, 0.5); }
    for (const sd of [-1, 1]) {
      const a = m.part(sd < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [sd * 5, 14.5, -0.5] }); const x0 = sd < 0 ? -6 : 4;
      a.box(x0, 13, 0, x0 + 1, 14, 7, L[0]); band(a, 2); a.set(x0 + (sd < 0 ? 0 : 1), 12, 6, L[3]).set(x0 + (sd < 0 ? 0 : 1), 11, 5, L[3]);
      const l = m.part(sd < 0 ? 'legL' : 'legR', { pivot: [sd * 2, 7.5, -0.5] }); const lx = sd < 0 ? -4 : 1; l.box(lx, 0, -2, lx + 2, 7, 1, L[1]); band(l, 3);
    }
  };
}
// Dino Island's Ptero Raiders: big crested flying reptiles that nest on the volcano and the high cliffs. They leave
// people on foot alone, but fly a dragon near one and it screeches and wants a sky battle!
function pteroRaider(m) {
  const b1 = 0x2e5a4a, b2 = 0x1e3e34, belly = 0x9ab8a0, mem = 0xb83a3a, memD = 0x8a2a2a, bone = 0xe8d8a8, crest = 0xe8542a;
  const body = m.part('body', { pivot: [0, 0, 0] });
  body.ell(0, 0, 0, 2.4, 2.2, 4.5, b1); body.paint((x, y) => (y < -0.8 ? belly : null));
  const head = m.part('head', { parent: 'body', pivot: [0, 1, 4] });
  head.ell(0, 1.5, 5.6, 1.4, 1.4, 2.1, b1); head.ell(0, 2.6, 8, 1.9, 1.8, 2.2, b1);
  head.box(-1, 2, 10, 0, 3, 13, bone); head.box(-1, 2, 14, 0, 2, 16, bone); head.set(-1, 3, 14, bone).set(0, 3, 14, bone);
  for (let k = 0; k <= 7; k++) { const y = 4 + Math.round(k * 0.55), z = 7 - k; head.set(-1, y, z, k >= 6 ? bone : crest).set(0, y, z, k >= 6 ? bone : crest); if (k < 5) head.set(-1, y - 1, z, crest).set(0, y - 1, z, crest); }
  for (const x of [-2, 1]) { head.set(x, 3, 8, 0xffd24a).set(x, 3, 9, 0x141018); }
  const jaw = m.part('jaw', { parent: 'head', pivot: [0, 1.5, 10] });
  jaw.box(-1, 1, 10, 0, 1, 14, 0xd8c890); jaw.set(-1, 2, 12, 0xffffff).set(0, 2, 13, 0xffffff);
  for (const s of [-1, 1]) {
    const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 2, 1, 1] });
    for (let i = 3; i <= 20; i++) {
      const t = (i - 3) / 17; const front = Math.round(3 - t * 1.5), back = Math.round(-5 + t * 6.5); const x = s * i;
      for (let z = back; z <= front; z++) w.set(x, 1, z, z === front ? b2 : (i % 4 === 0 ? memD : mem));
    }
    w.set(s * 9, 2, 3, bone).set(s * 9, 2, 4, bone); w.set(s * 20, 1, 2, bone).set(s * 21, 1, 2, bone);
    const l = m.part(s < 0 ? 'legL' : 'legR', { parent: 'body', pivot: [s * 1.2, -1.5, -2] });
    l.set(s < 0 ? -2 : 1, -2, -2, b2).set(s < 0 ? -2 : 1, -3, -2, b2).set(s < 0 ? -2 : 1, -4, -1, bone);
  }
  const t = m.part('tail', { parent: 'body', pivot: [0, 0, -4] });
  for (let z = -5; z >= -12; z--) t.set(-1, 0, z, b2).set(0, 0, z, b2);
  for (const [x, z] of [[-2, -13], [1, -13], [-1, -13], [0, -13], [-1, -14], [0, -14]]) t.set(x, 0, z, crest);
}
export const MONSTERS = {
  gloomlet: { name: 'Gloomlet', build: gloomlet, hp: 6, touch: 2, speed: 4.4, hop: true, size: 0.85, drops: [['gloom_shard', 0.6, 1], ['energy_cell', 0.3, 4], ['coal', 0.25, 1], ['health_potion', 0.07, 1]], rune: 0.03 },
  grumblestone: { name: 'Grumblestone', build: grumblestone, hp: 18, touch: 3, speed: 2.1, size: 0.95, throws: 'pebble', range: [5, 13], rate: 2.8, drops: [['iron', 0.45, 2], ['copper', 0.5, 2], ['coal', 0.4, 2], ['gloom_shard', 0.4, 1], ['health_potion', 0.1, 1]], rune: 0.07 },
  snowgrump: { name: 'Snow Grump', build: snowgrump, hp: 12, touch: 2, speed: 2.7, size: 0.85, throws: 'snowball', range: [5, 12], rate: 2.1, drops: [['frost_core', 0.6, 1], ['gloom_shard', 0.4, 1], ['energy_cell', 0.3, 4], ['health_potion', 0.08, 1]], rune: 0.05 },
  cinderimp: { name: 'Cinder Imp', build: cinderimp, hp: 10, touch: 2, speed: 3.6, size: 0.85, fly: 1.5, throws: 'fireball', range: [5, 12], rate: 2.4, drops: [['ember_core', 0.6, 1], ['fuel', 0.4, 6], ['gloom_shard', 0.3, 1], ['health_potion', 0.08, 1]], rune: 0.05 },
  // Runeheim's wild dragons: they guard Dragonfang and only fight if you (or your dragon) pick a fight first
  mummy: { name: 'Mummy', build: mummyBuilder(false), hp: 14, touch: 2, speed: 2.2, size: 0.95, sand: true, drops: [['golden_scarab', 0.3, 1], ['lapis', 0.25, 1], ['gloom_shard', 0.35, 1], ['dates', 0.15, 2], ['health_potion', 0.08, 1]], rune: 0.04 },
  mummycaptain: { name: 'Mummy Captain', build: mummyBuilder(true), hp: 34, touch: 3, speed: 2.5, size: 1.25, sand: true, drops: [['gold_bar', 1, 1], ['golden_scarab', 1, 2], ['health_potion', 0.5, 1]], rune: 0.3 },
  pteroraider: { name: 'Ptero Raider', build: pteroRaider, hp: 48, touch: 2, speed: 10, size: 1.55, fly: 8, drops: [['amber', 0.6, 1], ['fossil', 0.45, 1], ['golden_apple', 0.12, 1]], rune: 0.12, persist: true, dragon: true },
  wilddragon: { name: 'Wild Dragon', build: dragonBuilder(WILD_COLORS, 2, { fold: false }), hp: 70, touch: 3, speed: 9, size: 0.92, fly: 8, drops: [['dragon_scale', 1, 1], ['dragon_scale', 0.5, 1], ['ember_core', 0.5, 2], ['golden_apple', 0.25, 1]], rune: 0.1, persist: true, dragon: true },
};

export class Monster {
  constructor(g, type, pos) {
    this.g = g; this.type = type; this.def = MONSTERS[type]; const d = this.def;
    this.mat = makeCreatureMaterial(); const inst = instantiate('mon_' + type, d.build, this.mat);
    this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.root.scale.setScalar(d.size); this.height = inst.height * d.size; this.radius = Math.max(0.35, inst.radius * d.size * 0.85);
    this.pos = this.root.position; this.pos.copy(pos); this.yaw = rand(0, 6.28); this.vy = 0; this.speed = 0; this.t = rand(0, 10);
    this.hp = d.hp; this.alive = true; this.atkT = rand(1, 2.5); this.burnT = 0; this.burnTick = 0; this.freezeT = 0; this.knock = null; this.hopT = 0; this.fade = 0; this.leaving = 0; this.hitCd = 0; this.throwT = 0; this.stuckT = 0;
    this.mat.userData.u.uFade.value = 1; this.root.scale.setScalar(0.01); this.nid = NID++; this.proxy = false; this.netPos = null;
    g.scene.add(this.root);
  }
  get name() { return this.def.name; }
  center(v) { return v.set(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z); }
  hurt(n, o = {}) {
    if (!this.alive || this.leaving) return; const g = this.g;
    if (this.proxy) { const u = this.mat.userData.u; u.uFlashColor.value.setRGB(o.freeze ? 1.2 : 2.2, o.freeze ? 2 : 1.2, o.freeze ? 2.6 : 1.2); u.uFlash.value = 1.4; if (!o.soft) g.audio.sfx('grump', 1 + rand(-0.1, 0.1)); g.net.send({ t: 'mh', id: this.nid, n, f: o.from ? [o.from.x, o.from.y, o.from.z] : null, fire: !!o.fire, frz: o.freeze || 0, k: o.knock || 0, soft: !!o.soft }); return; }
    this.hp -= n; if (o.by === 'remote') { this.lastBy = o.who; } else if (o.by) this.lastBy = null;
    const u = this.mat.userData.u; u.uFlashColor.value.setRGB(o.freeze ? 1.2 : 2.2, o.freeze ? 2 : 1.2, o.freeze ? 2.6 : 1.2); u.uFlash.value = 1.4;
    if (!o.soft) g.audio.sfx('grump', 1 + rand(-0.1, 0.1));
    if (o.from && !o.soft) { const dx = this.pos.x - o.from.x, dz = this.pos.z - o.from.z, L = Math.hypot(dx, dz) || 1; const k = o.knock || 5; this.knock = [dx / L * k, dz / L * k]; if (!this.def.fly) this.vy = Math.max(this.vy, k * 0.55); }
    if (o.fire) this.burnT = Math.max(this.burnT, 3);
    if (o.freeze) { this.freezeT = Math.max(this.freezeT, o.freeze); g.vfx.burst('ice', this.center(tv), 12); }
    if (this.hp <= 0) this.die(o.by);
  }
  die(by) {
    const g = this.g; this.alive = false; if ((by === 'dragon' || (by === 'burn' && g.riding && g.riding.isDragon)) && g.pets && g.pets.dragon) g.pets.dragon.love(3, 'win'); this.leaving = 0.35; g.audio.sfx('poof');
    if (g.net && g.net.isHost) { g.net.send({ t: 'mx', id: this.nid, die: 1 }); if (by === 'remote' || (by === 'burn' && this.lastBy != null)) { g.net.sendTo(this.lastBy, { t: 'kill', type: this.type }); by = 'remote'; } }
    const c = this.center(tv);
    if (this.def.sand) { g.vfx.burst('smoke', c, 18, { color: [0.95, 0.84, 0.58] }); g.vfx.burst('block', tv2.set(this.pos.x - 0.5, this.pos.y + 0.2, this.pos.z - 0.5), 20, { color: [0.93, 0.83, 0.6], speed: 1.3 }); g.vfx.burst('sparkle', c, 14); if (Math.random() < 0.5 || this.guard) g.ui.toast(this.guard ? 'The mummy guard puffs away into sand!' : 'Poof! The mummy crumbles into sand.', 'bonus'); }
    else { g.vfx.burst('smoke', c, 10, { color: [0.5, 0.42, 0.62] }); g.vfx.burst('success', c, 26, { speed: 0.7 }); }
    if (this.guard && g.tomb) g.tomb.guardDown(this, by);
    if (by === 'dragon' && g.pets && g.pets.dragon) g.pets.dragon.gainXP(this.def.dragon ? 40 : 10);
    if (by === 'dragon' && g.pets && g.pets.dragon && g.pets.dragon.hasRune && g.pets.dragon.hasRune('rune_treasure')) { g.addCoins && g.addCoins(6, true); if (Math.random() < 0.3) { const gem = ['ruby', 'crystal', 'amethyst', 'sunstone'][Math.floor(Math.random() * 4)]; g.inv.add(gem, 1); g.ui.toast(`Treasure Rune: +1 ${ITEMS[gem].name}!`, 'bonus', g.itemIcon(gem)); } }
    if (by === 'player' || by === 'pet' || by === 'dragon') {
      const P = g.player.pos; if (Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 60) {
        for (const [k, p, n] of this.def.drops) if (Math.random() < p) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); }
        if (Math.random() < this.def.rune) { const r = RUNES[Math.floor(Math.random() * RUNES.length)]; g.inv.add(r, 1); g.ui.toast(`The ${this.name} dropped a ${ITEMS[r].name}!`, 'bonus', g.itemIcon(r)); g.audio.sfx('shrine'); }
      }
      g.quests && g.quests.add('monster', 1); g.addCoins && g.addCoins(this.type === 'gloomlet' ? 2 : 5);
    }
  }
  update(dt) {
    if (this.proxy) return this.updateProxy(dt);
    const g = this.g, w = g.world, d = this.def; this.t += dt; if (this.hitCd > 0) this.hitCd -= dt;
    // chase whoever is closest: you, or a friend on your island
    let P = g.player.pos, remote = null; const localOk = !g.riding && !(g.health && g.health.down > 0) && g.state === 'play';
    if (g.net && g.net.isHost) { const n = g.net.nearest(this.pos, localOk ? Math.hypot(P.x - this.pos.x, P.z - this.pos.z) : 1e9); if (n) { remote = n.r; P = n.r.pos; } }
    if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, d.size * (this.leaving / 0.35))); return this.leaving <= 0; }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 1.5); this.root.scale.setScalar(d.size * (0.2 + 0.8 * this.fade)); }
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(this.freezeT > 0 ? 0.55 : 0, u.uFlash.value - dt * 3);
    if (this.freezeT > 0) { this.freezeT -= dt; u.uFlashColor.value.setRGB(1.0, 1.8, 2.4); u.uFlash.value = Math.max(u.uFlash.value, 0.55); if (Math.random() < dt * 6) g.vfx.burst('ice', this.center(tv), 1, { speed: 0.3 }); this.gravity(dt); return false; }
    if (this.stunT > 0) { this.stunT -= dt; if (Math.random() < dt * 9) { const a = this.t * 5; g.vfx.glow.add(this.pos.x + Math.cos(a) * 0.5, this.pos.y + this.height + 0.25, this.pos.z + Math.sin(a) * 0.5, 0, 0.1, 0, 0.5, 0.1, 3, 2.5, 0.6, 0, 1); } if (this.knock) { const kx = this.pos.x + this.knock[0] * dt, kz = this.pos.z + this.knock[1] * dt; if (!IS_SOLID[w.get(Math.floor(kx), Math.floor(this.pos.y + 0.5), Math.floor(kz))]) { this.pos.x = kx; this.pos.z = kz; } this.knock[0] *= Math.exp(-6 * dt); this.knock[1] *= Math.exp(-6 * dt); } this.gravity(dt); this.speed = 0; this.root.rotation.z = Math.sin(this.t * 7) * 0.12; if (this.stunT <= 0) this.root.rotation.z = 0; return false; } // seeing stars
    if (this.burnT > 0) { this.burnT -= dt; this.burnTick -= dt; if (Math.random() < dt * 14) g.vfx.burst('ember', this.center(tv), 1, { speed: 0.6 }); if (this.burnTick <= 0) { this.burnTick = 0.6; this.hurt(1, { soft: true, by: this.lastBy != null ? 'remote' : 'player', who: this.lastBy }); if (!this.alive) return false; } }
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, dist = Math.hypot(dx, dz); const dy = P.y - this.pos.y;
    if (this.atkT > 0) this.atkT -= dt;
    let want = 0; const toP = Math.atan2(dx, dz);
    // peaceful mode: monsters just wander about and never attack anyone
    const chasing = !g.settings.peaceful && !(g.cloakT > 0) && !this.calm && dist < 34 && (remote ? true : localOk);
    if (chasing) {
      this.yaw += angleDiff(this.yaw, toP) * Math.min(1, dt * 5);
      if (d.throws) {
        if (dist > d.range[1]) want = d.speed; else if (dist < d.range[0]) want = -d.speed * 0.6; else want = 0;
        if (this.atkT <= 0 && dist < d.range[1] + 2 && Math.abs(dy) < 8) { this.atkT = d.rate * rand(0.85, 1.2); this.throwAt(P, remote); }
        if (dist < 1.6 + this.radius && this.hitCd <= 0 && Math.abs(dy) < 1.6) { this.hitCd = 1.2; if (remote) g.net.hurtRemote(remote, d.touch, this.pos, 'hit'); else g.health.damage(d.touch, { from: this.pos, kind: 'hit' }); }
      } else {
        want = dist > 1 ? d.speed : 0;
        if (dist < 0.9 + this.radius && this.atkT <= 0 && Math.abs(dy) < 1.4) { this.atkT = 1.3; if (remote) g.net.hurtRemote(remote, d.touch, this.pos, 'hit'); else g.health.damage(d.touch, { from: this.pos, kind: 'hit' }); this.knock = [-dx / (dist || 1) * 5, -dz / (dist || 1) * 5]; this.vy = 5; }
      }
    } else { this.wanderT = (this.wanderT || 0) - dt; if (this.wanderT < 0) { this.wanderT = rand(2, 5); this.wanderYaw = rand(0, 6.28); } this.yaw += angleDiff(this.yaw, this.wanderYaw || 0) * Math.min(1, dt * 2); want = d.speed * 0.35; }
    this.speed += (want - this.speed) * Math.min(1, dt * 5);
    // move (hoppers only move while in the air)
    let vx = Math.sin(this.yaw) * this.speed, vz = Math.cos(this.yaw) * this.speed;
    if (d.hop) { const onG = this.onGround; if (onG && Math.abs(this.speed) > 0.5) { this.vy = 6.5; this.onGround = false; g.audio.sfx('squish', rand(0.9, 1.2), this.pos); } if (onG) { vx = 0; vz = 0; } }
    if (this.knock) { vx += this.knock[0]; vz += this.knock[1]; this.knock[0] *= Math.exp(-6 * dt); this.knock[1] *= Math.exp(-6 * dt); if (Math.abs(this.knock[0]) + Math.abs(this.knock[1]) < 0.2) this.knock = null; }
    const nx = clamp(this.pos.x + vx * dt, 1, W - 1), nz = clamp(this.pos.z + vz * dt, 1, D - 1);
    if (d.fly) {
      const gy = Math.max(w.groundAt(nx, nz) + 1, SEA + 1); const ty = Math.max(gy + d.fly + Math.sin(this.t * 2) * 0.25, P.y + 0.6);
      if (!IS_SOLID[w.get(Math.floor(nx), Math.floor(this.pos.y + 0.3), Math.floor(nz))]) { this.pos.x = nx; this.pos.z = nz; }
      this.pos.y += (Math.min(ty, gy + 4) - this.pos.y) * Math.min(1, dt * 2);
    } else {
      const fl = w.floorBelow(nx, this.pos.y + 1.1, nz, 5); const top = fl > 0 ? w.get(Math.floor(nx), fl - 1, Math.floor(nz)) : B.AIR;
      const ok = fl >= 0 && fl - this.pos.y <= 1.05 && top !== B.LAVA && !(top === B.WATER) && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fl + 0.5), Math.floor(nz))] && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fl + 1.5), Math.floor(nz))] && !(w.get(Math.floor(nx), SEA, Math.floor(nz)) === B.WATER && fl <= SEA + 1);
      if (ok) { this.pos.x = nx; this.pos.z = nz; this.stuckT = 0; if (fl > this.pos.y + 0.1 && this.onGround) this.vy = Math.max(this.vy, 6.5); }
      else if (Math.abs(this.speed) > 0.3) { this.stuckT += dt; if (this.onGround && this.stuckT > 0.3) { this.vy = 7; this.stuckT = 0; this.wanderYaw = this.yaw + rand(1, 2) * (Math.random() < 0.5 ? -1 : 1); } }
      this.gravity(dt);
    }
    this.root.rotation.y = this.yaw;
    this.animate(dt);
    return false;
  }
  gravity(dt) {
    if (this.def.fly) return; const w = this.g.world;
    const fl = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 20);
    this.vy -= 24 * dt; this.pos.y += this.vy * dt; this.onGround = false;
    if (fl >= 0 && this.pos.y <= fl) { this.pos.y = fl; this.vy = 0; this.onGround = true; }
    if (this.pos.y < 0) this.alive = false;
  }
  throwAt(P, remote) {
    const g = this.g, d = this.def; const from = this.center(tv).clone(); from.y += this.height * 0.3;
    const aim = remote ? new THREE.Vector3(P.x, P.y + 1.1, P.z) : new THREE.Vector3(P.x + g.player.vel.x * 0.3, P.y + 1.1, P.z + g.player.vel.z * 0.3);
    let vel;
    if (d.throws === 'fireball') vel = aim.sub(from).normalize().multiplyScalar(11);
    else { const sp = d.throws === 'pebble' ? 15 : 14; const grav = d.throws === 'pebble' ? 20 : 16; const dx = aim.x - from.x, dy = aim.y - from.y, dz = aim.z - from.z; const flat = Math.hypot(dx, dz); const t = clamp(flat / sp, 0.25, 1.4); vel = new THREE.Vector3(dx / t, dy / t + 0.5 * grav * t, dz / t); }
    g.combat.spawn(d.throws, from, vel, { owner: 'monster', dmg: d.throws === 'snowball' ? 1 : 2 }); this.throwT = 0.4;
    g.audio.sfx(d.throws === 'fireball' ? 'fx_ember' : 'throw', 0.8);
  }
  animate(dt) {
    const p = this.parts, t = this.t; const mv = clamp(Math.abs(this.speed) / 3, 0, 1);
    if (this.throwT > 0) this.throwT -= dt;
    if (p.legL) { p.legL.rotation.x = Math.sin(t * 6) * 0.6 * mv; p.legR.rotation.x = -Math.sin(t * 6) * 0.6 * mv; }
    if (this.def.sand) { p.armL.rotation.x = Math.sin(t * 3) * 0.12 - 0.05; p.armR.rotation.x = Math.sin(t * 3 + 1.5) * 0.12 - 0.05; p.body.rotation.z = Math.sin(t * 3) * 0.06 * (0.4 + mv); p.head.rotation.z = Math.sin(t * 1.7) * 0.15; return; }
    if (p.armL) { const th = this.throwT > 0 ? -2.2 * (this.throwT / 0.4) : 0; p.armL.rotation.x = -Math.sin(t * 6) * 0.4 * mv + (this.type === 'snowgrump' ? Math.sin(t * 3) * 0.2 : 0); p.armR.rotation.x = Math.sin(t * 6) * 0.4 * mv + th; if (this.type === 'cinderimp') { p.armL.rotation.z = Math.sin(t * 8) * 0.3; p.armR.rotation.z = -Math.sin(t * 8) * 0.3; } }
    if (p.flame) { p.flame.scale.y = 1 + Math.sin(t * 13) * 0.18; p.flame.rotation.y = Math.sin(t * 5) * 0.3; }
    if (p.tuft) p.tuft.rotation.z = Math.sin(t * 4) * 0.4;
    if (this.def.hop) { const k = this.onGround ? 1 : 0; p.body.scale.set(1 + k * 0.08, 1 - k * 0.1, 1 + k * 0.08); }
    if (this.def.fly) p.body.rotation.x = Math.sin(t * 2.2) * 0.08;
  }
  updateProxy(dt) {
    const g = this.g, d = this.def; this.t += dt;
    if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, d.size * (this.leaving / 0.35))); return this.leaving <= 0; }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 1.5); this.root.scale.setScalar(d.size * (0.2 + 0.8 * this.fade)); }
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(this.freezeT > 0 ? 0.55 : 0, u.uFlash.value - dt * 3);
    if (this.netPos) { const k = 1 - Math.exp(-10 * dt); const old = this.pos.clone(); this.pos.lerp(this.netPos, k); this.speed = Math.hypot(this.pos.x - old.x, this.pos.z - old.z) / Math.max(dt, 1e-3); this.onGround = Math.abs(this.netPos.y - this.pos.y) < 0.05; }
    this.yaw += angleDiff(this.yaw, this.netYaw || 0) * Math.min(1, dt * 10); this.root.rotation.y = this.yaw;
    if (this.burnT > 0 && Math.random() < dt * 14) g.vfx.burst('ember', this.center(tv), 1, { speed: 0.6 });
    if (this.freezeT > 0) { u.uFlashColor.value.setRGB(1.0, 1.8, 2.4); u.uFlash.value = Math.max(u.uFlash.value, 0.55); }
    this.animate(dt); return false;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}

export class Monsters {
  constructor(g) { this.g = g; this.list = []; this.spawnT = 5; this.dawnMsg = false; this.WildDragon = WildDragon; this.SkyRaider = SkyRaider; }
  get max() { return this.g.touchCapable && this.g.settings.quality !== 'ray' ? 3 : 5; }
  enabled() { return this.g.settings.monsters !== false; }
  nearest(P, r, from) { let best = null, bd = r; for (const m of this.list) { if (!m.alive || m.def.dragon) continue; const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z); if (d < bd && Math.abs(m.pos.y - P.y) < 6) { bd = d; best = m; } } return best; }
  pickType(x, z) {
    const w = this.g.world; const b = w.biomeAt(x, z);
    if (w.lava) return Math.random() < 0.6 ? 'cinderimp' : Math.random() < 0.5 ? 'gloomlet' : 'grumblestone';
    if (w.xmas) return Math.random() < 0.65 ? 'snowgrump' : 'gloomlet';
    if (w.norse) { const r = Math.random(); return r < 0.4 ? 'snowgrump' : r < 0.7 ? 'grumblestone' : 'gloomlet'; }
    if (w.egypt) { const sandy = b === BIOME.DESERT || b === BIOME.TUNDRA || b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK; const r = Math.random(); return r < (sandy ? 0.65 : 0.3) ? 'mummy' : r < 0.82 ? 'gloomlet' : 'grumblestone'; }
    if (w.dracula) { const C = w.castle && w.castle.yard, near = C ? Math.hypot(x - C.x, z - C.z) : 999, r = Math.random(); if (r < (near < 95 ? 0.85 : 0.45) * (this.g.settings.spooky === 'gentle' ? 0.6 : 1)) return ['vampire', 'vampire_lady', 'vampire_young'][Math.floor(Math.random() * 3)]; }
    const rocky = b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK || b === BIOME.DESERT || b === BIOME.TUNDRA;
    return Math.random() < (rocky ? 0.55 : 0.25) ? 'grumblestone' : 'gloomlet';
  }
  trySpawn() {
    const g = this.g, w = g.world; let P = g.player.pos;
    if (g.net && g.net.isHost && g.net.remotes.size && Math.random() < g.net.remotes.size / (g.net.remotes.size + 1)) { const rs = [...g.net.remotes.values()].filter((r) => !r.ride && r.has); if (rs.length) P = rs[Math.floor(Math.random() * rs.length)].pos; }
    const a = rand(0, Math.PI * 2), d = rand(20, 34); const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
    if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || w.arenaAt(x, z, 8)) return;
    const c = w.camp; if (Math.hypot(x - c.x, z - c.z) < 28) return;
    const H0 = g.pets && g.pets.home; if (H0 && Math.hypot(x - H0.x, z - H0.z) < 12) return; if (g.homes && g.homes.nearBase(x, z, 28)) return;
    for (const r of g.rangers.list) if (Math.hypot(x - r.home.x, z - r.home.z) < 10) return;
    const gy = w.groundAt(x, z); if (gy <= SEA) return; const top = w.get(x, gy, z);
    if (top === B.WATER || top === B.LAVA || IS_SOLID[w.get(x, gy + 1, z)] || IS_SOLID[w.get(x, gy + 2, z)]) return;
    if (Math.abs(gy - P.y) > 18) return;
    if (w.safe && w.safe.some((s) => Math.hypot(x - s.x, z - s.z) < s.r)) return; // nobody prowls about in the village or the park
    const type = this.pickType(x, z), at = new THREE.Vector3(x + 0.5, gy + 1 + (MONSTERS[type].fly || 0), z + 0.5); const m = MAKERS[type] ? MAKERS[type](g, at) : new Monster(g, type, at);
    this.list.push(m); g.vfx.burst('smoke', m.center(tv), 6, { color: [0.4, 0.32, 0.55] });
  }
  update(dt) {
    const g = this.g;
    if (this.net) { for (let i = this.list.length - 1; i >= 0; i--) { const m = this.list[i]; if (m.held && m.alive) { g.claws.mon(m, dt); continue; } if (m.update(dt)) { m.dispose(); this.list.splice(i, 1); } } return; }
    const night = g.sky.isNight && this.enabled() && g.state === 'play';
    if (night && g.started && !g.riding) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = rand(4, 8); if (this.list.filter((m) => m.alive && !m.def.persist && !m.persist).length < this.max) this.trySpawn(); } this.dawnMsg = false; }
    if (g.started) { this.dragonsUpdate(dt); this.raidersUpdate(dt); }
    if (!g.sky.isNight || !this.enabled()) {
      // sunrise (or monsters switched off): they fade away
      for (const m of this.list) if (m.alive && !m.def.persist && !m.persist && Math.random() < dt * 0.8) { m.alive = false; m.leaving = 0.35; g.vfx.burst('smoke', m.center(tv), 8, { color: [0.55, 0.5, 0.6] }); }
      if (this.list.some((m) => !m.def.persist && !m.persist) && !this.dawnMsg && this.enabled()) { this.dawnMsg = true; g.ui.toast('The sun is up! The night monsters fade away…', 'good'); }
    }
    const P = g.player.pos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i]; if ((m.held || m.falls) && m.alive) { g.claws.mon(m, dt); continue; } /* (in the claws of a dragon) */ let gone = m.update(dt);
      if (m.alive && !m.def.persist && !m.persist && Math.hypot(m.pos.x - P.x, m.pos.z - P.z) > 72 && !(g.net && g.net.isHost && g.net.nearest(m.pos, 72))) gone = true;
      if (gone && m.alive && g.net && g.net.isHost) g.net.send({ t: 'mx', id: m.nid, die: 0 });
      if (!m.alive && !m.leaving) gone = true;
      if (gone) { m.dispose(); this.list.splice(i, 1); }
    }
  }
  // ---- the wild dragons of Runeheim live around their lair, day and night
  dragonsUpdate(dt) {
    const g = this.g, L = g.world.dragonLair; if (!L) return;
    this.wdT = (this.wdT || 0) - dt; if (this.wdT > 0) return; this.wdT = 1; this.wdRespawn = (this.wdRespawn || []).filter((r) => (r.t -= 1) > 0);
    const P = g.player.pos; const at = tv.set(L.x, L.y, L.z); const near = Math.hypot(P.x - L.x, P.z - L.z) < 150 || !!(g.net && g.net.isHost && g.net.nearest(at, 150));
    const mine = this.list.filter((m) => m.type === 'wilddragon' && m.alive);
    if (!near) { for (const m of mine) { m.alive = false; m.leaving = 0.35; } return; }
    const guards = mine.filter((m) => m.guard).length;
    if (mine.length + this.wdRespawn.length < 5) {
      const guard = guards < 3; const a = rand(0, Math.PI * 2); const r = guard ? rand(8, 15) : rand(30, 64);
      this.list.push(new WildDragon(g, new THREE.Vector3(L.x + Math.cos(a) * r, L.y + rand(8, 16), L.z + Math.sin(a) * r), { anchor: new THREE.Vector3(L.x, L.y, L.z), guard, r, alt: guard ? rand(6, 11) : rand(14, 24) }));
    }
  }
  dragonGone() { (this.wdRespawn = this.wdRespawn || []).push({ t: 150 }); }
  // ---- Dino Island's Ptero Raiders circle the volcano and the high cliff nests
  raiderAnchors() {
    const w = this.g.world; if (this._ra && this._ra.w === w) return this._ra.list; const list = [];
    if (w.dino) {
      const V = w.volcano; if (V) list.push({ x: V.x + 0.5, y: V.top, z: V.z + 0.5, guard: true });
      for (const n of (w.nests || []).filter((q) => q.high).slice(0, 4)) list.push({ x: n.x + 0.5, y: n.y, z: n.z + 0.5, guard: false });
    }
    this._ra = { w, list }; return list;
  }
  raidersUpdate(dt) {
    const g = this.g; if (!g.world.dino) return; this.rdT = (this.rdT || 0) - dt; if (this.rdT > 0) return; this.rdT = 1; this.rdRespawn = (this.rdRespawn || []).filter((r) => (r.t -= 1) > 0);
    const anchors = this.raiderAnchors(); if (!anchors.length) return; const P = g.player.pos;
    let best = null, bd = 1e9; for (const A of anchors) { const d = Math.min(Math.hypot(P.x - A.x, P.z - A.z), g.net && g.net.isHost && g.net.nearest(tv.set(A.x, A.y, A.z), 160) ? 0 : 1e9); if (d < bd) { bd = d; best = A; } }
    const mine = this.list.filter((m) => m.type === 'pteroraider' && m.alive);
    if (bd > 160) { for (const m of mine) { m.alive = false; m.leaving = 0.35; } return; }
    if (mine.length + this.rdRespawn.length < 4) {
      const A = Math.random() < 0.6 ? best : anchors[Math.floor(Math.random() * anchors.length)]; const a = rand(0, Math.PI * 2); const r = A.guard ? rand(10, 18) : rand(8, 16);
      this.list.push(new SkyRaider(g, new THREE.Vector3(A.x + Math.cos(a) * r, A.y + rand(10, 16), A.z + Math.sin(a) * r), { anchor: new THREE.Vector3(A.x, A.y, A.z), guard: A.guard, r, alt: rand(9, 17) }));
    }
  }
  raiderGone() { (this.rdRespawn = this.rdRespawn || []).push({ t: 120 }); }
  provokeGuards() { const g = this.g, L = g.world.dragonLair; if (g.settings.peaceful || !L) return 0; let n = 0; for (const m of this.list) if (m.type === 'wilddragon' && m.alive && !m.proxy && Math.hypot(m.pos.x - L.x, m.pos.z - L.z) < 90) { m.provoke('player', true); n++; } return n; }
  calmDragons() { for (const m of this.list) if (m.type === 'wilddragon') m.angry = 0; }
  clearNear(pos, r) { for (const m of this.list) if (m.alive && !m.def.pirate && m.pos.distanceTo(pos) < r) { m.alive = false; m.leaving = 0.35; this.g.vfx.burst('smoke', m.center(tv), 6); } }
  clear() { for (const m of this.list) m.dispose(); this.list = []; }
  // ---- playing together: the host runs the monsters and tells everyone else where they are
  netList() { const r2 = (v) => Math.round(v * 100) / 100; return this.list.filter((m) => m.alive).map((m) => [m.nid, TYPES.indexOf(m.type), r2(m.pos.x), r2(m.pos.y), r2(m.pos.z), r2(m.yaw), m.hp, (m.burnT > 0 ? 1 : 0) | (m.freezeT > 0 ? 2 : 0) | (m.bits ? m.bits() : 0), m.def.hp]); }
  applyNet(l) {
    const g = this.g; const seen = new Set();
    for (const [nid, ti, x, y, z, yaw, hp, fl] of l) {
      seen.add(nid); let m = this.list.find((q) => q.nid === nid);
      if (!m) { const tp = TYPES[ti] || 'gloomlet'; m = tp === 'wilddragon' ? new WildDragon(g, new THREE.Vector3(x, y, z)) : tp === 'pteroraider' ? new SkyRaider(g, new THREE.Vector3(x, y, z)) : MAKERS[tp] ? MAKERS[tp](g, new THREE.Vector3(x, y, z)) : new Monster(g, tp, new THREE.Vector3(x, y, z)); m.nid = nid; m.proxy = true; this.list.push(m); }
      if (!m.alive) continue; m.netPos = (m.netPos || new THREE.Vector3()).set(x, y, z); m.netYaw = yaw; m.hp = hp; m.burnT = fl & 1 ? 1 : 0; m.freezeT = fl & 2 ? 1 : 0; if (m.onBits) m.onBits(fl);
    }
    for (const m of this.list) if (m.alive && !seen.has(m.nid)) { m.alive = false; m.leaving = 0.35; }
  }
  netGone(nid, die) { const m = this.list.find((q) => q.nid === nid); if (!m || !m.alive) return; m.alive = false; m.leaving = 0.35; const c = m.center(tv); if (die) { this.g.audio.sfx('poof'); this.g.vfx.burst('smoke', c, 10, { color: [0.5, 0.42, 0.62] }); this.g.vfx.burst('success', c, 26, { speed: 0.7 }); } else this.g.vfx.burst('smoke', c, 6); if (m.onGone) m.onGone(die); }
  // you beat a monster on a friend's island: the prize is yours
  netKill(type) {
    const g = this.g, def = MONSTERS[type]; if (!def) return;
    for (const [k, p, n] of def.drops) if (Math.random() < p) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); }
    if (Math.random() < def.rune) { const r = RUNES[Math.floor(Math.random() * RUNES.length)]; g.inv.add(r, 1); g.ui.toast(`The ${def.name} dropped a ${ITEMS[r].name}!`, 'bonus', g.itemIcon(r)); g.audio.sfx('shrine'); }
    g.quests && g.quests.add('monster', 1); g.addCoins && g.addCoins(type === 'gloomlet' ? 2 : 5);
  }
}

// ---------------------------------------------------------------- the wild dragons
// They circle lazily over their lair (or roam the skies of Runeheim) and leave you alone, unless you or your dragon
// attack one, or you pull Dragonfang out of its stone. Then they get cross: they circle you and spit fireballs until
// they calm down (or you fly far enough away). Beaten ones are worn out and fly off home, dropping Dragon Scales.
const tw = new THREE.Vector3();
export class WildDragon extends Monster {
  constructor(g, pos, o = {}, type = 'wilddragon') {
    super(g, type, pos); this.root.rotation.order = 'YXZ'; this.callName = 'wild dragon';
    this.anchor = o.anchor || pos.clone(); this.guard = !!o.guard; this.orbR = o.r || rand(9, 16); this.orbA = Math.atan2(pos.z - this.anchor.z, pos.x - this.anchor.x); this.orbDir = Math.random() < 0.5 ? 1 : -1; this.alt = o.alt || rand(7, 12);
    this.angry = 0; this.foe = null; this.fireT = rand(1.5, 3); this.flapT = rand(0, 6); this.pitch = 0; this.roll = 0; this.jaw = 0; this.swoopCd = 0; this.flee = 0;
    this.mouthL = snout(STAGES[2], 2).mouth; this.headPivot = STAGES[2].n1;
  }
  get calm() { return !(this.angry > 0); }
  hurt(n, o = {}) {
    const was = this.alive && !this.leaving; super.hurt(n, o); if (this.proxy || !was || !this.alive || o.soft) return;
    if (this.g.settings.peaceful) { this.flee = 4; return; }
    const foe = o.by === 'dragon' ? 'dragon' : o.by === 'remote' ? { remote: o.who } : 'player';
    this.provoke(foe);
    for (const m of this.g.monsters.list) if (m !== this && m.type === this.type && m.alive && !(m.angry > 0) && m.pos.distanceTo(this.pos) < 32) m.provoke(foe, true);
  }
  provoke(foe, quiet) {
    const g = this.g; if (g.settings.peaceful || !this.alive || this.proxy) return; const first = !(this.angry > 0); this.angry = 30; this.foe = foe;
    if (first) { this.cryOut(); if (!quiet && performance.now() - (g._wdMsg || 0) > 8000) { g._wdMsg = performance.now(); g.ui.toast(foe === 'dragon' ? `A ${this.callName} is cross with ${g.pets && g.pets.dragon ? g.pets.dragon.name : 'your dragon'}! Watch out!` : `You made a ${this.callName} cross! Watch out!`, 'fail'); } }
  }
  cryOut() { this.g.audio.sfx('roar', 0.85);
  }
  foePos(out) {
    const g = this.g;
    if (this.foe === 'dragon') { const d = g.pets && g.pets.dragon; return d && d.root.visible && !d.injured ? d.center(out) : null; }
    if (this.foe && this.foe.remote != null) { const r = g.net && g.net.remotes.get(this.foe.remote); return r && r.has ? out.set(r.pos.x, r.pos.y + 1, r.pos.z) : null; }
    if (g.health && g.health.down > 0) return null; const P = g.player.pos; return out.set(P.x, P.y + 1.1, P.z);
  }
  mouth(out) { this.root.updateMatrixWorld(); const M = this.mouthL, hp = this.headPivot, s = 1 / 14; return this.parts.head.localToWorld(out.set((M[0] - hp[0]) * s, (M[1] - hp[1]) * s, (M[2] - hp[2]) * s)); }
  spit(at) {
    const g = this.g; const from = this.mouth(new THREE.Vector3()); const aim = at.clone(); if (this.foe === 'player' && !g.riding) aim.addScaledVector(g.player.vel, 0.3);
    g.combat.spawn('fireball', from, aim.sub(from).normalize().multiplyScalar(16), { owner: 'monster', dmg: 2 }); g.audio.sfx('fx_ember', 0.8); this.jaw = 1;
  }
  die(by) {
    super.die(by); this.g.monsters.dragonGone(this);
    if (by === 'player' || by === 'dragon' || by === 'pet') { this.g.ui.toast('The wild dragon is worn out and flies home to rest!', 'bonus'); if (this.g.quests) this.g.quests.add('monster', 1); }
  }
  update(dt) {
    if (this.proxy) return this.updateProxy(dt);
    const g = this.g, w = g.world, d = this.def; this.t += dt; if (this.hitCd > 0) this.hitCd -= dt; if (this.swoopCd > 0) this.swoopCd -= dt; this.jaw = Math.max(0, this.jaw - dt * 2);
    if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, d.size * (this.leaving / 0.35))); return this.leaving <= 0; }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 1.2); this.root.scale.setScalar(d.size * (0.2 + 0.8 * this.fade)); }
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(this.freezeT > 0 ? 0.55 : 0, u.uFlash.value - dt * 3);
    if (this.burnT > 0) { this.burnT -= dt; this.burnTick -= dt; if (Math.random() < dt * 14) g.vfx.burst('ember', this.center(tw), 1, { speed: 0.6 }); if (this.burnTick <= 0) { this.burnTick = 0.6; this.hurt(1, { soft: true, by: this.lastBy != null ? 'remote' : 'player', who: this.lastBy }); if (!this.alive) return false; } }
    let slow = 1; if (this.freezeT > 0) { this.freezeT -= dt; slow = 0.3; u.uFlashColor.value.setRGB(1.0, 1.8, 2.4); u.uFlash.value = Math.max(u.uFlash.value, 0.55); if (Math.random() < dt * 6) g.vfx.burst('ice', this.center(tw), 1, { speed: 0.3 }); }
    if (g.settings.peaceful) this.angry = 0; if (this.angry > 0) this.angry -= dt; if (this.flee > 0) this.flee -= dt;
    const foe = this.angry > 0 ? this.foePos(tw) : null; if (this.angry > 0 && !foe) this.angry = Math.max(0, this.angry - dt * 5);
    if (this.angry > 0 && Math.hypot(this.pos.x - this.anchor.x, this.pos.z - this.anchor.z) > 120) { this.angry = 0; if (Math.random() < 0.5) g.ui.toast(`The ${this.callName} gives up and flies back home.`, 'good'); }
    let tx, ty, tz, spd;
    if (foe) {
      // circle whoever made it cross, spitting fireballs, and now and then swoop past
      this.orbA += dt * 0.75 * this.orbDir; const R = this.swoopCd > 3.5 ? 3 : 13; tx = foe.x + Math.cos(this.orbA) * R; tz = foe.z + Math.sin(this.orbA) * R; ty = foe.y + (R < 5 ? 1.5 : 5) + Math.sin(this.t * 0.8) * 2; spd = R < 5 ? 15 : 11;
      this.fireT -= dt; if (this.fireT <= 0 && this.pos.distanceTo(foe) < 34) { this.fireT = rand(1.7, 2.7); this.spit(foe); }
      if (this.swoopCd <= 0 && Math.random() < dt * 0.15) this.swoopCd = 5;
      const P = g.player.pos; if (this.foe === 'player' && !g.riding && this.hitCd <= 0 && Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 2.6 && Math.abs(P.y + 1 - this.pos.y - 0.6) < 2.5) { this.hitCd = 2; g.health.damage(d.touch, { from: this.pos, kind: 'hit' }); }
    } else {
      // patrol: lazy circles over the lair (guards) or wide loops over Runeheim (roamers); flee a bit when bonked in peaceful mode
      this.orbA += dt * (this.guard ? 0.22 : 0.11) * this.orbDir * (this.flee > 0 ? 3 : 1); tx = this.anchor.x + Math.cos(this.orbA) * this.orbR; tz = this.anchor.z + Math.sin(this.orbA) * this.orbR;
      ty = this.anchor.y + this.alt + Math.sin(this.t * 0.5) * 1.5 + (this.flee > 0 ? 8 : 0); spd = this.flee > 0 ? 13 : 7.5;
    }
    spd *= slow;
    const dx = tx - this.pos.x, dz = tz - this.pos.z, dh = Math.hypot(dx, dz); const turn = angleDiff(this.yaw, Math.atan2(dx, dz)); this.yaw += turn * Math.min(1, dt * 1.7);
    const v = Math.min(spd, dh * 1.3 + 2.5); let nx = this.pos.x + Math.sin(this.yaw) * v * dt, nz = this.pos.z + Math.cos(this.yaw) * v * dt;
    if (this.knock) { nx += this.knock[0] * dt; nz += this.knock[1] * dt; this.knock[0] *= Math.exp(-4 * dt); this.knock[1] *= Math.exp(-4 * dt); if (Math.abs(this.knock[0]) + Math.abs(this.knock[1]) < 0.2) this.knock = null; }
    const ground = Math.max(w.groundAt(nx, nz) + 1, SEA + 1); const minY = ground + 3; ty = clamp(Math.max(ty, minY), 0, H + 20);
    this.vy = damp(this.vy, clamp((ty - this.pos.y) * 1.5, -6, 6), 2, dt); let ny = this.pos.y + this.vy * dt;
    if (IS_SOLID[w.get(Math.floor(nx), Math.floor(ny + 0.6), Math.floor(nz))] || IS_SOLID[w.get(Math.floor(nx), Math.floor(ny + 1.6), Math.floor(nz))]) { nx = this.pos.x; nz = this.pos.z; ny = this.pos.y + 4 * dt; this.vy = 3; }
    if (ny < minY - 1.5) ny = Math.min(this.pos.y + 5 * dt, minY);
    this.pos.set(clamp(nx, 2, W - 2), ny, clamp(nz, 2, D - 2));
    this.pitch = damp(this.pitch, clamp(this.vy * 0.06, -0.3, 0.3), 3, dt); this.roll = damp(this.roll, clamp(-turn * 0.8, -0.5, 0.5), 3, dt);
    this.root.rotation.set(-this.pitch, this.yaw, this.roll);
    this.animate(dt);
    return false;
  }
  animate(dt) {
    const p = this.parts, t = this.t; this.flapT += dt * (this.vy > 1 ? 9.5 : 6); const flap = Math.sin(this.flapT) * 0.85 + 0.12;
    p.wingR.rotation.set(0, 0, flap); p.wingL.rotation.set(0, 0, -flap);
    for (const n of ['legFL', 'legFR']) p[n].rotation.x = 0.9; for (const n of ['legBL', 'legBR']) p[n].rotation.x = 1.0;
    p.tail1.rotation.y = Math.sin(t * 1.4) * 0.15; p.tail2.rotation.y = Math.sin(t * 1.4 - 1) * 0.2; p.tail1.rotation.x = 0.1;
    p.neck.rotation.x = this.angry > 0 ? 0.2 : -0.1 + Math.sin(t * 0.9) * 0.05; p.jaw.rotation.x = this.jaw * 0.5 + (this.angry > 0 ? 0.1 : 0);
    const P = this.g.player.pos; if (Math.sin(this.flapT) > 0.98 && Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 30 && Math.random() < 0.3) this.g.audio.sfx('flap', 0.7, this.pos);
  }
}

// ---------------------------------------------------------------- Dino Island's Ptero Raiders
// They glide around the volcano and the cliff-top nests and leave walkers alone. Fly your dragon close, or hit one,
// and it screeches for a sky battle: it circles your dragon, dives past and drops rocks. Beaten ones flap off home.
export class SkyRaider extends WildDragon {
  constructor(g, pos, o = {}) { super(g, pos, o, 'pteroraider'); this.callName = 'Ptero Raider'; this.fireT = rand(1.2, 2.2); }
  cryOut() { this.g.audio.sfx('gull', 0.55); this.g.audio.sfx('roar', 1.7); }
  mouth(out) { this.root.updateMatrixWorld(); const s = 1 / 14; return this.parts.head.localToWorld(out.set(0, 1 * s, 11 * s)); }
  spit(at) {
    const g = this.g; const from = this.mouth(new THREE.Vector3()); const aim = at.clone(); if (this.foe === 'player' && !g.riding) aim.addScaledVector(g.player.vel, 0.3);
    g.combat.spawn('pebble', from, aim.sub(from).normalize().multiplyScalar(18), { owner: 'monster', dmg: 2 }); g.audio.sfx('gull', 0.7); this.jaw = 1;
  }
  die(by) {
    Monster.prototype.die.call(this, by); this.g.monsters.raiderGone(this);
    if (by === 'player' || by === 'dragon' || by === 'pet') this.g.ui.toast('The Ptero Raider has had enough and flaps off to its nest!', 'bonus');
  }
  update(dt) {
    const g = this.g, R = g.riding;
    if (!this.proxy && this.alive && !this.leaving && !(this.angry > 0) && !g.settings.peaceful && R && R.isDragon && !(R.hasRune && R.hasRune('rune_calm')) && this.pos.distanceTo(R.pos) < 15) this.provoke('dragon');
    return super.update(dt);
  }
  animate(dt) {
    const p = this.parts, t = this.t; this.flapT += dt * (this.vy > 1 ? 8 : 4.6); const flap = Math.sin(this.flapT) * 0.7 + 0.08;
    p.wingR.rotation.set(0, 0, flap); p.wingL.rotation.set(0, 0, -flap);
    p.legL.rotation.x = 0.8; p.legR.rotation.x = 0.8; p.tail.rotation.y = Math.sin(t * 1.6) * 0.18;
    p.head.rotation.x = this.angry > 0 ? 0.12 : Math.sin(t * 0.9) * 0.06; p.head.rotation.y = Math.sin(t * 0.5) * 0.2; p.jaw.rotation.x = this.jaw * 0.6 + (this.angry > 0 ? 0.15 : 0);
    const P = this.g.player.pos; if (Math.random() < dt * 0.06 && Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 40) this.g.audio.sfx('gull', 0.6);
  }
}
