// Things you can walk about in while they move: ships and railway carriages. Their floors, walls and stairs are boxes in their own little world, which
// sails and turns; whoever stands on one is taken along. (Blocks of the island know nothing about it: this comes after the ordinary walking.)
import * as THREE from 'three';
import { clamp } from '../util.js';

const R = 0.3, TALL = 1.74, STEP = 0.68, v3 = () => new THREE.Vector3();
export class Hull {
  // boxes: [x0, y0, z0, x1, y1, z1, kind] in its own metres. kind 0: solid, 1: only a floor (you can come up through it), 2: a ladder, 3: a rail nobody sees, there only while h.guard is on. pad: how far round it counts
  constructor(boxes, pad = 1.2) { this.pos = v3(); this.h = 0; this.p0 = v3(); this.h0 = 0; this.t = this.t0 = 0; /* (t: nose up, for a train on a slope) */ this.boxes = boxes; this.box(pad); this.on = true; this.moved = false; }
  box(pad = 1.2) { const b = (this.B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (const q of this.boxes) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], q[i]); b[i + 3] = Math.max(b[i + 3], q[i + 3]); } b[0] -= pad; b[2] -= pad; b[1] -= 0.6; b[3] += pad; b[5] += pad; b[4] += 2.6; this.r = Math.hypot(Math.max(-b[0], b[3]), Math.max(-b[2], b[5])); }
  set(x, y, z, h, t = 0) { this.p0.copy(this.pos); this.h0 = this.h; this.t0 = this.t; this.pos.set(x, y, z); this.h = h; this.t = t; if (!this.moved) { this.moved = true; this.p0.copy(this.pos); this.h0 = h; this.t0 = t; } }
  // its own metres ↔ the island's
  into(p, o, old) { const P = old ? this.p0 : this.pos, h = old ? this.h0 : this.h, c = Math.cos(h), s = Math.sin(h), dx = p.x - P.x, dz = p.z - P.z, t = old ? this.t0 : this.t, y = p.y - P.y, z = dx * s + dz * c; o.x = dx * c - dz * s; if (t) { const a = Math.cos(t), b = Math.sin(t); o.y = y * a - z * b; o.z = y * b + z * a; } else { o.y = y; o.z = z; } return o; }
  out(p, o) { let py = p.y, pz = p.z; if (this.t) { const a = Math.cos(this.t), b = Math.sin(this.t); py = p.y * a + p.z * b; pz = -p.y * b + p.z * a; } const c = Math.cos(this.h), s = Math.sin(this.h), x = p.x * c + pz * s, z = -p.x * s + pz * c; o.x = x + this.pos.x; o.y = py + this.pos.y; o.z = z + this.pos.z; return o; }
  // somebody else who walks about on her: the same floors and walls. L: { x, y, z, vy }; r: how thick, tall: how high; x0, z0: where from. Answers how high the floor is
  hold(L, r = 0.3, tall = 1.6, x0 = L.x, z0 = L.z) {
    let floor = -1e9; for (const b of this.boxes) { if (b[6] >= 2 || L.x + r < b[0] || L.x - r > b[3] || L.z + r < b[2] || L.z - r > b[5]) continue; if (L.y >= b[4] - 0.75) { if (b[4] > floor) floor = b[4]; continue; } if (b[6] === 1 || L.y + tall <= b[1]) continue; const a = b[0] - r, c = b[3] + r, e = b[2] - r, f = b[5] + r; if (x0 <= a + 0.02) L.x = a; else if (x0 >= c - 0.02) L.x = c; else if (z0 <= e + 0.02) L.z = e; else if (z0 >= f - 0.02) L.z = f; else { const m = Math.min(L.x - a, c - L.x, L.z - e, f - L.z); if (m === L.x - a) L.x = a; else if (m === c - L.x) L.x = c; else if (m === L.z - e) L.z = e; else L.z = f; } }
    if (floor > -1e8 && L.y <= floor) { L.y = floor; L.vy = 0; } return floor;
  }
  // is there a ceiling over your head? (then the camera comes in with you)
  roofed(q) { for (const b of this.boxes) if (!(b[6] >= 2) && b[1] > q.y + 1.5 && b[1] < q.y + 3.4 && q.x > b[0] - 0.1 && q.x < b[3] + 0.1 && q.z > b[2] - 0.1 && q.z < b[5] + 0.1) return true; return false; }
  inside(q) { const b = this.B; return q.x > b[0] && q.x < b[3] && q.y > b[1] && q.y < b[4] && q.z > b[2] && q.z < b[5]; }
}
const a = v3(), b2 = v3(), d2 = v3();
export class Hulls {
  constructor(g) { this.g = g; this.L = []; }
  add(h) { this.L.push(h); return h; }
  remove(h) { const i = this.L.indexOf(h); if (i >= 0) this.L.splice(i, 1); const P = this.g.player; if (P && P.hull === h) P.hull = null; }
  clear() { this.L = []; if (this.g.player) this.g.player.hull = null; }
  // the one a friend means: 'm' is their own ship, which is called 'f' and their number here
  find(k, from, me) { const q = k === 'm' ? 'f' + from : k === 'f' + me ? 'm' : k; return this.L.find((h) => h.key === q) || null; }
  // before you walk: the one you stand on has moved on
  carry(P) { const h = P.hull; if (!h || !h.on) return; h.into(P.pos, a, true); h.out(a, P.pos); const e = h.h - h.h0; if (e) { P.yaw += e; if (P.bodyYaw !== undefined) P.bodyYaw += e; } h.p0.copy(h.pos); h.h0 = h.h; h.t0 = h.t; }
  // after you have walked: floors hold you, walls stop you
  step(P, dt = 0.016) {
    let on = null; for (const h of this.L) {
      if (!h.on || Math.abs(P.pos.x - h.pos.x) > h.r + 1 || Math.abs(P.pos.z - h.pos.z) > h.r + 1) continue; const q = h.into(P.pos, a); if (!h.inside(q)) continue; let hit = false, y = q.y, best = -1e9, top = 1e9, lad = false; const near = []; for (const b of h.boxes) { if (q.x + R < b[0] || q.x - R > b[3] || q.z + R < b[2] || q.z - R > b[5]) continue; if (b[6] === 3 && !h.guard) continue; near.push(b); }
      for (const b of near) { if (b[6] === 2) { if (y < b[4] && y + 1 > b[1]) lad = true; continue; } if (b[6] === 3) continue; if (y >= b[4] - STEP - Math.max(0, -P.vel.y * dt) && P.vel.y <= 0.6 && b[4] > best && b[4] <= y + STEP) best = b[4]; }
      if (lad && this.g.input && (this.g.input.keys.has('KeyW') || this.g.input.joyY > 0.3 || this.g.input.keys.has('Space'))) { P.vel.y = 3.4; on = h; best = -1e9; } else lad = false; /* (up a ladder: the walls still stop you, or you would climb into the room behind it) */
      if (best > -1e8 && y <= best + 0.09 + (P.onGround ? 0 : 0)) { if (h.t) q.z += (best - y) * Math.tan(h.t); /* (straight up, also in a train on a slope) */ y = best; hit = true; }
      // walls: back to the side you came from (a hard knock must not push you through), or else out through the nearest side
      const was = P.hull === h && h.last && Math.abs(h.last.x - q.x) < 1.6 && Math.abs(h.last.z - q.z) < 1.6 ? h.last : null;
      for (let k = 0; k < 2; k++) for (const b of near) { if (b[6] && b[6] !== 3) continue; if (y >= b[4] - 0.02 || y + TALL <= b[1] || (b[6] !== 3 && b[4] <= y + STEP && P.vel.y <= 0.6)) continue; const x0 = b[0] - R, x1 = b[3] + R, z0 = b[2] - R, z1 = b[5] + R; if (q.x <= x0 || q.x >= x1 || q.z <= z0 || q.z >= z1) continue; if (was && !k) { if (was.x <= x0 + 0.02) { q.x = x0; continue; } if (was.x >= x1 - 0.02) { q.x = x1; continue; } if (was.z <= z0 + 0.02) { q.z = z0; continue; } if (was.z >= z1 - 0.02) { q.z = z1; continue; } } const L = q.x - x0, Q = x1 - q.x, F = q.z - z0, N = z1 - q.z, m = Math.min(L, Q, F, N); if (m === L) q.x = x0; else if (m === Q) q.x = x1; else if (m === F) q.z = z0; else q.z = z1; }
      if (P.vel.y > 0) { for (const b of near) if (!b[6] && b[1] > y + 1 && b[1] < y + TALL && q.x + 0.26 > b[0] && q.x - 0.26 < b[3] && q.z + 0.26 > b[2] && q.z - 0.26 < b[5]) top = Math.min(top, b[1]); if (top < 1e8) { y = Math.min(y, top - TALL); P.vel.y = 0; } } /* (a ceiling) */
      q.y = y; (h.last || (h.last = v3())).copy(q); h.out(q, P.pos); if (hit) { if (P.vel.y < -14 && this.g.audio) this.g.audio.sfx('land'); P.vel.y = Math.max(0, P.vel.y); P.onGround = true; on = h; } else if (lad) P.onGround = false; else if (P.hull === h && y < h.B[4] && y > h.B[1]) on = h; /* (jumping on a ship that sails along) */
    } if (on && on.last) on.roof = !on.see && on.roofed(on.last); if (on !== P.hull) { P.hull = on; if (on) { on.p0.copy(on.pos); on.h0 = on.h; on.t0 = on.t; } }
  }
  // the floor under a point, for whoever else wants to stand there (−1: none)
  under(x, y, z) { let best = -1; b2.set(x, y, z); for (const h of this.L) { if (!h.on) continue; const q = h.into(b2, d2); if (!h.inside(q)) continue; for (const b of h.boxes) if (!(b[6] >= 2) && q.x > b[0] && q.x < b[3] && q.z > b[2] && q.z < b[5] && b[4] <= q.y + 0.05 && b[4] + h.pos.y > best) best = b[4] + h.pos.y; } return best; }
  // how far the camera can go from p in the direction d before a wall is in the way
  free(p, d, max) {
    let t = max; for (const h of this.L) { if (!h.on || h.see) continue; /* (see: its roof is off, you look in from above) */ const c = Math.cos(h.h), s = Math.sin(h.h), q = h.into(p, a); if (Math.hypot(q.x, q.z) > h.r + max) continue; const dx = d.x * c - d.z * s, dz = d.x * s + d.z * c, ct = Math.cos(h.t), st = Math.sin(h.t), D = [dx, d.y * ct - dz * st, d.y * st + dz * ct], O = [q.x, q.y, q.z]; for (const b of h.boxes) { if (b[6] >= 2) continue; let t0 = 0, t1 = t; for (let i = 0; i < 3 && t0 <= t1; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < b[i] - 0.12 || O[i] > b[i + 3] + 0.12) t1 = -1; continue; } let u = (b[i] - 0.12 - O[i]) / D[i], w = (b[i + 3] + 0.12 - O[i]) / D[i]; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } if (t1 >= t0 && t0 > 0.05) t = Math.min(t, t0); } } return clamp(t, 0.3, max);
  }
}
