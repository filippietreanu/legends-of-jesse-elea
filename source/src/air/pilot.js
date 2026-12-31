// The heads of the other pilots. They pick somebody, get behind him, shoot when he is in front of them, break away when somebody sits behind them, and never
// fly into a hill. How well they turn, aim and dodge depends on the level.
import { angleDiff, clamp, rand } from '../util.js';
import * as THREE from 'three';
import { GUNV, burst, meet, missile } from './fighter.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), dir = new THREE.Vector3();
export class Pilot {
  // T: the fight ({ crew, up, posOf, velOf, lvl, mine, K, area }), c: whose head this is
  constructor(T, c) { this.T = T; this.c = c; this.t = rand(0, 0.5); this.foe = null; this.cool = rand(0.5, 2); this.miss = rand(7, 16); this.run = 0; this.over = 0; this.sd = Math.random() < 0.5 ? 1 : -1; this.w = rand(0, 6.28); this.shot = 0; }
  skill() { const T = this.T, K = T.K; return clamp(this.c.sk ?? (this.c.side === T.mine ? K.mate + T.lvl * K.mateUp : K.foe + T.lvl * K.foeUp), 0, 12); }
  // who is worth it: close, in front, not already chased by everybody
  think() {
    const T = this.T, c = this.c, v = c.v; let best = null; for (const o of T.crew) { if (o.side === c.side || !T.up(o)) continue; const p = T.posOf(o), dx = p.x - v.pos.x, dy = p.y - v.pos.y, dz = p.z - v.pos.z, d = Math.hypot(dx, dy, dz) || 1, front = (dx * Math.sin(v.h) + dz * Math.cos(v.h)) / d; let s = d - front * 34 + (o === this.foe ? -22 : 0) + T.crew.filter((q) => q !== c && q.brain && q.brain.foe === o).length * 26 + (o.who === 'me' ? (T.lvl < 3 ? 26 : T.lvl < 6 ? 8 : -8) : 0) + (o.shield > 0 ? 40 : 0); if (!best || s < best.s) best = { o, s }; } this.foe = best && best.o;
    // is there somebody behind me?
    let tail = null; for (const o of T.crew) { if (o.side === c.side || !T.up(o)) continue; const p = T.posOf(o), q = T.velOf(o), dx = v.pos.x - p.x, dy = v.pos.y - p.y, dz = v.pos.z - p.z, d = Math.hypot(dx, dy, dz) || 1, l = Math.hypot(q.x, q.y, q.z) || 1; if (d < 70 && (dx * q.x + dy * q.y + dz * q.z) / (d * l) > 0.93) tail = o; } if (tail && this.run <= 0 && this.rest <= 0 && Math.random() < 0.25 + this.skill() * 0.06) { this.run = rand(1.4, 2.6); this.rest = rand(3, 6) - this.skill() * 0.2; this.sd = Math.random() < 0.5 ? 1 : -1; this.up = rand(-0.35, 0.6); this.roll = Math.random() < 0.15 + this.skill() * 0.05; }
  }
  update(dt) {
    const T = this.T, c = this.c, v = c.v; if (!v) return; const sk = this.skill(), A = v.ai || (v.ai = { yaw: v.h, pitch: 0, thr: 0, boost: false, roll: false, rate: 1.4, side: 1 }); this.t -= dt; this.rest = (this.rest || 0) - dt; if (this.t <= 0) { this.t = rand(0.25, 0.55); this.think(); } A.rate = 1.12 + sk * 0.075; A.roll = false; A.side = this.sd; A.boost = false; A.thr = 0.1; this.w += dt;
    // a missile is on its way: roll, if he sees it in time
    const M = T.after(c); if (M && M.d < 46 && !(v.barrel > 0) && Math.random() < dt * (0.5 + sk * 0.3)) A.roll = true;
    const o = this.foe, up = o && T.up(o), p = up ? T.posOf(o) : null, C = T.area, home = Math.hypot(v.pos.x - C.x, v.pos.z - C.z) > C.r; let to = null;
    if (this.run > 0) { this.run -= dt; A.yaw = v.h + this.sd * 1.5; A.pitch = this.up; A.thr = 0.6; if (this.roll) { A.roll = true; this.roll = false; } }
    else if (this.over > 0) { this.over -= dt; A.pitch = 0.75; A.thr = 1; A.yaw = v.h + this.sd * 0.5; }
    else if (home && !up) to = tv.set(C.x, C.y, C.z);
    else if (up) {
      const q = T.velOf(o), dx = p.x - v.pos.x, dy = p.y - v.pos.y, dz = p.z - v.pos.z, d = Math.hypot(dx, dy, dz) || 1, a = Math.acos(clamp((dx * Math.sin(v.h) * Math.cos(v.pitch) + dy * Math.sin(v.pitch) + dz * Math.cos(v.h) * Math.cos(v.pitch)) / d, -1, 1)); if (d < 17 && a < 1.2) { this.over = rand(0.7, 1.3); this.sd *= -1; }
      if (d < 130 && a < 0.7) { meet(v.pos, p, q, GUNV + v.speed * 0.5, tv); to = tv; } else { const l = Math.hypot(q.x, q.y, q.z) || 1, k = Math.min(26, d * 0.3); to = tv.set(p.x - (q.x / l) * k, p.y - (q.y / l) * k + 2, p.z - (q.z / l) * k); } A.thr = d > 60 ? 0.9 : d < 28 ? -0.5 : 0.25; A.boost = d > 120 && a < 0.8;
      // the gun: short bursts, when he is really in front
      this.cool -= dt; if (d < 105 && a < 0.16 && this.cool <= 0 && !T.wait) { this.shot -= dt; if (this.shot <= 0) { this.shot = T.K.gun; meet(v.pos, p, q, GUNV + v.speed * 0.5, tv2); const e = clamp(0.085 - sk * 0.0058, 0.016, 0.09); dir.copy(tv2).sub(v.pos).normalize(); T.gun(c, dir, e); this.n = (this.n || 0) + 1; if (this.n > 5 + sk * 0.6) { this.n = 0; this.cool = rand(1.1, 2.2) * (1.35 - sk * 0.05); } } }
      this.miss -= dt; if (this.miss <= 0 && d > 32 && d < 125 && a < 0.4 && !T.wait) { this.miss = rand(15, 26) * (1.3 - sk * 0.055); T.rocket(c, o); }
    } else { A.yaw = Math.atan2(C.x + Math.sin(this.w * 0.4) * 60 - v.pos.x, C.z + Math.cos(this.w * 0.4) * 60 - v.pos.z); A.pitch = clamp((C.y - v.pos.y) * 0.03, -0.4, 0.4); }
    if (to) { const dx = to.x - v.pos.x, dy = to.y - v.pos.y, dz = to.z - v.pos.z, l = Math.hypot(dx, dz); A.yaw = Math.atan2(dx, dz) + Math.sin(this.w * 1.7) * 0.06 * (1.4 - sk * 0.1); A.pitch = clamp(Math.atan2(dy, l), -0.95, 0.95); }
    if (v.pos.y < C.low) A.pitch = Math.max(A.pitch, 0.3); else if (v.pos.y > C.high) A.pitch = Math.min(A.pitch, (C.high - v.pos.y) * 0.03);
    // not through each other
    for (const e of T.crew) { if (e === c || !T.up(e)) continue; const q = T.posOf(e), dx = q.x - v.pos.x, dy = q.y - v.pos.y, dz = q.z - v.pos.z, d = Math.hypot(dx, dy, dz), k = clamp((24 - d) / 14, 0, 1); if (k > 0 && dx * Math.sin(v.h) + dz * Math.cos(v.h) > -3) { A.pitch += (dy > 0.5 || (Math.abs(dy) <= 0.5 && c.id > e.id) ? -0.75 : 0.75) * k; A.yaw += (angleDiff(v.h, Math.atan2(dx, dz)) > 0 ? -0.9 : 0.9) * k; } }
  }
}
export { burst, missile };
