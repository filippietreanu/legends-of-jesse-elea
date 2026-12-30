// The walking brain shared by pets, dragons, your partner, animals, monsters and villagers.
//  - findPath: a quick A* over the blocks (steps up, drops down, goes round walls and through doorways)
//  - Nav: follows a path smoothly, walks straight whenever it can, and says when somewhere can't be reached
//  - escortSpot / inTheWay: where a friend should wait so it is beside you, a little behind and at the edge of the view,
//    never in front of you, never between you and the camera, never in a doorway and never where you're about to build
import { B, IS_SOLID } from './blocks.js';
import { W, D, H, SEA } from './world.js';

const HOT = new Set([B.LAVA, B.MAGMA_ROCK, B.CACTUS].filter((b) => b !== undefined));
const free = (w, x, y, z) => { const b = w.get(x, y, z); return !IS_SOLID[b] && b !== B.LAVA; };
// the height a walker near height y would stand at in this column (-1: it can't stand there)
export function standY(w, x, z, y, up = 1, down = 3, tall = 1) {
  if (x < 1 || z < 1 || x > W - 2 || z > D - 2) return -1;
  const yi = Math.floor(y + 0.06);
  for (let fy = Math.min(H - 2, yi + up); fy >= yi - down && fy > 0; fy--) {
    const under = w.get(x, fy - 1, z);
    let ok = true; for (let k = fy + tall; k < yi + tall && ok; k++) if (!free(w, x, k, z)) ok = false; if (!ok) continue; /* on the way down nothing may hang in between, like the wall over a doorway */
    if (!IS_SOLID[under]) { if (under === B.WATER && w.get(x, fy, z) !== B.WATER && free(w, x, fy, z)) return fy - 0.65; continue; }
    for (let k = 0; k < tall && ok; k++) if (!free(w, x, fy + k, z)) ok = false;
    if (!ok) continue; return HOT.has(under) ? -1 : fy;
  }
  return -1;
}
// can it walk in a straight line from a to b?
export function clearWalk(w, ax, ay, az, bx, bz, o = {}) {
  const up = o.up ?? 1, down = o.down ?? 3, tall = o.tall ?? 1, r = o.r ?? 0.28; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 0.05) return true;
  const n = Math.ceil(L / 0.34), sx = -dz / L * r, sz = dx / L * r; let y = ay;
  for (let i = 1; i <= n; i++) {
    const x = ax + dx * i / n, z = az + dz * i / n; const f = standY(w, Math.floor(x), Math.floor(z), y, up, down, tall); if (f < 0) return false;
    for (const s of [-1, 1]) { const g = standY(w, Math.floor(x + sx * s), Math.floor(z + sz * s), y, up, down, tall); if (g < 0) return false; }
    if (!o.swim && w.get(Math.floor(x), Math.floor(f + 0.7), Math.floor(z)) === B.WATER) return false;
    y = f;
  }
  return true;
}
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let m = i; const q = 2 * i + 1; if (q < a.length && a[q].f < a[m].f) m = q; if (q + 1 < a.length && a[q + 1].f < a[m].f) m = q + 1; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return t; }
}
// a path of block centres from `from` to `to`, or null. When the goal itself can't be reached, `near: true` gives the closest place that can.
export function findPath(w, from, to, o = {}) {
  const up = o.up ?? 1, down = o.down ?? 3, tall = o.tall ?? 1, limit = o.limit ?? 1100, swim = !!o.swim, reach = o.reach ?? 0.9;
  const sx = Math.floor(from.x), sz = Math.floor(from.z), sy = standY(w, sx, sz, from.y, up, down + 2, tall); if (sy < 0) return null;
  const gx = Math.floor(to.x), gz = Math.floor(to.z), gy = to.y; const key = (x, y, z) => (x * D + z) * H + Math.round(y);
  const h = (x, y, z) => { const dx = Math.abs(x - gx), dz = Math.abs(z - gz); return Math.max(dx, dz) + 0.42 * Math.min(dx, dz) + Math.abs(y - gy) * 0.6; };
  const open = new Heap(), best = new Map(); const s = { x: sx, y: sy, z: sz, g: 0, f: h(sx, sy, sz), p: null }; open.push(s); best.set(key(sx, sy, sz), 0);
  let close = s, ch = h(sx, sy, sz), n = 0;
  while (open.a.length && n++ < limit) {
    const c = open.pop(); if (c.g > best.get(key(c.x, c.y, c.z)) + 1e-6) continue; const hh = h(c.x, c.y, c.z); if (hh < ch) { ch = hh; close = c; }
    if (Math.abs(c.x - gx) + Math.abs(c.z - gz) <= reach && Math.abs(c.y - gy) <= 1.6) return trace(c);
    const ortho = {};
    for (const [dx, dz, cost] of DIRS) {
      const x = c.x + dx, z = c.z + dz; let y;
      if (cost > 1) { const a = ortho[c.x + dx + ',' + c.z], b = ortho[c.x + ',' + (c.z + dz)]; if (a === undefined || b === undefined || Math.abs(a - c.y) > 0.1 || Math.abs(b - c.y) > 0.1) continue; }
      y = standY(w, x, z, c.y, up, down, tall); if (y < 0) continue; if (cost === 1) ortho[x + ',' + z] = y;
      if (cost > 1 && Math.abs(y - c.y) > 0.1) continue;
      if (y > c.y + 0.5 && !free(w, c.x, Math.floor(c.y) + tall, c.z)) continue; // no head room to hop up
      const wet = w.get(x, Math.floor(y + 0.7), z) === B.WATER || y % 1 !== 0; if (wet && !swim) continue;
      const g = c.g + cost + (y > c.y ? 0.5 : y < c.y ? 0.25 : 0) + (wet ? 2.5 : 0); const k = key(x, y, z); const old = best.get(k); if (old !== undefined && old <= g) continue;
      best.set(k, g); open.push({ x, y, z, g, f: g + h(x, y, z), p: c });
    }
  }
  return o.near && close !== s ? trace(close) : null;
}
function trace(n) { const out = []; while (n) { out.push({ x: n.x + 0.5, y: n.y, z: n.z + 0.5 }); n = n.p; } out.reverse(); return out; }

export class Nav {
  constructor(o = {}) { this.o = o; this.path = null; this.i = 0; this.t = 0; this.goal = null; this.direct = false; this.blocked = false; this.fail = 0; }
  reset() { this.path = null; this.goal = null; this.direct = false; this.blocked = false; this.fail = 0; this.t = 0; }
  // the next point to walk towards on the way to the goal (null: it can't get there)
  steer(w, pos, goal, dt) {
    this.t -= dt; const G = this.goal; const moved = !G || (G.x - goal.x) ** 2 + (G.z - goal.z) ** 2 > 1.2;
    if (moved || this.t <= 0) {
      this.t = 0.45 + Math.random() * 0.2; this.goal = { x: goal.x, z: goal.z };
      if (clearWalk(w, pos.x, pos.y, pos.z, goal.x, goal.z, this.o)) { this.direct = true; this.path = null; this.blocked = false; this.fail = 0; }
      else {
        this.direct = false; const p = findPath(w, pos, { x: goal.x, y: goal.y ?? pos.y, z: goal.z }, this.o);
        if (p && p.length > 1) { this.path = p; this.i = 1; this.blocked = false; this.fail = 0; } else { this.path = null; this.blocked = true; this.fail++; this.t = Math.min(3, 0.8 + this.fail * 0.4); }
      }
    }
    if (this.direct) return goal; if (!this.path) return null;
    const P = this.path; while (this.i < P.length && (P[this.i].x - pos.x) ** 2 + (P[this.i].z - pos.z) ** 2 < 0.16) this.i++;
    // cut corners when the way to a later point is open
    if (this.i + 1 < P.length && (this.cut = (this.cut || 0) + 1) % 5 === 0) { const j = Math.min(P.length - 1, this.i + 3); if (clearWalk(w, pos.x, pos.y, pos.z, P[j].x, P[j].z, this.o)) this.i = j; }
    if (this.i >= P.length) { this.path = null; this.t = 0; return goal; } return P[this.i];
  }
}

// ---------------------------------------------------------------- staying out of the way
const seg = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
// is this friend standing where you are looking, walking, building or filming?  size: about half its width
export function inTheWay(g, pos, size = 0.45) {
  const pl = g.player, P = pl.pos; const rx = pos.x - P.x, rz = pos.z - P.z, d = Math.hypot(rx, rz); if (Math.abs(pos.y - P.y) > 3.5 || d > 9 + size) return 0;
  const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw); const along = rx * fx + rz * fz, lat = Math.abs(rx * fz - rz * fx);
  if (along > -0.15 && along < 4.6 + size && lat < 0.6 + size + along * 0.32) return 2;                                              // in front of you
  if (pl.camMode !== 'first' && g.camera && seg(pos.x, pos.z, g.camera.position.x, g.camera.position.z, P.x, P.z) < 0.3 + size) return 1; // between you and the camera
  const v = Math.hypot(pl.vel.x, pl.vel.z); if (v > 0.6) { const vx = pl.vel.x / v, vz = pl.vel.z / v; const a = rx * vx + rz * vz; if (a > 0 && a < 2.4 + size && Math.abs(rx * vz - rz * vx) < 0.55 + size) return 3; } // you're walking into it
  const c = g.buildCell; if (c && Math.abs(pos.y - c.y) < 2 && Math.hypot(pos.x - c.x - 0.5, pos.z - c.z - 0.5) < 0.75 + size) return 2; // where the next block goes
  if (along > 0.3 && d < 6 + size && lat < along * 2.4) return 4;                                                                     // not blocking anything, but well inside the picture
  return 0;
}
const narrow = (w, x, y, z) => { const s = (a, b) => IS_SOLID[w.get(x + a, y, z + b)] || IS_SOLID[w.get(x + a, y + 1, z + b)]; return (s(1, 0) && s(-1, 0)) || (s(0, 1) && s(0, -1)); };
// the best waiting spot for a friend.  o: side (1 right, -1 left), dist, size, tall, up, others: [{pos, size}], ang: degrees away from straight ahead
export function escortSpot(g, pos, o = {}) {
  const w = g.world, pl = g.player, P = pl.pos; const side = o.side ?? 1, d0 = o.dist ?? 2.3, size = o.size ?? 0.45, tall = o.tall ?? 1, up = o.up ?? 1; const base = o.ang ?? 118;
  const fa = Math.atan2(-Math.sin(pl.yaw), -Math.cos(pl.yaw)); const cam = g.camera && pl.camMode !== 'first' ? g.camera.position : null; let best = null;
  for (const s of [side, -side]) for (const da of [0, 16, -16, 34, 50]) for (const dd of [0, 0.8, 1.7]) {
    const a = fa - s * (base + da) * Math.PI / 180, dist = d0 + dd; const x = P.x + Math.sin(a) * dist, z = P.z + Math.cos(a) * dist; const ix = Math.floor(x), iz = Math.floor(z);
    const y = standY(w, ix, iz, P.y, Math.max(1, up), 3, tall); if (y < 0) continue;
    if (size > 0.9) { let ok = true; const r = Math.ceil(size); for (let i = -r; i <= r && ok; i += r) for (let k = -r; k <= r && ok; k += r) { const q = standY(w, ix + i, iz + k, y, 2, 3, 3); if (q < 0) ok = false; } if (!ok) continue; }
    let c = Math.hypot(x - pos.x, z - pos.z) * 0.22 + (s !== side ? 1.1 : 0) + Math.abs(da) * 0.02 + dd * 0.45 + Math.abs(y - P.y) * 0.5;
    if (y % 1 !== 0) c += 2.5; if (size < 0.9 && narrow(w, ix, Math.floor(y), iz)) c += 3; if (cam && seg(x, z, cam.x, cam.z, P.x, P.z) < 0.45 + size) c += 3;
    const q = g.buildCell; if (q && Math.hypot(x - q.x - 0.5, z - q.z - 0.5) < 0.9 + size) c += 3;
    if (o.others) for (const t of o.others) { const k = Math.hypot(x - t.pos.x, z - t.pos.z) - size - (t.size || 0.45); if (k < 0.35) c += 2.2 - k; }
    if (!best || c < best.c) best = { c, x, y, z };
  }
  // no room there (a ledge, a peak, a narrow path): anywhere at all that isn't in front of you, further off or a few steps lower
  if (!best) for (const s of [side, -side]) for (let k = 84; k <= 180; k += 16) for (let dd = 0; dd <= 7; dd += 1.4) {
    const a = fa - s * k * Math.PI / 180, dist = d0 + dd, x = P.x + Math.sin(a) * dist, z = P.z + Math.cos(a) * dist; const y = standY(w, Math.floor(x), Math.floor(z), P.y, up + 2, 7, tall); if (y < 0) continue;
    let c = Math.hypot(x - pos.x, z - pos.z) * 0.22 + (s !== side ? 0.8 : 0) + dd * 0.4 + Math.abs(y - P.y) * 0.4 + Math.abs(k - base) * 0.02; if (cam && seg(x, z, cam.x, cam.z, P.x, P.z) < 0.45 + size) c += 3;
    if (o.others) for (const t of o.others) { const q = Math.hypot(x - t.pos.x, z - t.pos.z) - size - (t.size || 0.45); if (q < 0.35) c += 2.2 - q; }
    if (!best || c < best.c) best = { c, x, y, z };
  }
  return best;
}
// everyone walking with you right now, so friends don't queue up in the same spot
export function followers(g, self) {
  const out = []; if (g.pets) for (const p of g.pets.list) if (p !== self && p.with && p.root.visible) out.push({ pos: p.esc && p.esc.spot ? p.esc.spot : p.pos, size: p.wide || 0.45 });
  const c = g.companion; if (c && c !== self && c.root && c.root.visible) out.push({ pos: c.esc && c.esc.spot ? c.esc.spot : c.pos, size: Math.min(1.2, c.radius || 0.45) }); return out;
}
// is the crosshair on this friend?
export function aimedAt(g, pos, height = 0.8, size = 0.5) {
  const c = g.camera; if (!c) return false; const dx = pos.x - c.position.x, dy = pos.y + height * 0.5 - c.position.y, dz = pos.z - c.position.z, L = Math.hypot(dx, dy, dz); if (L < 0.4) return false;
  const e = c.matrixWorld.elements; const dot = -(dx * e[8] + dy * e[9] + dz * e[10]) / L; if (dot <= 0) return false; return Math.acos(Math.min(1, dot)) < Math.atan2(Math.max(size, height * 0.5) + 0.12, L);
}
// keeps one friend at your side: only walks when it's left behind or in the way, so turning your head doesn't make everyone run about
export class Escort {
  constructor(o = {}) { this.o = o; this.spot = null; this.t = 0; this.way = 0; this.ax = 0; this.az = 0; this.stuck = false; }
  reset() { this.spot = null; this.way = 0; this.t = 0; }
  update(g, self, dt, stay = false) {
    const o = this.o, pl = g.player, P = pl.pos; const dx = self.pos.x - P.x, dz = self.pos.z - P.z, d = Math.hypot(dx, dz); const lead = Math.hypot(pl.vel.x, pl.vel.z);
    const w = inTheWay(g, self.pos, o.size); this.w = w;
    // looking straight at a friend while standing still means "come here, good girl": it waits a moment for a cuddle before stepping aside
    const cuddle = w === 2 && lead < 0.3 && d < 3.4 && !g.focusOther && aimedAt(g, self.pos, self.height || 0.8, o.size); const patience = cuddle ? 2.6 : w === 3 ? 0.05 : w === 4 ? 1.3 : 0.3;
    this.way = w ? this.way + dt : 0; if (w === 4 && lead > 0.6) this.way = Math.max(this.way, 1.31); const move = this.way > patience; const far = !stay && d > (o.dist || 2.3) + (o.leash || 1.6); this.t -= dt;
    if (far || move) { if (this.t <= 0 || !this.spot) { this.t = 0.32; this.ax = P.x; this.az = P.z; const s = escortSpot(g, self.pos, { ...o, others: followers(g, self) }); this.stuck = !s; if (s) this.spot = s; } }
    else if (this.spot && !stay && this.t <= 0 && Math.hypot(P.x - this.ax, P.z - this.az) > 0.9) { this.t = 0.32; this.ax = P.x; this.az = P.z; const s = escortSpot(g, self.pos, { ...o, others: followers(g, self) }); if (s) this.spot = s; }
    const s = this.spot; if (!s) return null;
    // shut in (a pit, a tiny room) and still right in front of you: hop over to the free side
    if (w && w !== 4 && this.way > 3.2 && self.nav && self.nav.blocked) { self.pos.set(s.x, s.y + (self.flying ? self.sp.hover : 0), s.z); self.nav.reset(); this.reset(); if (g.vfx) g.vfx.burst('sparkle', self.pos, 8); return null; }
    if (Math.hypot(s.x - self.pos.x, s.z - self.pos.z) < 0.42) { this.spot = null; return null; }
    this.hurry = w && w !== 4 ? 1.5 : 1; return s;
  }
}
