// The tank battle on Fossil Flats: four against four. Every tank that blows up is a point, the first team with ten has won. Crates come down on parachutes
// (repairs, a shield, three barrels at once, a fast gun, an air strike), whoever is hit too often leaves a black wreck, flies out with a parachute and is
// back a moment later. With friends you fight side by side or against each other: the one who starts it looks after the other drivers for everybody.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { Stand, blink, putAt } from '../fun/stand.js';
import { Lobby } from '../fun/lobby.js';
import { PAINT, TANK, barrelEnd, fireTank, tankModel } from '../war/tank.js';
import { Brain, FieldMap } from './brain.js';
import { BASE, BAYS } from './plan.js';
import { TankHud } from './hud.js';
import { DROPS, Drops } from './drops.js';
import { icon } from '../icons.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { RUNES } from '../blocks.js';
import { D, H } from '../world.js';

export const GOAL = 10, LEN = 300, SIDES = [{ name: 'Green team', short: 'Green', k: 6, css: '#5fd66a' }, { name: 'Red team', short: 'Red', k: 2, css: '#ff5a52' }];
const NAMES = ['Tata', 'Elea', 'Noah', 'Uncle Ted', 'Josh', 'Summer Rose', 'Harry', 'Uncle Smelly Bum', 'Jesse'], tv = new THREE.Vector3(), r2 = (v) => Math.round(v * 100) / 100;
const GOALS = [['n', 'Fight a battle', 'a red ruby', (m) => m.n >= 1], ['kills', 'Blow up five tanks in one battle', '2 Prism Orbs', (m) => (m.top || 0) >= 5], ['win', 'Win a battle', 'a rune', (m) => m.wins >= 1], ['safe', 'Win without losing your tank', '3 Evo Crystals', (m) => m.safe >= 1], ['own', 'Win three battles', 'your own tank!', (m) => m.wins >= 3]];
export class TankField {
  // (the dogfights over the Wild Isles are the same game with other vehicles: air/dogfight.js)
  constructor(g) { this.g = g; this.state = 'off'; this.crew = []; this.score = [0, 0]; this.lvl = 1; this.mine = 0; this.lead = true; this.out = []; this.cans = []; this.init(); }
  init() {
    const g = this.g; this.letter = 't'; this.ride = 'tank'; this.quest = 'tank'; this.F = g.world.flats || null; this.on = !!this.F; this.K = { mate: 0.4, mateUp: 0.62, foe: 0.1, foeUp: 0.86, cool: 7.6, mateHp: 190, foeHp: 170, foeAdd: 7, foeMax: 290, myHp: 300, flee: 0.24 }; if (!this.on) return; const F = (g.fun = g.fun || {}), me = (this.me = F.tanks = F.tanks && typeof F.tanks === 'object' ? F.tanks : {}); me.lvl = me.lvl || 1; me.goals = me.goals && typeof me.goals === 'object' ? me.goals : {}; me.paint = me.paint | 0; const mat = Shape.mat || (Shape.mat = new Shape().mesh().material);
    this.stand = new Stand(g, { name: 'Tank Battle', say: 'climb in and fight!', sub: 'Four against four on Fossil Flats', icon: 'tank', plate: 0x5a6238, edge: 0x3a4226, metal: 0x4b505a, bg: '#20280f', col: '#a8c85a', flag: (x, y) => ((x * 3 + y * 5 + ((x * y) % 3)) % 4 < 2 ? [0.06, 0.1, 0.03] : [0.2, 0.24, 0.09]), model: () => { const m = tankModel(mat, this.me.paint).root; m.scale.setScalar(0.74); return m; } });
    this.hud = new TankHud(g, this); this.drops = new Drops(g, this); this.root = new THREE.Group(); g.scene.add(this.root);
    this.lobby = new Lobby(g, { key: 't', icon: 'tank', busy: () => this.fighting && this.state !== 'over', me: () => this.me.paint, ask: (n, q) => ({ title: q === 'vs' ? `${n} wants to fight you!` : `${n} needs you in the tank battle!`, say: q === 'vs' ? 'One team each, tank against tank. Nobody gets hurt: whoever is hit flies out with a parachute.' : 'You two together against the red tanks on Fossil Flats.' }), data: (L, q) => this.plan(L, q), go: (L, id, d, lead, from) => this.go(() => this.start(d, lead, id, from)) });
  }
  get fighting() { return this.state !== 'off'; } get busy() { return this.fighting; }
  get touch() { return !!(this.g.touchUI && this.g.touchUI.on); }
  // ---------------------------------------------------------------- the question what you would like to do
  where(P) { return this.on && !this.fighting && !this.fading && this.stand.near(P); }
  prompt(P) { return this.where(P) ? [['E', 'Tank Battle']] : []; }
  interact(P) { if (!this.where(P)) return false; this.menu(); return true; }
  menu() {
    const me = this.me, M = this.lobby.mates(), one = M.length === 1 ? M[0].name : 'your friends', tiles = [[icon('tank'), me.lvl > 1 ? `Battle ${me.lvl}` : 'Battle!', me.n ? 'They get better every time you win' : 'You and three friends against four', () => this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', me.paint]], 'with'), true, 0)), 1]]; if (M.length) { tiles.push([icon('friends'), `Together with ${one}`, 'On the same side', () => this.lobby.invite('with'), 1]); tiles.push([icon('swords'), `Against ${one}`, 'Who is better?', () => this.lobby.invite('vs')]); } tiles.push([icon('target'), 'Just drive', 'Look round, shoot at old tin cans', () => this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', me.paint]], 'free'), true, 0))]);
    const T = this.touch; this.panel({ title: 'Tank Battle', say: !me.n ? `The first team that blows up ten tanks has won. Look around to aim. ${T ? 'Fire! is the big gun, Gun the machine gun, and Rocket finds its own way.' : 'Click: the big gun. Right mouse button: machine gun. Space: rockets.'}` : `${me.wins ? `You have won ${me.wins} battle${me.wins > 1 ? 's' : ''}` : 'You have not won yet'}, and your best is ${me.top || 0} tank${me.top === 1 ? '' : 's'} in one battle.${me.goals.own ? '' : me.wins ? ` ${3 - me.wins} more and you get a tank of your own!` : ''}`, body: this.body(), first: true, tiles });
  }
  body() { const me = this.me; return `<div class="fkl"><b>Your tank</b><div class="paints">${PAINT.map((c, i) => `<button data-paint="${i}" class="${i === me.paint ? 'on' : ''}" aria-label="Colour ${i + 1}" style="background:linear-gradient(135deg, #${c[0].toString(16).padStart(6, '0')} 55%, #${c[2].toString(16).padStart(6, '0')} 56%)"></button>`).join('')}</div></div><div class="fkl"><b>To win here</b>${GOALS.map(([k, t, p]) => `<div class="${me.goals[k] ? 'ok' : ''}"><span>${me.goals[k] ? '✓' : '○'} ${t}</span>${me.goals[k] ? '' : `<small>${p}</small>`}</div>`).join('')}</div>`; }
  panel(o) { const g = this.g; if (!g.folk) return; g.folk.panel(null, { word: null, bye: false, ...o }); const el = document.getElementById('pause'); if (el) el.querySelectorAll('[data-paint]').forEach((b) => { b.onclick = () => { this.me.paint = +b.dataset.paint; g.audio.sfx('click'); el.querySelectorAll('[data-paint]').forEach((q) => q.classList.toggle('on', q === b)); this.stand.show(); }; }); }
  go(fn) { if (this.fading) return; this.fading = true; this.timer = blink(() => { this.fading = false; fn(); }, () => { this.fading = false; return this.g.games.includes(this); }); }
  exit() { return [this.mode === 'free' ? 'Back to the camp' : 'Leave the battle', () => this.go(() => this.camp())]; }
  camp() { this.end0(); putAt(this.g, this.stand.front, this.stand.h + Math.PI); }
  home(P, other) { if (!this.on || !(this.fighting && !other) && !(other && Math.hypot(P.x - this.F.x, P.z - this.F.z) < 44)) return null; const q = this.stand.front; return { x: q.x, y: q.y + 0.1, z: q.z }; }

  // ================================================================ who fights
  // players: [[their number, name, paint]]. mode: 'with' (all on one side), 'vs' (one team each), 'free' (nobody else)
  plan(players, mode) {
    const used = players.map((p) => String(p[1]).toLowerCase()), names = NAMES.filter((n) => !used.includes(n.toLowerCase())), C = [], side = (i) => (mode === 'vs' ? i & 1 : 0); players.slice(0, 4).forEach((p, i) => C.push([i, side(i), p[1], p[2] | 0, p[0]])); if (mode !== 'free') { let k = 0; for (const s of [0, 1]) while (C.filter((c) => c[1] === s).length < 4) { C.push([C.length, s, names[k++ % names.length], s === 0 ? [0, 6, 1, 6][C.length % 4] : 2, -1]); } } return { mode, lvl: this.me.lvl, C };
  }
  start(d, lead, id = 0, from) {
    const g = this.g; if (!d || !Array.isArray(d.C)) return; this.end0(); if (g.riding) g.vehicles.dismount(true); this.mode = d.mode; this.lead = !!lead; this.boss = from; this.id = id; this.lvl = clamp(d.lvl | 0 || 1, 1, 20); this.score = [0, 0]; this.t = LEN; this.state = 'count'; this.tidy(); this.ct = 3.99; this.over = null; this.said = false; this.lost = 0; this.my = 0; this.sendT = 0; this.feedN = 0; const mine = d.C.find((c) => c[4] === this.lobby.myId) || d.C[0]; this.mine = mine[1]; this.map = this.look(); this.scanT = 4;
    this.crew = d.C.map(([i, side, name, k, peer]) => ({ id: i, side, name, k: peer >= 0 ? k : SIDES[side].k === 2 ? 2 : k, peer, who: i === mine[0] ? 'me' : peer >= 0 ? 'mate' : 'ai', v: null, hp: 1, max: 1, dead: 0, kills: 0, deaths: 0, shield: 0, triple: 0, rapid: 0, brain: null, tg: null })); for (const c of this.crew) this.spawn(c); this.drops.clear(); this.drops.t = 9; this.hud.show(true); g.audio.sfx('horn', 0.7); if (this.mode === 'free') { this.state = 'run'; this.hud.big('Off you go!', 'Shoot at whatever you like. In the night it is all mended.'); this.tins(); }
  }
  look() { return new FieldMap(this.g, this.F); }
  bay(c) { const L = this.crew.filter((q) => q.side === c.side), i = L.indexOf(c), s = c.side === this.south ? 1 : -1; return { x: this.F.x + BAYS[i & 3] * (s > 0 ? 1 : -1), z: this.F.z + BASE * s, h: s > 0 ? Math.PI : 0 }; }
  get south() { return 0; }
  up(c) { if (c.dead > 0) return false; if (c.who === 'mate') { const r = this.remote(c); return !!(r && r.ride === this.ride); } return !!c.v; }
  remote(c) { const n = this.g.net; return n && n.active ? n.remotes.get(c.peer) : null; }
  posOf(c) { if (c.who === 'mate') { const r = this.remote(c); return r ? r.pos : tv; } return c.v ? c.v.pos : tv; }
  velOf(c) { return c.v ? c.v.vel : { x: 0, y: 0, z: 0 }; }
  spawn(c) {
    const g = this.g, b = this.bay(c), y = g.world.floorBelow(b.x, this.F.y + 3, b.z, 12); c.dead = 0; c.max = c.who === 'ai' ? (c.side === this.mine ? this.K.mateHp : Math.min(this.K.foeMax, this.K.foeHp + this.lvl * this.K.foeAdd)) : this.K.myHp; c.hp = c.max; c.shield = this.state === 'run' ? 3 : 0; c.triple = c.rapid = 0; if (c.who !== 'mate') {
      const v = (c.v = new g.vehicleClass(g, 'tank', b.x, y > 0 ? y : this.F.y, b.z, b.h, c.k)); v.tu = b.h; v.h = b.h; v.free = true; v.tf = c; v.maxHp = c.max; v.hp = c.max; v.damage = (n) => this.hurt(c, n, { by: 'splash' }); v.hurt = (n, o) => this.hurt(c, n, o || {}); if (c.who === 'me') { v.rental = true; v.club = 'war'; v.keepMsg = 'It belongs to your team. Win three battles and you get your own!'; g.vehicles.list.push(v); g.vehicles.mount(v); v.tu = b.h; g.player.yaw = b.h + Math.PI; g.player.pitch = -0.12; g.player.camInit = false; } else { v.foe = c.side !== this.mine; c.brain = this.lead ? new Brain(this, c) : null; if (!this.lead) { v.ghost = true; c.to = { x: b.x, y: v.pos.y, z: b.z, h: b.h, tu: b.h, el: 0, sp: 0 }; } }
    }
    if (c.who !== 'me') { if (c.tg) g.war.targets.delete(c.tg); const T = this; c.tg = { get alive() { return T.up(c); }, mine: c.side === this.mine, radius: 1.9, center: (o) => { const p = T.posOf(c); return o.set(p.x, p.y + 1.25, p.z); }, get vel() { return T.velOf(c); }, hitTest: (p, e) => T.box(c, p, e), hurt: (n, o) => T.hurt(c, n, o || {}) }; g.war.targets.add(c.tg); }
  }
  // at home you are mended, but not while somebody is still hitting you
  garage(c, dt) { const v = c.v, b = this.bay(c); if (c.who === 'me') this.still = Math.abs(v.speed) > 1.2 || v.cool > 0 || c.hitT < 3 ? 0 : (this.still || 0) + dt; c.hitT = (c.hitT ?? 9) + dt; if (c.hp >= c.max || c.hitT < 2.2 || Math.hypot(b.x - v.pos.x, b.z - v.pos.z) > 9 || Math.abs(v.pos.z - this.F.z) < 17.5) return; c.hp = Math.min(c.max, c.hp + dt * 22); v.hp = c.hp; this.mend(c, dt); }
  // before every battle all walls stand again
  tidy() { const w = this.g.world, F = this.F; for (const i of [...w.hurt.keys()]) { const y = i % H, k = (i - y) / H, z = k % D, x = (k - z) / D; if (Math.abs(x - F.x) < 46 && Math.abs(z - F.z) < 46 && w.healBlock(i)) this.g.updateMapPixel(x, z); } if (this.g.war.soot) this.g.war.soot.check(w, true); }
  box(c, p, e) { const q = this.posOf(c), h = c.v ? c.v.h : (this.remote(c) || {}).h || 0, dx = p.x - q.x, dz = p.z - q.z, a = dx * Math.sin(h) + dz * Math.cos(h), b = dx * Math.cos(h) - dz * Math.sin(h), y = p.y - q.y; return Math.abs(a) < 2.5 + e && Math.abs(b) < 1.6 + e && y > -0.3 && y < 2.5 + e; }
  own(c) { return c.who === 'me' || (c.who === 'ai' && this.lead); }
  // can nothing happen to you (when you only drive about)? How many points win?
  get soft() { return this.mode === 'free'; } get goal() { return GOAL; }

  // ================================================================ hits and points
  hurt(c, n, o) {
    if (this.state !== 'run' || c.dead > 0 || !(n > 0)) return; const g = this.g, by = o.by === 'player' ? this.crew.find((q) => q.who === 'me') : o.n ? this.crew[o.n - 1] : null; if (by && by.side === c.side && by !== c) return; if (by === c && o.by === 'player') return; if (o.blast) n *= 0.6; if (this.soft && c.who === 'me') return;
    if (!this.own(c)) { this.say({ a: 'h', i: c.id, n: Math.round(n), b: by ? by.id : -1 }); if (c.v) this.flash(c); if (by && by.who === 'me') this.hud.hit(); return; } if (c.shield > 0) { c.ring = 0.4; if (g.audio.near) g.audio.near('ping', this.posOf(c), 1, 1, 60); return; }
    if (c.who === 'me') { n *= clamp(0.5 + this.lvl * 0.06, 0.5, 1.1); if (g.shake !== undefined) g.shake = Math.max(g.shake || 0, 0.4); g.audio.sfx('armor', 0.9); this.hud.hurt(o.from); } else if (by && by.who === 'me') { this.hud.hit(); if (o.shot === 'bullet') n *= 0.8; } else if (this.K.among) n *= this.K.among; c.hp -= n; c.hitT = 0; c.last = by || c.last; c.v.hp = Math.max(1, c.hp); this.flash(c); if (c.hp <= 0) this.kill(c, by || c.last);
  }
  flash(c) { const u = c.v.mat.userData.u; u.uFlashColor.value.setRGB(2, 0.6, 0.4); u.uFlash.value = 1; }
  kill(c, by, told) {
    const g = this.g; if (c.dead > 0) return; if (!told) this.say({ a: 'k', i: c.id, b: by ? by.id : -1 }); c.deaths++; this.score[1 - c.side]++; if (by && by !== c) by.kills++; c.dead = 5.2; c.last = null; const p = this.posOf(c).clone(); p.y += 0.9; this.hud.feed(by && by !== c ? by : null, c); g.combat.explodeFx(p, 1.15); g.audio.sfx('boom', clamp(1.1 - p.distanceTo(g.player.pos) / 90, 0.2, 1));
    if (c.v) { const v = c.v; if (c.who === 'me') { g.vehicles.dismount(true); const i = g.vehicles.list.indexOf(v); if (i >= 0) g.vehicles.list.splice(i, 1); } v.ai = null; c.v = null; v.vel.multiplyScalar(0.4); if (!(g.wrecks && g.wrecks.add(v))) v.dispose(); }
    if (c.who === 'me') { this.lost++; const P = g.player; P.pos.set(p.x, p.y + 1.6, p.z); P.vel.set(rand(-2, 2), 17, rand(-2, 2)); P.onGround = false; P.tumbleT = 0.8; if (g.chute) g.chute.thrown(); g.audio.sfx('boing', 0.8); this.hud.big(by && by !== c ? `${by.name} got you!` : 'Boom!', 'A new tank is waiting for you'); } else if (by && by.who === 'me') { this.my++; g.audio.sfx('levelup'); this.hud.big(`You got ${c.name}!`, '', 1.3); g.addCoins(5); } if (this.lead && this.mode !== 'free' && this.score[1 - c.side] >= this.goal) this.finish();
  }
  // somebody presses the trigger (the others, not you)
  fire(c) { const foe = c.side !== this.mine; fireTank(c.v, { foe, by: 'mate', n: c.id + 1, cool: 1.2, spread: 0.003, dmg: foe ? 40 : 44 }); }

  // ================================================================ from beginning to end
  finish() { if (this.state !== 'run') return; this.say({ a: 'e', s: this.score }); this.ended(); }
  ended() {
    const g = this.g, me = this.me, s = this.score, win = s[this.mine] > s[1 - this.mine], my = this.crew.find((c) => c.who === 'me'), coins = my.kills * 12 + (win ? 70 + this.lvl * 8 : 25); this.state = 'over'; this.ot = 0; this.over = { win, tie: s[0] === s[1], coins, kills: my.kills, lvl: this.lvl }; for (const c of this.crew) { c.brain = null; if (c.v) c.v.ai = { fwd: 0, turn: 0 }; } me.n = (me.n || 0) + 1; me.top = Math.max(me.top || 0, my.kills); if (win) { me.wins = (me.wins || 0) + 1; if (!my.deaths) me.safe = (me.safe || 0) + 1; if (this.mode !== 'vs') me.lvl = Math.min(20, me.lvl + 1); } else if (this.mode !== 'vs') me.lvl = Math.max(1, me.lvl - 1); g.addCoins(coins); g.quests && g.quests.add(this.quest, 1); g.audio.sfx(win ? 'fanfare' : 'ding'); this.hud.big(win ? 'Victory!' : s[0] === s[1] ? 'A draw!' : `The ${SIDES[1 - this.mine].name.toLowerCase()} has won`, `${s[this.mine]} to ${s[1 - this.mine]}`, 3.4); if (win) for (let i = 0; i < 7; i++) setTimeout(() => { if (this.state === 'over') g.vfx.burst('success', tv.set(g.player.pos.x + rand(-5, 5), g.player.pos.y + rand(3, 6), g.player.pos.z + rand(-5, 5)), 26, { speed: 1 }); }, i * 220); if (g.save) g.save();
  }
  table() { const L = [...this.crew].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths); return `<div class="rtab tk">${[this.mine, 1 - this.mine].map((s) => `<section><h4 style="color:${SIDES[s].css}">${SIDES[s].name}<b>${this.score[s]}</b></h4>${L.filter((c) => c.side === s).map((c) => `<div class="${c.who === 'me' ? 'me' : ''}"><i style="background:${SIDES[s].css}"></i><span>${c.name}</span><small>${c.kills} hit · ${c.deaths} lost</small></div>`).join('')}</section>`).join('')}</div>`; }
  results() {
    const o = this.over, M = this.lobby.mates(), again = this.id && M.length, tiles = [[icon('tank'), again ? 'Once more together' : o.win ? `On to battle ${this.me.lvl}` : 'Once more!', '', () => (again ? (this.end0(), this.lobby.invite(this.mode)) : this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', this.me.paint]], 'with'), true, 0))), 1], [icon('tent'), 'Back to the camp', '', () => this.go(() => this.camp())]]; this.panel({ title: o.win ? 'Victory!' : o.tie ? 'A draw!' : 'Next time you will get them!', say: `+${o.coins} coins · you blew up ${o.kills} tank${o.kills === 1 ? '' : 's'}`, body: this.table(), tiles });
  }
  stop() { const free = this.mode === 'free'; this.panel({ title: free ? 'Fossil Flats' : 'Stop this battle?', say: free ? 'Where would you like to go?' : 'Your team still needs you!', tiles: [[icon('play'), 'Keep going', '', () => 0, 1], ...(free ? [[icon('tank'), 'Battle!', '', () => this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', this.me.paint]], 'with'), true, 0))]] : []), [icon('tent'), 'Back to the camp', '', () => this.go(() => this.camp())]] }); }
  goals() { const g = this.g, me = this.me, R = RUNES[((me.n || 0) + g.dayCount) % RUNES.length]; for (const [k, t, p, ok] of this.GOALS || GOALS) if (!me.goals[k] && ok(me)) { me.goals[k] = 1; const I = { n: ['ruby', 1], kills: ['prism', 2], win: [R, 1], safe: ['evo_crystal', 3], stars: ['evo_crystal', 3], own: [this.ride, 1] }[k]; g.inv.add(...I); if (k === 'own') { g.inv.add('fuel', 5); setTimeout(() => { g.ui.banner(this.ride === 'tank' ? 'A tank of your own!' : 'A fighter jet of your own!', 'It is in your bag. Put it down on any island and climb in!', 5200); g.audio.sfx('fanfare'); }, 2600); } g.ui.toast(`${t}: you get ${p}`, 'bonus', g.itemIcon(I[0])); if (g.save) g.save(); } }
  // old oil drums to shoot at when you are on your own
  tins() { this.cans = []; for (let i = 0; i < 9; i++) this.can(); }
  can() { const g = this.g, i = this.map.random(26, this.F), S = new Shape(), x = this.map.x(i), z = this.map.z(i), y = g.world.floorBelow(x, this.F.y + 6, z, 14), c = [0xd8482e, 0x2f6fd0, 0xe8b02a][(Math.random() * 3) | 0]; S.pole([0, 0, 0], [0, 1.25, 0], 0.45, c, { sides: 14 }); for (const q of [0.04, 0.42, 0.82, 1.22]) S.ring([0, q, 0], 0.45, 0.04, 0.06, 0x8a93a6, { axis: 'y', n: 14 }); S.disc([0, 1.26, 0], 0.44, 0x9aa4b4, { n: 14 }); const m = S.mesh(Shape.mat); m.position.set(x, y, z); this.root.add(m); const t = { alive: true, mine: false, radius: 0.8, center: (o) => o.set(x, y + 0.7, z), hurt: () => { if (!t.alive) return; t.alive = false; g.war.targets.delete(t); this.root.remove(m); m.geometry.dispose(); g.combat.explodeFx(new THREE.Vector3(x, y + 0.6, z), 0.7); g.audio.sfx('boom', 0.6); g.addCoins(1); this.my++; if (this.state === 'run' && this.mode === 'free') setTimeout(() => { if (this.state === 'run' && this.mode === 'free') this.can(); }, 4000); }, gone: () => { g.war.targets.delete(t); this.root.remove(m); m.geometry.dispose(); } }; g.war.targets.add(t); this.cans.push(t); }

  // ================================================================ with friends
  say(d) { if (this.id) this.out.push(d); }
  net(from, d) {
    if (!this.on || d.k !== this.letter) return false; if (this.lobby.net(from, d)) return true; if (d.id !== this.id || !this.fighting) return true; const C = this.crew, c = C[d.i];
    if (d.a === 'm' && !this.lead && Array.isArray(d.c)) { this.t = +d.t || 0; this.heard = 0; if (Array.isArray(d.s)) this.score = [d.s[0] | 0, d.s[1] | 0]; if (d.w && this.state === 'count') { this.state = 'run'; this.hud.big('Go!', '', 1); } for (let k = 0; k + 8 < d.c.length; k += 9) { const q = C[d.c[k]]; if (!q || q.who !== 'ai') continue; const hp = d.c[k + 8]; if (hp <= 0) continue; if (!q.v && !(q.dead > 0.6)) this.spawn(q); if (!q.v) continue; q.to = this.unpack(d.c, k); q.hp = (hp / 100) * q.max; q.v.hp = q.hp; } }
    else if (d.a === 'h' && c && this.own(c)) this.hurt(c, +d.n || 0, { n: (d.b | 0) + 1 }); else if (d.a === 'k' && c) this.kill(c, C[d.b] || null, true); else if (d.a === 'e' && this.state === 'run') { if (Array.isArray(d.s)) this.score = [d.s[0] | 0, d.s[1] | 0]; this.ended(); }
    else if (d.a === 'u' && c) { c.dead = 0; c.shield = 3; } else if (d.a === 'd') this.drops.net(d); else if (d.a === 'x') { const q = C.find((e) => e.peer === from); if (from === this.boss && !this.lead && this.state !== 'over') { this.g.ui.toast(`${this.lobby.nameOf(from)} has gone home${this.mode === 'free' ? '' : '. The battle is over.'}`, 'fail'); this.go(() => this.camp()); } else if (q) { this.g.ui.toast(`${q.name} has left the battle`, 'fail'); if (q.tg) this.g.war.targets.delete(q.tg); q.peer = -1; q.who = this.lead ? 'ai' : 'ai'; if (this.lead && this.state === 'run') this.spawn(q); } } return true;
  }
  flush() { const n = this.g.net; if (!this.out.length) return; if (!n || !n.active) { this.out.length = 0; return; } if (n.applying) return; for (const m of this.out.splice(0)) this.g.war.tell({ k: this.letter, id: this.id, ...m }); }
  pack(v) { return [Math.round((v.tu ?? v.h) * 100), Math.round((v.el || 0) * 100)]; }
  unpack(c, k) { return { x: c[k + 1] / 20, y: c[k + 2] / 20, z: c[k + 3] / 20, h: c[k + 4] / 100, tu: c[k + 5] / 100, el: c[k + 6] / 100, sp: c[k + 7] / 10 }; }
  sync(dt) { this.sendT -= dt; if (this.sendT > 0 || !this.id || !this.lead) return; this.sendT = 0.12; const c = []; for (const q of this.crew) if (q.who === 'ai') { const v = q.v; if (v) c.push(q.id, Math.round(v.pos.x * 20), Math.round(v.pos.y * 20), Math.round(v.pos.z * 20), Math.round(v.h * 100), ...this.pack(v), Math.round(v.speed * 10), Math.max(1, Math.round((q.hp / q.max) * 100))); else c.push(q.id, 0, 0, 0, 0, 0, 0, 0, 0); } this.say({ a: 'm', t: r2(this.t), s: this.score, w: this.state === 'run' ? 1 : 0, c }); }

  // ================================================================ every moment
  update(dt) {
    if (!this.on) return; const g = this.g; this.stand.update(dt); this.lobby.update(dt); if (!this.fighting) { this.flush(); return; } const my = this.crew.find((c) => c.who === 'me'); this.wait = this.state !== 'run';
    if (this.state === 'count') { const a = Math.floor(this.ct); this.ct -= dt; const b = Math.floor(this.ct); if (a !== b && b > 0) { this.hud.big(String(b), '', 0.8); g.audio.sfx('beep', 0.7); } if (my.v) { my.v.speed = 0; my.v.crashT = 0.1; } if (this.ct <= 0.2 && this.lead) { this.state = 'run'; this.hud.big('Go!', '', 1); g.audio.sfx('horn'); } }
    if (this.state === 'run' && this.mode !== 'free') { if (this.lead || this.id) this.t = Math.max(0, this.t - dt); if (this.t <= 0 && this.lead) this.finish(); } if (!this.lead) { this.heard = (this.heard || 0) + dt; }
    if ((this.scanT -= dt) <= 0) { this.scanT = 6; if (this.lead) this.map.scan(); }
    for (const c of this.crew) {
      for (const k of ['shield', 'triple', 'rapid']) if (c[k] > 0) c[k] -= dt; if (c.dead > 0) { c.dead -= dt; if (c.dead <= 0) { if (c.who === 'me') { if (this.state === 'run' && !this.fading) { this.fading = true; this.timer = blink(() => { this.fading = false; if (this.state === 'run') { this.spawn(c); this.say({ a: 'u', i: c.id }); } }, () => { this.fading = false; return this.g.games.includes(this); }); } else c.dead = 0.2; } else if (c.who === 'ai' && this.lead && this.state === 'run') this.spawn(c); else if (c.who === 'ai') c.dead = this.lead ? 0.2 : 0; } continue; }
      if (c.who === 'mate' || !c.v) { this.bubble(c, dt); continue; } const v = c.v; if (c.who === 'me') { if (g.riding !== v && this.state !== 'over') { if (!this.asked) { this.asked = 1; if (!g.riding) g.vehicles.mount(v); } } else this.asked = 0; if (this.state === 'run') { this.garage(c, dt); } }
      else if (this.lead) { if (c.brain && this.state === 'run') { c.brain.update(dt); this.garage(c, dt); } else v.ai = v.ai || { fwd: 0, turn: 0 }; v.update(dt, null); } else this.follow(c, dt); this.bubble(c, dt);
    }
    this.drops.update(dt); this.sync(dt); if (this.state === 'over') { this.ot += dt; if (this.ot > 4 && !this.said && g.state === 'play') { this.said = true; this.shut = 0; this.goals(); this.results(); } else if (this.said && g.state === 'play' && !this.fading && !this.lobby.open && (this.shut += dt) > 1) { this.shut = 0; this.go(() => this.camp()); } /* (closed with the X: back to the camp) */ } this.hud.update(dt); this.flush();
  }
  mend(c, dt) { if (Math.random() < dt * 5) this.g.vfx.burst('sparkle', tv.set(c.v.pos.x + rand(-1.4, 1.4), c.v.pos.y + rand(0.8, 2.4), c.v.pos.z + rand(-1.8, 1.8)), 2); }
  // on a friend's device the others only do what they are told
  follow(c, dt) { const v = c.v, t = c.to; if (!t) return; const k = 1 - Math.exp(-9 * dt); t.x += Math.sin(t.h) * t.sp * dt; t.z += Math.cos(t.h) * t.sp * dt; if (Math.hypot(t.x - v.pos.x, t.z - v.pos.z) > 9) v.pos.set(t.x, t.y, t.z); v.pos.x += (t.x - v.pos.x) * k; v.pos.y += (t.y - v.pos.y) * k; v.pos.z += (t.z - v.pos.z) * k; v.h += angleDiff(v.h, t.h) * k; v.tu = (v.tu ?? v.h) + angleDiff(v.tu ?? v.h, t.tu) * k; v.el = damp(v.el || 0, t.el, 9, dt); v.speed = t.sp; v.vel.set(Math.sin(v.h) * t.sp, 0, Math.cos(v.h) * t.sp); v.root.rotation.set(0, v.h, 0); TANK.pose(v, [angleDiff(v.h, v.tu), v.el, 0, v.speed], dt); const u = v.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); }
  // the blue bubble of a shield
  bubble(c, dt) { const on = c.shield > 0 && this.up(c); if (!on) { if (c.bub) { this.root.remove(c.bub); c.bub = null; } return; } if (!c.bub) { this.bmat = this.bmat || new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.9, 1.6), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); this.bgeo = this.bgeo || new THREE.SphereGeometry(3, 20, 12); c.bub = new THREE.Mesh(this.bgeo, this.bmat); this.root.add(c.bub); } const p = this.posOf(c); if (c.ring > 0) c.ring -= dt; c.bub.position.set(p.x, p.y + 1.1, p.z); c.bub.scale.setScalar((c.shield < 1.5 && (c.shield * 6) % 1 < 0.4 ? 0.001 : 1) * (1 + (c.ring > 0 ? 0.12 : 0))); }
  // E in the tank
  // (only after you have stood still for a while: nobody wants a question in the middle of the screen in a battle)
  riding() { const v = this.g.riding, c = v && v.tf; return c && this.still > (this.mode === 'free' ? 1.5 : 5) && this.state === 'run' ? [['E', this.mode === 'free' ? 'Stop' : 'Leave the battle']] : []; }
  key() { if (this.state === 'run') this.stop(); }
  dots() { return this.fighting ? this.crew.filter((c) => c.who !== 'me' && this.up(c)).map((c) => ({ p: this.posOf(c), css: SIDES[c.side].css })) : null; }
  // everything away again
  end0() {
    const g = this.g; if (this.id && this.state !== 'off') { this.say({ a: 'x' }); this.flush(); } for (const c of this.crew) { if (c.tg) g.war.targets.delete(c.tg); if (c.bub) this.root.remove(c.bub); const v = c.v; if (!v) continue; if (g.riding === v) g.vehicles.dismount(true); const i = g.vehicles.list.indexOf(v); if (i >= 0) g.vehicles.list.splice(i, 1); v.dispose(); c.v = null; } this.crew = []; for (const t of this.cans || []) if (t.alive) t.gone(); this.cans = []; if (this.drops) this.drops.clear(); if (this.hud) this.hud.show(false); this.state = 'off'; this.id = 0;
  }
  clear() { clearTimeout(this.timer); if (this.on) { this.end0(); this.hud.dispose(); this.stand.clear(); this.g.scene.remove(this.root); } this.on = false; }
}
void barrelEnd; void DROPS;
