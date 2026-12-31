// The heads of the other tank drivers. They know where a tank can go (a map of the field with squares of two metres), look for somebody to shoot at, go
// round walls and through the ribs, keep moving, and drive home to be mended when they are badly damaged. How well they aim depends on the level.
import * as THREE from 'three';
import { B, IS_SOLID, isLeaves } from '../blocks.js';
import { SEA } from '../world.js';
import { angleDiff, clamp, rand } from '../util.js';
import { aimTank, fireTank } from '../war/tank.js';

const N = 42, S = 2, HALF = N * S / 2, tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
export class FieldMap {
  constructor(g, F) { this.g = g; this.x0 = F.x - HALF; this.z0 = F.z - HALF; this.h = new Float32Array(N * N); this.ok = new Uint8Array(N * N); this.near = new Float32Array(N * N); this.scan(); }
  i(x, z) { const a = Math.floor((x - this.x0) / S), b = Math.floor((z - this.z0) / S); return a < 0 || b < 0 || a >= N || b >= N ? -1 : a * N + b; }
  x(i) { return this.x0 + (Math.floor(i / N) + 0.5) * S; } z(i) { return this.z0 + ((i % N) + 0.5) * S; }
  // walls that have been shot to pieces are no longer in the way: look again from time to time
  scan() {
    const w = this.g.world; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const x = this.x0 + (a + 0.5) * S, z = this.z0 + (b + 0.5) * S, k = a * N + b; let lo = 99, hi = 0, bad = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const X = Math.floor(x + i * 1.1), Z = Math.floor(z + j * 1.1), g = w.floorBelow(X + 0.5, SEA + 5.6, Z + 0.5, 9); if (g < SEA + 0.5) { bad = 1; continue; } lo = Math.min(lo, g); hi = Math.max(hi, g); for (let e = 1; e <= 2; e++) { const q = w.get(X, Math.floor(g) + e, Z); if (IS_SOLID[q] && !isLeaves(q)) bad = 1; } } this.h[k] = lo; this.ok[k] = !bad && hi - lo < 1.6 ? 1 : 0; }
    for (let k = 0; k < N * N; k++) { let n = 0; for (const d of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) if (!this.ok[k + d]) n++; this.near[k] = n; }
  }
  free(x, z) { const i = this.i(x, z); return i >= 0 && !!this.ok[i]; }
  // the nearest square where a tank can stand
  snap(x, z) { const i = this.i(x, z); if (i >= 0 && this.ok[i]) return i; let best = -1, bd = 1e9; const a0 = clamp(Math.floor((x - this.x0) / S), 0, N - 1), b0 = clamp(Math.floor((z - this.z0) / S), 0, N - 1); for (let r = 1; r < 9 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const A = a0 + a, C = b0 + b; if (A < 0 || C < 0 || A >= N || C >= N || !this.ok[A * N + C]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = A * N + C; } } return best; }
  // the way from here to there, as a list of squares
  path(x0, z0, x1, z1, avoid) {
    const s = this.snap(x0, z0), t = this.snap(x1, z1); if (s < 0 || t < 0) return null; const G = new Float32Array(N * N).fill(1e9), P = new Int32Array(N * N).fill(-1), open = [s], F = new Float32Array(N * N), done = new Uint8Array(N * N), h = (i) => Math.hypot(Math.floor(i / N) - Math.floor(t / N), (i % N) - (t % N)); G[s] = 0; F[s] = h(s); let n = 0;
    while (open.length && n++ < 1700) { let bi = 0; for (let k = 1; k < open.length; k++) if (F[open[k]] < F[open[bi]]) bi = k; const c = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (c === t) break; if (done[c]) continue; done[c] = 1; const a = Math.floor(c / N), b = c % N; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const A = a + i, C = b + j; if (A < 0 || C < 0 || A >= N || C >= N) continue; const k = A * N + C; if (!this.ok[k] || done[k] || Math.abs(this.h[k] - this.h[c]) > 1.6) continue; if (i && j && (!this.ok[a * N + C] || !this.ok[A * N + b])) continue; let cost = (i && j ? 1.42 : 1) * (1 + this.near[k] * 0.12); if (avoid) for (const q of avoid) { const d = Math.hypot(this.x(k) - q.x, this.z(k) - q.z); if (d < 5) cost += (5 - d) * 1.2; } const g = G[c] + cost; if (g < G[k]) { G[k] = g; F[k] = g + h(k); P[k] = c; open.push(k); } } }
    if (P[t] < 0 && s !== t) return null; const L = []; for (let c = t; c >= 0 && c !== s && L.length < 200; c = P[c]) L.push(c); return L.reverse();
  }
  random(r = 30, F) { for (let k = 0; k < 60; k++) { const a = rand(0, 6.283), d = Math.sqrt(Math.random()) * r, i = this.i(F.x + Math.cos(a) * d, F.z + Math.sin(a) * d); if (i >= 0 && this.ok[i] && this.near[i] < 3) return i; } return this.snap(F.x + 12, F.z); }
}
// can one turret see the other? (bones and walls are in the way, sand hills as well)
export function sees(g, a, b) { tv.set(b.x - a.x, b.y - a.y, b.z - a.z); const d = tv.length(); if (d < 0.5) return true; tv.divideScalar(d); const h = g.world.raycast(a.x, a.y, a.z, tv.x, tv.y, tv.z, d, true); return !h || h.t > d - 1.8; }
export const eye = (v, out) => out.set(v.pos.x, v.pos.y + 1.85, v.pos.z);

export class Brain {
  // T: the battle, c: whose head this is
  constructor(T, c) { this.T = T; this.c = c; this.t = rand(0, 0.4); this.path = null; this.i = 0; this.goal = null; this.pt = 0; this.stuck = 0; this.back = 0; this.foe = null; this.cool = rand(1.5, 3); this.err = new THREE.Vector3(); this.side = Math.random() < 0.5 ? 1 : -1; this.los = false; this.home = false; }
  skill() { const T = this.T, K = T.K; return clamp(this.c.side === T.mine ? K.mate + T.lvl * K.mateUp : K.foe + T.lvl * K.foeUp, 0, 12); }
  think() {
    const T = this.T, c = this.c, v = c.v, g = T.g, M = T.map; let best = null; for (const o of T.crew) { if (o.side === c.side || !T.up(o)) continue; const p = T.posOf(o), d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z), see = sees(g, eye(v, tv2), tv3.set(p.x, p.y + 1.7, p.z)); let s = d + (see ? 0 : 22) + (o === this.foe ? -6 : 0) + (o.who === 'me' && T.lvl < 4 ? 7 : 0) + T.crew.filter((q) => q !== c && q.brain && q.brain.foe === o).length * 9; if (o.shield > 0) s += 14; if (!best || s < best.s) best = { o, s, d, see }; } this.foe = best && best.o; this.los = !!(best && best.see); this.d = best ? best.d : 99;
    // where to: home when it is bad, to a crate if one is close, otherwise round the other one
    const f = c.hp / c.max; if (f < T.K.flee && !this.home) this.home = true; if (f > 0.8) this.home = false; let to = null; if (this.home) { const b = T.bay(c); to = { x: b.x, z: b.z }; } else { let dr = null; for (const q of T.drops.L) { if (q.y0 > q.y + 6) continue; const d = Math.hypot(q.x - v.pos.x, q.z - v.pos.z); if (d < 15 && (!dr || d < dr.d) && (q.k !== 'fix' || f < 0.7)) dr = { d, q }; } if (dr) to = { x: dr.q.x, z: dr.q.z }; else if (best) { const p = T.posOf(best.o), a = Math.atan2(v.pos.x - p.x, v.pos.z - p.z) + this.side * rand(0.35, 0.9), r = this.los ? rand(13, 21) : rand(7, 13); to = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; if (Math.random() < 0.18) this.side *= -1; } }
    this.pt -= 1; if (to && (this.pt <= 0 || !this.path || this.i >= this.path.length)) { this.pt = 4; const others = T.crew.filter((o) => o !== c && T.up(o) && o.side === c.side).map((o) => T.posOf(o)); this.path = M.path(v.pos.x, v.pos.z, to.x, to.z, others); this.i = 0; }
  }
  update(dt) {
    const T = this.T, c = this.c, v = c.v, g = T.g, M = T.map; if (!v) return; const sk = this.skill(); this.t -= dt; if (this.t <= 0) { this.t = rand(0.45, 0.8); this.think(); }
    // the wheel: towards the next square, round anybody who stands in the way
    const D = v.ai || (v.ai = { fwd: 0, turn: 0 }); let fwd = 0, turn = 0; if (this.path && this.i < this.path.length) { while (this.i < this.path.length - 1 && Math.hypot(M.x(this.path[this.i]) - v.pos.x, M.z(this.path[this.i]) - v.pos.z) < 2.6) this.i++; const k = this.path[this.i], x = M.x(k), z = M.z(k), d = Math.hypot(x - v.pos.x, z - v.pos.z); if (d < 1.6 && this.i >= this.path.length - 1) this.path = null; else { const e = angleDiff(v.h, Math.atan2(x - v.pos.x, z - v.pos.z)); turn = clamp(-e * 1.9, -1, 1); fwd = Math.abs(e) > 1.1 ? 0.12 : Math.abs(e) > 0.5 ? 0.55 : 1; } }
    for (const o of T.crew) { if (o === c || !T.up(o)) continue; const p = T.posOf(o), dx = p.x - v.pos.x, dz = p.z - v.pos.z, d = Math.hypot(dx, dz); if (d > 5.4) continue; const a = dx * Math.sin(v.h) + dz * Math.cos(v.h), b = dx * Math.cos(v.h) - dz * Math.sin(v.h); if (a > 0.5 && Math.abs(b) < 2.8) { fwd *= 0.25; turn += b > 0 ? 0.8 : -0.8; } if (d < 3.4) { v.pos.x -= (dx / (d || 1)) * dt * 1.8; v.pos.z -= (dz / (d || 1)) * dt * 1.8; } }
    if (fwd > 0.3 && Math.abs(v.speed) < 0.7) { this.stuck += dt; if (this.stuck > 1.1) { this.stuck = 0; this.back = rand(0.7, 1.3); this.bt = Math.random() < 0.5 ? 1 : -1; this.path = null; } } else this.stuck = Math.max(0, this.stuck - dt * 2); if (this.back > 0) { this.back -= dt; fwd = -1; turn = this.bt * 0.7; } D.fwd = fwd * (0.72 + sk * 0.025); D.turn = clamp(turn, -1, 1);
    // the gun: where he will be when the shell arrives, and not quite straight
    this.cool -= dt * (c.rapid > 0 ? 2.6 : 1); const o = this.foe; if (o && T.up(o)) {
      const p = T.posOf(o), q = T.velOf(o), d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z), fly = d / 78, k = Math.min(1, sk / 8); this.et = (this.et || 0) - dt; if (this.et <= 0) { this.et = rand(1, 2.2); const r = clamp(3.6 - sk * 0.3, 0.35, 3.6) * (0.5 + d / 45); this.err.set(rand(-r, r), rand(-0.3, 0.8) * Math.min(1, r), rand(-r, r)); } tv3.set(p.x + q.x * fly * k + this.err.x, p.y + 1.15 + this.err.y, p.z + q.z * fly * k + this.err.z); const e = aimTank(v, dt, tv3, true, 1.0 + sk * 0.12);
      if (e < 0.07 && this.cool <= 0 && this.los && d < 62 && !T.wait) { this.cool = clamp(T.K.cool - sk * 0.32, 2.4, 9) * rand(0.8, 1.35); T.fire(c); }
    } else { tv3.set(v.pos.x + Math.sin(v.h) * 20, v.pos.y + 1.6, v.pos.z + Math.cos(v.h) * 20); aimTank(v, dt, tv3, false, 1); }
  }
}
void B; void fireTank;
