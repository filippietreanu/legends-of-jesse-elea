// The races of an island: a stand not far from the camp with a car to look at, the question what you would like to do, everything you have won, and racing
// together with friends. What belongs to you is in g.fun[kind]: { lvl, wins, n, best, pos, paint, goals }.
import { Racing } from './race.js';
import { RaceHud, clock, nth } from './racehud.js';
import { TEAMS, racerModel } from './cars.js';
import { PAINTS, bikeModel } from '../war/wheels.js';
import { Stand, blink, putAt } from '../fun/stand.js';
import { Shape } from '../drac/kit.js';
import { icon } from '../icons.js';
import { RUNES } from '../blocks.js';
import { clamp } from '../util.js';

const css = (c) => `#${c.toString(16).padStart(6, '0')}`, r1 = (v) => Math.round(v * 10) / 10;
const SLOTS = [4, 5, 2, 3, 6, 7, 0, 1]; // where you and your friends stand on the grid: next to each other, in the middle
// what there is to win on each track, once each. test(me, over): done?
const GOALS = {
  f1: [['n', 'Finish a race', 'a red ruby', (m) => m.n >= 1], ['pod', 'Come first, second or third', '2 Prism Orbs', (m) => (m.pos || 9) <= 3], ['win', 'Win a race', 'a rune', (m) => m.wins >= 1], ['lap', 'Drive a lap in under {par}', '3 Evo Crystals', (m, R) => m.best && m.best < R.par], ['own', 'Win three races', 'your own racing car!', (m) => m.wins >= 3]],
  moto: [['n', 'Finish a race', 'a red ruby', (m) => m.n >= 1], ['flip', 'Turn over in the air and land on your wheels', '2 Prism Orbs', (m) => m.flips >= 1], ['win', 'Win a race', 'a rune', (m) => m.wins >= 1], ['lap', 'Ride a lap in under {par}', '3 Evo Crystals', (m, R) => m.best && m.best < R.par], ['own', 'Win three races', 'your own motocross bike!', (m) => m.wins >= 3]],
};
export class RaceClub {
  constructor(g) {
    this.g = g; const w = g.world; this.on = !!w.track; this.out = []; this.t = 0; this.ask = null; this.wait = 0; this.said = null; if (!this.on) return;
    this.kind = w.trackKind; const F = (g.fun = g.fun || {}); this.me = F[this.kind] = F[this.kind] && typeof F[this.kind] === 'object' ? F[this.kind] : {}; const me = this.me; me.goals = me.goals && typeof me.goals === 'object' ? me.goals : {}; me.paint = me.paint | 0;
    const R = (this.R = new Racing(g, this.kind, me)); this.hud = R.hud = new RaceHud(g); R.tell = (d) => this.out.push(d); R.landing = (n) => { if (n > 0) { me.flips = (me.flips || 0) + n; this.goals(); } }; this.booth();
    { const p = new Path2D(), t = w.track; for (let i = 0; i <= t.n; i += 2) { const j = i % t.n; if (i) p.lineTo(t.X[j], t.Z[j]); else p.moveTo(t.X[j], t.Z[j]); } p.closePath(); w.trackLine = p; }
  }
  get racing() { return this.on && this.R.on; } get busy() { return this.racing; }
  get touch() { return !!(this.g.touchUI && this.g.touchUI.on); }
  get name() { return this.R.R.name; }

  // ---------------------------------------------------------------- the stand near the camp
  booth() { const f1 = this.kind === 'f1', mat = Shape.mat || (Shape.mat = new Shape().mesh().material); this.stand = new Stand(this.g, { name: this.name, say: 'step up and race!', sub: f1 ? 'Race against seven drivers' : 'Race over the dunes', icon: 'flag', plate: f1 ? 0x2c2f3a : 0xc99a5e, edge: f1 ? 0xe8322e : 0x8a5a34, metal: f1 ? 0xd5dbe6 : 0x7a4a26, bg: f1 ? '#11131a' : '#5a3818', model: () => (f1 ? racerModel(mat, this.me.paint) : bikeModel(mat, this.me.paint)).root }); this.at = this.stand.at; this.h = this.stand.h; }
  // where you are: 'stand', 'yard' or nowhere near
  where(P) { if (!this.on || this.racing || this.fading) return null; if (this.stand.near(P)) return 'stand'; const R = this.R, d = R.door; if (Math.abs(P.y - d.y) > 2.5) return null; return Math.hypot(P.x - d.x, P.z - d.z) < 3.4 || R.show.some((c) => Math.hypot(P.x - c.x, P.z - c.z) < 3.6) ? 'yard' : null; }
  prompt(P) { const w = this.where(P); return w === 'stand' ? [['E', this.name]] : w === 'yard' ? [['E', 'Race!']] : []; }
  interact(P) { const w = this.where(P); if (!w) return false; this.menu(w); return true; }
  // what stands at the bottom of the screen while you sit in the car
  riding() { const R = this.R; return R.state === 'wait' && R.lead ? [['E', 'Start now']] : R.state === 'grid' ? [] : Math.abs(R.v ? R.v.speed : 9) < 3 && !(R.goT < 5) ? [['E', R.mode === 'race' ? 'Leave the race' : 'Stop']] : []; }
  key() { const R = this.R; if (R.state === 'wait' && R.lead) { this.wait = Math.min(this.wait, 0.05); return; } if (R.state === 'wait' || R.state === 'grid') return; this.stop(); }

  // ---------------------------------------------------------------- questions
  menu(from) {
    const g = this.g, me = this.me, f1 = this.kind === 'f1', T = this.touch, mates = this.mates(), first = !me.n, own = me.goals.own, tiles = [[icon('flag'), first ? 'Race!' : me.lvl > 1 ? `Cup ${me.lvl}` : 'Race!', first ? 'Three laps, seven drivers' : 'The others get faster', () => this.go('race'), 1]];
    if (mates.length) tiles.push([icon('friends'), mates.length === 1 ? `Race with ${mates[0].name}` : 'Race with your friends', 'Everybody gets a car', () => this.invite(), 1]); tiles.push([icon('timer'), 'Practice', 'The track is all yours', () => this.go('free')]); if (from === 'stand') tiles.push([icon('eye'), 'Look at the cars'.replace('cars', f1 ? 'cars' : 'bikes'), 'Go up to the start', () => this.fade(() => this.R.leave())]); else tiles.push([icon('tent'), 'Back to the camp', '', () => this.fade(() => this.camp())]);
    const say = first ? (f1 ? `Brake before the tight bends, and keep your TURBO for the straights! ${T ? 'Stick up: drive. Stick down: brake.' : 'W drives, S brakes, Shift is your turbo.'}` : `Jump over the dunes and don't fall off! ${T ? 'Stick up: ride. In the air the stick turns you over.' : 'W rides, Shift is your turbo. In the air W and S turn you over.'}`) : `${me.wins ? `You have won ${me.wins} race${me.wins > 1 ? 's' : ''}.` : `Your best place so far: ${me.pos}${nth(me.pos)}.`}${me.best ? ` Your best lap: ${clock(me.best)}.` : ''}${own ? '' : me.wins ? ` ${3 - me.wins} more and the ${f1 ? 'car' : 'bike'} is yours!` : ''}`;
    this.panel({ title: this.name, say, body: this.body(), first: true, tiles });
  }
  body() { const C = this.kind === 'f1' ? TEAMS.slice(0, 8) : PAINTS, me = this.me, R = this.R; return `<div class="fkl"><b>Your colours</b><div class="paints">${C.map((c, i) => `<button data-paint="${i}" class="${i === me.paint ? 'on' : ''}" aria-label="Colour ${i + 1}" style="background:linear-gradient(135deg, ${css(c[0])} 55%, ${css(c[1])} 56%)"></button>`).join('')}</div></div><div class="fkl"><b>To win here</b>${GOALS[this.kind].map(([k, t, p]) => `<div class="${me.goals[k] ? 'ok' : ''}"><span>${me.goals[k] ? '✓' : '○'} ${t.replace('{par}', clock(R.par))}</span>${me.goals[k] ? '' : `<small>${p}</small>`}</div>`).join('')}</div>`; }
  panel(o) {
    const g = this.g; if (!g.folk) return; g.folk.panel(null, { word: null, bye: false, ...o }); const el = document.getElementById('pause'); if (el) el.querySelectorAll('[data-paint]').forEach((b) => { b.onclick = () => { this.me.paint = +b.dataset.paint; g.audio.sfx('click'); el.querySelectorAll('[data-paint]').forEach((q) => q.classList.toggle('on', q === b)); this.stand.show(); }; });
  }
  stop() {
    const R = this.R, race = R.mode === 'race'; this.panel({ title: race ? 'Stop this race?' : 'Practice', say: race ? 'The others are still driving!' : `Your best lap: ${this.me.best ? clock(this.me.best) : 'not yet'}`, tiles: [[icon('play'), 'Keep going', '', () => 0, 1], ...(race ? [] : [[icon('flag'), 'Race!', '', () => this.go('race')]]), [icon('again'), 'Start again', '', () => this.go(R.mode === 'race' && !R.id ? 'race' : 'free')], [icon('tent'), 'Back to the camp', '', () => this.fade(() => this.camp())]] });
  }
  results() {
    const R = this.R, o = R.over, me = this.me; if (!o) return; const mates = this.mates(), won = o.first, tiles = [[icon('flag'), won && !R.id ? `On to cup ${me.lvl}` : 'Race again', won ? 'They will be faster!' : 'You know the track now!', () => (R.id && mates.length ? this.invite() : this.go('race')), 1]]; if (R.id && mates.length) tiles.push([icon('timer'), 'Race alone', '', () => this.go('race')]); else tiles.push([icon('timer'), 'Practice', '', () => this.go('free')]); tiles.push([icon('tent'), 'Back to the camp', '', () => this.fade(() => this.camp())]);
    this.panel({ title: o.n === 1 ? 'You have won!' : o.n <= 3 ? `You are ${o.n}${nth(o.n)}: on the podium!` : `You are ${o.n}${nth(o.n)}`, say: `+${o.coins} coins${R.bestLap ? ` · your best lap in this race: ${clock(R.bestLap)}` : ''}${o.rec ? ' · a new record!' : ''}`, body: this.hud.table(o, R), tiles });
  }
  // ---------------------------------------------------------------- there and back
  fade(fn) { if (this.fading) return; this.fading = true; this.timer = blink(() => { this.fading = false; fn(); }, () => { this.fading = false; return this.g.race === this; }); }
  go(mode) { this.ask = null; this.fade(() => { this.said = null; this.R.start(mode, this.me.paint); }); }
  exit() { return [this.R.mode === 'race' ? 'Leave the race' : 'Back to the camp', () => this.fade(() => this.camp())]; }
  camp() { this.R.clearRace(); putAt(this.g, this.stand.front, this.h + Math.PI); }
  // where a saved game should put you: never up on the track (null: just where you are)
  home(P) { if (!this.on) return null; const f = this.g.floors.under(P.x, P.y + 1, P.z); if (!this.racing && !(f > 0 && f > this.g.world.groundAt(clamp(Math.floor(P.x), 0, 383), clamp(Math.floor(P.z), 0, 383)) + 2.5)) return null; const q = this.stand.front; return { x: q.x, y: q.y + 0.1, z: q.z }; }

  // ---------------------------------------------------------------- what you win
  goals() {
    const g = this.g, me = this.me; for (const [k, t, p, ok] of GOALS[this.kind]) if (!me.goals[k] && ok(me, this.R)) { me.goals[k] = 1; const V = this.kind === 'f1' ? 'racer' : 'crosser'; if (k === 'n') g.inv.add('ruby', 1); else if (k === 'pod' || k === 'flip') g.inv.add('prism', 2); else if (k === 'win') g.inv.add(RUNES[(me.n + g.dayCount) % RUNES.length], 1); else if (k === 'lap') g.inv.add('evo_crystal', 3); else if (k === 'own') { g.inv.add(V, 1); setTimeout(() => { g.ui.banner(this.kind === 'f1' ? 'The racing car is yours!' : 'The motocross bike is yours!', 'It is in your bag. Put it down on any island and drive!', 5200); g.audio.sfx('fanfare'); }, 2600); } g.ui.toast(`${t.replace('{par}', clock(this.R.par))}: you get ${p}`, 'bonus', g.itemIcon(k === 'n' ? 'ruby' : k === 'pod' || k === 'flip' ? 'prism' : k === 'lap' ? 'evo_crystal' : k === 'own' ? V : RUNES[(me.n + g.dayCount) % RUNES.length])); if (g.save) g.save(); }
  }

  // ================================================================ racing with friends
  mates() { const n = this.g.net; return n && n.active ? [...n.remotes.values()].filter((r) => r.has && !r.away) : []; }
  nameOf(id) { const n = this.g.net, r = n && n.remotes.get(id); return r ? r.name : 'Your friend'; }
  get myId() { return this.g.net ? this.g.net.myId : 0; }
  invite() { const m = this.mates(); if (!m.length) { this.go('race'); return; } this.ask = null; this.fade(() => { const id = 1 + Math.floor(Math.random() * 1e6); this.grid = [[this.myId, SLOTS[0], this.g.heroName || 'Your friend', this.me.paint]]; this.left = new Set(m.map((r) => r.id)); this.R.start('race', this.me.paint, { id, slot: SLOTS[0], lead: true }); this.said = null; this.wait = 20; this.out.push({ a: 'i', id, l: this.me.lvl }); }); }
  onInvite(from, d) { const g = this.g; if (this.racing && this.R.mode === 'race' && !this.R.over) { this.out.push({ a: 'n', id: d.id }); return; } this.ask = { from, id: d.id, t: 18, shown: false }; g.audio.sfx('notice'); if (g.state !== 'play' || g.riding) g.ui.toast(`${this.nameOf(from)} wants to race with you!${g.riding ? ' Get out and you can join.' : ''}`, 'bonus'); }
  showAsk() { const A = this.ask, n = this.nameOf(A.from); A.shown = true; const no = () => { if (this.ask === A) { this.ask = null; this.out.push({ a: 'n', id: A.id }); } }; this.panel({ title: `${n} wants to race!`, say: this.kind === 'f1' ? `You get your own car, right next to ${n}. Who is faster?` : `You get your own bike, right next to ${n}. Who is faster?`, tiles: [[icon('flag'), 'Let\'s race!', '', () => { if (this.ask !== A) { this.g.ui.toast('The race has started without you. Ask for the next one!', 'fail'); return; } this.ask = null; this.joinT = 6; this.joining = A.id; this.out.push({ a: 'j', id: A.id, n: this.g.heroName || '', p: this.me.paint }); }, 1], [icon('hand'), 'Not now', '', no]] }); }
  // everything that arrives from the others
  net(from, d) {
    if (!this.on || d.k !== 'r') return false; const R = this.R, g = this.g, mine = this.racing && R.id && R.id === d.id;
    if (d.a === 'i') this.onInvite(from, d); else if (d.a === 'j') { if (mine && R.lead && R.state === 'wait' && this.grid.length < 8) { this.left.delete(from); if (!this.grid.some((q) => q[0] === from)) this.grid.push([from, SLOTS[this.grid.length], String(d.n || this.nameOf(from)).slice(0, 14), d.p | 0]); this.seats(this.grid); this.out.push({ a: 's', id: d.id, L: this.grid }); g.ui.toast(`${this.nameOf(from)} is in!`, 'good'); g.audio.sfx('ding'); if (!this.left.size) this.wait = Math.min(this.wait, 2.5); } }
    else if (d.a === 'n') { if (mine && R.lead && this.left) { this.left.delete(from); g.ui.toast(`${this.nameOf(from)} says: not now`, 'fail'); if (!this.left.size) this.wait = Math.min(this.wait, 1.5); } }
    else if (d.a === 's' && Array.isArray(d.L)) { const L = d.L.filter((q) => Array.isArray(q) && q.length > 3); if (mine) this.seats(L); else if (this.joining === d.id) { const q = L.find((e) => e[0] === this.myId); if (q) { this.joining = 0; if (g.riding) g.vehicles.dismount(true); if (g.state === 'menu' && g.menuKind === 'folk') { g.ui.closePanels(); g.state = 'play'; g.menuKind = null; } R.start('race', q[3], { id: d.id, slot: q[1] & 7, lead: false }); this.said = null; this.lead = from; this.seats(L); } } }
    else if (d.a === 'g' && mine && !R.lead && R.state === 'wait') { R.fill(this.taken(), Array.isArray(d.A) ? d.A : []); R.lights0(clamp(+d.go || 4.8, 3, 9)); }
    else if (d.a === 'c' && mine && !R.lead && Array.isArray(d.c)) R.hear(d.c); else if (d.a === 'p' && mine) { const f = R.friends.get(from); if (f) { f.to = (+d.p || 0) / 10; f.lat = (+d.l || 0) / 50; f.v = (+d.v || 0) / 10; if (d.d) f.done = +d.d; f.seen = 0; } }
    else if (d.a === 'x' && this.racing && R.id === d.id) { const f = R.friends.get(from); if (f && !f.done) { R.friends.delete(from); R.count = R.ai.length + R.friends.size + 1; g.ui.toast(`${f.name} has left the race`, 'fail'); } if (from === this.lead) this.crownNext(); }
    else if (d.a === 'x' && this.ask && this.ask.id === d.id) this.ask = null; return true;
  }
  taken() { return [this.R.slot, ...[...this.R.friends.values()].map((f) => f.slot)]; }
  seats(L) { const R = this.R; for (const [id, slot, name, p] of L) { if (id === this.myId || R.friends.has(id)) continue; const a = R.put(slot & 7); R.friends.set(id, { id, slot: slot & 7, name: String(name || this.nameOf(id)).slice(0, 14), k: p | 0, prog: a.s, to: a.s, lat: a.lat, v: 0, done: 0, seen: 0 }); } R.count = R.friends.size + 1 + R.ai.length; }
  // whoever looked after the other cars has gone: the next one takes over
  crownNext() { const ids = [this.myId, ...this.R.friends.keys()].sort(); if (ids[0] === this.myId) this.R.lead = true; this.lead = ids[0]; }

  update(dt) {
    if (!this.on) return; const g = this.g, R = this.R; this.t += dt; this.stand.update(dt); R.update(dt);
    if (R.on && R.over && this.said !== R.over) { R.overT = (R.overT || 0) + dt; if (R.overT > 3.6 && g.state === 'play') { this.said = R.over; R.overT = 0; this.goals(); this.results(); } } else if (R.on && !R.over && R.newBest) { R.newBest = false; this.goals(); }
    if (this.ask) { this.ask.t -= dt; if (this.ask.t <= 0) this.ask = null; else if (!this.ask.shown && g.state === 'play' && !g.riding && !this.fading) this.showAsk(); } if (this.joinT > 0) { this.joinT -= dt; if (this.joinT <= 0 && this.joining) { this.joining = 0; g.ui.toast('The race has started without you. Ask for the next one!', 'fail'); } }
    if (R.on && R.id && R.state === 'wait' && R.lead) { this.wait -= dt; if (this.wait <= 0) { const A = R.fill(this.taken()), go = r1(4.6 + Math.random()); this.out.push({ a: 'g', id: R.id, A, go }); R.lights0(go); } }
    if (R.on && R.id && R.state !== 'wait') { this.sendT = (this.sendT || 0) - dt; if (this.sendT <= 0) { this.sendT = 0.14; this.out.push({ a: 'p', id: R.id, p: Math.round(R.prog * 10), l: Math.round((R.lat || 0) * 50), v: Math.round((R.v ? R.v.speed : 0) * 10), d: R.over ? r1(R.time) : 0 }); if (R.lead) this.out.push({ a: 'c', id: R.id, c: R.ai.flatMap((a) => [Math.round(a.prog * 10), Math.round(a.lat * 50), Math.round(a.v * 10), a.done ? Math.round(a.done * 10) : 0]) }); } }
    this.flush();
  }
  flush() { const n = this.g.net; if (!this.out.length) return; if (!n || !n.active) { this.out.length = 0; return; } if (n.applying) return; for (const m of this.out.splice(0)) this.g.war.tell({ k: 'r', ...m }); }
  clear() { clearTimeout(this.timer); if (this.on) { this.R.clear(); this.flush(); this.hud.dispose(); this.stand.clear(); } const e = document.getElementById('fadeblack'); if (e && this.fading) e.classList.remove('on'); this.on = false; }
}
