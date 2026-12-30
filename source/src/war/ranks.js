// The rank and file: how every single soldier on the battlefield walks, looks for somebody to fight, swings, blocks, falls over and gets up again.
// What the two armies are up to as a whole is decided in battle.js. Nobody bleeds: who has had enough is gone in a puff of smoke, and back tomorrow.
import * as THREE from 'three';
import { B, IS_SOLID } from '../blocks.js';
import { W, D, SEA } from '../world.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { Shape } from '../drac/kit.js';
import { Crowd } from './crowd.js';
import { KINDS, soldierGeo } from './soldiers.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), m4 = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, 'YXZ'), ts = new THREE.Vector3(), TAU = Math.PI * 2, HALF = Math.PI / 2;
let NID = 1;
export class Man {
  constructor(k, x, y, z, yaw = 0) {
    const K = KINDS[k]; this.man = true; this.k = k; this.K = K; this.side = K.side; this.id = NID++; this.pos = new THREE.Vector3(x, y, z); this.root = { position: this.pos, visible: true, scale: { y: 0.93 } }; this.name = this.short = K.name; this.v = new THREE.Vector3(); this.yaw = yaw; this.hp = K.hp; this.st = 'go'; this.t = 0; this.size = (K.size || 1) * rand(0.95, 1.04); this.seed = Math.random();
    this.sp = 0; this.ph = rand(0, 6); this.am = 0; this.sw = 0; this.hit = false; this.cd = rand(0.2, K.cd); this.up = 0; this.upk = 0; this.lean = 0; this.fl = 0; this.flk = 0; this.ch = 0; this.chk = 0; this.rx = 0; this.spin = 0; this.ak = 0; this.flash = 0; this.dying = false; this.tgt = null; this.hunters = 0; this.goal = null; this.face = null; this.think = rand(0, 0.5); this.kx = this.kz = 0; this.av = 0; this.ad = 1; this.fear = 0; this.h = 0; this.slow = 1; const b = rand(0.86, 1.08), c = rand(-0.03, 0.03); this.tint = [b + c, b, b - c];
  }
  // can something happen to him right now?
  open() { return !this.dying && (this.st === 'go' || this.st === 'down' || this.st === 'on' || (this.st === 'air' && this.t > 0.5)); }
  get alive() { return !this.dying && this.st !== 'dead' && this.st !== 'gone'; }
  center(o) { return o.set(this.pos.x, this.pos.y + 0.95 + this.h, this.pos.z); }
  get radius() { return this.K.ride ? 0.8 : 0.45; }
}

// ---------------------------------------------------------------- arrows: a whole flight of them at once, and those that are stuck in the ground
class Arrows {
  constructor(g, max) { this.g = g; this.max = max; this.L = []; const S = new Shape(); S.beam([0, 0, -0.42], [0, 0, 0.36], 0.026, 0.026, 0xb98a56); S.beam([0, 0, 0.36], [0, 0, 0.46], 0.05, 0.05, 0xc4ccd8); for (const a of [0, 1.05, 2.1]) S.quad([0, 0, -0.42], [0, 0, -0.24], [Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.28], [Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.44], 0xf4f0e6), S.quad([Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.44], [Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.28], [0, 0, -0.24], [0, 0, -0.42], 0xf4f0e6); this.m = new THREE.InstancedMesh(S.geo(), (Shape.mat = Shape.mat || new Shape().mesh().material), max); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.count = 0; this.m.frustumCulled = false; this.m.castShadow = false; g.scene.add(this.m); }
  // o: side, dmg, me (you shot it), land(arrow)
  shoot(from, to, o = {}) { const G = 15, d = Math.hypot(to.x - from.x, to.z - from.z), T = clamp(d / (o.fast || 26), 0.35, 2.6), v = [(to.x - from.x) / T, (to.y - from.y) / T + 0.5 * G * T, (to.z - from.z) / T]; if (this.L.length >= this.max) this.L.shift(); this.L.push({ p: from.clone(), v, t: 0, T, side: o.side, dmg: o.dmg || 4, stuck: 0, q: new THREE.Quaternion(), G, wait: o.wait || 0, on: null, tell: o.tell }); }
  update(dt, army) {
    const w = this.g.world; let n = 0; for (let i = this.L.length - 1; i >= 0; i--) { const a = this.L[i]; if (a.wait > 0) { a.wait -= dt; if (a.wait <= 0) army.twang(a.p); continue; } if (a.stuck > 0) { a.stuck -= dt; if (a.on) { if (!a.on.alive) { this.L.splice(i, 1); continue; } a.p.copy(a.on.pos); a.p.y += a.oy; } if (a.stuck <= 0) this.L.splice(i, 1); continue; } const y0 = a.p.y; a.t += dt; a.v[1] -= a.G * dt; a.p.x += a.v[0] * dt; a.p.y += a.v[1] * dt; a.p.z += a.v[2] * dt; tv.set(...a.v).normalize(); a.q.setFromUnitVectors(tv2.set(0, 0, 1), tv); const b = w.get(Math.floor(a.p.x), Math.floor(a.p.y), Math.floor(a.p.z)); if (b === B.WATER || a.p.y < 0) { this.L.splice(i, 1); continue; } if (IS_SOLID[b]) { a.p.addScaledVector(tv, -0.12); a.stuck = rand(7, 13); if (Math.random() < 0.25) army.sound('thunk', a.p, 0.3); continue; } if (a.t > a.T - 0.45 || y0 - a.p.y > 0.02) army.pierced(a); }
    for (const a of this.L) { if (a.wait > 0 || n >= this.max) continue; m4.compose(a.p, a.q, ts.setScalar(a.stuck > 0 && a.stuck < 0.6 ? a.stuck / 0.6 : 1)); this.m.setMatrixAt(n++, m4); } this.m.count = n; this.m.visible = n > 0; if (n) this.m.instanceMatrix.needsUpdate = true;
  }
  clear() { this.L = []; this.m.count = 0; this.m.visible = false; }
  dispose() { this.g.scene.remove(this.m); this.m.geometry.dispose(); this.m.dispose(); }
}

export class Ranks {
  constructor(g) { this.g = g; this.men = []; this.crowd = null; this.arrows = null; this.grid = new Map(); this.cells = []; this.sndT = {}; this.YOU = { you: true, alive: true, radius: 0.3, pos: g.player.pos, hunters: 0, K: { shield: 0 } }; this.luck = [1, 1, 1]; this.foes = [[], [], []]; }
  // the models are only made when they are needed for the first time
  raise(kinds, max) { const g = this.g; if (!this.crowd) { this.crowd = new Crowd(g); this.arrows = new Arrows(g, g.war.small ? 70 : 150); } const Q = g.settings.quality, near = g.war.small || Q === 'low' ? 0 : 1; for (const [k, n] of kinds) if (!this.crowd.has(k)) this.crowd.kind(k, () => soldierGeo(k, true), Math.ceil(n * (KINDS[k].boss ? 1 : 1.5)) + 2, near || KINDS[k].boss ? () => soldierGeo(k, false) : null, KINDS[k].boss ? 1 : Math.min(8, n + 1)); }
  add(k, x, z, yaw = 0, y = null) { const w = this.g.world, m = new Man(k, x, y ?? Math.max(1, w.floorBelow(x, 95, z, 95)), z, yaw); this.men.push(m); return m; }
  *live() { for (const m of this.men) if (m.open()) yield m; }
  // sounds of a crowd: never more than so many a second, and quieter further away
  sound(k, p, v = 1, gap = 0.09, far = 46) { const g = this.g, t = g.playTime, d = Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z); if (d > far || t < (this.sndT[k] || 0)) return; this.sndT[k] = t + gap * rand(0.7, 1.5); g.audio.near(k, p, v, rand(0.86, 1.12), far + 6); }
  twang(p) { this.sound('bowshot', p, 0.5, 0.05); }

  // ---------------------------------------------------------------- one step for everybody
  tick(dt) {
    const g = this.g, G = this.grid; for (const c of this.cells) c.length = 0; for (const f of this.foes) f.length = 0; this.YOU.hunters = 0; for (const Y of this.players ? this.players() : []) Y.hunters = 0; for (const m of this.men) m.hunters = 0; for (const m of this.men) { if (m.tgt && m.st === 'go') m.tgt.hunters++; if (!m.alive) continue; if (m.st === 'go' || m.st === 'down') { this.foes[m.side].push(m); const k = (Math.floor(m.pos.x / 2) + 400) * 1024 + Math.floor(m.pos.z / 2) + 400; let c = G.get(k); if (!c) { c = []; G.set(k, c); this.cells.push(c); } c.push(m); } }
    if (this.cells.length > 900) { G.clear(); this.cells = []; } for (let i = this.men.length - 1; i >= 0; i--) { const m = this.men[i]; this.one(m, dt); if (m.st === 'gone') { this.men.splice(i, 1); if (m.after) m.after(m); } } if (this.arrows) this.arrows.update(dt, this); void g;
  }
  one(m, dt) {
    const g = this.g, w = g.world; m.t += dt; if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 4); let air = 0, lie = 0; switch (m.st) {
      case 'go': this.act(m, dt); break;
      case 'on': { const c = m.at && m.at(tv); if (!c) { m.st = 'air'; m.dying = true; m.v.set(rand(-3, 3), 3, rand(-3, 3)); m.spin = rand(-5, 5); break; } m.pos.copy(c); if (m.body) m.yaw = m.body(); if (m.sw > 0) { m.sw += dt / 0.7; if (m.sw >= 1) m.sw = 0; } m.am = 0; break; }
      case 'held': { const c = m.at && m.at(tv); air = 1; if (!c) { this.drop(m, m.v.set(0, 0, 0)); break; } m.v.copy(c).sub(m.pos).divideScalar(Math.max(dt, 0.004)); m.pos.set(c.x, c.y - 1.15, c.z); m.rx = damp(m.rx, 0.35, 5, dt); break; }
      case 'air': { air = 1; m.v.y -= 21 * dt; const nx = m.pos.x + m.v.x * dt, nz = m.pos.z + m.v.z * dt, by = Math.floor(m.pos.y + 0.7); if (IS_SOLID[w.get(Math.floor(nx), by, Math.floor(nz))]) { m.v.x *= -0.35; m.v.z *= -0.35; } else { m.pos.x = clamp(nx, 3, W - 3); m.pos.z = clamp(nz, 3, D - 3); } m.pos.y += m.v.y * dt; m.rx += m.spin * dt; if (m.v.y < 0) { const f = w.floorBelow(m.pos.x, m.pos.y + 0.9, m.pos.z, 24), wet = w.get(Math.floor(m.pos.x), SEA, Math.floor(m.pos.z)) === B.WATER && m.pos.y < SEA + 1; if (wet && f < SEA + 0.6) { g.vfx.burst('splash', tv.set(m.pos.x, SEA + 1, m.pos.z), 12); this.sound('splash', m.pos, 0.8); m.pos.y = SEA + 0.2; m.spin = 0; if (!m.dying && m.K.wing) { m.st = 'go'; m.mode = 'up'; m.h = 0.6; m.mt = 1.6; m.tt = 3; m.tgt = null; break; } if (!m.dying && m.K.boss) { const q = this.home(m.side); m.pos.set(q.x, w.floorBelow(q.x, 90, q.z, 90), q.z); m.st = 'down'; m.t = 0; m.v.set(0, 0, 0); break; } /* (the Count flies up again, a captain swims back to his camp; everybody else is out) */ if (!m.dying) this.lose(m, m.by || (m.dropped ? 'player' : null)); m.st = 'dead'; m.t = 2.4; break; } if (f > 0 && m.pos.y <= f) { m.pos.y = f; if (m.v.y < -15 && !m.dying) this.lose(m, m.by || (m.dropped ? 'player' : null)); if (m.v.y < -9) { g.vfx.burst('dust', m.pos, 6); this.sound('thunk', m.pos, 0.7); m.v.y *= -0.28; m.v.x *= 0.45; m.v.z *= 0.45; m.spin *= 0.5; m.pos.y += 0.05; } else { m.st = m.dying ? 'dead' : 'down'; m.t = 0; m.v.set(0, 0, 0); m.spin = 0; this.sound('land', m.pos, 0.35); } } } if (m.pos.y < 0) m.st = 'gone'; break; }
      case 'down': lie = 1; if (m.t > 0.9 + m.seed * 0.6) { m.st = 'go'; m.t = 0; m.cd = Math.max(m.cd, 0.5); } break;
      case 'dead': lie = 1; if (m.t > (m.linger || 2.8)) { m.st = 'gone'; if (this.seen(m)) { const c = m.K.side === 2 ? [0.4, 0.3, 0.5] : [0.92, 0.9, 0.86]; g.vfx.burst('smoke', tv.set(m.pos.x, m.pos.y + 0.4, m.pos.z), g.war.small ? 5 : 9, { color: c }); this.sound('poof', m.pos, 0.5); if (m.K.wing && g.drac) g.drac.bats.burst(tv.set(m.pos.x, m.pos.y + 0.8, m.pos.z), 5); } } break;
    }
    if (m.st !== 'go') { m.sp = 0; if (m.st !== 'on') m.sw = 0; } this.pose(m, dt, air, lie);
  }
  // air: flying through it, lie: flat on the ground
  pose(m, dt, air, lie) {
    m.ak = damp(m.ak, air, air ? 20 : 9, dt); m.fl = damp(m.fl, air && !m.K.wing ? 1 : 0, 10, dt); if (!air) { if (m.rx > Math.PI || m.rx < -Math.PI) m.rx = Math.atan2(Math.sin(m.rx), Math.cos(m.rx)); m.rx = damp(m.rx, lie ? (m.rx > 0.3 ? HALF : -HALF) : 0, lie ? 11 : 6, dt); }
    m.am = damp(m.am, m.st === 'go' ? clamp(m.sp / (m.K.ride ? 6 : 3.4), 0, 1.15) : 0, 10, dt); m.upk = damp(m.upk, m.up, 8, dt); m.chk = damp(m.chk, m.ch, 7, dt); m.ph = (m.ph + dt * (m.K.ride ? 5 + m.sp * 0.75 : m.K.wing ? 5.5 : 3.6 + m.sp * 1.7)) % TAU; if (m.K.wing) m.am = Math.max(m.am, m.h > 0.5 ? 1 : 0.12);
  }
  seen(m) { return m.pos.distanceTo(this.g.camera.position) < 70; }

  // ---------------------------------------------------------------- walking: round each other, up the steps, not into the river
  go(m, gx, gz, sp, dt, face = null) {
    const w = this.g.world, p = m.pos, dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz); let vx = 0, vz = 0; if (d > 0.12) { const s = Math.min(sp, d * 2.6) * m.slow; vx = (dx / d) * s; vz = (dz / d) * s; } if (m.av > 0) { m.av -= dt; const c = Math.cos(1.15 * m.ad), s = Math.sin(1.15 * m.ad), x = vx * c - vz * s; vz = vx * s + vz * c; vx = x; }
    const cx = Math.floor(p.x / 2) + 400, cz = Math.floor(p.z / 2) + 400, R = m.K.ride ? 1.7 : 1.02; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = this.grid.get((cx + i) * 1024 + cz + j); if (!c) continue; for (const o of c) { if (o === m) continue; const ex = p.x - o.pos.x, ez = p.z - o.pos.z, q = ex * ex + ez * ez, r = o.K.ride ? Math.max(R, 1.5) : R; if (q > r * r) continue; const l = Math.sqrt(q) || 0.01, k = (1 - l / r) * 4.2; vx += (ex / l) * k; vz += (ez / l) * k; } } // (a little room for everybody)
    for (const E of this.big || []) { const ex = p.x - E.pos.x, ez = p.z - E.pos.z, q = Math.hypot(ex, ez); if (q < 2.5) { const k = (1 - q / 2.5) * 7; vx += (ex / (q || 1)) * k; vz += (ez / (q || 1)) * k; } }
    if (m.K.wing && m.h > 1.2) { /* in the air there is nothing in the way */ const v = Math.hypot(vx, vz); m.sp = damp(m.sp, v, 5, dt); p.x = clamp(p.x + vx * dt, 5, W - 5); p.z = clamp(p.z + vz * dt, 5, D - 5); const f = Math.max(SEA + 1, w.floorBelow(p.x, 95, p.z, 95)); p.y = damp(p.y, Math.min(f, p.y + 9), 5, dt); const want = face !== null ? face : v > 0.4 ? Math.atan2(vx, vz) : null; if (want !== null) m.yaw += angleDiff(m.yaw, want) * Math.min(1, dt * 5); return d; }
    vx += m.kx; vz += m.kz; m.kx = damp(m.kx, 0, 6, dt); m.kz = damp(m.kz, 0, 6, dt); const v = Math.hypot(vx, vz); m.sp = damp(m.sp, v, 9, dt); if (v > 0.05) {
      const tryTo = (x, z) => { if (x < 4 || z < 4 || x > W - 4 || z > D - 4) return -1; const f = w.floorBelow(x, p.y + 1.35, z, 10); if (f < 0) return -1; const up = f - p.y; if (up > 1.1 && (up > 2.2 || IS_SOLID[w.get(Math.floor(x), f, Math.floor(z))] || IS_SOLID[w.get(Math.floor(x), f + 1, Math.floor(z))])) return -1; if (up < -5 && !m.brave) return -1; if (f < SEA + 0.5 && w.get(Math.floor(x), SEA, Math.floor(z)) === B.WATER && !m.wade) return -1; return f; };
      let nx = p.x + vx * dt, nz = p.z + vz * dt, f = tryTo(p.x + (vx / v) * (0.3 + v * dt), p.z + (vz / v) * (0.3 + v * dt)); if (f < 0) { const fx = tryTo(p.x + Math.sign(vx) * 0.35, p.z), fz = tryTo(p.x, p.z + Math.sign(vz) * 0.35); if (fx >= 0 && Math.abs(vx) > 0.3) { nz = p.z; f = fx; } else if (fz >= 0 && Math.abs(vz) > 0.3) { nx = p.x; f = fz; } else { nx = p.x; nz = p.z; f = w.floorBelow(p.x, p.y + 0.9, p.z, 10); } if (m.av <= 0) { m.av = rand(0.5, 1.1); m.ad = m.seed > 0.5 ? 1 : -1; m.seed = Math.random(); } } p.x = nx; p.z = nz; const up = f - p.y; if (up > 1.1) m.sp *= 0.5; if (up > -0.7) { p.y = damp(p.y, f, up > 1.1 ? 7 : 15, dt); m.v.y = 0; } else { m.v.y -= 21 * dt; p.y = Math.max(f, p.y + m.v.y * dt); }
    } else { const f = w.floorBelow(p.x, p.y + 0.9, p.z, 12); if (f > 0) { if (f - p.y > -0.7) { p.y = damp(p.y, f, 12, dt); m.v.y = 0; } else { m.v.y -= 21 * dt; p.y = Math.max(f, p.y + m.v.y * dt); } } }
    const want = face !== null ? face : v > 0.4 ? Math.atan2(vx, vz) : null; if (want !== null) m.yaw += angleDiff(m.yaw, want) * Math.min(1, dt * (m.K.ride ? 5 : 9)); return d;
  }

  way(m, x, z) { tw[0] = x; tw[1] = z; return tw; } // (round walls and through gates: battle.js knows where they are)

  // ---------------------------------------------------------------- fighting: man against man, man against you
  // everybody m may fight. war(a, b): are these two at war right now?
  choose(m, range) {
    const g = this.g, p = m.pos; let best = null, bs = range; for (let s = 0; s < 3; s++) { if (!this.war(m.side, s)) continue; for (const o of this.foes[s]) { const dx = o.pos.x - p.x, dz = o.pos.z - p.z, q = dx * dx + dz * dz; if (q > range * range || Math.abs(o.pos.y - p.y) > 4) continue; let d = Math.sqrt(q) + (o === m.tgt ? -1.6 : Math.max(0, o.hunters - (m.K.ride ? 0 : 0)) * 2.4) + (o.h > 1.5 && !m.K.far ? 6 : 0); if (o.K.ride && m.k.endsWith('spear')) d -= 3; if (d < bs) { bs = d; best = o; } } }
    for (const E of this.big || []) if (E.alive && this.war(m.side, E.side)) { const d = Math.hypot(E.pos.x - p.x, E.pos.z - p.z) - 1.4 + (E.hunters || 0) * 0.8; if (d < bs) { bs = d; best = E; } }
    for (const Y of this.players ? this.players() : []) if (this.war(m.side, Y.side)) { const d = Math.hypot(Y.pos.x - p.x, Y.pos.z - p.z); if (d < 11 && Math.abs(Y.pos.y - p.y) < 3.2 && (Y.hunters < 3 || m.tgt === Y) && d - 1.5 < bs) { bs = d; best = Y; } }
    if (this.mine !== null && this.war(m.side, this.mine) && g.state === 'play' && !g.settings.peaceful && !(g.health.down > 0)) { const P = g.player.pos, d = Math.hypot(P.x - p.x, P.z - p.z), most = g.war.small ? 2 : 3; if (d < 11 && Math.abs(P.y - p.y) < 3.2 && (this.YOU.hunters < most || m.tgt === this.YOU) && d - 1.5 < bs) { bs = d; best = this.YOU; } } return best;
  }
  ok(T, m, range) { return T.alive && (T.remote ? T.remote.has && this.war(m.side, T.side) : T.you ? this.mine !== null && this.war(m.side, this.mine) && this.g.state === 'play' : T.st === undefined || T.st === 'go' || T.st === 'down') && Math.hypot(T.pos.x - m.pos.x, T.pos.z - m.pos.z) < range + 6; }
  act(m, dt) {
    const K = m.K, p = m.pos; if (m.cd > 0) m.cd -= dt; if (m.sw > 0) { m.sw += dt / (K.ride ? 0.5 : K.boss ? 0.62 : 0.68); if (!m.hit && m.sw > 0.42) { m.hit = true; this.strike(m); } if (m.sw >= 1) m.sw = 0; }
    if (m.fear > 0) { m.fear -= dt; m.tgt = null; m.up = 0; const dx = p.x - m.fx, dz = p.z - m.fz, l = Math.hypot(dx, dz) || 1; this.go(m, p.x + (dx / l) * 5, p.z + (dz / l) * 5, K.sp * 1.45, dt); return; }
    if (m.own) { m.own.call(this, m, dt); return; } this.brawl(m, dt); }
  brawl(m, dt) {
    const K = m.K, p = m.pos, R = m.range ?? 13; m.think -= dt; if (m.think <= 0) { m.think = rand(0.35, 0.7); m.tgt = this.fighting && !K.far && !K.keep && !K.crew ? this.choose(m, R) : null; } const T = m.tgt; if (T && !this.ok(T, m, R)) m.tgt = null;
    if (m.tgt) { const dx = T.pos.x - p.x, dz = T.pos.z - p.z, d = Math.hypot(dx, dz), r = K.reach * 0.82 + (T.radius || 0.4) * 0.6, a = Math.atan2(dx, dz); m.up = m.sw > 0 ? 0 : K.style === 0 ? (d < 5 ? 1 : 0.3) : K.style === 1 ? 1 : 0; if (d < r) { if (m.cd <= 0 && m.sw <= 0) { m.sw = 0.01; m.hit = false; m.cd = K.cd * rand(0.8, 1.35); this.sound('swing', p, 0.25, 0.14); } const s = m.seed > 0.5 ? 1 : -1, k = d < r * 0.6 ? -1.2 : 0.35; this.go(m, p.x + (dx / (d || 1)) * k + (dz / (d || 1)) * s * 0.7, p.z + (dz / (d || 1)) * k - (dx / (d || 1)) * s * 0.7, 1.1, dt, a); } else { const q = this.way(m, T.pos.x, T.pos.z); this.go(m, q[0], q[1], K.sp * (d > 4 ? 1.3 : 1.05), dt); } return; }
    m.up = m.ready || 0; const G = m.goal; if (G) { const q = this.way(m, G.x, G.z), d = this.go(m, q[0], q[1], K.sp * (G.run || 1), dt, null); if (d < 0.8 && G.face !== undefined) m.yaw += angleDiff(m.yaw, G.face) * Math.min(1, dt * 6); } else this.go(m, p.x, p.z, 0, dt);
  }
  strike(m) {
    const T = m.tgt, K = m.K, g = this.g; if (!T || !T.alive) return; const dx = T.pos.x - m.pos.x, dz = T.pos.z - m.pos.z, d = Math.hypot(dx, dz) || 1; if (d > K.reach + 0.8 + (T.radius || 0.4)) return;
    if (T.remote) { if (this.far1) this.far1(T.remote.id, K.dmg, m.pos); this.sound('swing', m.pos, 0.5, 0.1); return; } if (T.you) { if (g.riding) { if (!g.riding.isRide && g.riding.hurt) g.riding.hurt(K.dmg * 1.6, { from: m.pos }); this.sound('clang', m.pos, 0.6, 0.12); } else if (!g.settings.peaceful) g.health.damage(K.dmg, { from: m.pos.clone(), kind: 'hit' }); return; } if (T.beast) { T.hurt(K.dmg * rand(0.8, 1.6), { from: m.pos, by: 'man', side: m.side }); return; }
    if (Math.random() < T.K.shield * (T.st === 'down' ? 0.4 : 1)) { this.clash(T, m); return; } if (Math.random() > 0.62) { this.sound('clang', T.pos, 0.35, 0.12); T.kx += (dx / d) * 1.2; T.kz += (dz / d) * 1.2; return; } this.wound(T, rand(0.8, 2.3) * this.luck[m.side] * (K.boss ? 3.2 : 1), dx / d, dz / d, K.ride ? 7 : K.boss ? 8 : 2.6, m);
  }
  // steel on steel
  clash(T, m) { const g = this.g; T.up = 1; T.upk = Math.max(T.upk, 0.7); if (this.seen(T)) { tv.set((T.pos.x + m.pos.x) / 2, T.pos.y + 1.05, (T.pos.z + m.pos.z) / 2); if (Math.random() < 0.7) g.vfx.burst('spark', tv, 3, { speed: 0.6 }); } this.sound('clang', T.pos, 0.75, 0.08); T.kx += (T.pos.x - m.pos.x) * 0.9; T.kz += (T.pos.z - m.pos.z) * 0.9; }
  wound(T, n, dx, dz, k, by) { T.hp -= n; T.flash = Math.min(1, 0.4 + n * 0.12); this.sound('hit', T.pos, 0.4, 0.1); if (T.hp <= 0) { T.dying = true; T.st = 'air'; T.t = 0; T.v.set(dx * k, 2.2 + k * 0.35, dz * k); T.spin = -rand(1.5, 4); T.yaw = Math.atan2(-dx, -dz); this.gone(T, by); } else if (k > 6) this.hurl(T, dx * k * 0.6, 4 + k * 0.3, dz * k * 0.6); else { T.kx += dx * k; T.kz += dz * k; } }
  hurl(m, vx, vy, vz) { if (m.st === 'on') return; if (m.h) { m.pos.y += m.h; m.h = 0; } m.st = 'air'; m.t = 0; m.v.set(vx, vy, vz); m.spin = rand(3, 7) * (Math.random() < 0.5 ? -1 : 1); m.sw = 0; m.yaw = Math.atan2(-vx, -vz); }
  // one more down. by: a soldier, 'player', or nobody
  gone(m, by) { this.fallen(m, by); if (this.seen(m)) this.sound('yelp', m.pos, m.K.side === 2 ? 0.4 : 0.55, 0.22); }
  lose(m, by) { if (m.dying) return; m.dying = true; m.hp = 0; this.gone(m, by); }
  drop(m, v) { m.st = 'air'; m.t = 0.6; m.v.copy(v); m.spin = rand(-3, 3); m.dropped = true; m.at = null; }
  fright(p, r, side) { for (const m of this.men) if (m.st === 'go' && (side === undefined || side === null || this.war(side, m.side)) && !m.K.boss) { const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z); if (d < r) { m.fear = rand(2.4, 4) * (1.2 - d / r); m.fx = p.x; m.fz = p.z; } } }
  // an arrow comes down: is anybody standing there?
  pierced(a) {
    const g = this.g, p = a.p, k = (Math.floor(p.x / 2) + 400), l = Math.floor(p.z / 2) + 400; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = this.grid.get((k + i) * 1024 + l + j); if (!c) continue; for (const m of c) { if (!this.war(a.side, m.side) || !m.open()) continue; const y = p.y - m.pos.y - m.h; if (y < 0 || y > (m.K.ride ? 2.5 : 1.8) || Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > m.radius + 0.12) continue; if (Math.random() < 0.3 + m.K.shield * 0.8) { this.sound('ping', p, 0.4, 0.1); a.stuck = 3; a.on = m; a.oy = clamp(y, 0.5, 1.3); return; } a.stuck = 0.01; this.wound(m, a.dmg * rand(0.7, 1.4), a.v[0] / 26, a.v[2] / 26, 2.4, a.by || null); return; } }
    if (this.mine !== null && this.war(a.side, this.mine) && g.state === 'play' && !g.settings.peaceful) { const P = g.player.pos, R = g.riding; if (Math.hypot(P.x - p.x, P.z - p.z) < (R ? 1.4 : 0.5) && p.y > P.y - 0.3 && p.y < P.y + 1.9) { a.stuck = 0.01; if (R) { if (R.hurt && !R.isRide) R.hurt(1.5, { from: p }); this.sound('ping', p, 0.6, 0.1); } else g.health.damage(1, { from: tv.copy(p).addScaledVector(tv2.set(...a.v), -0.1).clone(), kind: 'hit' }); } }
    for (const E of this.big || []) if (E.alive && this.war(a.side, E.side) && E.hitTest(p, 0.1)) { a.stuck = 0.01; E.hurt(a.dmg * 0.35, { by: 'man', side: a.side }); return; }
  }

  // ---------------------------------------------------------------- on the screen
  draw(dt) {
    const C = this.crowd, g = this.g; if (!C) return; C.uT.value = (C.uT.value + dt) % 2000; C.shadows = g.settings.quality !== 'low' && !g.war.small; const Q = g.settings.quality; C.begin(g.camera, Q === 'ultra' ? 17 : Q === 'high' ? 14 : 9);
    for (const m of this.men) { if (m.st === 'gone' || m.hide) continue; const s = Math.abs(Math.sin(m.rx)), up = 0.9 * m.ak; te.set(m.rx, m.yaw, 0); tq.setFromEuler(te); tv.set(0, up, 0).applyQuaternion(tq); tv2.set(m.pos.x - tv.x, m.pos.y + up - tv.y + m.h + s * 0.16 * (1 - m.ak), m.pos.z - tv.z); m4.compose(tv2, tq, ts.setScalar(m.size)); const f = 1 + m.flash * 1.4; ta[0] = m.ph; ta[1] = m.am; ta[2] = m.sw; ta[3] = m.upk; tb[0] = m.lean; tb[1] = m.fl; tb[2] = m.chk; tb[3] = m.seed0 ?? (m.seed0 = m.seed); tc[0] = m.tint[0] * f; tc[1] = m.tint[1] * (1 + m.flash * 0.5); tc[2] = m.tint[2] * (1 + m.flash * 0.5); C.add(m.k, m4, ta, tb, tc, m.K.ride ? 1.8 : 1.2); }
    C.end();
  }
  clearMen() { this.men = []; if (this.arrows) this.arrows.clear(); if (this.crowd) this.crowd.hide(); }
  dispose() { this.clearMen(); if (this.crowd) this.crowd.dispose(); if (this.arrows) this.arrows.dispose(); this.crowd = this.arrows = null; }
}
const tw = [0, 0], ta = [0, 0, 0, 0], tb = [0, 0, 0, 0], tc = [1, 1, 1];
