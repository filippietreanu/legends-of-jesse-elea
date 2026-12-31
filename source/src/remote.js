// How a friend looks on your screen: their hero (armour, what they hold), whatever they are riding, and the pets, dragon and
// Voxling walking with them. Positions arrive about 12 times a second and are shown a moment later, so everything between two
// updates can be filled in smoothly and one that arrives late or not at all is never noticed.
import { Cape } from './war/cape.js';
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { Creature } from './creatures/creature.js';
import { SPECIES_BY_ID } from './creatures/species.js';
import { humanBuilder, PLAYER_COLORS } from './player.js';
import { Face, Held, poseBody } from './life.js';
import { VDEF, vehicleModel } from './vehicles.js';
import { Pet, CATS } from './pets.js';
import { Dragon } from './dragon.js';
import { canopy } from './drac/chute.js';
import { ITEMS } from './blocks.js';
import { itemIcon } from './textures.js';
import { angleDiff, clamp, damp, shade } from './util.js';

const DELAY = 140, tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const vec = (a) => (Array.isArray(a) ? [num(a[0]), num(a[1]), num(a[2])] : [0, 0, 0]);
export const cleanName = (s) => String(s || '').replace(/[<>&"'`]/g, '').trim().slice(0, 14) || 'Friend';
const cleanLook = (l) => (l && typeof l === 'object' && typeof l.key === 'string' && /^[a-z_]{1,20}$/.test(l.key) ? { key: l.key, col: num(l.col, 0xcccccc) & 0xffffff, colD: num(l.colD, 0x888888) & 0xffffff, trim: num(l.trim, 0xffffff) & 0xffffff, gem: l.gem == null ? undefined : num(l.gem) & 0xffffff, suit: !!l.suit } : null);

export class RemotePlayer {
  constructor(g, id, who = {}) {
    this.g = g; this.id = id; this.name = 'Friend'; this.color = 0; this.look = null; this.held = null; this.mat = makeCreatureMaterial(); this.pos = new THREE.Vector3(0, -60, 0); this.has = false; this.yaw = 0; this.pitch = 0;
    this.buf = []; this.off = undefined; this.lastN = -1; this.seen = 0; this.walk = 0; this.mv = 0; this.fl = 0; this.th = 0; this.swing = 0; this.vy = 0; this.t = Math.random() * 9;
    this.ride = null; this.mount = null; this.pets = []; this.petKey = ''; this.petV = -1; this.petT = []; this.say = ''; this.sayT = 0; this.battle = false; this.away = false; this.mic = false; this.talk = 0;
    this.hand = new Held(this.mat);
    // what a friend rides or flies can be shot at. The hits are counted for a moment and then sent to them; what happens next is decided over there
    const R = this; this.hits = 0; this.hitT = 0; this.tgt = { pal: this, mine: false, radius: 2.1, get alive() { const G = g.game && g.game(); return !!(R.has && !R.away && R.mount && R.ride && R.ride !== 'ride' && !(G && G.crew && G.crew.some((c) => c.peer === R.id))); }, center: (o) => o.set(R.mount.pos.x, R.mount.pos.y + 0.9, R.mount.pos.z), get vel() { const b = R.buf[R.buf.length - 1]; return b ? { x: b.v[0], y: b.v[1], z: b.v[2] } : null; }, hitTest: (p, e) => { const M = R.mount, d = M.def; return d && d.hitTest && d.hitR ? d.hitTest({ pos: M.pos, h: M.h ?? M.root.rotation.y, root: M.root, parts: M.parts }, p, e) : Math.hypot(p.x - M.pos.x, (p.y - M.pos.y - 0.9) * 1.1, p.z - M.pos.z) < 2.1 + e; }, hurt: (n, o) => { if (!o || (o.by && o.by !== 'player')) return; R.hits += n; } };
    this.setWho(who); if (!this.root) this.build();
  }
  // ---- who they are and what they wear (sent when it changes)
  setWho(w) {
    if (!w || typeof w !== 'object') return; const key = this.color + '|' + (this.look ? this.look.key : '');
    if (w.name !== undefined) this.name = cleanName(w.name); if (w.color !== undefined) this.color = Math.abs(num(w.color) | 0) % PLAYER_COLORS.length; if ('look' in w) this.look = cleanLook(w.look);
    if (!this.root || key !== this.color + '|' + (this.look ? this.look.key : '')) this.build();
    if ('held' in w) this.setHeld(typeof w.held === 'string' ? w.held : null);
    if (Array.isArray(w.pets)) { this.petV = num(w.pv); const k = JSON.stringify(w.pets); if (k !== this.petKey) { this.petKey = k; for (const p of this.pets) if (p) p.dispose(); this.pets = w.pets.slice(0, 6).map((d) => this.puppet(d)); this.petT = []; } }
    if (w.mic !== undefined) this.mic = !!w.mic;
  }
  build() {
    const c = PLAYER_COLORS[this.color % PLAYER_COLORS.length], look = this.look; const old = this.root;
    const inst = instantiate('friend_' + (this.color % PLAYER_COLORS.length) + (look ? '_' + look.key : ''), humanBuilder(Object.assign({ jacket: c, jacketD: shade(c, 0.75), scarf: 0xffffff, pin: c, style: 'none', hairStyle: 'hero' }, look ? { armor: look } : {})), this.mat);
    this.root = inst.root; this.parts = inst.parts; this.root.scale.setScalar(0.93); this.root.rotation.order = 'YXZ'; this.root.position.copy(this.pos); this.root.visible = this.has; if (old) { this.root.rotation.copy(old.rotation); this.g.scene.remove(old); }
    this.g.scene.add(this.root); this.face = new Face(this.parts); if (this.parts.armL) this.hand.third(this.parts.armL);
  }
  setHeld(k) {
    if (k && !k.startsWith('b:') && !ITEMS[k]) k = null; if (k === this.held) return; this.held = k; let url = null; if (k) try { url = itemIcon(k); } catch (e) { url = null; } this.hand.set(k && url ? k : null, url);
  }
  // a pet that only does what its owner's screen says
  puppet(d) {
    const g = this.g; let p = null;
    try {
      if (d.k === 'hera') { p = new Pet(g, 'hera', 'dog'); if (Array.isArray(d.r) && d.r.length) p.setRunes(d.r.map(String)); } else if (CATS[d.k]) p = new Pet(g, d.k, 'cat');
      else if (d.k === 'dragon') p = new Dragon(g, { name: cleanName(d.n), color: String(d.c), stage: clamp(num(d.s) | 0, 0, 2), runes: Array.isArray(d.r) ? d.r.map(String) : [], pers: String(d.p || '') });
      else if (d.k === 'mon' && SPECIES_BY_ID[d.id]) { p = new Creature(g, d.id, { level: 5, wild: false, radiant: !!d.x }); p.fadeIn = 1; }
    } catch (e) { p = null; }
    if (!p) return null; p.puppet = true; p.kindOf = d; p.pos.set(0, -60, 0); p.root.position.copy(p.pos); p.root.visible = false; p.live = false; return p;
  }
  // ---- where they are
  push(s) {
    const now = performance.now(), T = num(s.T), n = num(s.n); this.seen = now; this.away = false; if (n <= this.lastN && this.lastN - n < 4000) return; this.lastN = n;
    // their clock against ours: the quickest trip seen so far is the best guess, drifting slowly so it never gets stuck
    const off = now - T; if (this.off === undefined || off < this.off || off - this.off > 2500) this.off = off; else this.off += (off - this.off) * 0.02;
    const e = { T, p: vec(s.p), y: num(s.y), q: num(s.q), v: vec(s.v), f: num(s.f) | 0, r: typeof s.r === 'string' ? s.r : null, rc: num(s.rc), vp: Array.isArray(s.vp) ? s.vp.map((v) => num(v)) : null, hb: Array.isArray(s.hb) && s.hb.length > 4 ? [String(s.hb[0]).slice(0, 14), num(s.hb[1]), num(s.hb[2]), num(s.hb[3]), num(s.hb[4])] : null };
    if (!this.has) { this.has = true; this.pos.fromArray(e.p); this.yaw = e.y; this.root.visible = true; }
    this.buf.push(e); if (this.buf.length > 30) this.buf.shift(); if (e.f & 2) this.th = 0.45; if (e.f & 128) this.swing = 0.4; this.battle = !!(e.f & 4); this.fl = e.f;
    if (e.r !== this.ride) this.setRide(e.r, e.rc); if (Array.isArray(s.pt) && num(s.pt[0]) === this.petV) this.petT = s.pt.slice(1);
  }
  setRide(type, color) {
    if (this.mount) { this.mount.dispose(); this.mount = null; } this.ride = type || null; this.root.rotation.set(0, this.root.rotation.y, 0); for (const n of ['legL', 'legR', 'armL', 'armR']) if (this.parts[n]) this.parts[n].rotation.set(0, 0, 0); if (!type) return; const g = this.g;
    try {
      if (type === 'ride') return; if (VDEF[type]) { const d = VDEF[type], inst = vehicleModel(type, this.mat, color | 0); inst.root.rotation.order = 'YXZ'; inst.root.scale.setScalar(d.scale || 1); g.scene.add(inst.root); this.mount = { type, def: d, root: inst.root, parts: inst.parts, pos: inst.root.position, dispose() { g.scene.remove(inst.root); } }; }
      else if (type === 'dragon') { const own = this.pets.find((p) => p && p.kindOf.k === 'dragon'), k = own ? own.kindOf : {}; const m = new Dragon(g, { name: 'Dragon', color: String(k.c || 'ember'), stage: 2, runes: Array.isArray(k.r) ? k.r.map(String) : [] }); m.root.rotation.order = 'YXZ'; this.mount = m; }
      else if (g.rideModel && g.rideModel(type)) this.mount = g.rideModel(type, color); else if (g.animalClass) { const m = new g.animalClass(g, type, new THREE.Vector3(...this.pos.toArray()), { color: color | 0 }); this.mount = m; }
    } catch (e) { this.mount = null; } if (this.mount) { this.mount.fresh = true; this.mount.puppet = true; }
  }
  // the state for this very moment, filled in between two updates
  now() {
    const b = this.buf; if (!b.length) return null; const t = performance.now() - this.off - DELAY; while (b.length > 2 && b[1].T <= t) b.shift(); const A = b[0], B = b[1];
    if (!B || t <= A.T) { const k = B ? 0 : clamp((t - A.T) / 1000, 0, 0.25); return { p: [A.p[0] + A.v[0] * k, A.p[1] + (A.r ? A.v[1] * k : 0), A.p[2] + A.v[2] * k], y: A.y, q: A.q, v: t - A.T > 900 ? [0, 0, 0] : A.v, f: A.f, vp: A.vp, hb: A.hb }; }
    const k = clamp((t - A.T) / Math.max(1, B.T - A.T), 0, 1); if (Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]) > 25) return k < 0.5 ? A : B; const mix = (a, c) => a + (c - a) * k, turn = (a, c) => a + angleDiff(a, c) * k;
    let vp = B.vp; if (A.vp && B.vp && A.r === B.r) vp = [mix(A.vp[0], B.vp[0]), mix(A.vp[1], B.vp[1]), mix(A.vp[2], B.vp[2]), turn(A.vp[3], B.vp[3]), mix(A.vp[4], B.vp[4]), mix(A.vp[5], B.vp[5]), B.vp[6], B.vp[7]]; if (A.vp && B.vp && A.r === B.r) for (let i = 8; i < B.vp.length; i++) vp.push(i === 8 ? turn(A.vp[i] ?? B.vp[i], B.vp[i]) : mix(A.vp[i] ?? B.vp[i], B.vp[i]));
    return { p: [mix(A.p[0], B.p[0]), mix(A.p[1], B.p[1]), mix(A.p[2], B.p[2])], y: turn(A.y, B.y), q: mix(A.q, B.q), v: [mix(A.v[0], B.v[0]), mix(A.v[1], B.v[1]), mix(A.v[2], B.v[2])], f: B.f, vp, hb: A.hb && B.hb && A.hb[0] === B.hb[0] ? [B.hb[0], mix(A.hb[1], B.hb[1]), mix(A.hb[2], B.hb[2]), mix(A.hb[3], B.hb[3]), turn(A.hb[4], B.hb[4])] : B.hb };
  }
  update(dt) {
    if (this.g.war && this.g.war.targets) { if (!this.g.war.targets.has(this.tgt)) this.g.war.targets.add(this.tgt); if (this.hitT > 0) this.hitT -= dt; if (this.hits > 0 && this.hitT <= 0 && !this.g.net.applying) { this.g.war.tell({ k: 'v', to: this.id, n: Math.round(this.hits) }); this.hits = 0; this.hitT = 0.25; } } this.t += dt; if (this.sayT > 0) this.sayT -= dt; const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); let S = this.now(); if (!S) return; const P = this.parts, g = this.g, hull = (this.onHull = S.hb && g.hulls ? g.hulls.find(S.hb[0], this.id, g.net && g.net.myId) : null); if (hull) { hull.out(tv.set(S.hb[1], S.hb[2], S.hb[3]), tv2); S = { ...S, p: [tv2.x, tv2.y, tv2.z], y: hull.h + S.hb[4] }; }
    this.pitch = S.q; this.yaw = S.y; this.mv = Math.hypot(S.v[0], S.v[2]); this.vy = S.v[1]; const M = this.mount;
    if (this.ride === 'ride' && g.rides) { this.body = undefined; g.rides.placeFriend(this, S, dt); }
    else if (this.ride && M && S.vp) {
      const [x, y, z, h, pi, ro, spin, fl] = S.vp; M.pos.set(x, y, z);
      if (M.isAnimal) { M.h = M.yaw = h; M.t += dt; M.speed = this.mv; M.onGround = !!(fl & 1); M.root.rotation.set(0, h, ro); M.animate(dt); }
      else if (M.isDragon) { M.root.position.copy(M.pos); M.h = M.yaw = h; M.pitch = pi; M.roll = ro; M.t += dt; M.speed = this.mv; M.air = !(fl & 1); M.onGround = !M.air; M.jaw = fl & 2 ? 1 : Math.max(0, M.jaw - dt * 2); M.tuck = damp(M.tuck, fl & 8 ? 1 : 0, 6, dt); M.vy = S.v[1]; if (fl & 8 && g.flightfx) { const q = M.power.rgb2; M.root.updateMatrixWorld(); for (const s of [-1, 1]) { (s < 0 ? M.parts.wingL : M.parts.wingR).localToWorld(tv.set(s * 1.72, 0.12, -0.35)); g.flightfx.ribbon(this.id + 'w' + s, tv, 0.4, [q[0] * 0.5, q[1] * 0.5, q[2] * 0.5], 0.12); } } M.root.visible = true; M.root.rotation.set(-pi, h, ro); M.animate(dt, { up: !!(fl & 4) }); if (fl & 2 && g.combat) g.combat.breathFx(M.mouth(tv).clone(), tv2.set(Math.sin(h) * Math.cos(pi), Math.sin(pi) - 0.2, Math.cos(h) * Math.cos(pi)).normalize(), 2, M.color); }
      else if (M.puppetMove) M.puppetMove(dt, S.vp, this.mv);
      else { M.root.rotation.set(-pi, h, ro); if (M.parts.rotor) { M.parts.rotor.rotation.y += spin * dt; if (M.parts.trotor) M.parts.trotor.rotation.x += spin * 1.6 * dt; } if (M.parts.prop) M.parts.prop.rotation.z += spin * dt; if (M.def && M.def.pose && S.vp.length > 8) M.def.pose(M, S.vp.slice(8), dt); }
      M.root.updateMatrixWorld(); const d = M.def || {}, s = d.seat || [0, 0.8, 0]; tv.set(s[0], s[1], s[2]).applyMatrix4(d.seatOn && M.parts[d.seatOn] ? M.parts[d.seatOn].matrixWorld : M.root.matrixWorld); this.pos.set(tv.x, tv.y - 0.5, tv.z); this.root.position.copy(this.pos); const hh = d.seatOn && S.vp.length > 8 ? h + S.vp[8] : h; this.root.rotation.set(-pi, hh, ro);
      if (d.prone) { /* a hang glider: on the ground you run, in the air you lie down */ const up = fl & 1 ? 0 : 1; this.prK = damp(this.prK || 0, up, 5, dt); const k = this.prK, q = Math.sin(this.t * 11) * clamp(this.mv / 6, 0, 1) * (1 - k); this.root.rotation.set(-pi + k * 1.32, hh, ro); P.legL.rotation.set(q * 0.9 + k * 0.12, 0, 0); P.legR.rotation.set(-q * 0.9 + k * 0.12, 0, 0); P.armL.rotation.set(-1.25 - k * 0.65, 0, -0.18); P.armR.rotation.set(-1.25 - k * 0.65, 0, 0.18); }
      else if (d.straddle) { P.legL.rotation.set(-1.0, 0, -0.3); P.legR.rotation.set(-1.0, 0, 0.3); P.armL.rotation.set(-1.2, 0, -0.12); P.armR.rotation.set(-1.2, 0, 0.12); }
      else if (d.stand) { P.legL.rotation.set(0, 0, 0); P.legR.rotation.set(0, 0, 0); P.armL.rotation.set(-0.9, 0, 0); P.armR.rotation.set(-0.9, 0, 0); } else if (d.legsDown) { P.legL.rotation.set(-0.55, 0, -0.32); P.legR.rotation.set(-0.55, 0, 0.32); P.armL.rotation.set(-0.75, 0, 0); P.armR.rotation.set(-0.75, 0, 0); } else { P.legL.rotation.set(-1.45, 0, 0); P.legR.rotation.set(-1.45, 0, 0); P.armL.rotation.set(-1, 0, 0); P.armR.rotation.set(-1, 0, 0); }
      P.torso.rotation.x = 0; P.torso.position.y = P.torso.userData.base.y; P.head.rotation.y = clamp(angleDiff(hh, this.yaw + Math.PI), -1, 1);
    } else {
      this.pos.fromArray(S.p); this.root.position.copy(this.pos); const face = this.yaw + Math.PI; if (this.body === undefined) this.body = face; let want = this.body;
      if (this.mv > 0.4) { let rel = angleDiff(face, Math.atan2(S.v[0], S.v[2])); if (Math.abs(rel) > 1.9) rel -= Math.sign(rel) * Math.PI; want = face + clamp(rel, -0.8, 0.8); } else { const d = angleDiff(face, this.body); if (Math.abs(d) > 0.75) want = face + Math.sign(d) * 0.75; } this.body += angleDiff(this.body, want) * Math.min(1, dt * 11); this.root.rotation.set(0, this.body, 0);
      const a = (this.amt = damp(this.amt || 0, clamp(this.mv / 4.3, 0, 1.25), 10, dt)), cr = S.f & 1; this.walk += dt * (4 + this.mv * 1.75) * Math.min(1, a + 0.05);
      if (S.f & 8) { const lean = clamp(this.mv / 15, 0, 1), w = Math.sin(this.t * 3) * 0.05; P.legL.rotation.set(0.25 + lean * 0.5 + w, 0, 0); P.legR.rotation.set(0.25 + lean * 0.5 - w, 0, 0); P.armL.rotation.set(0.35 + lean * 0.6, 0, -0.28); P.armR.rotation.set(0.35 + lean * 0.6, 0, 0.28); P.torso.rotation.x = lean * 0.55; P.torso.position.y = P.torso.userData.base.y; if (Math.random() < dt * 40) g.vfx.burst('ember', tv.set(this.pos.x, this.pos.y + 0.2, this.pos.z), 1, { speed: 0.6 }); }
      else { const w = g.world, bx = Math.floor(this.pos.x), bz = Math.floor(this.pos.z), wet = !hull && w.get(bx, Math.floor(this.pos.y + 0.6), bz) === 5, air = !hull && !wet && !w.isSolid(bx, Math.floor(this.pos.y - 0.25), bz) && Math.abs(this.vy) > 0.8; this.airK = damp(this.airK || 0, air ? 1 : 0, 12, dt); this.swimK = damp(this.swimK || 0, wet && !w.isSolid(bx, Math.floor(this.pos.y - 0.25), bz) ? 1 : 0, 6, dt); this.runK = damp(this.runK || 0, this.mv > 6 ? 1 : 0, 6, dt); poseBody(P, { ph: this.walk, a, t: this.t, run: this.runK, air: this.airK, swim: this.swimK, vy: this.vy, hold: !!this.held, crouch: !!cr, hang: !!(S.f & 64) }); }
      if (this.th > 0) { this.th -= dt; const q = this.th / 0.45; P.armL.rotation.x = q > 0.5 ? -2.6 * (1 - q) * 2 : -2.6 + (0.5 - q) * 4; } else if (this.swing > 0) { this.swing -= dt; const sk = Math.sin(clamp(this.swing / 0.4, 0, 1) * Math.PI); P.armL.rotation.x = -1.6 * sk; if (this.hand.arm) P.armL.rotation.z = 0.7 - 1.6 * clamp(this.swing / 0.4, 0, 1); } else if (this.hand.arm === 'shield' && this.mv < 5) P.armL.rotation.set(-1.3, 0, 0.42); else if (this.talk > 0 && this.mv < 0.3) P.armR.rotation.x = -0.35 - Math.sin(this.t * 7) * 0.2;
      P.head.rotation.y = clamp(angleDiff(this.body, face), -0.9, 0.9);
      if (S.f & 16 || (this.cape && this.cape.k > 0.03)) { if (!this.cape) this.cape = new Cape(this.root); const k = this.cape.pose(!!(S.f & 16), P, this.t, dt, this.vy); this.root.rotation.order = 'YXZ'; this.root.rotation.x = k * clamp(0.75 + this.mv * 0.035, 0, 1.15); this.root.position.y += k * 0.45; }
    }
    P.head.rotation.x = clamp(-this.pitch * 0.6, -0.5, 0.5) - (S.f & 1 ? 0.3 : 0) + (this.talk > 0 ? Math.sin(this.t * 13) * 0.05 : 0);
    this.face.update(dt, { talk: this.talk > 0 ? 1 : 0, look: Math.abs(P.head.rotation.y) > 0.25 ? P.head.rotation.y * 1.2 : undefined }); this.hand.mesh.visible = this.hand.show; if (this.hand.arm && P.armL) this.hand.third(P.armL, { sl: this.swing > 0, raised: this.hand.arm === 'shield' && this.mv < 5 });
    if (S.f & 64) { if (!this.sail) { this.sail = canopy(this.color + this.id).mesh(); g.scene.add(this.sail); this.sailK = 0; g.audio.sfx('chute'); } this.sailK = damp(this.sailK, 1, 7, dt); this.sail.scale.setScalar(this.sailK); this.sail.position.set(this.pos.x, this.pos.y + 3.7, this.pos.z); this.sail.rotation.set(0, this.yaw, 0); } else if (this.sail) { g.scene.remove(this.sail); this.sail.geometry.dispose(); this.sail = null; }
    const far = this.pos.distanceTo(g.camera.position) > 95; this.root.visible = this.has;
    this.pets.forEach((p, i) => {
      if (!p) return; const s = this.petT[i]; const on = Array.isArray(s) && !far && !(p.live && p.pos.distanceTo(g.camera.position) < 1.8 + (p.wide || p.radius || 0.4) * 1.3) && !(num(s[4]) & 8) && !(p.isDragon && this.ride === 'dragon'); p.root.visible = on; if (!on) { p.live = false; return; }
      const [x, y, z, yaw, f] = [num(s[0]), num(s[1]), num(s[2]), num(s[3]), num(s[4]) | 0]; if (!p.live || tv.set(x, y, z).distanceTo(p.pos) > 14) { p.pos.set(x, y, z); p.live = true; p._y = yaw; } const ox = p.pos.x, oz = p.pos.z, k = 1 - Math.exp(-9 * dt); p.pos.lerp(tv.set(x, y, z), k); p._y += angleDiff(p._y, yaw) * k; if (p.root.position !== p.pos) p.root.position.copy(p.pos);
      p.speed = damp(p.speed || 0, Math.hypot(p.pos.x - ox, p.pos.z - oz) / Math.max(dt, 0.001), 8, dt); p.t += dt; p.sitT = f & 2 ? 4 : 0; p.napT = f & 4 ? 4 : 0; p.happyT = f & 16 ? 1 : 0; if (f >> 5 || p.hadPose) { p.poseCode = f >> 5; p.hadPose = f >> 5; if (p.isDragon) p.actT += dt; } p.air = !!(f & 1); p.onGround = !p.air; p.yaw = p.heading = p._y; p.root.rotation.set(0, p._y, 0); if (p.sp) p.animate(dt, 0, 99); else p.animate(dt, 0);
    });
  }
  dispose() { this.setRide(null); if (this.g.war && this.g.war.targets) this.g.war.targets.delete(this.tgt); if (this.sail) { this.g.scene.remove(this.sail); this.sail.geometry.dispose(); this.sail = null; } for (const p of this.pets) if (p) p.dispose(); this.pets = []; this.g.scene.remove(this.root); this.mat.dispose();  }
}
