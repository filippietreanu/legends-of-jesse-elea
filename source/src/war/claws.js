// The dragon's claws. While you fly, F (or the claw button) sends the dragon down on whatever you are looking at: it grabs people, monsters,
// animals, wild Voxlings and even cars and tanks, or rips a piece out of a wall or a whole tree out of the ground. F again throws it where you
// look, or simply lets it drop. Set down gently, nobody comes to any harm. What is too big to carry gets slashed instead.
import * as THREE from 'three';
import { B, BLOCKS, IS_SOLID, isCrate, isLeaves, isLog } from '../blocks.js';
import { W, D, H, SEA } from '../world.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { canopy } from '../drac/chute.js';
import { DUST } from './boomfx.js';
import { lob } from './guns.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3(), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// the spot between a dragon's feet (your own, or a friend's on your screen)
export const clawAt = (d, out) => { d.root.updateMatrixWorld(); return out.set(0, 0.18, 0.12).applyMatrix4(d.root.matrixWorld); };
const FLIGHT = ['Put me DOWN!', 'I can see my house from here!', 'Not so high! Not so high!', 'Nice dragon… good dragon…', 'My hat! I lost my hat!'], SOFT = ['Oh. Thank you! What a ride!', 'My legs are still shaking. Can we do that again?', 'That was faster than walking!', 'I flew! I really flew!'];
const any = (L) => L[Math.floor(Math.random() * L.length)], r2 = (v) => Math.round(v * 100) / 100;

export class Claws {
  constructor(g) {
    this.g = g; this.hold = null; this.cool = 0; this.pickT = 0; this.next = null; this.air = []; this.grip = 0; this.tipN = 0;
    // three bright arcs around whatever it would take
    const arcs = []; for (let k = 0; k < 3; k++) arcs.push(new THREE.RingGeometry(0.86, 1, 18, 1, (k * Math.PI * 2) / 3, 1.45)); const n = arcs.reduce((s, a) => s + a.index.count, 0), P = new Float32Array(n * 3); let o = 0; for (const a of arcs) { const p = a.attributes.position; for (let i = 0; i < a.index.count; i++, o += 3) { const j = a.index.getX(i); P[o] = p.getX(j); P[o + 1] = p.getY(j); P[o + 2] = p.getZ(j); } a.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.mark = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.5, 0.35), transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.mark.renderOrder = 8; this.mark.visible = false; g.scene.add(this.mark);
  }
  clear() { const h = this.hold; if (h && h.m) this.trash(h.m); this.hold = null; for (const e of this.air) if (e.sail) this.g.scene.remove(e.sail); this.air = []; this.next = null; this.mark.visible = false; }
  trash(m) { this.g.scene.remove(m); m.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  at(d, out) { return clawAt(d, out); }

  // ---------------------------------------------------------------- what is in reach
  clear2(d, c, r) { const w = this.g.world, x = d.pos.x, y = d.pos.y + 1, z = d.pos.z, dx = c.x - x, dy = c.y - y, dz = c.z - z, l = Math.hypot(dx, dy, dz) || 1; return w.rayClear(x, y, z, dx / l, dy / l, dz / l, l, true) > l - r - 1.6; }
  pick(d) {
    const g = this.g, cam = g.camera, dir = cam.getWorldDirection(V3()), p = cam.position, touch = g.input && g.input.touch, cone = touch ? 0.32 : 0.22; let best = null, bs = 1e9; const lx = d.pos.x + d.vel.x * 0.35, lz = d.pos.z + d.vel.z * 0.35;
    const test = (k, o, c, r, h, plus = 0, slash = false) => {
      const dd = c.distanceTo(d.pos); if (dd > 36 + r) return; tv.copy(c).sub(p); const l = tv.length() || 1, a = Math.acos(clamp(tv.dot(dir) / l, -1, 1)) - Math.atan2(r, l), hd = Math.hypot(c.x - lx, c.z - lz), under = hd < 7.5 && c.y < d.pos.y + 0.5 && d.pos.y - c.y < 26; if (a > cone && !under) return; const s = (a < cone ? Math.max(0, a) * 24 : 7 + hd) + dd * 0.22 + plus; if (s >= bs || !this.clear2(d, c, r)) return; bs = s; best = { k, o, r, h, slash, at: (v) => (o.root && !o.root.visible && k !== 'person' ? null : o.center ? o.center(v) : k === 'person' ? v.copy(g.people.posOf(o)).setY(g.people.posOf(o).y + 0.9) : v.copy(o.pos)) };
    };
    for (const m of g.monsters.list) if (m.alive && !m.leaving && !m.held && !m.falls) { const big = m.def.boss || m.def.dragon || m.radius > 1.5 || m.type === 'count'; test('monster', m, m.center(tv2).clone(), m.radius, m.height, -3, big); }
    for (const n of g.people.all()) if (g.people.up(n) && !(n.man && (n.st === 'on' || n.K.boss || g.army.friend(n)))) { const q = g.people.posOf(n), h = n.man ? n.h : 0; test('person', n, tv2.set(q.x, q.y + 0.9 + h, q.z).clone(), n.man && n.K.ride ? 0.9 : 0.5, 1.5, n.man ? -1.5 : 0); } for (const a of g.animals.list) if (!a.held && !a.falls && a.root.visible) test('animal', a, a.center(tv2).clone(), a.radius, a.height, 1); for (const c of g.spawner.list) if (c.wild && !c.busy && c.root.visible && !c.held) test('vox', c, c.center(tv2).clone(), c.radius, c.height || c.radius * 2, 1, c.radius > 2.4);
    for (const v of g.vehicles.list) if (v !== g.riding && !v.held && !v.falls && !(v.def && v.def.own)) test('car', v, tv2.set(v.pos.x, v.pos.y + 0.7, v.pos.z).clone(), 1.2, (v.def.hitR || 1.3) * 1.1, 2); for (const t of g.war.targets) if (t.alive !== false && !t.mine && !t.dull) test('target', t, t.center(tv2).clone(), t.radius || 1, 0, 0, true); return best;
  }
  // nothing alive there: a piece of whatever the crosshair is on
  block(d) {
    const g = this.g, w = g.world, cam = g.camera, dir = cam.getWorldDirection(V3()), p = cam.position, h = w.raycast(p.x, p.y, p.z, dir.x, dir.y, dir.z, 52, true); if (!h || h.t < 3) return null; const c = V3(h.x + 0.5, h.y + 0.5, h.z + 0.5); if (c.distanceTo(d.pos) > 38) return null; const Z = g.war.zones(h.x, h.y, h.z, 4); if (!g.war.rule(h.x, h.y, h.z, h.b, Z, true)) return null; return { k: 'chunk', h, r: 1.6, dir: dir.clone(), at: (v) => v.copy(c), up: h.ny > 0 ? 0.4 : 0.2 };
  }

  // ---------------------------------------------------------------- the button
  press(d) {
    const g = this.g; if (this.hold) { this.release(d); return; } if (this.cool > 0 || d.auto || d.injured || g.state !== 'play') return; const T = this.pick(d) || this.block(d); if (!T) { this.swipe(d); return; } this.dive(d, T);
  }
  // claws in the air: it still hurts whoever is right in front
  swipe(d) { const g = this.g, f = V3(Math.sin(d.h), -0.25, Math.cos(d.h)), c = d.pos.clone().addScaledVector(f, 2.6).setY(d.pos.y + 0.8); this.cool = 0.55; g.audio.sfx('swing', 0.7); this.arcs(c, d); this.strike = 1; for (const m of [...g.monsters.list]) if (m.alive && !m.leaving && m.center(tv).distanceTo(c) < m.radius + 2.4) m.hurt(this.power(d), { from: d.pos, by: 'dragon', knock: 9 }); for (const t of g.war.targets) if (t.alive !== false && !t.mine && t.center(tv).distanceTo(c) < (t.radius || 1) + 2.4) t.hurt(this.power(d), { from: d.pos, by: 'dragon' }); for (const n of [...g.people.all()]) if (g.people.up(n) && g.people.posOf(n).distanceTo(c) < 2.6) g.people.hurt(n, 20, { from: d.pos, knock: 11 }); }
  power(d) { return Math.round((13 + 2 * d.level) * (1 + 0.3 * d.up.power)); }
  // down it goes, legs first
  dive(d, T) {
    const g = this.g; let t = 0, stuck = 0; g.audio.sfx('whoosh', 0.75); d.voice('attack'); this.strike = 1; this.mark.visible = false; d.safeT = Math.max(d.safeT, 0.6);
    d.auto = (dt) => {
      t += dt; const c = T.at(tv3); if (!c || t > 2.1) { this.miss(d); return false; } const lift = T.k === 'chunk' ? 0.8 : T.slash ? 0.4 : T.k === 'person' ? 0.75 : T.h * 0.5, dx = c.x - d.pos.x, dy = c.y + lift - d.pos.y, dz = c.z - d.pos.z, l = Math.hypot(dx, dy, dz) || 1, flat = Math.hypot(dx, dz), sp = Math.min(40, 15 + t * 70, l / Math.max(dt, 0.008)); if (flat > 0.6) d.h += angleDiff(d.h, Math.atan2(dx, dz)) * Math.min(1, dt * 9);
      const vx = (dx / l) * sp, vy = (dy / l) * sp, vz = (dz / l) * sp, r = d.step(dt, vx, vy, vz); d.vel.set(vx * 0.8, vy, vz * 0.8); d.vy = vy; d.pitch = damp(d.pitch, clamp(Math.atan2(vy, Math.max(4, Math.hypot(vx, vz))), -1.05, 0.6) * 0.8, 9, dt); d.roll = damp(d.roll, 0, 8, dt); d.tuckT = 0.12; this.strike = 1; const near = c.distanceTo(tv.set(d.pos.x, d.pos.y + 0.3, d.pos.z)); if (l < 1.1 || near < T.r + 1 || ((r.hit || r.floor) && near < T.r + 3.4)) { this.got(d, T); return false; } if (r.hit || r.floor) { stuck += dt; if (stuck > 0.3) { this.miss(d); return false; } } return true;
    };
  }
  up(d) { d.vy = 13; d.vel.x *= 0.55; d.vel.z *= 0.55; d.vel.y = 13; d.onGround = false; }
  miss(d) { this.g.audio.sfx('miss'); this.cool = 0.4; this.up(d); }
  got(d, T) {
    const g = this.g, o = T.o; this.up(d); this.cool = 0.45; g.audio.sfx('swing', 0.6); g.audio.sfx('hit', 0.7); g.shake = Math.max(g.shake || 0, 0.3); if (g.buzz) g.buzz(35);
    if (T.slash) { this.arcs(T.at(tv3).clone(), d); g.audio.sfx('crit'); const n = this.power(d); if (T.k === 'vox') g.combat.dizzy(o, 8, d.pos); else o.hurt(n, { from: d.pos.clone(), by: 'dragon', knock: 9 }); return; }
    const h = { k: T.k, o, d, t: 0, h: T.h, cry: rand(1.5, 3) }; if (T.k === 'chunk') { if (!this.rip(d, T, h)) { this.miss(d); return; } }
    else if (T.k === 'person') { if (!g.people.up(o)) return; g.people.lift(o, (v) => (this.hold === h ? this.at(d, v) : null)); } else { o.held = { at: (v) => (this.hold === h ? this.at(d, v) : null) }; if (T.k === 'monster' && o.proxy) g.war.tell({ k: 'c', a: 'g', i: o.nid }); if (T.k === 'vox') o.busy = true; if (T.k === 'animal') { o.cry(1.2); g.vfx.burst('dust', o.pos, 8); } if (T.k === 'car') { const bx = new THREE.Box3().setFromObject(o.root); h.h = clamp((bx.max.y - o.pos.y) * 0.84, 0.8, 4); g.audio.sfx('clunk'); } }
    this.hold = h; g.ui.trickName(T.k === 'chunk' ? (h.tree ? 'A whole tree!' : 'Got a piece!') : `Got ${this.nameOf(h)}!`); if (this.tipN++ < 3) g.ui.hint(g.input && g.input.touch ? 'Tap the claw again to throw it where you look, or to let it drop. Fly low and slow to set it down gently' : 'F: throw it where you look, or let it drop from up high. Fly low and slow to set it down gently', 6500); if (g.quests) g.quests.add('trick', 1); d.love(1, 'claws', 12);
  }
  nameOf(h) { const o = h.o; return h.k === 'person' ? o.short || o.name || 'somebody' : h.k === 'monster' ? 'the ' + o.name : h.k === 'animal' ? 'the ' + o.name.toLowerCase() : h.k === 'vox' ? o.name || 'a Voxling' : h.k === 'car' ? 'the ' + o.name : 'it'; }

  // ---------------------------------------------------------------- a piece out of a wall, or a tree with its roots
  rip(d, T, h) {
    const g = this.g, w = g.world, W0 = g.war, q = T.h, C = [], data = w.data, key = (x, y, z) => (x * D + z) * H + y; let log = isLog(q.b) ? [q.x, q.y, q.z] : null;
    if (!log && isLeaves(q.b)) { let bd = 1e9; for (let x = -4; x <= 4; x++) for (let y = -5; y <= 2; y++) for (let z = -4; z <= 4; z++) if (isLog(w.get(q.x + x, q.y + y, q.z + z))) { const e = x * x + y * y + z * z; if (e < bd) { bd = e; log = [q.x + x, q.y + y, q.z + z]; } } }
    if (log) {
      const st = [log], seen = new Set([key(...log)]); let house = false; while (st.length && C.length < 170 && !house) { const [x, y, z] = st.pop(); C.push([x, y, z, w.get(x, y, z)]); for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (let c = -1; c <= 1; c++) { const X = x + a, Y = y + e, Z = z + c, k = key(X, Y, Z); if (seen.has(k) || Y < 1 || Y >= H || X < 1 || Z < 1 || X >= W - 1 || Z >= D - 1) continue; const b = data[k]; if (isLog(b)) { seen.add(k); st.push([X, Y, Z]); } else if (e > -1 && IS_SOLID[b] && !isLeaves(b) && BLOCKS[b].kind === 'cube' && Math.abs(a) + Math.abs(c) === 1 && e === 0) house = house || [B.PLANKS, B.DARK_PLANKS, B.TIMBER_WALL, B.PLASTER_WHITE, B.PLASTER_BLUE, B.PLASTER_YELLOW, B.PLASTER_GREEN, B.PLASTER_PINK, B.STONE_BRICKS, B.COBBLE].includes(b); } }
      if (house || C.length >= 170 || C.length < 3) C.length = 0; else { h.tree = true; let edge = C.slice(); for (let s = 0; s < 4 && C.length < 420; s++) { const next = []; for (const [x, y, z] of edge) for (const [a, e, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + e, Z = z + c, k = key(X, Y, Z); if (Y < 1 || Y >= H || X < 0 || Z < 0 || X >= W || Z >= D || seen.has(k) || !isLeaves(data[k])) continue; seen.add(k); const m = [X, Y, Z, data[k]]; next.push(m); C.push(m); } edge = next; } }
    }
    if (!h.tree) { const cx = q.x + 0.5 - T.dir.x * -0.7, cy = q.y + 0.5 + Math.min(0, T.dir.y) * 0.7, cz = q.z + 0.5 - T.dir.z * -0.7, Z = W0.zones(q.x, q.y, q.z, 4); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) { const X = Math.floor(cx) + x, Y = Math.floor(cy) + y, Z0 = Math.floor(cz) + z, b = w.get(X, Y, Z0); if (b === B.AIR || !BLOCKS[b] || BLOCKS[b].kind === 'none' || !IS_SOLID[b] || isCrate(b) || Math.hypot(X + 0.5 - cx, Y + 0.5 - cy, Z0 + 0.5 - cz) > 1.85 || !W0.rule(X, Y, Z0, b, Z, true)) continue; C.push([X, Y, Z0, b]); } }
    if (C.length < 2) return false; let mx = 0, my = 0, mz = 0, lo = 1e9, hi = -1; for (const c of C) { mx += c[0] + 0.5; my += c[1] + 0.5; mz += c[2] + 0.5; lo = Math.min(lo, c[1]); hi = Math.max(hi, c[1] + 1); } mx /= C.length; my /= C.length; mz /= C.length; const o = V3(mx, h.tree ? lo + (hi - lo) * 0.42 : my, mz); if (h.tree) { o.x = C[0][0] + 0.5; o.z = C[0][2] + 0.5; }
    const m = W0.piece(C, o); m.rotation.order = 'YXZ'; g.scene.add(m); h.m = m; h.C = C; h.yaw = d.h; h.top = hi - my; h.h = h.tree ? 1.2 : hi - lo - 0.2; h.n = C.length; const plants = []; for (const [x, y, z] of C) { const p = w.get(x, y + 1, z); if (p !== B.AIR && !IS_SOLID[p] && p !== B.WATER && p !== B.LAVA) plants.push([x, y + 1, z, B.AIR]); } W0.hurt(C.map(([x, y, z]) => [x, y, z, B.AIR]).concat(plants)); W0.soot.check(w, true);
    for (let i = 0; i < (h.tree ? 26 : 16); i++) { const c = C[Math.floor(Math.random() * C.length)]; if (isLeaves(c[3])) g.vfx.burst('block', tv.set(c[0], c[1], c[2]), 2, { color: { r: 0.12, g: 0.3, b: 0.06 } }); else { W0.rubble.add(c[0] + 0.5, c[1] + 0.5, c[2] + 0.5, rand(-3, 3), rand(1, 5), rand(-3, 3), rand(0.2, 0.45), c[3], { tint: W0.tint(c[3], c[0], c[2]) }); W0.blobs.add(c[0] + 0.5, c[1] + 0.4, c[2] + 0.5, rand(-2, 2), rand(0.4, 2), rand(-2, 2), rand(0.8, 1.6), 0.25, rand(0.6, 1.2), 0, DUST, { drag: 2.4 }); } } g.audio.sfx('crunch', 1); g.audio.sfx('rockfall', 0.8); W0.shake(C, V3(d.pos.x, d.pos.y, d.pos.z)); W0.panic({ x: mx, y: my, z: mz }, 14); return true;
  }

  // ---------------------------------------------------------------- let go
  release(d, soft = false) {
    const h = this.hold, g = this.g; if (!h) return; this.hold = null; this.cool = 0.4; const p = this.at(d, V3()), v = soft ? V3(0, -0.5, 0) : this.throwAt(d, p, h.k === 'chunk' ? 44 : 27, h.k === 'chunk' ? 15 : 20); if (!soft) g.audio.sfx('swing', 0.7);
    if (h.k === 'person' && h.o.man) { if (soft && h.o.st === 'held') { h.o.at = null; h.o.st = 'go'; h.o.dropped = false; h.o.fear = 3; h.o.fx = d.pos.x; h.o.fz = d.pos.z; h.o.pos.y = Math.max(1, g.world.floorBelow(h.o.pos.x, h.o.pos.y + 1.6, h.o.pos.z, 8)); } else g.people.drop(h.o, v); if (g.army && g.army.guest) g.army.nw.say({ a: 'r', i: h.o.id, v: [r2(v.x), r2(v.y), r2(v.z)] }); return; }
    if (h.k === 'person') { if (soft) { const q = g.people.posOf(h.o); q.y = Math.max(q.y, g.world.floorBelow(q.x, q.y + 1.6, q.z, 8)); g.people.tell(h.o, 'drop', [0, 0, 0]); g.people.restore(h.o, null, false, 1.8); g.people.say(h.o, SOFT, 4); } else g.people.drop(h.o, v); return; }
    if (h.k === 'chunk') { p.y -= h.h * 0.5; const big = h.tree ? 3.3 : clamp(2.4 + h.n * 0.09, 2.6, 4.2); if (h.tree && !soft) h.m.rotation.x = -Math.PI / 2; g.guns.fire('boulder', p, v, { mesh: h.m, cells: h.C, r: big, dmg: 30 + Math.min(40, h.n), by: 'dragon', not: d }); return; }
    const o = h.o; o.held = null; if (h.k === 'monster' && o.proxy) { g.war.tell({ k: 'c', a: 'r', i: o.nid, v: [r2(v.x), r2(v.y), r2(v.z)], p: [r2(o.pos.x), r2(o.pos.y), r2(o.pos.z)] }); return; } this.letFall(h.k, o, v, soft);
  }
  // where you look, or straight down
  throwAt(d, p, sp, grav) { const g = this.g, A = g.guns.aim(170, { near: 6 }), dx = A.point.x - p.x, dy = A.point.y - p.y, dz = A.point.z - p.z, f = Math.hypot(dx, dz); if (f < 8 || (!A.hit && A.dir.y < -0.45)) return V3(d.vel.x * 0.6, Math.min(0, d.vy * 0.4), d.vel.z * 0.6); if (!A.hit) return A.dir.clone().multiplyScalar(sp * 0.9).add(tv.set(d.vel.x * 0.4, 3, d.vel.z * 0.4)); const a = lob(f, dy, sp, grav), c = Math.cos(a) * sp; return V3((dx / f) * c, Math.sin(a) * sp, (dz / f) * c); }
  letFall(k, o, v, soft, who = null) { const e = { k, o, v: v.clone ? v.clone() : V3(...v), top: o.pos.y, t: 0, rx: 0, s: soft ? 0 : rand(-5, 5), soft, who }; o.falls = true; if (o.root.rotation.order !== 'YXZ') { e.ord = o.root.rotation.order; o.root.rotation.order = 'YXZ'; } this.air.push(e); return e; }

  // ---------------------------------------------------------------- through the air
  fly(e, dt) {
    const g = this.g, w = g.world, o = e.o, p = o.pos, v = e.v; e.t += dt; if (e.k === 'monster' && !o.alive) return this.stand(e); if (e.k === 'animal' && !e.sail && o.tame && v.y < -4) { e.sail = canopy(2).mesh(); e.sail.scale.setScalar(0.01); e.sk = 0; g.scene.add(e.sail); g.audio.sfx('chute', 1); } if (e.sail) { e.sk = damp(e.sk, 0.9, 6, dt); v.y = damp(v.y, -3, 4, dt); v.x *= Math.exp(-dt); v.z *= Math.exp(-dt); e.rx = damp(e.rx, 0, 5, dt); e.s = 0; e.sail.scale.setScalar(e.sk); e.sail.position.set(p.x, p.y + o.height + 1.5, p.z); } else v.y -= 20 * dt;
    const n = Math.max(1, Math.ceil(v.length() * dt / 0.7)), q = dt / n, up = Math.min(0.9, (o.height || 1.4) * 0.5), hit = (x, z) => { const b = w.get(Math.floor(x), Math.floor(p.y + up), Math.floor(z)); return IS_SOLID[b] && !isLeaves(b); }; e.top = Math.max(e.top, p.y); for (let i = 0; i < n; i++) {
      const nx = clamp(p.x + v.x * q, 3, W - 3), nz = clamp(p.z + v.z * q, 3, D - 3), hard = Math.hypot(v.x, v.z); if (!hit(nx, p.z)) p.x = nx; else { v.x *= -0.3; if (hard > 11) e.bump = Math.max(e.bump || 0, hard); } if (!hit(p.x, nz)) p.z = nz; else { v.z *= -0.3; if (hard > 11) e.bump = Math.max(e.bump || 0, hard); } p.y += v.y * q; const f = w.floorBelow(p.x, p.y + up + 0.3 - Math.min(0, v.y * q), p.z, 5), wet = w.get(Math.floor(p.x), Math.floor(p.y + 0.2), Math.floor(p.z)) === B.WATER;
      if (v.y <= 0 && ((f > 0 && p.y <= f + 0.02) || wet || p.y < 1)) { if (!wet && f > 0) p.y = f; else if (wet) { g.audio.sfx('splash', 1); g.vfx.burst('splash', tv.set(p.x, SEA + 1, p.z), 14); } return this.land(e, Math.max(0, e.top - p.y) * (wet ? 0.5 : 1)); }
    }
    e.rx += e.s * dt; o.root.rotation.set(e.rx, o.yaw ?? o.h ?? 0, 0); if (e.k === 'monster') o.t += dt; return e.t > 14 ? this.land(e, 6) : false;
  }
  stand(e) { const o = e.o; o.falls = false; if (e.sail) { this.g.scene.remove(e.sail); e.sail.geometry.dispose(); } o.root.rotation.set(0, o.yaw ?? o.h ?? 0, 0); if (e.ord) o.root.rotation.order = e.ord; if ('vy' in o) o.vy = 0; return true; }
  land(e, drop) {
    const g = this.g, o = e.o, p = o.pos, hard = Math.max(drop, (e.bump || 0) * 0.6); this.stand(e); if (!e.soft && !e.sail) { g.audio.sfx(hard > 8 ? 'splat' : 'land'); g.vfx.burst('dust', tv.set(p.x, p.y + 0.1, p.z), Math.min(26, 6 + hard)); if (hard > 9) g.shake = Math.max(g.shake || 0, clamp(0.5 - p.distanceTo(g.player.pos) / 90, 0, 0.4)); }
    if (e.k === 'monster') { o.stunT = Math.max(o.stunT || 0, 1.6); if (hard > 3) { const n = Math.round((hard - 2) * 2.6); o.hurt(n, e.who == null ? { from: tv2.set(p.x + 1, p.y, p.z), by: 'dragon', knock: 0.1 } : { from: tv2.set(p.x + 1, p.y, p.z), by: 'remote', who: e.who, knock: 0.1 }); if (!o.alive && e.who == null) this.fell(o.name, drop); } }
    else if (e.k === 'animal') { if (e.sail) { o.happyT = 3; o.cry(1.1); } else if (hard > 7 && !o.tame && !e.soft) g.animals.puff(o); else if (!e.soft) o.bonk(p); else o.happyT = 2; } else if (e.k === 'vox') { o.busy = false; if (!e.soft) g.combat.dizzy(o, hard > 6 ? 11 : 6, p); }
    else if (e.k === 'car') { o.onGround = true; o.speed = 0; o.vel.set(0, 0, 0); if (hard > 2.5 && !e.soft) { const last = o.hp - (hard - 2) * 4.5 <= 0, at = p.clone(); at.y += 0.6; g.audio.sfx('crash', 0.8); o.damage((hard - 2) * 4.5); if (last) g.combat.explode(at, 3, { war: true, dmg: 26, tnt: true, fire: true, fxScale: 1.4, by: 'dragon' }); } } return true;
  }
  fell(name, drop) { const g = this.g, me = g.dracS && g.dracS.me && g.dracS.me.war; if (drop < 8) return; const m = Math.round(drop), best = me ? me.drop || 0 : 0; if (me && m > best) me.drop = m; g.ui.trickName(`${m} metres!${me && best && m > best ? ' New record!' : ''}`); void name; }

  // ---------------------------------------------------------------- a dragon that fights beside you uses its claws as well
  wants(d, T) { const g = this.g; if (T.proxy || T.held || T.falls || !T.def || T.def.boss || T.def.dragon || T.radius > 1.5 || !T.alive || d.snatch || (d.snT || 0) > g.playTime || T.pos.distanceTo(d.pos) > 20 || !this.clear2(d, T.center(tv2), T.radius)) return false; d.snatch = { m: T, t: 0, k: 'down' }; d.snT = g.playTime + rand(11, 17); g.audio.sfx('whoosh', 0.9, d.pos); d.voice('attack'); return true; }
  snatching(d, dt) {
    const g = this.g, s = d.snatch, m = s.m; s.t += dt; d.air = true; const quit = () => { if (m.held === s.held) m.held = null; d.snatch = null; d.vy = 2; }; if ((!m.alive && s.k !== 'off') || s.t > 5) { quit(); return; } let dx, dy, dz, sp;
    if (s.k === 'down') { const c = m.center(tv2); dx = c.x - d.pos.x; dy = c.y + 0.4 - d.pos.y; dz = c.z - d.pos.z; sp = 21; if (Math.hypot(dx, dy, dz) < 1.7) { s.k = 'up'; s.t = 0; s.y = d.pos.y + rand(15, 21); s.held = m.held = { at: (v) => (d.snatch === s && s.k === 'up' ? clawAt(d, v) : null) }; g.audio.sfx('hit', 0.8, d.pos); g.audio.sfx('flap', 0.8, d.pos); } } else if (s.k === 'up') { dx = Math.sin(d.yaw) * 6; dz = Math.cos(d.yaw) * 6; dy = s.y - d.pos.y; sp = 13; if (dy < 1 || d.pos.y > H + 20) { s.k = 'off'; m.held = null; this.letFall('monster', m, V3(0, 0, 0), false); g.audio.sfx('swing', 0.8, d.pos); d.snatch = null; d.happyT = 1.5; return; } } else { quit(); return; }
    const l = Math.hypot(dx, dy, dz) || 1, vx = (dx / l) * sp, vy = (dy / l) * sp, vz = (dz / l) * sp; if (Math.hypot(dx, dz) > 0.4) d.yaw += angleDiff(d.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); d.pos.x = clamp(d.pos.x + vx * dt, 3, W - 3); d.pos.y += vy * dt; d.pos.z = clamp(d.pos.z + vz * dt, 3, D - 3); d.vy = vy; d.speed = Math.hypot(vx, vz); d.pitch = damp(d.pitch, clamp(vy * 0.045, -0.8, 0.6), 6, dt); d.roll = damp(d.roll, 0, 5, dt); d.root.rotation.set(-d.pitch, d.yaw, d.roll); d.grip = 1; d.animate(dt);
  }

  // ---------------------------------------------------------------- monsters in somebody's claws or on their way down (called by the monster manager instead of their own update)
  mon(m, dt) { const h = m.held; if (h) { const a = h.at(tv3); if (!a) { m.held = null; if (!m.falls && !m.proxy) this.letFall('monster', m, V3(0, 0, 0), false, h.who ?? null); return; } m.t += dt; m.pos.set(a.x, a.y - m.height * 0.86, a.z); if (m.root.rotation.order !== 'YXZ') m.root.rotation.order = 'YXZ'; m.root.rotation.set(Math.sin(m.t * 9) * 0.22, m.yaw, Math.sin(m.t * 12) * 0.3); for (const k in m.parts) if (/^(leg|arm)/.test(k)) m.parts[k].rotation.x = Math.sin(m.t * 14 + k.length + (k.endsWith('L') ? 1.6 : 0)) * 0.9; const u = m.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); if (m.fade < 1) m.fade = 1; } }
  net(id, d) {
    if (d.k !== 'c') return false; const g = this.g, net = g.net; if (!net || !net.isHost) return true; const m = g.monsters.list.find((q) => q.nid === d.i); if (!m || !m.alive || m.leaving) return true; const r = net.remotes.get(id); if (!r) return true;
    if (d.a === 'g' && !m.held && !m.falls && !m.def.boss) m.held = { who: id, at: (v) => (r.has && r.mount && r.ride === 'dragon' ? clawAt(r.mount, v) : null) }; else if (d.a === 'r' && m.held && Array.isArray(d.v)) { m.held = null; const v = d.v.slice(0, 3).map((x) => clamp(+x || 0, -60, 60)); if (Array.isArray(d.p) && Math.hypot(+d.p[0] - m.pos.x, +d.p[2] - m.pos.z) < 14) m.pos.set(+d.p[0], clamp(+d.p[1] || 0, 1, H + 60), +d.p[2]); this.letFall('monster', m, V3(...v), false, id); } return true;
  }
  // three bright marks across the picture where the claws went through
  arcs(c, d) { const g = this.g, col = d.power && d.power.rgb2 ? d.power.rgb2 : [2.6, 2, 1], rx = -Math.cos(d.h), rz = Math.sin(d.h); for (let k = -1; k <= 1; k++) for (let i = 0; i < 15; i++) { const u = i / 14 - 0.5, x = u * 2.6 + k * 0.62, y = -u * 2.9 + (0.25 - u * u) * 1.2; g.vfx.glow.add(c.x + rx * x, c.y + y, c.z + rz * x, rx * 1.2, -1.6, rz * 1.2, 0.2 + i * 0.012, 0.16 + (0.25 - u * u) * 0.8, 1.6 + col[0] * 0.5, 1.6 + col[1] * 0.5, 1.5 + col[2] * 0.5, 0, 1.5); } g.vfx.burst('spark', c, 10, { color: [2, 1.6, 1] }); if (g.lights) g.lights.flash(c.x, c.y, c.z, 0xffe0a0, 4, 9, 0.12); }

  update(dt) {
    const g = this.g; if (this.cool > 0) this.cool -= dt; this.strike = Math.max(0, (this.strike || 0) - dt * 2.2); for (let i = this.air.length - 1; i >= 0; i--) if (this.fly(this.air[i], dt)) this.air.splice(i, 1);
    const d = g.riding && g.riding.type === 'dragon' ? g.riding : null, h = this.hold; if (h && (d !== h.d || g.state !== 'play')) { if (d !== h.d) { this.release(h.d, h.d.alt < 5); return; } }
    if (d) d.grip = damp(d.grip || 0, h ? 1 : this.strike > 0.2 ? 0.8 : 0, h || this.strike ? 12 : 6, dt);
    if (h && d) {
      h.t += dt; const a = this.at(d, tv2), o = h.o; if (h.k === 'chunk') { if (h.tree) { h.m.position.set(a.x, a.y - 0.35, a.z); h.m.rotation.set(-Math.PI / 2 - d.pitch, d.h, Math.sin(h.t * 3) * 0.06); } else { h.m.position.set(a.x, a.y - h.top + 0.3, a.z); h.m.rotation.set(-d.pitch * 0.5, d.h - h.yaw, Math.sin(h.t * 4) * 0.05); } if (Math.random() < dt * 5) g.war.rubble.add(a.x + rand(-1, 1), a.y - 1.6, a.z + rand(-1, 1), d.vel.x * 0.6, 0, d.vel.z * 0.6, 0.16, h.C[0][3], {}); }
      else if (h.k === 'person') { if (!g.people.has(o)) this.hold = null; h.cry -= dt; if (h.cry <= 0) { h.cry = rand(4, 7); g.people.say(o, FLIGHT, 4); } } else if (h.k === 'monster') { if (!o.alive) { this.hold = null; o.held = null; } } else { const sw = Math.sin(h.t * (h.k === 'car' ? 2.4 : 9)); o.pos.set(a.x, a.y - (h.k === 'car' ? h.h : (o.height || 1) * 0.95), a.z); if (o.root.rotation.order !== 'YXZ') o.root.rotation.order = 'YXZ'; if (h.k === 'car') { o.h = d.h; o.root.rotation.set(-d.pitch * 0.5 + sw * 0.05, d.h, sw * 0.05); } else { o.yaw = d.h; o.root.rotation.set(sw * 0.16, d.h, Math.sin(h.t * 7) * 0.2); for (const k in o.parts || {}) if (/^leg/.test(k)) o.parts[k].rotation.x = Math.sin(h.t * 13 + (k.endsWith('L') ? 1.6 : 0)) * 0.7; h.cry -= dt; if (h.cry <= 0 && o.cry) { h.cry = rand(2, 4); o.cry(1.15); } } }
      // keep it clear of the ground. Going down slowly sets it down
      const f = d.floorUnder(d.pos.x, d.pos.z), need = f + h.h + 0.15; if (f > 0 && d.pos.y < need && h.t > 0.5) { if (d.vy < 0.3 && d.vy > -11 && d.speed < 9 && h.k !== 'chunk') { this.release(d, true); return; } d.pos.y = Math.max(d.pos.y, damp(d.pos.y, need, 12, dt)); if (d.vy < 0) d.vy *= 0.6; d.onGround = false; }
    }
    // the marks around what it would take
    this.pickT -= dt; if (this.pickT <= 0) { this.pickT = 0.12; this.next = d && !h && !d.auto && !d.onGround && this.cool <= 0 && g.state === 'play' ? this.pick(d) : null; } const T = this.next, M = this.mark; if (T && d && !h && !d.auto) { const c = T.at(tv3); if (!c) { M.visible = false; return; } M.visible = true; M.position.copy(c); M.quaternion.copy(g.camera.quaternion); M.rotateZ(performance.now() * 0.0012); const s = Math.max(T.r * 1.35, c.distanceTo(g.camera.position) * 0.028); M.scale.setScalar(damp(M.scale.x, s, 14, dt)); M.material.color.setRGB(...(T.slash ? [3.2, 0.5, 0.3] : [3, 1.6, 0.4])); } else { M.visible = false; M.scale.setScalar(4); }
  }
}
