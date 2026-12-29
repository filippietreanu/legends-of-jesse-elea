// Pets: Hera the family dog follows you everywhere, digs up treasure, wears magic runes in her collar and can be
// told to fight night monsters (and to help in battles). Maisie and Dora are two friendly brown cats who live on the
// island: drink a Cat Summon Potion and they come running to help you (great against strong Voxlings).
import * as THREE from 'three';
import { Nav, Escort, escortSpot, followers, aimedAt } from './nav.js';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { angleDiff, clamp, rand, randInt } from './util.js';
import { B, ITEMS, IS_SOLID, RUNES, RUNE_COLOR } from './blocks.js';
import { SEA, W, D } from './world.js';
import { Dragon } from './dragon.js';

export const HERA_COLORS = { fur: 0xc8904a, furD: 0x9a6a36, light: 0xf2dcb4, nose: 0x1e1612, collar: 0xe03a6a, tag: 0xffd24a, eye: 0x1a120c };
export const CATS = {
  maisie: { name: 'Maisie', fur: 0xa8703e, furD: 0x704622, light: 0xf0d8b4, eye: 0x6ad86a, nose: 0xe88a9a, stripes: true, paws: 0xf0d8b4 },
  dora: { name: 'Dora', fur: 0x6a4228, furD: 0x4a2c18, light: 0xd8b088, eye: 0xf2b42a, nose: 0xd8707a, stripes: false, paws: 0xf4ece0 },
};
export const MODES = ['follow', 'attack', 'stay', 'home'];
export const MODE_NAME = { follow: 'Follow', attack: 'Attack', stay: 'Stay', home: 'Home' };
const DIG_TABLE = [['berry', 24, 2], ['orb', 18, 3], ['health_potion', 9, 1], ['cure', 6, 1], ['power_potion', 5, 1], ['guard_potion', 5, 1], ['swift_potion', 5, 1], ['tonic', 5, 1], ['copper', 8, 2], ['iron', 6, 2], ['coal', 5, 2], ['prism', 4, 1], ['team_tonic', 3, 1], ['star_snack', 3, 1], ['cat_potion', 3, 1], ['golden_revive', 2, 1], ['evo_crystal', 1, 1], ['energy_cell', 4, 6]];
const DIGGABLE = new Set([B.GRASS, B.DIRT, B.SAND, B.SNOW, B.SNOW_GRASS, B.GRAVEL, B.CLAY, B.ASH]);
const tmp = new THREE.Vector3();
const rgb = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

function dogBuilder(C, runes) {
  return (m) => {
    const body = m.part('body', { pivot: [0, 7, 0] });
    body.ell(0, 7.5, -0.5, 3.3, 3.1, 6.2, C.fur);
    body.paint((x, y, z) => (y < 6 ? C.light : (y > 9 && z < 2 && ((x + z) & 3) === 0 ? C.furD : null)));
    body.paint((x, y, z) => (z >= 4 && z <= 4 && y >= 6 ? C.collar : null));
    body.set(-1, 6, 5, C.tag, 0.6).set(0, 6, 5, C.tag, 0.6);
    // rune gems set into the collar: one at the front (where the tag hangs), one on each side
    if (runes.length) {
      const ring = [...body.vox.values()].filter((v) => v[2] === 4 && v[1] >= 7 && v[1] <= 9);
      const left = ring.reduce((a, v) => (v[0] < a[0] ? v : a), ring[0]), right = ring.reduce((a, v) => (v[0] > a[0] ? v : a), ring[0]);
      const spots = [[[-1, 6, 5], [0, 6, 5], [-1, 5, 5], [0, 5, 5]], [[left[0], 8, 4], [left[0], 7, 4]], [[right[0], 8, 4], [right[0], 7, 4]]];
      runes.forEach((r, i) => { const c = RUNE_COLOR[r] || 0xffffff; for (const [x, y, z] of spots[i]) body.set(x, y, z, c, 0.95); });
    }
    const head = m.part('head', { parent: 'body', pivot: [0, 10, 5] });
    head.ell(0, 11.2, 7, 2.9, 2.7, 2.7, C.fur);
    head.box(-1, 9, 9, 0, 10, 12, C.light); head.box(-2, 9, 9, 1, 9, 11, C.light);
    head.set(-1, 10, 12, C.nose).set(0, 10, 12, C.nose); head.set(-1, 9, 12, 0xe86a7a);
    for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; let z = 12; while (z > 0 && !head.has(x, 12, z)) z--; head.set(x, 12, z, C.eye); head.set(x, 13, z, C.fur); }
    for (const s of [-1, 1]) {
      const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.5, 13, 6.5] });
      const X = (x) => (s < 0 ? x : -x - 1);
      for (const [x, y, z] of [[-3, 13, 6], [-3, 13, 7], [-4, 12, 6], [-4, 12, 7], [-4, 11, 6], [-4, 11, 7], [-4, 10, 7], [-3, 12, 5]]) e.set(X(x), y, z, C.furD);
    }
    for (const [n, x, z] of [['legFL', -3, 2], ['legFR', 1, 2], ['legBL', -3, -4], ['legBR', 1, -4]]) {
      const l = m.part(n, { parent: 'body', pivot: [x + 1, 5, z + 1] }); l.box(x, 1, z, x + 1, 5, z + 1, C.fur); l.box(x, 0, z, x + 1, 0, z + 1, C.light);
    }
    const t = m.part('tail', { parent: 'body', pivot: [0, 9, -6] });
    for (const [x, y, z] of [[-1, 9, -7], [0, 9, -7], [-1, 10, -8], [0, 10, -8], [-1, 11, -9], [0, 11, -9], [-1, 12, -9]]) t.set(x, y, z, y > 11 ? C.light : C.fur);
  };
}
function catBuilder(C) {
  return (m) => {
    const body = m.part('body', { pivot: [0, 6, 0] });
    body.ell(0, 6.2, -0.5, 2.4, 2.3, 5.2, C.fur);
    body.paint((x, y, z) => (y < 5 && z > -3 ? C.light : (C.stripes && y >= 6 && ((z + 40) % 3 === 0) ? C.furD : null)));
    const head = m.part('head', { parent: 'body', pivot: [0, 8, 4] });
    head.ell(0, 9.2, 5.6, 2.6, 2.4, 2.3, C.fur);
    if (C.stripes) head.paint((x, y, z) => (y >= 10 && z <= 5 && (x === -1 || x === 0) ? C.furD : null));
    head.box(-1, 7, 7, 0, 8, 8, C.light); head.set(-1, 8, 8, C.nose).set(0, 8, 8, C.nose);
    for (const s of [-1, 1]) {
      const x = s < 0 ? -2 : 1; for (const y of [9, 10]) { let z = 9; while (z > 0 && !head.has(x, y, z)) z--; head.set(x, y, z, C.eye, 0.3); }
      let z = 9; while (z > 0 && !head.has(x, 11, z)) z--; if (head.has(x, 11, z)) head.set(x, 11, z, C.furD); // a little brow line
    }
    for (const s of [-1, 1]) {
      const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 1.5, 11, 5.5] });
      const X = (x) => (s < 0 ? x : -x - 1);
      for (const [x, y, z] of [[-3, 11, 5], [-2, 11, 5], [-1, 11, 5], [-3, 11, 6], [-2, 11, 6], [-3, 12, 5], [-2, 12, 5], [-3, 13, 5]]) e.set(X(x), y, z, C.fur);
      e.set(X(-2), 12, 6, 0xf0a0b0).set(X(-3), 12, 6, C.fur).set(X(-2), 11, 6, 0xf0a0b0);
    }
    for (const [n, x, z] of [['legFL', -2, 2], ['legFR', 0, 2], ['legBL', -2, -4], ['legBR', 0, -4]]) {
      const l = m.part(n, { parent: 'body', pivot: [x + 1, 4.5, z + 0.5] }); l.box(x, 1, z, x + 1, 4, z, C.fur); l.box(x, 0, z, x + 1, 0, z, C.paws);
    }
    const t = m.part('tail', { parent: 'body', pivot: [0, 7, -5] });
    for (const [y, z] of [[7, -6], [8, -7], [9, -7], [10, -8], [11, -8], [12, -8], [13, -7], [14, -7]]) { t.set(-1, y, z, y >= 13 ? C.furD : C.fur); t.set(0, y, z, y >= 13 ? C.furD : C.fur); }
  };
}

export class Pet {
  constructor(g, id, kind) {
    this.g = g; this.id = id; this.kind = kind; this.isDog = kind === 'dog';
    const C = this.isDog ? HERA_COLORS : CATS[id]; this.C = C; this.name = this.isDog ? 'Hera' : C.name;
    this.maxHp = this.isDog ? 30 : 24; this.hp = this.maxHp; this.mode = this.isDog ? 'follow' : 'attack'; this.runes = [];
    this.mat = makeCreatureMaterial(); this.pos = new THREE.Vector3(); this.yaw = 0; this.t = rand(0, 10); this.speed = 0; this.vy = 0; this.stuckT = 0;
    this.happyT = 0; this.sitT = 0; this.digT = rand(50, 90); this.digging = 0; this.barkT = rand(20, 40); this.biteT = 0; this.injured = false; this.regenT = 0; this.target = null; this.napT = 0; this.leaveT = 0;
    this.lunge = null; this.with = this.isDog; this.ownMode = this.isDog; this.summonT = 0; this.sparkT = 0; this.wanderT = 0; this.wanderTo = null; this.wide = 0.42;
    this.nav = new Nav({ up: this.isDog ? 1 : 2, down: 4, swim: true }); this.esc = new Escort({ side: this.isDog ? 1 : id === 'maisie' ? -1 : 1, dist: this.isDog ? 2.3 : id === 'maisie' ? 2.9 : 3.3, size: 0.42, up: this.isDog ? 1 : 2, ang: this.isDog ? 116 : id === 'maisie' ? 126 : 136 });
    this.buildModel();
  }
  buildModel() {
    const g = this.g; const keep = this.root ? this.pos.clone() : null;
    if (this.root) g.scene.remove(this.root);
    const key = this.isDog ? 'dog_hera' + (this.runes.length ? '_' + this.runes.join('-') : '') : 'cat_' + this.id;
    const inst = instantiate(key, this.isDog ? dogBuilder(this.C, this.runes) : catBuilder(this.C), this.mat);
    const sc = this.isDog ? 0.9 : 0.86;
    this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.root.scale.setScalar(sc); this.height = inst.height * sc;
    if (keep) this.root.position.copy(keep); this.pos = this.root.position; this.root.rotation.y = this.yaw;
    g.scene.add(this.root);
  }
  setRunes(r) { this.runes = r.slice(0, 3); this.buildModel(); }
  has(rune) { return this.runes.includes(rune); }
  // an injured pet limps along and can't fight, dig or help in battles until it gets a Restore Potion
  get tired() { return this.injured; }
  get her() { return 'her'; }
  canFight() { return !this.tired && this.hp > 0; }
  // turn towards a place, going round whatever is in between
  face(to, dt, k) { const n = this.nav.steer(this.g.world, this.pos, to, dt) || to; const x = n.x - this.pos.x, z = n.z - this.pos.z; if (x * x + z * z > 0.0025) this.yaw += angleDiff(this.yaw, Math.atan2(x, z)) * Math.min(1, dt * k); }
  center(v) { return v.set(this.pos.x, this.pos.y + this.height * 0.6, this.pos.z); }
  place(P = this.g.player.pos, dist = 2) {
    this.nav.reset(); this.esc.reset(); const s = P === this.g.player.pos ? escortSpot(this.g, P, { ...this.esc.o, others: followers(this.g, this) }) : null;
    if (s) { this.pos.set(s.x, s.y, s.z); this.vy = 0; this.yaw = this.g.player.yaw + Math.PI; return; }
    const a = this.g.player.yaw + Math.PI * (this.isDog ? 0.3 : -0.3); // no room beside you: just behind
    const x = clamp(P.x + Math.sin(a) * dist, 2, W - 2), z = clamp(P.z + Math.cos(a) * dist, 2, D - 2); const f = this.g.world.floorBelow(x, P.y + 2, z, 12);
    this.pos.set(x, f > 0 ? f : P.y, z); this.vy = 0;
  }
  pet() {
    const g = this.g; this.happyT = 3; this.sitT = 0; this.napT = 0;
    if (this.isDog) g.audio.sfx('bark', 1.1); else { g.audio.sfx('meow', this.id === 'dora' ? 0.85 : 1.1); g.audio.sfx('purr'); }
    g.vfx.burst('hearts', this.center(tmp).setY(this.pos.y + this.height + 0.3), 8);
    const lines = this.isDog ? ['Hera wags her tail so hard her whole body wiggles!', 'Hera rolls over for a belly rub!', 'Hera gives you a big sloppy lick!', 'Good girl, Hera!', 'Hera spins around in a happy circle!']
      : [`${this.name} purrs and rubs against your leg.`, `${this.name} does a big slow happy blink at you.`, `${this.name} rolls over and shows her tummy… it's a trap! Purrrr.`, `${this.name} headbutts your hand for more pats.`];
    g.ui.toast(lines[Math.floor(Math.random() * lines.length)], 'good');
    if (this.isDog && this.digT > 12) this.digT -= 8;
    g.quests && g.quests.add('pet', 1);
  }
  pickFind() {
    const rich = this.has('rune_treasure');
    if (Math.random() < (rich ? 0.2 : 0.13)) return [RUNES[Math.floor(Math.random() * RUNES.length)], 1];
    if (Math.random() < 0.12) return ['coins', randInt(10, 30) * (rich ? 2 : 1)];
    const tab = DIG_TABLE.map(([k, w, n]) => [k, rich && w < 6 ? w * 2.5 : w, rich ? n + (n > 1 ? 1 : 0) : n]);
    const tot = tab.reduce((s, e) => s + e[1], 0); let r = Math.random() * tot; for (const [k, w, n] of tab) { r -= w; if (r <= 0) return [k, n]; } return ['berry', 1];
  }
  hurt(n) {
    if (this.injured) return; this.hp = Math.max(0, this.hp - n); this.mat.userData.u.uFlashColor.value.setRGB(2, 0.4, 0.4); this.mat.userData.u.uFlash.value = 1.2;
    if (this.hp <= 0) { this.injured = true; this.target = null; this.digging = 0; this.g.ui.toast(`${this.name} is hurt! Give her a Restore Potion to make her better.`, 'fail', this.g.itemIcon && this.g.itemIcon('restore_potion')); this.g.audio.sfx(this.isDog ? 'whimper' : 'meow', 0.7); this.g.ui.petsKey = ''; if (!this.g._injTip) { this.g._injTip = true; this.g.ui.hint('Hurt pets and Voxlings need a Restore Potion. Brew one in your Bag: Crafting → Health & Pets', 9000); } }
  }
  // potions and resting top up health, but an injury needs a Restore Potion
  heal(frac) { if (this.injured) return false; this.hp = Math.min(this.maxHp, this.hp + Math.ceil(this.maxHp * frac)); this.g.vfx.burst('heal', this.center(tmp), 14); return true; }
  restore() { this.injured = false; this.hp = this.maxHp; this.happyT = 2.5; this.g.vfx.burst('heal', this.center(tmp), 30); this.g.vfx.burst('hearts', this.center(tmp).setY(this.pos.y + this.height + 0.3), 10); this.g.ui.petsKey = ''; }
  // ---- fighting night monsters
  bite(mon) {
    const g = this.g; const C = this.isDog ? this : null; this.biteT = this.isDog ? 0.8 : 0.55; this.happyT = 0.3;
    const dmg = this.isDog ? 3 + (this.has('rune_storm') ? 1 : 0) : 2;
    g.audio.sfx(this.isDog ? 'bark' : 'hiss', this.isDog ? 1.25 : 1);
    mon.hurt(dmg, { from: this.pos, by: 'pet', fire: C && this.has('rune_fire'), freeze: C && this.has('rune_frost') ? 1.6 : 0 });
    if (C && this.has('rune_storm')) {
      const other = g.monsters && g.monsters.list.find((o) => o !== mon && o.alive && o.pos.distanceTo(mon.pos) < 7);
      g.combat && g.combat.zap(mon.center(new THREE.Vector3()), other ? other.center(new THREE.Vector3()) : null);
      if (other) other.hurt(2, { from: mon.pos, by: 'pet' });
    }
    if (C && this.has('rune_fire')) g.vfx.burst('ember', mon.center(tmp), 10, { speed: 1.2 });
    if (C && this.has('rune_frost')) g.vfx.burst('ice', mon.center(tmp), 10);
    if (mon.alive && Math.random() < 0.28 && !g.settings.peaceful && !mon.calm) this.hurt(mon.def.touch * 2);
  }
  // a quick hop at a battle foe and back (battle assists)
  async battleLunge(ent) {
    const from = this.pos.clone(); const to = ent.pos.clone(); const dir = from.clone().sub(to).setY(0); const L = dir.length() || 1; dir.multiplyScalar(1 / L);
    const hit = to.clone().addScaledVector(dir, (ent.radius || 0.5) + 0.45); hit.y = Math.max(to.y, from.y);
    this.yaw = Math.atan2(to.x - from.x, to.z - from.z); this.root.rotation.y = this.yaw; this.lunge = true; this.happyT = 1;
    const T = 0.32; const t0 = performance.now();
    await new Promise((res) => { const step = () => { const k = Math.min(1, (performance.now() - t0) / 1000 / T); this.pos.lerpVectors(from, hit, k); this.pos.y += Math.sin(k * Math.PI) * 0.7; if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    this.g.audio.sfx(this.isDog ? 'bark' : 'hiss', 1.2);
    const t1 = performance.now(); const back = () => new Promise((res) => { const step = () => { const k = Math.min(1, (performance.now() - t1) / 1000 / 0.4); this.pos.lerpVectors(hit, from, k); this.pos.y += Math.sin(k * Math.PI) * 0.5; if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    back().then(() => { this.lunge = false; this.yaw = Math.atan2(to.x - from.x, to.z - from.z); });
  }
  update(dt) {
    const g = this.g, w = g.world, P = g.player.pos; this.t += dt; if (this.happyT > 0) this.happyT -= dt; if (this.biteT > 0) this.biteT -= dt;
    if (this.lunge) { this.animate(dt, 1); return; }
    const riding = !!g.riding && this.with;
    this.root.visible = !riding; if (riding) return;
    // health: everyone slowly heals (but injured pets need a Restore Potion)
    this.regenT += dt; const rate = this.isDog && this.has('rune_heal') ? 1 : 3; if (this.regenT > rate) { this.regenT = 0; if (!this.tired && this.hp < this.maxHp) this.hp++; }
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz);
    const busy = g.state === 'battle'; let want = 0, goal = null, sprint = 1;
    if (this.with && this.mode !== 'stay' && (d > 34 || Math.abs(P.y - this.pos.y) > 14) && !busy) { this.place(); return; }
    if (this.leaveT > 0) {
      // sent home: trot off towards the garden, then pop home in a puff of sparkles
      this.leaveT -= dt; const H = this.homeSpot(); const hx = H.x - this.pos.x, hz = H.z - this.pos.z;
      if (this.leaveT <= 0 || d > 18 || Math.hypot(hx, hz) < 3) { this.leaveT = 0; this.goHomeNow(); }
      else { want = this.injured ? 2.6 : 6.5; this.yaw += angleDiff(this.yaw, Math.atan2(hx, hz)) * Math.min(1, dt * 5); this.sitT = 0; this.napT = 0; }
    } else if (!this.with) {
      // cats at home: wander about the garden, nap, and come and say hello
      if (!(this.owner || g.pets).home) return; const H = this.homeSpot(); const wr = H.r || 5;
      const hd = Math.hypot(H.x - this.pos.x, H.z - this.pos.z); if (hd > 30) { this.goHomeNow(); return; }
      this.wanderT -= dt;
      if (d < 4.5 && !busy) { this.yaw += angleDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 3); this.sitT += dt; this.napT = 0; }
      else if (this.wanderTo) { goal = this.wanderTo; if (Math.hypot(goal.x - this.pos.x, goal.z - this.pos.z) < 0.8) { this.wanderTo = null; this.wanderT = rand(4, 12); } }
      else if (this.wanderT < 0) { const a = rand(0, Math.PI * 2), r = rand(0, wr); this.wanderTo = { x: H.x + Math.cos(a) * r, z: H.z + Math.sin(a) * r }; }
      else { this.sitT += dt; if (this.sitT > 12) this.napT += dt; }
      if (goal) { want = 1.6; this.face(goal, dt, 5); this.sitT = 0; this.napT = 0; }
    } else if (this.digging > 0) {
      this.digging -= dt; this.speed = 0;
      if (Math.random() < dt * 14) g.vfx.burst('dust', new THREE.Vector3(this.pos.x + Math.sin(this.yaw) * 0.6, this.pos.y + 0.1, this.pos.z + Math.cos(this.yaw) * 0.6), 2, { color: [0.6, 0.45, 0.3] });
      if (this.digging <= 0) {
        const [k, n] = this.pickFind(); g.audio.sfx('bark', 1.15); g.audio.sfx('pickup');
        const rune = ITEMS[k] && ITEMS[k].rune;
        if (k === 'coins') { g.addCoins(n, true); g.ui.toast(`Hera dug up a little bag of ${n} coins!`, 'bonus', g.itemIcon('coin')); }
        else { g.inv.add(k, n); g.ui.toast(`Hera dug up ${n > 1 ? n + ' × ' : 'a '}${ITEMS[k].name}!`, 'bonus', g.itemIcon(k)); }
        if (rune) { g.ui.banner('Hera found a magic rune!', ITEMS[k].name, 2800); g.audio.sfx('shrine'); if (!g._runeTip) { g._runeTip = true; g.ui.hint('Open your Bag (Tab) → Pets to put the rune in Hera\'s collar', 8000); } }
        g.vfx.burst('success', this.center(tmp), rune ? 40 : 20, { speed: 0.5 }); this.happyT = 2.5; this.digT = this.has('rune_treasure') ? rand(35, 70) : rand(70, 140); g.quests && g.quests.add('dig', 1); g.save && g.save();
      }
    } else if (!busy) {
      const ball = this.isDog && !this.tired && g.toys && g.toys.ball && g.toys.ball.dog === this ? g.toys.ball : null;
      if (ball) {
        // playing fetch: dash to the ball, pick it up, and bring it back to you
        this.target = null; this.sitT = 0; this.napT = 0;
        const carry = ball.state === 'carry'; const gx = (carry ? P.x : ball.pos.x) - this.pos.x, gz = (carry ? P.z : ball.pos.z) - this.pos.z, gd = Math.hypot(gx, gz);
        this.face(carry ? P : ball.pos, dt, 9);
        if (carry) { if (gd > 1.7) want = clamp(gd * 2, 0, 7.5); else g.toys.drop(this); }
        else if (gd > 0.75) want = clamp(gd * 2.6, 0, 9.5);
        else if (ball.pos.y - this.pos.y < 1.4) g.toys.grab(this);
      } else {
        // attack mode: chase the closest night monster near you
        if (this.mode === 'attack' && this.canFight() && g.monsters) {
          if (!this.target || !this.target.alive || this.target.pos.distanceTo(P) > 18) this.target = g.monsters.nearest(P, 15, this.pos);
        } else this.target = null;
        if (this.target) {
          const T = this.target; const tx = T.pos.x - this.pos.x, tz = T.pos.z - this.pos.z, td = Math.hypot(tx, tz);
          this.face(T.pos, dt, 10); this.sitT = 0;
          if (td > (T.radius || 0.5) + 0.7) { want = clamp(td * 2, 0, 9); }
          else if (this.biteT <= 0 && Math.abs(T.pos.y - this.pos.y) < 2.2) this.bite(T);
        } else {
          // wait beside you and a little behind, at the edge of the view; step aside when you look, walk or build where it stands
          const sp = this.esc.update(g, this, dt, this.mode === 'stay');
          if (sp) { const td = Math.hypot(sp.x - this.pos.x, sp.z - this.pos.z); want = clamp(td * 2.4 + 0.9, 0, d > 9 ? 8.8 : 5.4) * this.esc.hurry; this.face(sp, dt, 9); this.sitT = 0; this.napT = 0; }
          else { this.yaw += angleDiff(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * (this.mode === 'stay' ? 2 : 3)); this.sitT += dt; }
        }
      }
      if (this.isDog && !this.tired) {
        this.digT -= dt;
        if (this.digT <= 0 && this.sitT > 1.5 && g.state === 'play' && !this.target) { const below = w.get(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.5), Math.floor(this.pos.z)); if (DIGGABLE.has(below)) { this.digging = 2.4; g.audio.sfx('bark'); g.audio.sfx('dig'); g.ui.toast('Hera is sniffing something… she\'s digging!', ''); } else this.digT = 6; }
        this.barkT -= dt; if (this.barkT < 0) { this.barkT = rand(25, 60); if (d < 14) g.audio.sfx('bark', rand(0.95, 1.1)); }
      } else if (!this.isDog) { this.barkT -= dt; if (this.barkT < 0) { this.barkT = rand(20, 50); if (d < 14) g.audio.sfx('meow', this.id === 'dora' ? rand(0.8, 0.9) : rand(1.05, 1.2)); } }
      if (this.tired) want = Math.min(want, 2.6);
      if (this.isDog && this.has('rune_swift')) sprint = 1.6;
    }
    this.speed += (want * sprint - this.speed) * Math.min(1, dt * 6);
    // summoned cats go home when their time is up
    if (!this.isDog && this.with && this.summonT > 0 && g.state === 'play') { this.summonT -= dt; if (this.summonT <= 0) g.pets.catsLeave(); }
    // move with simple ground following, little hops up blocks (cats can jump higher)
    if (this.speed > 0.05) {
      const nx = this.pos.x + Math.sin(this.yaw) * this.speed * dt, nz = this.pos.z + Math.cos(this.yaw) * this.speed * dt;
      const f = w.floorBelow(nx, this.pos.y + (this.isDog ? 1.6 : 2.6), nz, 6);
      const water = w.get(Math.floor(nx), SEA, Math.floor(nz)) === B.WATER && f <= SEA + 0.1;
      const fy = water ? SEA + 0.35 : f;
      const hot = fy > 0 && w.get(Math.floor(nx), Math.floor(fy - 0.5), Math.floor(nz)) === B.LAVA;
      const step = this.isDog ? 1.25 : 2.25;
      if (!hot && fy > 0 && fy - this.pos.y <= step && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fy + 0.5), Math.floor(nz))]) { this.pos.x = nx; this.pos.z = nz; if (fy > this.pos.y + 0.2) this.vy = Math.max(this.vy, fy - this.pos.y > 1.2 ? 8 : 5.5); this.stuckT = 0; }
      else { this.stuckT += dt; if (this.stuckT > 1.6 && this.with) { this.place(); this.stuckT = 0; } else if (this.stuckT > 1.6) { this.wanderTo = null; this.stuckT = 0; } }
    }
    const fl = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 6); const wat = w.get(Math.floor(this.pos.x), SEA, Math.floor(this.pos.z)) === B.WATER && fl <= SEA + 0.1; const floor = wat ? SEA + 0.35 : fl;
    this.vy -= 22 * dt; this.pos.y += this.vy * dt; if (floor > 0 && this.pos.y <= floor) { this.pos.y = floor; this.vy = 0; }
    if (this.pos.y < -5) this.place();
    this.root.rotation.y = this.yaw;
    // rune sparkles and the light rune's glow
    if (this.isDog && this.runes.length) {
      this.sparkT -= dt; if (this.sparkT < 0) { this.sparkT = 0.35; const r = this.runes[Math.floor(Math.random() * this.runes.length)]; const c = rgb(RUNE_COLOR[r]); g.vfx.glow.add(this.pos.x + rand(-0.4, 0.4), this.pos.y + rand(0.3, 1.0), this.pos.z + rand(-0.4, 0.4), 0, rand(0.3, 0.8), 0, rand(0.6, 1), rand(0.06, 0.1), c[0] * 2, c[1] * 2, c[2] * 2, -0.2, 1); }
    }
    if (this.isDog && g.lights) { if (this.has('rune_light') && g.sky.night > 0.2) g.lights.setExtra('hera', this.pos.x, this.pos.y + 1.2, this.pos.z, 0xfff0c8, 2.6 * g.sky.night, 11); else g.lights.clearExtra('hera'); }
    if ((this.tired || this.napT > 1.5) && Math.random() < dt * 0.8) g.vfx.burst('sparkle', tmp.set(this.pos.x, this.pos.y + this.height + 0.3, this.pos.z), 1);
    this.animate(dt, 0);
  }
  animate(dt, force) {
    const p = this.parts; const run = clamp(this.speed / 5, 0, 1) + force; const ph = this.t * (6 + this.speed * 1.6 + force * 8);
    const nap = !this.isDog && this.napT > 1.5 ? Math.min(1, (this.napT - 1.5) * 1.5) : 0;
    const sit = this.speed < 0.2 && (this.sitT > 2 || this.mode === 'stay' || this.tired) && this.digging <= 0 && !force ? Math.min(1, Math.max(this.sitT - 2, this.mode === 'stay' || this.tired ? 1 : 0) * 2) : 0;
    const dig = this.digging > 0;
    p.legFL.rotation.x = Math.sin(ph) * 0.7 * run + (dig ? Math.sin(this.t * 22) * 0.9 - 0.4 : 0) - nap * 1.3; p.legFR.rotation.x = Math.sin(ph + Math.PI) * 0.7 * run + (dig ? Math.sin(this.t * 22 + 2) * 0.9 - 0.4 : 0) - nap * 1.3;
    p.legBL.rotation.x = Math.sin(ph + Math.PI) * 0.7 * run - sit * 1.2 + nap * 1.3; p.legBR.rotation.x = Math.sin(ph) * 0.7 * run - sit * 1.2 + nap * 1.3;
    p.body.rotation.x = -sit * (this.isDog ? 0.38 : 0.5) + (dig ? 0.25 : 0); p.body.position.y = p.body.userData.base.y + Math.abs(Math.sin(ph)) * 0.04 * run - sit * 0.1 - nap * 0.16 - (this.tired && !sit ? 0.06 : 0);
    p.body.rotation.z = nap * 1.2;
    const wag = this.happyT > 0 ? 26 : 9 + run * 6;
    if (this.isDog) { p.tail.rotation.y = Math.sin(this.t * wag) * (this.happyT > 0 ? 0.9 : 0.45); p.tail.rotation.x = -0.3 - (this.happyT > 0 ? 0.3 : 0) + (this.tired ? 0.7 : 0); }
    else { p.tail.rotation.y = Math.sin(this.t * (this.happyT > 0 ? 6 : 1.6)) * 0.35; p.tail.rotation.x = -0.15 + Math.sin(this.t * 0.9) * 0.1 + nap * 0.6; }
    p.head.rotation.x = dig ? 0.6 : Math.sin(this.t * 0.7) * 0.06 - sit * 0.15 + nap * 0.5 + (this.tired ? 0.3 : 0); p.head.rotation.z = this.happyT > 0 ? Math.sin(this.t * 6) * 0.15 : 0;
    p.earL.rotation.z = -0.1 + Math.sin(ph) * 0.15 * run; p.earR.rotation.z = 0.1 - Math.sin(ph) * 0.15 * run;
    if (this.happyT > 2.2) this.pos.y += Math.max(0, Math.sin(this.t * 14)) * 0.03;
    const fu = this.mat.userData.u; if (fu.uFlash.value > 0) fu.uFlash.value = Math.max(0, fu.uFlash.value - dt * 3);
  }
  // where this pet sits in the garden at home
  homeSpot() { const own = this.g.homes && this.g.homes.spotFor(this.id); if (own) return own; const H = (this.owner || this.g.pets).home; const o = this.isDog ? [0.2, 1.6] : this.id === 'maisie' ? [-1.2, -0.4] : [1.2, 0.6]; return { x: H.x + o[0], y: H.y, z: H.z + o[1] }; }
  goHomeNow() {
    const g = this.g; g.vfx.burst('sparkle', this.center(tmp), 12); const s = this.homeSpot(); const f = g.world.floorBelow(s.x, s.y + 3, s.z, 8);
    this.pos.set(s.x, f > 0 ? f : s.y, s.z); this.vy = 0; this.target = null; this.wanderTo = null; this.wanderT = rand(2, 6); this.leaveT = 0; this.digging = 0;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); if (this.isDog && this.g.lights) this.g.lights.clearExtra('hera'); }
}

export class Pets {
  constructor(g) {
    this.g = g; this.hera = new Pet(g, 'hera', 'dog'); this.cats = [new Pet(g, 'maisie', 'cat'), new Pet(g, 'dora', 'cat')];
    this.list = [this.hera, ...this.cats]; this.home = null; this.metCats = false; for (const p of this.list) p.owner = this;
    this.findHome(); this.placeAll();
  }
  get catsWith() { return this.cats[0].with; }
  // the cats' favourite spot: a sunny patch of ground a short walk from camp
  findHome() {
    const w = this.g.world, c = w.camp; let best = null;
    for (let r = 16; r <= 40 && !best; r += 4) for (let k = 0; k < 24 && !best; k++) {
      const a = (k / 24) * Math.PI * 2 + 0.6; const x = Math.floor(c.x + Math.cos(a) * r), z = Math.floor(c.z + Math.sin(a) * r);
      if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || w.arenaAt(x, z, 4)) continue;
      const gy = w.groundAt(x, z); if (gy <= SEA) continue; const top = w.get(x, gy, z);
      if (top === B.WATER || top === B.LAVA || BLOCK_HOT.has(top)) continue;
      if (IS_SOLID[w.get(x, gy + 1, z)] || IS_SOLID[w.get(x, gy + 2, z)]) continue;
      if (Math.abs(w.groundAt(x + 2, z) - gy) > 1 || Math.abs(w.groundAt(x - 2, z) - gy) > 1 || Math.abs(w.groundAt(x, z + 2) - gy) > 1 || Math.abs(w.groundAt(x, z - 2) - gy) > 1) continue;
      best = { x: x + 0.5, y: gy + 1, z: z + 0.5 };
    }
    this.home = best || { x: c.x + 8.5, y: w.groundAt(c.x + 8, c.z + 8) + 1, z: c.z + 8.5 };
  }
  placeAll() {
    for (const p of this.list) { if (p.with) p.place(this.g.player.pos, p.isDog ? 2 : 2.4); else { p.goHomeNow(); p.yaw = p.id === 'dora' ? 2 : -1; } }
  }
  // the pet you're looking at (never one that just happens to stand nearby)
  nearPet(P, r = 2.8) { let best = null, bd = 1e9; for (const p of this.list) { if (!p.root.visible) continue; const d = p.pos.distanceTo(P); const big = p.wide || 0.45; if (d < r + big && d < bd && aimedAt(this.g, p.pos, p.height || 0.8, big + 0.2)) { bd = d; best = p; } } return best; }
  calmNear(pos) { return this.hera.has('rune_calm') && this.hera.with && this.hera.root.visible && this.hera.pos.distanceTo(pos) < 12; }
  speedBoost() { const h = this.hera; return h.has('rune_swift') && h.with && h.root.visible && h.pos.distanceTo(this.g.player.pos) < 12 ? 1.15 : 1; }
  shield() { return this.hera.has('rune_shield') && this.hera.with && this.hera.canFight() && this.hera.pos.distanceTo(this.g.player.pos) < 16; }
  // H (or tapping a pet's card): Follow → Attack → Stay → Home → back to Follow
  cycleMode(p) {
    if (!p.ownMode) { if (p.with) this.catsLeave(); return; }
    const cur = p.with ? p.mode : 'home'; const i = MODES.indexOf(cur); this.setMode(p, MODES[(i + 1) % MODES.length]);
  }
  setMode(p, m) {
    if (!p.ownMode) { if (m === 'home' && p.with) this.catsLeave(); return; }
    const g = this.g;
    if (m === 'home') { if (!p.with) return; if (g.riding === p) g.vehicles.dismount(); p.with = false; p.leaveT = 2.6; p.target = null; p.sendHome && p.sendHome(); this.announceMode(p, 'home'); return; }
    const back = !p.with; p.mode = m;
    if (back) { p.with = true; p.leaveT = 0; p.comeBack ? p.comeBack() : this.comeBack(p); }
    this.announceMode(p, back ? 'back' : m);
  }
  // called back from home: they come running from behind you
  comeBack(p) {
    const g = this.g, P = g.player.pos; const a = g.player.yaw + rand(-0.6, 0.6); const x = clamp(P.x + Math.sin(a) * 10, 2, W - 2), z = clamp(P.z + Math.cos(a) * 10, 2, D - 2);
    const f = g.world.floorBelow(x, P.y + 4, z, 14); if (f > 0 && Math.abs(f - P.y) < 6) p.pos.set(x, f, z); else p.place();
    p.vy = 0; p.happyT = 2; p.napT = 0; p.sitT = 0; g.vfx.burst('sparkle', p.center(tmp), 12);
  }
  announceMode(p, what = p.mode) {
    const g = this.g; const touch = g.touchUI && g.touchUI.on; const call = touch ? `tap ${p.name}'s picture in the corner` : `press ${p.key || 'H'}`;
    const msg = { follow: `${p.name} will follow you`, attack: `${p.name} will fight night monsters (and help in battles)!`, stay: `${p.name} will stay here`, home: `${p.name} is going home. To call ${p.name} back, ${call}.`, back: `Here comes ${p.name}!` }[what];
    g.ui.toast(msg, what === 'attack' || what === 'back' ? 'bonus' : 'good'); p.voice ? p.voice(what) : (p.isDog ? g.audio.sfx('bark', what === 'attack' ? 1.3 : what === 'home' ? 0.9 : 1) : g.audio.sfx('meow')); p.happyT = 1; p.sitT = 0; g.ui.petsKey = '';
  }
  // play solo: everybody goes home (and comes back again when you want them)
  allHome() { let n = 0; for (const p of this.list) if (p.with) { n++; if (p.ownMode) this.setMode(p, 'home'); } if (this.catsWith) this.catsLeave(true); this.g.ui.petsKey = ''; return n; }
  allBack() { let n = 0; for (const p of this.list) if (p.ownMode && !p.with) { n++; this.setMode(p, 'follow'); } return n; }
  // drink a Cat Summon Potion: Maisie and Dora come running (they stay a few minutes, or the whole battle)
  summonCats(seconds = 180) {
    const g = this.g; const P = g.player.pos; const was = this.catsWith;
    this.cats.forEach((c, i) => {
      if (!was) { const a = g.player.yaw + (i ? 2.2 : -2.2); const x = clamp(P.x + Math.sin(a) * 9, 2, W - 2), z = clamp(P.z + Math.cos(a) * 9, 2, D - 2); const f = g.world.floorBelow(x, P.y + 4, z, 14); c.pos.set(x, f > 0 ? f : P.y, z); }
      c.with = true; c.summonT = Math.max(c.summonT, seconds); c.mode = 'attack'; c.hp = Math.max(c.hp, Math.ceil(c.maxHp * 0.75)); c.injured = false; c.happyT = 2; c.napT = 0; c.leaveT = 0;
    });
    g.audio.sfx('meow', 1.1); setTimeout(() => g.audio.sfx('meow', 0.85), 260); g.ui.petsKey = '';
  }
  catsLeave(silent) {
    const g = this.g; if (!this.catsWith) return;
    this.cats.forEach((c) => { c.with = false; c.summonT = 0; c.target = null; c.wanderTo = null; c.wanderT = 0; c.goHomeNow(); });
    if (!silent) {
      g.ui.toast('Maisie and Dora head home for a nap. Bye bye!', 'good');
      if (Math.random() < 0.5) { const k = Math.random() < 0.3 ? 'cat_potion' : Math.random() < 0.5 ? 'berry' : 'orb'; const n = k === 'cat_potion' ? 1 : 3; g.inv.add(k, n); g.ui.toast(`They left you a present: ${n > 1 ? n + ' × ' : ''}${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); }
    }
    g.ui.petsKey = '';
  }
  update(dt) {
    for (const p of this.list) p.update(dt);
    // first time you walk past the cats' garden, say hello
    if (!this.metCats && this.g.state === 'play') { const H = this.home; if (H && Math.hypot(H.x - this.g.player.pos.x, H.z - this.g.player.pos.z) < 9) { this.metCats = true; this.g.ui.banner('Meet Maisie and Dora!', 'Two friendly island cats', 3000); this.g.ui.hint('Drink a Cat Summon Potion in a battle and Maisie and Dora will come and help you fight!', 9000); this.g.audio.sfx('meow'); } }
  }
  // positions for battle helpers: beside and a little behind your Voxling
  battleSpots(allyPos, dir) {
    const side = new THREE.Vector3(dir.z, 0, -dir.x);
    return [allyPos.clone().addScaledVector(dir, 1.2).addScaledVector(side, 1.6), allyPos.clone().addScaledVector(dir, 0.9).addScaledVector(side, -1.7), allyPos.clone().addScaledVector(dir, 2.1).addScaledVector(side, -0.4), allyPos.clone().addScaledVector(dir, 3.6).addScaledVector(side, 2.6)];
  }
  toJSON() { return { hera: { mode: this.hera.mode, hp: this.hera.hp, runes: this.hera.runes, injured: this.hera.injured, home: !this.hera.with }, cats: this.cats.map((c) => ({ hp: c.hp, injured: c.injured })), met: this.metCats, dragon: this.dragon ? this.dragon.toJSON() : null, roost: this.roost || [] }; }
  // a new dragon comes out with you; the one you had goes to rest in the roost (swap them any time in Bag → Pets)
  addDragon(d) {
    if (this.dragon && this.dragon !== d) this.restDragon();
    d.owner = this; this.dragon = d; this.list.push(d); if (d.with) { if (d.pos.lengthSq() < 1) d.place(); } else d.goHomeNow(); this.g.ui.petsKey = '';
  }
  restDragon() {
    const g = this.g, d = this.dragon; if (!d) return; if (g.riding === d) g.vehicles.dismount(true); d.stopBreath && d.stopBreath();
    (this.roost = this.roost || []).push(Object.assign(d.toJSON(), { home: false })); const i = this.list.indexOf(d); if (i >= 0) this.list.splice(i, 1); d.dispose(); this.dragon = null; g.ui.petsKey = '';
  }
  swapDragon(i) {
    const g = this.g; const r = this.roost || []; const o = r[i]; if (!o) return; r.splice(i, 1);
    if (this.dragon) this.restDragon(); const d = new Dragon(g, Object.assign({}, o, { home: false })); this.addDragon(d); d.place(); d.happyT = 3;
    g.vfx.burst('sparkle', d.center(new THREE.Vector3()), 20); g.ui.toast(`${d.name} is coming with you!`, 'good'); g.save && g.save();
  }
  load(o) {
    if (!o) return; const h = o.hera || {};
    this.hera.mode = MODES.includes(h.mode) && h.mode !== 'home' ? h.mode : 'follow'; this.hera.hp = clamp(h.hp ?? this.hera.maxHp, 0, this.hera.maxHp); this.hera.injured = !!h.injured; if (this.hera.injured) this.hera.hp = 0; else if (this.hera.hp <= 0) this.hera.hp = this.hera.maxHp;
    if (h.home) { this.hera.with = false; this.hera.goHomeNow(); }
    if (Array.isArray(h.runes) && h.runes.length) this.hera.setRunes(h.runes.filter((r) => RUNES.includes(r)));
    (o.cats || []).forEach((c, i) => { const k = this.cats[i]; if (!k) return; k.injured = !!c.injured; k.hp = k.injured ? 0 : clamp(c.hp ?? 24, 1, 24); });
    if (o.dragon && !this.dragon) this.addDragon(new Dragon(this.g, o.dragon));
    this.roost = Array.isArray(o.roost) ? o.roost.filter((d) => d && typeof d === 'object').slice(0, 12) : [];
    this.metCats = !!o.met;
  }
  dispose() { for (const p of this.list) p.dispose(); }
}
const BLOCK_HOT = new Set([B.LAVA, B.MAGMA_ROCK]);
export { dogBuilder, catBuilder };
