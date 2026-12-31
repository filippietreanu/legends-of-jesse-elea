// What shots do to the Island Express: every carriage (and every station) takes damage of its own, smokes, and at last blows up and stands there black.
// Then the whole train stops, and its people mend it: a little later, or in the morning, it goes on as if nothing had happened. Nobody can shoot at a
// carriage from the inside. Whoever hits it tells the others; the owner of the island decides when it is mended.
import * as THREE from 'three';
import { B } from '../blocks.js';
import { clamp, damp, rand } from '../util.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), FY = 1.05, TOP = { engine: 4.0, tender: 2.7 }, MEND = 42, LAST = 14;
export class Harm {
  constructor(R) {
    this.R = R; this.g = R.g; this.P = []; this.sendT = 0; this.told = true; this.clk = 0; for (const c of R.cars) this.part(c, c.i ? 190 : 300); for (const s of R.st) this.part(s, 340, true); R.v0.damage = R.v0.hurt = () => {}; /* (the engine is one of the parts here, not a vehicle like the others) */
  }
  part(c, max, st = false) {
    const R = this.R, H = this; c.st = st; c.hi = this.P.length; c.hp = c.max = max; c.hitT = 99; c.out = 0; c.mend = 0; c.fire = []; c.smT = 0; const len = st ? 15 : c.half - 0.12, top = st ? 6 : TOP[c.kind] || 4.05; c.top = top; c.len = len;
    c.tg = { rail: c, mine: false, radius: st ? 3 : c.half, vel: st ? null : R.vel, get alive() { const P = H.g.player; return st ? P.hull !== c.hull : !R.driving && !R.aboard(); }, get dull() { return st || !!c.out; }, center: (o) => c.hull.out(tv2.set(0, st ? 1.4 : 1.9, 0), o), hitTest: (p, e) => H.touches(c, p, e), hurt: (n, o) => H.hit(c, n, o || {}) }; this.g.war.targets.add(c.tg); this.P.push(c);
  }
  // is this point in its walls? (the air inside a carriage does not count)
  touches(c, p, e) {
    const h = c.hull; if (Math.abs(p.x - h.pos.x) + Math.abs(p.z - h.pos.z) > c.len * 1.5 + 5) return false; const q = h.into(p, tv); if (c.st) { if (!h.inside(q)) return false; for (const b of h.boxes) if (!(b[6] >= 2) && q.x > b[0] - e && q.x < b[3] + e && q.y > b[1] - e && q.y < b[4] + e && q.z > b[2] - e && q.z < b[5] + e) return true; return false; }
    const x = Math.abs(q.x), z = Math.abs(q.z); if (x > 1.55 + e || z > c.len + e || q.y < 0.1 || q.y > c.top + e) return false; return !(c.roof && x < 1.2 && z < c.len - 0.45 && q.y > FY && q.y < 3.1);
  }
  get broken() { return this.P.some((c) => c.out && !c.st); }
  code() { return this.P.map((c) => (c.out ? -1 : Math.round((c.hp / c.max) * 100))); }
  // ---------------------------------------------------------------- somebody hits it
  hit(c, n, o, told) {
    const R = this.R, g = this.g; if (!(n > 0) || c.out) return; n = Math.min(n, 500); if (!told) R.say({ a: 'h', i: c.hi, n: Math.round(n) }); c.hitT = 0; c.hp -= n; this.told = false; c.mat.userData.u.uFlash.value = Math.min(0.5, n * 0.02);
    if (n > 10) { const f = o.from && Number.isFinite(o.from.x) ? tv.copy(o.from) : c.tg.center(tv), k = g.war.small ? 3 : 6; for (let i = 0; i < k; i++) g.war.rubble.add(f.x, f.y, f.z, rand(-5, 5), rand(2, 7), rand(-5, 5), rand(0.15, 0.4), c.i < 2 ? B.IRON_BLOCK : B.PLANKS, { life: rand(3, 6) }); }
    if (c.hp <= 0) this.wreck(c, !told && o.by !== 'mate'); else if (n > 10 && !c.st && !(this.cry > R.t0)) { this.cry = R.t0 + 8; R.toot(1, true); }
  }
  // it blows up. mine: it was me
  wreck(c, mine) {
    const R = this.R, g = this.g, p = c.tg.center(new THREE.Vector3()), d = p.distanceTo(g.player.pos), iron = c.i < 2 && !c.st; c.out = 1; c.hp = 0; c.mend = MEND + rand(0, 8); g.combat.explodeFx(p, iron ? 2.4 : 1.9); g.audio.sfx('boom', clamp(1.15 - d / 170, 0.06, 1)); if (d < 60) g.shake = Math.max(g.shake || 0, 1 - d / 70);
    for (let i = 0, n = g.war.small ? 12 : 30; i < n; i++) { c.hull.out(tv2.set(rand(-1.4, 1.4), rand(1.2, c.top), rand(-1, 1) * c.len * 0.85), tv); const s = tv2.x >= 0 ? 1 : -1, a = Math.cos(c.hull.h), b = Math.sin(c.hull.h); g.war.rubble.add(tv.x, tv.y, tv.z, s * a * rand(2, 10) + R.vel.x * 0.4, rand(4, 12), -s * b * rand(2, 10) + R.vel.z * 0.4, rand(0.3, 0.8), iron || i % 4 === 0 ? B.IRON_BLOCK : B.PLANKS, { hot: Math.random() < 0.35 ? 2 : 0, life: rand(7, 13) }); }
    c.fire = []; for (let i = 0; i < (g.war.small ? 3 : 5); i++) { const f = { x: p.x, y: p.y, z: p.z, t: 0, len: rand(11, 19), ghost: true, s: rand(1.1, 1.9), r: Math.random(), left: 0, next: 99, l: [rand(-1.1, 1.1), c.st ? 1.0 : iron ? rand(1.2, 2.4) : rand(1.0, 3.1), rand(-0.8, 0.8) * c.len] }; c.fire.push(f); g.war.fires.push(f); }
    this.empty(c); if (!c.st) { for (const q of (c.deck && c.deck.crew) || []) if (q.alive) q.hurt(99, { from: p, by: 'player', knock: 9 }); if (R.aboard() === c || (R.driving && c.i === 0)) this.thrown(c, p); if (d < 130 && !(this.say0 > R.t0)) { this.say0 = R.t0 + 20; g.ui.toast('The steam train is broken! Its people are mending it. It will roll again in a moment.', 'fail'); } }
    const H = g.air && g.air.heat; if (mine && H && H.on) H.score(c.st ? 100 : 200, c.st ? 'A station' : iron ? 'The steam engine' : 'A railway carriage', 0.4);
  }
  // the people in it are gone in a puff, and come back when it is mended
  empty(c, back) { const S = this.R.secrets, g = this.g; for (const m of S.men) if (m.car === c && m !== S.spook) { m.root.visible = !!back; m.root.getWorldPosition(tv); tv.y += 1; g.vfx.burst(back ? 'sparkle' : 'smoke', tv, 10); } if (!back && S.cat) S.cat = null; }
  // whoever stands in it flies out through the roof
  thrown(c, p) { const R = this.R, g = this.g, P = g.player; if (R.driving) R.leaveCab(); c.hull.out(tv2.set(0, c.top + 0.7, clamp(rand(-2, 2), -c.len, c.len)), P.pos); P.hull = null; const s = Math.random() < 0.5 ? -1 : 1, a = Math.cos(c.hull.h), b = Math.sin(c.hull.h); P.vel.set(s * a * 8 + R.vel.x * 0.4, 14, -s * b * 8 + R.vel.z * 0.4); P.onGround = false; P.tumbleT = 0.9; if (g.chute) g.chute.thrown(); g.health.damage(3, { from: p, kind: 'hit' }); }
  mended(c, quiet) {
    const R = this.R, g = this.g, was = c.out; c.out = 0; c.hp = c.max; c.hitT = 99; for (const f of c.fire) f.len = 0; c.fire = []; this.told = false; if (!was) return; this.empty(c, true); if (quiet) return; for (let i = 0; i < 5; i++) { c.hull.out(tv2.set(rand(-1.4, 1.4), rand(1.4, 3.6), rand(-0.8, 0.8) * c.len), tv); g.vfx.burst('sparkle', tv, 8); }
    if (!c.st && !this.broken) { R.toot(1, true); if (R.aboard() || R.near(70)) g.ui.toast('The Island Express is as good as new. All aboard!', 'good'); }
  }
  dawn() { if (this.R.host) for (const c of this.P) if (c.out || c.hp < c.max) this.mended(c); }
  net(id, d) {
    const num = (v) => (Number.isFinite(+v) ? +v : 0); if (d.a === 'h') { const c = this.P[d.i | 0]; if (c) this.hit(c, clamp(num(d.n), 0, 500), {}, true); return true; } if (d.a !== 'y' || !Array.isArray(d.x) || this.R.host) return d.a === 'y';
    this.P.forEach((c, i) => { const v = num(d.x[i]); if (v < 0) { if (!c.out) this.wreck(c, false); c.mend = Math.max(c.mend, 1); } else if (c.out) { if (c.mend < MEND - 2) this.mended(c); } else if (c.hitT > 0.8) c.hp = Math.max(1, (v / 100) * c.max); }); return true;
  }
  // ---------------------------------------------------------------- every moment
  update(dt) {
    const R = this.R, g = this.g, host = R.host, near = R.far < 170; this.clk += dt; let any = false; for (const c of this.P) {
      const u = c.mat.userData.u, f = c.hp / c.max; c.hitT += dt; if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3); if (c.out) { c.mend = Math.max(host ? -1 : 0.5, c.mend - dt); if (host && c.mend <= 0) { this.mended(c); continue; } } else if (host && f < 1 && c.hitT > 14) { c.hp = Math.min(c.max, c.hp + dt * 9); if (c.hp >= c.max) this.told = false; }
      const want = c.out ? 0.94 * clamp(c.mend / LAST, 0, 1) : f < 0.8 ? Math.min(0.62, (0.8 - f) * 0.9) : 0; if (u.uSoot.value !== want) { u.uSoot.value = damp(u.uSoot.value, want, 3, dt); if (Math.abs(u.uSoot.value - want) < 0.004) u.uSoot.value = want; } if (!c.out && f >= 1) continue; any = true;
      for (const q of c.fire) { c.hull.out(tv2.set(...q.l), tv); q.x = tv.x - 0.5; q.y = tv.y; q.z = tv.z - 0.5; } if (!near) continue;
      const k = c.out ? (c.mend > LAST ? 1 : 0.25) : f < 0.6 ? (0.6 - f) * 1.3 : 0; if (Math.random() < dt * k * (g.war.small ? 6 : 13)) { c.hull.out(tv2.set(rand(-1, 1), c.st ? rand(1, 3) : c.roof && !c.out ? c.top : rand(1.6, c.top), rand(-0.8, 0.8) * c.len), tv); g.war.blobs.add(tv.x, tv.y, tv.z, R.vel.x * 0.3 + rand(-0.5, 0.5), rand(1.2, 2.6), R.vel.z * 0.3 + rand(-0.5, 0.5), rand(1.6, 3.2), 0.4, rand(1, 2.2), c.out && c.mend > MEND - 14 && Math.random() < 0.5 ? 1.1 : 0, [0.09, 0.09, 0.1], { up: 1.2, soft: 0.85 }); }
      if (c.out && c.mend < MEND - 16 && (c.smT -= dt) <= 0) { c.smT = rand(0.35, 0.8); c.hull.out(tv2.set(rand(-1.4, 1.4), rand(1.2, 3), rand(-0.8, 0.8) * c.len), tv); g.vfx.burst('spark', tv, 4); g.audio.near('hammer', tv, 0.6, rand(0.9, 1.2), 60); }
    }
    if (host && (any || !this.told) && (this.sendT -= dt) <= 0) { this.sendT = 0.6; R.say({ a: 'y', x: this.code() }); if (!any) this.told = true; }
  }
  clear() { for (const c of this.P) { this.g.war.targets.delete(c.tg); for (const f of c.fire) f.len = 0; } this.P = []; }
}
