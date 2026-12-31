// Ships and friends: everybody sails their own ship, and everybody sees all of them, can walk about on them and fight side by side. The pirates, the whales
// and the serpent live on the device of whoever opened the island; the others are told where they are, and send back what they hit.
import { Ship, code, decode } from './ship.js';
import { angleDiff, clamp, damp } from '../util.js';

const R = Math.round, num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : 0, a, b);
export class ShipNet {
  constructor(g, F) { this.g = g; this.F = F; this.out = []; this.friends = new Map(); this.t = 0; this.t2 = 0; this.ids = 0; }
  get on() { const n = this.g.net; return !!(n && n.active); } get lead() { return !(this.g.net && this.g.net.isGuest); }
  say(d) { if (this.on) this.out.push(d); }
  flush() { if (!this.out.length) return; if (!this.on) { this.out.length = 0; return; } if (this.g.net.applying) return; for (const m of this.out.splice(0)) this.g.war.tell({ k: 'sh', ...m }); }
  ships() { const L = []; for (const f of this.friends.values()) if (f.S && f.S.alive) L.push(f.S); return L; }
  // is a friend walking about on this ship?
  crewOn(S) { const n = this.g.net; if (!this.on) return false; for (const r of n.remotes.values()) if (r.onHull === S.hull) return true; return false; }
  byId(id) { return this.F.L.find((q) => q.id === id); }
  // how far is it to the nearest player? (what sails near a friend must stay, also when I am far away)
  gap(x, z) { const P = this.g.player.pos; let d = Math.hypot(x - P.x, z - P.z); if (this.on) for (const r of this.g.net.remotes.values()) if (r.has && r.pos) d = Math.min(d, Math.hypot(x - r.pos.x, z - r.pos.z)); return d; }

  // ---------------------------------------------------------------- what I tell the others
  send(dt) {
    const F = this.F, S = F.mine; this.t -= dt; this.t2 -= dt; if (this.t <= 0 && S) { const still = S.speed < 0.2 && !S.q.length && S.alt < 0.1 && S.down <= 0; this.t = still ? 1.2 : 0.14; this.say({ a: 's', c: code(S.o), n: this.g.heroName || '', p: [R(S.pos.x * 20), R(S.alt * 20), R(S.pos.z * 20), R(S.h * 200), R(S.sf * 100), R(S.speed * 20), R((S.hp / S.max) * 100), S.down > 0 ? 1 : 0] }); }
    if (!this.lead || this.t2 > 0) return; this.t2 = 0.17; const L = []; for (const q of F.L) { if (!q.id) q.id = ++this.ids; L.push([q.id, code(q.o), R(q.pos.x * 20), R(q.pos.z * 20), R(q.h * 200), R(q.sf * 100), R(q.speed * 20), Math.max(q.down > 0 ? 0 : 1, R((q.hp / q.max) * 100)), (q.weak ? 1 : 0) | (q.boarding ? 2 : 0) | (q.done ? 4 : 0) | (q.down > 0 ? 8 : 0), q.lvl || 1, q.capName || '']); } const W = F.beasts.W.map((w) => [w.id, R(w.x * 20), R(w.y * 20), R(w.z * 20), R(w.h * 200), R(w.sp * 20), w.alive ? Math.max(1, R((w.hp / w.max) * 100)) : 0]), s = F.beasts.S; this.say({ a: 'e', L, W, S: s ? [R(s.x * 20), R(s.y * 20), R(s.z * 20), R(s.h * 200), R(s.open * 100), s.alive ? Math.max(1, R((s.hp / s.max) * 100)) : 0, s.mode === 'up' ? 1 : 0, R(s.max)] : 0 });
  }
  // ---------------------------------------------------------------- what they tell me
  hear(from, d) {
    const F = this.F, g = this.g, me = g.net.myId; if (d.a === 's' && Array.isArray(d.p)) { this.friend(from, d); return true; }
    if (d.a === 'e' && !this.lead) { this.pirates(d); return true; } if (d.a === 'q' && Array.isArray(d.f) && Array.isArray(d.v)) { F.beasts.ghost(d.f, d.v); return true; }
    if (d.a === 'h') { const n = num(d.n, 0, 400); if (d.w === 'f' && d.i === me && F.mine) F.mine.hit(n, Array.isArray(d.f) ? { x: +d.f[0], y: +d.f[1], z: +d.f[2] } : null, { by: 'friend' }); else if (this.lead && d.w === 'p') { const q = this.byId(d.i); if (q) q.hit(n, Array.isArray(d.f) ? { x: +d.f[0], y: +d.f[1], z: +d.f[2] } : null, { by: 'player', friend: from }); } else if (this.lead && d.w === 'w') { const w = F.beasts.W.find((e) => e.id === d.i); if (w) F.beasts.hitWhale(w, n, { harpoon: true }); } else if (this.lead && d.w === 's') F.beasts.hitSerpent(n, {}); return true; }
    if (d.a === 'b' && this.lead) { const q = this.byId(d.i); if (q && q.alive && q.weak && !q.boarding) F.boarded(q, true); return true; } if (d.a === 'k' && this.lead) { const q = this.byId(d.i); if (q) { q.byMe = false; if (d.q === 'keep') q.gone = true; else if (d.q === 'go') { q.brain.st = 'gone'; q.weak = q.boarding = q.done = false; q.leave = 60; q.v.hp = q.max * 0.6; } else q.sink(); } return true; }
    if (d.a === 't') { const q = this.byId(d.i); if (q && g.player.hull === q.hull && !q.done) F.taken(q); else if (q) q.done = true; return true; } return true;
  }
  friend(id, d) {
    const g = this.g, p = d.p.map((v) => num(v, -9999, 99999)), c = d.c & 127; let f = this.friends.get(id); if (!f) this.friends.set(id, (f = { S: null, c: -1 })); f.seen = 0; if (p[7] && f.S) { if (f.S.down <= 0) f.S.sink(); return; } if (p[7]) return; let on = false; if (f.S && (f.c !== c || f.S.gone)) { on = g.player.hull === f.S.hull; f.S.dispose(); f.S = null; }
    const T = { x: p[0] / 20, alt: p[1] / 20, z: p[2] / 20, h: p[3] / 200, sf: p[4] / 100, sp: p[5] / 20 }; if (!f.S) { f.c = c; const r = g.net.remotes.get(id), n = String(d.n || (r && r.name) || 'Your friend').slice(0, 14), S = (f.S = new Ship(g, { ...decode(c), look: 0, x: T.x, z: T.z, h: T.h, side: 0, name: `${n}'s ship` })); S.captain = n; S.hull.key = 'f' + id; S.v.free0 = true; S.v.ghost = true; S.foreign = (n2, q) => { if (q && (q.by === 'player' || q.by === 'friend')) return; this.say({ a: 'h', w: 'f', i: id, n: R(n2) }); }; if (on) this.F.visit(S); /* (a bigger ship under your feet) */ } f.S.to = T; f.S.v.hp = Math.max(1, (p[6] / 100) * f.S.max);
  }
  pirates(d) {
    const F = this.F, g = this.g, seen = new Set(); for (const e of Array.isArray(d.L) ? d.L.slice(0, 8) : []) { if (!Array.isArray(e)) continue; const id = e[0] | 0, p = e.map((v) => num(v, -99999, 99999)); seen.add(id); let q = this.byId(id); if (!q) { if (p[8] & 8) continue; q = new Ship(g, { ...decode(p[1] & 127), x: p[2] / 20, z: p[3] / 20, h: p[4] / 200, side: 1, name: 'Pirates' }); q.id = id; q.hull.key = 'p' + id; q.lvl = p[9]; q.capName = q.name = String(e[10] || 'Pirates').slice(0, 24); q.crew = []; q.crewed = true; q.brain = { st: 'cruise' }; q.v.ghost = true; q.foreign = (n, o) => { if (!o || o.by === 'player') this.say({ a: 'h', w: 'p', i: id, n: R(n), f: o && o.from ? [R(o.from.x), R(o.from.y), R(o.from.z)] : 0 }); if (n > 8 && o && o.from) q.hole(o.from); }; q.onSink = () => F.sunk(q); F.L.push(q); } q.to = { x: p[2] / 20, z: p[3] / 20, h: p[4] / 200, sf: p[5] / 100, sp: p[6] / 20, alt: 0 }; q.v.hp = Math.max(p[8] & 8 ? 0 : 1, (p[7] / 100) * q.max); const was = q.weak; q.weak = !!(p[8] & 1); q.boarding = !!(p[8] & 2); if (q.weak && !was && Math.hypot(q.pos.x - g.player.pos.x, q.pos.z - g.player.pos.z) < 90) g.ui.toast(`${q.capName}'s ship can't get away any more. Jump aboard!`, 'good'); if (p[8] & 8 && q.down <= 0) q.sink(); } for (const q of F.L) if (q.foreign && !seen.has(q.id) && q.down <= 0) q.gone = true;
    // whales and the serpent
    const B = F.beasts, ws = new Set(); for (const e of Array.isArray(d.W) ? d.W.slice(0, 4) : []) { if (!Array.isArray(e)) continue; const p = e.map((v) => num(v, -99999, 99999)); ws.add(p[0]); let w = B.W.find((q) => q.id === p[0]); if (!w) { if (!p[6]) continue; w = B.whale({ x: p[1] / 20, z: p[3] / 20 }); w.id = p[0]; w.foreign = (n) => this.say({ a: 'h', w: 'w', i: w.id, n: R(n) }); } w.to = { x: p[1] / 20, y: p[2] / 20, z: p[3] / 20, h: p[4] / 200, sp: p[5] / 20 }; w.hp = (p[6] / 100) * w.max; if (!p[6] && w.alive) B.tired(w, Math.hypot(w.x - g.player.pos.x, w.z - g.player.pos.z) < 60); } for (const w of B.W) if (!ws.has(w.id) && w.alive) w.gone = true;
    if (Array.isArray(d.S)) { const p = d.S.map((v) => num(v, -99999, 99999)); if (!B.S && p[5]) { B.rise(true); } const s = B.S; if (s) { s.foreign = (n) => this.say({ a: 'h', w: 's', n: R(n) }); s.to = { x: p[0] / 20, y: p[1] / 20, z: p[2] / 20, h: p[3] / 200, o: p[4] / 100 }; s.max = p[7] || s.max; s.hp = (p[5] / 100) * s.max; s.mode = p[6] ? 'up' : 'ring'; if (!p[5] && s.alive) B.beaten(Math.hypot(s.x - g.player.pos.x, s.z - g.player.pos.z) < 80); } } else if (B.S && B.S.foreign && B.S.alive) B.away();
  }
  // a ship that belongs to somebody else: it glides to where it is said to be
  move(S, dt) {
    const T = S.to; if (S.down > 0) { S.go(dt); return; } if (T) { const k = 1 - Math.exp(-5 * dt); T.x += Math.sin(T.h) * T.sp * dt; T.z += Math.cos(T.h) * T.sp * dt; if (Math.hypot(T.x - S.pos.x, T.z - S.pos.z) > 30) { S.pos.x = T.x; S.pos.z = T.z; S.v.h = T.h; if (this.g.player.hull === S.hull) this.g.player.camInit = false; else S.hull.moved = false; /* (whoever stands on her comes along) */ } S.pos.x += (T.x - S.pos.x) * k; S.pos.z += (T.z - S.pos.z) * k; const e = angleDiff(S.v.h, T.h); S.v.h += e * k; S.alt += (T.alt - S.alt) * k; S.sf = damp(S.sf, T.sf, 4, dt); S.v.speed = T.sp; S.v.vel.set(Math.sin(S.v.h) * T.sp, 0, Math.cos(S.v.h) * T.sp); S.t += dt; S.place(dt, clamp(e * 2, -0.4, 0.4)); }
  }
  glide(dt) { for (const f of this.friends.values()) if (f.S && !f.S.gone) this.move(f.S, dt); }
  update(dt) {
    if (this.on) this.send(dt); for (const [id, f] of this.friends) { f.seen += dt; const gone = !this.on || !this.g.net.remotes.has(id) || f.seen > 9; if (gone) { if (f.S) f.S.dispose(); this.friends.delete(id); continue; } if (f.S && f.S.gone) { f.S.dispose(); f.S = null; } } if (!this.on || this.lead) { for (const q of this.F.L) if (q.foreign) q.gone = true; } this.flush();
  }
  clear() { for (const f of this.friends.values()) if (f.S) f.S.dispose(); this.friends.clear(); this.out.length = 0; }
}
