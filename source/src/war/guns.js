// Everything that flies out of a barrel: cannonballs, tank shells, missiles, machine gun bullets and thrown boulders. One set of rules for all of
// them: how they fly, what they can hit (monsters, people, vehicles, whatever else says it can be hit, see War.targets) and what they do to it.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { B, IS_SOLID, isLeaves } from '../blocks.js';
import { W, D, H, SEA } from '../world.js';
import { clamp, damp, rand } from '../util.js';
import { SMOKE, WHITE, DARK } from './boomfx.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3(), Z1 = new THREE.Vector3(0, 0, 1);
const r2 = (v) => Math.round(v * 100) / 100;
// grav: how much it falls. r: how big the bang is. dmg: what a direct hit does
export const SHOTS = {
  ball: { grav: 13, r: 4.1, dmg: 46, life: 12, size: 0.34, trail: 0.03, smoke: SMOKE, fx: 1.75 },
  fireball: { grav: 13, r: 3.2, dmg: 34, life: 12, size: 0.32, trail: 0.022, smoke: DARK, fx: 1.5, fire: true, hot: 0.9 },
  shell: { grav: 5, r: 3.5, dmg: 40, life: 6, size: 0.16, trail: 0.02, smoke: WHITE, fx: 1.5 },
  missile: { grav: 0, r: 3.1, dmg: 34, life: 5, size: 0.2, trail: 0.018, smoke: WHITE, fx: 1.35, hot: 0.5, home: 2.6 },
  slug: { grav: 6, r: 2.3, dmg: 26, life: 4, size: 0.12, trail: 0.03, smoke: SMOKE, fx: 0.95 },
  boulder: { grav: 15, r: 4.4, dmg: 50, life: 12, size: 0.7, trail: 0.09, smoke: SMOKE, fx: 1.7, spin: 4 },
  stone: { grav: 12, r: 5.2, dmg: 74, life: 12, size: 0.62, trail: 0.035, smoke: SMOKE, fx: 2.2, spin: 3 },
  batball: { grav: 0, r: 1.7, dmg: 14, life: 3.4, size: 0.2, trail: 0.05, smoke: [0.24, 0.14, 0.34], fx: 0.6, hot: 0.2, soft: true },
  bullet: { grav: 0, r: 0, dmg: 4, life: 1.6, size: 0, trail: 0 },
  runeball: { grav: 13, r: 4.6, dmg: 60, life: 12, size: 0.34, trail: 0.022, smoke: [0.35, 0.75, 0.95], fx: 1.7, hot: 0.3 }, frostball: { grav: 7, r: 1.8, dmg: 20, life: 7, size: 0.4, trail: 0.03, smoke: [0.75, 0.9, 1], fx: 0.6 }, // runes from your best cannons, and what the sea serpent spits
  firespit: { grav: 0, r: 2.1, dmg: 17, life: 3.4, size: 0.34, trail: 0.03, smoke: DARK, fx: 0.9, hot: 1 }, // what a wild dragon spits
};
const MAKE = {
  stone: (S) => { S.ball(0, 0, 0, 0.56, 0x8f8b84, 0, 1, 10); for (const [x, y, z] of [[0.3, 0.36, 0.2], [-0.35, -0.2, 0.32], [0.1, -0.42, -0.3]]) S.ball(x, y, z, 0.16, 0x7a766f, 0, 1, 6); }, batball: (S) => { S.ball(0, 0, 0, 0.17, 0x2a2036, 0.2, 1, 8); for (const s of [-1, 1]) { S.tri([s * 0.1, 0.02, 0.05], [s * 0.62, 0.2, -0.1], [s * 0.2, -0.04, -0.22], 0x4a2a5e, 0.3); S.tri([s * 0.2, -0.04, -0.22], [s * 0.62, 0.2, -0.1], [s * 0.1, 0.02, 0.05], 0x4a2a5e, 0.3); S.ball(s * 0.07, 0.05, 0.14, 0.04, 0xff3a2a, 3, 1, 5); } },
  ball: (S) => S.ball(0, 0, 0, 0.34, 0x2c2e36, 0, 1, 12), fireball: (S) => { S.ball(0, 0, 0, 0.3, 0x4a2a1c, 0.2, 1, 10); S.ball(0, 0, 0, 0.36, 0xff8a2a, 2.4, 0.92, 8); },
  shell: (S) => { S.pole([0, 0, -0.34], [0, 0, 0.16], 0.13, 0xc9a24a, { sides: 8, g: 0.4 }); S.tube([[0, 0, 0.16], [0, 0, 0.3], [0, 0, 0.46]], (k) => 0.13 * (1 - k * k), 0xff9a4a, { sides: 8, g: 1.6 }); },
  runeball: (S) => { S.ball(0, 0, 0, 0.34, 0x24465a, 0.2, 1, 14); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; S.ball(Math.sin(a) * 0.31, Math.cos(a * 2) * 0.12, Math.cos(a) * 0.31, 0.075, 0x5ff0ff, 3, 1, 6); } },
  frostball: (S) => { S.ball(0, 0, 0, 0.4, 0xbfe8ff, 0.7, 1, 12); for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 1 - (i / 6) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)); S.ball(Math.sin(a) * r * 0.38, y * 0.38, Math.cos(a) * r * 0.38, 0.13, 0xffffff, 0.8, 1, 5); } },
  firespit: (S) => { S.ball(0, 0, 0, 0.42, 0xffa040, 2.6, 1, 10); S.ball(0, 0, 0.12, 0.26, 0xfff0b0, 3.4, 1, 8); },
  missile: (S) => { S.pole([0, 0, -0.55], [0, 0, 0.45], 0.1, 0xeef1f6, { sides: 8 }); S.tube([[0, 0, 0.45], [0, 0, 0.6], [0, 0, 0.76]], (k) => 0.1 * (1 - k * k), 0xd8352c, { sides: 8 }); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { S.beam([x * 0.1, y * 0.1, -0.52], [x * 0.27, y * 0.27, -0.6], 0.02, 0.2, 0xd8352c); S.beam([x * 0.1, y * 0.1, 0.18], [x * 0.2, y * 0.2, 0.12], 0.02, 0.12, 0x9aa4b4); } S.ball(0, 0, -0.6, 0.1, 0xffc060, 3, 1, 6); },
  slug: (S) => S.ball(0, 0, 0, 0.13, 0x3a3c46, 0.1, 1, 8), boulder: (S) => { for (const [x, y, z, r, c] of [[0, 0, 0, 0.62, 0x8a8782], [0.25, 0.2, 0.1, 0.42, 0x9a9690], [-0.28, -0.12, 0.2, 0.4, 0x7a7772], [0.05, -0.2, -0.28, 0.44, 0x85827c]]) S.ball(x, y, z, r, c, 0, 0.92, 6); },
};
const geo = new Map(); const geoOf = (k) => { let g = geo.get(k); if (!g) { const S = new Shape(); MAKE[k](S); g = S.geo(); geo.set(k, g); } return g; };

// the angle to aim at so that something fired at speed v and pulled down by g lands d away and h higher. High: the steep way
export function lob(d, h, v, g, high = false) { const v2 = v * v, q = v2 * v2 - g * (g * d * d + 2 * h * v2); if (q < 0) return Math.PI / 4; const s = Math.sqrt(q); return Math.atan2(v2 + (high ? s : -s), g * Math.max(0.01, d)); }

export class Guns {
  constructor(g) {
    this.g = g; this.L = []; this.hitN = 0; const n = 44, geo2 = new THREE.BufferGeometry(); this.dots = new Float32Array(n * 3); geo2.setAttribute('position', new THREE.BufferAttribute(this.dots, 3).setUsage(THREE.DynamicDrawUsage));
    this.arcM = new THREE.Points(geo2, new THREE.PointsMaterial({ color: new THREE.Color(2.6, 1.9, 0.7), size: 0.34, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.arcM.frustumCulled = false; this.arcM.visible = false; this.arcM.renderOrder = 6; g.scene.add(this.arcM);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, 0.4), transparent: true, opacity: 0.85, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false })); this.ring.renderOrder = 7; this.ring.visible = false; g.scene.add(this.ring); this.arcOn = false;
  }
  clear() { for (const s of this.L) this.away(s); this.L = []; this.arcM.visible = this.ring.visible = false; }
  // ---------------------------------------------------------------- where you are pointing: the first solid thing, or somebody close to the crosshair
  // from: where the barrel is, so that nothing behind it counts. not: yourself
  aim(range = 220, o = {}) {
    const g = this.g, cam = g.camera, dir = cam.getWorldDirection(tv).clone(), p = cam.position; let h = g.world.raycast(p.x, p.y, p.z, dir.x, dir.y, dir.z, range, true); if (h && o.near && h.t < o.near) h = null; let dist = h ? h.t : range, best = null; const cone = (g.input && g.input.touch ? 0.1 : 0.05) * (o.cone ?? 1);
    const test = (c, r, obj, vel) => { tv3.copy(c).sub(p); const d = tv3.length(); if (d > range || d > dist + r + 1.5 || (o.near && d < o.near)) return; const a = Math.acos(clamp(tv3.dot(dir) / (d || 1), -1, 1)); if (a < cone + Math.atan2(r, d) && (!best || a - Math.atan2(r, d) < best.a)) best = { a: a - Math.atan2(r, d), d, p: c.clone(), obj, vel: vel || null }; };
    for (const m of g.monsters.list) if (m.alive && !m.leaving) test(m.center(tv2), m.radius, m, m.vel && m.vel.isVector3 ? m.vel : null); for (const t of g.war.targets) if (t.alive !== false && t !== o.not && !t.mine && !t.dull) test(t.center(tv2), t.radius || 1, t, t.vel || null); if (g.people && o.people !== false) for (const n of g.people.all()) if (g.people.up(n) && !(n.man && g.army.friend(n))) { const q = g.people.posOf(n); test(tv2.set(q.x, q.y + 0.95, q.z), 0.45, n); }
    return { dir, point: best ? best.p : p.clone().addScaledVector(dir, dist), hit: !!(best || h), thing: best ? best.obj : null, vel: best ? best.vel : null, d: best ? best.d : dist };
  }
  // ---------------------------------------------------------------- fire!
  // o: by ('player' | 'dragon'), foe (somebody else is shooting), not (never hits this), dmg, r, to (what a missile follows), noSay
  fire(kind, from, vel, o = {}) {
    const g = this.g, K = SHOTS[kind]; let m; if (o.mesh) m = o.mesh; /* (something a dragon tore off) */ else if (kind === 'bullet') { m = new THREE.Mesh(g.combat.geo.bolt, o.foe ? (this.red = this.red || new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.7, 0.4) })) : g.combat.mat.tracer); m.scale.set(1.3, 1.3, 1.9); } else { m = new THREE.Mesh(geoOf(kind), (Shape.mat = Shape.mat || new Shape().mesh().material)); m.castShadow = true; }
    m.position.copy(from); g.scene.add(m); const s = { kind, K, m, p: m.position, v: vel.clone(), life: K.life, r: o.r ?? K.r, dmg: o.dmg ?? K.dmg, foe: !!o.foe, ghost: !!o.ghost, by: o.by || 'player', not: o.not || null, to: o.to || null, t: 0, tr: 0, spin: rand(-1, 1) * (K.spin || 0), n: o.n || 0, on: o.on || null, side: o.side, cells: o.cells || null, own: !!o.mesh }; this.L.push(s); if (this.L.length > 170) this.away(this.L.shift());
    if (!s.ghost && !o.quiet) g.war.tell({ k: 's', q: kind, f: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(vel.x), r2(vel.y), r2(vel.z)], e: o.foe ? 1 : 0 }); return s;
  }
  away(s) { this.g.scene.remove(s.m); if (s.own) s.m.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); }
  // smoke and light in front of a barrel
  muzzle(p, dir, big = 1) {
    const g = this.g, F = g.war.blobs, n = Math.round(7 * big * (g.war.small ? 0.6 : 1)); for (let i = 0; i < n; i++) { const v = rand(3, 15) * big; F.add(p.x + dir.x * 0.3, p.y + dir.y * 0.3, p.z + dir.z * 0.3, dir.x * v + rand(-1.6, 1.6), dir.y * v + rand(-1, 1.6), dir.z * v + rand(-1.6, 1.6), rand(0.7, 1.8), 0.16 * big, rand(0.5, 1.15) * big, i < 2 ? 1.2 : 0.15, WHITE, { drag: 3.4 }); } for (let i = 0; i < 12 * big; i++) { const v = rand(10, 26); g.vfx.glow.add(p.x, p.y, p.z, dir.x * v + rand(-3, 3), dir.y * v + rand(-3, 3), dir.z * v + rand(-3, 3), rand(0.12, 0.35), rand(0.06, 0.15) * big, 3.4, 2, 0.7, 4, 2); } if (g.lights) g.lights.flash(p.x + dir.x, p.y + dir.y + 0.3, p.z + dir.z, 0xffb050, 7 * big, 15, 0.14);
  }
  // ---------------------------------------------------------------- the dotted line and the ring where it will come down
  arc(from, vel, grav, r = 2) {
    const w = this.g.world; let x = from.x, y = from.y, z = from.z, vx = vel.x, vy = vel.y, vz = vel.z, k = 0, hit = false, ox = x, oy = y, oz = z; const v = vel.length(), dt = clamp(1.6 / v, 0.012, 0.05), gap = Math.max(1, Math.round(0.055 / dt)); for (let i = 0; i < 700; i++) { ox = x; oy = y; oz = z; vy -= grav * dt; x += vx * dt; y += vy * dt; z += vz * dt; if (i % gap === 0 && k < 44 && i > 1) { this.dots[k * 3] = x; this.dots[k * 3 + 1] = y; this.dots[k * 3 + 2] = z; k++; } const b = w.get(Math.floor(x), Math.floor(y), Math.floor(z)); if ((IS_SOLID[b] && !isLeaves(b)) || b === B.WATER || y < 0) { hit = true; break; } if (x < 0 || z < 0 || x > W || z > D) break; }
    this.arcM.geometry.setDrawRange(0, k); this.arcM.geometry.attributes.position.needsUpdate = true; this.arcM.visible = k > 1; this.ring.visible = hit; if (hit) { const d = Math.hypot(x - this.g.camera.position.x, z - this.g.camera.position.z), wall = Math.floor(oy) === Math.floor(y), side = wall && Math.floor(ox) !== Math.floor(x); this.ring.position.set(ox, wall ? oy : Math.floor(y) + 1.1, oz); this.ring.rotation.set(wall ? 0 : -Math.PI / 2, side ? Math.PI / 2 : 0, 0); /* flat on the ground, or against the wall it will hit */ this.ring.scale.setScalar(Math.max(r * 0.55, d * 0.02) * (1 + Math.sin(performance.now() / 140) * 0.06)); } this.arcOn = true; return hit ? tv.set(x, y, z) : null;
  }

  // ---------------------------------------------------------------- in the air
  update(dt) {
    if (!this.arcOn) { this.arcM.visible = this.ring.visible = false; } this.arcOn = false; for (let i = this.L.length - 1; i >= 0; i--) { const s = this.L[i]; if (!s) continue; if (this.fly(s, dt)) { this.away(s); const j = this.L.indexOf(s); if (j >= 0) this.L.splice(j, 1); } }
  }
  fly(s, dt) {
    const g = this.g, w = g.world, K = s.K; s.life -= dt; s.t += dt; if (s.life <= 0) { if (s.kind === 'missile' && !s.ghost) this.bang(s, null); return true; }
    if (s.to && K.home) { const T = s.to; if (T.alive === false || T.leaving) s.to = null; else { const c = T.center ? T.center(tv) : tv.copy(T.pos); tv2.copy(c).sub(s.p); const d = tv2.length(), v = s.v.length(); if (tv2.dot(s.v) > 0 || s.t < 0.6) { tv2.divideScalar(d || 1); tv3.copy(s.v).divideScalar(v); tv3.lerp(tv2, 1 - Math.exp(-K.home * (s.t > 0.15 ? 1 : 0.2) * dt)).normalize(); s.v.copy(tv3).multiplyScalar(Math.min(95, v + 40 * dt)); } } }
    const n = Math.max(1, Math.ceil((s.v.length() * dt) / 0.45)), q = dt / n; for (let k = 0; k < n; k++) {
      s.v.y -= K.grav * q; s.p.addScaledVector(s.v, q); const x = Math.floor(s.p.x), y = Math.floor(s.p.y), z = Math.floor(s.p.z); if (s.p.y < -2 || s.p.x < 0 || s.p.z < 0 || s.p.x > W || s.p.z > D || s.p.y > H + 160) return true; const b = w.get(x, y, z);
      if (b === B.WATER && s.kind !== 'missile') { if (s.kind === 'bullet') { if (Math.random() < 0.5) g.vfx.burst('splash', s.p, 1); return true; } this.bang(s, null); return true; }
      if (IS_SOLID[b]) { s.p.addScaledVector(s.v, -q * 0.6); this.bang(s, { x, y, z, b }); return true; } if (s.ghost) continue; const T = this.struck(s); if (T) { this.bang(s, null, T); return true; }
    }
    if (s.kind === 'bullet') { s.m.quaternion.setFromUnitVectors(Z1, tv.copy(s.v).normalize()); return false; }
    if (K.spin) { s.m.rotation.x += s.spin * dt; s.m.rotation.z += s.spin * 0.7 * dt; } else s.m.quaternion.setFromUnitVectors(Z1, tv.copy(s.v).normalize()); if (K.trail) { s.tr -= dt; if (s.tr <= 0) { s.tr = K.trail * (g.war.small ? 1.8 : 1); g.war.blobs.add(s.p.x, s.p.y, s.p.z, rand(-0.3, 0.3), rand(0, 0.5), rand(-0.3, 0.3), rand(0.45, 1.1), K.size * 0.45, K.size * rand(1.1, 1.9), K.hot || 0, K.smoke, { up: 0.3 }); } }
    if (!s.whi && s.v.y < -8 && K.grav > 8) { s.whi = 1; const P = g.player.pos; if (Math.hypot(P.x - s.p.x, P.z - s.p.z) < 45) g.audio.sfx('whistledown', 0.8); } return false;
  }
  // the first thing that is in the way
  struck(s) {
    const g = this.g, p = s.p, e = s.kind === 'bullet' ? 0.3 : 0.42; if (!s.foe) { for (const m of g.monsters.list) if (m.alive && !m.leaving && m !== s.not && m.center(tv).distanceTo(p) < m.radius + e) return m; } for (const t of g.war.targets) { if (t.alive === false || t === s.not || (s.foe ? !t.mine : t.mine)) continue; if (t.hitTest ? t.hitTest(p, e) : t.center(tv).distanceTo(p) < (t.radius || 1) + e) return t; }
    if (s.foe) { const R = g.riding; if (!g.settings.peaceful) { if (R && !R.isRide) { if (R.hitTest ? R.hitTest(p) : R.def && R.def.hitTest ? R.def.hitTest(R, p, e) : R.tf && R.tf.who === 'me' && g.game() && g.game().box ? g.game().box(R.tf, p, e) : tv.set(R.pos.x, R.pos.y + 0.9, R.pos.z).distanceTo(p) < ((R.def && R.def.hitR) || 1.8) + e) return R; } else if (!R && g.state === 'play' && tv.set(g.player.pos.x, g.player.pos.y + 0.9, g.player.pos.z).distanceTo(p) < 0.75) return g.player; } return null; }
    if (g.people) { const n = g.people.hitAt(p, e * 0.7); if (n) return { person: n }; } if (g.animals) { const a = g.animals.hitAt(p, e); if (a) return { animal: a }; } for (const c of g.spawner.list) if (c.wild && !c.busy && c.root.visible && c.center(tv).distanceTo(p) < c.radius + e) return { vox: c };
    for (const v of g.vehicles.list) if (v !== g.riding && v !== s.not && (v.def && v.def.hitTest ? v.def.hitTest(v, p, e) : v.pos.distanceTo(p) < ((v.def && v.def.hitR) || 1.3) + e)) return v; if (g.war.foes) { const r = g.war.foes(p, e); if (r) return r; } return null;
  }
  bang(s, cell, T) {
    const g = this.g, K = s.K, at = s.p.clone(); if (s.ghost) { if (s.kind === 'bullet') g.vfx.burst('spark', at, 3); return; } if (!s.foe && s.on) s.on(T, at);
    if (s.kind === 'bullet') { g.vfx.burst('spark', at, 4, { color: [1.6, 1, 0.4] }); if (T) this.sting(s, T, at); else if (cell) { if (Math.random() < 0.5) g.vfx.burst('block', tv.set(cell.x, cell.y, cell.z), 1, { color: g.blockColor[cell.b] }); if (!s.foe) g.combat.hitBlock(cell.x, cell.y, cell.z, 0.34, { war: true }); if (Math.random() < 0.3) g.audio.sfx('ping', rand(0.7, 1.2)); } return; }
    if (s.cells) { const C = s.cells, n = Math.min(C.length, g.war.small ? 14 : 34); for (let i = 0; i < n; i++) { const c = C[Math.floor(Math.random() * C.length)]; g.war.rubble.add(at.x + rand(-1, 1), at.y + rand(0, 1.4), at.z + rand(-1, 1), rand(-8, 8), rand(3, 10), rand(-8, 8), rand(0.35, 0.8), c[3], { tint: g.war.tint(c[3], clamp(at.x, 0, W - 1), clamp(at.z, 0, D - 1)), life: rand(6, 11) }); } }
    if (K.soft) { g.vfx.burst('smoke', at, 8, { color: [0.36, 0.24, 0.48] }); g.audio.near('flapoff', at, 0.7, 1.2, 50); if (T) this.sting(s, T, at, false); if (g.people) g.people.blast(at, s.r, s.dmg, { by: s.by, side: s.side }); return; } /* (a ball of bats: no hole in the ground) */
    if (T) this.sting(s, T, at, true); g.combat.explode(at, s.r, { dmg: s.dmg * 0.8, war: true, fire: !!K.fire, tnt: !s.foe, fxScale: K.fx * (s.r / K.r), by: s.by, n: s.n, side: s.side, foe: s.foe, not: s.not || T });
  }
  // a direct hit
  sting(s, T, at, big) {
    const g = this.g, from = at.clone().addScaledVector(s.v, -0.05), n = s.dmg; if (T === g.player) { g.health.damage(big ? 4 : s.K.soft ? 2 : 1, { from, kind: 'hit' }); return; } if (T.person) { g.people.hurt(T.person, n, { from, knock: big ? 14 : 3, by: s.by === 'dragon' ? 'player' : s.by, side: s.side }); return; } if (T.animal) { if (g.animals.shoot) g.animals.shoot(T.animal, n, from); else g.animals.bonk(T.animal, from); return; } if (T.vox) { g.combat.dizzy(T.vox, 7, from); return; }
    if (T.remote) { g.war.tell({ k: 'v', to: T.remote.id, n: Math.round(n), f: [r2(from.x), r2(from.y), r2(from.z)] }); return; } if (T.hurt) { T.hurt(n, { from, by: s.by, n: s.n, knock: big ? 9 : 1, soft: !big, shot: s.kind }); if (T.damage && T.def) T.lastHit = performance.now(); } this.hitN++;
  }
  net(id, d) { if (d.k !== 's' || !SHOTS[d.q] || !Array.isArray(d.f) || !Array.isArray(d.v)) return d.k === 's'; const f = tv.fromArray(d.f.map(Number)).clone(), v = tv2.fromArray(d.v.map(Number)).clone(); if (!Number.isFinite(f.x + f.y + f.z + v.x + v.y + v.z)) return true; this.fire(d.q, f, v, { ghost: true, foe: !!d.e }); const P = this.g.player.pos, k = Math.hypot(P.x - f.x, P.z - f.z); if (d.q === 'bullet') { if (k < 60) this.g.audio.sfx('mgun', clamp(1 - k / 60, 0.1, 0.7)); } else { this.g.audio.sfx(d.q === 'missile' ? 'missile' : 'cannon', clamp(1 - k / 150, 0.1, 0.9)); this.muzzle(f, v.clone().normalize(), 0.9); } return true; }
}
void damp; void SEA;
