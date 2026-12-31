// The Island Express: a steam train that goes round the island all day and all night. You can get on at its stations (or at the stand near the camp), walk
// through it while it runs, climb over the roofs, drive it yourself, and look for everything that is hidden in it. Everybody sees the same train: whoever
// opened the island keeps its time, and whoever stands at the regulator drives it for all.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { Stand, blink, putAt } from '../fun/stand.js';
import { Hull } from '../fun/hull.js';
import { LOOK, buildLine, buildStation, mailPole } from './line.js';
import { FY, KINDS, TITLE, buildCar, buildEngine, buildTender } from './cars.js';
import { PLAT, sideOf } from './plan.js';
import { Secrets } from './secrets.js';
import { Harm } from './harm.js';
import { makeCreatureMaterial } from '../creatures/voxmodel.js';
import { icon } from '../icons.js';
import { SEA } from '../world.js';
import { angleDiff, clamp, damp, rand } from '../util.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), mod = (a, n) => ((a % n) + n) % n, NAMES = { classic: ['Harbour Halt', 'Windy Hill', 'Mossy Bend'], xmas: ['Candy Cane Halt', 'Snowflake Hill', 'Jingle Junction'] };
const CRUISE = 13.5, WAIT = 17;
export class Railway {
  constructor(g) {
    this.g = g; const w = g.world, t = (this.t = w.rail); this.on = !!t; this.busy = false; this.L = []; if (!this.on) return; const th = (this.theme = w.xmas ? 'xmas' : 'classic'), C = (this.C = LOOK[th]), mat = (this.mat = Shape.mat || (Shape.mat = new Shape().mesh().material)), F = (g.fun = g.fun || {}), me = (this.me = F.rail = F.rail && typeof F.rail === 'object' ? F.rail : {}); me.f = me.f && typeof me.f === 'object' ? me.f : {}; this.hud = { plates: (...a) => this.plates(...a) }; this.small = !!g.war.small; const root = (this.root = new THREE.Group()); g.scene.add(root);
    // the line, the covered bridge, the stations
    this.stops = w.railStops.map((s) => mod(s, t.len)); this.tun = this.dark(); this.line = buildLine(t, mat, C, { small: this.small, tunnel: this.tun }); root.add(this.line); this.st = this.stops.map((s, i) => { const m = makeCreatureMaterial(), q = buildStation(t, s, this.bestSide(s), NAMES[th][i], m, C); q.mat = m; root.add(q.root); g.hulls.add(q.hull); return q; }); this.floor = g.floors.add({ x0: t.x0, z0: t.z0, x1: t.x1, z1: t.z1, at: (x, z, y) => { const q = t.near(x, z, y); return q && Math.abs(q.lat) < 1.4 ? q.y - 0.12 : null; } });
    { const p = new Path2D(); for (let i = 0; i <= t.n; i += 2) { const j = i % t.n; if (i) p.lineTo(t.X[j], t.Z[j]); else p.moveTo(t.X[j], t.Z[j]); } p.closePath(); w.railLine = p; }
    // the train itself. o: how far behind the front its middle is
    this.v0 = new g.vehicleClass(g, 'train', 0, 40, 0, 0, w.xmas ? 1 : 0); this.v0.rail = this; this.v0.rental = true; this.v0.maxHp = this.v0.hp = 999; g.vehicles.list.push(this.v0); this.v0.label = () => 'Drive the train'; const E = (this.engine = this.v0.root.userData.eng), own = (f) => { const m = makeCreatureMaterial(), c = f(m); c.mat = m; return c; }, T = (this.tender = own((m) => buildTender(m, C))); E.mat = this.v0.mat; this.cars = [E, T, ...KINDS.map((k) => own((m) => buildCar(k, m, C)))]; /* (each with a skin of its own, so that each can be black with soot) */ let o = 0; this.cars.forEach((c, i) => { c.o = o + c.half; o += c.half * 2; c.i = i; c.hull = g.hulls.add(new Hull([...c.boxes, ...Object.values(c.shut)])); c.hull.key = 'e' + i; c.hull.lift = 0.9; c.hull.car = c; c.op = { 1: 0, '-1': 0 }; c.root.rotation.order = 'YXZ'; if (i) root.add(c.root); }); this.long = o; this.front = this.cars[3].o; // (the dining car stops in the middle of the platform)
    this.vel = new THREE.Vector3(); this.s = mod(this.stops[0] + this.front, t.len); this.v = 0; this.mode = 'stop'; this.at = 0; this.tm = WAIT; this.lap = 0; this.drv = 0; this.x = 0; this.press = 0.6; this.streak = 0; this.puff = 0; this.clk = 0; this.out = []; this.sendT = 0; this.t0 = 0; this.look = null; this.steam = 0; this.lay(0);
    this.poles = this.mail(); this.stand = new Stand(g, { name: 'Island Express', say: 'all aboard!', sub: 'A steam train full of secrets', icon: 'train', plate: 0x6a4a2e, edge: C.a2, metal: 0x4a3220, bg: C.sign, col: '#ffe08a', turn: true, up: 0.1, flag: (x, y) => ((x + (y >> 1)) & 1 ? [0.86, 0.8, 0.62] : w.xmas ? [0.5, 0.02, 0.03] : [0.03, 0.18, 0.09]), model: () => { const m = buildEngine(mat, C).root; m.scale.setScalar(0.26); return m; } }); this.secrets = new Secrets(this); this.harm = new Harm(this); this.el = document.createElement('div'); this.el.className = 'railhud'; this.el.innerHTML = '<b></b><i><u></u><em></em></i><small></small>'; document.body.appendChild(this.el);
  }
  get touch() { return !!(this.g.touchUI && this.g.touchUI.on); } get host() { return !(this.g.net && this.g.net.isGuest); } get myId() { return this.g.net && this.g.net.active ? (this.g.net.myId || 0) + 1 : 1; } get lead() { return this.drv ? this.drv === this.myId : this.host; }
  get driving() { return this.g.riding === this.v0; }
  // the straightest piece far from the stations gets the covered bridge
  dark() { const t = this.t, n = Math.round(56 / t.ds); let b = null; for (let i = 0; i < t.n; i += 4) { let k = 0; for (let q = -6; q < n + 6; q += 3) k = Math.max(k, Math.abs(t.K[(i + q + t.n) % t.n])); const m = t.S[(i + (n >> 1)) % t.n], d = Math.min(...this.stops.map((s) => { const e = Math.abs(m - s); return Math.min(e, t.len - e); })); if (d < 66) continue; const v = k * 900 - Math.min(d, 110) * 0.05; if (!b || v < b.v) b = { v, i }; } return b ? [b.i, b.i + n] : null; }
  inTunnel(s) { if (!this.tun) return false; const t = this.t, a = this.tun[0] * t.ds, d = mod(s - a, t.len); return d < (this.tun[1] - this.tun[0]) * t.ds; }
  // nobody builds on a platform
  holds(x, y, z) { return this.on && this.st.some((s) => { const q = s.hull.into({ x: x + 0.5, y: y + 0.5, z: z + 0.5 }, tv); return s.hull.inside(q) && q.y > -0.5; }); }
  // on which side of the line is there more room and solid ground?
  bestSide(s) { return sideOf(this.g.world, this.t, s); }
  mail() { const t = this.t, L = []; for (let k = 0; k < 8; k++) { const s = mod(this.stops[0] + 40 + ((t.len - 20) * (k + 0.5)) / 8, t.len); if (this.inTunnel(s - 4) || this.inTunnel(s + 4) || this.stops.some((q) => { const e = Math.abs(s - q); return Math.min(e, t.len - e) < PLAT / 2 + 9; })) continue; const p = mailPole(t, s, k & 1 ? 1 : -1, this.mat, this.C); this.root.add(p.root); p.root.traverse((q) => { q.updateMatrix(); q.matrixAutoUpdate = false; }); L.push(p); } return L; }

  // ================================================================ where the train is
  lay(dt) {
    const g = this.g, t = this.t, a = {}, b = {}, near = this.root.visible !== false; for (const c of this.cars) { const s = this.s - c.o; t.pos(s + c.b, 0, a); t.pos(s - c.b, 0, b); const dx = a.x - b.x, dz = a.z - b.z, dy = a.y - b.y, h = Math.atan2(dx, dz), ti = Math.atan2(dy, c.b * 2), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, z = (a.z + b.z) / 2; c.hull.set(x, y, z, h, ti); c.root.position.set(x, y, z); const sw = Math.min(1, Math.abs(this.v) / 14); c.roll = Math.sin(this.t0 * 3.1 + c.i * 1.7) * 0.006 * sw + Math.sin(this.t0 * 1.3 + c.i) * 0.006 * sw; c.root.rotation.set(-ti, h, c.roll); if (near && c.bogies) { c.bogies[0].rotation.y = angleDiff(h, a.h); c.bogies[1].rotation.y = angleDiff(h, b.h); } } const e = this.cars[0], v = this.v0, h = e.hull.h; this.vel.set(Math.sin(h) * this.v, 0, Math.cos(h) * this.v); v.h = h; v.pitch = e.hull.t; v.roll = 0; v.speed = this.v; v.vel.copy(this.vel); e.turn(this.x); void dt; void g;
  }
  // the next mark where the driver should stop: how far it is from here
  next(back = 0) { let b = null; this.stops.forEach((s, i) => { const d = mod(s + this.front - this.s + back, this.t.len) - back; if (!b || d < b.d) b = { i, d }; }); return b; }
  // the next stop on the way: not the one it is just leaving
  ahead() { let b = null; this.stops.forEach((s, i) => { let d = mod(s + this.front - this.s, this.t.len); const e = d > this.t.len / 2 ? d - this.t.len : d; if (i === this.last && Math.abs(e) < 9) d = this.t.len + e; else if (e > -2.5 && e < 0) d = 0; if (!b || d < b.d) b = { i, d }; }); return b; }
  auto(dt) {
    const g = this.g, N = this.next(9), A = this.ctl; if (this.harm && this.harm.broken) { this.v = this.v > 0 ? Math.max(0, this.v - 6 * dt) : Math.min(0, this.v + 6 * dt); return; } if (this.mode === 'held') { this.v = Math.max(0, this.v - 5 * dt); return; }
    if (this.drv && this.driving) {
      const f = A ? A.fwd : 0, top = this.boost > 0 ? 29 : 21; if (this.boost > 0) this.boost -= dt; if (f > 0) this.v += (this.v < 0 ? 4 : this.boost > 0 ? 2.6 : 1.7) * f * dt; else if (f < 0) this.v -= (this.v > 0.05 ? 5 : 1.1) * -f * dt; else this.v *= 1 - 0.035 * dt; if (Math.abs(this.v) < 0.3 && f === 0) this.v = damp(this.v, 0, 4, dt); this.v = clamp(this.v, -4, top); if (this.v > top - 0.01) this.v = damp(this.v, top, 0.5, dt);
      if (this.mode === 'stop') { this.tm -= dt; if (this.v > 0.6 || this.v < -0.6) this.go0(); } else if (Math.abs(this.v) < 0.1 && f <= 0 && Math.abs(N.d) < 8 && this.last !== N.i) this.come(N.i, Math.abs(N.d)); if (this.last !== undefined && Math.abs(N.d) > 12 && N.i !== this.last) this.last = undefined; return;
    }
    if (this.mode === 'stop') { this.v = damp(this.v, 0, 5, dt); if (Math.abs(this.v) < 0.02) this.v = 0; this.tm -= dt; if (this.tm < 3.2 && !this.called) { this.called = true; this.tell('go'); } if (this.tm <= 0) this.go0(); return; }
    if (this.last !== undefined && Math.abs(N.d) > 12) this.last = undefined; const Q = this.ahead(), d = Q.d, want = Math.min(CRUISE, Math.sqrt(Math.max(0, 2 * 1.5 * (d - 0.05)))); this.v += clamp(want - this.v, -3.4 * dt, (this.v < 3 ? 0.8 : 1.15) * dt); if (d < 0.3 && this.v < 0.6) this.come(Q.i, 0); void g;
  }
  // standing at a platform
  come(i, off) {
    const g = this.g; this.mode = 'stop'; this.at = i; this.last = i; this.tm = WAIT; this.called = false; this.steam = 1.2; g.audio.near('steam', this.engine.root.position, 0.9, 1, 90); if (i === 0) this.lap++; if (this.driving) { const best = off < 1.6, ok = off < 4.5; this.tm = 6; if (best) { this.streak++; const n = 15 + Math.min(5, this.streak) * 5; g.addCoins(n); g.audio.sfx('fanfare'); g.ui.banner('Perfect stop!', `The passengers clap. +${n} coins${this.streak > 1 ? ` · ${this.streak} in a row` : ''}`, 2600); this.secrets.perfect(this.streak); } else { this.streak = 0; if (ok) { g.addCoins(8); g.ui.banner('Good stop!', '+8 coins. Stop exactly at the mark for more', 2400); } else g.ui.toast('A bit far away, but they can jump. Stop exactly at the mark!', 'bonus'); } }
    else if (this.aboard() || this.near(60)) g.ui.toast(`${this.st[i].name}. Doors are open!`, '', undefined);
  }
  go0() { this.mode = 'run'; this.at = -1; this.last = this.last ?? undefined; this.steam = 1.6; this.g.audio.near('steam', this.engine.root.position, 0.8, 0.8, 90); if (this.last === undefined) this.last = this.next(9).i; }
  tell(k) { const g = this.g; if (k === 'go') { this.toot(0.8, true); if (this.aboard() || this.near(50)) g.ui.toast('All aboard!', 'bonus'); } }
  near(r) { const P = this.g.player.pos; return this.cars.some((c) => c.root.position.distanceTo(P) < r); }
  toot(vol = 1, quiet) { if (this.tootT > 0) return; this.tootT = 0.8; const g = this.g; g.audio.near('trainwhistle', this.engine.root.position, vol, 1, 320); this.wh = 1.1; if (!quiet) this.say({ a: 't' }); this.secrets.tooted(); }

  // ================================================================ getting on, getting off, driving
  // the carriage you are in (or on)
  aboard() { const h = this.g.player.hull; return h && h.car && this.cars[h.car.i] === h.car ? h.car : null; }
  inside() { const c = this.aboard(); if (!c) return null; const q = c.hull.into(this.g.player.pos, tv); return q.y < 3.0 && c.roof ? c : null; }
  jumpOn(kind, x = 0, z = 2.6) { const g = this.g, c = this.cars.find((q) => q.kind === kind) || this.cars[2], P = g.player; if (g.riding) g.vehicles.dismount(true); c.hull.out(tv2.set(x, (kind === 'engine' ? 1.35 : FY) + 0.05, z), tv); putAt(g, tv.clone(), c.hull.h + Math.PI); P.hull = c.hull; c.hull.p0.copy(c.hull.pos); c.hull.h0 = c.hull.h; c.hull.t0 = c.hull.t; P.onGround = true; if (!this.me.met) { this.me.met = 1; g.ui.hint(this.touch ? 'Walk through the train and tap everything that looks interesting. Some things only happen while it runs!' : 'Walk through the train and press E at everything that looks interesting. Some things only happen while it runs!', 9000); } }
  drive0() { const g = this.g; if (this.harm.broken) { g.ui.toast('It is broken. Its people are mending it, wait a moment!', 'fail'); return; } if (this.drv && this.drv !== this.myId) { g.ui.toast(`${this.nameOf(this.drv)} is driving right now`, 'fail'); return; } this.jumpOn('engine', 0.4, -3.8); g.vehicles.mount(this.v0); if (g.riding !== this.v0) return; this.drv = this.myId; this.ctl = null; this.last = this.mode === 'stop' ? this.at : this.last; this.say({ a: 'w', on: 1 }); g.player.yaw = this.engine.hull.h + Math.PI; g.player.pitch = -0.2; g.player.camInit = false; if (!this.me.drove) { this.me.drove = 1; g.ui.hint(this.touch ? 'Stick up: steam! Stick down: brake. Stop exactly at the mark of the next station.' : 'W: steam! S: brake. Space: the whistle. Stop exactly at the mark of the next station.', 9000); } }
  nameOf(id) { const n = this.g.net, r = n && n.remotes.get(id - 1); return r ? r.name : 'Somebody'; }
  leaveCab() { const g = this.g; if (g.riding === this.v0) g.vehicles.dismount(true); this.drv = 0; this.ctl = null; this.streak = 0; this.say({ a: 'w', on: 0 }); this.jumpOn('engine', 0.4, -3.9); }
  // (the vehicle calls this while you are at the regulator)
  control(dt, c) { this.ctl = c; if (c && c.jump) this.toot(1); void dt; }
  use(dt, T) { void dt; if (T.a || T.b) this.toot(1); }
  riding() { return this.driving ? [['E', 'Let go'], ...(this.touch ? [] : [['Space', 'Whistle']])] : []; }
  key() { if (this.driving) this.leaveCab(); }
  go(fn) { if (this.fading) return; this.fading = true; this.timer = blink(() => { this.fading = false; fn(); }, () => { this.fading = false; return this.g.rail === this; }); }
  call() { const g = this.g; if (this.fading) return; if (this.harm.broken) { g.ui.toast('The train is broken right now. Its people are mending it!', 'fail'); return; } g.audio.sfx('trainwhistle', 0.8); g.vfx.burst('sparkle', tv.set(g.player.pos.x, g.player.pos.y + 1.5, g.player.pos.z), 24); this.go(() => { this.jumpOn('saloon'); g.ui.toast('The Island Express has fetched you!', 'good'); }); }
  camp() { const g = this.g; if (g.riding === this.v0) this.leaveCab(); g.player.hull = null; putAt(g, this.stand.front, this.stand.h + Math.PI); }
  exit() { return ['Back to the camp', () => this.go(() => this.camp())]; }
  // knocked out on the train: the cook has just the thing
  knocked() { if (!this.on || !(this.aboard() || this.driving)) return ''; this.downOn = 1; return 'The conductor carries you to the dining car…'; }
  wake() { if (!this.on || !this.downOn) return false; this.downOn = 0; this.jumpOn('diner', 0, 3.6); this.g.ui.toast('Hot soup from the cook, and you are all right again!', 'good'); return true; }
  home(P) { if (!this.on) return null; const h = this.cars.some((c) => { const q = c.hull.into(P, tv); return c.hull.inside(q); }); if (!h) return null; const q = this.stand.front; return { x: q.x, y: q.y + 0.1, z: q.z }; }

  // ================================================================ what you can do where you stand
  prompt(P) { if (!this.on || this.fading) return []; if (this.stand.near(P)) return [['E', 'Island Express']]; const s = this.secrets.spot(P); return s ? [['E', s.label]] : []; }
  interact(P) { if (!this.on || this.fading) return false; if (this.stand.near(P)) { this.menu(); return true; } const s = this.secrets.spot(P); if (!s) return false; s.act(); return true; }
  panel(o) { const g = this.g; if (g.folk) g.folk.panel(null, { word: null, bye: false, ...o }); }
  where() { if (this.harm.broken) return 'Broken down. They are mending it'; if (this.mode === 'stop') return `At ${this.st[this.at].name}`; const N = this.ahead(); return `On its way to ${this.st[N.i].name}`; }
  menu() {
    const S = this.secrets, T = this.touch; this.panel({ title: 'Island Express', say: !this.me.met ? 'An old steam train goes round the whole island. It is full of secrets: runes, potions, and Voxlings that only come out while it runs!' : `You have found ${S.count} of ${S.L.length} secrets. ${S.count === S.L.length ? 'You know this train better than its driver!' : 'What is behind the books? And who lives in the coal?'}`, tiles: [[icon('train'), 'Get on the train', this.where(), () => this.go(() => this.jumpOn('saloon')), 1], [icon('gear'), 'Drive it yourself', T ? 'Stick up: steam, stick down: brake' : 'W: steam, S: brake, Space: whistle', () => this.go(() => this.drive0())], [icon('book'), `Secrets ${S.count} of ${S.L.length}`, 'With hints', () => S.album()]] });
  }

  // ================================================================ every moment: first everything that moves …
  move(dt) {
    if (!this.on) return; const g = this.g, P = g.player; this.t0 += dt; if (this.tootT > 0) this.tootT -= dt; const n = g.net; if (this.drv && this.drv !== this.myId && !(n && n.active && n.remotes.has(this.drv - 1))) this.drv = 0; if (this.drv === this.myId && !this.driving) this.drv = 0; if (this.lead) this.auto(dt); else this.chase(dt); const ds = this.v * dt; this.s = mod(this.s + ds, this.t.len); this.x += ds / this.engine.R; const h0 = this.engine.hull.h, c = g.camera.position; this.root.visible = true; this.line.visible = true; this.far = Math.min(...this.cars.map((q) => Math.hypot(q.root.position.x - c.x, q.root.position.z - c.z))); this.lay(dt); if (this.driving) { P.yaw += angleDiff(h0, this.engine.hull.h); }
    // doors: open at a platform, on its side
    const open = Math.abs(this.v) < (this.lead ? 0.25 : 0.7) && this.mode === 'stop' ? this.st[this.at] : null; for (const k of this.cars) { if (!k.doors[1]) continue; let ch = false; const q = open ? k.hull.into(open.hull.pos, tv) : null; for (const e of [1, -1]) { const want = open && open.e * Math.sign(Math.cos(angleDiff(k.hull.h, open.h))) === e && Math.abs(q.z - 3.95) < PLAT / 2 + 0.4 ? 1 : 0, o = k.op[e]; if (o === want) continue; k.op[e] = clamp(o + Math.sign(want - o) * dt * 1.7, 0, 1); k.doors[e].position.set(e * 0.11 * Math.min(1, k.op[e] * 6), 0, -1.17 * k.op[e]); if ((o < 0.5) !== (k.op[e] < 0.5)) ch = true; } if (ch) { k.hull.boxes = [...k.boxes, ...[1, -1].filter((e) => k.op[e] < 0.5).map((e) => k.shut[e])]; if (k.root.position.distanceTo(P.pos) < 16) g.audio.sfx('door', 0.5); } }
  }
  // … and then what happens round about
  update(dt) {
    if (!this.on) return; const g = this.g, P = g.player, E = this.engine; this.stand.update(dt); this.busy = this.driving; const inn = this.inside(), on = this.aboard(); if (inn !== this.look) { this.look = inn; for (const c of this.cars) { if (c.roof) c.roof.visible = !inn; c.hull.see = !!inn; } }
    this.smoke(dt); const v = Math.abs(this.v), near = this.far < 150; E.bell.rotation.x = this.mode === 'stop' && this.tm < 3 ? Math.sin(this.t0 * 9) * 0.6 : damp(E.bell.rotation.x, 0, 2, dt); if (on || this.driving) { this.clk -= v * dt; if (this.clk <= 0 && v > 1.5) { this.clk = 12.5; g.audio.sfx('railclack', this.driving ? 0.5 : 0.8); } }
    // whoever stands on the rails in front of the engine learns to jump
    if (!on && !g.riding && v > 1.6 && near) { const q = E.hull.into(P.pos, tv); if (Math.abs(q.x) < 1.75 && q.z > 1 && q.z < 6.4 && q.y > -1.3 && q.y < 3.2) { const s = q.x >= 0 ? 1 : -1, c = Math.cos(E.hull.h), n = Math.sin(E.hull.h); P.vel.set(s * c * 11 + this.vel.x * 0.6, 9, -s * n * 11 + this.vel.z * 0.6); P.pos.x += s * c * 0.8; P.pos.z -= s * n * 0.8; P.pos.y += 0.4; P.onGround = false; P.tumbleT = 0.8; g.audio.sfx('boing', 0.8); this.toot(1); g.shake = 0.6; g.health.damage(2, { from: E.root.position, kind: 'hit' }); g.ui.toast('Toot toot! Mind the train!', 'fail'); } }
    const S = this.steam; if (S > 0) { this.steam -= dt; if (near) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { E.hull.out(tv2.set(s * 1.3, 0.55, 3.6 - Math.random()), tv); const c = Math.cos(E.hull.h), n = Math.sin(E.hull.h); g.war.blobs.add(tv.x, tv.y, tv.z, s * c * rand(2, 5), rand(0, 0.8), -s * n * rand(2, 5), rand(0.7, 1.3), 0.25, rand(0.9, 1.7), 0, [0.93, 0.95, 0.98], { up: 0.5, soft: 0.8, drag: 1.6 }); } } if (this.wh > 0) { this.wh -= dt; if (near) { E.hull.out(tv2.set(...E.whistle), tv); g.war.blobs.add(tv.x, tv.y, tv.z, this.vel.x * 0.4 + rand(-0.4, 0.4), rand(3, 6), this.vel.z * 0.4 + rand(-0.4, 0.4), rand(0.5, 0.9), 0.12, rand(0.5, 0.9), 0, [0.96, 0.97, 1], { up: 0.5, soft: 0.8 }); } }
    for (const p of this.poles) { p.bag.visible = !(p.got > this.t0); p.root.visible = Math.hypot(p.root.position.x - g.camera.position.x, p.root.position.z - g.camera.position.z) < 170; } this.screen(on); this.secrets.update(dt, on); this.harm.update(dt); this.send(dt);
  }
  smoke(dt) {
    const g = this.g, E = this.engine, v = Math.abs(this.v), still = v < 0.4; this.puff -= still ? dt * 1.3 : v * dt; if (this.puff > 0 || this.far > 170) return; this.puff = still ? 1 : Math.max(2.26, v * 0.17); E.hull.out(tv2.set(...E.funnel), tv); const inT = this.inTunnel(this.s - 1.3), n = still ? 1 : this.small ? 1 : 2; g.audio.near('chuff', tv, still ? 0.25 : clamp(0.55 + v * 0.02, 0.5, 0.9) * (this.look ? 0.45 : 1), still ? 0.7 : 0.85 + v * 0.018, 110); for (let i = 0; i < n; i++) g.war.blobs.add(tv.x + rand(-0.1, 0.1), tv.y, tv.z + rand(-0.1, 0.1), this.vel.x * 0.3 + rand(-0.4, 0.4), still ? 1 : rand(3, 5.5), this.vel.z * 0.3 + rand(-0.4, 0.4), rand(1.6, 3), 0.34, inT ? 1.1 : rand(1.5, 2.8), 0, i ? [0.52, 0.53, 0.57] : [0.86, 0.87, 0.9], { up: inT ? 0 : 0.9, soft: 0.8, drag: 0.5 }); if (this.boost > 0 || Math.random() < 0.12) g.vfx.burst('ember', tv, 2, { speed: 0.8 });
  }
  // the next stop, and how far it is
  screen(on) {
    const e = this.el, show = !!on || this.driving, g = this.g; if (show !== this.shown) { this.shown = show; e.classList.toggle('on', show); document.body.classList.toggle('in-rail', show); } if (!show) return; const N = this.mode === 'stop' && Math.abs(this.v) < 0.4 ? { i: this.at, d: 0 } : this.driving ? this.next(9) : this.ahead(), st = this.mode === 'stop', d = N.d, k = clamp(1 - Math.max(0, d) / 200, 0, 1), bad = this.harm.broken, key = `${N.i}:${st}:${Math.round(d)}:${this.driving ? Math.round(this.v * 3.6) : ''}:${this.mode}:${bad}`; if (key === this.ek) return; this.ek = key; e.classList.toggle('drv', this.driving); e.children[0].textContent = bad ? 'Broken down!' : this.mode === 'held' ? 'Train robbers!' : st ? this.st[N.i].name : `Next stop: ${this.st[N.i].name}`; e.querySelector('u').style.width = `${(st ? 1 : k) * 100}%`; e.children[2].textContent = bad ? 'They are mending it' : this.driving ? `${Math.round(Math.abs(this.v) * 3.6)} km/h · ${st ? 'passengers are getting on' : d < 0 ? 'too far! back a little' : `${Math.round(d)} m`}` : st ? 'Doors are open' : `${Math.round(Math.max(0, d))} m`; void g;
  }

  // ================================================================ the same train for everybody
  say(d) { const n = this.g.net; if (n && n.active) this.out.push(d); }
  send(dt) { const n = this.g.net; if (!n || !n.active) { this.out.length = 0; return; } this.sendT -= dt; if (this.sendT <= 0 && this.lead) { this.sendT = this.driving ? 0.12 : 0.35; const R = Math.round; this.out.push({ a: 's', p: [R(this.s * 50), R(this.v * 100), ['run', 'stop', 'held'].indexOf(this.mode), this.at, R(this.tm * 10), this.lap, this.drv] }); } if (n.applying) return; for (const m of this.out.splice(0)) this.g.war.tell({ k: 'ra', ...m }); }
  chase(dt) { const T = this.to; if (!T) { this.v = damp(this.v, 0, 1, dt); return; } T.s += T.v * dt; let e = mod(T.s - this.s + this.t.len / 2, this.t.len) - this.t.len / 2; if (Math.abs(e) > 30) { this.s = mod(T.s, this.t.len); e = 0; const P = this.g.player; for (const c of this.cars) if (P.hull === c.hull) P.camInit = false; else c.hull.moved = false; /* (whoever is on board comes along) */ } if (this.mode === 'stop' && Math.abs(T.v) < 0.1 && Math.abs(e) < 4) { this.v = damp(this.v, clamp(e * 2.2, -1.4, 3), 9, dt); if (Math.abs(e) < 0.05) this.v = 0; } else this.v = damp(this.v, T.v + clamp(e * 0.9, -3, 3), 6, dt); if (this.mode === 'stop') this.tm -= dt; }
  net(id, d) {
    if (d.k !== 'ra' || !this.on) return false; const num = (v) => (Number.isFinite(+v) ? +v : 0); if (d.a === 's' && Array.isArray(d.p) && !(this.drv && this.drv === this.myId)) { const p = d.p.map(num), m = ['run', 'stop', 'held'][p[2]] || 'run'; if (p[6] && p[6] !== id + 1) return true; this.drv = p[6]; this.to = { s: p[0] / 50, v: clamp(p[1] / 100, -5, 32) }; const was = this.mode; this.mode = m; this.at = clamp(p[3] | 0, -1, 2); if (m === 'stop' && this.at < 0) this.at = 0; this.tm = p[4] / 10; this.lap = p[5] | 0; if (m === 'stop' && was !== 'stop' && (this.aboard() || this.near(60))) this.g.ui.toast(`${this.st[this.at].name}. Doors are open!`, ''); if (m !== was) this.steam = 1.4; return true; }
    if (d.a === 'w') { if (d.on) { if (this.drv === this.myId && id + 1 > this.myId) { this.say({ a: 'w', on: 1 }); return true; } if (this.driving) { this.g.ui.toast(`${this.nameOf(id + 1)} was quicker!`, 'fail'); this.leaveCab(); } this.drv = id + 1; } else if (this.drv === id + 1) { this.drv = 0; if (this.host && this.mode !== 'held') { this.last = this.next(9).i; if (Math.abs(this.next(9).d) > 9) this.last = undefined; } } return true; } if (d.a === 't') { this.tootT = 0; this.toot(1, true); return true; } if (d.a === 'h' || d.a === 'y') return this.harm.net(id, d); return this.secrets.net(id, d);
  }
  dots() { if (!this.on) return null; const E = this.engine.hull; return [{ x: E.pos.x, z: E.pos.z, h: E.h, css: '#ffe08a', big: 1 }]; }
  plates(out, cam, dir, V3) { this.secrets.plates(out, cam, dir, V3); }
  clear() { clearTimeout(this.timer); if (this.on) { const g = this.g; this.harm.clear(); this.secrets.clear(); this.stand.clear(); g.floors.remove(this.floor); for (const c of this.cars) g.hulls.remove(c.hull); for (const s of this.st) g.hulls.remove(s.hull); if (g.riding === this.v0) g.vehicles.dismount(true); const i = g.vehicles.list.indexOf(this.v0); if (i >= 0) g.vehicles.list.splice(i, 1); this.v0.dispose(); g.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); this.el.remove(); document.body.classList.remove('in-rail'); g.world.railLine = null; } this.on = false; this.cars = []; }
}
void TITLE;
