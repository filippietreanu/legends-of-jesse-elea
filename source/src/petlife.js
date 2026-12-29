// What makes Hera, Maisie, Dora and the dragons more than followers. Each of them has things it loves, things it can't stand and
// things it gets up to when nobody is looking, and it shows in what they do, not in messages.
//   Hera    loyal, brave, a bit silly, mad about her ball; smells treasure and leads you to it; growls before you see a monster
//   Maisie  curious and naughty: climbs everything, pinches fish, brings odd presents
//   Dora    lazy and cuddly: naps in the sun, hates rain, turns into a lion when you are in trouble
//   dragons play out their character (bond.js), and everybody notices each other, the weather and you
import * as THREE from 'three';
import { B, ITEMS, IS_SOLID, isCrate } from './blocks.js';
import { angleDiff, clamp, damp, rand, randInt } from './util.js';
import { W, D, SEA } from './world.js';
import { standY, inTheWay } from './nav.js';
import { heldModel } from './life.js';
import { itemIcon } from './textures.js';
import { PERS } from './bond.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FISH = ['fish', 'salmon', 'cooked_fish', 'sushi'];
// Maisie's odd presents, kept in her collection (Pets → Maisie)
export const ODD = [
  { k: 'sock', name: 'Somebody\'s left sock', line: 'It smells of cheese.' }, { k: 'button', name: 'A shiny button', line: 'She thinks it is gold.' }, { k: 'feather', name: 'A very long feather', line: 'The bird would like it back.' },
  { k: 'boot', name: 'An old boot', line: 'There was a crab in it.' }, { k: 'spoon', name: 'Tata\'s soup spoon', line: 'He has been looking for it for weeks.' }, { k: 'bone', name: 'One of Hera\'s bones', line: 'Better not tell Hera.' },
  { k: 'key', name: 'A key to nothing', line: 'Or maybe to something?' }, { k: 'bell', name: 'A tiny bell', line: 'It fell off Santa\'s sleigh.' }, { k: 'marble', name: 'A glass marble', line: 'There is a whole galaxy inside.' },
  { k: 'tache', name: 'A fake moustache', line: 'It suits her.' }, { k: 'duck', name: 'A rubber duck', line: 'Quack.' }, { k: 'sausage', name: 'Half a sausage', line: 'She has already tasted it for you.' },
];

// ---------------------------------------------------------------- what is going on around you, looked at four times a second for everyone
export class Sense {
  constructor(g) { this.g = g; this.t = 0; this.still = 0; this.last = new THREE.Vector3(); this.thunder = 99; this.foe = null; this.foeD = 99; this.rain = this.snow = this.sun = false; }
  update(dt) {
    const g = this.g, P = g.player.pos, w = g.world, wx = g.weather; this.thunder += dt; const v = this.last.distanceTo(P) / Math.max(dt, 0.001); this.last.copy(P); const busy = g.state !== 'play' || !!g.riding || !!g.buildCell || (g.player.heldSwing > 0.1); this.still = v < 0.4 && !busy ? this.still + dt : 0; this.busy = busy; this.walk = v > 1 && v < 30 ? (this.walk || 0) + dt : Math.max(0, (this.walk || 0) - dt * 2);
    this.t -= dt; if (this.t > 0) return; this.t = 0.25; const st = wx.state; this.rain = (wx.kind === 'rain' || wx.kind === 'storm') && st.rain > 0.2; this.snow = wx.kind === 'snow' && wx.k > 0.3; this.night = g.sky.isNight; this.sun = g.sky.sunDir.y > 0.14 && st.grey < 0.45 && !this.rain;
    this.foe = null; this.foeD = 99; if (g.monsters && !g.settings.peaceful && !(g.cloakT > 0)) for (const m of g.monsters.list) { if (!m.alive || m.leaving || (m.calm && m.def.dragon)) continue; const d = flat(m.pos, P); if (d < this.foeD && Math.abs(m.pos.y - P.y) < 9) { this.foeD = d; this.foe = m; } }
    const h = g.health; this.weak = !!h && h.hp <= h.max * 0.4 && h.down <= 0; this.hit = !!h && h.since < 2.5; const sel = g.inv.selected(), have = sel && g.inv.count(sel) > 0 ? sel : null; this.hand = have; this.ball = have === 'ball'; void w;
  }
}
const sky = (w, x, y, z) => (w.light ? w.light.get(Math.floor(x), Math.floor(y), Math.floor(z)) & 15 : 15);
// is there anything at all overhead? (a roof, a tree, a bridge)
function covered(w, x, y, z) { x = Math.floor(x); z = Math.floor(z); if (x < 0 || z < 0 || x >= W || z >= D) return false; const top = Math.min(95, Math.floor(y) + 26); for (let k = Math.floor(y + 0.9); k <= top; k++) if (IS_SOLID[w.data[(x * D + z) * 96 + k]]) return true; return false; }
const sunny = (g, x, y, z) => { if (sky(g.world, x, y + 0.5, z) < 15) return false; const s = g.sky.sunDir; return g.world.rayClear(x, y + 0.6, z, s.x, s.y, s.z, 40, false) > 38; };
// a good place to be within r of c: somewhere to stand, not in front of you and not in the water
function spotNear(g, c, r0, r1, ok, tries = 26, up = 2) {
  const w = g.world; let best = null, bs = -1e9; for (let i = 0; i < tries; i++) { const a = rand(0, 6.283), r = rand(r0, r1), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, xi = Math.floor(x), zi = Math.floor(z), y = standY(w, xi, zi, c.y, up, 3, 1); if (y < 0 || y % 1 !== 0) continue; const s = ok ? ok(xi + 0.5, y, zi + 0.5) : 0; if (s === false) continue; const q = (s === true ? 0 : s) - r * 0.12 - Math.abs(y - c.y) * 0.4; if (q > bs) { bs = q; best = { x: xi + 0.5, y, z: zi + 0.5 }; } } return best;
}

// ---------------------------------------------------------------- things carried in the mouth
export function mouthful(pet, key) {
  const g = pet.g, m = new THREE.Mesh(new THREE.BufferGeometry(), pet.mat); m.castShadow = true; m.visible = false; const head = pet.parts.head; head.add(m); const s = pet.isDog ? 0.42 : 0.34, z = pet.isDog ? 0.5 : 0.32, y = pet.isDog ? -0.02 : -0.04; m.position.set(0, y, z); m.rotation.set(0, Math.PI / 2, 0.3); m.scale.setScalar(s); let url = null; try { url = key.startsWith('odd_') ? g.oddIcon(key.slice(4)) : itemIcon(key); } catch (e) { url = null; }
  if (url) heldModel(key, url, (r) => { if (!r) return; m.geometry = r.geo; m.visible = true; }); return { mesh: m, drop() { head.remove(m); } };
}

// ---------------------------------------------------------------- Hera and the cats
export class Life {
  constructor(p) { this.p = p; this.k = null; this.o = null; this.t = 0; this.next = rand(4, 9); this.cd = {}; this.clock = 0; this.wet = 0; this.away = 0; }
  get g() { return this.p.g; }
  go(k, o = {}) { if (this.k) this.end(); this.k = k; this.t = 0; this.o = o; return true; }
  end() { const o = this.o; this.k = null; this.o = null; if (o && o.done) o.done(); if (o && o.mouth) o.mouth.drop(); const p = this.p; p.perched = false; if (p.root) p.root.rotation.x = p.root.rotation.z = 0; }
  ready(k, cd) { if ((this.cd[k] || 0) > this.clock) return false; this.cd[k] = this.clock + cd; return true; }
  say(what, p = 1) { this.g.audio.sfx(what, p); }
  near(P, r = 14) { return this.p.pos.distanceTo(P) < r; }
  // what to do next. Returns null (nothing special), or { to, sp } walk there, { look } turn that way, { hold } stay put, { own } it moves by itself
  update(dt, s) {
    const p = this.p; this.clock += dt; this.t += dt; p.want = {}; const w = this.g.world, wetNow = w.get(Math.floor(p.pos.x), Math.floor(p.pos.y + 0.3), Math.floor(p.pos.z)) === B.WATER || p.pos.y % 1 > 0.3 && p.pos.y < SEA + 0.5; if (wetNow) this.wet = 1; else if (s.rain && !covered(w, p.pos.x, p.pos.y, p.pos.z)) this.wet = Math.min(1, this.wet + dt * 0.12); else this.wet = Math.max(0, this.wet - dt * 0.03);
    if (p.tired || s.down) { if (this.k) this.end(); return null; }
    if (p.isDog) this.heraFirst(s); else this.catFirst(s);
    if (!this.k) { this.next -= dt; if (this.next <= 0) { this.next = rand(3, 7); if (p.isDog) this.heraPick(s); else this.catPick(s); } }
    if (this.k) { const r = this['on_' + this.k](dt, s, this.o); if (r) return r; if (this.k) this.end(); this.next = Math.max(this.next, rand(3, 8)); } return null;
  }

  // ---------------------------------------------------------------- Hera
  heraFirst(s) {
    const p = this.p, g = this.g, P = g.player.pos, k = this.k; if (p.target || s.home) { if (k && k !== 'growl') this.end(); return; }
    // she hears monsters long before you see them, puts herself in between and growls
    if (s.foe && s.foeD < 18 && k !== 'growl' && p.mode !== 'stay' && this.ready('growl', 11)) return this.go('growl', { foe: s.foe, snd: 0.1 });
    if (k === 'growl') return; if (s.thunder > 0 && s.thunder < 1.6 && k !== 'scared' && this.ready('scared', 14)) return this.go('scared', {}); if (s.weak && !s.foe && k !== 'lick' && this.near(P, 9) && this.ready('lick', 24)) return this.go('lick', {});
    if (this.away > 16 && k !== 'greet') { this.away = 0; return this.go('greet', {}); } if (!s.busy && this.wet > 0.6 && !s.rain && p.pos.y > SEA + 0.6 && k !== 'shake' && this.ready('shake', 8)) return this.go('shake', {});
    if (s.ball && k !== 'ball' && !(g.toys && g.toys.ball) && this.near(P, 9)) return this.go('ball', { hop: 0.4 });
  }
  heraPick(s) {
    const p = this.p, g = this.g, P = g.player.pos, L = []; const add = (k, w) => { if (w > 0) L.push([k, w]); }; if (s.busy || s.foe) return; const near = this.near(P, 7), calm = s.still > 1.5;
    if (s.still > 8 && near) add('lie', 5); if (near) { add('tail', calm ? 1.4 : 0.4); add('scratch', calm ? 1.5 : 0); add('rollover', calm ? 1.4 : 0); add('zoom', s.still > 3 ? 1 : 0.3); }
    if (s.snow && near && this.ready('snowq', 30)) add('snowplay', 5); if (calm && g.inv.count('ball') > 0 && near && s.still > 7 && this.ready('bringq', 45)) add('bring', 6);
    const m = g.pets.cats.find((c) => c.id === 'maisie' && c.root.visible && c.pos.distanceTo(p.pos) < 9 && c.life && (!c.life.k || c.life.k === 'wash')); if (m && near) add('play', 2.2);
    if (p.mode === 'follow' && !s.night && (s.walk > 1 || calm) && (this.cd.hunt || 25) < this.clock) add('hunt', 7);
    const tot = L.reduce((a, e) => a + e[1], 0) + 1.5; let r = Math.random() * tot; for (const [k, w] of L) { r -= w; if (r <= 0) { this.start(k, s); return; } }
  }
  start(k, s) {
    const g = this.g, p = this.p; if (k === 'hunt') { const o = this.findTreasure(); if (!o) { this.cd.hunt = this.clock + 30; return; } this.cd.hunt = this.clock + rand(150, 260); this.go('hunt', o); this.say('sniff'); if (!g._huntTip) { g._huntTip = true; g.ui.toast('Hera has smelt something. Follow her!', 'bonus', g.petIcon('hera')); } return; }
    if (k === 'play') { const m = g.pets.cats.find((c) => c.id === 'maisie'); this.go('play', { cat: m }); return; } void s; void p; this.go(k, {});
  }
  on_growl(dt, s, o) {
    const p = this.p, P = this.g.player.pos, f = o.foe; if (!f || !f.alive || f.leaving || flat(f.pos, P) > 22 || this.t > 9) return null; o.snd -= dt; if (o.snd <= 0) { o.snd = rand(1, 1.7); this.say('growl', rand(0.92, 1.08)); } p.want.growl = 1;
    // stand on the side the danger comes from, but beside you rather than in your way
    const a = Math.atan2(f.pos.x - P.x, f.pos.z - P.z); const face = Math.atan2(-Math.sin(this.g.player.yaw), -Math.cos(this.g.player.yaw)); let off = angleDiff(face, a); if (Math.abs(off) < 0.75) off = (off < 0 ? -1 : 1) * 0.75; const b = face + off, x = P.x + Math.sin(b) * 1.9, z = P.z + Math.cos(b) * 1.9; if (Math.hypot(x - p.pos.x, z - p.pos.z) > 0.9 && standY(this.g.world, Math.floor(x), Math.floor(z), p.pos.y, 1, 3) >= 0) return { to: { x, z }, sp: 6.5 }; return { look: Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z) };
  }
  on_scared() { const p = this.p, P = this.g.player.pos; if (this.t > 3.4) return null; if (this.t < 0.05) this.say('whimper'); p.want.crouch = 1; p.want.ears = 1; p.want.shiver = 1; if (flat(p.pos, P) > 1.9) return { to: P, sp: 7 }; return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; }
  on_lick(dt, s, o) { const p = this.p, g = this.g, P = g.player.pos; if (this.t > 7) return null; if (flat(p.pos, P) > 1.35) return { to: P, sp: 6.5 }; o.l = (o.l || 0) + dt; p.want.lick = 1; p.happyT = Math.max(p.happyT, 0.3); if (o.l > 1.3) { g.health.heal(2); g.vfx.burst('hearts', tv.set(P.x, P.y + 1.3, P.z), 8); this.say('whimper', 1.4); return null; } return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; }
  on_greet(dt, s, o) { const p = this.p, P = this.g.player.pos; if (this.t > 5) return null; p.happyT = Math.max(p.happyT, 0.4); if (flat(p.pos, P) > 2.2 && !o.there) return { to: P, sp: 9.5 }; if (!o.there) { o.there = true; o.t0 = this.t; this.say('bark', 1.2); } const u = this.t - o.t0; if (u > 2) return null; p.want.tongue = 1; if (p.vy === 0 && Math.floor(u * 3) !== o.h) { o.h = Math.floor(u * 3); p.vy = 5; } p.yaw += dt * (u < 1 ? 9 : 0); return { hold: true }; }
  on_shake(dt, s, o) { const p = this.p; if (this.t > 1.25) { this.wet = 0; return null; } p.want.shake = 1; if (!o.snd) { o.snd = 1; this.say('shakeoff', p.isDog ? 1 : 1.4); } for (let i = 0; i < (p.isDog ? 3 : 1); i++) this.g.vfx.soft.add(p.pos.x, p.pos.y + 0.5, p.pos.z, rand(-3.5, 3.5), rand(1, 3.6), rand(-3.5, 3.5), rand(0.3, 0.6), rand(0.05, 0.1), 0.75, 0.88, 1, 12, 0.4); return { hold: true }; }
  // you are holding THE BALL. Nothing else exists
  on_ball(dt, s, o) { const p = this.p, P = this.g.player.pos; if (!s.ball || (this.g.toys && this.g.toys.ball) || flat(p.pos, P) > 11) return null; if (inTheWay(this.g, p.pos, 0.45) === 3) return null; p.happyT = Math.max(p.happyT, 0.3); p.want.tongue = 1; o.hop -= dt; if (o.hop <= 0) { o.hop = rand(0.5, 1.6); if (Math.random() < 0.6 && p.vy === 0) p.vy = 4.6; else { o.bow = 0.7; } if (Math.random() < 0.3) this.say('bark', 1.25); } if (o.bow > 0) { o.bow -= dt; p.want.bow = 1; } if (flat(p.pos, P) > 4.5) return { to: P, sp: 7 }; return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; }
  on_lie(dt, s) { const p = this.p, P = this.g.player.pos; if (s.still < 0.3 || flat(p.pos, P) > 7 || this.t > 90) return null; if (inTheWay(this.g, p.pos, 0.45) === 2 && this.t > 2) return null; if (flat(p.pos, P) > 2.6 && this.t < 4) return { to: P, sp: 3 }; p.want.lie = 1; p.sleepy = this.t > 9; if (this.t > 14 && Math.random() < dt * 0.5) this.g.vfx.burst('sparkle', tv.set(p.pos.x, p.pos.y + 0.7, p.pos.z), 1); return { hold: true }; }
  on_tail(dt) { const p = this.p; if (this.t < 2) { p.yaw += dt * 9.5; p.want.curlneck = 1; p.want.run = 1; if (this.t < dt * 1.5) this.say('bark', 1.3); return { hold: true }; } if (this.t < 2.9) { p.want.dizzy = 1; return { hold: true }; } return null; }
  on_scratch() { if (this.t > 1.8) return null; this.p.want.sit = 1; this.p.want.scratch = 1; return { hold: true }; }
  on_rollover() { const p = this.p, P = this.g.player.pos; if (this.t > 4.2 || flat(p.pos, P) > 8) return null; p.want.roll = this.t < 3.7 ? 1 : 0; p.want.tongue = 1; p.happyT = Math.max(p.happyT, 0.2); return { hold: true }; }
  // zoomies!
  on_zoom(dt, s, o) { const p = this.p, P = this.g.player.pos; if (this.t > 4.2 || s.foe) return null; if (!o.dir) { o.dir = Math.random() < 0.5 ? 1 : -1; o.a = Math.atan2(p.pos.x - P.x, p.pos.z - P.z); this.say('bark', 1.25); } o.a += dt * o.dir * 2.5; p.want.tongue = 1; p.happyT = Math.max(p.happyT, 0.2); if (Math.random() < dt * 9) this.g.vfx.burst('dust', tv.set(p.pos.x, p.pos.y + 0.1, p.pos.z), 1); return { to: { x: P.x + Math.sin(o.a) * 4.6, z: P.z + Math.cos(o.a) * 4.6 }, sp: 10 }; }
  on_snowplay(dt, s, o) { const p = this.p, P = this.g.player.pos; if (this.t > 5.5 || !s.snow) return null; if (!o.to || flat(p.pos, o.to) < 0.7) { const a = rand(0, 6.28); o.to = { x: P.x + Math.sin(a) * rand(2.5, 5), z: P.z + Math.cos(a) * rand(2.5, 5) }; if (p.vy === 0) p.vy = 6; this.g.vfx.burst('dust', tv.set(p.pos.x, p.pos.y + 0.2, p.pos.z), 6, { color: [1, 1, 1] }); } p.want.tongue = 1; p.happyT = Math.max(p.happyT, 0.2); if (this.t > 4.2) { p.want.roll = 1; return { hold: true }; } return { to: o.to, sp: 7 }; }
  // she brings you the ball herself and looks at you. (Press E or tap her to throw it.)
  on_bring(dt, s, o) {
    const p = this.p, g = this.g, P = g.player.pos; if (this.t > 16 || s.foe || g.inv.count('ball') < 1 || (g.toys && g.toys.ball)) return null; if (!o.mouth) { o.mouth = mouthful(p, 'ball'); this.say('squeak'); p.offer = () => { this.end(); if (g.toys) g.toys.throwBall(); return true; }; o.done = () => { p.offer = null; }; }
    p.happyT = Math.max(p.happyT, 0.2); if (flat(p.pos, P) > 2.1) return { to: P, sp: 7 }; p.want.bow = Math.sin(this.t * 2.4) > 0.1 ? 1 : 0; if (Math.random() < dt * 0.5) this.say('squeak', rand(0.9, 1.1)); return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) };
  }
  // she wants to play with Maisie. Maisie has other ideas
  on_play(dt, s, o) {
    const p = this.p, c = o.cat; if (!c || !c.root.visible || this.t > 9 || s.foe) return null; const d = flat(p.pos, c.pos); if (!o.go) { if (d > 2.4) return { to: c.pos, sp: 5 }; p.want.bow = 1; p.happyT = Math.max(p.happyT, 0.3); o.bt = (o.bt || 0) + dt; if (o.bt > 0.9) { o.go = true; this.say('bark', 1.2); if (c.life) c.life.flee(p); } return { look: Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z) }; }
    if (c.perched) { o.up = (o.up || 0) + dt; if (o.up > 3) return null; p.want.sit = 1; p.want.lookup = 1; if (Math.random() < dt * 0.9) this.say('bark', 1.1); if (d > 2.6) return { to: c.pos, sp: 5 }; return { look: Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z) }; } p.want.tongue = 1; return d > 1.1 ? { to: c.pos, sp: 7.5 } : { hold: true };
  }
  on_startle(dt, s, o) { const p = this.p; if (!o.go) { o.go = true; if (p.vy === 0) p.vy = 5.4; this.say(p.isDog ? 'whimper' : 'hiss', p.isDog ? 1.2 : 1); const a = o.from ? Math.atan2(p.pos.x - o.from.x, p.pos.z - o.from.z) : rand(0, 6.28); o.to = { x: p.pos.x + Math.sin(a) * 2, z: p.pos.z + Math.cos(a) * 2 }; } if (this.t > 1.1) return null; p.want.puff = 1; p.want.ears = 1; return this.t < 0.5 ? { to: o.to, sp: 5.5 } : { look: o.from ? Math.atan2(o.from.x - p.pos.x, o.from.z - p.pos.z) : p.yaw }; }
  // treasure: a crate nobody has opened yet, or a spot worth digging
  findTreasure() {
    const g = this.g, w = g.world, P = g.player.pos; let best = null, bd = 46; for (const c of w.crates || []) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > 9 && d < bd && Math.abs(c.y - P.y) < 9 && isCrate(w.get(c.x, c.y, c.z)) && !w.arenaAt(c.x, c.z, 1)) { bd = d; best = c; } }
    if (best && Math.random() < 0.65) { const at = spotNear(g, { x: best.x + 0.5, y: best.y, z: best.z + 0.5 }, 1.2, 2.2, () => true, 14); if (at) return { at, crate: best }; }
    const DIG = new Set([B.GRASS, B.DIRT, B.SAND, B.SNOW, B.SNOW_GRASS, B.GRAVEL, B.CLAY, B.ASH]); const at = spotNear(g, P, 13, 24, (x, y, z) => (DIG.has(w.get(Math.floor(x), y - 1, Math.floor(z))) && sky(w, x, y, z) > 13 && !w.arenaAt(x, z, 2) ? rand(0, 3) : false), 40, 3); return at ? { at } : null;
  }
  on_hunt(dt, s, o) {
    const p = this.p, g = this.g, P = g.player.pos; if (this.t > 75 || s.foe || g.riding) return null; const d = flat(p.pos, P), left = flat(p.pos, o.at); p.want.sniff = 1; if (this.t < 1.5) { p.yaw += Math.sin(this.t * 7) * dt * 3; return { hold: true }; } o.lost = d > 20 ? (o.lost || 0) + dt : 0; if (o.lost > 7) { this.say('whimper'); return null; }
    if (left < 1.1) { if (!o.crate) { p.digging = 2.6; p.bigFind = true; this.say('bark'); this.say('dig'); return null; } o.pt = (o.pt || 0) + dt; p.want.sniff = 0; p.want.sit = 1; p.happyT = Math.max(p.happyT, 0.3); if (Math.random() < dt * 0.8) this.say('bark', 1.15); if (o.pt > 22 || !isCrate(g.world.get(o.crate.x, o.crate.y, o.crate.z))) { p.happyT = 2; return null; } return { look: Math.atan2(o.crate.x + 0.5 - p.pos.x, o.crate.z + 0.5 - p.pos.z) }; }
    // she runs ahead, then stops and looks round to see where you are
    if (d > (o.wait ? 5 : 8.5)) { o.wait = true; p.want.sniff = 0; if (Math.random() < dt * 0.55) this.say('bark', 1.1); return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; } o.wait = false; o.st = p.speed < 0.6 ? (o.st || 0) + dt : 0; if (o.st > 3.5) return null; return { to: o.at, sp: 4.8 + Math.min(1.6, left * 0.1) };
  }

  // ---------------------------------------------------------------- the cats
  flee(from) { const s = { home: !this.p.with }; if (!this.startPerch(s, from)) this.go('startle', { from: from.pos }); }
  catFirst(s) {
    const p = this.p, g = this.g, P = g.player.pos, k = this.k, dora = p.id === 'dora'; const w = g.world;
    // Dora when you are in trouble: suddenly there is a lion
    if (dora && p.with && s.foe && s.foeD < 13 && (s.weak || s.hit) && !(p.lionT > 0) && this.ready('lion', 26)) { p.lionT = 13; if (k) this.end(); this.say('lion'); g.vfx.burst('success', tv.set(p.pos.x, p.pos.y + 0.6, p.pos.z), 26, { speed: 0.7 }); g.shake = Math.max(g.shake || 0, 0.25); p.target = s.foe; return; }
    if (p.target) { if (k) this.end(); return; } const roofed = s.rain && covered(w, p.pos.x, p.pos.y, p.pos.z);
    if (s.rain && !roofed && k !== 'shelter' && (dora || k !== 'perch') && this.ready('shelter', dora ? 5 : 14)) { const at = this.shelter(s, dora ? 15 : 9); if (at) return this.go('shelter', { at }); if (dora) return this.go('grumpy', {}); }
    if (!s.rain && this.wet > 0.6 && k !== 'shake' && this.ready('shake', 9)) return this.go('shake', {}); if (s.thunder > 0 && s.thunder < 1.4 && k !== 'startle' && k !== 'perch' && this.ready('scared', 20)) return this.go('startle', {});
    // Hera sticks her nose in while she sleeps: bop
    const h = g.pets.hera; if ((k === 'nap' || p.sitT > 3) && h && h.root.visible && h.pos.distanceTo(p.pos) < 0.95 && this.ready('bop', 18)) return this.go('bop', { on: h, back: k === 'nap' ? this.o : null });
    void P;
  }
  catPick(s) {
    const p = this.p, g = this.g, P = g.player.pos, L = [], dora = p.id === 'dora'; const add = (k, w) => { if (w > 0) L.push([k, w]); }; if (s.foe && p.with) return; const near = this.near(P, 8), calm = s.still > 1;
    if (dora) { if (this.ready('napq', 14)) add('nap', s.night ? 6 : 9); if (near && s.still > 2.5 && !s.busy) add('rub', 6); add('wash', 2); add('stretch', 1.6); if (near && s.still > 5) add('knead', 2); }
    else { add('perch', 8); add('wash', 1.5); add('stretch', 1); if (near && s.still > 3 && !s.busy) add('rub', 1.6); if (near && !s.busy) { const f = FISH.find((q) => g.inv.count(q) > 0); if (f && (this.cd.steal || 0) < this.clock) add('steal', 9); if ((this.cd.present || 40) < this.clock) add('present', 7); } const h = g.pets.hera; if (h.root.visible && h.pos.distanceTo(p.pos) < 8) add('stalk', 2.4); add('nap', s.sun ? 1.2 : 0.4); }
    void calm; const tot = L.reduce((a, e) => a + e[1], 0); let r = Math.random() * tot; for (const [k, w] of L) { r -= w; if (r > 0) continue; if (k === 'perch') this.startPerch(s); else if (k === 'nap') { const at = this.napSpot(s); if (at) this.go('nap', at); } else if (k === 'steal') { this.cd.steal = this.clock + rand(240, 420); this.go('steal', { k: FISH.find((q) => g.inv.count(q) > 0) }); } else if (k === 'present') { this.cd.present = this.clock + rand(170, 300); this.go('present', {}); } else if (k === 'stalk') this.go('stalk', { on: g.pets.hera }); else this.go(k, {}); return; }
  }
  centre(s) { return s.home ? this.p.homeSpot() : this.g.player.pos; }
  // a warm place: in the sun, against a sleeping friend, or by the fire after dark
  napSpot(s) {
    const g = this.g, p = this.p, c = this.centre(s); const d = g.pets.dragon; if (d && d.with && d.root.visible && d.stage > 0 && !d.air && d.speed < 0.2 && d.sitT > 2 && flat(d.pos, c) < 10 && (d.color === 'ember' || Math.random() < 0.4)) { const a = d.yaw + (Math.random() < 0.5 ? 1.35 : -1.35), r = [0.8, 1.3, 2][d.stage], x = d.pos.x + Math.sin(a) * r, z = d.pos.z + Math.cos(a) * r, y = standY(g.world, Math.floor(x), Math.floor(z), d.pos.y, 1, 2); if (y >= 0 && !inTheWay(g, { x, y, z }, 0.4)) return { at: { x, y, z }, by: d }; }
    const h = g.pets.hera; if (p.id === 'dora' && h.life && h.life.k === 'lie' && h.pos.distanceTo(p.pos) < 8) { const a = h.yaw + Math.PI / 2, x = h.pos.x + Math.sin(a) * 0.62, z = h.pos.z + Math.cos(a) * 0.62, y = standY(g.world, Math.floor(x), Math.floor(z), h.pos.y, 1, 1); if (y >= 0) return { at: { x, y, z }, by: h }; }
    if (s.night) { const f = g.campfire && g.campfire.pos; if (f && flat(f, c) < 14) { const at = spotNear(g, f, 1.6, 2.6, (x, y, z) => !inTheWay(g, { x, y, z }, 0.4), 18); if (at) return { at }; } }
    const at = spotNear(g, c, 1.6, 7, (x, y, z) => { if (inTheWay(g, { x, y, z }, 0.45)) return false; return (s.sun && sunny(g, x, y, z) ? 4 : 0) + rand(0, 1); }, 30); return at ? { at } : null;
  }
  shelter(s, R) { const g = this.g, w = g.world, c = this.centre(s); const at = spotNear(g, c, 0.5, R, (x, y, z) => (covered(w, x, y, z) ? 6 : false), 80, 3); if (at) return at; const d = g.pets.dragon; if (d && d.stage > 0 && d.with && d.root.visible && !d.air && flat(d.pos, c) < 10) return { x: d.pos.x, y: d.pos.y, z: d.pos.z, under: d }; return null; }
  on_shelter(dt, s, o) { const p = this.p; if ((!s.rain && this.t > 4) || flat(o.at, this.centre(s)) > 20) return null; if (o.at.under) { const d = o.at.under; if (d.air || d.speed > 0.5) return null; o.at.x = d.pos.x + Math.sin(d.yaw + 1.2) * [0.6, 0.8, 1.1][d.stage]; o.at.z = d.pos.z + Math.cos(d.yaw + 1.2) * [0.6, 0.8, 1.1][d.stage]; } p.want.ears = 1; const d = flat(p.pos, o.at); o.st = d > 0.5 && p.speed < 0.5 ? (o.st || 0) + dt : 0; if (o.st > 3) return null; if (d > 0.45) return { to: o.at, sp: 8.5 }; p.want.sit = 1; if (Math.random() < dt * 0.12) this.say('meow', p.id === 'dora' ? 0.72 : 1); return { look: Math.atan2(this.g.player.pos.x - p.pos.x, this.g.player.pos.z - p.pos.z) }; }
  on_grumpy() { const p = this.p; if (this.t > 4) return null; p.want.ears = 1; p.want.crouch = 0.6; p.want.shiver = 1; if (this.t < 0.05) this.say('meow', 0.7); return null; }
  on_nap(dt, s, o) {
    const p = this.p, g = this.g, c = this.centre(s); if (o.by && (o.by.air || o.by.speed > 0.8)) return null; if (flat(p.pos, c) > (s.home ? 30 : 11.5) || (s.rain && !covered(g.world, p.pos.x, p.pos.y, p.pos.z)) || this.t > (p.id === 'dora' ? 60 : 24)) return null; if (!s.home && s.still < 0.2 && inTheWay(g, p.pos, 0.45) === 3) return null;
    const d = flat(p.pos, o.at); if (!o.in) { o.st = p.speed < 0.3 ? (o.st || 0) + dt : 0; if (o.st > 3) return null; if (d > 0.4) return { to: o.at, sp: p.id === 'dora' ? 1.9 : 3 }; o.in = this.t; } const u = this.t - o.in; if (u < 1.3) { p.yaw += dt * 5; p.want.run = 0.3; return { hold: true }; } p.want.curl = 1; p.sleepy = true; if (Math.random() < dt * 0.35) g.vfx.burst('sparkle', tv.set(p.pos.x, p.pos.y + 0.5, p.pos.z), 1); if (this.near(g.player.pos, 4) && Math.random() < dt * 0.35) this.say('purr'); return { hold: true };
  }
  on_bop(dt, s, o) { const p = this.p, h = o.on; if (this.t < 0.6) { p.want.bop = 1; if (this.t > 0.25 && !o.hit) { o.hit = true; this.say('hiss', 1.2); if (h.life) h.life.go('startle', { from: p.pos }); } return { look: Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z) }; } if (o.back) { const b = o.back; this.k = null; this.o = null; this.go('nap', { at: b.at, by: b.by, in: this.clock ? 0.001 : 0 }); return { hold: true }; } return null; }
  on_rub(dt, s, o) { const p = this.p, g = this.g, P = g.player.pos; if (s.still < 0.2 || this.t > 7 || flat(p.pos, P) > 9) return null; if (o.a === undefined) { o.a = 2.2; o.d = Math.random() < 0.5 ? 1 : -1; } p.want.tailup = 1; const face = Math.atan2(-Math.sin(g.player.yaw), -Math.cos(g.player.yaw)); const x = P.x + Math.sin(face + o.a * o.d) * 0.78, z = P.z + Math.cos(face + o.a * o.d) * 0.78; if (Math.hypot(x - p.pos.x, z - p.pos.z) < 0.4) { o.a += dt * 1.5; if (!o.pr) { o.pr = true; this.say('purr'); } if (Math.random() < dt * 1.6) g.vfx.burst('hearts', tv.set(p.pos.x, p.pos.y + 0.6, p.pos.z), 1); } if (o.a > 4.1) return null; return { to: { x, z }, sp: Math.hypot(x - p.pos.x, z - p.pos.z) > 1.5 ? 3.4 : 1.7 }; }
  on_wash() { const p = this.p; if (this.t > 3.6) return null; p.want.sit = 1; p.want.wash = 1; return { hold: true }; }
  on_stretch() { const p = this.p; if (this.t > 1.9) return null; p.want.stretch = 1; return { hold: true }; }
  on_knead(dt) { const p = this.p; if (this.t > 3.5) return null; p.want.knead = 1; if (Math.random() < dt * 0.8) this.say('purr'); return { hold: true }; }
  // creeping up on Hera's tail
  on_stalk(dt, s, o) { const p = this.p, h = o.on; if (this.t > 9 || !h.root.visible || h.speed > 6) return null; const bx = h.pos.x - Math.sin(h.yaw) * 1.05, bz = h.pos.z - Math.cos(h.yaw) * 1.05, d = Math.hypot(bx - p.pos.x, bz - p.pos.z); if (!o.j) { if (d > 2.6) { p.want.crouch = d < 6 ? 1 : 0; return { to: { x: bx, z: bz }, sp: d < 6 ? 1.6 : 4 }; } o.w = (o.w || 0) + dt; p.want.crouch = 1; p.want.wiggle = 1; if (o.w > 1.1) { o.j = this.t; if (p.vy === 0) p.vy = 5.6; this.say('meow', 1.25); } return { look: Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z) }; } if (this.t - o.j < 0.5) return { to: { x: bx, z: bz }, sp: 5.5 }; if (h.life && !h.target && d < 1.6) h.life.go('startle', { from: p.pos }); return null; }

  // ---- up she goes: roofs, trees, crates, walls, even a sleeping dragon
  startPerch(s, from) {
    const g = this.g, w = g.world, c = this.centre(s), p = this.p; const d = g.pets.dragon; if (!from && d && d.with && d.root.visible && d.stage > 0 && !d.air && d.speed < 0.15 && d.sitT > 2.5 && flat(d.pos, c) < 11 && Math.random() < 0.5) return this.go('perch', { on: d, base: null });
    let best = null, bs = -1e9; for (let i = 0; i < 60; i++) {
      const a = rand(0, 6.283), r = rand(1.6, 8.5), xi = Math.floor(c.x + Math.sin(a) * r), zi = Math.floor(c.z + Math.cos(a) * r); if (xi < 2 || zi < 2 || xi > W - 3 || zi > D - 3) continue; const top = w.floorBelow(xi + 0.5, c.y + 8, zi + 0.5, 12), rise = top - c.y; if (rise < 0.9 || rise > 7.2) continue; if (IS_SOLID[w.get(xi, top, zi)] || IS_SOLID[w.get(xi, top + 1, zi)] || w.get(xi, top - 1, zi) === B.LAVA || w.get(xi, top - 1, zi) === B.CACTUS) continue;
      const q = { x: xi + 0.5, y: top, z: zi + 0.5 }; if (inTheWay(g, q, 0.45) === 2) continue; let base = null; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const by = standY(w, xi + dx, zi + dz, c.y, 2, 3, 1); if (by < 0 || top - by < 0.9 || top - by > 7.5) continue; let clear = true; for (let y = Math.ceil(by); y <= top; y++) if (IS_SOLID[w.get(xi + dx, y, zi + dz)]) { clear = false; break; } if (clear) { const e = Math.hypot(xi + dx + 0.5 - p.pos.x, zi + dz + 0.5 - p.pos.z); if (!base || e < base.e) base = { x: xi + dx + 0.5, y: by, z: zi + dz + 0.5, dx: -dx, dz: -dz, e }; } } if (!base) continue;
      const sc = rise * 0.6 - r * 0.2 - base.e * 0.12 + rand(0, 1.6) + (from ? flat(q, from.pos) * 0.2 : 0); if (sc > bs) { bs = sc; best = { top: q, base }; } } return best ? this.go('perch', best) : false;
  }
  on_perch(dt, s, o) {
    const p = this.p, g = this.g, c = this.centre(s); const top = o.on ? tv.set(o.on.pos.x - Math.sin(o.on.yaw) * [0, 0.1, 0.2][o.on.stage], o.on.pos.y + [0.5, 0.86, 1.22][o.on.stage], o.on.pos.z - Math.cos(o.on.yaw) * [0, 0.1, 0.2][o.on.stage]) : tv.set(o.top.x, o.top.y, o.top.z);
    if (!o.st) o.st = 'go'; if (o.on && (o.on.air || o.on.speed > 0.6 || o.on.act) && o.st !== 'go' && o.st !== 'down') { o.st = 'down'; o.t0 = this.t; o.from = p.pos.clone(); }
    if (o.st === 'go') { const b = o.on ? { x: top.x + Math.sin(o.on.yaw + 1.5) * [0.8, 1.2, 1.8][o.on.stage], z: top.z + Math.cos(o.on.yaw + 1.5) * [0.8, 1.2, 1.8][o.on.stage] } : o.base; const d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); o.wait = p.speed < 0.4 ? (o.wait || 0) + dt : 0; if (this.t > 9 || o.wait > 2.4) return null; if (d > 0.45) return { to: b, sp: 6 }; o.st = 'up'; o.t0 = this.t; o.from = p.pos.clone(); p.yaw = Math.atan2(top.x - p.pos.x, top.z - p.pos.z); if (Math.random() < 0.4) this.say('meow', 1.2); }
    if (o.st === 'up') {
      const rise = top.y - o.from.y, u = this.t - o.t0; p.want.run = 1; p.sitT = 0; if (rise <= 2.3 || o.on) { const k = clamp(u / 0.42, 0, 1); p.pos.lerpVectors(o.from, tv2.copy(top), k); p.pos.y += Math.sin(k * Math.PI) * 0.55; if (k >= 1) o.st = 'sit'; }
      else { const T = (rise - 0.4) / 5.2; if (u < T) { const wx = o.base.x + o.base.dx * 0.2, wz = o.base.z + o.base.dz * 0.2; p.pos.set(wx, o.from.y + u * 5.2, wz); p.yaw = Math.atan2(o.base.dx, o.base.dz); p.climb = 1; } else { const k = clamp((u - T) / 0.3, 0, 1); const wx = o.base.x + o.base.dx * 0.2, wz = o.base.z + o.base.dz * 0.2; p.pos.set(wx + (top.x - wx) * k, top.y - 0.4 * (1 - k) + Math.sin(k * Math.PI) * 0.35, wz + (top.z - wz) * k); p.climb = 1 - k; if (k >= 1) o.st = 'sit'; } } if (o.st === 'sit') { o.sit = this.t; o.stay = rand(16, 46); p.climb = 0; p.pos.copy(top); } return { own: true };
    }
    if (o.st === 'sit') {
      p.perched = true; p.pos.copy(top); p.climb = 0; const P = g.player.pos, u = this.t - o.sit; p.want.sit = o.on || p.id === 'dora' ? 0 : 1; if (o.on) p.want.lie = 1; p.want.taildown = 1; if (u > 6 && u < 9.5) { p.want.wash = 1; p.want.sit = 1; p.want.lie = 0; } p.yaw += angleDiff(p.yaw, Math.atan2(P.x - p.pos.x, P.z - p.pos.z) + (u > 14 ? Math.sin(u * 0.2) * 1.5 : 0)) * Math.min(1, dt * 2.4); p.sleepy = u > 22;
      if (Math.random() < dt * 0.06) this.say('meow', 1.15); const far = flat(p.pos, c) > (s.home ? 30 : 12.5); if (far || p.target || (s.rain && !covered(g.world, p.pos.x, p.pos.y, p.pos.z) && u > 2) || u > o.stay || (!o.on && !IS_SOLID[g.world.get(Math.floor(p.pos.x), Math.floor(p.pos.y - 0.5), Math.floor(p.pos.z))])) { o.st = 'down'; o.t0 = this.t; o.from = p.pos.clone(); p.perched = false; } return { own: true };
    }
    // down again in one leap
    if (!o.land) { const a = Math.atan2(c.x - p.pos.x, c.z - p.pos.z); for (const [da, r] of [[0, 2], [0.7, 2], [-0.7, 2], [0, 1.2], [1.4, 1.6], [-1.4, 1.6], [2.4, 1.6]]) { const x = p.pos.x + Math.sin(a + da) * r, z = p.pos.z + Math.cos(a + da) * r, y = standY(g.world, Math.floor(x), Math.floor(z), Math.min(o.from.y, c.y + 1), 1, 6, 1); if (y >= 0 && y < o.from.y + 0.1) { o.land = { x, y, z }; break; } } if (!o.land) o.land = o.base || { x: p.pos.x, y: g.world.floorBelow(p.pos.x, p.pos.y - 0.2, p.pos.z, 20), z: p.pos.z }; p.yaw = Math.atan2(o.land.x - p.pos.x, o.land.z - p.pos.z); }
    const k = clamp((this.t - o.t0) / 0.5, 0, 1); p.pos.set(o.from.x + (o.land.x - o.from.x) * k, o.from.y + (o.land.y - o.from.y) * k * k + Math.sin(k * Math.PI) * 0.3, o.from.z + (o.land.z - o.from.z) * k); p.want.run = 0.5; if (k >= 1) { this.say('land', 1); return null; } return { own: true };
  }

  // ---- a fish in your bag is a fish in the wrong place
  on_steal(dt, s, o) {
    const p = this.p, g = this.g, P = g.player.pos; if (this.t > 26) return null; const d = flat(p.pos, P);
    if (!o.st) { if (g.inv.count(o.k) < 1 || s.busy || this.t > 10) return null; p.want.crouch = d < 5 ? 1 : 0; const face = Math.atan2(-Math.sin(g.player.yaw), -Math.cos(g.player.yaw)), x = P.x - Math.sin(face) * 0.95, z = P.z - Math.cos(face) * 0.95; if (Math.hypot(x - p.pos.x, z - p.pos.z) > 0.6 && d > 1.15) return { to: { x, z }, sp: d < 5 ? 2 : 4.4 }; o.w = (o.w || 0) + dt; p.want.bop = 1; if (o.w < 0.45) return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; g.inv.take(o.k, 1); o.st = 'run'; o.mouth = mouthful(p, o.k); this.say('pickup', 1.2); this.say('meow', 1.3); g.ui.toast(`Maisie pinched a ${ITEMS[o.k].name}!`, '', itemIcon(o.k)); this.cd.present = Math.min(this.cd.present || 1e9, this.clock + rand(35, 60)); o.at = spotNear(g, P, 5, 8.5, (x2, y, z2) => !inTheWay(g, { x: x2, y, z: z2 }, 0.4), 24, 3) || { x: P.x + 5, z: P.z }; }
    if (o.st === 'run') { o.r = (o.r || 0) + dt; if (flat(p.pos, o.at) > 0.7 && o.r < 5) return { to: o.at, sp: 8.8 }; o.st = 'eat'; o.e = 0; } o.e += dt; p.want.sit = 1; p.want.eat = 1; if (Math.random() < dt * 3) { this.say('nibble'); g.vfx.burst('dust', tv.set(p.pos.x + Math.sin(p.yaw) * 0.4, p.pos.y + 0.3, p.pos.z + Math.cos(p.yaw) * 0.4), 1); } if (o.e > 3.4) { p.happyT = 2; this.say('purr'); return null; } return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) };
  }
  // …but she pays, in her own way
  on_present(dt, s, o) {
    const p = this.p, g = this.g, P = g.player.pos; if (this.t > 14) return null; if (!o.what) { const own = g.pets.odd || {}, left = ODD.filter((q) => !own[q.k]); o.what = left.length && Math.random() < 0.8 ? left[randInt(0, left.length - 1)] : ODD[randInt(0, ODD.length - 1)]; o.mouth = mouthful(p, 'odd_' + o.what.k); } p.want.tailup = 1; if (flat(p.pos, P) > 1.8) return { to: P, sp: 5 }; o.w = (o.w || 0) + dt; if (o.w < 0.35) { p.want.bow = 1; return { look: Math.atan2(P.x - p.pos.x, P.z - p.pos.z) }; }
    const q = o.what, own = (g.pets.odd = g.pets.odd || {}), first = !own[q.k]; own[q.k] = (own[q.k] || 0) + 1; this.say('meow', 1.15); this.say('pickup'); g.vfx.burst('sparkle', tv.set(p.pos.x, p.pos.y + 0.5, p.pos.z), 8); p.happyT = 2; const n = ODD.filter((e) => own[e.k]).length; g.ui.toast(first ? `Maisie brings you something: ${q.name}. ${q.line}` : `Maisie brings you ${q.name.replace(/^An? /, 'another ').toLowerCase()}, and ${(() => { const c = randInt(6, 14); g.addCoins(c, true); return c; })()} coins with it`, 'bonus', g.oddIcon ? g.oddIcon(q.k) : null);
    if (first && n === ODD.length) { g.inv.add('golden_apple', 1); g.addCoins(150, true); g.audio.sfx('fanfare'); g.ui.banner('Maisie\'s treasure is complete!', 'All twelve. You get a Golden Apple and 150 coins', 4200); } g.save && g.save(); return null;
  }
}

// ---------------------------------------------------------------- dragons: what they get up to on the ground
const LONG = { guard: 5, show: 2.6, shake: 1.2, stretch: 2, nuzzle: 3.2, look: 2.4, bow: 2, spin: 1.9, hop: 1.6, sneeze: 1.5, roll: 2.8, tease: 6, hide: 6, preen: 3, yawn: 2.1, sniff: 5.5, scratch: 1.8, dance: 3, roarback: 1.6, beg: 6 };
export class DragonLife {
  constructor(d) { this.d = d; this.next = rand(3, 6); this.k = null; this.t = 0; this.o = null; this.clock = 0; this.cd = {}; }
  go(k, o = {}) { if (this.k) this.end(); this.k = k; this.t = 0; this.o = o; this.d.act = k; this.d.actT = 0; return true; }
  end() { const o = this.o; this.k = null; this.o = null; this.d.act = null; if (o && o.done) o.done(); }
  ready(k, cd) { if ((this.cd[k] || 0) > this.clock) return false; this.cd[k] = this.clock + cd; return true; }
  // called while it is with you and has nothing to fight; idle: how long it has been standing about
  update(dt, s, idle, dist) {
    const d = this.d, g = d.g, P = PERS[d.pers], U = g.player.pos; this.clock += dt; this.t += dt; d.actT = this.t; if (d.injured || s.busy) { if (this.k && this.k !== 'dance') this.end(); if (d.injured) return null; }
    if (s.thunder > 0 && s.thunder < 1.2 && this.ready('thunder', 16)) { if (d.pers === 'brave' || d.pers === 'proud') this.go('roarback'); else if (d.pers === 'shy') this.go('hide', { from: null }); }
    // something tasty in your hand gets its attention, its favourite food most of all
    const { FOODS } = d; if (s.hand && FOODS && FOODS[s.hand] && dist < 9 && !this.k && (d.pers === 'greedy' || s.hand === P.food || this.ready('beg', 12))) this.go('beg', { fav: s.hand === P.food });
    if (d.pers === 'shy' && s.foe && s.foeD < 14 && d.level < 4 && !s.weak && this.ready('hide', 20)) this.go('hide', { from: s.foe.pos });
    if (d.pers === 'brave' && s.foe && s.foeD < 16 && !this.k && this.ready('guard', 12)) this.go('guard', { foe: s.foe });
    if (!this.k) { if (idle < 1.2 || s.busy) return null; this.next -= dt * (idle > 5 ? 1.3 : 1); if (this.next > 0) return null; this.next = rand(4, 10) * (d.pers === 'cheeky' ? 0.6 : 1); this.pick(s); if (!this.k) return null; }
    const L = LONG[this.k] || 2; if (this.t > L) { this.end(); return null; } const r = this.run(dt, s, dist, U); if (r === false) { this.end(); return null; } return r || { hold: true };
  }
  pick(s) {
    const d = this.d, g = d.g, A = PERS[d.pers].acts, L = Object.entries(A).filter(([k]) => { if (k === 'tease') return g.pets.cats.some((c) => c.root.visible && c.pos.distanceTo(d.pos) < 9 && c.life && !['startle', 'perch', 'steal'].includes(c.life.k)); if (k === 'hide') return false; if (k === 'nuzzle') return s.still > 2; return true; }); if (s.snow && d.color === 'frost') L.push(['roll', 8]); if (d.wetK > 0.5) L.push(['shake', 12]);
    let r = Math.random() * L.reduce((a, e) => a + e[1], 0); for (const [k, w] of L) { r -= w; if (r <= 0) { this.go(k, k === 'tease' ? { cat: g.pets.cats.filter((c) => c.root.visible).sort((a, b) => a.pos.distanceTo(d.pos) - b.pos.distanceTo(d.pos))[0] } : {}); return; } }
  }
  run(dt, s, dist, U) {
    const d = this.d, g = d.g, o = this.o, t = this.t, once = (at, fn) => { if (t >= at && !o['x' + at]) { o['x' + at] = true; fn(); } }; const to = (p) => Math.atan2(p.x - d.pos.x, p.z - d.pos.z); const v = PERS[d.pers].voice * [1.9, 1.35, 1][d.stage];
    switch (this.k) {
      case 'yawn': once(0.35, () => g.audio.sfx('yawn', v)); return null;
      case 'shake': once(0.05, () => { g.audio.sfx('shakeoff', 0.8); d.wetK = 0; }); return null;
      case 'sneeze': once(0.8, () => { g.audio.sfx('sneeze', v); const c = d.power.rgb, m = d.mouth(tv); for (let i = 0; i < 14; i++) g.vfx.glow.add(m.x, m.y, m.z, Math.sin(d.yaw) * rand(3, 8) + rand(-1, 1), rand(-0.5, 2), Math.cos(d.yaw) * rand(3, 8) + rand(-1, 1), rand(0.25, 0.5), rand(0.1, 0.24), c[0], c[1], c[2], 0, 2); g.vfx.burst('smoke', m, 2); if (d.vy === 0) d.vy = 3; }); return null;
      case 'hop': if (d.onGround !== false && d.vy === 0 && Math.floor(t * 2.6) !== o.h) { o.h = Math.floor(t * 2.6); d.vy = d.stage === 2 ? 4 : 5.2; } once(0.1, () => g.audio.sfx('chirp', v)); return { look: to(U) };
      case 'dance': if (d.vy === 0 && Math.floor(t * 2.2) !== o.h) { o.h = Math.floor(t * 2.2); d.vy = 4.5; } d.yaw += dt * 5; if (Math.random() < dt * 7) g.vfx.burst('hearts', tv.set(d.pos.x, d.pos.y + d.height + 0.4, d.pos.z), 1); return null;
      case 'spin': d.yaw += dt * 7.5; once(0.05, () => g.audio.sfx('chirp', v)); return null;
      case 'show': once(0.4, () => d.voice('show')); d.yaw += dt * 0.5; return null;
      case 'roarback': once(0.3, () => { g.audio.sfx('roar', v * 0.9); g.shake = Math.max(g.shake || 0, d.stage * 0.12); }); d.jaw = t > 0.3 && t < 1.2 ? 1 : d.jaw; return null;
      case 'guard': { const f = o.foe && o.foe.alive ? o.foe.pos : null; if (o.foe && !f) return false; return { look: f ? to(f) : Math.atan2(d.pos.x - U.x, d.pos.z - U.z) + Math.sin(t * 0.9) * 0.5 }; }
      case 'nuzzle': { const r = [1.1, 1.8, 3.1][d.stage]; if (dist > r + 0.3 && t < 2) return { to: U, sp: 2.4 }; once(2, () => { if (dist < r + 1.4) { g.vfx.burst('hearts', tv.set(U.x, U.y + 1.7, U.z), 6); g.audio.sfx('purr'); d.love(1, 'cuddle', 40); } }); return { look: to(U) }; }
      case 'look': { const L = [...g.pets.list.filter((q) => q !== d && q.root.visible), ...g.spawner.list.filter((c) => c.wild && c.root.visible)].filter((q) => q.pos.distanceTo(d.pos) < 12); if (!o.at) o.at = L.length ? L[randInt(0, L.length - 1)] : { pos: U }; d.lookAt = o.at.pos; return null; }
      case 'bow': once(0.1, () => g.audio.sfx('chirp', v * 1.1)); return { look: to(U) };
      // the greedy one follows its nose, and often enough there really is something
      case 'sniff': { if (!o.to) { const a = d.yaw + rand(-1, 1); o.to = { x: d.pos.x + Math.sin(a) * rand(2, 4), z: d.pos.z + Math.cos(a) * rand(2, 4) }; } once(0.2, () => g.audio.sfx('sniff', 0.7)); once(2, () => g.audio.sfx('sniff', 0.7)); once(4.6, () => { if (Math.random() < 0.55) { const n = randInt(1, 3); g.inv.add('berry', n); g.ui.toast(`+${n} Glowberry`, 'bonus', itemIcon('berry')); g.audio.sfx('nibble', 0.7); g.vfx.burst('leaf', tv.set(d.pos.x + Math.sin(d.yaw), d.pos.y + 0.3, d.pos.z + Math.cos(d.yaw)), 8); } }); return flat(d.pos, o.to) > 0.6 && t < 4.4 ? { to: o.to, sp: 1.1 } : null; }
      case 'beg': { const h = s.hand; if (!h || !d.FOODS[h] || dist > 11) return false; const fav = h === PERS[d.pers].food; d.happyT = Math.max(d.happyT, 0.2); if (fav && d.vy === 0 && Math.random() < dt * 1.6) { d.vy = 4.2; g.vfx.burst('hearts', tv.set(d.pos.x, d.pos.y + d.height + 0.3, d.pos.z), 3); } if (Math.random() < dt * (fav ? 0.8 : 0.3)) g.audio.sfx('chirp', v); const r = [1.6, 2.5, 4.2][d.stage]; if (t > 5.7) this.t = 3; return dist > r ? { to: U, sp: fav ? 5 : 3 } : { look: to(U) }; }
      // the shy one: behind you, as small as it can make itself
      case 'hide': { const f = o.from, a = f ? Math.atan2(U.x - f.x, U.z - f.z) : g.player.yaw, r = [1.2, 2, 3.4][d.stage], x = U.x + Math.sin(a) * r, z = U.z + Math.cos(a) * r; once(0.1, () => g.audio.sfx('whimper', 1.1)); return Math.hypot(x - d.pos.x, z - d.pos.z) > 0.8 ? { to: { x, z }, sp: 6 } : { look: f ? Math.atan2(f.x - d.pos.x, f.z - d.pos.z) : to(U) }; }
      case 'tease': { const c = o.cat; if (!c || !c.root.visible) return false; const q = flat(c.pos, d.pos); if (!o.puff && q > [1.5, 2.4, 3.6][d.stage]) return { to: c.pos, sp: 3 }; if (!o.puff) { o.puff = t; const m = d.mouth(tv); g.audio.sfx('sneeze', v * 1.2); for (let i = 0; i < 12; i++) g.vfx.soft.add(m.x, m.y, m.z, Math.sin(d.yaw) * rand(2, 5) + rand(-0.5, 0.5), rand(0, 1), Math.cos(d.yaw) * rand(2, 5) + rand(-0.5, 0.5), rand(0.4, 0.8), rand(0.1, 0.2), 0.7, 0.7, 0.75, -0.6, 1.5); if (c.life) c.life.go('startle', { from: d.pos }); } if (t - o.puff > 1.4) return false; d.happyT = Math.max(d.happyT, 0.4); return { look: to(c.pos) }; }
      default: return null;
    }
  }
}
// how each of those looks: bends the dragon's joints on top of its normal stance.  u: seconds into it
export function poseAct(d, p, u, dt = 1 / 60) {
  const k = d.act, L = LONG[k] || 2; const e = (d.actK = damp(d.actK || 0, k && u < L - 0.25 ? 1 : 0, 9, dt)); if (e < 0.01 && !k) return; if (k) d.actLast = k; const a = k || d.actLast, S = Math.sin; const add = (b, x, y = 0, z = 0) => { b.rotation.x += x * e; b.rotation.y += y * e; b.rotation.z += z * e; };
  switch (a) {
    case 'yawn': add(p.neck, -0.35); add(p.head, -0.45); p.jaw.rotation.x = Math.max(p.jaw.rotation.x, 0.85 * e * Math.max(0, S(Math.min(1, u / 1.7) * Math.PI))); d.shut = 1; break;
    case 'stretch': add(p.body, 0.3); add(p.legFL, -0.75); add(p.legFR, -0.75); add(p.legBL, -0.25); add(p.legBR, -0.25); add(p.tail1, -0.5); add(p.neck, -0.45); d.openW = 0.45 * e; break;
    case 'shake': add(p.body, 0, 0, S(u * 34) * 0.14); add(p.head, 0, 0, S(u * 31 + 1) * 0.35); add(p.tail1, 0, S(u * 30) * 0.3); d.openW = 0.2 * e; break;
    case 'scratch': add(p.body, -0.2, 0, -0.16); add(p.legBR, -1.5 + S(u * 26) * 0.35); add(p.head, 0.1, -0.5, 0.45); break;
    case 'preen': add(p.neck, 0.1, 1.0); add(p.head, 0.35 + S(u * 9) * 0.08, 0.9); d.openW = 0.25 * e; p.jaw.rotation.x = Math.abs(S(u * 9)) * 0.2 * e; break;
    case 'show': d.openW = e; add(p.neck, -0.38); add(p.head, 0.22); add(p.body, -0.12); break;
    case 'roarback': add(p.neck, -0.5); add(p.head, -0.25); d.openW = 0.7 * e; break;
    case 'guard': add(p.neck, -0.22, S(u * 0.8) * 0.35); add(p.head, 0.1); add(p.body, -0.06); break;
    case 'bow': case 'beg': if (a === 'beg') { add(p.neck, -0.15); add(p.head, 0.12, 0, S(u * 3) * 0.18); p.jaw.rotation.x = Math.max(p.jaw.rotation.x, (0.12 + Math.max(0, S(u * 7)) * 0.16) * e); break; } add(p.body, 0.34); add(p.legFL, -0.9); add(p.legFR, -0.9); add(p.neck, -0.5); add(p.tail1, -0.55, S(u * 15) * 0.5); break;
    case 'spin': add(p.neck, 0.1, 1.1); add(p.head, 0.2, 0.7); add(p.tail1, 0, 0.8); add(p.tail2, 0, 0.7); break;
    case 'roll': add(p.body, 0, 0, Math.PI * (u < 2.3 ? 1 : 0.2)); p.body.position.y += [0.06, -0.14, -0.24][d.stage] * e; add(p.neck, [0.55, 0.8, 0.85][d.stage]); add(p.head, -0.25, S(u * 4) * 0.3); add(p.legFL, S(u * 11) * 0.6); add(p.legFR, -S(u * 10) * 0.6); add(p.legBL, S(u * 12) * 0.6); add(p.legBR, -S(u * 9) * 0.6); break;
    case 'nuzzle': add(p.neck, 0.55); add(p.head, 0.1 + S(u * 5) * 0.1, S(u * 4) * 0.2); d.shut = u > 1.8 ? 1 : d.shut; break;
    case 'sniff': add(p.neck, 0.95); add(p.head, 0.25 + S(u * 13) * 0.06, S(u * 3) * 0.25); break;
    case 'sneeze': add(p.neck, u < 0.8 ? -0.45 * Math.min(1, u * 1.6) : 0.4); add(p.head, u < 0.8 ? -0.3 : 0.2); p.jaw.rotation.x = Math.max(p.jaw.rotation.x, u > 0.7 && u < 1.05 ? 0.6 : 0); d.shut = u > 0.3 && u < 1.1 ? 1 : d.shut; break;
    case 'hide': add(p.neck, 0.55); add(p.head, 0.35); p.body.position.y -= 0.07 * e * (d.stage + 1); add(p.legFL, -0.5); add(p.legFR, -0.5); add(p.legBL, 0.5); add(p.legBR, 0.5); d.shut = Math.max(d.shut || 0, 0.45); d.openW = 0.12 * e; break;
    case 'dance': case 'hop': d.openW = 0.6 * e * Math.abs(S(u * 8)); add(p.head, 0, 0, S(u * 8) * 0.2); break;
    default: break;
  }
}
