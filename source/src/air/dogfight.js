// Sky Harbour: fighter jets, four against four over the Wild Isles, or on your own with the whole sky to play in. It is the tank battle with wings: the same
// rules, crates, points and friends (tanks/battle.js), only that everybody takes off from a runway and hides behind clouds and mountains instead of walls.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { Stand } from '../fun/stand.js';
import { Lobby } from '../fun/lobby.js';
import { SIDES, TankField } from '../tanks/battle.js';
import { D, H, SEA } from '../world.js';
import { FIGHTER, LIVERY, burst, fighterModel, missile, pose } from './fighter.js';
import { Pilot } from './pilot.js';
import { AirHud } from './hud.js';
import { AirDrops } from './drops.js';
import { Heat } from './heat.js';
import { RUN } from './plan.js';
import { icon } from '../icons.js';
import { angleDiff, clamp, damp, rand } from '../util.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), css = (h) => `#${h.toString(16).padStart(6, '0')}`;
const GOALS = [['n', 'Fight a dogfight', 'a red ruby', (m) => m.n >= 1], ['kills', 'Shoot down five jets in one dogfight', '2 Prism Orbs', (m) => (m.top || 0) >= 5], ['stars', 'Get four stars in a free flight', '3 Evo Crystals', (m) => (m.stars || 0) >= 4], ['win', 'Win a dogfight', 'a rune', (m) => m.wins >= 1], ['own', 'Win three dogfights', 'your own fighter jet!', (m) => m.wins >= 3]];
const TRAIL = [[0.25, 1.5, 0.45], [1.9, 0.3, 0.24]];
export class AirField extends TankField {
  init() {
    const g = this.g, port = g.world.port; this.letter = 'a'; this.ride = 'fighter'; this.quest = 'dogfight'; this.F = port || null; this.on = !!port; this.GOALS = GOALS; if (!this.on) return; const F = (g.fun = g.fun || {}), me = (this.me = F.air = F.air && typeof F.air === 'object' ? F.air : {}); me.lvl = me.lvl || 1; me.goals = me.goals && typeof me.goals === 'object' ? me.goals : {}; me.paint = me.paint | 0; const mat = Shape.mat || (Shape.mat = new Shape().mesh().material), C = g.world.camp;
    this.K = { mate: 0.9, mateUp: 0.6, foe: -0.5, foeUp: 0.95, gun: 0.13, mateHp: 115, foeHp: 68, foeAdd: 6, foeMax: 170, myHp: 170, among: 1.5 }; this.area = { x: port.x * 0.55 + C.x * 0.45, y: 62, z: port.z * 0.55 + C.z * 0.45, r: 125, low: SEA + 9, high: 98 };
    this.stand = new Stand(g, { name: 'Sky Harbour', say: 'fly a fighter jet!', sub: 'Dogfights, and the whole sky to play in', icon: 'fighter', plate: 0x3c4a60, edge: 0x263248, metal: 0x8a93a6, bg: '#0e1a30', col: '#8fd0ff', flag: (x, y) => (Math.hypot(x - 2.5, y - 1.5) < 1.3 ? [0.86, 0.1, 0.06] : y & 1 ? [0.86, 0.88, 0.92] : [0.05, 0.14, 0.42]), model: () => { const m = fighterModel(mat, this.me.paint).root; m.scale.setScalar(0.42); return m; }, up: 0.15 });
    this.hud = new AirHud(g, this); this.drops = new AirDrops(g, this); this.root = new THREE.Group(); g.scene.add(this.root); this.fall = []; this.heat = new Heat(g, this);
    this.lobby = new Lobby(g, { key: 'a', icon: 'fighter', busy: () => this.fighting && this.state !== 'over', me: () => this.me.paint, ask: (n, q) => ({ title: q === 'vs' ? `${n} wants a dogfight with you!` : q === 'free' ? `${n} asks you to come flying!` : `${n} needs you in the air!`, say: q === 'vs' ? 'One team each. Whoever is hit comes down with a parachute, nobody gets hurt.' : q === 'free' ? 'Two jets, and the whole sky to play in.' : 'You two together against the red jets.' }), data: (L, q) => this.plan(L, q), go: (L, id, d, lead, from) => this.go(() => this.start(d, lead, id, from)) });
    this.decor();
  }
  // ---------------------------------------------------------------- the question what you would like to do
  prompt(P) { return this.where(P) ? [['E', 'Sky Harbour']] : []; }
  menu() {
    const me = this.me, M = this.lobby.mates(), one = M.length === 1 ? M[0].name : 'your friends', solo = (m) => () => this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', me.paint]], m), true, 0)), T = this.touch; const tiles = [[icon('swords'), me.lvl > 1 ? `Dogfight ${me.lvl}` : 'Dogfight!', me.n ? 'They get better every time you win' : 'You and three friends against four', solo('with'), 1], [icon('fighter'), 'Free flight', me.best ? `Shoot at everything. Best: ${me.best}` : 'The whole sky, shoot at everything', solo('free')]]; if (M.length) { tiles.push([icon('friends'), `Together with ${one}`, 'On the same side', () => this.lobby.invite('with'), 1]); tiles.push([icon('crown'), `Against ${one}`, 'Who is better?', () => this.lobby.invite('vs')]); tiles.push([icon('friends'), 'Fly together', 'Free flight for two', () => this.lobby.invite('free')]); }
    this.panel({ title: 'Sky Harbour', say: !me.n && !me.best ? `Your jet flies where you look and keeps clear of the hills. ${T ? 'Fire! is the gun. Keep somebody in front of you until it beeps, then tap Missile. Roll shakes missiles off.' : 'Click: the gun. Keep somebody in front of you until it beeps, then right-click: a missile. Space: a roll that shakes missiles off. Shift: faster!'}` : `${me.wins ? `You have won ${me.wins} dogfight${me.wins > 1 ? 's' : ''}` : 'You have not won a dogfight yet'}${me.best ? `, and your best free flight is ${me.best} points` : ''}.${me.goals.own ? '' : me.wins ? ` ${3 - me.wins} more and you get a jet of your own!` : ''}`, body: this.body(), first: true, tiles });
  }
  body() { const me = this.me; return `<div class="fkl"><b>Your jet</b><div class="paints">${LIVERY.map((c, i) => `<button data-paint="${i}" class="${i === me.paint ? 'on' : ''}" aria-label="Colour ${i + 1}" style="background:linear-gradient(135deg, ${css(c[0])} 55%, ${css(c[2])} 56%)"></button>`).join('')}</div></div><div class="fkl"><b>To win here</b>${GOALS.map(([k, t, p]) => `<div class="${me.goals[k] ? 'ok' : ''}"><span>${me.goals[k] ? '✓' : '○'} ${t}</span>${me.goals[k] ? '' : `<small>${p}</small>`}</div>`).join('')}</div>`; }
  stop() { const free = this.mode === 'free'; const n = this.heat.points; this.panel({ title: free ? 'Safely back at Sky Harbour!' : 'Leave the dogfight?', say: free ? (n ? `You have ${n} points. Your jet is as good as new: fly on for more, or stop here and take your coins.` : 'Your jet is as good as new. Where would you like to go?') : 'Your team still needs you!', tiles: [[icon('play'), free ? 'Fly on' : 'Keep going', '', () => 0, 1], ...(free && n ? [[icon('coin'), 'Stop here', `+${Math.round(n / 12)} coins`, () => { this.state = 'over'; this.over = { win: false, coins: 0, kills: 0, lvl: 1 }; this.ot = -99; this.heat.results(true); }]] : []), ...(free && this.lead && !n ? [[icon('swords'), 'Dogfight!', '', () => this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', this.me.paint]], 'with'), true, 0))]] : []), [icon('tent'), 'Back to the camp', '', () => this.go(() => this.camp())]] }); }
  camp() { const H = this.heat; if (this.mode === 'free' && H.on && H.points > 0) { const n = H.points, B = H.bank(); H.points = 0; this.g.ui.toast(`${n} points: +${B.c} coins${B.best ? ', and a new record!' : ''}`, 'bonus'); } super.camp(); }
  exit() { return [this.mode === 'free' ? 'Back to the camp' : 'Leave the dogfight', () => this.go(() => this.camp())]; }
  results() {
    const o = this.over, M = this.lobby.mates(), again = this.id && M.length, tiles = [[icon('fighter'), again ? 'Once more together' : o.win ? `On to dogfight ${this.me.lvl}` : 'Once more!', '', () => (again ? (this.end0(), this.lobby.invite(this.mode)) : this.go(() => this.start(this.plan([[this.lobby.myId, this.g.heroName || 'You', this.me.paint]], 'with'), true, 0))), 1], [icon('tent'), 'Back to the camp', '', () => this.go(() => this.camp())]]; this.panel({ title: o.win ? 'The sky is yours!' : o.tie ? 'A draw!' : 'Next time you will get them!', say: `+${o.coins} coins · you shot down ${o.kills} jet${o.kills === 1 ? '' : 's'}`, body: this.table(), tiles });
  }
  prize(k) { return k === 'own' ? ['fighter', 1] : null; }

  // ================================================================ who flies, and where from
  look() { return { scan() {} }; }
  start(d, lead, id = 0, from) { this.heat.stop(); super.start(d, lead, id, from); if (this.mode === 'free' && this.state === 'run') this.hud.big('Free flight!', 'Everything counts. Land and stand still to be mended', 3); }
  tidy() { const w = this.g.world, F = this.F; for (const i of [...w.hurt.keys()]) { const y = i % H, k = (i - y) / H, z = k % D, x = (k - z) / D, [u, v] = F.back(x, z); if (Math.abs(u) < F.r + 8 && Math.abs(v) < 28 && w.healBlock(i)) this.g.updateMapPixel(x, z); } this.fuelled(); if (this.g.war.soot) this.g.war.soot.check(w, true); }
  // the green ones roll down the runway, the red ones down the taxiway the other way round. Afterwards everybody starts in the air
  bay(c, ground) {
    const F = this.F, L = this.crew.filter((q) => q.side === c.side), i = Math.max(0, L.indexOf(c)), s = c.side === 0 ? 1 : -1, h = s > 0 ? F.dir : F.dir + Math.PI; if (ground) { const p = F.at(s * (-20 - i * 10), s > 0 ? RUN + (i & 1 ? 1.6 : -1.6) : -0.5); return { x: p.x, y: F.y, z: p.z, h }; }
    const A = this.area, p = F.at(-s * 150, s * 20 + (i - 1.5) * 12), x = clamp(p.x, 26, 358), z = clamp(p.z, 26, 358); return { x, y: 58 + i * 5 + rand(-3, 3), z, h: Math.atan2(A.x - x, A.z - z) };
  }
  spawn(c) {
    const g = this.g, first = this.state === 'count' || this.state === 'off' || (this.mode === 'free' && c.who === 'me'), b = this.bay(c, first); c.dead = 0; c.max = c.who === 'ai' ? c.hp0 || (c.side === this.mine ? this.K.mateHp : Math.min(this.K.foeMax, this.K.foeHp + this.lvl * this.K.foeAdd)) : this.K.myHp; c.hp = c.max; c.shield = first ? 0 : 3; c.triple = c.rapid = 0; c.launched = !first; if (c.who !== 'mate') {
      const v = (c.v = new g.vehicleClass(g, 'fighter', b.x, b.y, b.z, b.h, c.k)); v.id2 = `${this.letter}${c.id}`; v.trail = TRAIL[c.side]; v.h = b.h; v.free = true; v.tf = c; v.maxHp = c.max; v.hp = c.max; v.pod = 4; v.ai = null; v.damage = (n) => this.hurt(c, n, { by: 'crash' }); v.hurt = (n, o) => this.hurt(c, n, o || {}); if (!first) { v.onGround = false; v.speed = 44; v.launch = 0.6; }
      if (c.who === 'me') { v.rental = true; v.club = 'war'; v.keepMsg = 'It belongs to your team. Win three dogfights and you get your own!'; g.vehicles.list.push(v); g.vehicles.mount(v); g.player.yaw = b.h + Math.PI; g.player.pitch = first ? -0.1 : -0.15; g.player.camInit = false; } else { v.foe = c.side !== this.mine; v.parts.pilot.visible = true; c.brain = this.lead ? new Pilot(this, c) : null; if (!this.lead) { v.ghost = true; c.to = { x: b.x, y: b.y, z: b.z, h: b.h, p: 0, r: 0, sp: first ? 0 : 44 }; } }
    }
    if (c.who !== 'me') { if (c.tg) g.war.targets.delete(c.tg); const T = this; c.tg = { crew: c, get alive() { return T.up(c) && !T.rolling(c); }, mine: c.side === this.mine, radius: 2.6, center: (o) => { const p = T.posOf(c); return o.set(p.x, p.y + 1.55, p.z); }, get vel() { return T.velOf(c); }, hitTest: (p, e) => T.box(c, p, e), hurt: (n, o) => T.hurt(c, n, o || {}) }; g.war.targets.add(c.tg); }
  }
  // (a tag for missiles that are after you, because you are not in the list of targets)
  mark(c) { if (c.tg) return c.tg; const T = this; return (c.mk = c.mk || { crew: c, get alive() { return T.up(c) && !T.rolling(c); }, center: (o) => { const p = T.posOf(c); return o.set(p.x, p.y + 1.55, p.z); } }); }
  rolling(c) { if (c.who === 'mate') { const r = this.remote(c), b = r && r.buf, x = b && b.length ? b[b.length - 1].vp : null; return !!(x && x[11]); } return !!(c.v && c.v.dodge); }
  velOf(c) { if (c.v) return c.v.vel; const r = this.remote(c); if (!r) return { x: 0, y: 0, z: 0 }; const p = r.pos, t = performance.now() / 1000, o = c.last0 || (c.last0 = { x: p.x, y: p.y, z: p.z, t, v: { x: 0, y: 0, z: 0 } }); if (t - o.t > 0.12) { const k = 1 / (t - o.t); o.v = { x: clamp((p.x - o.x) * k, -80, 80), y: clamp((p.y - o.y) * k, -80, 80), z: clamp((p.z - o.z) * k, -80, 80) }; o.x = p.x; o.y = p.y; o.z = p.z; o.t = t; } return o.v; }
  box(c, p, e) { const q = this.posOf(c), h = c.v ? c.v.h : (this.remote(c) || {}).h || 0; return FIGHTER.hitTest({ pos: q, h }, p, e); }
  // the missile that is closest behind somebody
  after(c) { let b = null; const p = this.posOf(c); for (const s of this.g.guns.L) if (s.to && s.to.crew === c) { const d = s.p.distanceTo(p); if (!b || d < b.d) b = { d, s }; } if (c.warn > 0 && !b) return { d: c.warn * 30 }; return b; }
  // ---- the others shoot
  gun(c, dir, spread) { const foe = c.side !== this.mine, b = c.brain; burst(c.v, dir, { foe, by: 'mate', n: c.id + 1, spread, dmg: foe ? 4.2 : 5, quiet: true }); if (this.id && b && !b.n && b.foe) this.say({ a: 'b', i: c.id, j: b.foe.id }); }
  rocket(c, o) { const foe = c.side !== this.mine; missile(c.v, this.mark(o), { foe, by: 'mate', n: c.id + 1, dmg: foe ? 40 : 46 }); if (c.v.pod < 1) c.v.pod = 4; if (this.id && o.who === 'mate') this.say({ a: 'w', i: o.id }); }
  get soft() { return false; } get goal() { return 8; }
  hurt(c, n, o) { if (o.by === 'crash' && this.state !== 'run') return; super.hurt(c, n, o); }
  kill(c, by, told) {
    if (c.dead > 0) return; const v = c.v, p = this.posOf(c).clone(), vel = { ...this.velOf(c) }; if (v) { v.sky = { x: vel.x, y: vel.y, z: vel.z }; } super.kill(c, by, told); if (c.who !== 'me') this.canopy(p, c); else { this.g.player.vel.set(vel.x * 0.3, 11, vel.z * 0.3); if (this.mode === 'free') this.heat.down(by); } if (this.mode === 'free' && c.who === 'ai') this.heat.jetDown(c, by);
  }

  // ================================================================ every moment
  update(dt) {
    if (this.on) { this.pretty(dt); this.floaters(dt); } super.update(dt); this.clk = (this.clk || 0) + dt; if (!this.on || !this.fighting) return; const g = this.g; for (const c of this.crew) { if (c.warn > 0) c.warn -= dt; if (c.salvo > 0 && c.v) { c.salvo -= dt; c.sv = (c.sv || 0) - dt; const o = this.crew[c.sj]; if (c.sv <= 0 && o && this.up(o)) { c.sv = 0.13; const q = this.posOf(o); tv.set(q.x - c.v.pos.x, q.y - c.v.pos.y, q.z - c.v.pos.z).normalize(); burst(c.v, tv, { ghost: true, quiet: true, foe: c.side !== this.mine, spread: 0.05 }); } } }
    // take off, one after the other
    if (this.state === 'run') for (const c of this.crew) if (!c.launched && c.v) { const L = this.crew.filter((q) => q.side === c.side), i = L.indexOf(c); c.lt = (c.lt || 0) + dt; if (c.lt > i * 0.55 + (this.mode === 'free' ? 1.2 : 0)) { c.launched = true; c.v.launch = 3.4; if (c.who === 'me') g.audio.sfx('sonic', 0.5); } } if (this.mode === 'free') this.heat.update(dt);
    // two jets in the same place: both are sorry
    for (let i = 0; i < this.crew.length; i++) for (let j = i + 1; j < this.crew.length; j++) { const a = this.crew[i], b = this.crew[j]; if (!this.up(a) || !this.up(b) || !a.launched || !b.launched) continue; const p = this.posOf(a), q = this.posOf(b); if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) + Math.abs(p.z - q.z) > 6.4 || (a.bumpT || 0) > this.clk || (b.bumpT || 0) > this.clk) continue; a.bumpT = b.bumpT = this.clk + 2.2; for (const [c, e, s] of [[a, b, p.y >= q.y ? 1 : -1], [b, a, p.y >= q.y ? -1 : 1]]) if (this.own(c)) { c.v.pos.y += s * 1.6; c.v.pitch += s * 0.4; if (!(c.shield > 0)) this.hurt(c, c.who === 'me' ? 16 : 9, { n: e.id + 1 }); } g.vfx.burst('spark', tv.set(p.x, p.y + 1.5, p.z), 14); }
  }
  // standing on the ground at the harbour: mechanics come running
  garage(c, dt) { const v = c.v; c.hitT = (c.hitT ?? 9) + dt; const F = this.F, q = F.back(v.pos.x, v.pos.z), home = v.onGround && v.speed < 7 && Math.abs(q[0]) < F.r && Math.abs(q[1]) < 21; if (c.who === 'me') this.still = home && v.speed < 1.5 ? (this.still || 0) + dt : 0; if (!home || c.hp >= c.max || c.hitT < 2.5) return; c.hp = Math.min(c.max, c.hp + dt * 26); v.hp = c.hp; v.pod = 4; this.mend(c, dt); }
  riding() { const v = this.g.riding, c = v && v.tf; return c && this.state === 'run' && this.mode === 'free' && this.still > 1 ? [['E', 'What next?']] : []; }
  pack(v) { return [Math.round(v.pitch * 100), Math.round((v.rr ?? v.roll ?? 0) * 100)]; }
  unpack(c, k) { return { x: c[k + 1] / 20, y: c[k + 2] / 20, z: c[k + 3] / 20, h: c[k + 4] / 100, p: c[k + 5] / 100, r: c[k + 6] / 100, sp: c[k + 7] / 10 }; }
  follow(c, dt) {
    const v = c.v, t = c.to; if (!t) return; const g = this.g, k = 1 - Math.exp(-8 * dt), cp = Math.cos(t.p); t.x += Math.sin(t.h) * cp * t.sp * dt; t.y += Math.sin(t.p) * t.sp * dt; t.z += Math.cos(t.h) * cp * t.sp * dt; if (Math.hypot(t.x - v.pos.x, t.y - v.pos.y, t.z - v.pos.z) > 22) v.pos.set(t.x, t.y, t.z); v.pos.x += (t.x - v.pos.x) * k; v.pos.y += (t.y - v.pos.y) * k; v.pos.z += (t.z - v.pos.z) * k; v.h += angleDiff(v.h, t.h) * k; v.pitch = damp(v.pitch, t.p, 8, dt); v.rr = (v.rr || 0) + angleDiff(v.rr || 0, t.r) * k; v.speed = t.sp; v.vel.set(Math.sin(v.h) * cp * t.sp, Math.sin(t.p) * t.sp, Math.cos(v.h) * cp * t.sp); v.root.rotation.set(-v.pitch, v.h, v.rr);
    const f = v.floorAt(v.pos.x, v.pos.y + 0.9, v.pos.z, 30), high = f > 0 ? v.pos.y - f : 40; pose(v.parts, clamp(t.sp / 60, 0, 1.4), high, 4); if (high > 1 && t.sp > 16 && g.flightfx && v.pos.distanceTo(g.camera.position) < 230) { v.root.updateMatrixWorld(); g.flightfx.ribbon(`f${v.id2}`, v.root.localToWorld(tv2.set(0, 1.6, -4.7)), 0.5, v.trail, 0.24); } const u = v.mat.userData.u, q = c.hp / c.max; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); if (u.uSoot) u.uSoot.value = q < 0.72 ? Math.min(0.6, (0.72 - q) * 0.95) : 0; if (q < 0.45 && Math.random() < dt * 14) g.vfx.burst('smoke', tv.set(v.pos.x, v.pos.y + 1.4, v.pos.z), 1, { color: [0.25, 0.25, 0.28] });
  }
  net(from, d) {
    if (this.on && d.k === this.letter && d.id === this.id && this.fighting) { const c = this.crew[d.i]; if (d.a === 'b' && c && c.v && !this.lead) { c.salvo = 0.75; c.sj = d.j | 0; return true; } if (d.a === 'w' && c) { c.warn = 3.2; return true; } if (this.mode === 'free' && this.heat.on) { if (this.heat.net(from, d)) return true; if (d.a === 'm' && !this.lead && Array.isArray(d.c)) this.heat.hear(d); } } return super.net(from, d);
  }
  say(d) { if (d.a === 'm' && this.mode === 'free') d.h = Math.round(this.heat.heat * 100); super.say(d); }
  goals() { super.goals(); }
  tins() { this.heat.start(); }

  // ================================================================ pilots on parachutes
  canopy(p, c) {
    if (this.fall.length > 7) this.drop0(0); const S = new Shape(), col = [0x5fd66a, 0xff5a52][c.side], n = 12, P = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, k = i & 1 ? 0xf6f2e6 : col; for (const f of [0, 1]) { const q = f ? [b, a] : [a, b]; S.tri([0, 4.3, 0], P(q[0], 1.2, 3.95), P(q[1], 1.2, 3.95), k); S.quad(P(q[0], 1.2, 3.95), P(q[0], 1.9, 3.1), P(q[1], 1.9, 3.1), P(q[1], 1.2, 3.95), k, 0, f ? 0.8 : 1); } if (i % 3 === 0) S.beam(P(a, 1.9, 3.1), [0, 1.15, 0], 0.025, 0.025, 0xe8e4d8); }
    S.box(-0.24, 0.45, -0.14, 0.24, 1.05, 0.14, col); S.ball(0, 1.28, 0, 0.23, col, 0, 1, 10); S.ball(0, 1.28, 0.08, 0.185, 0x10131c, 0.05, 0.9, 8); for (const s of [-1, 1]) { S.beam([s * 0.13, 0.48, 0], [s * 0.16, 0, 0.1], 0.17, 0.17, 0x2a3040); S.beam([s * 0.28, 0.98, 0], [s * 0.3, 1.5, 0.05], 0.13, 0.13, col); } const m = S.mesh(Shape.mat, { kind: 4 }); m.position.set(p.x, p.y, p.z); this.root.add(m); this.fall.push({ m, t: 0, w: rand(0, 6), vx: rand(-2, 2), vz: rand(-2, 2), vy: 9 });
  }
  drop0(i) { const f = this.fall[i]; if (!f) return; this.root.remove(f.m); f.m.geometry.dispose(); this.fall.splice(i, 1); }
  floaters(dt) { const g = this.g; for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i], p = f.m.position; f.t += dt; f.vy = damp(f.vy, -4.2, 1.6, dt); p.x += f.vx * dt; p.y += f.vy * dt; p.z += f.vz * dt; f.m.rotation.set(Math.sin(f.t * 1.3 + f.w) * 0.16, f.w + f.t * 0.3, Math.cos(f.t * 1.1) * 0.16); if (f.t > 16 || p.y < Math.max(SEA + 1, g.world.groundAt(Math.floor(clamp(p.x, 1, 382)), Math.floor(clamp(p.z, 1, 382))) + 1)) { g.vfx.burst('sparkle', tv.set(p.x, p.y + 1, p.z), 10); this.drop0(i); } } }

  // ================================================================ what moves at the harbour: the radar, the windsock, jets in front of the hangars, fuel tanks
  decor() {
    const g = this.g, F = this.F, mat = Shape.mat, G = (this.deco = new THREE.Group()); g.scene.add(G); { const S = new Shape(); S.pole([0, 0, 0], [0, 1.6, 0], 0.14, 0x8a93a6, { sides: 8 }); G.add(this.at0(S.mesh(mat), F.at(9, 15), F.y + 7)); const R = new Shape(); for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) { const x = i * 0.3, y = 0.7 + j * 0.24, z = -(i * i * 0.022 + j * j * 0.03); R.box(x - 0.13, y - 0.1, z - 0.03, x + 0.13, y + 0.1, z + 0.03, (i + j) & 1 ? 0xe8ecf2 : 0xd8432f); } R.pole([0, 0, -0.35], [0, 0.7, -0.05], 0.08, 0x8a93a6, { sides: 6 }); R.pole([0, 0.7, 0], [0, 0.75, 1.0], 0.05, 0x8a93a6, { sides: 6 }); R.ball(0, 0.75, 1.05, 0.13, 0xff5040, 1.2, 1, 8); this.radar = this.at0(R.mesh(mat), F.at(9, 15), F.y + 8.6); G.add(this.radar); }
    { const S = new Shape(); S.pole([0, 0, 0], [0, 4.6, 0], 0.07, 0xe8ecf2, { sides: 6 }); G.add(this.at0(S.mesh(mat), F.at(-57, -4.5), F.y)); const K = new Shape(), n = 6; for (let i = 0; i < n; i++) { const r0 = 0.42 - i * 0.045, r1 = 0.42 - (i + 1) * 0.045, c = i & 1 ? 0xf6f2e6 : 0xff7a2a; for (let q = 0; q < 10; q++) { const a = (q / 10) * 6.283, b = ((q + 1) / 10) * 6.283, A = [Math.cos(a) * r0, Math.sin(a) * r0, i * 0.5], B = [Math.cos(b) * r0, Math.sin(b) * r0, i * 0.5], C = [Math.cos(b) * r1, Math.sin(b) * r1, (i + 1) * 0.5], E = [Math.cos(a) * r1, Math.sin(a) * r1, (i + 1) * 0.5]; K.quad(A, B, C, E, c); K.quad(E, C, B, A, c); } } this.sock = this.at0(K.mesh(mat), F.at(-57, -4.5), F.y + 4.3); G.add(this.sock); }
    F.hangars.forEach((h, i) => { const m = fighterModel(mat, i ? 2 : 3); m.root.position.set(h.x, F.y, h.z); m.root.rotation.y = h.h; m.parts.burn.visible = false; G.add(m.root); }); const q = F.at(-6, 6), m = fighterModel(mat, 5); m.root.position.set(q.x, F.y, q.z); m.root.rotation.y = F.dir + 0.5; m.parts.burn.visible = false; G.add(m.root); this.fuelled();
  }
  at0(m, p, y) { m.position.set(p.x, y, p.z); return m; }
  fuelled() { const g = this.g; for (const t of this.tanks || []) g.war.targets.delete(t); this.tanks = this.F.fuel.map((f) => { const t = { alive: true, mine: false, radius: 2.8, center: (o) => o.set(f.x, f.y, f.z), hp: 40, hurt: (n) => { if (!t.alive) return; t.hp -= n; if (t.hp > 0) return; t.alive = false; g.war.targets.delete(t); const p = new THREE.Vector3(f.x, f.y - 1.4, f.z); g.combat.explode(p, 6.5, { dmg: 90, war: true, fire: true, fxScale: 2.6, by: 'player' }); g.shake = Math.max(g.shake || 0, clamp(1.4 - p.distanceTo(g.player.pos) / 90, 0, 1)); if (this.mode === 'free' && this.fighting) this.heat.score(120, 'Fuel tank!', 2); setTimeout(() => { for (const o of this.tanks) if (o !== t && o.alive && o.center(tv).distanceTo(p) < 13) o.hurt(99); }, 480); } }; g.war.targets.add(t); return t; }); }
  pretty(dt) { const c = this.g.camera.position, F = this.F; this.deco.visible = Math.hypot(c.x - F.x, c.z - F.z) < 260; this.radar.rotation.y += dt * 1.5; const t = (this.tt = (this.tt || 0) + dt); this.sock.rotation.set(0.12 + Math.sin(t * 1.7) * 0.08, F.dir + 0.7 + Math.sin(t * 0.6) * 0.3, 0); if (this.tanks.some((q) => !q.alive) && !this.g.world.hurt.size) this.fuelled(); }
  end0() { this.heat && this.heat.stop(); super.end0(); while (this.fall && this.fall.length) this.drop0(0); }
  clear() { if (this.on) { for (const t of this.tanks || []) this.g.war.targets.delete(t); this.g.scene.remove(this.deco); this.deco.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } super.clear(); }
}
void SIDES;
