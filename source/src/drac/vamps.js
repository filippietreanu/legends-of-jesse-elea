// The vampires, and Count Dracula himself. Sunlight and garlic beat them, and when they have had enough they are gone in a puff of bats.
// Nobody is ever bitten: they swish their capes and shout "Boo!". On a shared island the host moves them and everybody else sees them move.
import * as THREE from 'three';
import { Monster, MONSTERS, MAKERS } from '../monsters.js';
import { vampireBuilder, countBuilder, batBuilder } from './models.js';
import { instantiate } from '../creatures/voxmodel.js';
import { Face } from '../life.js';
import { IS_SOLID } from '../blocks.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { W, D, H } from '../world.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), TAU = Math.PI * 2;
const V = { vampire: true, touch: 2, speed: 3.4, size: 1.02, drops: [['gloom_shard', 0.5, 1], ['garlic', 0.3, 1], ['ruby', 0.1, 1], ['health_potion', 0.14, 1]], rune: 0.05 };
Object.assign(MONSTERS, {
  vampire: { ...V, name: 'Vampire', build: vampireBuilder(0), hp: 26 }, vampire_lady: { ...V, name: 'Vampire Lady', build: vampireBuilder(1), hp: 24, speed: 3.8 }, vampire_young: { ...V, name: 'Young Vampire', build: vampireBuilder(2), hp: 20, speed: 4.2, size: 0.92 },
  count: { vampire: true, name: 'Count Dracula', build: countBuilder(), hp: 130, touch: 3, speed: 4.2, size: 1.14, drops: [], rune: 0, persist: true, boss: true },
});
export const VAMPS = ['vampire', 'vampire_lady', 'vampire_young'];
// how much real sunshine falls on a place: 0 or 1
export function sunAt(g, p) { if (g.sky.isNight || g.sky.sunDir.y < 0.1) return 0; const x = Math.floor(p.x), y = Math.floor(p.y + 1), z = Math.floor(p.z), w = g.world; if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return 1; return w.light && (w.light.L[(x * D + z) * H + y] & 15) < 15 ? 0 : 1; }
const wavy = (o, t, sp = 11, a = 0.75) => { const f = Math.sin(t * sp) * a, k = Math.sin(t * sp - 0.7) * a * 0.8; const p = o.parts; p.wingL.rotation.z = -f; p.wingR.rotation.z = f; p.tipL.rotation.z = -k; p.tipR.rotation.z = k; };
const LINES = ['Good evening!', 'Mind my cape!', 'Boo!', 'Is that… garlic?', 'Not the sun! My skin!', 'I only came for the dancing.', 'Fear me! Please?', 'Who left the window open?'];

export class Vampire extends Monster {
  constructor(g, type, pos) { super(g, type, pos); this.face = new Face(this.parts); this.form = 0; this.formT = rand(4, 8); this.fa = rand(0, TAU); this.sunT = 0; this.H = this.height; this.R = this.radius; this.sayT = rand(3, 9); }
  bits() { return (this.form ? 4 : 0) | (this.stunT > 0 ? 8 : 0); }
  onBits(fl) { const f = fl & 4 ? 1 : 0; if (f !== this.form) this.toForm(f); if (fl & 8) this.stunT = 0.3; }
  toForm(f) {
    if (f === this.form) return; const g = this.g; this.form = f; const c = this.center(tv); g.vfx.burst('smoke', c, 12, { color: [0.36, 0.28, 0.46] }); g.audio.sfx('flapoff', 1, this.pos); if (!this.bat) { this.bat = instantiate('drac_bat', batBuilder(false), this.mat); this.bat.root.scale.setScalar(0.85); this.root.add(this.bat.root); } this.bat.root.visible = !!f; this.mesh.visible = !f; this.height = f ? 0.8 : this.H; this.radius = f ? 0.55 : this.R; this.vy = 0; if (g.drac) g.drac.bats.burst(c, 3, { life: 0.6 });
  }
  hurt(n, o = {}) {
    if (!this.proxy && this.alive && !this.leaving && !o.soft && this.dodge > 0) { this.formT = Math.max(this.formT, 0.9); return; } if (o.light) n *= 1.4;
    const T = this.tricks ?? 2, line = this.def.hp * T / 3; if (T > 0 && !this.proxy && this.alive && !this.leaving && !o.soft && !o.light && !this.form && this.hp - n < line) { this.tricks = T - 1; super.hurt(Math.max(1, this.hp - line), o); if (!this.alive) return; this.stunT = this.freezeT = this.burnT = 0; this.toForm(1); this.formT = rand(2, 2.8); this.fa = Math.atan2(this.pos.z - this.g.player.pos.z, this.pos.x - this.g.player.pos.x); this.dodge = 1.5; if (performance.now() - (this.g._vampMiss || 0) > 5000) { this.g._vampMiss = performance.now(); this.g.ui.trickName(['Missed me!', 'Too slow!', 'Bats are quicker!'][Math.floor(Math.random() * 3)]); } return; }
    super.hurt(n, o); if (!this.proxy && this.alive && !this.leaving && !o.soft && !(this.stunT > 0) && !this.form && Math.random() < 0.3) this.formT = Math.min(this.formT, 0.15);
  }
  die(by) { const c = this.center(tv2).clone(); super.die(by); this.onGone(); void c; if (this.onDown) this.onDown(by); }
  onGone() { const g = this.g; if (g.drac) g.drac.bats.burst(this.center(tv), 11); g.audio.sfx('flapoff'); }
  // too much sun: a puff of smoke, and home through the nearest window
  flee() { const g = this.g; this.alive = false; this.leaving = 0.35; this.onGone(); g.vfx.burst('smoke', this.center(tv), 14, { color: [0.95, 0.9, 0.82] }); if (g.net && g.net.isHost) g.net.send({ t: 'mx', id: this.nid, die: 1 }); if (this.onDown) this.onDown('sun'); }
  update(dt) {
    if (this.proxy) { if (this.stunT > 0) this.stunT -= dt; const r = super.updateProxy(dt); this.look(dt); return r; }
    if (!this.alive || this.leaving) return super.update(dt); const g = this.g, P = g.player.pos; if (this.dodge > 0) this.dodge -= dt;
    // sunshine: they smoke, they fuss, they go
    if (!this.noSun && sunAt(g, this.pos)) { this.sunT += dt; if (Math.random() < dt * 22) g.vfx.burst('smoke', this.center(tv), 1, { color: [0.95, 0.92, 0.86] }); if (this.sunT > 1.1) { if (Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 24) { g.ui.toast('“The SUN! Not my skin!” The vampire is gone in a puff of bats.', 'bonus'); if (g.addCoins) g.addCoins(4); } this.flee(); return false; } } else this.sunT = Math.max(0, this.sunT - dt);
    if (this.stunT > 0 || this.freezeT > 0) { if (this.form) this.toForm(0); const r = super.update(dt); this.look(dt); return r; }
    const away = !g.riding && g.inv.selected() === 'garlic' && g.inv.count('garlic') > 0 && Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 6; this.calm = away; this.formT -= dt; if (this.sayT > 0) this.sayT -= dt; else { this.sayT = rand(9, 18); if (this.pos.distanceTo(P) < 13 && !this.form && performance.now() - (g._vampSay || 0) > 6500) { g._vampSay = performance.now(); g.ui.toast(`${this.name}: “${away ? 'Pfui! Garlic! Take it away!' : LINES[Math.floor(Math.random() * LINES.length)]}”`); } }
    if (this.form) { this.fly(dt); this.look(dt); return false; }
    if (away) { const a = Math.atan2(this.pos.x - P.x, this.pos.z - P.z); this.wanderYaw = a; this.wanderT = 0.5; this.yaw += angleDiff(this.yaw, a) * Math.min(1, dt * 6); this.speed = Math.max(this.speed, 3); }
    if (this.formT <= 0) { this.formT = rand(2.2, 3.4); this.toForm(1); this.fa = rand(0, TAU); this.look(dt); return false; } const r = super.update(dt); this.look(dt); return r;
  }
  // as a bat: round and round you, and then down again
  fly(dt) {
    const g = this.g, w = g.world; this.t += dt; if (this.hitCd > 0) this.hitCd -= dt; const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); if (this.fade < 1) this.fade = Math.min(1, this.fade + dt * 1.5); this.root.scale.setScalar(this.def.size);
    let P = g.player.pos, d = Math.hypot(P.x - this.pos.x, P.z - this.pos.z); if (g.net && g.net.isHost) { const n = g.net.nearest(this.pos, d); if (n) { P = n.r.pos; d = n.d ?? d; } } this.fa += dt * 1.9; const R = this.calm ? 9 : 3.6 + Math.sin(this.t * 1.7) * 1.4, low = this.formT < 0.7, tx = P.x + Math.cos(this.fa) * R, tz = P.z + Math.sin(this.fa) * R, ty = P.y + (low ? 0.4 : 2.5 + Math.sin(this.t * 4) * 0.6); tv.set(tx - this.pos.x, ty - this.pos.y, tz - this.pos.z); const L = tv.length() || 1, v = Math.min(L * 3, 8.5); tv.multiplyScalar(v / L); const free = (x, y, z) => !IS_SOLID[w.get(Math.floor(x), Math.floor(y + 0.3), Math.floor(z))]; const nx = clamp(this.pos.x + tv.x * dt, 1, W - 1), nz = clamp(this.pos.z + tv.z * dt, 1, D - 1), ny = this.pos.y + tv.y * dt; if (free(nx, this.pos.y, this.pos.z)) this.pos.x = nx; if (free(this.pos.x, this.pos.y, nz)) this.pos.z = nz; if (free(this.pos.x, ny, this.pos.z)) this.pos.y = Math.max(1, ny); this.yaw += angleDiff(this.yaw, Math.atan2(tv.x, tv.z)) * Math.min(1, dt * 9); this.root.rotation.y = this.yaw; this.speed = v;
    if (this.formT <= 0) { const f = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 12); if (f > 0 && !IS_SOLID[w.get(Math.floor(this.pos.x), f + 1, Math.floor(this.pos.z))] && this.pos.y - f < 5) { this.pos.y = f; this.toForm(0); this.formT = rand(5, 9); this.onGround = true; } else this.formT = 0.5; }
  }
  look(dt) {
    if (this.form) { if (this.bat) wavy(this.bat, this.t, 17, 0.8); return; } this.face.update(dt, { talk: this.sayT < 2 && this.sayT > 0.5 ? 0.8 : 0, happy: false }); const p = this.parts, mv = clamp(Math.abs(this.speed) / 3, 0, 1); if (!p.torso) return; const st = this.stunT > 0; // they do not walk, they glide
    p.legL.rotation.x = Math.sin(this.t * 6) * 0.25 * mv; p.legR.rotation.x = -p.legL.rotation.x; p.torso.rotation.x = damp(p.torso.rotation.x, st ? 0.5 : mv * 0.12, 6, dt); if (p.cape) { p.cape.rotation.x = damp(p.cape.rotation.x, 0.08 + mv * 0.7 + Math.sin(this.t * 5) * 0.06, 6, dt); p.cape.scale.x = damp(p.cape.scale.x, mv > 0.5 ? 1.25 : 1, 6, dt); } const up = !st && mv > 0.4 ? 1 : 0; this.arm = damp(this.arm || 0, up, 5, dt); p.armL.rotation.set(-1.3 * this.arm + Math.sin(this.t * 3) * 0.05, 0, -0.9 * this.arm - 0.06); p.armR.rotation.set(-1.3 * this.arm - Math.sin(this.t * 3) * 0.05, 0, 0.9 * this.arm + 0.06); if (st) { p.armL.rotation.set(-2.3, 0, 0.5); p.armR.rotation.set(-2.3, 0, -0.5); }
  }
}
for (const k of VAMPS) MAKERS[k] = (g, pos) => new Vampire(g, k, pos);
export const MAKE_VAMP = (g, k, pos) => new Vampire(g, k, pos);

// ---------------------------------------------------------------- Count Dracula: three rounds, and then he is a very small bat
// round 1: he rushes at you behind his cape (you can see it coming), and throws bats. round 2: a giant bat; pull a chain and the sunlight knocks him down.
// round 3: he turns to mist and comes back as four, and only one of them is solid.
const SAY = {
  rise: ['“I am Dracula; and I bid you welcome!”', '“Who has let the SUN into my house?”'], tired: ['“Oof… my back…”', '“One moment… I am five hundred years old…”', '“Is it warm in here?”'], two: ['“You fight well, little one. But can you FLY?”'], three: ['“Enough! Which one is the REAL Dracula?”'], sun: ['“The SUN! My beautiful fur!”', '“Close the curtains! CLOSE THE CURTAINS!”'], wrong: ['“Hee hee! Wrong one!”', '“Not me! Try again!”', '“I am over here! Or am I?”'], hit: ['“Ouch! How did you know?”', '“The moustache gave me away, yes?”'], end: ['“Fine! FINE! You win.”', '“I never liked mornings anyway… Say, is it true that there is a ghost train?”'],
};
export class Count extends Monster {
  constructor(g, pos, o = {}) { super(g, 'count', pos); this.face = new Face(this.parts); this.talkT = 0; this.persist = true; this.copy = !!o.copy; this.boss = o.boss || null; this.round = o.round || 1; this.mode = this.copy ? 'glide' : 'rise'; this.mt = 0; this.form = 0; this.cape = 0; this.acts = 0; this.dir = new THREE.Vector3(0, 0, 1); this.yaw = Math.PI; this.copies = []; this.rings = []; this.idle = 0; this.H = this.height; this.R = this.radius; this.fadeV = 1; const c = g.world.castle && g.world.castle.crypt; this.C = c || { x0: pos.x - 9, x1: pos.x + 9, z0: pos.z - 9, z1: pos.z + 9, y: pos.y, cx: pos.x, cz: pos.z, top: pos.y + 8 }; }
  get real() { return !this.copy; }
  // what everybody else needs to know: 0 himself, 1 giant bat, 2 mist, 3 the little bat. 256 a copy, 512 cape open, 1024 tired
  bits() { return (this.form << 4) | (this.stunT > 0 || this.mode === 'sunned' ? 8 : 0) | (this.copy ? 256 : 0) | (this.mode === 'wind' || this.mode === 'dash' ? 512 : 0) | (this.mode === 'tired' ? 1024 : 0) | ((this.round & 3) << 11); }
  onBits(fl) { this.copy = !!(fl & 256); this.round = (fl >> 11) & 3 || 1; this.mode = fl & 512 ? 'wind' : fl & 1024 ? 'tired' : fl & 8 ? 'sunned' : 'glide'; const f = (fl >> 4) & 3; if (f !== this.form) this.toForm(f); }
  say(k) { this.talkT = 1.6; if (this.copy) return; const L = SAY[k], g = this.g; if (this.g.drac) this.g.drac.countSays(L[Math.floor(Math.random() * L.length)]); void g; }
  toForm(f) {
    const g = this.g; this.form = f; const c = this.center(tv); g.vfx.burst('smoke', c, 26, { color: [0.24, 0.18, 0.3] }); if (g.drac) g.drac.bats.burst(c, this.copy ? 4 : 10); g.audio.sfx('flapoff'); if (f === 1 && !this.big) { this.big = instantiate('drac_bigbat', batBuilder(true), this.mat); this.big.root.scale.setScalar(1.75); this.root.add(this.big.root); } if (f === 3 && !this.tiny) { this.tiny = instantiate('drac_tinycount', (m) => { batBuilder(false)(m); const h = m.byName.head, W0 = 0xf6f7fb; h.box(-3, 9, 5, 2, 9, 5, W0); for (const s of [-1, 1]) h.set(s < 0 ? -4 : 3, 8, 5, W0).set(s < 0 ? -5 : 4, 8, 5, W0).set(s < 0 ? -5 : 4, 7, 5, W0); h.box(-3, 13, 4, -2, 13, 4, W0); h.box(1, 13, 4, 2, 13, 4, W0); }, this.mat); this.tiny.root.scale.setScalar(0.62); this.root.add(this.tiny.root); }
    this.mesh.visible = f === 0 || f === 2; if (this.big) this.big.root.visible = f === 1; if (this.tiny) this.tiny.root.visible = f === 3; this.height = f === 1 ? 1.7 : f === 3 ? 0.6 : this.H; this.radius = f === 1 ? 1.25 : f === 3 ? 0.4 : this.R; if (f === 0) this.root.rotation.set(0, this.yaw, 0);
  }
  get safe() { return ['rise', 'turn', 'mist', 'end', 'bow'].includes(this.mode); }
  hurt(n, o = {}) {
    if (!this.alive || this.leaving) return; const g = this.g; if (this.proxy) { super.hurt(n, o); return; }
    if (this.safe) { g.vfx.burst('sparkle', this.center(tv), 4); return; }
    if (this.copy) { this.poof(); return; } if (g.settings.peaceful) n = Math.max(n, 6);
    const open = this.mode === 'tired' || this.mode === 'sunned' || this.stunT > 0; n = Math.min(n, 17) * (open ? 1.5 : this.round === 2 ? 0.45 : 1); if (o.light) n *= 1.3;
    if (this.mode === 'wind' || this.mode === 'dash') n *= 0.5; /* behind his cape */ const most = this.round === 2 ? (open ? 58 : 12) : open ? 36 : 14, left = most - (this.took || 0); if (left <= 0) { g.vfx.burst('sparkle', this.center(tv), 4); if (!o.soft) g.audio.sfx('swish', 1.2); return; } n = Math.min(n, left); this.took = (this.took || 0) + n; const enough = this.took >= most - 0.01;
    const u = this.mat.userData.u; u.uFlashColor.value.setRGB(2.4, 1.2, 1.2); u.uFlash.value = 1.4; if (!o.soft) g.audio.sfx('countoof', rand(0.9, 1.1)); this.hp -= n; if (o.from && !o.soft && this.form === 0) { tv.set(this.pos.x - o.from.x, 0, this.pos.z - o.from.z).normalize(); this.push = [tv.x * 3.4, tv.z * 3.4]; }
    if (this.round === 3 && this.mode !== 'tired' && !o.soft) { for (const c of this.copies) if (c.alive) c.poof(true); this.copies = []; this.say('hit'); this.go('tired'); this.tl = 3.2; }
    if (this.hp <= 0) this.beaten(); else if (enough && open && this.round !== 3) this.gather(o.from);
  }
  // enough for now: he springs back behind his cape
  gather(from) { const g = this.g; g.vfx.burst('smoke', this.center(tv), 16, { color: [0.24, 0.18, 0.3] }); if (g.drac) g.drac.bats.burst(this.center(tv), 6, { life: 0.8 }); g.audio.sfx('swish', 0.8); if (this.round === 2) { if (this.mode === 'sunned') this.go('fly'); return; } if (from) { tv.set(this.pos.x - from.x, 0, this.pos.z - from.z).normalize(); this.push = [tv.x * 15, tv.z * 15]; } this.go('glide'); }
  // a copy was hit: nobody there
  poof(quiet) { const g = this.g; this.alive = false; this.leaving = 0.35; g.vfx.burst('smoke', this.center(tv), 18, { color: [0.75, 0.8, 0.95] }); if (g.drac) g.drac.bats.burst(this.center(tv), 5); if (g.net && g.net.isHost) g.net.send({ t: 'mx', id: this.nid, die: 1 }); if (!quiet) { g.audio.sfx('giggle'); if (this.boss) this.boss.say('wrong'); } }
  die() { /* only beaten() ends it */ this.hp = 1; }
  onGone() { if (this.g.drac) this.g.drac.bats.burst(this.center(tv), 8); }
  go(m) { this.mode = m; this.mt = 0; if (m === 'glide' || m === 'tired' || m === 'fly' || m === 'sunned' || m === 'mist' || m === 'turn') this.took = 0; if (m === 'sunned') this.shade = 6.4; }
  beaten() {
    const g = this.g; for (const c of this.copies) if (c.alive) c.poof(true); this.copies = []; if (this.round < 3) { this.round++; this.hp = this.def.hp; this.go('turn'); g.audio.sfx('thunder'); g.shake = Math.max(g.shake || 0, 0.6); this.say(this.round === 2 ? 'two' : 'three'); if (g.drac) g.drac.roundWon(this.round); } else { this.hp = 1; this.go('end'); this.toForm(3); this.say('end'); g.audio.sfx('countbye'); if (g.drac) g.drac.bats.burst(this.center(tv), 26, { life: 1.4 }); }
  }
  foe() { const g = this.g; let P = null, bd = 60, remote = null; if (!g.riding && !(g.health.down > 0) && g.state === 'play') { const d = this.pos.distanceTo(g.player.pos); if (d < bd) { bd = d; P = g.player.pos; } } if (g.net && g.net.isHost) for (const r of g.net.remotes.values()) if (r.has && !r.ride) { const d = this.pos.distanceTo(r.pos); if (d < bd) { bd = d; P = r.pos; remote = r; } } return P ? { P, d: bd, remote } : null; }
  hit(f, n) { const g = this.g; if (this.hitCd > 0 || g.settings.peaceful) return; this.hitCd = 0.9; if (g.settings.spooky === 'gentle') n = Math.max(1, n - 1); if (f.remote) g.net.hurtRemote(f.remote, n, this.pos, 'hit'); else g.health.damage(n, { from: this.pos, kind: 'hit' }); }
  // slide along the floor without going through walls and pillars
  move(vx, vz, dt) { const w = this.g.world, ok = (x, z) => !IS_SOLID[w.get(Math.floor(x), Math.floor(this.pos.y + 0.4), Math.floor(z))] && !IS_SOLID[w.get(Math.floor(x), Math.floor(this.pos.y + 1.4), Math.floor(z))]; const nx = this.pos.x + vx * dt, nz = this.pos.z + vz * dt, r = 0.35; let hit = false; if (ok(nx + Math.sign(vx) * r, this.pos.z)) this.pos.x = nx; else hit = true; if (ok(this.pos.x, nz + Math.sign(vz) * r)) this.pos.z = nz; else hit = true; const C = this.C; this.pos.x = clamp(this.pos.x, C.x0 + 1.4, C.x1 - 0.4); this.pos.z = clamp(this.pos.z, C.z0 + 1.4, C.z1 - 0.4); return !hit; }
  sunned() { if (this.copy || this.safe || this.mode === 'sunned' || this.shade > 0) return; this.say('sun'); this.go('sunned'); this.g.audio.sfx('countoof', 0.7); this.g.shake = Math.max(this.g.shake || 0, 0.4); }
  update(dt) {
    if (this.proxy) { const u0 = this.fadeV; void u0; const r = super.updateProxy(dt); this.look(dt); return r; } const g = this.g, C = this.C;
    this.t += dt; if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, this.def.size * (this.leaving / 0.35))); return this.leaving <= 0; } if (this.fade < 1) this.fade = Math.min(1, this.fade + dt * 1.4); this.root.scale.setScalar(this.def.size * (0.3 + 0.7 * this.fade));
    this.mt += dt; if (this.shade > 0) this.shade -= dt; if (this.hitCd > 0) this.hitCd -= dt; const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); this.freezeT = 0; this.burnT = 0;
    const f = this.foe(); if (!f && this.mode !== 'end') { this.idle += dt; if (this.idle > 9 && !this.copy) { if (g.drac) g.drac.countSleeps(this.round); this.quit = true; } } else this.idle = 0; if (this.quit) { this.poof(true); return false; }
    const P = f ? f.P : tv2.set(C.cx, C.y, C.cz + 5), to = Math.atan2(P.x - this.pos.x, P.z - this.pos.z), dist = f ? f.d : 9, slow = g.settings.spooky === 'gentle' ? 0.8 : 1; const face = (k = 6) => { this.yaw += angleDiff(this.yaw, to) * Math.min(1, dt * k); };
    if (this.push) { this.move(this.push[0], this.push[1], dt); this.push[0] *= Math.exp(-7 * dt); this.push[1] *= Math.exp(-7 * dt); if (Math.abs(this.push[0]) + Math.abs(this.push[1]) < 0.2) this.push = null; }
    if (this.stunT > 0) { this.stunT -= dt; if (this.form === 1) this.sunned(); else if (this.mode !== 'tired' && !this.safe) { this.go('tired'); this.tl = Math.min(2.2, this.stunT + 0.6); } this.stunT = 0; }
    this.speed = 0; const M = this.mode, floor = C.y;
    if (M === 'rise') { this.pos.y = floor + 1; this.yaw = Math.PI; if (this.mt > 2.4) { this.say('rise'); this.go(this.round === 2 ? 'turn' : this.round === 3 ? 'mist' : 'hop'); if (this.round === 3) this.vanish(); } }
    else if (M === 'hop') { this.pos.z -= dt * 5; this.pos.y = floor + 1 + Math.sin(Math.min(1, this.mt / 0.55) * Math.PI) * 0.9 - Math.min(1, this.mt / 0.55); if (this.mt > 0.55) { this.pos.y = floor; this.go('glide'); } }
    else if (M === 'turn') { face(); this.pos.y = damp(this.pos.y, floor + (this.round === 2 ? 2.4 : 0), 3, dt); if (this.round === 2 && this.mt > 1.1 && this.form !== 1) { this.toForm(1); g.audio.sfx('screech'); } if (this.round === 3 && this.form === 1 && this.mt > 0.8) this.toForm(0); if (this.mt > 2.6) { if (this.round === 3) { this.go('mist'); this.vanish(); } else this.go(this.round === 2 ? 'fly' : 'glide'); } }
    else if (M === 'glide') { this.pos.y = damp(this.pos.y, floor + 0.12, 6, dt); face(); const want = dist > 6.5 ? this.def.speed : dist < 3.4 ? -3 : 0, s = Math.sin(this.t * 0.9) > 0 ? 1.8 : -1.8; this.move(Math.sin(this.yaw) * want + Math.cos(this.yaw) * s, Math.cos(this.yaw) * want - Math.sin(this.yaw) * s, dt); this.speed = 2.6; if (this.mt > (this.copy ? this.wait || 1.5 : (this.round === 3 ? 2.4 : 1.5) / slow) && f) { this.acts++; if (this.round === 1 && this.acts % 3 === 0) { this.go('throw'); } else { this.go('wind'); g.audio.sfx('swish', 0.7); } } }
    else if (M === 'wind') { face(this.mt < 0.45 ? 9 : 0); if (this.mt > (this.copy ? 0.9 : 0.72) / slow) { this.dir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.go('dash'); this.struck = false; g.audio.sfx('whoosh', 0.8); } }
    else if (M === 'dash') { const ok = this.move(this.dir.x * 16 * slow, this.dir.z * 16 * slow, dt); this.speed = 9; if (g.drac && Math.random() < dt * 24) g.drac.bats.burst(this.center(tv), 1, { life: 0.5, speed: 0.4 }); if (f && dist < 1.5 && !this.struck) { this.struck = true; this.hit(f, this.copy ? 2 : 3); } if (this.mt > 0.62 || !ok) { if (this.copy) { this.go('glide'); this.wait = rand(2.4, 4); } else { this.go('tired'); this.tl = 1.7; if (Math.random() < 0.5) this.say('tired'); } } }
    else if (M === 'tired') { this.pos.y = damp(this.pos.y, floor, 8, dt); if (this.mt > (this.tl || 1.7)) { if (this.round === 3) { this.go('mist'); this.vanish(); } else this.go('glide'); } }
    else if (M === 'throw') { face(); if (this.mt > 0.5 && !this.thrown) { this.thrown = true; g.audio.sfx('screech', 0.6); for (let i = 0; i < 5; i++) { const a = this.yaw + (i - 2) * 0.32; g.combat.spawn('batling', tv.set(this.pos.x + Math.sin(a) * 0.8, this.pos.y + 1.5, this.pos.z + Math.cos(a) * 0.8), new THREE.Vector3(Math.sin(a) * 6.5, 0.4, Math.cos(a) * 6.5), { owner: 'monster', dmg: 1, home: 1 }); } } if (this.mt > 1.3) { this.thrown = false; this.go('tired'); this.tl = 1.3; } }
    // ---- round 2: the giant bat keeps to the middle of the crypt, where the light falls
    else if (M === 'fly') { const a = this.t * 0.8, tx = C.cx + Math.sin(a) * 2.6, tz = C.cz - 0.5 + Math.sin(a * 2) * 5.2; this.airTo(tx, floor + 3.1 + Math.sin(this.t * 2) * 0.4, tz, 7 * slow, dt); this.speed = 5; if (this.mt > 2.4 / slow && f) { this.acts++; this.go(this.acts % 2 ? 'swoopy' : 'breathe'); this.aim = { x: P.x, z: P.z }; } }
    else if (M === 'swoopy') { const k = Math.min(1, this.mt / 1.25); if (this.mt < 0.35 && f) this.aim = { x: P.x, z: P.z }; const out = this.mt < 0.35 ? 0 : 1; if (!out) { face(8); this.pos.y = damp(this.pos.y, floor + 4, 3, dt); } else { const d2 = Math.hypot(this.aim.x - this.pos.x, this.aim.z - this.pos.z); this.airTo(this.aim.x, floor + 0.7, this.aim.z, 11.5 * slow, dt); if (f && dist < 2.1) this.hit(f, 3); if (d2 < 0.7 || this.mt > 1.5) this.go('fly'); } void k; }
    else if (M === 'breathe') { face(8); this.pos.y = damp(this.pos.y, floor + 1.9, 4, dt); if (this.mt > 0.85 && !this.thrown) { this.thrown = true; g.audio.sfx('screech', 1.1); g.shake = Math.max(g.shake || 0, 0.35); if (g.drac) g.drac.ring(this.pos.x, floor + 0.12, this.pos.z, 1); } if (this.mt > 1.9) { this.thrown = false; this.go('fly'); } }
    else if (M === 'sunned') { this.pos.y = Math.max(floor + 0.05, this.pos.y - dt * 7); if (Math.random() < dt * 26) g.vfx.burst('smoke', this.center(tv), 1, { color: [1, 0.95, 0.86] }); if (this.mt > 4.6) this.go('fly'); }
    // ---- round 3: mist, and then four of him
    else if (M === 'mist') { if (this.mt > 1.7) { this.appear(); } }
    else if (M === 'end') { this.endFly(dt, P); if (!this.alive) return true; }
    this.root.rotation.y = this.yaw; this.look(dt); return false;
  }
  airTo(x, y, z, sp, dt) { const w = this.g.world; tv.set(x - this.pos.x, y - this.pos.y, z - this.pos.z); const L = tv.length() || 1, v = Math.min(L * 3.5, sp) / L; const nx = this.pos.x + tv.x * v * dt, nz = this.pos.z + tv.z * v * dt, ny = this.pos.y + tv.y * v * dt; const ok = (a, b, c) => !IS_SOLID[w.get(Math.floor(a), Math.floor(b + 0.8), Math.floor(c))]; if (ok(nx, this.pos.y, this.pos.z)) this.pos.x = nx; if (ok(this.pos.x, this.pos.y, nz)) this.pos.z = nz; if (ok(this.pos.x, ny, this.pos.z)) this.pos.y = ny; if (L > 0.5) this.yaw += angleDiff(this.yaw, Math.atan2(tv.x, tv.z)) * Math.min(1, dt * 5); }
  vanish() { const g = this.g; if (this.form !== 2) this.toForm(2); g.vfx.burst('smoke', this.center(tv), 34, { color: [0.72, 0.76, 0.86] }); g.audio.sfx('hissing'); }
  appear() { const g = this.g, C = this.C, S = [[C.cx - 4.5, C.cz - 4.6], [C.cx + 4.5, C.cz - 4.6], [C.cx - 4.5, C.cz + 2.8], [C.cx + 4.5, C.cz + 2.8], [C.cx, C.cz - 5.6], [C.cx, C.cz + 4]].sort(() => Math.random() - 0.5); this.pos.set(S[0][0], C.y + 0.1, S[0][1]); this.toForm(0); this.go('glide'); g.audio.sfx('swish'); const n = g.settings.spooky === 'gentle' ? 2 : 3; this.copies = []; for (let i = 1; i <= n; i++) { const c = new Count(g, new THREE.Vector3(S[i][0], C.y + 0.1, S[i][1]), { copy: true, boss: this, round: 3 }); c.fade = 1; c.wait = 1 + i * 0.9; c.go('glide'); g.monsters.list.push(c); this.copies.push(c); g.vfx.burst('smoke', c.center(tv), 14, { color: [0.72, 0.76, 0.86] }); } }
  // a very small bat with a very large moustache says goodbye and goes up through the nearest shaft of light
  endFly(dt, P) { const g = this.g, C = this.C, S = (g.world.castle && g.world.castle.shafts && g.world.castle.shafts[0]) || { x: C.cx, z: C.cz }; if (this.mt < 5.5) { const a = this.t * 1.6, d = 1.9; this.airTo(P.x + Math.sin(a) * d, P.y + 1.5 + Math.sin(this.t * 3) * 0.3, P.z + Math.cos(a) * d, 5, dt); this.yaw = Math.atan2(P.x - this.pos.x, P.z - this.pos.z); if (this.mt > 3 && !this.said) { this.said = true; if (g.drac) g.drac.countSays(SAY.end[1]); } } else { const w = 5.5; const k = this.mt - w; if (k < 1.2) this.airTo(S.x + 0.5, C.y + 3, S.z + 0.5, 7, dt); else this.pos.y += dt * 7; if (k > 3.2 || this.pos.y > C.top + 6) { this.alive = false; if (g.net && g.net.isHost) g.net.send({ t: 'mx', id: this.nid, die: 0 }); if (g.drac) g.drac.countBeaten(); } } }
  look(dt) {
    const u = this.mat.userData.u, want = this.form === 2 ? 0 : this.copy ? 0.55 : 1; this.fadeV = damp(this.fadeV, want, 5, dt); if (u.uFade) u.uFade.value = this.fadeV; this.mesh.castShadow = !this.copy && this.form === 0; if (this.form === 1) { wavy(this.big, this.t, this.mode === 'sunned' ? 0 : this.mode === 'breathe' ? 5 : 8, 0.62); const down = this.mode === 'sunned'; this.big.root.rotation.x = damp(this.big.root.rotation.x, down ? -1.35 : this.mode === 'swoopy' ? 0.55 : 0.12, 6, dt); this.big.root.position.y = down ? 0.5 : 0; if (this.big.parts.head) this.big.parts.head.rotation.x = this.mode === 'breathe' ? -0.5 + Math.sin(this.t * 30) * 0.06 : down ? Math.sin(this.t * 5) * 0.3 : 0; return; } if (this.form === 3) { wavy(this.tiny, this.t, 20, 0.85); return; }
    if (this.talkT > 0) this.talkT -= dt; this.face.update(dt, { talk: this.talkT > 0 ? 1 : 0 }); const p = this.parts; if (!p.torso) return; const wd = this.mode === 'wind', da = this.mode === 'dash', ti = this.mode === 'tired', th = this.mode === 'throw'; this.cape = damp(this.cape, wd || da || th ? 1 : 0, 9, dt); const c = this.cape; p.cape.scale.x = 1 + c * 1.1; p.cape.rotation.x = (da ? 1.0 : 0.06) + Math.sin(this.t * 4) * 0.05 + (this.speed > 1 && !da ? 0.25 : 0); p.torso.rotation.x = damp(p.torso.rotation.x, da ? 0.6 : ti ? 0.62 : wd ? -0.12 : 0, 8, dt); p.head.rotation.x = ti ? Math.sin(this.t * 7) * 0.12 + 0.2 : 0; p.armL.rotation.set(-1.45 * c + (ti ? -0.5 : 0), 0, -0.08 - c * (da ? 0.2 : 1.05) + (ti ? 0.2 : 0)); p.armR.rotation.set(-1.45 * c + (ti ? -0.5 : 0), 0, 0.08 + c * (da ? 0.2 : 1.05) - (ti ? 0.2 : 0)); p.legL.rotation.x = Math.sin(this.t * 5) * 0.12 * (this.speed > 0.5 ? 1 : 0); p.legR.rotation.x = -p.legL.rotation.x;
  }
}
MAKERS.count = (g, pos) => new Count(g, pos);
