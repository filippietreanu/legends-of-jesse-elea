import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { humanBuilder } from './player.js';
import { SPECIES, SPECIES_BY_ID, formForLevel } from './creatures/species.js';
import { mulberry32, angleDiff, clamp, rand, damp } from './util.js';
import { Face } from './life.js';
import { GODS, godTeam, EGODS, egodTeam, EGYPT_FOLK, egyptTeam, BEACH_FOLK, beachTeam, DINO_FOLK, dinoTeam } from './npcs.js';
import { folkPeople, folkBattle } from './drac/folk.js';
import { GYMS, GYM_ORDER, FAMILY, XMAS_FOLK, FRIENDS, friendTeam, LAVA_FOLK, lavaTeam, magmawBuilder, NORSE_FOLK, norseTeam, frostbeardBuilder, leaderTeam, apprenticeTeam, leaderReward, kidTeam, championQueue, folkTeam, elfOutfit, leaderLevel } from './npcs.js';

const OUTFITS = [
  { jacket: 0x8a4fd8, jacketD: 0x6a36a8, pants: 0x2e3440, hat: 0x2e3440, hatD: 0x8a4fd8, style: 'beanie', hair: 0x2a1a10, skin: 0xe8b890, scarf: 0xffd24a },
  { jacket: 0xe07a2a, jacketD: 0xb85e18, pants: 0x3a4a5e, hat: 0x3a7ac8, hatD: 0x2a5a98, style: 'cap', hair: 0x8a5a2a, skin: 0xf2c8a0, scarf: 0x3a7ac8 },
  { jacket: 0x3a9a5a, jacketD: 0x2a7a42, pants: 0x4a3a2a, hat: 0xc8a06a, hatD: 0x9a7448, style: 'explorer', hair: 0x1a1a1a, skin: 0xc8946a, scarf: 0xe8e0c8 },
  { jacket: 0xd84a6a, jacketD: 0xa83250, pants: 0x2a2a3a, hat: 0xffffff, hatD: 0xd84a6a, style: 'beanie', hair: 0xd8b060, skin: 0xf6d2b0, scarf: 0xffffff },
  { jacket: 0x2a6ac8, jacketD: 0x1a4a98, pants: 0x5a5a62, hat: 0xffd24a, hatD: 0xe0a020, style: 'cap', hair: 0x3a2a1a, skin: 0x9a6a48, scarf: 0xffd24a },
  { jacket: 0x5a5a6a, jacketD: 0x3a3a48, pants: 0x2a2a30, hat: 0x7a2a2a, hatD: 0x5a1a1a, style: 'explorer', hair: 0x6a4a2a, skin: 0xf0c098, scarf: 0x7a2a2a },
];
const LINES = {
  greet: ['Hey! Your Voxlings look strong. Battle me!', 'A new Ranger? Let me test your team!', "I've been training all day. Ready?", 'Stop right there — battle time!', "Let's see what your partner can do!"],
  win: ['Wow… you are the real deal. Take these!', 'Amazing teamwork! You earned this.', "I'll train harder. Here, take a reward!", 'What a battle! Keep exploring the isle!'],
  after: ['That was a great battle. Good luck out there!', 'My team is still resting. Come back to chat any time!', 'Have you found the Supply Crates near the ruins?', 'I heard a legendary Voxling lives on the snowy peaks…'],
};
export const pickLine = (k, seed) => LINES[k][Math.abs(seed) % LINES[k].length];

export function rangerTeam(r, world) {
  const rng = mulberry32(r.seed);
  const dist = Math.hypot(r.x - world.camp.x, r.z - world.camp.z);
  const base = clamp(Math.round(3 + dist / 19), 3, 36);
  const n = dist < 45 ? 2 : dist < 110 ? 3 : 4;
  const pool = SPECIES.filter((sp) => !sp.legendary && !sp.evoFrom && !sp.railOnly && (!sp.xmasOnly || world.xmas) && (world.dracula ? !!(sp.vspawn && sp.vspawn.length) && (sp.rarity || 1) < 4 : world.dino ? !!(sp.dspawn && sp.dspawn.length) && (sp.rarity || 1) < 4 : !sp.dinoOnly && !sp.v14 && !sp.draculaOnly));
  const team = [];
  for (let i = 0; i < n; i++) { const sp = pool[Math.floor(rng() * pool.length)]; team.push({ species: sp.id, level: clamp(base + Math.floor(rng() * 3) - 1 + (i === n - 1 ? 1 : 0), 2, 40), radiant: rng() < 0.04 }); }
  return { team, level: base, reward: { orb: 3 + n, berry: 2, prism: dist > 70 ? 1 : 0, cobalt: 1 + Math.floor(rng() * 2), sunstone: dist > 100 ? 1 : 0, tonic: n >= 3 ? 1 : 0 } };
}

// Any human trainer on the island: Rangers, gym leaders and apprentices, the champion family, Christmas folk.
class NPC {
  constructor(g, d, defeated) {
    this.g = g; this.d = d; this.id = d.id; this.kind = d.kind || 'ranger'; this.type = d.type || null; this.defeated = defeated;
    this.name = d.display || 'Ranger ' + d.name; this.short = d.name; this.label = d.label || String(d.name).split(' ')[0]; this.lines = d.lines || null; this.arena = d.arena || null;
    let o = d.outfit ? Object.assign({}, d.outfit) : Object.assign({}, OUTFITS[d.id % OUTFITS.length]);
    if (!d.outfit && g.world.xmas && d.id % 2 === 0) o.style = 'santa';
    this.mat = makeCreatureMaterial();
    const key = d.modelKey || ('ranger' + (d.id % OUTFITS.length) + (o.style === 'santa' ? 's' : ''));
    const inst = instantiate(key, d.builder || humanBuilder(o), this.mat);
    this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.face = new Face(inst.parts); this.scale = 0.93 * (d.scale || 1); this.root.scale.setScalar(this.scale);
    this.pos = this.root.position; this.pos.set(d.x, d.y, d.z); this.home = this.pos.clone();
    this.yaw = d.yaw ?? mulberry32(d.seed)() * Math.PI * 2; this.homeYaw = this.yaw; this.root.rotation.y = this.yaw; this.t = rand(0, 10); this.waveT = 0; this.greeted = false;
    this.refreshTeam();
    g.scene.add(this.root);
  }
  get height() { return (this.d.h || 1.8) * (this.d.scale || 1); }
  get badges() { return this.g.badges ? this.g.badges.size : 0; }
  refreshTeam() {
    const g = this.g, d = this.d, b = this.badges, xmas = g.world.xmas;
    if (this.kind === 'ranger') { const T = rangerTeam(d, g.world); this.team = T.team.map((m) => Object.assign(m, { species: formForLevel(m.species, m.level) })); this.level = T.level; this.reward = T.reward; return; }
    if (this.kind === 'folk') { this.team = (d.battle ? folkBattle(d.battle, b) : []).map((m) => Object.assign(m, { species: formForLevel(m.species, m.level) })); this.level = this.team.length ? Math.round(this.team.reduce((s, m) => s + m.level, 0) / this.team.length) : 0; this.reward = { orb: 3, berry: 2, covrigi: 2 }; return; }
    if (this.kind === 'friend') { this.team = friendTeam(d.key, b); this.reward = Object.assign({}, FRIENDS[d.key].reward); if (b >= 4) this.reward.prism = 1; }
    if (this.kind === 'leader') { this.team = leaderTeam(this.type, b, xmas, g.world.dino); this.reward = leaderReward(b); }
    else if (this.kind === 'friend') { /* set above */ }
    else if (this.kind === 'knight') { this.team = lavaTeam('knight', d.k, b); this.reward = { orb: 5, power_potion: 1, ruby: 1, berry: 2 }; }
    else if (this.kind === 'magmaw') { this.team = lavaTeam('magmaw', 0, b); this.reward = { prism: 4, evo_crystal: 1, golden_revive: 2, ruby: 3, star_snack: 2, orb: 10, hero_medal: 1 }; }
    else if (this.kind === 'warden') { this.team = norseTeam('warden', d.k, b); this.reward = { orb: 5, guard_potion: 1, honey_cake: 1, berry: 2 }; }
    else if (this.kind === 'frostbeard') { this.team = norseTeam('frostbeard', 0, b); this.reward = { prism: 4, evo_crystal: 1, golden_revive: 2, golden_apple: 2, star_snack: 2, orb: 10, rune_medal: 1 }; }
    else if (this.kind === 'chief') { this.team = norseTeam('chief', 0, b); this.reward = { prism: 2, tonic: 2, honey_cake: 2, orb: 6 }; }
    else if (this.kind === 'god') { this.team = godTeam(d.key, b); const gift = GODS[d.key].gift; this.reward = d.key === 'zeus' ? { thunderbolt: 1, laurel: 1, prism: 4, golden_apple: 2, star_snack: 2, orb: 10 } : { [gift]: this.defeated ? 0 : 1, prism: 2, golden_apple: 1, orb: 6 }; }
    else if (this.kind === 'egod') { this.team = egodTeam(d.key, b); const gift = EGODS[d.key].gift; this.reward = d.key === 'ra' ? { sun_disc: this.defeated ? 0 : 1, pharaoh_crown: this.defeated ? 0 : 1, prism: 4, golden_apple: 2, star_snack: 2, gold_bar: 2, orb: 10 } : { [gift]: this.defeated ? 0 : 1, prism: 2, golden_scarab: 2, orb: 6 }; }
    else if (this.kind === 'queen') { this.team = egyptTeam('queen', 0, b); this.reward = { prism: 2, tonic: 2, dates: 3, orb: 6 }; }
    else if (this.kind === 'explorer') { this.team = egyptTeam('explorer', 0, b); this.reward = { orb: 5, health_potion: 2, golden_scarab: 1, berry: 2 }; }
    else if (this.kind === 'captain') { this.team = beachTeam(b).map((m) => Object.assign(m, { species: formForLevel(m.species, m.level) })); this.reward = { orb: 6, prism: 1, cooked_fish: 3, tropical_fish: 1 }; }
    else if (this.kind === 'digby') { this.team = dinoTeam('digby', b); this.reward = { orb: 5, prism: 1, health_potion: 2, amber: 2 }; }
    else if (this.kind === 'granny') { this.team = dinoTeam('granny', b); this.reward = { orb: 5, prism: 1, hot_cocoa: 3, berry: 2 }; }
    else if (this.kind === 'ekid') { this.team = egyptTeam('kid', d.k, b); this.reward = this.defeated ? { orb: 2 } : { orb: 4, dates: 2, berry: 2 }; }
    else if (this.kind === 'vkid') { this.team = norseTeam('kid', d.k, b); this.reward = this.defeated ? { orb: 2 } : { orb: 4, berry: 2, honey_cake: 1 }; }
    else if (this.kind === 'apprentice') { this.team = apprenticeTeam(this.type, b, xmas, g.world.dino); this.reward = { orb: 3, berry: 2, cobalt: 1 }; }
    else if (this.kind === 'kid') { this.team = kidTeam(d.who, b, xmas); this.reward = this.defeated ? { orb: 2 } : { orb: 4, berry: 3, tonic: 1 }; }
    else if (this.kind === 'tata') { this.team = championQueue(xmas); this.reward = { prism: 5, tonic: 3, revive: 3, orb: 10, sunstone: 2 }; }
    else if (this.kind === 'santa') { this.team = folkTeam('santa', b); this.reward = { prism: 2, tonic: 2, revive: 1, orb: 6 }; }
    else if (this.kind === 'goblin') { this.team = folkTeam('goblin', b); this.reward = { prism: 2, tonic: 2, revive: 2, sunstone: 2, crystal: 2, orb: 6 }; }
    else { this.team = folkTeam('elf', b); this.reward = { orb: 4, berry: 2, lure: 1 }; }
    // trainers' Voxlings evolve once they are strong enough
    this.team = this.team.map((m) => Object.assign({}, m, { species: formForLevel(m.species, m.level) }));
    this.level = Math.round(this.team.reduce((s, m) => s + m.level, 0) / this.team.length);
  }
  line(k) {
    if (this.lines && this.lines[k]) return String(this.lines[k]).replace(/\{name\}/g, this.g.heroName || ({ ted: 'champ', harriet: 'sweetheart' })[this.d.key] || 'cousin');
    return pickLine(k === 'ready' ? 'greet' : k, this.d.seed || this.id);
  }
  // the championship needs every gym badge
  get egodsLeft() { return this.g.rangers ? this.g.rangers.list.filter((k) => k.kind === 'egod' && k.d.key !== 'ra' && !k.defeated).length : 0; }
  get locked() { if (this.kind === 'egod' && this.d.key === 'ra') return this.egodsLeft > 0; if (this.kind === 'magmaw') return this.knightsLeft > 0; if (this.kind === 'frostbeard') return this.wardensLeft > 0; if (this.kind === 'god' && this.d.key === 'zeus') return this.godsLeft > 0; return this.kind === 'tata' && this.badges < this.g.world.gyms.length; }
  get knightsLeft() { return this.g.rangers ? this.g.rangers.list.filter((k) => k.kind === 'knight' && !k.defeated).length : 0; }
  get godsLeft() { return this.g.rangers ? this.g.rangers.list.filter((k) => k.kind === 'god' && k.d.key !== 'zeus' && !k.defeated).length : 0; }
  get wardensLeft() { return this.g.rangers ? this.g.rangers.list.filter((k) => k.kind === 'warden' && !k.defeated).length : 0; }
  get boss() { return this.kind === 'magmaw' || this.kind === 'frostbeard' || this.kind === 'god' || this.kind === 'egod'; }
  get canBattle() { if (this.kind === 'folk') return !!this.d.battle && this.beatDay !== this.g.dayCount; if (this.kind === 'friend') return !this.d.noBattle && this.beatDay !== this.g.dayCount; return this.kind === 'kid' || this.kind === 'vkid' || this.kind === 'ekid' || (!this.defeated && !this.locked); }
  update(dt) {
    const g = this.g, P = g.player.pos; this.t += dt; if (g.people && g.people.has(this)) { this.dist = 99; return; } /* running, flying or gone: war/people.js moves them */
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz); this.dist = d;
    const cam = g.camera.position; const cd = Math.hypot(cam.x - this.pos.x, cam.z - this.pos.z);
    this.root.visible = cd < Math.max(70, (g.terrain ? g.terrain.renderDist : 140) * 0.7) || g.state === 'battle';
    if (!this.root.visible) return;
    if (g.state === 'battle' && g.battle.ranger === this) { /* battle controls facing */ }
    else if (d < 14) { const want = Math.atan2(dx, dz); this.yaw += angleDiff(this.yaw, want) * Math.min(1, dt * 4); }
    else this.yaw += angleDiff(this.yaw, this.homeYaw + Math.sin(this.t * 0.2) * 0.4) * Math.min(1, dt * 1.5);
    this.root.rotation.y = this.yaw;
    // breathing, shifting weight, looking you in the eye when you come close
    const p = this.parts; const br = Math.sin(this.t * 2) * 0.02, near = d < 14, to = near ? clamp(angleDiff(this.yaw, Math.atan2(dx, dz)), -0.8, 0.8) : Math.sin(this.t * 0.31 + this.id) * 0.5; this.shiftK = Math.sin(this.t * 0.55 + this.id * 1.7);
    p.torso.position.y = p.torso.userData.base.y + br; p.torso.rotation.z = this.shiftK * 0.025; p.torso.rotation.y = Math.sin(this.t * 0.4 + this.id) * 0.05; p.head.rotation.x = near ? clamp((this.pos.y - P.y) * 0.12, -0.4, 0.4) - 0.04 : Math.sin(this.t * 0.5) * 0.08; p.head.rotation.y = damp(p.head.rotation.y, to, 5, dt); p.head.rotation.z = near ? Math.sin(this.t * 0.9 + this.id) * 0.05 : 0; if (p.armL) { p.armL.rotation.z = -0.05 - Math.abs(br); p.armL.rotation.x = Math.sin(this.t * 1.1) * 0.06; }
    this.face.update(dt, { look: near ? clamp(to * 2, -1, 1) : undefined, talk: this.waveT > 0 || (g.state === 'battle' && g.battle.ranger === this && g.battle.talking) ? 1 : 0, happy: this.happyT > 0 }); if (this.happyT > 0) this.happyT -= dt;
    if ((this.kind === 'kid' || this.kind === 'vkid' || this.kind === 'ekid') && d > 6) p.torso.position.y += Math.max(0, Math.sin(this.t * 5 + this.id)) * 0.05; // little bounces
    if (this.kind === 'folk' && !this.greeted && d < 9 && g.state === 'play') { this.greeted = true; this.waveT = 2; }
    if (!(g.game && g.game()) && !this.greeted && d < 9 && g.state === 'play' && !(g.world.dracula && g.folk && g.folk.t < 16) && !(g.riding && g.riding.isRide) && (this.canBattle || this.d.noBattle || this.kind === 'santa' || this.kind === 'chief' || this.kind === 'queen' || this.kind === 'tata' || this.boss)) {
      this.greeted = true; this.waveT = 2.2; g.ui.toast(`${this.name}: “${this.line((this.kind === 'tata' || this.boss) && !this.locked && !this.defeated ? 'ready' : this.defeated && this.boss ? 'after' : 'greet')}”`, 'bonus'); g.audio.sfx('notice');
    }
    if (this.d.key === 'smelly') { this.stinkT = (this.stinkT || 0) - dt; if (this.stinkT < 0 && cd < 40) { this.stinkT = rand(0.5, 1.1); this.g.vfx.burst('smoke', new THREE.Vector3(this.pos.x + rand(-0.4, 0.4), this.pos.y + rand(0.3, 1.2), this.pos.z + rand(-0.4, 0.4)), 1, { color: [0.55, 0.78, 0.22] }); } }
    if (this.waveT > 0) { this.waveT -= dt; p.armR.rotation.z = 2.6 + Math.sin(this.t * 12) * 0.35; p.armR.rotation.x = 0; }
    else { p.armR.rotation.z *= 0.85; p.armR.rotation.x = Math.sin(this.t * 1.3) * 0.05; }
    if (g.state !== 'battle') { this.mesh.visible = Math.hypot(cam.x - this.pos.x, cam.y - this.pos.y - 1, cam.z - this.pos.z) > 0.9; } else this.mesh.visible = true;
  }
  moveTo(s, yaw) { this.pos.set(s.x, s.y, s.z); if (yaw !== undefined) this.yaw = yaw; }
  goHome() { this.pos.copy(this.home); this.yaw = this.homeYaw; }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}

// Decorative animals (Santa's reindeer team): a species model that idles in place.
class Prop {
  constructor(g, spId, s, yaw) {
    const sp = SPECIES_BY_ID[spId]; this.g = g; this.mat = makeCreatureMaterial();
    const inst = instantiate(sp.id, sp.build, this.mat); this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh;
    this.root.scale.setScalar(sp.size || 1); this.root.position.set(s.x, s.y, s.z); this.root.rotation.y = yaw; this.t = rand(0, 20);
    this.root.userData.base = this.root.scale.x; g.scene.add(this.root);
  }
  update(dt) {
    this.t += dt; const cam = this.g.camera.position; this.root.visible = Math.hypot(cam.x - this.root.position.x, cam.z - this.root.position.z) < 90;
    if (!this.root.visible) return; const h = this.parts.head; if (h) { h.rotation.x = Math.max(0, Math.sin(this.t * 0.35)) * 0.5; h.rotation.y = Math.sin(this.t * 0.21) * 0.25; }
    const tl = this.parts.tail; if (tl) tl.rotation.y = Math.sin(this.t * 6) * 0.3;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}

export class Rangers {
  constructor(g) { this.g = g; this.list = []; this.props = []; }
  build(defeated = new Set()) {
    for (const r of this.list) r.dispose(); for (const p of this.props) p.dispose(); this.list = []; this.props = [];
    const w = this.g.world; const badges = this.g.badges || new Set();
    for (const d of w.rangers) this.list.push(new NPC(this.g, d, defeated.has(d.id)));
    for (const A of w.gyms) {
      const G = GYMS[A.type], k = GYM_ORDER.indexOf(A.type);
      const lid = 100 + k; this.list.push(new NPC(this.g, { id: lid, kind: 'leader', type: A.type, name: G.leader, display: `Gym Leader ${G.leader}`, x: A.leader.x, y: A.leader.y, z: A.leader.z, yaw: A.yaw, seed: lid * 31, outfit: G.outfit, modelKey: 'leader_' + A.type, lines: G.lines, arena: A }, defeated.has(lid) || badges.has(A.type)));
      const aid = 120 + k; this.list.push(new NPC(this.g, { id: aid, kind: 'apprentice', type: A.type, name: G.apprentice, display: `Apprentice ${G.apprentice}`, x: A.apprentice.x, y: A.apprentice.y, z: A.apprentice.z, yaw: A.yaw + Math.PI * 0.75, seed: aid * 17, outfit: Object.assign({}, OUTFITS[k % OUTFITS.length], { jacket: G.outfit.cape, jacketD: G.outfit.capeD, scarf: G.outfit.pin }), modelKey: 'appr_' + A.type, lines: { greet: `You want to face ${G.leader}? You will have to get past me first!`, win: `You are ready for ${G.leader}. Good luck!`, after: `${G.leader} is waiting at the back of the gym.` } }, defeated.has(aid)));
    }
    const A = w.grand;
    if (A) {
      const F = FAMILY;
      this.list.push(new NPC(this.g, { id: 300, kind: 'tata', name: 'Tata', display: 'Champion Tata', x: A.leader.x, y: A.leader.y, z: A.leader.z, yaw: A.yaw, seed: 300, outfit: F.tata.outfit, scale: F.tata.scale, modelKey: 'fam_tata', lines: F.tata.lines, arena: A }, defeated.has(300)));
      this.list.push(new NPC(this.g, { id: 301, kind: 'kid', who: 'jesse', name: 'Jesse', display: 'Trainer Jesse', x: A.kids[0].x, y: A.kids[0].y, z: A.kids[0].z, yaw: A.yaw + Math.PI, seed: 301, outfit: F.jesse.outfit, scale: F.jesse.scale, modelKey: 'fam_jesse', lines: F.jesse.lines, arena: A }, defeated.has(301)));
      this.list.push(new NPC(this.g, { id: 302, kind: 'kid', who: 'elea', name: 'Elea', display: 'Trainer Elea', x: A.kids[1].x, y: A.kids[1].y, z: A.kids[1].z, yaw: A.yaw + Math.PI, seed: 302, outfit: F.elea.outfit, scale: F.elea.scale, modelKey: 'fam_elea', lines: F.elea.lines, arena: A }, defeated.has(302)));
    }
    const V = w.village;
    if (V) {
      const X = XMAS_FOLK;
      this.list.push(new NPC(this.g, { id: 400, kind: 'santa', name: 'Santa', display: 'Santa', x: V.santa.x, y: V.santa.y, z: V.santa.z, yaw: V.santaYaw, seed: 400, outfit: X.santa.outfit, scale: X.santa.scale, modelKey: 'santa', lines: X.santa.lines }, defeated.has(400)));
      V.elves.forEach((s, i) => this.list.push(new NPC(this.g, { id: 401 + i, kind: 'elf', name: X.elves[i].name, display: `Elf ${X.elves[i].name}`, x: s.x, y: this.g.world.floorBelow(s.x, s.y + 3, s.z, 8) || s.y, z: s.z, yaw: V.santaYaw + i * 2, seed: 401 + i, outfit: elfOutfit(i), scale: 0.66, modelKey: 'elf' + i, lines: X.elfLines }, defeated.has(401 + i))));
      V.reindeer.forEach((s, i) => this.props.push(new Prop(this.g, 'jinglehoof', s, V.santaYaw)));
    }
    const days = this.g.friendDays || {};
    for (const f of w.friends || []) { const F = FRIENDS[f.key]; if (!F) continue; const n = new NPC(this.g, { id: F.id, kind: 'friend', key: f.key, name: F.name, display: F.name, label: F.label, x: f.x, y: f.y, z: f.z, seed: F.id * 13, outfit: F.outfit, scale: F.scale, modelKey: 'friend_' + f.key, lines: F.lines }, false); n.beatDay = days[F.id] ?? -1; this.list.push(n); }
    // Uncle Ted and Auntie Harriet live at the camp on every island (they only stand there: no world blocks change)
    const C = w.camp;
    if (C) for (const [key, dx, dz] of [['ted', -6.5, 1.5], ['harriet', 1.5, -6.5]]) {
      const F = FRIENDS[key]; const x = C.x + dx, z = C.z + dz; const fy = w.floorBelow(x, C.y + 4, z, 14);
      const n = new NPC(this.g, { id: F.id, kind: 'friend', key, name: F.name, display: F.name, label: F.label, x, y: fy > 0 ? fy : C.y, z, yaw: Math.atan2(C.x + 0.5 - x, C.z + 0.5 - z), seed: F.id * 13, outfit: F.outfit, scale: F.scale, modelKey: 'friend_' + key, lines: F.lines, noBattle: !!F.noBattle }, false);
      n.beatDay = days[F.id] ?? -1; this.list.push(n);
    }
    const F = w.fortress;
    if (F) {
      this.list.push(new NPC(this.g, { id: 600, kind: 'magmaw', name: 'Lord Magmaw', display: 'Lord Magmaw', x: F.leader.x, y: F.leader.y, z: F.leader.z, yaw: F.yaw, seed: 600, builder: magmawBuilder, h: 2.25, scale: 1.4, modelKey: 'magmaw', lines: LAVA_FOLK.magmaw.lines, arena: F }, defeated.has(600)));
      F.knights.forEach((p, k) => { const K = LAVA_FOLK.knights[k]; this.list.push(new NPC(this.g, { id: 601 + k, kind: 'knight', k, name: K.name, display: `Ember Knight ${K.name}`, x: p.x, y: p.y, z: p.z, yaw: F.yaw + (k < 2 ? Math.PI : 0.4), seed: 601 + k, outfit: K.outfit, scale: 1.02, modelKey: 'knight' + k, lines: LAVA_FOLK.knightLines, arena: F }, defeated.has(601 + k))); });
    }
    const SH = w.skyHall, T = w.worldTree, NV = w.norseVillage, NF = NORSE_FOLK;
    const snap = (x, y, z) => { const f = this.g.world.floorBelow(x, y + 3, z, 10); return f > 0 ? f : y; };
    if (SH) this.list.push(new NPC(this.g, { id: 700, kind: 'frostbeard', name: 'King Frostbeard', display: 'King Frostbeard', x: SH.leader.x, y: SH.leader.y, z: SH.leader.z, yaw: SH.yaw, seed: 700, builder: frostbeardBuilder, h: 2.4, scale: 1.55, modelKey: 'frostbeard', lines: NF.frostbeard.lines, arena: SH }, defeated.has(700)));
    if (T) {
      const da = T.doorA, side = [Math.cos(da + Math.PI / 2), Math.sin(da + Math.PI / 2)];
      const spots = [NV && NV.warden, { x: T.door.x + Math.cos(da) * 2.5 + side[0] * 3, y: T.y, z: T.door.z + Math.sin(da) * 2.5 + side[1] * 3, yaw: da }, { x: T.deck.x, y: T.deck.y, z: T.deck.z, yaw: Math.atan2(T.dir[0], T.dir[1]) + Math.PI }];
      NF.wardens.forEach((K, k) => { const p = spots[k]; if (!p) return; this.list.push(new NPC(this.g, { id: 701 + k, kind: 'warden', k, name: K.name, display: `Rune Warden ${K.name}`, x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: p.yaw ?? (NV ? NV.yaw + Math.PI : 0), seed: 701 + k, outfit: K.outfit, scale: 1.02, modelKey: 'warden' + k, lines: NF.wardenLines }, defeated.has(701 + k))); });
    }
    if (NV) {
      this.list.push(new NPC(this.g, { id: 710, kind: 'chief', name: 'Chief Sigrun', display: 'Chief Sigrun', x: NV.chief.x, y: snap(NV.chief.x, NV.chief.y, NV.chief.z), z: NV.chief.z, yaw: NV.yaw, seed: 710, outfit: NF.chief.outfit, scale: NF.chief.scale, modelKey: 'chief_sigrun', lines: NF.chief.lines }, defeated.has(710)));
      NF.kids.forEach((K, k) => { const p = NV.kids[k]; this.list.push(new NPC(this.g, { id: 711 + k, kind: 'vkid', k, name: K.name, display: K.name, x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: NV.yaw + (k ? 2.2 : -2.2), seed: 711 + k, outfit: K.outfit, scale: K.scale, modelKey: 'vkid' + k, lines: NF.kidLines }, defeated.has(711 + k))); });
    }
    const O = w.olympus;
    if (O) for (const key of ['hermes', 'athena', 'poseidon', 'zeus']) { const Gd = GODS[key]; const p = O.gods[key]; this.list.push(new NPC(this.g, { id: Gd.id, kind: 'god', key, name: Gd.name, display: Gd.title, x: p.x, y: p.y, z: p.z, yaw: p.yaw, seed: Gd.id, outfit: Gd.outfit, scale: Gd.scale, modelKey: 'god_' + key, lines: Gd.lines }, defeated.has(Gd.id))); }
    const TP = w.temple;
    if (TP) for (const key of ['anubis', 'bastet', 'thoth', 'ra']) { const Gd = EGODS[key]; const p = TP.gods[key]; this.list.push(new NPC(this.g, { id: Gd.id, kind: 'egod', key, name: Gd.name, display: Gd.title, x: p.x, y: p.y, z: p.z, yaw: p.yaw, seed: Gd.id, outfit: Gd.outfit, scale: Gd.scale, modelKey: 'egod_' + key, lines: Gd.lines, h: key === 'ra' ? 2.5 : 2.1 }, defeated.has(Gd.id))); }
    const EV = w.egyptVillage, EF = EGYPT_FOLK;
    if (EV) {
      this.list.push(new NPC(this.g, { id: 770, kind: 'queen', name: EF.queen.name, display: EF.queen.name, x: EV.queen.x, y: snap(EV.queen.x, EV.queen.y, EV.queen.z), z: EV.queen.z, yaw: EV.yaw, seed: 770, outfit: EF.queen.outfit, scale: EF.queen.scale, modelKey: 'queen_nefera', lines: EF.queen.lines }, defeated.has(770)));
      EF.kids.forEach((K, k) => { const p = EV.kids[k]; this.list.push(new NPC(this.g, { id: 771 + k, kind: 'ekid', k, name: K.name, display: K.name, x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: EV.yaw + (k ? 2.2 : -2.2), seed: 771 + k, outfit: K.outfit, scale: K.scale, modelKey: 'ekid' + k, lines: EF.kidLines }, defeated.has(771 + k))); });
    }
    const PY = w.pyramid;
    if (PY) { const p = PY.explorer; this.list.push(new NPC(this.g, { id: 775, kind: 'explorer', name: 'Amira', display: EF.explorer.name, x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: PY.yaw, seed: 775, outfit: EF.explorer.outfit, scale: EF.explorer.scale, modelKey: 'explorer_amira', lines: EF.explorer.lines }, defeated.has(775))); }
    const BC = w.beach, BF = BEACH_FOLK.captain;
    if (BC) { const p = BC.captain; this.list.push(new NPC(this.g, { id: BF.id, kind: 'captain', name: 'Marina', display: BF.name, x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: p.yaw, seed: BF.id, outfit: BF.outfit, scale: BF.scale, modelKey: 'captain_marina', lines: BF.lines }, defeated.has(BF.id))); }
    const DS = w.digSite, IV = w.iglooVillage, DF = DINO_FOLK;
    if (DS && DS.digby) { const p = DS.digby; this.list.push(new NPC(this.g, { id: DF.digby.id, kind: 'digby', name: 'Digby', display: DF.digby.name, label: 'Digby', x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: DS.yaw, seed: DF.digby.id, outfit: DF.digby.outfit, scale: DF.digby.scale, modelKey: 'dino_digby', lines: DF.digby.lines }, defeated.has(DF.digby.id))); }
    if (IV && IV.granny) { const p = IV.granny; this.list.push(new NPC(this.g, { id: DF.granny.id, kind: 'granny', name: 'Granny Tundra', display: DF.granny.name, label: 'Granny', x: p.x, y: snap(p.x, p.y, p.z), z: p.z, yaw: IV.yaw, seed: DF.granny.id, outfit: DF.granny.outfit, scale: DF.granny.scale, modelKey: 'dino_granny', lines: DF.granny.lines }, defeated.has(DF.granny.id))); }
    this.list.push(...folkPeople(this.g, NPC));
    const Gb = w.goblin;
    if (Gb) this.list.push(new NPC(this.g, { id: 410, kind: 'goblin', name: 'Frostnip', display: 'Frostnip the Snow Goblin', x: Gb.goblin.x, y: Gb.goblin.y, z: Gb.goblin.z, yaw: Gb.yaw, seed: 410, outfit: XMAS_FOLK.goblin.outfit, scale: XMAS_FOLK.goblin.scale, modelKey: 'goblin', lines: XMAS_FOLK.goblin.lines }, defeated.has(410)));
  }
  update(dt) { for (const r of this.list) r.update(dt); for (const p of this.props) p.update(dt); }
  get friends() { return this.list.filter((r) => r.kind === 'friend'); }
  near(pos, maxD) { let best = null, bd = maxD; for (const r of this.list) { if (this.g.people && this.g.people.has(r)) continue; const d = Math.hypot(r.pos.x - pos.x, r.pos.z - pos.z); if (d < bd && Math.abs(r.pos.y - pos.y) < 4) { bd = d; best = r; } } return best; }
  byId(id) { return this.list.find((r) => r.id === id); }
  get defeatedIds() { return this.list.filter((r) => r.defeated).map((r) => r.id); }
}
export { leaderLevel };
