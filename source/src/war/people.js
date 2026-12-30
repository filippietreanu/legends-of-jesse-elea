// What happens to people when things go boom. They run, they can be knocked over, thrown through the air, picked up by a dragon and dropped,
// and then they are gone in a puff of smoke and back at home a little later. There is never any blood.
// The children and the family always get away with it: they have parachutes, and they think it is great fun.
import * as THREE from 'three';
import { B, IS_SOLID } from '../blocks.js';
import { W, D, SEA } from '../world.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { clearWalk, standY } from '../nav.js';
import { canopy } from '../drac/chute.js';

const tv = new THREE.Vector3(), TAU = Math.PI * 2;
const SAFE = new Set(['kid', 'vkid', 'ekid', 'tata', 'friend', 'santa', 'elf']), SAFE_FOLK = new Set(['ana', 'luca']);
const RUN = ['Run!', 'Help! Everybody run!', 'What was THAT?', 'Not my cabbages!', 'Into the cellar, quick!', 'Mamma mia!', 'Somebody stop them!'], RUN_RO = ['Fugiți! Run!', 'Aoleu! What was THAT?', 'Not my cabbages!', 'Into the cellar, quick!', 'Vai de mine! Help!', 'My beautiful roof!'];
const OUCH = ['Ow! What was that for?', 'Hey! Watch it!', 'Stop that!', 'I will tell your mother!'], WHEE = ['Wheeee! Again! Again!', 'That was AWESOME!', 'Do it again!', 'Look at me, I can fly!'], BACK = ['Phew. I need a cup of tea.', 'My head… what happened?', 'I am back. Please aim somewhere else!', 'That was a very strange dream.'];
const any = (L) => L[Math.floor(Math.random() * L.length)];

export class People {
  constructor(g) { this.g = g; this.S = new Map(); this.sayT = 0; this.t = 0; this.count = 0; }
  has(n) { return n.man ? n.st === 'held' : this.S.has(n); }
  forget(n) { const s = this.S.get(n); if (s) { if (s.sail) { this.g.scene.remove(s.sail); s.sail.geometry.dispose(); } this.S.delete(n); } }
  *all() { const g = this.g; if (g.army) yield* g.army.live(); for (const n of g.rangers.list) yield n; if (g.folk) for (const k in g.folk.walkers) yield* g.folk.walkers[k]; }
  posOf(n) { return n.root.position; }
  tall(n) { return n.man ? (n.K.ride ? 2.5 : 1.8) * n.size : n.height || 1.7 * (n.root.scale.y / 0.93); }
  safe(n) { return n.man ? false : n.kind ? SAFE.has(n.kind) || (n.kind === 'folk' && SAFE_FOLK.has(n.d.key)) : n.root.scale.y < 0.8; }
  // can anything happen to them right now?
  up(n) { if (n.man) return n.open(); const s = this.S.get(n); return n.root.visible && !(s && (s.k === 'gone' || s.k === 'down' || s.k === 'puff')) && !(this.g.state === 'battle'); }
  clear() { for (const [n, s] of this.S) this.tidy(n, s); this.S.clear(); }
  tidy(n, s) { if (s.sail) { this.g.scene.remove(s.sail); s.sail.geometry.dispose(); s.sail = null; } n.root.rotation.order = 'XYZ'; n.root.rotation.set(0, n.yaw || 0, 0); n.root.visible = true; for (const k of ['legL', 'legR', 'armL', 'armR', 'torso', 'head']) if (n.parts[k]) n.parts[k].rotation.set(0, 0, 0); if (n.mesh) n.mesh.visible = true; }
  say(n, L, gap = 5) { if (this.t < this.sayT) return; const P = this.g.player.pos, p = this.posOf(n); if (Math.hypot(p.x - P.x, p.z - P.z) > 32) return; this.sayT = this.t + gap; this.g.ui.toast(`${n.short || n.name || any(['A visitor', 'Somebody'])}: “${any(L)}”`, ''); }
  go(n, s) { const o = this.S.get(n); if (o && o.sail && !s.sail) { this.g.scene.remove(o.sail); o.sail.geometry.dispose(); } s.t = 0; this.S.set(n, s); if (n.root.rotation.order !== 'YXZ') n.root.rotation.order = 'YXZ'; return s; }

  // ---------------------------------------------------------------- hitting them
  // o.from: where it came from, o.knock: how hard, o.v: thrown with this speed
  hurt(n, dmg, o = {}) {
    if (n.man) return this.g.army ? this.g.army.hurt(n, dmg, o) : false;
    if (!this.up(n)) return false; const g = this.g, p = this.posOf(n), s = this.S.get(n); if (s && (s.k === 'held' || (s.k === 'air' && (s.dead || s.t < 1.4)))) return false; const from = o.from || g.player.pos; let dx = p.x - from.x, dz = p.z - from.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const k = o.knock ?? 6;
    g.audio.sfx('hit', 0.8); g.vfx.burst('fail', tv.set(p.x, p.y + this.tall(n) * 0.6, p.z), 6); if (n.mat && n.mat.userData.u) { n.mat.userData.u.uFlashColor.value.setRGB(2, 1, 1); n.mat.userData.u.uFlash.value = 1; }
    if (this.safe(n)) { this.fling(n, tv.set(dx * k, Math.max(7, k * 1.1), dz * k)); this.tell(n, 'fling', [dx * k, Math.max(7, k * 1.1), dz * k]); return true; }
    n.life = (n.life ?? 14) - dmg; if (n.life <= 0) { this.die(n, [dx * k, clamp(k * 0.8, 3, 12), dz * k]); return true; } this.say(n, OUCH, 3); this.startle(n, from); return true;
  }
  die(n, v = [0, 3, 0], tell = true) { if (n.man) { const p = n.pos; if (this.g.army) this.g.army.hurt(n, 999, { from: { x: p.x - v[0], y: p.y, z: p.z - v[2] }, knock: Math.hypot(v[0], v[2]) || 2 }); return; } this.count++; n.life = 14; const p = this.posOf(n); this.g.audio.sfx('yelp', rand(0.8, 1.15) * (this.tall(n) > 1.6 ? 0.9 : 1.2), p); this.go(n, { k: 'air', v: new THREE.Vector3(...v), sx: rand(-7, 7), sy: rand(-4, 4), dead: true, from: p.y }); if (tell) this.tell(n, 'die', v); }
  // the lucky ones: up in the air, a little parachute opens, down they float
  fling(n, v) { const p = this.posOf(n); this.go(n, { k: 'air', v: new THREE.Vector3(v.x, v.y, v.z), sx: 0, sy: 0, dead: false, from: p.y }); }
  // a fright: off they run, away from it
  startle(n, from) { if (n.man) return; const s = this.S.get(n), p = this.posOf(n); if (s && s.k !== 'flee' && s.k !== 'home') return; if (s && s.k === 'flee') { s.len = Math.max(s.len, s.t + 5); s.fx = from.x; s.fz = from.z; return; } this.go(n, { k: 'flee', len: rand(6, 10), fx: from.x, fz: from.z, yaw: Math.atan2(p.x - from.x, p.z - from.z), pick: 0, ph: rand(0, 6), home: [p.x, p.y, p.z], sp: rand(4.6, 6) }); }
  blast(pos, reach, dmg, o = {}) { for (const n of [...this.all()]) { const p = this.posOf(n), d = Math.hypot(p.x - pos.x, p.y + 0.8 - pos.y, p.z - pos.z); if (d > reach + 0.6 || !this.up(n)) continue; const k = 1 - d / (reach + 0.6); this.hurt(n, dmg * (0.35 + k), { from: pos, knock: 5 + k * 12, by: o.by, side: o.side, blast: true }); } }
  crush(hit) { for (const n of [...this.all()]) if (this.up(n) && hit(this.posOf(n), 0.3)) { if (this.safe(n)) this.fling(n, { x: rand(-5, 5), y: 9, z: rand(-5, 5) }); else this.die(n, [0, 1, 0]); } }
  // somebody in the way of a car, a tank, a shell …: the first one within r of a point
  hitAt(p, r) { for (const n of this.all()) { const q = this.posOf(n); if (Math.hypot(q.x - p.x, q.z - p.z) < r + 0.35 && p.y > q.y - r - 0.2 && p.y < q.y + this.tall(n) + r && this.up(n)) return n; } return null; }
  inFront(eye, yaw, reach, half = 0.6) { let best = null, bd = reach; for (const n of this.all()) { const q = this.posOf(n), dx = q.x - eye.x, dz = q.z - eye.z, d = Math.hypot(dx, dz) - 0.3; if (d > bd || Math.abs(q.y - eye.y) > 2.2 || (d > 0.5 && Math.abs(angleDiff(yaw, Math.atan2(dx, dz))) > half) || !this.up(n)) continue; bd = d; best = n; } return best; }
  nearest(p, r, ok) { let best = null, bd = r; for (const n of this.all()) { const q = this.posOf(n), d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d < bd && this.up(n) && !(this.S.get(n) || {}).dead && (!ok || ok(n, q))) { bd = d; best = n; } } return best; }

  // ---------------------------------------------------------------- in the claws of a dragon: at() says where that is
  lift(n, at, tell = true) { if (n.man) { if (this.g.army) this.g.army.lift(n, at); return; } this.go(n, { k: 'held', at }); this.g.audio.sfx('yelp', this.safe(n) ? 1.4 : 1, this.posOf(n)); if (tell) this.tell(n, 'lift'); }
  drop(n, v) { if (n.man) { if (this.g.army && n.st === 'held') this.g.army.drop(n, v); return; } const s = this.S.get(n); if (!s || s.k !== 'held') return; const p = this.posOf(n); if (this.safe(n)) this.fling(n, v); else this.go(n, { k: 'air', v: new THREE.Vector3(v.x, v.y, v.z), sx: rand(-3, 3), sy: rand(-2, 2), dead: true, from: p.y, dropped: true }); this.tell(n, 'drop', [v.x, v.y, v.z]); }

  // ---------------------------------------------------------------- playing together: only the people everybody sees (not the strollers)
  tell(n, a, v) { if (n.man || !n.id || !n.kind) return; const p = this.posOf(n), r = (q) => Math.round(q * 100) / 100; this.g.war.tell({ k: 'p', i: n.id, a, v: v ? v.map(r) : null, p: [r(p.x), r(p.y), r(p.z)] }); }
  net(id, d) {
    if (d.k !== 'p') return false; const n = this.g.rangers.byId(d.i | 0); if (!n) return true; const num = (q) => (Array.isArray(q) ? q.slice(0, 3).map((x) => clamp(+x || 0, -400, 400)) : null), v = num(d.v), p = num(d.p); if (p && d.a !== 'lift') this.posOf(n).set(p[0], p[1], p[2]);
    if (d.a === 'die') this.die(n, v || undefined, false); else if (d.a === 'fling') this.fling(n, tv.fromArray(v || [0, 6, 0])); else if (d.a === 'lift') { const r = this.g.net.remotes.get(id); if (r) this.lift(n, (o) => (r.has && r.mount ? o.set(r.mount.pos.x, r.mount.pos.y - 1.9, r.mount.pos.z) : null), false); } else if (d.a === 'drop' && v) { const s = this.S.get(n); if (s) { s.k = 'held'; if (this.safe(n)) this.fling(n, tv.fromArray(v)); else this.go(n, { k: 'air', v: new THREE.Vector3(...v), sx: 2, sy: 1, dead: true, from: this.posOf(n).y, dropped: true }); } } return true;
  }

  // ---------------------------------------------------------------- every frame
  update(dt, scares) {
    const g = this.g; this.t += dt; for (const e of scares) { let n1 = null; for (const n of this.all()) { const p = this.posOf(n), d = Math.hypot(p.x - e.x, p.z - e.z); if (d > e.r || !n.root.visible || !this.up(n) || n.arena || n.man) continue; const s = this.S.get(n); if (!s || s.k === 'flee' || s.k === 'home') { this.startle(n, e); if (!n1 && !this.safe(n)) n1 = n; } } if (n1) this.say(n1, g.world.dracula ? RUN_RO : RUN, 7); }
    for (const [n, s] of [...this.S]) { s.t += dt; if (n.mat && n.mat.userData.u && n.mat.userData.u.uFlash.value > 0) n.mat.userData.u.uFlash.value = Math.max(0, n.mat.userData.u.uFlash.value - dt * 3); this['s_' + s.k](n, s, dt); }
  }
  // running for their lives, arms in the air
  run(n, s, dt, toHome) {
    const w = this.g.world, p = this.posOf(n); s.pick -= dt; if (s.pick <= 0) { s.pick = 0.28; const a0 = toHome ? Math.atan2(s.home[0] - p.x, s.home[2] - p.z) : Math.atan2(p.x - s.fx, p.z - s.fz) + Math.sin(s.ph + s.t) * 0.5; let ok = false; for (const q of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.5, -2.5]) { const a = a0 + q, L = 1.9; if (clearWalk(w, p.x, p.y, p.z, p.x + Math.sin(a) * L, p.z + Math.cos(a) * L, { up: 1, down: 2, tall: 2 })) { s.yaw = a; ok = true; break; } } s.ok = ok; if (!ok) s.stuck = (s.stuck || 0) + 0.28; else s.stuck = 0; }
    const v = s.ok ? s.sp * (toHome ? 0.55 : 1) : 0; n.yaw = (n.yaw || 0) + angleDiff(n.yaw || 0, s.yaw) * Math.min(1, dt * 10); if (v) { const nx = clamp(p.x + Math.sin(s.yaw) * v * dt, 2, W - 2), nz = clamp(p.z + Math.cos(s.yaw) * v * dt, 2, D - 2), f = standY(w, Math.floor(nx), Math.floor(nz), p.y, 1, 3, 2); if (f > 0 && f > SEA - 0.2) { p.x = nx; p.z = nz; s.gy = f; } } p.y = damp(p.y, s.gy ?? p.y, 14, dt); s.ph += dt * (6 + v * 1.7); const P = n.parts, q = Math.sin(s.ph) * (v ? 1 : 0.2), pan = toHome ? 0 : 1; n.root.rotation.set(0, n.yaw, 0);
    P.legL.rotation.set(q * 0.95, 0, 0); P.legR.rotation.set(-q * 0.95, 0, 0); P.armL.rotation.set(pan ? -2.7 + q * 0.3 : -q * 0.8, 0, pan ? -0.35 + Math.sin(s.ph * 1.3) * 0.3 : 0); P.armR.rotation.set(pan ? -2.7 - q * 0.3 : q * 0.8, 0, pan ? 0.35 - Math.sin(s.ph * 1.3) * 0.3 : 0); P.torso.rotation.set(pan * 0.16, 0, 0); P.torso.position.y = P.torso.userData.base.y + Math.abs(q) * 0.06; if (n.face) n.face.update(dt, { talk: pan });
  }
  s_flee(n, s, dt) { this.run(n, s, dt, false); if (s.t > s.len) this.go(n, { k: 'home', home: n.home ? [n.home.x, n.home.y, n.home.z] : s.home, pick: 0, ph: 0, sp: 4.6, yaw: s.yaw }); }
  s_home(n, s, dt) { const p = this.posOf(n), d = Math.hypot(p.x - s.home[0], p.z - s.home[2]); this.run(n, s, dt, true); if (d < 1.1 || s.stuck > 1.6 || s.t > 26) this.restore(n, s.home, d > 2); }
  s_held(n, s, dt) {
    const p = this.posOf(n), a = s.at(tv), P = n.parts; if (!a) { this.go(n, { k: 'air', v: new THREE.Vector3(), sx: 1, sy: 0, dead: !this.safe(n), from: p.y }); return; } p.copy(a); p.y -= this.tall(n) * 0.72; const q = Math.sin(s.t * 13), r = Math.sin(s.t * 9 + 1); n.root.rotation.set(0.25 + q * 0.12, s.yaw ?? (s.yaw = n.yaw || 0), r * 0.16); P.legL.rotation.set(q * 0.9, 0, -0.1); P.legR.rotation.set(-q * 0.9, 0, 0.1); P.armL.rotation.set(-2.4 + r * 0.6, 0, -0.5); P.armR.rotation.set(-2.4 - r * 0.6, 0, 0.5); if (n.face) n.face.update(dt, { talk: 1 }); s.cry = (s.cry ?? 0.6) - dt; if (s.cry <= 0) { s.cry = rand(1.1, 2.4); this.g.audio.sfx('yelp', this.safe(n) ? rand(1.3, 1.5) : rand(0.85, 1.1), p); }
  }
  s_air(n, s, dt) {
    const g = this.g, w = g.world, p = this.posOf(n), v = s.v, P = n.parts; const sail = !s.dead && v.y < 1; if (sail && !s.sail) { const f = w.floorBelow(p.x, p.y + 0.3, p.z, 60); if (p.y - Math.max(f, SEA) > 2.2) { s.sail = canopy((n.id || 3) % 5).mesh(); s.sail.scale.setScalar(0.01); g.scene.add(s.sail); g.audio.sfx('chute', 1); this.say(n, WHEE, 4); } } if (s.sail) { s.sk = damp(s.sk || 0, 0.8, 6, dt); v.y = damp(v.y, -3, 4, dt); v.x = damp(v.x, Math.sin(s.t) * 0.8, 1, dt); v.z = damp(v.z, Math.cos(s.t * 0.7) * 0.8, 1, dt); s.sail.scale.setScalar(s.sk); s.sail.position.set(p.x, p.y + 3, p.z); } else v.y -= 21 * dt;
    const nx = clamp(p.x + v.x * dt, 2, W - 2), nz = clamp(p.z + v.z * dt, 2, D - 2), hit = (x, z) => IS_SOLID[w.get(Math.floor(x), Math.floor(p.y + 0.6), Math.floor(z))]; if (!hit(nx, p.z)) p.x = nx; else v.x *= -0.4; if (!hit(p.x, nz)) p.z = nz; else v.z *= -0.4; p.y += v.y * dt; const f = w.floorBelow(p.x, p.y + 1.1 - Math.min(0, v.y) * dt, p.z, 6), wet = w.get(Math.floor(p.x), Math.floor(p.y + 0.2), Math.floor(p.z)) === B.WATER;
    const q = Math.sin(s.t * 15); if (s.dead) { s.rx = (s.rx || 0) + s.sx * dt; n.yaw = (n.yaw || 0) + s.sy * dt; n.root.rotation.set(s.rx, n.yaw, 0); } else n.root.rotation.set(s.sail ? Math.sin(s.t * 1.7) * 0.12 : 0, n.yaw || 0, 0); P.legL.rotation.set(s.sail ? -0.3 + q * 0.1 : q, 0, -0.2); P.legR.rotation.set(s.sail ? -0.1 - q * 0.1 : -q, 0, 0.2); P.armL.rotation.set(s.sail ? -2.8 : -1.6 + q, 0, -0.7); P.armR.rotation.set(s.sail ? -2.8 : -1.6 - q, 0, 0.7); if (n.face) n.face.update(dt, { talk: s.dead ? 0.7 : 0, happy: !s.dead });
    if (wet && v.y < 0) { g.audio.sfx('splash', 1); g.vfx.burst('splash', tv.set(p.x, SEA + 1, p.z), 10); if (s.dead) this.go(n, { k: 'puff', y: p.y }); else this.restore(n, null, true); return; }
    if (v.y <= 0 && f > 0 && p.y <= f + 0.02) { p.y = f; const drop = s.from - f; if (!s.dead) { if (drop > 4) this.say(n, WHEE, 4); this.restore(n, null, false, 1.4); return; } if (!s.hop && v.y < -7) { s.hop = 1; v.y *= -0.32; v.x *= 0.5; v.z *= 0.5; s.sx *= 0.4; g.audio.sfx(drop > 9 ? 'splat' : 'land'); g.vfx.burst('dust', tv.set(p.x, f + 0.1, p.z), 10); if (s.dropped && this.onDrop) this.onDrop(n, drop, p); return; } this.go(n, { k: 'down', rx: s.rx || 0 }); } if (p.y < -4) this.go(n, { k: 'puff', y: 0 });
  }
  // flat on the back, seeing stars …
  s_down(n, s, dt) { const p = this.posOf(n), P = n.parts, g = this.g; n.root.rotation.set(damp(n.root.rotation.x, -Math.PI / 2, 14, dt), n.yaw || 0, 0); if (!s.y) s.y = p.y; p.y = s.y + 0.16; for (const [k, a, b] of [['legL', 0.05, -0.15], ['legR', -0.05, 0.15], ['armL', -0.1, -1.2], ['armR', -0.1, 1.2]]) P[k].rotation.set(damp(P[k].rotation.x, a, 9, dt), 0, damp(P[k].rotation.z, b, 9, dt)); if (n.face) n.face.update(dt, { asleep: true }); if (Math.random() < dt * 14) { const a = s.t * 6; g.vfx.glow.add(p.x - Math.sin(n.yaw || 0) * 1.35 + Math.cos(a) * 0.35, p.y + 0.55, p.z - Math.cos(n.yaw || 0) * 1.35 + Math.sin(a) * 0.35, 0, 0.1, 0, 0.45, 0.1, 3, 2.5, 0.6, 0, 1); } if (s.t > 1.5) this.go(n, { k: 'puff', y: s.y }); }
  // … and gone
  s_puff(n, s) { const g = this.g, p = this.posOf(n); g.audio.sfx('poof', 1, p); g.vfx.burst('smoke', tv.set(p.x, p.y + 0.3, p.z), 14, { color: [0.86, 0.86, 0.9] }); g.vfx.burst('sparkle', tv, 10); n.root.visible = false; void s; if (!n.kind) { this.stroller(n); return; } this.go(n, { k: 'gone', len: rand(38, 62), home: [n.home.x, n.home.y, n.home.z] }); }
  // (a visitor out for a walk: somebody else comes along later)
  stroller(n) { const F = this.g.folk, L = F && F.walkers; this.S.delete(n); for (const k in L || {}) { const i = L[k].indexOf(n); if (i >= 0) { L[k].splice(i, 1); F.lost = Math.min(6, (F.lost || 0) + 1); } } n.dispose(); }
  s_gone(n, s) { n.root.visible = false; const P = this.g.player.pos, h = s.home; if (s.t < s.len) return; if (h && Math.hypot(P.x - h[0], P.z - h[2]) < 7 && s.t < s.len + 20) return; this.restore(n, h, true); this.say(n, BACK, 6); }
  // back to what they were doing
  restore(n, home, flash, wave = 0) {
    const s = this.S.get(n), p = this.posOf(n), g = this.g; if (s) this.tidy(n, s); this.S.delete(n); if (!n.kind) { n.x = p.x - (n.hx || 0) * n.lane; n.z = p.z - (n.hz || 0) * n.lane; n.y = p.y; if (Math.abs(p.y - n.way.y) > 2.5 || (flash && !home)) this.stroller(n); return; }
    n.life = 14; if (home) { p.set(home[0], home[1], home[2]); if (n.homeYaw !== undefined) n.yaw = n.homeYaw; } else if (Math.hypot(p.x - n.home.x, p.z - n.home.z) > 1 || Math.abs(p.y - n.home.y) > 1) this.go(n, { k: 'home', home: [n.home.x, n.home.y, n.home.z], pick: 0, ph: 0, sp: 4.6, yaw: n.yaw || 0 });
    if (wave) n.waveT = wave; if (flash && g.player.pos.distanceTo(p) < 40) { g.vfx.burst('sparkle', tv.set(p.x, p.y + 1, p.z), 14); g.audio.sfx('pop', 0.5); }
  }
}
void TAU;
