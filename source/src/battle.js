import * as THREE from 'three';
import { icon } from './icons.js';
import { SPECIES_BY_ID, MOVES, TYPES, ABILITIES, effectiveness, statsFor, monStats, movesAt } from './creatures/species.js';
import { rand, clamp, wait, anim, damp, easeInOut, easeOutCubic } from './util.js';
import { exitLock, requestLock, hit, input } from './input.js';
import { typeDot } from './ui.js';
import { itemIcon } from './textures.js';
import { SEA } from './world.js';
import { pickLine } from './rangers.js';

const $ = (id) => document.getElementById(id);
const UP = new THREE.Vector3(0, 1, 0);
const STAGE = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
const STAT_NAME = { atk: 'Attack', def: 'Defense', spd: 'Speed', acc: 'Accuracy', eva: 'Evasion' };
const STATUS_WORD = { burn: 'burned', chill: 'chilled', stun: 'held fast' };
// battle items: key -> [name, short description]
export const BATTLE_ITEMS = {
  berry: ['Glowberry', 'Heals 50%'], tonic: ['Glow Tonic', 'Fully heals'], team_tonic: ['Team Tonic', 'Heals the whole team'],
  cure: ['Cure Drop', 'Cures burns, chills and lowered stats'], power_potion: ['Power Potion', 'Attack ▲▲'], guard_potion: ['Guard Potion', 'Defense ▲▲'],
  swift_potion: ['Swift Potion', 'Speed ▲▲'], revive: ['Revive Seed', 'Revives with half HP'], golden_revive: ['Golden Revive', 'Revives with full HP'],
  cat_potion: ['Cat Summon Potion', 'Maisie & Dora help you fight!'], restore_potion: ['Restore Potion', 'Makes a hurt Voxling all better'],
};
const TYPE_FX = { ember: 'ember', tide: 'water', bloom: 'leaf', volt: 'spark', stone: 'rock', frost: 'ice', gale: 'wind', shade: 'shade', lumen: 'light', neutral: 'sparkle' };
const TYPE_COL = { ember: [3, 1.1, 0.25], tide: [0.4, 1.4, 3], bloom: [0.6, 2.4, 0.5], volt: [3, 2.6, 0.6], stone: [1.2, 1, 0.8], frost: [1.4, 2.6, 3.2], gale: [1.4, 2.8, 2.4], shade: [1.6, 0.6, 3], lumen: [3, 2, 3], neutral: [2, 2, 2] };

function glowMat(c, opacity = 1) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]), transparent: opacity < 1, opacity, depthWrite: opacity >= 1, blending: opacity < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: true }); }

export class Battle {
  constructor(g) {
    this.g = g; this.available = true; this.active = false; this.busy = false; this.t = 0; this.shake = 0;
    this.focus = new THREE.Vector3(); this.camPos = new THREE.Vector3(); this.temp = []; this.dispHp = { ally: 1, foe: 1 }; this.turnN = 0;
  }
  // ------------------------------------------------------------------ setup
  makeAlly(mon) {
    const sp = SPECIES_BY_ID[mon.species]; const st = monStats(mon);
    return { side: 'ally', mon, sp, name: sp.name, level: mon.level, hp: mon.hp, maxHp: st.hp, atk: st.atk, def: st.def, spd: st.spd, moves: mon.moves.slice(), st: { atk: 0, def: 0, spd: 0, acc: 0, eva: 0 }, status: null, statusT: 0, ent: null, radiant: mon.radiant, ab: sp.ability };
  }
  makeFoe(c) {
    const st = statsFor(c.sp, c.level);
    return { side: 'foe', c, sp: c.sp, name: c.sp.name, level: c.level, hp: c.hp, maxHp: c.maxHp, atk: st.atk, def: st.def, spd: st.spd, moves: movesAt(c.sp, c.level), st: { atk: 0, def: 0, spd: 0, acc: 0, eva: 0 }, status: null, statusT: 0, ent: c, radiant: c.radiant, ab: c.sp.ability };
  }
  placeEnt(ent, pos) {
    const sp = ent.sp; const p = pos.clone();
    if (sp.habitat === 'air') p.y += sp.hover * 0.6; if (sp.habitat === 'water') p.y = Math.max(p.y, SEA + 0.6);
    ent.pos.copy(p);
  }
  async startTrainer(ranger) {
    const g = this.g; if (this.active || !ranger.canBattle || g._evoBusy) return;
    if (!g.team.some((m) => m.hp > 0)) { g.ui.toast('Your team needs rest first', 'fail'); return; }
    ranger.refreshTeam(); this.ranger = ranger; this.foeQueue = ranger.team.map((m) => Object.assign({}, m)); this.curBy = this.foeQueue[0].by || null;
    const A = ranger.arena; let fp, dir;
    if (A && ranger.kind !== 'kid') {
      // gym battles happen on the arena floor: challenger at the gate end, leader's Voxling at the far end
      g.player.pos.set(A.playerSpot.x, A.playerSpot.y + 0.02, A.playerSpot.z); g.player.vel.set(0, 0, 0);
      fp = new THREE.Vector3(A.foeSpot.x, A.foeSpot.y, A.foeSpot.z); dir = new THREE.Vector3(A.playerSpot.x - fp.x, 0, A.playerSpot.z - fp.z).normalize();
      ranger.goHome(); ranger.yaw = Math.atan2(dir.x, dir.z);
    } else {
      const P = g.player.pos; const R = ranger.pos; dir = new THREE.Vector3(P.x - R.x, 0, P.z - R.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
      fp = R.clone().addScaledVector(dir, 2.2); const fy = g.world.floorBelow(fp.x, R.y + 2, fp.z, 6); fp.y = fy > 0 ? fy : R.y;
      ranger.yaw = Math.atan2(dir.x, dir.z);
    }
    this.rangerSpot = fp.clone();
    if (ranger.onStart) ranger.onStart();
    const first = this.foeQueue.shift();
    const c = g.spawner.spawnAt(first.species, fp.clone(), { wild: false, level: first.level, radiant: first.radiant }); c.busy = true; c.state = 'hold'; c.rangerMon = true;
    ranger.waveT = 1.5;
    const big = ranger.kind === 'leader' || ranger.kind === 'tata' || ranger.kind === 'goblin' || ranger.kind === 'magmaw' || ranger.kind === 'knight' || ranger.kind === 'frostbeard' || ranger.kind === 'warden' || ranger.kind === 'chief' || ranger.kind === 'god' || ranger.kind === 'egod' || ranger.kind === 'queen' || ranger.kind === 'explorer';
    return this.start(c, { ranger, music: big ? (ranger.kind === 'tata' || ranger.kind === 'magmaw' || ranger.kind === 'frostbeard' || (ranger.kind === 'god' && ranger.d.key === 'zeus') || (ranger.kind === 'egod' && ranger.d.key === 'ra') ? 'champion' : 'gym') : 'battle', firstBy: first.by });
  }
  async nextFoe() {
    const g = this.g; const next = this.foeQueue.shift(); const old = this.foe.c;
    if (next.by && next.by !== this.curBy) { await this.log(`${this.curBy} is out of Voxlings… ${next.by} steps up!`, 1300); this.curBy = next.by; if (this.ranger.onSwap) this.ranger.onSwap(next.by); }
    if (old.alive) g.spawner.remove(old);
    const c = g.spawner.spawnAt(next.species, this.rangerSpot.clone(), { wild: false, level: next.level, radiant: next.radiant }); c.busy = true; c.state = 'hold'; c.rangerMon = true;
    this.placeEnt(c, this.rangerSpot); c.heading = c.targetHeading = Math.atan2(this.ally.ent.pos.x - c.pos.x, this.ally.ent.pos.z - c.pos.z); c.root.rotation.y = c.heading;
    this.foe = this.makeFoe(c); this.dispHp.foe = 1; this.renderCards();
    const s0 = c.size; g.vfx.burst('success', c.center(new THREE.Vector3()), 22, { speed: 0.5 }); g.audio.sfx('absorb');
    await anim(0.35, (k) => c.root.scale.setScalar(s0 * (0.1 + 0.9 * easeOutCubic(k)))); c.root.scale.setScalar(s0); g.audio.cry(c.sp, 0.9);
    await this.log(`${next.by || this.ranger.name} sends out ${c.sp.name}!`, 900);
  }
  async start(wild, opts = {}) {
    if (this.g.armor && this.g.armor.flying) { this.g.armor.land(true); const P = this.g.player; const f = this.g.world.floorBelow(P.pos.x, P.pos.y + 0.5, P.pos.z, 40); if (f > 0) P.pos.y = f; P.vel.set(0, 0, 0); }
    const g = this.g;
    if (!opts.ranger) { this.ranger = null; this.foeQueue = []; }
    if (this.active || !wild || !wild.alive || (wild.busy && !opts.ranger) || g._evoBusy) return;
    const lead = g.team.find((m) => m.hp > 0); if (!lead) { g.ui.toast('Your team needs rest first', 'fail'); return; }
    if (g.drac && g.drac.fighting && g.drac.boss().pos.distanceTo(g.player.pos) < 32) { g.ui.toast('Not now! Count Dracula is waiting for you', 'fail'); return; } // (a battle would send every monster around away, him too)
    this.active = true; this.busy = true; this.turnN = 0; this.ended = false;
    g.state = 'battle'; g.suppressPause = true; exitLock();
    if (g.monsters) g.monsters.clearNear(g.player.pos, 30); if (g.combat) g.combat.stopFlame();
    wild.busy = true; wild.state = 'hold'; wild.noticed = true; wild.speed = 0; wild.alertT = 1.4;
    const fp = wild.pos.clone(); const P = g.player.pos;
    let dir = new THREE.Vector3(P.x - fp.x, 0, P.z - fp.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    const sep = 3.3 + wild.radius * 0.8; let allyPos = null;
    const baseY = wild.flying ? g.world.floorBelow(fp.x, fp.y, fp.z, 20) : fp.y;
    for (const da of [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
      const d = dir.clone().applyAxisAngle(UP, da); const p = fp.clone().addScaledVector(d, sep);
      const fy = g.world.floorBelow(p.x, (baseY > 0 ? baseY : fp.y) + 3, p.z, 8);
      if (fy < 0 || Math.abs(fy - (baseY > 0 ? baseY : fp.y)) > 2.5) continue;
      if (g.world.isSolid(Math.floor(p.x), fy + 1, Math.floor(p.z))) continue;
      allyPos = new THREE.Vector3(p.x, fy, p.z); dir = d; break;
    }
    if (!allyPos) { allyPos = fp.clone().addScaledVector(dir, sep); allyPos.y = Math.max(baseY, SEA + 0.4); }
    this.dir = dir; this.fp = fp; this.allyPos = allyPos;
    // player stands behind the ally
    const pp = allyPos.clone().addScaledVector(dir, 2.4); const pf = g.world.floorBelow(pp.x, allyPos.y + 3, pp.z, 8); pp.y = pf > 0 ? pf : allyPos.y;
    if (!g.player.colliding(pp.x, pp.y, pp.z)) g.player.pos.copy(pp);
    g.player.vel.set(0, 0, 0); g.player.yaw = Math.atan2(dir.x, dir.z); g.player.pitch = -0.15;
    this.foe = this.makeFoe(wild); this.ally = this.makeAlly(lead);
    this.dispHp.foe = this.foe.hp / this.foe.maxHp; this.dispHp.ally = this.ally.hp / this.ally.maxHp;
    this.startCam(); // (before anything is waited for: a frame may be drawn at any moment from here on)
    // ally entity
    await this.sendOut(lead, g.companion && g.companion.mon === lead ? g.companion : null, true);
    wild.targetHeading = wild.heading = Math.atan2(this.ally.ent.pos.x - wild.pos.x, this.ally.ent.pos.z - wild.pos.z);
    // ui & audio
    g.ui.show('hud', true); g.ui.show('battle-ui', true); $('prompt').innerHTML = ''; g.ui._pk = '';
    g.audio.setMode(opts.music || 'battle'); g.audio.sfx('battle'); g.audio.cry(wild.sp, 1);
    document.body.classList.add('in-battle');
    this.renderCards();
    this.catsHelping = !!(g.pets && g.pets.catsWith); this.petStop = false; this.linePets();
    if (this.ranger) { await this.log(this.ranger.kind === 'tata' ? 'Champion Tata, Jesse and Elea want to battle!' : this.ranger.kind === 'magmaw' ? 'LORD MAGMAW rises from his throne!' : this.ranger.kind === 'frostbeard' ? 'KING FROSTBEARD stomps down from his icy throne!' : this.ranger.kind === 'god' ? `${this.ranger.short.toUpperCase()} descends in a flash of light!` : this.ranger.kind === 'egod' ? `${this.ranger.short.toUpperCase()} rises in a shimmer of golden sand!` : `${this.ranger.name} wants to battle!`, 1000); await this.log(`${opts.firstBy || this.ranger.name} sends out ${wild.sp.name}!`, 900); }
    else await this.log(wild.sp.temperament === 'bold' ? `The legendary ${wild.sp.name} challenges you!` : `A wild ${wild.sp.name} (Lv ${wild.level}) wants to battle!`, 1100);
    this.busy = false; this.showMenu();
  }
  // ------------------------------------------------------------------ pets
  spotFor(i) { const g = this.g; const s = g.pets.battleSpots(this.allyPos, this.dir)[i]; const f = g.world.floorBelow(s.x, this.allyPos.y + 3, s.z, 8); s.y = f > 0 ? f : this.allyPos.y; return s; }
  linePets() {
    const g = this.g; if (!g.pets) return; const fp = this.fp;
    const put = (p, i) => { const s = this.spotFor(i); p.pos.copy(s); p.vy = 0; p.yaw = Math.atan2(fp.x - s.x, fp.z - s.z); p.root.rotation.y = p.yaw; p.sitT = 0; p.speed = 0; };
    const h = g.pets.hera; if (h.with) put(h, 2);
    if (this.catsHelping) g.pets.cats.forEach((c, i) => put(c, i));
    const dg = g.pets.dragon; if (dg && dg.with && dg.canFight() && (dg.mode === 'attack' || dg.mode === 'follow')) { dg.air = false; put(dg, 3); }
  }
  async runTo(p, to, dur) {
    const from = p.pos.clone(); p.lunge = true; p.yaw = Math.atan2(to.x - from.x, to.z - from.z); p.root.rotation.y = p.yaw;
    await anim(dur, (k) => { p.pos.lerpVectors(from, to, k); p.pos.y += Math.abs(Math.sin(k * Math.PI * 4)) * 0.25; p.t += 0.05; p.animate(0.016, 1); });
    p.lunge = false; p.yaw = Math.atan2(this.fp.x - to.x, this.fp.z - to.z); p.root.rotation.y = p.yaw;
  }
  async callCats() {
    const g = this.g; g.pets.summonCats(150); this.catsHelping = true; g.ui.petsKey = '';
    await this.log('You drank a Cat Summon Potion…', 700);
    const side = new THREE.Vector3(this.dir.z, 0, -this.dir.x);
    await Promise.all(g.pets.cats.map((c, i) => { const to = this.spotFor(i); const st = to.clone().addScaledVector(side, i ? -9 : 9).addScaledVector(this.dir, 3); const f = g.world.floorBelow(st.x, to.y + 4, st.z, 10); st.y = f > 0 ? f : to.y; c.pos.copy(st); c.root.visible = true; return this.runTo(c, to, 0.9); }));
    g.audio.sfx('meow', 1.1); g.vfx.burst('hearts', this.allyPos.clone().setY(this.allyPos.y + 1), 10);
    await this.log('Maisie and Dora come running to help!', 1100);
  }
  async petAssist() {
    const g = this.g, f = this.foe; if (!g.pets || this.ended || f.hp <= 0 || this.ally.hp <= 0 || this.petStop) return false;
    const h = g.pets.hera; const dog = h.with && h.mode === 'attack' && h.canFight() && h.root.visible ? h : null; const cats = this.catsHelping ? g.pets.cats.filter((c) => c.canFight()) : [];
    const dg = g.pets.dragon; const drag = dg && dg.with && dg.canFight() && dg.root.visible && (dg.mode === 'attack' || dg.mode === 'follow') ? dg : null;
    if (!dog && !cats.length && !drag) return false;
    const strong = f.level > this.ally.level + 1 || f.sp.legendary || !!f.sp.evoFrom || (this.ranger && ['leader', 'tata', 'magmaw', 'knight', 'goblin', 'frostbeard', 'warden', 'god'].includes(this.ranger.kind));
    // in wild battles the pets never knock a Voxling out: they stop so you can catch it
    const floor = this.ranger ? 0 : Math.ceil(f.maxHp * 0.2);
    const hitFoe = (frac, col) => { const dmg = Math.max(1, Math.min(Math.round(f.maxHp * frac), f.hp - floor)); if (dmg <= 0) return 0; f.hp = Math.max(0, f.hp - dmg); this.sync(f); this.flashHit(f.ent, col); this.dmgNum(f.ent, dmg, '#ffb0d8'); g.audio.sfx('hit'); return dmg; };
    if (dog && f.hp > floor) {
      await dog.battleLunge(f.ent); const d = hitFoe(dog.has('rune_storm') ? 0.08 : 0.06, [2.4, 1.8, 2.2]);
      if (d) {
        await this.log(`Hera jumps in and nips ${f.name}!`, 700);
        if (dog.has('rune_fire') && this.canStatus(f, 'burn') && Math.random() < 0.3) { g.vfx.burst('ember', f.ent.center(new THREE.Vector3()), 14); await this.inflict(f, 'burn'); }
        else if (dog.has('rune_frost') && this.canStatus(f, 'chill') && Math.random() < 0.3) { g.vfx.burst('ice', f.ent.center(new THREE.Vector3()), 14); await this.inflict(f, 'chill'); }
        else if (dog.has('rune_storm') && this.canStatus(f, 'stun') && Math.random() < 0.2) { g.vfx.burst('spark', f.ent.center(new THREE.Vector3()), 14); await this.inflict(f, 'stun'); }
      }
      if (dog.has('rune_heal') && this.ally.hp > 0 && this.ally.hp < this.ally.maxHp) { const hh = Math.max(1, Math.round(this.ally.maxHp / 12)); this.ally.hp = Math.min(this.ally.maxHp, this.ally.hp + hh); this.sync(this.ally); g.vfx.burst('heal', this.ally.ent.center(new THREE.Vector3()), 14); await this.log(`Hera's Heal Rune glows. ${this.ally.name} feels a bit better!`, 650); }
    }
    if (cats.length && f.hp > floor) {
      await Promise.all(cats.map((c) => c.battleLunge(f.ent)));
      const d = hitFoe((strong ? 0.11 : 0.07) * cats.length, [2.6, 1.8, 1.0]);
      if (d) await this.log(cats.length > 1 ? `Maisie and Dora pounce on ${f.name} together!` : `${cats[0].name} pounces on ${f.name}!`, 800);
    }
    if (drag && f.hp > floor) {
      await drag.battleLunge(f.ent); const d = hitFoe([0.05, 0.09, 0.14][drag.stage], [3, 1.4, 0.4]);
      if (d) { await this.log(drag.stage === 0 ? `${drag.name} puffs a little fireball at ${f.name}!` : drag.stage === 1 ? `${drag.name} shoots a fireball at ${f.name}!` : `${drag.name} breathes a blast of fire at ${f.name}!`, 800); if (this.canStatus(f, 'burn') && Math.random() < [0.25, 0.35, 0.5][drag.stage]) await this.inflict(f, 'burn'); }
    }
    // sometimes the foe swipes back at one of the helpers: a pet that runs out of health is hurt until it gets a Restore Potion
    const helpers = [dog, ...cats, drag].filter((p) => p && p.canFight());
    if (helpers.length && f.hp > 0 && Math.random() < (strong ? 0.3 : 0.16)) {
      const p = helpers[Math.floor(Math.random() * helpers.length)]; const dmg = Math.ceil(p.maxHp * (0.2 + Math.random() * (strong ? 0.3 : 0.18)));
      p.hurt(dmg); g.audio.sfx('hurt'); await this.log(`${f.name} swipes back at ${p.name}!`, 700);
      if (p.injured) await this.log(`${p.name} is hurt and steps back. A Restore Potion will make ${p.isDragon ? 'it' : 'her'} better.`, 1000);
    }
    if (!this.ranger && f.hp <= floor && f.hp > 0 && !this.petStop) { this.petStop = true; await this.log(`${f.name} is worn down! The pets step back so you can throw an orb.`, 1000); }
    return await this.checkFaints();
  }
  async sendOut(mon, existing, initial) {
    const g = this.g;
    if (this.ally && this.ally.ent && !initial) {
      const old = this.ally.ent; g.vfx.burst('sparkle', old.center(new THREE.Vector3()), 16);
      if (this.tempAlly) g.spawner.remove(old); else { old.setVisible(false); this.hiddenCompanion = old; }
    }
    if (!initial) this.ally = this.makeAlly(mon);
    let ent = existing;
    if (ent) { this.tempAlly = false; ent.busy = true; ent.state = 'hold'; }
    else { if (initial && g.companion) { g.companion.setVisible(false); this.hiddenCompanion = g.companion; g.companion.busy = true; } ent = g.spawner.spawnAt(mon.species, this.allyPos.clone(), { wild: false, level: mon.level, radiant: mon.radiant, mon, hp: mon.hp }); this.tempAlly = true; ent.busy = true; ent.state = 'hold'; }
    this.ally.ent = ent; this.placeEnt(ent, this.allyPos);
    ent.heading = ent.targetHeading = Math.atan2(this.fp.x - ent.pos.x, this.fp.z - ent.pos.z); ent.root.rotation.y = ent.heading;
    const s0 = ent.size; g.vfx.burst('success', ent.center(new THREE.Vector3()), 26, { speed: 0.5 }); g.audio.sfx('absorb');
    await anim(0.35, (k) => ent.root.scale.setScalar(s0 * (0.1 + 0.9 * easeOutCubic(k))));
    ent.root.scale.setScalar(s0); g.audio.cry(mon && SPECIES_BY_ID[mon.species], 0.9); ent.happyT = 0.6;
    this.dispHp.ally = this.ally.hp / this.ally.maxHp; this.renderCards();
  }
  camWant() {
    const m = this.mid(); const s = this.camSide; const side = new THREE.Vector3(-this.dir.z * s, 0, this.dir.x * s).applyAxisAngle(UP, Math.sin(this.t * 0.18) * 0.16 * s);
    const dist = 6.0 + this.fp.distanceTo(this.allyPos) * 0.3;
    const want = m.clone().addScaledVector(side, dist).addScaledVector(this.dir, this.camBack).add(new THREE.Vector3(0, this.camH, 0));
    const v = want.clone().sub(m); const len = v.length(); v.divideScalar(len);
    const clear = this.g.world.rayClear(m.x, m.y, m.z, v.x, v.y, v.z, len + 0.5);
    if (clear < len + 0.4) want.copy(m).addScaledVector(v, Math.max(1.2, clear - 0.5));
    return want;
  }
  pickCam() {
    const m = this.mid(); let best = null, bestScore = -1;
    for (const s of [1, -1]) for (const h of [2.0, 3.2, 4.6]) for (const back of [2.4, 0.5, 4.2]) {
      const side = new THREE.Vector3(-this.dir.z * s, 0, this.dir.x * s); const dist = 6.0 + this.fp.distanceTo(this.allyPos) * 0.3;
      const want = m.clone().addScaledVector(side, dist).addScaledVector(this.dir, back).add(new THREE.Vector3(0, h, 0));
      const v = want.clone().sub(m); const len = v.length(); v.divideScalar(len);
      const clear = Math.min(len, this.g.world.rayClear(m.x, m.y, m.z, v.x, v.y, v.z, len + 0.5));
      const solidAt = this.g.world.isSolid(Math.floor(want.x), Math.floor(want.y), Math.floor(want.z));
      const score = clear / len - (solidAt ? 1 : 0) - h * 0.02 - Math.abs(back - 2.4) * 0.01;
      if (score > bestScore) { bestScore = score; best = [s, h, back]; }
    }
    [this.camSide, this.camH, this.camBack] = best;
  }
  // the camera swings round from where you are looking now to the side of the two of them (from far away it cuts)
  startCam() {
    this.focusWant = null; this.pickCam(); const c = this.g.camera, w = this.camWant(), m = this.mid(), d = c.position.distanceTo(w);
    if (d < 18) { this.camPos.copy(c.position); this.focus.copy(c.getWorldDirection(new THREE.Vector3())).multiplyScalar(Math.max(3, c.position.distanceTo(m))).add(c.position); } else { this.camPos.copy(w); this.focus.copy(m); }
  }
  mid() { const a = this.ally?.ent?.pos || this.allyPos, b = this.foe.ent.pos; return new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.7, (a.z + b.z) / 2); }
  // ------------------------------------------------------------------ frame update
  update(dt) {
    const g = this.g; this.t += dt; if (!this.active) return;
    const cam = g.camera; const m = this.mid(); const want = this.camWant();
    this.camPos.x = damp(this.camPos.x, want.x, 2.5, dt); this.camPos.y = damp(this.camPos.y, want.y, 2.5, dt); this.camPos.z = damp(this.camPos.z, want.z, 2.5, dt);
    this.focus.lerp(this.focusWant || m, 1 - Math.exp(-4 * dt));
    cam.position.copy(this.camPos);
    if (this.shake > 0) { cam.position.x += rand(-1, 1) * this.shake * 0.25; cam.position.y += rand(-1, 1) * this.shake * 0.25; this.shake = Math.max(0, this.shake - dt * 2.5); }
    cam.lookAt(this.focus); cam.fov = damp(cam.fov, 58, 3, dt); cam.updateProjectionMatrix();
    g.player.animateModel(dt);
    // smooth HP bars
    for (const k of ['ally', 'foe']) { const f = this[k]; if (!f) continue; const tgt = f.hp / f.maxHp; const d = this.dispHp[k]; if (Math.abs(d - tgt) > 0.002) { this.dispHp[k] = damp(d, tgt, 5, dt); this.renderCards(true); } }
    if (this.pvp) { this.pvp.hotkeys(); return; }
    if (!this.busy && !this.ended) {
      for (let i = 0; i < 4; i++) if (hit('Digit' + (i + 1)) && this.ally.moves[i] && this.menuMode === 'moves') this.turn({ type: 'move', id: this.ally.moves[i] });
      if (!this.ranger && hit('KeyO')) this.turn({ type: 'orb', kind: 'orb' }); if (!this.ranger && hit('KeyP')) this.turn({ type: 'orb', kind: 'prism' }); if (hit('KeyB') && this.menuMode === 'moves') this.itemsMenu();
      if (hit('KeyR')) this.turn({ type: 'run' });
    }
  }
  // ------------------------------------------------------------------ UI
  renderCards(barsOnly = false) {
    const f = this.foe, a = this.ally; if (!f || !a) return;
    const hpc = (x) => (x < 0.25 ? 'hp low' : x < 0.5 ? 'hp mid' : 'hp');
    const stl = (x) => (x.status === 'burn' ? '<span style="color:#ff8a4a">BURNED</span>' : x.status === 'chill' ? '<span style="color:#8fe8ff">CHILLED</span>' : x.status === 'stun' ? '<span style="color:#ffd23a">HELD FAST</span>' : '') + ' ' + Object.entries(x.st).filter(([, v]) => v).map(([k, v]) => `<span style="color:${v > 0 ? '#7dffb2' : '#ff8a8a'}">${k.toUpperCase()} ${v > 0 ? '▲' : '▼'}${Math.abs(v) > 1 ? Math.abs(v) : ''}</span>`).join(' ');
    if (barsOnly && this._cardsBuilt) {
      const fb = $('bc-foe').querySelector('.hp'); fb.className = hpc(this.dispHp.foe); fb.firstChild.style.width = clamp(this.dispHp.foe, 0, 1) * 100 + '%';
      const ab = $('bc-ally').querySelector('.hp'); ab.className = hpc(this.dispHp.ally); ab.firstChild.style.width = clamp(this.dispHp.ally, 0, 1) * 100 + '%';
      $('bc-ally').querySelector('.hpt').textContent = `${Math.max(0, Math.round(this.dispHp.ally * a.maxHp))} / ${a.maxHp}`;
      return;
    }
    $('bc-foe').innerHTML = `<div class="nm">${f.radiant ? '<span style="color:#ffd46a">✦</span>' : ''}${f.name} ${f.sp.types.map(typeDot).join('')}${this.g.journal.caught.has(f.sp.id) ? '<span class="caught" style="width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#4ff0d8 40%,#0f6f78)"></span>' : ''}<span class="lv">Lv ${f.level}</span></div>${this.abLine(f)}<div class="${hpc(this.dispHp.foe)}"><div style="width:${clamp(this.dispHp.foe, 0, 1) * 100}%"></div></div><div class="st">${stl(f)}</div>`;
    $('bc-ally').innerHTML = `<div class="nm">${a.radiant ? '<span style="color:#ffd46a">✦</span>' : ''}${a.name} ${a.sp.types.map(typeDot).join('')}<span class="lv">Lv ${a.level}</span></div>${this.abLine(a)}<div class="${hpc(this.dispHp.ally)}"><div style="width:${clamp(this.dispHp.ally, 0, 1) * 100}%"></div></div><div class="hpt">${Math.max(0, Math.round(this.dispHp.ally * a.maxHp))} / ${a.maxHp}</div><div class="st">${stl(a)}</div>`;
    this._cardsBuilt = true;
  }
  abLine(x) { const A = ABILITIES[x.ab]; return A ? `<div class="ab" title="${A.desc}">✦ ${A.name}</div>` : ''; }
  abName(x) { return ABILITIES[x.ab] ? ABILITIES[x.ab].name : ''; }
  abilityPop(x) {
    if (!x.ent) return; const p = x.ent.center(new THREE.Vector3()); p.y += x.ent.height * 0.75; p.project(this.g.camera);
    const el = document.createElement('div'); el.className = 'abpop'; el.style.left = (p.x * 0.5 + 0.5) * innerWidth + 'px'; el.style.top = (-p.y * 0.5 + 0.5) * innerHeight + 'px'; el.innerHTML = icon('spark') + ' ' + this.abName(x);
    document.body.appendChild(el); setTimeout(() => el.remove(), 1600); this.g.audio.sfx('buff');
  }
  async abilityLog(x, text, ms = 800) { this.abilityPop(x); await this.log(text, ms); }
  canStatus(x, k) { if (x.status || x.hp <= 0) return false; if (x.ab === 'aurora_born') return false; if (k === 'chill' && x.ab === 'snow_cloak') return false; return true; }
  async inflict(x, k) { x.status = k; x.statusT = k === 'stun' ? 2 : 3; if (k === 'chill') x.st.spd = clamp(x.st.spd - 1, -4, 4); this.renderCards(); await this.log(`${x.name} is ${STATUS_WORD[k]}!`, 700); }
  async statChange(x, ch) {
    const up = [], down = []; let big = false;
    for (const k in ch) { if (k === 'chance') continue; const v = ch[k]; const before = x.st[k]; x.st[k] = clamp(x.st[k] + v, -4, 4); if (x.st[k] === before) continue; (v > 0 ? up : down).push(STAT_NAME[k]); if (Math.abs(v) > 1) big = true; }
    this.renderCards();
    if (up.length) await this.log(`${x.name}'s ${up.join(' and ')} ${big ? 'rose sharply' : 'rose'}!`, 700);
    if (down.length) await this.log(`${x.name}'s ${down.join(' and ')} ${big ? 'fell sharply' : 'fell'}!`, 700);
    if (!up.length && !down.length) await this.log(`${x.name}'s stats won't go any further!`, 650);
  }
  async log(text, ms = 900) { $('blog').textContent = text; if (ms) await wait(ms); }
  showMenu() {
    const g = this.g, a = this.ally, f = this.foe; this.menuMode = 'moves';
    $('blog').textContent = `What will ${a.name} do?`;
    $('bmoves').innerHTML = a.moves.map((id, i) => {
      const mv = MOVES[id]; const eff = mv.power ? effectiveness(mv.type, f.sp.types) : 1;
      const tag = mv.power === 0 ? `<span class="eff" style="color:#9fb0cc">${mv.heal ? 'HEAL' : (mv.foeStat || mv.inflict) ? 'TRICK' : 'BOOST'}</span>` : eff > 1 ? '<span class="eff" style="color:#7dffb2">▲ STRONG</span>' : eff < 1 ? '<span class="eff" style="color:#ff8a8a">▼ WEAK</span>' : '';
      return `<button class="mbtn" data-mv="${id}" style="border-left:4px solid ${TYPES[mv.type].color}">${tag}<div class="mn">${mv.name}</div><div class="ms">${typeDot(mv.type)}<span>${TYPES[mv.type].name}</span><span>${mv.power ? icon('swords') + ' ' + mv.power : (mv.desc || '')}</span>${mv.priority ? '<span style="color:#7dffb2">FIRST</span>' : ''}${mv.power && mv.acc < 100 ? `<span>${mv.acc}%</span>` : ''}</div><span class="kk">${i + 1}</span></button>`;
    }).join('');
    const inv = g.inv; const others = g.team.filter((m) => m.hp > 0 && m !== a.mon).length; const tr = !!this.ranger;
    const healItems = Object.keys(BATTLE_ITEMS).filter((k) => inv.count(k) > 0).length;
    $('bacts').innerHTML = `<button class="mbtn" data-act="orb" ${inv.count('orb') && !tr ? '' : 'disabled'} title="${tr ? "You can't capture a Ranger's partner" : ''}"><img src="${itemIcon('orb')}" style="width:18px;height:18px;vertical-align:-4px"> Orb ×${inv.count('orb')} <span class="kk">O</span></button>
      <button class="mbtn" data-act="prism" ${inv.count('prism') && !tr ? '' : 'disabled'}><img src="${itemIcon('prism')}" style="width:18px;height:18px;vertical-align:-4px"> Prism ×${inv.count('prism')} <span class="kk">P</span></button>
      <button class="mbtn" data-act="items" ${healItems ? '' : 'disabled'}><img src="${itemIcon('tonic')}" style="width:18px;height:18px;vertical-align:-4px"> Items <span class="kk">B</span></button>
      <button class="mbtn" data-act="switch" ${others ? '' : 'disabled'}>⇄ Switch</button>
      <button class="mbtn" data-act="run">↩ ${tr ? 'Forfeit' : 'Run'} <span class="kk">R</span></button>`;
    $('bmoves').querySelectorAll('[data-mv]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.turn({ type: 'move', id: b.dataset.mv }); });
    $('bacts').querySelectorAll('[data-act]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); const k = b.dataset.act; if (k === 'switch') this.switchMenu(false); else if (k === 'items') this.itemsMenu(); else if (k === 'orb' || k === 'prism') this.turn({ type: 'orb', kind: k }); else this.turn({ type: k }); });
    $('bmenu').style.opacity = 1; $('bmenu').style.pointerEvents = 'auto';
  }
  itemsMenu() {
    const g = this.g, a = this.ally, inv = g.inv; this.menuMode = 'items';
    const fainted = g.team.filter((m) => m.hp <= 0);
    const hurtTeam = g.team.some((m) => m.hp > 0 && m.hp < monStats(m).hp) || a.hp < a.maxHp;
    const usable = { cat_potion: !this.catsHelping, berry: a.hp < a.maxHp, tonic: a.hp < a.maxHp, team_tonic: hurtTeam, cure: !!a.status || Object.values(a.st).some((v) => v < 0), power_potion: a.st.atk < 4, guard_potion: a.st.def < 4, swift_potion: a.st.spd < 4, revive: fainted.length > 0, golden_revive: fainted.length > 0, restore_potion: fainted.length > 0 };
    let keys = Object.keys(BATTLE_ITEMS).filter((k) => inv.count(k) > 0); if (!keys.length) keys = ['berry', 'tonic', 'revive'];
    const opts = keys.map((k) => [k, BATTLE_ITEMS[k][0], (k === 'revive' || k === 'golden_revive' || k === 'restore_potion') ? (fainted.length ? `Revives ${SPECIES_BY_ID[fainted[0].species].name}` : 'No one needs it') : BATTLE_ITEMS[k][1], usable[k]]);
    $('blog').textContent = 'Use which item?';
    $('bmoves').innerHTML = opts.map(([k, n, d, ok]) => `<button class="mbtn" data-it="${k}" ${inv.count(k) && ok ? '' : 'disabled'}><div class="mn"><img src="${itemIcon(k)}" style="width:18px;height:18px;vertical-align:-3px"> ${n} ×${inv.count(k)}</div><div class="ms"><span>${d}</span></div></button>`).join('');
    $('bacts').innerHTML = '<button class="mbtn" data-back="1">← Back</button>';
    $('bmoves').querySelectorAll('[data-it]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.turn({ type: 'item', key: b.dataset.it }); });
    $('bacts').querySelector('[data-back]').onclick = () => { g.audio.sfx('click'); this.showMenu(); };
  }
  hideMenu() { $('bmenu').style.pointerEvents = 'none'; $('bmoves').innerHTML = ''; $('bacts').innerHTML = ''; }
  switchMenu(forced) {
    const g = this.g; this.menuMode = 'switch';
    $('blog').textContent = forced ? 'Choose who to send out next!' : 'Switch to which Voxling?';
    const opts = g.team.filter((m) => m.hp > 0 && m !== this.ally.mon);
    $('bmoves').innerHTML = opts.map((m, i) => { const sp = SPECIES_BY_ID[m.species]; const st = monStats(m); return `<button class="mbtn" data-sw="${g.team.indexOf(m)}"><div class="mn">${sp.name} <span style="color:#9fb0cc;font-size:var(--s3)">Lv ${m.level}</span></div><div class="ms">${sp.types.map(typeDot).join('')}<span>HP ${m.hp}/${st.hp}</span></div></button>`; }).join('');
    $('bacts').innerHTML = forced ? '' : '<button class="mbtn" data-back="1">← Back</button>';
    $('bmoves').querySelectorAll('[data-sw]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); const m = g.team[+b.dataset.sw]; if (forced) this.forcedSwitch(m); else this.turn({ type: 'switch', mon: m }); });
    const bk = $('bacts').querySelector('[data-back]'); if (bk) bk.onclick = () => { g.audio.sfx('click'); this.showMenu(); };
    $('bmenu').style.pointerEvents = 'auto';
  }
  // ------------------------------------------------------------------ turn logic
  chooseFoeMove() {
    const f = this.foe, a = this.ally; let best = null, bs = -1;
    for (const id of f.moves) {
      const mv = MOVES[id]; let s;
      if (mv.heal) s = f.hp / f.maxHp < 0.4 ? 140 : 5;
      else if (mv.power === 0) s = (mv.inflict && a.status) ? 2 : this.turnN < 2 && Math.random() < 0.5 ? 70 : 10;
      else s = mv.power * effectiveness(mv.type, a.sp.types) * (f.sp.types.includes(mv.type) ? 1.3 : 1) * (mv.acc / 100);
      s *= rand(0.75, 1.25); if (s > bs) { bs = s; best = id; }
    }
    return best;
  }
  speedOf(x) { return x.spd * STAGE(x.st.spd) * (x.status === 'chill' ? 0.6 : 1) * (x.ab === 'swift_wings' || x.ab === 'quick_paws' ? 1.25 : 1); }
  async turn(action) {
    if (this.busy || this.ended) return; this.busy = true; this.hideMenu(); this.turnN++;
    const g = this.g, a = this.ally, f = this.foe; const foeMove = this.chooseFoeMove();
    try {
      let foeActs = true;
      if (action.type === 'run' && this.ranger) { await this.log('You forfeit the battle.', 800); return this.end('fled'); }
      if (action.type === 'item') {
        const k = action.key; if (!g.inv.take(k)) { this.busy = false; return this.showMenu(); }
        if (k === 'cat_potion') { await this.callCats(); }
        else if (k === 'revive' || k === 'golden_revive' || k === 'restore_potion') { const m = g.team.find((x) => x.hp <= 0); if (m) { m.hp = Math.ceil(monStats(m).hp * (k === 'revive' ? 0.5 : 1)); g.audio.sfx('heal'); await this.log(`${SPECIES_BY_ID[m.species].name} is back on its feet!`, 900); } }
        else if (k === 'cure') { a.status = null; a.statusT = 0; for (const s in a.st) if (a.st[s] < 0) a.st[s] = 0; g.audio.sfx('heal'); g.vfx.burst('heal', a.ent.center(new THREE.Vector3()), 24); this.renderCards(); await this.log(`${a.name} feels fresh and ready!`, 900); }
        else if (k === 'power_potion' || k === 'guard_potion' || k === 'swift_potion') { const st = { power_potion: 'atk', guard_potion: 'def', swift_potion: 'spd' }[k]; await this.fxBuff(a); await this.statChange(a, { [st]: 2 }); }
        else if (k === 'team_tonic') { for (const m of g.team) if (m.hp > 0) m.hp = monStats(m).hp; a.hp = a.maxHp; g.audio.sfx('heal'); g.vfx.burst('heal', a.ent.center(new THREE.Vector3()), 40); this.renderCards(); await this.log('Your whole team recovered HP!', 900); }
        else { const h = k === 'tonic' ? a.maxHp : Math.ceil(a.maxHp * 0.5); a.hp = Math.min(a.maxHp, a.hp + h); a.mon.hp = a.hp; g.audio.sfx('heal'); g.vfx.burst('heal', a.ent.center(new THREE.Vector3()), 30); this.renderCards(); await this.log(`${a.name} recovered HP!`, 900); }
      } else
      if (action.type === 'run') {
        const chance = f.sp.legendary ? 0.5 : clamp(0.6 + (this.speedOf(a) - this.speedOf(f)) / 80, 0.5, 0.98);
        if (Math.random() < chance) { await this.log('Got away safely!', 800); return this.end('fled'); }
        await this.log("Couldn't get away!", 800);
      } else if (action.type === 'orb') {
        if (!g.inv.take(action.kind)) { this.busy = false; return this.showMenu(); }
        const caught = await this.throwOrb(action.kind);
        if (caught) { await wait(1400); return this.end('caught'); }
        await wait(400);
      } else if (action.type === 'berry') {
        if (!g.inv.take('berry')) { this.busy = false; return this.showMenu(); }
        g.audio.sfx('heal'); g.vfx.burst('heal', a.ent.center(new THREE.Vector3()), 30); const h = Math.ceil(a.maxHp * 0.5); a.hp = Math.min(a.maxHp, a.hp + h); a.mon.hp = a.hp;
        await this.log(`${a.name} ate a Glowberry and recovered HP!`, 900);
      } else if (action.type === 'switch') {
        await this.log(`Come back, ${a.name}!`, 500); await this.sendOut(action.mon, null, false); await this.log(`Go, ${this.ally.name}!`, 600);
      } else if (action.type === 'move') {
        const pa = (MOVES[action.id] && MOVES[action.id].priority) || 0, pf = (MOVES[foeMove] && MOVES[foeMove].priority) || 0;
        const aFirst = pa !== pf ? pa > pf : this.speedOf(a) * rand(0.95, 1.05) >= this.speedOf(f) * rand(0.95, 1.05);
        const order = aFirst ? [[a, f, action.id], [f, a, foeMove]] : [[f, a, foeMove], [a, f, action.id]];
        for (const [att, def, mv] of order) {
          if (att.hp <= 0 || def.hp <= 0) continue;
          await this.doMove(att, def, mv);
          if (await this.checkFaints()) return;
        }
        foeActs = false;
      }
      if (foeActs && f.hp > 0 && this.ally.hp > 0) { await this.doMove(f, this.ally, foeMove); if (await this.checkFaints()) return; }
      // end of turn effects
      for (const x of [this.ally, f]) {
        if (x.hp <= 0) continue;
        if (x.status === 'burn') { const d = Math.max(1, Math.round(x.maxHp / 12)); x.hp = Math.max(0, x.hp - d); this.sync(x); this.flashHit(x.ent, [3, 1, 0.2]); g.vfx.burst('ember', x.ent.center(new THREE.Vector3()), 10); this.dmgNum(x.ent, d, '#ff8a4a'); await this.log(`${x.name} is hurt by its burn!`, 700); }
        if (x.status) { x.statusT--; if (x.statusT <= 0) { await this.log(`${x.name} is no longer ${x.status === 'burn' ? 'burned' : x.status === 'chill' ? 'chilled' : 'held fast'}.`, 600); x.status = null; } }
        if (x.hp > 0 && x.hp < x.maxHp) {
          const heal = (x.ab === 'glow_aura' || x.ab === 'aurora_born') ? x.maxHp / 16 : (x.ab === 'mud_bath' && x.hp < x.maxHp / 2) ? x.maxHp / 8 : 0;
          if (heal) { const h = Math.max(1, Math.round(heal)); x.hp = Math.min(x.maxHp, x.hp + h); this.sync(x); g.vfx.burst('heal', x.ent.center(new THREE.Vector3()), 12); await this.abilityLog(x, x.ab === 'mud_bath' ? `${x.name} soothes itself with a mud bath!` : `${x.name}'s ${this.abName(x)} restored a little HP!`, 650); }
        }
      }
      if (await this.petAssist()) return;
      this.renderCards();
      if (await this.checkFaints()) return;
    } catch (e) { console.error(e); }
    this.busy = false; if (!this.ended) this.showMenu();
  }
  sync(x) { if (x.side === 'ally') x.mon.hp = x.hp; else x.c.hp = x.hp; this.renderCards(); }
  async checkFaints() {
    const g = this.g, a = this.ally, f = this.foe;
    if (f.hp <= 0) {
      g.audio.sfx('faint'); await this.log(this.ranger ? `${f.name} is worn out!` : `The wild ${f.name} is worn out and retreats!`, 300);
      const s0 = f.ent.root.scale.x; await anim(0.6, (k) => { f.ent.root.scale.setScalar(s0 * (1 - k)); f.ent.pos.y -= 0.01; });
      g.vfx.burst('sparkle', f.ent.center(new THREE.Vector3()), 24); f.ent.setVisible(false);
      const xp = Math.round((g.inv && g.inv.count('thoth_scroll') > 0 ? 1.5 : 1) * (16 + f.level * 5.5) * (f.sp.rarity || 1) * (f.radiant ? 1.5 : 1) * (this.ranger ? (['leader', 'tata', 'goblin', 'santa', 'magmaw', 'knight', 'frostbeard', 'warden', 'chief', 'god', 'egod', 'queen', 'explorer'].includes(this.ranger.kind) ? 1.9 : 1.4) : 1));
      await this.log(`${a.name} gained ${xp} XP!`, 900);
      g.gainXP(a.mon, xp); for (const m of g.team) if (m !== a.mon && m.hp > 0) g.gainXP(m, Math.round(xp * 0.3));
      this.ally.level = a.mon.level; this.renderCards();
      if (this.ranger && this.foeQueue.length) { await this.nextFoe(); this.busy = false; this.showMenu(); return true; }
      if (this.ranger) {
        const r = this.ranger; g.audio.sfx('captured');
        await this.log(r.kind === 'tata' ? 'You defeated the Champion family!' : `You defeated ${r.name}!`, 1100);
        await this.log(`${r.kind === 'tata' ? 'Tata' : r.name}: “${r.line('win')}”`, 1900);
        await g.trainerWon(r);
      }
      await wait(600); this.end('won'); return true;
    }
    if (a.hp <= 0) {
      g.audio.sfx('faint'); const s0 = a.ent.root.scale.x;
      await this.log(`${a.name} is too tired to keep going!`, 300);
      await anim(0.5, (k) => a.ent.root.scale.setScalar(s0 * (1 - k * 0.9)));
      g.vfx.burst('sparkle', a.ent.center(new THREE.Vector3()), 14); a.ent.setVisible(false);
      const left = g.team.filter((m) => m.hp > 0);
      if (left.length) { this.busy = true; this.switchMenu(true); return true; }
      await this.log('Your team is exhausted… you hurry back to camp.', 1600);
      this.end('lost'); return true;
    }
    return false;
  }
  async forcedSwitch(mon) {
    this.hideMenu(); await this.sendOut(mon, null, false); await this.log(`Go, ${this.ally.name}!`, 600); this.busy = false; this.showMenu();
  }
  async throwOrb(kind) {
    const g = this.g; const f = this.foe; const P = g.player;
    await this.log(`You threw a ${kind === 'prism' ? 'Prism' : 'Capture'} Orb!`, 200);
    const from = new THREE.Vector3(P.pos.x, P.pos.y + 1.6, P.pos.z); const aim = f.ent.center(new THREE.Vector3());
    const dx = aim.x - from.x, dy = aim.y - from.y, dz = aim.z - from.z; const t = clamp(Math.hypot(dx, dz) / 14, 0.3, 1.2);
    P.throwT = 0.45;
    this.focusWant = aim;
    const res = await new Promise((resolve) => { const o = g.capture.throwOrb(kind, from, null, { vel: new THREE.Vector3(dx / t, dy / t + 0.5 * 21 * t, dz / t), battle: true, target: f.c }); o.resolveHook = resolve; setTimeout(() => resolve(false), 12000); });
    this.focusWant = null;
    if (!res) { f.c.busy = true; f.c.setVisible(true); }
    return res;
  }
  // friend battles play the same turn on both players' devices, so every dice roll that changes the battle comes
  // from one shared seed (the sparkles and wobbles can stay random)
  R() { return this.rng ? this.rng() : Math.random(); }
  RR(a, b) { return a + this.R() * (b - a); }
  whoPrefix(x) { return x.side !== 'foe' ? '' : this.pvp ? `${this.pvp.foeName}'s ` : this.ranger ? 'Foe ' : 'Wild '; }
  async doMove(att, def, id) {
    const g = this.g, mv = MOVES[id]; if (!mv) return;
    if (att.status === 'stun' && this.R() < 0.5) { await this.log(`${att.name} is held fast and can't move!`, 900); return; }
    await this.log(`${this.whoPrefix(att)}${att.name} used ${mv.name}!`, 350);
    this.focusWant = att.ent.center(new THREE.Vector3());
    if (mv.power === 0) {
      if (mv.heal) { const h = Math.ceil(att.maxHp * mv.heal); att.hp = Math.min(att.maxHp, att.hp + h); this.sync(att); g.audio.sfx('heal'); await this.fxHeal(att); await this.log(`${att.name} recovered HP!`, 700); }
      if (mv.self) { g.audio.sfx('buff'); await this.fxBuff(att); await this.statChange(att, mv.self); }
      if (mv.foeStat || mv.inflict) {
        const accP = (mv.acc / 100) * STAGE(att.st.acc) / STAGE(def.st.eva);
        if (this.R() > accP) { await this.fx(mv, att, def, true); g.audio.sfx('miss'); await this.log(`${def.name} dodged it!`, 700); this.focusWant = null; return; }
        await this.fx(mv, att, def, false, () => this.flashHit(def.ent, TYPE_COL[mv.type]));
        if (mv.foeStat) await this.statChange(def, mv.foeStat);
        if (mv.inflict) for (const k in mv.inflict) { if (this.R() >= mv.inflict[k]) continue; if (this.canStatus(def, k)) await this.inflict(def, k); else if (mv.inflict[k] >= 1) await this.log(`It doesn't affect ${def.name}…`, 650); }
      }
      this.renderCards(); this.focusWant = null; return;
    }
    const accP = (mv.acc / 100) * STAGE(att.st.acc) / STAGE(def.st.eva);
    if (this.R() > accP) { await this.fx(mv, att, def, true); g.audio.sfx('miss'); await this.log(`${att.name}'s attack missed!`, 700); this.focusWant = null; return; }
    if ((def.ab === 'slick_skin' || def.ab === 'snow_cloak') && this.R() < 0.12) { await this.fx(mv, att, def, true); g.audio.sfx('miss'); await this.abilityLog(def, def.ab === 'snow_cloak' ? `${def.name} vanished into a flurry of snow!` : `${def.name} slipped right out of the way!`, 800); this.focusWant = null; return; }
    let result = null;
    await this.fx(mv, att, def, false, () => {
      const L = att.level; const A = att.atk * STAGE(att.st.atk) * (att.status === 'burn' ? 0.8 : 1); const Dd = def.def * STAGE(def.st.def);
      const eff = effectiveness(mv.type, def.sp.types); const stab = att.sp.types.includes(mv.type) ? 1.3 : 1;
      const crit = this.R() < 0.07 * (att.ab === 'lucky_star' ? 2 : att.ab === 'quick_paws' ? 1.5 : 1);
      let ab = 1; const pops = [];
      if (def.ab === 'thick_moss' && (mv.type === 'ember' || mv.type === 'frost')) { ab *= 0.75; pops.push(def); }
      if (def.ab === 'crystal_hide' && eff > 1) { ab *= 0.7; pops.push(def); }
      if (att.ab === 'last_stand' && att.hp <= att.maxHp / 3) { ab *= 1.5; pops.push(att); }
      if (att.ab === 'night_veil' && mv.type === 'shade') ab *= !this.pvp && g.sky && g.sky.isNight ? 1.4 : 1.2;
      let dmg = (((2 * L) / 5 + 2) * mv.power * (A / Dd)) / 50 + 2; dmg *= stab * eff * ab * (crit ? 1.5 : 1) * this.RR(0.8, 0.95);
      for (const x of pops) this.abilityPop(x);
      dmg = Math.max(1, Math.round(dmg)); def.hp = Math.max(0, def.hp - dmg); this.sync(def);
      result = { dmg, eff, crit };
      this.flashHit(def.ent, TYPE_COL[mv.type]); this.knock(def.ent, att.ent); this.shake = Math.min(1.2, 0.35 + dmg / def.maxHp * 2);
      g.audio.sfx(crit || eff > 1 ? 'crit' : 'hit');
      this.dmgNum(def.ent, dmg, eff > 1 ? '#ffd46a' : eff < 1 ? '#b8c4dc' : '#ffffff', crit);
    });
    this.focusWant = null;
    if (result) {
      if (result.crit) await this.log('A critical hit!', 600);
      if (result.eff > 1) await this.log("It's a strong match-up!", 650); else if (result.eff < 1) await this.log("It's not very strong…", 650);
      if (def.hp > 0 && mv.status) for (const k in mv.status) if (this.R() < mv.status[k] && this.canStatus(def, k)) await this.inflict(def, k);
      if (def.hp > 0 && mv.foe && this.R() < mv.foe.chance) await this.statChange(def, mv.foe);
      // abilities that react to a hit
      if (att.ab === 'frost_touch' && def.hp > 0 && this.R() < 0.2 && this.canStatus(def, 'chill')) { this.abilityPop(att); await this.inflict(def, 'chill'); }
      if (att.hp > 0) {
        if ((def.ab === 'static_fuzz' || def.ab === 'spore_skin') && this.R() < 0.2 && this.canStatus(att, 'stun')) { await this.abilityLog(def, def.ab === 'static_fuzz' ? `${def.name}'s fuzzy static zapped ${att.name}!` : `${att.name} breathed in ${def.name}'s spores!`, 700); await this.inflict(att, 'stun'); }
        else if (def.ab === 'hot_coals' && this.R() < 0.22 && this.canStatus(att, 'burn')) { await this.abilityLog(def, `${att.name} touched ${def.name}'s hot coals!`, 700); await this.inflict(att, 'burn'); }
        if (def.ab === 'bramble_coat') { const d = Math.max(1, Math.round(att.maxHp / 12)); att.hp = Math.max(0, att.hp - d); this.sync(att); this.flashHit(att.ent, [0.6, 2.4, 0.5]); this.dmgNum(att.ent, d, '#9fe07a'); await this.abilityLog(def, `${att.name} got pricked by thorns!`, 700); }
      }
    }
  }
  // ------------------------------------------------------------------ effects
  flashHit(ent, col = [2, 2, 2]) { const u = ent.mat.userData.u; u.uFlashColor.value.setRGB(col[0] * 0.5, col[1] * 0.5, col[2] * 0.5); u.uFlash.value = 1.6; }
  async knock(ent, from) { const d = new THREE.Vector3(ent.pos.x - from.pos.x, 0, ent.pos.z - from.pos.z).normalize().multiplyScalar(0.35); const p0 = ent.pos.clone(); await anim(0.3, (k) => { const s = Math.sin(k * Math.PI); ent.pos.set(p0.x + d.x * s, p0.y + s * 0.15, p0.z + d.z * s); }); ent.pos.copy(p0); }
  dmgNum(ent, n, color, crit) {
    const p = ent.center(new THREE.Vector3()); p.y += ent.height * 0.6; p.project(this.g.camera);
    const el = document.createElement('div'); el.className = 'dmg'; el.style.left = (p.x * 0.5 + 0.5) * innerWidth + 'px'; el.style.top = (-p.y * 0.5 + 0.5) * innerHeight + 'px'; el.style.color = color; el.textContent = (crit ? '✦ ' : '') + '-' + n;
    document.body.appendChild(el); setTimeout(() => el.remove(), 1200);
  }
  addTemp(o) { this.g.scene.add(o); this.temp.push(o); return o; }
  rmTemp(o) { this.g.scene.remove(o); o.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); }); this.temp = this.temp.filter((t) => t !== o); }
  async lunge(att, def, frac = 0.55, dur = 0.38, onHit) {
    const p0 = att.ent.pos.clone(); const tgt = p0.clone().lerp(def.ent.pos, frac); let fired = false;
    await anim(dur, (k) => { const s = k < 0.5 ? easeInOut(k * 2) : 1 - easeInOut((k - 0.5) * 2); att.ent.pos.lerpVectors(p0, tgt, s); att.ent.pos.y = p0.y + Math.sin(s * Math.PI) * 0.35; if (k >= 0.5 && !fired) { fired = true; onHit && onHit(); } });
    att.ent.pos.copy(p0);
  }
  async projectile(from, to, dur, mesh, trail, arc = 0.6, spin = 0) {
    this.addTemp(mesh);
    await anim(dur, (k) => { mesh.position.lerpVectors(from, to, k); mesh.position.y += Math.sin(k * Math.PI) * arc; mesh.rotation.y += spin; mesh.rotation.x += spin * 0.7; if (trail) this.g.vfx.burst(trail, mesh.position, 2, { speed: 0.3 }); });
    this.rmTemp(mesh);
  }
  bolt(from, to, col, segs = 9, jag = 0.5) {
    const grp = new THREE.Group(); const mat = glowMat(col); let prev = from.clone();
    for (let i = 1; i <= segs; i++) {
      const p = from.clone().lerp(to, i / segs); if (i < segs) p.add(new THREE.Vector3(rand(-jag, jag), rand(-jag, jag), rand(-jag, jag)));
      const len = prev.distanceTo(p); const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, len), mat); m.position.copy(prev).lerp(p, 0.5); m.lookAt(p); grp.add(m); prev = p;
    }
    return this.addTemp(grp);
  }
  ring(pos, col, r0 = 0.3, r1 = 2.2, dur = 0.5) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 40), glowMat(col, 0.9)); m.rotation.x = Math.PI / 2; m.position.copy(pos); this.addTemp(m);
    anim(dur, (k) => { m.scale.setScalar(r0 + (r1 - r0) * easeOutCubic(k)); m.material.opacity = 0.9 * (1 - k); }).then(() => this.rmTemp(m));
  }
  async fxHeal(x) { const c = x.ent.center(new THREE.Vector3()); this.ring(c.clone().setY(x.ent.pos.y + 0.1), [0.6, 2.4, 0.8], 0.2, 1.6, 0.8); for (let i = 0; i < 6; i++) { this.g.vfx.burst('heal', c, 8); await wait(110); } }
  async fxBuff(x) { const c = x.ent.center(new THREE.Vector3()); this.flashHit(x.ent, [2, 2, 1]); this.ring(c.clone().setY(x.ent.pos.y + 0.1), [2.4, 2, 0.6], 0.3, 1.8, 0.6); for (let i = 0; i < 5; i++) { this.g.vfx.burst('light', c, 6, { speed: 0.6 }); await wait(100); } }
  async fx(mv, att, def, miss, onHit = () => {}) {
    const g = this.g, vfx = g.vfx; const A = att.ent.center(new THREE.Vector3()), Dp = def.ent.center(new THREE.Vector3()); const col = TYPE_COL[mv.type];
    const to = miss ? Dp.clone().add(new THREE.Vector3(rand(-1.5, 1.5), 0.8, rand(-1.5, 1.5))) : Dp;
    g.audio.sfx('fx_' + mv.type);
    this.focusWant = A.clone().lerp(Dp, 0.5);
    const hitNow = () => { if (!miss) onHit(); vfx.burst(TYPE_FX[mv.type], to, 26, { speed: 1 }); };
    switch (mv.fx) {
      case 'lunge': await this.lunge(att, def, miss ? 0.4 : 0.62, 0.42, () => { if (!miss) { onHit(); vfx.burst('sparkle', Dp, 18); vfx.burst('rock', Dp, 6, { color: 0xffffff, speed: 0.6 }); } }); break;
      case 'fireball': { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), glowMat([4, 1.5, 0.3])); await this.projectile(A, to, 0.45, m, 'ember', 0.5, 0.3); hitNow(); vfx.burst('smoke', to, 8); this.ring(to, [3, 1.2, 0.3]); break; }
      case 'eruption': { const p0 = att.ent.pos.clone(); await anim(0.35, (k) => (att.ent.pos.y = p0.y - k * 1.2)); for (let i = 0; i < 6; i++) { vfx.burst('ember', def.ent.pos.clone().add(new THREE.Vector3(rand(-0.6, 0.6), 0.1, rand(-0.6, 0.6))), 10, { speed: 2.2 }); await wait(60); } hitNow(); vfx.burst('rock', Dp, 14, { color: 0x3a3330 }); this.ring(def.ent.pos.clone().setY(def.ent.pos.y + 0.1), [3, 1, 0.2], 0.3, 2.6); await anim(0.35, (k) => (att.ent.pos.y = p0.y - (1 - k) * 1.2)); att.ent.pos.copy(p0); break; }
      case 'waterjet': for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), glowMat([0.5, 1.6, 3.2])); this.projectile(A.clone(), to.clone().add(new THREE.Vector3(rand(-0.15, 0.15), rand(-0.15, 0.15), rand(-0.15, 0.15))), 0.32, m, null, 0.25); await wait(35); } await wait(260); hitNow(); vfx.burst('water', to, 30, { speed: 1.2 }); break;
      case 'wave': { const m = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.25, 8, 24, Math.PI), glowMat([0.4, 1.4, 3], 0.8)); m.rotation.y = Math.atan2(to.x - A.x, to.z - A.z) + Math.PI / 2; await this.projectile(A.clone().setY(def.ent.pos.y + 0.6), to.clone().setY(def.ent.pos.y + 0.6), 0.55, m, 'water', 0.2); hitNow(); vfx.burst('water', to, 50, { speed: 1.6 }); this.ring(def.ent.pos.clone().setY(def.ent.pos.y + 0.1), [0.4, 1.4, 3], 0.4, 3); break; }
      case 'vines': { const base = def.ent.pos.clone(); const vines = []; for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1), new THREE.MeshLambertMaterial({ color: 0x3f9a35, emissive: 0x0a3a08 })); const a = (i / 5) * Math.PI * 2; v.position.set(base.x + Math.cos(a) * 0.6, base.y, base.z + Math.sin(a) * 0.6); v.rotation.z = Math.cos(a) * 0.4; v.rotation.x = Math.sin(a) * 0.4; vines.push(this.addTemp(v)); } await anim(0.35, (k) => vines.forEach((v) => { v.scale.y = 0.01 + k * 1.6; v.position.y = base.y + v.scale.y * 0.5; })); hitNow(); await wait(220); await anim(0.25, (k) => vines.forEach((v) => (v.scale.y = 1.6 * (1 - k) + 0.01))); vines.forEach((v) => this.rmTemp(v)); break; }
      case 'leafstorm': for (let i = 0; i < 10; i++) { vfx.burst('leaf', to.clone().add(new THREE.Vector3(Math.cos(i) * 1.2, rand(-0.3, 0.8), Math.sin(i) * 1.2)), 8, { speed: 1.5 }); vfx.burst('light', to, 2, { color: [1.6, 1.6, 0.4] }); await wait(55); } hitNow(); break;
      case 'roots': { const base = def.ent.pos.clone(); const rs = []; for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), new THREE.MeshLambertMaterial({ color: 0x6b4a2b })); const a = (i / 8) * Math.PI * 2; r.position.set(base.x + Math.cos(a) * 0.5, base.y - 0.3, base.z + Math.sin(a) * 0.5); r.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); rs.push(this.addTemp(r)); } await anim(0.3, (k) => rs.forEach((r) => (r.position.y = base.y - 0.3 + k * 0.55))); hitNow(); vfx.burst('dirt', base, 12); await wait(300); rs.forEach((r) => this.rmTemp(r)); break; }
      case 'zap': for (let i = 0; i < 3; i++) { const b = this.bolt(A, to, [2.6, 2.8, 4], 7, 0.35); await wait(70); this.rmTemp(b); await wait(30); } hitNow(); g.post.flash(0.25); break;
      case 'lightning': { const sky = to.clone().add(new THREE.Vector3(rand(-1, 1), 11, rand(-1, 1))); for (let i = 0; i < 4; i++) { const b = this.bolt(sky, to, [3.5, 3.5, 4.5], 12, 0.8); g.post.flash(0.45); await wait(60); this.rmTemp(b); await wait(40); } hitNow(); vfx.burst('spark', to, 40, { speed: 1.4 }); this.ring(def.ent.pos.clone().setY(def.ent.pos.y + 0.1), [3, 3, 1], 0.3, 2.8); break; }
      case 'shards': for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshLambertMaterial({ color: 0x8a8a8c })); this.projectile(A.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(0, 0.5), rand(-0.4, 0.4))), to.clone().add(new THREE.Vector3(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))), 0.4, m, null, 0.9, 0.3); await wait(60); } await wait(330); hitNow(); vfx.burst('rock', to, 14); break;
      case 'boulder': { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshLambertMaterial({ color: 0x7d7f86 })); m.castShadow = true; const top = to.clone().add(new THREE.Vector3(0, 7, 0)); await this.projectile(top, to.clone().setY(def.ent.pos.y + 0.6), 0.45, m, null, 0, 0.12); hitNow(); vfx.burst('rock', to, 24, { speed: 1.3 }); vfx.burst('smoke', def.ent.pos, 14); this.shake = 1.2; break; }
      case 'frostbreath': for (let i = 0; i < 12; i++) { const p = A.clone().lerp(to, i / 12); vfx.burst('ice', p, 6, { speed: 0.5 }); await wait(40); } hitNow(); vfx.burst('ice', to, 30, { speed: 1.4 }); break;
      case 'hail': for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), glowMat([1.4, 2.4, 3.2])); const p = to.clone().add(new THREE.Vector3(rand(-0.8, 0.8), 6, rand(-0.8, 0.8))); this.projectile(p, p.clone().setY(def.ent.pos.y + 0.3), 0.35, m, 'ice', 0); await wait(55); } await wait(300); hitNow(); break;
      case 'windslice': for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20, Math.PI), glowMat([1.6, 3, 2.6], 0.9)); m.rotation.z = i ? 0.6 : -0.6; m.lookAt(to); this.projectile(A.clone(), to.clone(), 0.38, m, 'wind', 0.2, 0.5); await wait(110); } await wait(300); hitNow(); break;
      case 'tornado': for (let i = 0; i < 16; i++) { vfx.burst('wind', to.clone().setY(def.ent.pos.y + i * 0.12), 6, { speed: 1.4 }); await wait(40); } hitNow(); this.ring(def.ent.pos.clone().setY(def.ent.pos.y + 0.1), [1.6, 3, 2.6], 0.3, 2.4); break;
      case 'darkorb': { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), glowMat([0.25, 0.08, 0.5])); const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), glowMat([1.6, 0.6, 3], 0.5)); m.add(halo); await this.projectile(A, to, 0.5, m, 'shade', 0.4, 0.2); hitNow(); this.ring(to, [1.6, 0.6, 3], 0.2, 2.2); break; }
      case 'beam': case 'aurora': {
        const len = A.distanceTo(to); const cols = mv.fx === 'aurora' ? [[0.6, 3, 1.6], [1.6, 0.8, 3], [0.6, 2, 3]] : [[3, 2, 3]];
        const beams = cols.map((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09 + i * 0.04, 0.09 + i * 0.04, len, 10, 1, true), glowMat(c, 0.85)); b.position.copy(A).lerp(to, 0.5); b.lookAt(to); b.rotateX(Math.PI / 2); return this.addTemp(b); });
        await anim(0.5, (k) => beams.forEach((b, i) => { b.scale.x = b.scale.z = Math.sin(k * Math.PI) * (1.5 + i * 0.6); const h = (k * 2 + i * 0.33) % 1; b.material.color.setHSL(h, 1, 0.6).multiplyScalar(3); }));
        beams.forEach((b) => this.rmTemp(b)); hitNow(); vfx.burst('light', to, 40, { speed: 1.4 }); if (mv.fx === 'aurora') vfx.burst('ice', to, 30, { speed: 1.4 }); g.post.flash(0.2); break;
      }
      case 'buff': { const c = A.clone(); this.ring(att.ent.pos.clone().setY(att.ent.pos.y + 0.1), col, 0.3, 3.2, 0.6); this.shake = 0.5; for (let i = 0; i < 4; i++) { vfx.burst(TYPE_FX[mv.type], c, 8, { speed: 1.2 }); await wait(70); } hitNow(); break; }
      default: await this.lunge(att, def, 0.6, 0.4, hitNow);
    }
    await wait(250);
  }
  // ------------------------------------------------------------------ end
  async end(result) {
    const g = this.g; if (this.ended) return; this.ended = true; this.busy = true;
    if (result === 'won') { g.quests && g.quests.add('battle', 1); if (!this.ranger && g.addCoins) g.addCoins(4 + Math.round(this.foe.level / 2)); const dg = g.pets && g.pets.dragon; if (dg && dg.with && !dg.injured) dg.gainXP(this.ranger ? 30 : 15); }
    if (g.pets) for (const p of g.pets.list) { p.lunge = false; p.target = null; } this.catsHelping = false;
    if (g.monsters) g.monsters.clearNear(g.player.pos, 24);
    for (const t of [...this.temp]) this.rmTemp(t);
    g.ui.show('battle-ui', false); this.hideMenu(); document.body.classList.remove('in-battle');
    const f = this.foe, a = this.ally;
    if (result === 'won' || this.ranger) { if (f.c.alive) g.spawner.remove(f.c); }
    else if (result === 'fled' || result === 'lost') { if (f.c.alive) { f.c.busy = false; f.c.setVisible(true); f.c.root.scale.setScalar(f.c.size); f.c.state = 'idle'; f.c.timer = 2; f.c.noticed = false; f.c.awareness = 0.3; } }
    if (a && a.ent) { if (this.tempAlly) g.spawner.remove(a.ent); else { a.ent.busy = false; a.ent.state = 'follow'; a.ent.setVisible(true); a.ent.root.scale.setScalar(a.ent.size); } }
    if (this.hiddenCompanion) { const hc = this.hiddenCompanion; this.hiddenCompanion = null; if (hc.alive) { hc.busy = false; hc.state = 'follow'; hc.setVisible(true); } }
    if (result === 'lost') {
      g.post.flash(0.9); const s = g.world.spawn; g.player.pos.set(s.x, s.y + 0.1, s.z);
      const first = g.team[0]; if (first) first.hp = Math.max(first.hp, Math.ceil(monStats(first).hp * 0.5)); const hurt = g.team.filter((m) => m.hp <= 0).length;
      g.ui.banner('Back at camp', hurt ? `Tata patched up ${SPECIES_BY_ID[first.species].name}. The others need Restore Potions` : 'Tata patched up your team', 3200);
      if (hurt && !g.inv.count('restore_potion') && g.tataPotionDay !== g.dayCount) { g.tataPotionDay = g.dayCount; g.inv.add('restore_potion', 1); setTimeout(() => g.ui.toast('Tata gave you a Restore Potion. Brew more in Craft → Health & Pets!', 'bonus', itemIcon('restore_potion')), 2400); }
    }
    if (g.companion && (!g.companion.mon || g.companion.mon.hp <= 0 || g.companion.mon !== g.team.find((m) => m.hp > 0))) g.respawnCompanion();
    else if (!g.companion && g.companionOut) g.respawnCompanion();
    if (this.ranger) { if (this.ranger.onEnd) this.ranger.onEnd(result); this.ranger = null; this.foeQueue = []; }
    g.player.camInit = false; g.state = 'play'; this.active = false; this.focusWant = null;
    g.audio.setMode(g.musicMode ? g.musicMode() : (g.sky.isNight ? 'night' : 'explore'));
    g.ui.teamKey = ''; g.save();
    requestLock();
    if (g.runEvolutions && g.pendingEvo && g.pendingEvo.length) setTimeout(() => g.runEvolutions(), 700);
  }
}
