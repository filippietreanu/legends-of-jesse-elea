// Transylvania at war: this looks after the guns on the terrace, the tank in the woods, the mountain and the vampires' nest, and remembers what
// everybody has already found. What belongs to you (weapons, the tank, your records) is in dracS.me.war, what belongs to the island is in dracS.w.war.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { clamp, damp, rand, hash2 } from '../util.js';
import { CATAPULT, GUNS, TERRACE } from './sites.js';
import { freeSpot } from './catapult.js';
import { Army } from './battle.js';
import { ArmyHud } from './armyhud.js';
import { ballPile } from './cannon.js';
import { Summit } from './summit.js';
import { Nest } from './nest.js';
import { Stash } from './stash.js';

const tv = new THREE.Vector3();
export class WarIsle {
  constructor(g) {
    this.g = g; const w = g.world, S = g.dracS || (g.dracS = {}); this.on = !!(w.war && S.me); this.t = 0; this.guns = []; this.root = new THREE.Group(); g.scene.add(this.root); this.catapult(); if (!this.on) return; this.me = S.me.war = S.me.war && typeof S.me.war === 'object' ? S.me.war : {}; this.wd = S.w.war = S.w.war && typeof S.w.war === 'object' ? S.w.war : {}; if (!this.me.a || typeof this.me.a !== 'object') this.me.a = {};
    if (w.war.terrace) this.terrace(); if (w.war.shed && !this.me.tank) this.shed(); if (w.war.summit) this.summit = new Summit(g, this.me); if (w.war.nest) this.nest = new Nest(g, this.wd, this.me); this.stash = new Stash(g, this.me); if (w.war.field) { this.army = g.army = new Army(g, w.war.field); this.army.hud = new ArmyHud(g, this.army); }
  }
  // ---------------------------------------------------------------- every island has a catapult, not far from the camp (this one stands by the castle)
  catapult() {
    const g = this.g, w = g.world, s = this.on ? { x: CATAPULT.x, z: CATAPULT.z, y: w.floorBelow(CATAPULT.x, 80, CATAPULT.z, 60) } : w.camp ? this.free() : null; if (!s) return; const v = new g.vehicleClass(g, 'catapult', s.x, s.y, s.z, this.on ? -2.5 : Math.atan2(192 - s.x, 192 - s.z)); v.rental = true; v.club = 'war'; v.am = this.on ? 1 : 0; v.keepMsg = 'This catapult stays here. Build your own in Craft → Vehicles!'; v.label = () => 'Climb into the catapult!'; v.onWreck = () => { this.lateCat = 25; }; g.vehicles.list.push(v); this.cat = v; w.catapult = { x: s.x, z: s.z };
  }
  // ---------------------------------------------------------------- the castle's cannons
  terrace() {
    const T = this.g.world.war.terrace; GUNS.forEach((h, i) => this.gun(i)); for (let i = 0; i < GUNS.length - 1; i++) { const a = (GUNS[i] + GUNS[i + 1]) / 2, m = ballPile(); m.position.set(T.x + Math.sin(a) * 4.9, T.y, T.z + Math.cos(a) * 4.9); m.rotation.y = a; this.root.add(m); }
    // a long red flag with a bat on it
    const S = new Shape(); S.pole([0, 0, 0], [0, 9.4, 0], 0.09, 0x4b505c, { sides: 8 }); S.ball(0, 9.5, 0, 0.16, 0xffd24a, 0.3, 1, 8); const pole = S.mesh(); pole.position.set(T.x - 3.6, T.y, T.z - 4.2); this.root.add(pole); const BAT = ['.........#...#.........', '....##...##.##...##....', '..######.#####.######..', '.#########.#.#########.', '#######################', '#######################', '###.###.#######.###.###', '##...#...#####...#...##', '#....#...#####...#....#', '..........###..........', '..........#.#..........'], g2 = new THREE.PlaneGeometry(3.4, 2, 34, 20).toNonIndexed(), p = g2.attributes.uv, m2 = p.count, c2 = new Float32Array(m2 * 3); for (let i = 0; i < m2; i += 6) { let u = 0, v = 0; for (let k = 0; k < 6; k++) { u += p.getX(i + k) / 6; v += p.getY(i + k) / 6; } const X = Math.floor(u * 34), Y = Math.floor((1 - v) * 20), row = BAT[Y - 4], C = row && row[X - 5] === '#' ? [0.012, 0.01, 0.016] : X === 33 || Y === 0 || Y === 19 ? [0.75, 0.45, 0.06] : [0.5, 0.012, 0.016]; for (let k = 0; k < 6; k++) c2.set(C, (i + k) * 3); } g2.translate(1.7, 0, 0); g2.setAttribute('color', new THREE.BufferAttribute(c2, 3)); g2.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(m2).fill(0.1), 1)); const q = new Shape().mesh().material.clone(); q.side = THREE.DoubleSide; this.flag = new THREE.Mesh(g2, q); this.flag.position.set(T.x - 3.6, T.y + 8.2, T.z - 4.2); this.root.add(this.flag);
  }
  gun(i) { const g = this.g, T = g.world.war.terrace, h = GUNS[i], v = new g.vehicleClass(g, 'cannon', T.x + Math.sin(h) * 4.7, T.y, T.z + Math.cos(h) * 4.7, h); v.base = h; v.arc = 0.82; v.rental = true; v.club = 'war'; v.gun = i; v.keepMsg = 'The castle\'s cannons stay where they are. Build your own in Craft → Vehicles!'; v.onWreck = () => { this.back = this.back || []; this.back.push({ i, t: 30 }); g.ui.toast('The cannon is wrecked! The castle will bring a new one soon.', 'fail'); }; g.vehicles.list.push(v); this.guns[i] = v; }
  // ---------------------------------------------------------------- the iron beast in the woods
  shed() {
    const g = this.g, S = g.world.war.shed, v = new g.vehicleClass(g, 'tank', S.x, S.y, S.z + 0.3, Math.PI, 0); v.rental = true; v.secret = true; v.club = 'war'; v.keepMsg = 'It is stuck. Pull off the ivy and start it first!'; v.h = Math.PI; v.tu = Math.PI + 0.35; g.vehicles.list.push(v); this.tank = v; v.ivy = this.me.ivy ?? 3; v.label = () => (v.ivy > 0 ? 'Pull off the ivy' : g.inv.count('fuel') < 1 && !this.me.fuel ? 'Look inside' : 'Start the engine!'); v.onMount = () => this.wake(v); v.onWreck = () => { this.tank = null; this.lateTank = 40; };
    this.ivy = []; for (let k = 0; k < 3; k++) { const Q = new Shape(); for (let i = 0; i < 46; i++) { const r = (a) => hash2(i * 3 + k * 200, a, 91), x = (r(1) - 0.5) * 3.1, z = (r(2) - 0.5) * 4.6, on = Math.abs(x) < 1.05 && Math.abs(z) < 1.2, y = (on ? 2.12 : 1.42) + r(3) * 0.18, s = 0.16 + r(4) * 0.2, a = r(5) * 6.283, c = [0x3f6b2c, 0x4f7f34, 0x5d8f3c, 0x35592a][i % 4]; for (const [q, w2] of [[a, 1], [a + 1.3, 0.8]]) { const dx = Math.cos(q) * s, dz = Math.sin(q) * s; Q.quad([x - dx, y, z - dz], [x + dz * w2, y + 0.07, z - dx * w2], [x + dx, y + 0.02, z + dz], [x - dz * w2, y + 0.05, z + dx * w2], c); Q.quad([x - dz * w2, y + 0.05, z + dx * w2], [x + dx, y + 0.02, z + dz], [x + dz * w2, y + 0.07, z - dx * w2], [x - dx, y, z - dz], c); } if (Math.abs(x) > 1.2 && i % 2) for (let d = 1; d < 5; d++) { const X = Math.sign(x) * 1.56; Q.quad([X, y - d * 0.24, z - 0.13], [X, y - d * 0.24 + 0.05, z + 0.13], [X, y - d * 0.24 + 0.24, z + 0.1], [X, y - d * 0.24 + 0.2, z - 0.1], c); Q.quad([X, y - d * 0.24 + 0.2, z - 0.1], [X, y - d * 0.24 + 0.24, z + 0.1], [X, y - d * 0.24 + 0.05, z + 0.13], [X, y - d * 0.24, z - 0.13], c); } } const m = Q.mesh(); m.visible = k < v.ivy; v.root.add(m); this.ivy.push(m); }
  }
  // true: you may climb in
  wake(v) {
    const g = this.g, p = v.pos; if (v.awake) return true; const n = performance.now(); if (n - (this.pressT || 0) < 420) return false; this.pressT = n;
    if (v.ivy > 0) { v.ivy--; this.me.ivy = v.ivy; this.ivy[v.ivy].visible = false; g.audio.sfx('shakeoff', 0.8); g.player.throwT = 0.4; for (let i = 0; i < 26; i++) g.vfx.burst('block', tv.set(p.x + rand(-1.6, 1.2), p.y + rand(1, 2), p.z + rand(-2.2, 1.8)), 1, { color: { r: 0.1, g: 0.24, b: 0.05 } }); if (v.ivy === 2) g.ui.toast('There is something BIG under this ivy…', 'bonus'); else if (v.ivy === 1) g.ui.toast('It is made of iron! It has… wheels? No, tracks!', 'bonus'); else { g.audio.sfx('thrill'); g.ui.banner('It\'s a TANK!', 'It has been asleep in these woods for a hundred years', 3600); } if (g.save) g.save(); return false; }
    if (!this.me.fuel) { this.me.fuel = 1; g.inv.add('fuel', 5); g.audio.sfx('crate'); g.ui.toast('You find 5 old cans of Fire Fuel under the seat. Now start the engine!', 'bonus', g.itemIcon('fuel')); return false; }
    // it coughs, it shakes, it starts
    this.start = { t: 0, n: 0 }; v.awake = true; v.secret = false; v.rental = false; v.club = null; this.me.tank = 1; g.ui.banner('The secret tank is yours!', 'Drive it anywhere: walls can\'t stop it. G packs it into your bag, for every island!', 5200); g.audio.sfx('fanfare'); g.addCoins(100); g.quests && g.quests.add('trick', 1); for (let i = 0; i < 26; i++) g.war.blobs.add(p.x + rand(-0.8, 0.8), p.y + 1.1, p.z + rand(2, 2.8), rand(-0.6, 0.6), rand(0.6, 2), rand(1, 3), rand(1, 2.4), 0.2, rand(0.5, 1.1), 0, [0.08, 0.075, 0.075], { wait: rand(0, 0.6) }); g.shake = 0.4; if (g.save) g.save(); return true;
  }

  prompt(P) { const a = this.army ? this.army.prompt(P) : []; return a.length ? a : this.stash ? this.stash.prompt(P) : []; }
  interact(P) { return (this.army && this.army.interact(P, 'E')) || (this.stash ? this.stash.interact(P) : false); }
  net(id, d) { if (d.k === 'b') { if (this.army && this.army.net) this.army.net(id, d); return true; } return d.k === 'n' && this.nest ? this.nest.net(id, d) : false; }
  // flat, open, and nobody's balloon or jet standing there already
  free() { const g = this.g, w = g.world, A = g.vehicles.list.map((v) => v.pos); return freeSpot(w, 3, 14, 46, A) || freeSpot(w, 2, 14, 50, A) || freeSpot(w, 3, 46, 90, A) || freeSpot(w); }
  greet() { if (this.nest) this.nest.share(); /* (everybody has their own guns, tank and mountain) */ }
  update(dt) {
    const g = this.g; if (this.lateCat > 0) { this.lateCat -= dt; if (this.lateCat <= 0) this.catapult(); } if (!this.on) return; this.t += dt; if (this.army) this.army.update(dt); if (this.flag && this.flag.position.distanceTo(g.camera.position) < 90) { const p = this.flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 3.4; p.setZ(i, Math.sin(this.t * 5 - u * 7) * 0.26 * u); } p.needsUpdate = true; this.flag.rotation.y = 0.5 + Math.sin(this.t * 0.5) * 0.25; }
    if (this.back) for (let i = this.back.length - 1; i >= 0; i--) { this.back[i].t -= dt; if (this.back[i].t <= 0) { const b = this.back.splice(i, 1)[0]; this.gun(b.i); const v = this.guns[b.i]; g.vfx.burst('success', tv.set(v.pos.x, v.pos.y + 1, v.pos.z), 20, { speed: 0.5 }); } } if (this.lateTank > 0) { this.lateTank -= dt; if (this.lateTank <= 0 && !this.me.tank) this.shed(); }
    if (this.stash) this.stash.update(dt); if (this.summit) this.summit.update(dt); if (this.nest) { this.nest.update(dt); g.ui.bossBar(this.nest.bar()); }
  }
  clear() { if (this.army) { this.army.clear(); this.army = this.g.army = null; } if (this.stash) this.stash.clear(); if (this.summit) this.summit.clear(); if (this.nest) { this.nest.clear(); this.g.ui.bossBar(null); } this.g.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
}
void clamp; void damp; void TERRACE;
