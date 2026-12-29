// Friend battles. When you play together, walk up to a friend and press F (or tap ⚔):
//  · Voxling battle: your team against theirs, one turn at a time. It's a friendly battle, so everybody is back to
//    full health afterwards. Both devices play exactly the same turns with the same dice (one shared seed), so only
//    the choices travel over the network: each player's move, switch or "give up".
//  · Duel: the two of you, first to 5 hits. A sword swing, a shot or just a bonk all count, and nobody really gets hurt.
import { icon } from './icons.js';
import * as THREE from 'three';
import { SPECIES_BY_ID, MOVES, TYPES, effectiveness, monStats } from './creatures/species.js';
import { typeDot } from './ui.js';
import { exitLock, requestLock, hit } from './input.js';
import { wait, anim, easeOutCubic } from './util.js';

const $ = (id) => document.getElementById(id);
const UP = new THREE.Vector3(0, 1, 0);
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
const PVB_V = 1; // bump whenever the battle rules change: both players must play by exactly the same rules
const DUEL_HITS = 5, DUEL_TIME = 90, PRIZES_A_DAY = 5;
const r2 = (v) => Math.round(v * 100) / 100;
const clock = (s) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function mulberry32(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class FriendBattles {
  constructor(g) { this.g = g; this.ask = null; this.invite = null; this.wait = null; this.fight = null; this.duel = null; this.tipShown = false; }
  get busy() { return !!(this.ask || this.invite || this.wait || this.fight || this.duel); }
  get foeName() { const F = this.fight || this.duel; return F ? F.foeName : 'Your friend'; }
  remote(id) { const n = this.g.net; return n && n.active ? n.remotes.get(id) : null; }
  nameOf(id) { const r = this.remote(id); return r ? r.name : 'Your friend'; }
  send(to, m) { const n = this.g.net; if (n && n.active) n.sendPvb(to, m); }

  // ---------------------------------------------------------------- finding a friend to battle
  friendNear(pos) { const n = this.g.net; if (!n || !n.active) return null; const f = n.nearest(pos, 4.5); return f ? f.r : null; }
  prompt(pos) { if (this.busy || this.g.riding) return null; const r = this.friendNear(pos); return r ? ['F', `Battle ${r.name}`] : null; }
  interact(pos) { if (this.busy || this.g.riding) return false; const r = this.friendNear(pos); if (!r) return false; this.chooser(r); return true; }
  joined() { if (this.tipShown) return; this.tipShown = true; setTimeout(() => this.g.ui.toast('Tip: walk up to your friend and press F (or tap ⚔) to have a Voxling battle or a duel!', 'good'), 5000); }
  panel(title, sub, tiles, onPick, kind) {
    const g = this.g; const el = $('pause'); if (!el) return;
    g.state = 'menu'; g.menuKind = kind; if (document.pointerLockElement) document.exitPointerLock();
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>${title}</h2><p class="csub">${sub}</p>
      <div class="ptiles">${tiles.map(([k, i, l, s, cls]) => `<button class="ptile ${cls || ''}" data-n="${k}"><span class="pi">${i}</span><span>${l}</span>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
    const close = () => { g.ui.closePanels(); if (g.state === 'menu') g.state = 'play'; g.menuKind = null; };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); close(); onPick(null, () => {}); };
    el.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); onPick(b.dataset.n, close); });
    g.ui.show('pause'); g.ui.show('dim');
  }
  chooser(r) {
    const g = this.g; const mons = g.team.length > 0;
    this.panel(`Battle ${r.name}! ⚔️`, 'Pick a game. It\'s all for fun: nobody really gets hurt.', [
      ['mon', '🐾', 'Voxling battle', mons ? 'Your team against theirs' : 'Catch a Voxling first', mons ? '' : 'dim'],
      ['duel', '🤺', 'Duel', `You against ${r.name} · first to ${DUEL_HITS} hits`],
      ['x', '✋', 'Not now', ''],
    ], (k, close) => {
      close(); if (!k || k === 'x') return;
      if (k === 'mon' && !mons) { g.ui.toast('Catch a Voxling first, then you can battle!', 'fail'); return; }
      if (!this.remote(r.id) || this.busy) return;
      this.ask = { to: r.id, mode: k, t: 30 }; this.send(r.id, { k: 'ask', mode: k, v: PVB_V });
      g.ui.toast(`Asked ${r.name} ${k === 'mon' ? 'for a Voxling battle' : 'to duel'}! Waiting for an answer…`, 'good'); g.audio.sfx('notice');
    }, 'pvpchoose');
  }

  // ---------------------------------------------------------------- messages from the other player
  onMsg(m) {
    const g = this.g, from = m.from;
    switch (m.k) {
      case 'ask': this.onAsk(m); break;
      case 'busy': case 'no': case 'noteam': case 'old':
        if (this.ask && this.ask.to === from) {
          this.ask = null; const nm = this.nameOf(from);
          g.ui.toast(m.k === 'no' ? `${nm} said "not now"` : m.k === 'noteam' ? `${nm} hasn't caught a Voxling yet. Try a duel!` : m.k === 'old' ? 'Your games are different versions. Both reload the page, then try again.' : `${nm} is busy right now. Try again in a moment!`, 'fail');
        }
        break;
      case 'yes': if (this.ask && this.ask.to === from) this.onYes(m); else this.send(from, { k: 'bye' }); break;
      case 'go': if (this.wait && this.wait.from === from) this.onGo(m); else this.send(from, { k: 'bye' }); break;
      case 'act': case 'sw': if (this.fight && this.fight.foe === from) this.onFightMsg(m); break;
      case 'hit': case 'dend': if (this.duel && this.duel.foe === from) this.onDuelMsg(m); break;
      case 'bye': this.onBye(from, m.why); break;
    }
  }
  onAsk(m) {
    const g = this.g, from = m.from;
    if (m.v !== PVB_V) { this.send(from, { k: 'old' }); return; }
    if (this.busy || !g.started || g.state === 'battle' || g.state === 'loading' || g.riding || g._evoBusy) { this.send(from, { k: 'busy' }); return; }
    const mode = m.mode === 'duel' ? 'duel' : 'mon';
    if (mode === 'mon' && !g.team.length) { this.send(from, { k: 'noteam' }); return; }
    this.invite = { from, mode, t: 25, shown: false }; g.audio.sfx('notice');
    if (g.state === 'play') this.showInvite(); else g.ui.toast(`${this.nameOf(from)} wants to battle! Close this menu to answer.`, 'bonus');
  }
  showInvite() {
    const v = this.invite; v.shown = true; const name = this.nameOf(v.from); const mon = v.mode === 'mon';
    this.panel(`${name} wants ${mon ? 'a Voxling battle' : 'to duel'}! ${mon ? '⚔️' : '🤺'}`,
      mon ? 'Your team against theirs, one turn at a time. It\'s a friendly battle: everyone is back to full health afterwards.' : `First to ${DUEL_HITS} hits wins. A sword swing, a shot or just a bonk all count. Nobody really gets hurt!`,
      [['yes', '👍', "Let's go!", '', 'primary'], ['no', '✋', 'Not now', '']],
      (k, close) => { close(); if (k === 'yes') this.accept(); else this.decline(); }, 'pvpask');
  }
  closeInvite() { const g = this.g; if (g.menuKind === 'pvpask') { g.ui.closePanels(); if (g.state === 'menu') g.state = 'play'; g.menuKind = null; } }
  accept() {
    const v = this.invite; this.invite = null; if (!v || !this.remote(v.from)) return;
    const team = v.mode === 'mon' ? this.cleanTeam(this.teamData()) : null;
    if (v.mode === 'mon' && !team) { this.send(v.from, { k: 'noteam' }); return; }
    this.wait = { from: v.from, mode: v.mode, team, t: 12 };
    this.send(v.from, { k: 'yes', team }); this.g.ui.toast('Getting ready…', 'good');
  }
  decline() { const v = this.invite; this.invite = null; this.closeInvite(); if (v) this.send(v.from, { k: 'no' }); }
  onBye(from, why) {
    const g = this.g;
    if (this.ask && this.ask.to === from) this.ask = null;
    if (this.invite && this.invite.from === from) { this.invite = null; this.closeInvite(); g.ui.toast(`${this.nameOf(from)} changed their mind`, ''); }
    if (this.wait && this.wait.from === from) { this.wait = null; g.ui.toast('The battle was called off', 'fail'); }
    const F = this.fight; if (F && F.foe === from && !F.over) { if (why === 'lost') { $('blog').textContent = 'Lost touch with your friend.'; this.over(F, 0, 'left'); } else { $('blog').textContent = `${F.foeName} gave up!`; this.over(F, F.me, 'gaveup'); } }
    if (this.duel && this.duel.foe === from) this.endDuel('left');
  }
  // the challenger hears "yes": pick the dice seed and the arena, then both start together
  onYes(m) {
    const g = this.g, A = this.ask; this.ask = null; const r = this.remote(A.to);
    if (g.state === 'menu') { if (g.closeMenus) g.closeMenus(); else { g.ui.closePanels(); g.state = 'play'; } }
    if (!r || g.state !== 'play' || g.riding || (A.mode === 'mon' && g.battle.active)) { this.send(A.to, { k: 'bye' }); g.ui.toast('The battle was called off', 'fail'); return; }
    if (A.mode === 'mon') {
      const foeTeam = this.cleanTeam(m.team), mine = this.cleanTeam(this.teamData());
      if (!foeTeam || !mine) { this.send(A.to, { k: 'bye' }); return; }
      const seed = (Math.random() * 2147483647) | 0; const ar = this.arena(g.player.pos, r.pos);
      this.send(A.to, { k: 'go', mode: 'mon', seed, team: mine, a: ar.a, b: ar.b });
      this.startFight({ foe: A.to, me: 1, seed, teams: { 1: mine, 2: foeTeam }, a: ar.a, b: ar.b });
    } else { this.send(A.to, { k: 'go', mode: 'duel' }); this.startDuel({ foe: A.to, me: 1 }); }
  }
  onGo(m) {
    const g = this.g, W = this.wait; this.wait = null;
    if (g.state === 'menu') { if (g.closeMenus) g.closeMenus(); else { g.ui.closePanels(); g.state = 'play'; } }
    if (g.state !== 'play' || g.riding) { this.send(W.from, { k: 'bye' }); return; }
    if (m.mode === 'mon') {
      const foeTeam = this.cleanTeam(m.team); const ok = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
      if (!foeTeam || !W.team || !ok(m.a) || !ok(m.b) || g.battle.active) { this.send(W.from, { k: 'bye' }); return; }
      this.startFight({ foe: W.from, me: 2, seed: m.seed | 0, teams: { 1: foeTeam, 2: W.team }, a: m.a, b: m.b });
    } else this.startDuel({ foe: W.from, me: 2 });
  }
  left(id) {
    const g = this.g; const all = id === -1;
    if (this.ask && (all || this.ask.to === id)) this.ask = null;
    if (this.invite && (all || this.invite.from === id)) { this.invite = null; this.closeInvite(); }
    if (this.wait && (all || this.wait.from === id)) this.wait = null;
    const F = this.fight; if (F && !F.over && (all || F.foe === id)) { $('blog').textContent = `${F.foeName} left the game.`; this.over(F, 0, 'left'); }
    if (this.duel && (all || this.duel.foe === id)) this.endDuel('left');
    if (all) g.ui.gameChip(null);
  }

  // ---------------------------------------------------------------- every frame
  update(dt) {
    const g = this.g;
    if (this.ask) { this.ask.t -= dt; if (this.ask.t <= 0 || !this.remote(this.ask.to)) { const nm = this.nameOf(this.ask.to); this.ask = null; g.ui.toast(`${nm} didn't answer. Try again!`, 'fail'); } }
    const v = this.invite;
    if (v) {
      v.t -= dt;
      if (!this.remote(v.from)) { this.invite = null; this.closeInvite(); }
      else if (v.t <= 0) this.decline();
      else if (!v.shown) { if (g.state === 'play') this.showInvite(); }
      else if (g.menuKind !== 'pvpask') this.decline(); // closed with ✕ or Esc
    }
    if (this.wait) { this.wait.t -= dt; if (this.wait.t <= 0) { this.wait = null; g.ui.toast('Couldn\'t start the battle. Try again!', 'fail'); } }
    if (this.duel) this.updateDuel(dt);
    // a friend whose game stopped talking (closed, crashed, or put away for a while) has left the battle
    const quiet = (id) => { const r = this.remote(id); return !r || performance.now() - r.seen > 9000; };
    const F = this.fight; if (F && !F.over && quiet(F.foe)) { this.send(F.foe, { k: 'bye', why: 'lost' }); $('blog').textContent = `${F.foeName} left the game.`; this.over(F, 0, 'left'); }
    if (this.duel && quiet(this.duel.foe)) { this.send(this.duel.foe, { k: 'bye', why: 'lost' }); this.endDuel('left'); }
  }

  // ---------------------------------------------------------------- the Voxling battle
  teamData() { return this.g.team.slice(0, 6).map((m) => { const st = monStats(m); return { sp: m.species, lv: m.level, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd, mv: (m.moves || []).slice(0, 4), rad: m.radiant ? 1 : 0 }; }); }
  // both players run every team through this, so both build exactly the same Voxlings
  cleanTeam(list) {
    if (!Array.isArray(list)) return null; const out = [];
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
    for (const d of list.slice(0, 6)) {
      if (!d || !SPECIES_BY_ID[d.sp]) continue;
      const mv = (Array.isArray(d.mv) ? d.mv : []).filter((id) => typeof id === 'string' && MOVES[id]).slice(0, 4); if (!mv.length) continue;
      out.push({ sp: d.sp, lv: num(d.lv, 1, 100), hp: num(d.hp, 1, 9999), atk: num(d.atk, 1, 9999), def: num(d.def, 1, 9999), spd: num(d.spd, 1, 9999), mv, rad: d.rad ? 1 : 0 });
    }
    return out.length ? out : null;
  }
  // two spots on fairly flat ground between the players: player 1's Voxling at a, player 2's at b
  arena(p1, p2) {
    const w = this.g.world; const mid = new THREE.Vector3((p1.x + p2.x) / 2, Math.max(p1.y, p2.y), (p1.z + p2.z) / 2);
    let dir = new THREE.Vector3(p2.x - p1.x, 0, p2.z - p1.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, Math.PI / 2, -Math.PI / 2, 2.2, -2.2, Math.PI]) {
      const d = dir.clone().applyAxisAngle(UP, da); const a = mid.clone().addScaledVector(d, -2.7), b = mid.clone().addScaledVector(d, 2.7);
      const ya = w.floorBelow(a.x, mid.y + 4, a.z, 10), yb = w.floorBelow(b.x, mid.y + 4, b.z, 10);
      if (ya < 0 || yb < 0 || Math.abs(ya - yb) > 2.5) continue;
      if (w.isSolid(Math.floor(a.x), ya + 1, Math.floor(a.z)) || w.isSolid(Math.floor(b.x), yb + 1, Math.floor(b.z))) continue;
      return { a: [r2(a.x), ya, r2(a.z)], b: [r2(b.x), yb, r2(b.z)] };
    }
    const a = mid.clone().addScaledVector(dir, -2.7), b = mid.clone().addScaledVector(dir, 2.7);
    return { a: [r2(a.x), r2(p1.y), r2(a.z)], b: [r2(b.x), r2(p2.y), r2(b.z)] };
  }
  spawnEnt(x, at, look) {
    const g = this.g, B = g.battle;
    const c = g.spawner.spawnAt(x.sp.id, at.clone(), { wild: false, level: x.level, radiant: x.radiant }); c.busy = true; c.state = 'hold'; c.rangerMon = true;
    B.placeEnt(c, at); c.heading = c.targetHeading = Math.atan2(look.x - c.pos.x, look.z - c.pos.z); c.root.rotation.y = c.heading;
    c.root.scale.setScalar(c.size * 0.1); x.ent = c; return c;
  }
  async grow(x) {
    const g = this.g, c = x.ent; if (!c) return; const s0 = c.size;
    g.vfx.burst('success', c.center(tv), 22, { speed: 0.5 }); g.audio.sfx('absorb');
    await anim(0.35, (k) => c.root.scale.setScalar(s0 * (0.1 + 0.9 * easeOutCubic(k)))); c.root.scale.setScalar(s0); g.audio.cry(x.sp, 0.9);
  }
  async startFight(o) {
    const g = this.g, B = g.battle, P = g.player;
    g.ui.closePanels(); if (g.armor && g.armor.flying) { g.armor.land(true); P.vel.set(0, 0, 0); }
    const me = o.me, them = 3 - me; const foeName = this.nameOf(o.foe);
    const mk = (side, d) => { const sp = SPECIES_BY_ID[d.sp]; return { side, sp, name: sp.name, level: d.lv, hp: d.hp, maxHp: d.hp, atk: d.atk, def: d.def, spd: d.spd, moves: d.mv.slice(), st: { atk: 0, def: 0, spd: 0, acc: 0, eva: 0 }, status: null, statusT: 0, ent: null, radiant: !!d.rad, ab: sp.ability, mon: { hp: d.hp }, c: { hp: d.hp } }; };
    const F = this.fight = { foe: o.foe, foeName, me, them, teams: { [me]: o.teams[me].map((d) => mk('ally', d)), [them]: o.teams[them].map((d) => mk('foe', d)) }, act: { 1: 0, 2: 0 }, n: 0, acts: {}, sws: {}, over: false, menuOpen: false, spot: { 1: new THREE.Vector3(...o.a), 2: new THREE.Vector3(...o.b) } };
    const mySpot = F.spot[me], foeSpot = F.spot[them];
    const dir = new THREE.Vector3(mySpot.x - foeSpot.x, 0, mySpot.z - foeSpot.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize();
    // the Battle brings the camera, the cards, every move and its effects; the dice come from the shared seed
    Object.assign(B, { ranger: null, foeQueue: [], pvp: this, rng: mulberry32(o.seed), dir, fp: foeSpot.clone(), allyPos: mySpot.clone(), tempAlly: true, hiddenCompanion: null, catsHelping: false, petStop: true, turnN: 0, ended: false, busy: true, focusWant: null });
    if (g.monsters) g.monsters.clearNear(P.pos, 30); if (g.combat) g.combat.stopFlame();
    // stand behind your own Voxling, facing your friend
    const pp = mySpot.clone().addScaledVector(dir, 2.4); const pf = g.world.floorBelow(pp.x, mySpot.y + 3, pp.z, 8); pp.y = pf > 0 ? pf : mySpot.y;
    if (!P.colliding(pp.x, pp.y, pp.z)) P.pos.copy(pp); P.vel.set(0, 0, 0); P.yaw = Math.atan2(dir.x, dir.z); P.pitch = -0.15;
    if (g.companion) { g.companion.setVisible(false); g.companion.busy = true; F.hidden = g.companion; }
    B.ally = F.teams[me][0]; B.foe = F.teams[them][0]; this.spawnEnt(B.ally, mySpot, foeSpot); this.spawnEnt(B.foe, foeSpot, mySpot);
    B.dispHp.ally = 1; B.dispHp.foe = 1; B.active = true; g.state = 'battle'; g.suppressPause = true; exitLock();
    g.ui.show('hud', true); g.ui.show('battle-ui', true); $('prompt').innerHTML = ''; g.ui._pk = ''; B.hideMenu();
    g.audio.setMode('gym'); g.audio.sfx('battle');
    B.pickCam(); B.camPos.copy(B.camWant()); B.focus.copy(B.mid()); document.body.classList.add('in-battle');
    B._cardsBuilt = false; B.renderCards();
    this.loop(F, foeName);
  }
  async loop(F, foeName) {
    const g = this.g, B = g.battle;
    try {
      await B.log(`Friendly battle with ${foeName}!`, 900); if (F.over) return this.finish(F);
      await Promise.all([this.grow(B.ally), this.grow(B.foe)]);
      await B.log(`${foeName} sends out ${B.foe.name}! Go, ${B.ally.name}!`, 1100);
      while (!F.over) {
        F.n++; B.turnN = F.n;
        if (!(await this.collect(F)) || F.over) break;
        await this.resolve(F); if (F.over) break;
        if ((await this.afterFaints(F)) || F.over) break;
      }
    } catch (e) { console.error(e); if (!F.over) this.over(F, 0, 'error'); }
    if (F.why === 'won' && !F.finished) await B.log(F.winner === F.me ? `${F.foeName}'s team is all worn out. You win!` : F.winner === F.them ? `Your team is all worn out. ${F.foeName} wins!` : 'Both teams are worn out!', 1500);
    this.finish(F);
  }
  until(F, cond) { return new Promise((res) => { const chk = () => { if (this.fight !== F || F.over) return res(false); if (cond()) return res(true); setTimeout(chk, 60); }; chk(); }); }
  collect(F) {
    const n = F.n; F.acts[n] = F.acts[n] || {};
    if (!F.acts[n][F.me]) this.menu(F); else this.waiting(F);
    return this.until(F, () => F.acts[n][1] && F.acts[n][2]);
  }
  waiting(F, what = 'choose') {
    const B = this.g.battle; B.hideMenu(); $('blog').textContent = `Waiting for ${F.foeName} to ${what}…`;
    $('bacts').innerHTML = '<button class="mbtn" data-act="bye">🏳️ Give up</button>'; this.byeBtn(F); $('bmenu').style.pointerEvents = 'auto';
  }
  byeBtn(F) {
    const b = $('bacts').querySelector('[data-act="bye"]'); if (!b) return; let sure = 0;
    b.onclick = () => { this.g.audio.sfx('click'); if (performance.now() - sure < 3000) { this.forfeit(); return; } sure = performance.now(); b.textContent = 'Sure? Tap again'; b.classList.add('danger'); setTimeout(() => { if (b.isConnected) { b.textContent = '🏳️ Give up'; b.classList.remove('danger'); } }, 3000); };
  }
  menu(F) {
    const g = this.g, B = g.battle, a = B.ally, f = B.foe; F.menuOpen = true; B.menuMode = 'moves';
    $('blog').textContent = `What will ${a.name} do?`;
    $('bmoves').innerHTML = a.moves.map((id, i) => {
      const mv = MOVES[id]; const eff = mv.power ? effectiveness(mv.type, f.sp.types) : 1;
      const tag = mv.power === 0 ? `<span class="eff" style="color:#9fb0cc">${mv.heal ? 'HEAL' : (mv.foeStat || mv.inflict) ? 'TRICK' : 'BOOST'}</span>` : eff > 1 ? '<span class="eff" style="color:#7dffb2">▲ STRONG</span>' : eff < 1 ? '<span class="eff" style="color:#ff8a8a">▼ WEAK</span>' : '';
      return `<button class="mbtn" data-mi="${i}" style="border-left:4px solid ${TYPES[mv.type].color}">${tag}<div class="mn">${mv.name}</div><div class="ms">${typeDot(mv.type)}<span>${TYPES[mv.type].name}</span><span>${mv.power ? icon('swords') + ' ' + mv.power : (mv.desc || '')}</span>${mv.priority ? '<span style="color:#7dffb2">FIRST</span>' : ''}${mv.power && mv.acc < 100 ? `<span>${mv.acc}%</span>` : ''}</div><span class="kk">${i + 1}</span></button>`;
    }).join('');
    const others = F.teams[F.me].some((x, i) => x.hp > 0 && i !== F.act[F.me]);
    $('bacts').innerHTML = `<button class="mbtn" data-act="switch" ${others ? '' : 'disabled'}>⇄ Switch</button><button class="mbtn" data-act="bye">🏳️ Give up</button>`;
    $('bmoves').querySelectorAll('[data-mi]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.choose({ type: 'move', i: +b.dataset.mi }); });
    $('bacts').querySelector('[data-act="switch"]').onclick = () => { g.audio.sfx('click'); this.switchMenu(F, false); };
    this.byeBtn(F);
    $('bmenu').style.opacity = 1; $('bmenu').style.pointerEvents = 'auto';
  }
  switchMenu(F, forced) {
    const g = this.g, B = g.battle; B.menuMode = 'switch'; F.menuOpen = !forced;
    $('blog').textContent = forced ? 'Choose who to send out next!' : 'Switch to which Voxling?';
    const opts = F.teams[F.me].map((x, i) => [x, i]).filter(([x, i]) => x.hp > 0 && i !== F.act[F.me]);
    $('bmoves').innerHTML = opts.map(([x, i]) => `<button class="mbtn" data-sw="${i}"><div class="mn">${x.name} <span style="color:#9fb0cc;font-size:var(--s3)">Lv ${x.level}</span></div><div class="ms">${x.sp.types.map(typeDot).join('')}<span>HP ${x.hp}/${x.maxHp}</span></div></button>`).join('');
    $('bacts').innerHTML = forced ? '' : '<button class="mbtn" data-back="1">← Back</button>';
    $('bmoves').querySelectorAll('[data-sw]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); if (forced) this.pickReplacement(+b.dataset.sw); else this.choose({ type: 'switch', to: +b.dataset.sw }); });
    const bk = $('bacts').querySelector('[data-back]'); if (bk) bk.onclick = () => { g.audio.sfx('click'); this.menu(F); };
    $('bmenu').style.opacity = 1; $('bmenu').style.pointerEvents = 'auto';
  }
  hotkeys() {
    const F = this.fight, B = this.g.battle; if (!F || F.over || !F.menuOpen || B.menuMode !== 'moves') return;
    for (let i = 0; i < 4; i++) if (hit('Digit' + (i + 1)) && B.ally.moves[i]) { this.choose({ type: 'move', i }); return; }
  }
  choose(act) {
    const F = this.fight; if (!F || F.over || !F.menuOpen) return; const n = F.n; F.acts[n] = F.acts[n] || {}; if (F.acts[n][F.me]) return;
    F.acts[n][F.me] = act; F.menuOpen = false; this.send(F.foe, { k: 'act', n, a: act });
    if (!F.acts[n][F.them]) this.waiting(F); else this.g.battle.hideMenu();
  }
  pickReplacement(i) {
    const F = this.fight; if (!F || F.over || F.pickN == null) return; const n = F.pickN; F.pickN = null;
    F.sws[n] = F.sws[n] || {}; F.sws[n][F.me] = i; this.send(F.foe, { k: 'sw', n, to: i });
    if (F.needOther && F.sws[n][F.them] == null) this.waiting(F, 'pick a Voxling'); else this.g.battle.hideMenu();
  }
  cleanAct(a) { if (!a || typeof a !== 'object') return { type: 'move', i: 0 }; if (a.type === 'switch') return { type: 'switch', to: a.to | 0 }; return { type: 'move', i: Math.max(0, Math.min(3, a.i | 0)) }; }
  onFightMsg(m) {
    const F = this.fight, n = m.n | 0; if (n < F.n) return;
    if (m.k === 'act') { F.acts[n] = F.acts[n] || {}; if (!F.acts[n][F.them]) F.acts[n][F.them] = this.cleanAct(m.a); }
    else { F.sws[n] = F.sws[n] || {}; if (F.sws[n][F.them] == null) F.sws[n][F.them] = m.to | 0; }
  }
  forfeit() { const F = this.fight; if (!F || F.over) return; this.send(F.foe, { k: 'bye' }); $('blog').textContent = 'You gave up.'; this.over(F, F.them, 'gaveup'); }
  over(F, winner, why) { if (F.over) return; F.over = true; F.winner = winner; F.why = why; F.menuOpen = false; this.g.battle.hideMenu(); setTimeout(() => this.finish(F), 2600); }
  // one turn, played identically on both devices: switches first (player 1, then 2), then the moves by priority and
  // speed, then burns and healing abilities
  async resolve(F) {
    const g = this.g, B = g.battle, acts = F.acts[F.n]; const cur = (s) => F.teams[s][F.act[s]]; B.hideMenu();
    for (const s of [1, 2]) {
      const a = acts[s];
      if (a.type === 'switch' && !(F.teams[s][a.to] && F.teams[s][a.to].hp > 0 && a.to !== F.act[s])) acts[s] = { type: 'move', i: 0 };
      if (acts[s].type === 'move' && !cur(s).moves[acts[s].i]) acts[s] = { type: 'move', i: 0 };
    }
    for (const s of [1, 2]) if (acts[s].type === 'switch') { await this.switchTo(F, s, acts[s].to, false); if (F.over) return; }
    let order = [1, 2].filter((s) => acts[s].type === 'move');
    if (order.length === 2) {
      const m1 = cur(1), m2 = cur(2); const id1 = m1.moves[acts[1].i], id2 = m2.moves[acts[2].i];
      const p1 = (MOVES[id1] && MOVES[id1].priority) || 0, p2 = (MOVES[id2] && MOVES[id2].priority) || 0;
      const r1 = B.RR(0.95, 1.05), r2s = B.RR(0.95, 1.05);
      const first = p1 !== p2 ? (p1 > p2 ? 1 : 2) : (B.speedOf(m1) * r1 >= B.speedOf(m2) * r2s ? 1 : 2);
      order = [first, 3 - first];
    }
    for (const s of order) {
      const att = cur(s), def = cur(3 - s); if (att.hp <= 0 || def.hp <= 0) continue;
      await B.doMove(att, def, att.moves[acts[s].i]); if (F.over) return;
      if (att.hp <= 0 || def.hp <= 0) return; // someone is worn out: the turn ends here
    }
    for (const s of [1, 2]) {
      const x = cur(s); if (x.hp <= 0) continue;
      if (x.status === 'burn') { const d = Math.max(1, Math.round(x.maxHp / 12)); x.hp = Math.max(0, x.hp - d); B.sync(x); B.flashHit(x.ent, [3, 1, 0.2]); g.vfx.burst('ember', x.ent.center(tv), 10); B.dmgNum(x.ent, d, '#ff8a4a'); await B.log(`${B.whoPrefix(x)}${x.name} is hurt by its burn!`, 700); }
      if (x.status) { x.statusT--; if (x.statusT <= 0) { await B.log(`${B.whoPrefix(x)}${x.name} is no longer ${x.status === 'burn' ? 'burned' : x.status === 'chill' ? 'chilled' : 'held fast'}.`, 600); x.status = null; B.renderCards(); } }
      if (x.hp > 0 && x.hp < x.maxHp) {
        const heal = (x.ab === 'glow_aura' || x.ab === 'aurora_born') ? x.maxHp / 16 : (x.ab === 'mud_bath' && x.hp < x.maxHp / 2) ? x.maxHp / 8 : 0;
        if (heal) { const h = Math.max(1, Math.round(heal)); x.hp = Math.min(x.maxHp, x.hp + h); B.sync(x); g.vfx.burst('heal', x.ent.center(tv), 12); await B.abilityLog(x, x.ab === 'mud_bath' ? `${x.name} soothes itself with a mud bath!` : `${x.name}'s ${B.abName(x)} restored a little HP!`, 650); }
      }
      if (F.over) return;
    }
    B.renderCards();
  }
  async faintFx(F, s) {
    const g = this.g, B = g.battle, x = F.teams[s][F.act[s]]; x.out = true; g.audio.sfx('faint');
    await B.log(s === F.me ? `${x.name} is too tired to keep going!` : `${F.foeName}'s ${x.name} is worn out!`, 300);
    if (x.ent) { const e = x.ent, s0 = e.root.scale.x; await anim(0.5, (k) => e.root.scale.setScalar(s0 * (1 - k * 0.9))); g.vfx.burst('sparkle', e.center(tv), 16); e.setVisible(false); }
    await wait(500);
  }
  // returns true when the battle is over
  async afterFaints(F) {
    const cur = (s) => F.teams[s][F.act[s]];
    for (const s of [1, 2]) if (cur(s).hp <= 0 && !cur(s).out) { await this.faintFx(F, s); if (F.over) return true; }
    const alive = (s) => F.teams[s].some((x) => x.hp > 0);
    if (!alive(1) || !alive(2)) { const w = alive(1) ? 1 : alive(2) ? 2 : 0; this.over(F, w, 'won'); return true; }
    const need = [1, 2].filter((s) => cur(s).hp <= 0); if (!need.length) return false;
    const n = F.n; F.sws[n] = F.sws[n] || {}; F.needOther = need.includes(F.them);
    if (need.includes(F.me) && F.sws[n][F.me] == null) { F.pickN = n; this.switchMenu(F, true); }
    else this.waiting(F, 'pick a Voxling');
    if (!(await this.until(F, () => need.every((s) => F.sws[n][s] != null)))) return true;
    for (const s of need) { let to = F.sws[n][s]; if (!(F.teams[s][to] && F.teams[s][to].hp > 0)) to = F.teams[s].findIndex((x) => x.hp > 0); await this.switchTo(F, s, to, true); if (F.over) return true; }
    return false;
  }
  async switchTo(F, s, to, forced) {
    const g = this.g, B = g.battle; const old = F.teams[s][F.act[s]]; const mine = s === F.me;
    if (!forced) await B.log(mine ? `Come back, ${old.name}!` : `${F.foeName} calls back ${old.name}!`, 600);
    old.st = { atk: 0, def: 0, spd: 0, acc: 0, eva: 0 }; old.status = null; old.statusT = 0;
    const x = F.teams[s][to]; x.out = false; F.act[s] = to;
    if (old.ent) { g.vfx.burst('sparkle', old.ent.center(tv), 16); if (g.spawner.list.includes(old.ent)) g.spawner.remove(old.ent); old.ent = null; }
    this.spawnEnt(x, F.spot[s], F.spot[3 - s]);
    if (mine) { B.ally = x; B.dispHp.ally = x.hp / x.maxHp; } else { B.foe = x; B.dispHp.foe = x.hp / x.maxHp; }
    B._cardsBuilt = false; B.renderCards();
    await this.grow(x);
    await B.log(mine ? `Go, ${x.name}!` : `${F.foeName} sends out ${x.name}!`, 700);
  }
  finish(F) {
    if (F.finished) return; F.finished = true; F.over = true; const g = this.g, B = g.battle;
    if (this.fight === F) this.fight = null;
    for (const s of [1, 2]) for (const x of F.teams[s]) if (x.ent) { if (g.spawner.list.includes(x.ent)) g.spawner.remove(x.ent); x.ent = null; }
    for (const t of [...B.temp]) B.rmTemp(t);
    g.ui.show('battle-ui', false); B.hideMenu(); document.body.classList.remove('in-battle');
    Object.assign(B, { active: false, pvp: null, rng: null, ended: true, busy: false, focusWant: null, menuMode: null });
    if (F.hidden && F.hidden.alive !== false) { const hc = F.hidden; hc.busy = false; hc.state = 'follow'; hc.setVisible(true); }
    g.player.camInit = false; if (g.state === 'battle') g.state = 'play';
    g.audio.setMode(g.musicMode ? g.musicMode() : 'explore'); g.ui.teamKey = '';
    if (g.state === 'play') requestLock();
    const won = F.winner === F.me, lost = F.winner === F.them;
    if (F.why === 'left') g.ui.banner('Battle over', `${F.foeName} left the game`, 2600);
    else if (F.why === 'error') g.ui.banner('Battle over', 'Something went wrong. Try again!', 2600);
    else if (won) { g.ui.banner('🏆 You won!', F.why === 'gaveup' ? `${F.foeName} gave up` : `You beat ${F.foeName}'s team!`, 3400); this.cheer(); this.prize(true); }
    else if (lost) { g.ui.banner('Good battle!', F.why === 'gaveup' ? 'You gave up this time' : `${F.foeName} won this time. Train up and try again!`, 3400); this.prize(false); }
    else g.ui.banner("It's a draw!", 'Both teams are worn out', 3000);
    if (g.save) g.save();
  }
  cheer() { const g = this.g, P = g.player.pos; g.audio.sfx('fanfare'); g.vfx.burst('confetti', tv.set(P.x, P.y + 2.2, P.z), 90); }
  prize(won) {
    const g = this.g; if (g.pvpDay !== g.dayCount) { g.pvpDay = g.dayCount; g.pvpN = 0; }
    g.pvpN = (g.pvpN | 0) + 1; if (g.pvpN > PRIZES_A_DAY) return;
    if (g.addCoins) setTimeout(() => g.addCoins(won ? 25 : 10), 1200); if (won && g.quests) g.quests.add('battle', 1);
  }

  // ---------------------------------------------------------------- the duel
  startDuel(o) {
    const g = this.g; const foeName = this.nameOf(o.foe);
    if (g.state === 'menu') { if (g.closeMenus) g.closeMenus(); else { g.ui.closePanels(); g.state = 'play'; } }
    this.duel = { foe: o.foe, me: o.me, foeName, mine: 0, theirs: 0, t: DUEL_TIME, cd: 3.4, lastCd: 9, hitCool: 0, over: false, marker: null };
    if (g.monsters) g.monsters.clearNear(g.player.pos, 40);
    g.ui.banner('🤺 Duel!', `First to ${DUEL_HITS} hits wins. Swing, shoot or just bonk ${foeName}!`, 2800); g.audio.sfx('battle');
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.7, 0.5) })); m.renderOrder = 5; g.scene.add(m); this.duel.marker = m;
  }
  updateDuel(dt) {
    const g = this.g, D = this.duel; const r = this.remote(D.foe); if (!r) { this.endDuel('left'); return; }
    if (D.marker) { D.marker.position.set(r.pos.x, r.pos.y + 2.55 + Math.sin(performance.now() * 0.006) * 0.12, r.pos.z); D.marker.rotation.y += dt * 3; }
    if (D.cd > 0) {
      D.cd -= dt; const c = Math.ceil(D.cd);
      if (c !== D.lastCd) { D.lastCd = c; g.audio.sfx(c > 0 ? 'click' : 'fanfare'); }
      g.ui.gameChip(c > 0 ? `🤺 Duel with <b>${D.foeName}</b> starts in <b>${c}</b>…` : '🤺 <b>Go!</b>');
      return;
    }
    D.hitCool = Math.max(0, D.hitCool - dt); D.t -= dt;
    g.ui.gameChip(`🤺 You <b>${D.mine}</b> – <b>${D.theirs}</b> ${D.foeName} · ⏱ ${clock(D.t)}`);
    if (D.t <= 0 && D.me === 1) { this.send(D.foe, { k: 'dend', a: D.mine, b: D.theirs }); this.endDuel('time'); }
    else if (D.t <= -5) this.endDuel('time'); // player 1's "time's up" never came
  }
  scoreHit() {
    const g = this.g, D = this.duel; if (!D || D.over || D.cd > 0 || D.hitCool > 0) return false;
    const r = this.remote(D.foe); if (!r) return false; const P = g.player.pos;
    D.hitCool = 0.6; D.mine++; this.send(D.foe, { k: 'hit', s: D.mine, f: [r2(P.x), r2(P.y), r2(P.z)] });
    const u = r.mat.userData.u; u.uFlashColor.value.setRGB(2.4, 0.5, 0.5); u.uFlash.value = 1.3;
    g.vfx.burst('fail', tv.set(r.pos.x, r.pos.y + 1.2, r.pos.z), 10); g.vfx.burst('sparkle', tv, 8); g.audio.sfx('hit');
    if (D.mine >= DUEL_HITS) { this.send(D.foe, { k: 'dend', a: D.mine, b: D.theirs }); this.endDuel('hits'); }
    return true;
  }
  // a click: bonk (or slash) your friend when they're right in front of you. Returns true when the click was used up.
  bonk(wd) {
    const g = this.g, D = this.duel; if (!D || D.over || D.cd > 0) return false; const r = this.remote(D.foe); if (!r || !r.has || r.ride) return false;
    const P = g.player; const eye = tv.set(P.pos.x, P.pos.y + 1.2, P.pos.z); const to = tv2.set(r.pos.x - eye.x, 0, r.pos.z - eye.z);
    const reach = (wd && wd.kind === 'melee' ? wd.reach : 2.4) + 0.6; const d = to.length() - 0.35;
    if (d > reach || Math.abs(r.pos.y + 0.9 - eye.y) > 2.2) return false;
    const look = g.camera.getWorldDirection(tv3).setY(0).normalize(); if (d > 0.6 && to.normalize().dot(look) < 0.45) return false;
    P.heldSwing = 1; P.throwT = 0.3; g.audio.sfx('swing'); this.scoreHit(); return true;
  }
  // my shots, blasts and flames can tag my friend too
  shotAt(pos) { const D = this.duel; if (!D || D.over || D.cd > 0) return false; const r = this.remote(D.foe); if (!r || r.ride) return false; if (tv.set(r.pos.x, r.pos.y + 0.9, r.pos.z).distanceTo(pos) < 0.8) { this.scoreHit(); return true; } return false; }
  blast(at, rad) { const D = this.duel; if (!D || D.over || D.cd > 0) return; const r = this.remote(D.foe); if (r && !r.ride && tv.set(r.pos.x, r.pos.y + 0.9, r.pos.z).distanceTo(at) < rad + 0.6) this.scoreHit(); }
  cone(from, dir, range) { const D = this.duel; if (!D || D.over || D.cd > 0) return; const r = this.remote(D.foe); if (!r || r.ride) return; const to = tv.set(r.pos.x, r.pos.y + 0.9, r.pos.z).sub(from); const d = to.length(); if (d < range + 0.5 && to.dot(dir) / (d || 1) > 0.85) this.scoreHit(); }
  onDuelMsg(m) {
    const g = this.g, D = this.duel, P = g.player;
    if (m.k === 'hit') {
      if (D.over) return; D.theirs = Math.max(D.theirs, m.s | 0);
      // a friendly bonk: a red flash and a little push, but no real damage
      if (g.health) g.health.hurtFx = 1; g.audio.sfx('hurt'); g.shake = Math.max(g.shake || 0, 0.3); if (g.buzz) g.buzz(40);
      if (Array.isArray(m.f) && !g.riding) { const dx = P.pos.x - m.f[0], dz = P.pos.z - m.f[2], L = Math.hypot(dx, dz) || 1; P.vel.x += (dx / L) * 5; P.vel.z += (dz / L) * 5; P.vel.y = Math.max(P.vel.y, 4); P.onGround = false; }
      if (D.theirs >= DUEL_HITS) setTimeout(() => { if (this.duel === D) this.endDuel('hits'); }, 1500); // in case their "duel over" got lost
    } else if (m.k === 'dend') { D.mine = m.b | 0; D.theirs = m.a | 0; this.endDuel(D.mine >= DUEL_HITS || D.theirs >= DUEL_HITS ? 'hits' : 'time'); }
  }
  endDuel(why) {
    const g = this.g, D = this.duel; if (!D || D.over) return; D.over = true; this.duel = null; g.ui.gameChip(null);
    if (D.marker) { g.scene.remove(D.marker); D.marker.geometry.dispose(); D.marker.material.dispose(); }
    if (why === 'left') { g.ui.banner('Duel over', `${D.foeName} left the game`, 2400); return; }
    if (D.mine > D.theirs) { g.ui.banner('🏆 You won the duel!', `${D.mine} – ${D.theirs} against ${D.foeName}`, 3400); this.cheer(); this.prize(true); }
    else if (D.mine < D.theirs) { g.ui.banner('Good duel!', `${D.foeName} won ${D.theirs} – ${D.mine}. Rematch?`, 3400); this.prize(false); }
    else g.ui.banner(why === 'time' ? "Time's up: it's a draw!" : "It's a draw!", `${D.mine} – ${D.theirs}`, 3000);
    if (g.save) g.save();
  }
}
