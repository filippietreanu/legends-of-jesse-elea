// A dragon with a heart. Every dragon has a character of its own (it shows in how it walks, flies, sounds, plays and fights, and in
// the food it dreams about) and a bond with you that only ever grows: feed it by hand, stroke it, play with it, fly together and win
// fights side by side. Each new level of the bond unlocks one of the three flying tricks its kind can learn. At the last one it can
// fly faster than sound, comes when you whistle and catches you when you fall.
import * as THREE from 'three';
import { B, IS_SOLID, isLeaves } from './blocks.js';
import { clamp, rand, randInt } from './util.js';
import { W, D, H, SEA } from './world.js';
import { BALAUR_TRICKS, balaurTricks } from './drac/balaur.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();

// ---------------------------------------------------------------- characters
// food: what it loves most · voice: pitch · walk: how fast it goes · fly: turn, lean, dive (speed it picks up), keep (how fast it
// loses that speed again), flap (how often), amp (how deep) · fight: range, rate, dmg · acts: what it does when nothing happens
export const PERS = {
  brave: { name: 'Brave', icon: 'shield', line: 'Stands guard over you, and is first into every fight.', food: 'cooked_fish', voice: 0.88, vol: 1.1, walk: 1.08, neck: -0.1, tail: 1, fly: { turn: 1, lean: 1.05, dive: 1.35, keep: 1, flap: 1, amp: 1.05, top: 1.02 }, fight: { range: 0.75, rate: 1.15, dmg: 1.1 }, acts: { guard: 6, show: 1, shake: 2, stretch: 1, nuzzle: 2, look: 2 } },
  cheeky: { name: 'Cheeky', icon: 'grin', line: 'Always up to something. Loves rolling through the air and teasing the cats.', food: 'cupcake', voice: 1.22, vol: 1, walk: 1.18, neck: 0, tail: 1.9, fly: { turn: 1.28, lean: 1.3, dive: 1.1, keep: 1, flap: 1.25, amp: 1, top: 1 }, fight: { range: 1, rate: 1.45, dmg: 0.8 }, acts: { bow: 5, spin: 4, hop: 4, sneeze: 2, roll: 3, tease: 4, nuzzle: 1 } },
  shy: { name: 'Shy', icon: 'hide', line: 'Hides behind you when something new comes by. When you need it, it forgets to be afraid.', food: 'berry', voice: 1.28, vol: 0.6, walk: 0.96, neck: 0.22, tail: 0.6, fly: { turn: 0.92, lean: 0.75, dive: 0.95, keep: 1, flap: 1.1, amp: 0.9, top: 1 }, fight: { range: 1.35, rate: 1, dmg: 0.9 }, acts: { hide: 4, preen: 3, look: 4, nuzzle: 5, yawn: 1 } },
  proud: { name: 'Proud', icon: 'crown', line: 'Walks like a king, and loves it when you look.', food: 'sushi', voice: 0.8, vol: 1, walk: 0.92, neck: -0.26, tail: 0.8, fly: { turn: 0.95, lean: 0.95, dive: 1.1, keep: 0.9, flap: 0.8, amp: 1.25, top: 1.05 }, fight: { range: 1.1, rate: 0.75, dmg: 1.4 }, acts: { show: 7, preen: 5, guard: 2, shake: 1, stretch: 1 } },
  greedy: { name: 'Greedy', icon: 'pizza', line: 'Thinks about food all day long, and has a nose for berries.', food: 'pizza', voice: 0.95, vol: 1, walk: 1, neck: 0.08, tail: 1.2, fly: { turn: 1, lean: 1, dive: 1.05, keep: 1.05, flap: 1.1, amp: 1, top: 0.98 }, fight: { range: 0.9, rate: 1, dmg: 1 }, acts: { sniff: 8, scratch: 3, yawn: 1, look: 1, nuzzle: 2, roll: 1 } },
  sleepy: { name: 'Sleepy', icon: 'moon', line: 'Yawns, stretches and naps wherever it stands. Nobody glides as far as this one.', food: 'smoothie', voice: 0.86, vol: 0.8, walk: 0.88, neck: 0.12, tail: 0.6, fly: { turn: 0.9, lean: 0.85, dive: 1, keep: 0.5, flap: 0.6, amp: 1.1, top: 0.98 }, fight: { range: 1.05, rate: 0.85, dmg: 1 }, acts: { yawn: 7, stretch: 4, scratch: 2, nuzzle: 2, roll: 1 } },
};
export const PERS_KEYS = Object.keys(PERS);
// the same dragon always gets the same character (for dragons from before v1.18); `used` keeps two dragons of one family different
export function persFor(name, color, used = []) { let h = 7; for (const c of `${name}|${color}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = 0; i < 6; i++) { const k = PERS_KEYS[(h + i) % 6]; if (!used.includes(k)) return k; } return PERS_KEYS[h % 6]; }
export function newPers(used = []) { const free = PERS_KEYS.filter((k) => !used.includes(k)); const L = free.length ? free : PERS_KEYS; return L[Math.floor(Math.random() * L.length)]; }

// ---------------------------------------------------------------- the bond
export const BOND = [0, 30, 90, 190, 330];
export const BOND_NAME = ['Getting to know you', 'Good friends', 'Best friends', 'Flying partners', 'One heart'];
export const levelOf = (b) => { let l = 1; for (let i = 1; i < 5; i++) if (b >= BOND[i]) l = i + 1; return l; };
export const bondPart = (b) => { const l = levelOf(b); return l >= 5 ? 1 : (b - BOND[l - 1]) / (BOND[l] - BOND[l - 1]); };

// ---------------------------------------------------------------- three flying tricks for every kind, learned at bond level 2, 3 and 4
export const TRICKS = {
  ember: [{ k: 'meteor', name: 'Meteor Dive', icon: 'meteor', cd: 9, desc: 'Falls out of the sky wrapped in fire and lands with a bang.' }, { k: 'ring', name: 'Ring of Fire', icon: 'firering', cd: 9, desc: 'A ring of flames bursts out all around you.' }, { k: 'phoenix', name: 'Phoenix Flight', icon: 'phoenix', cd: 22, desc: 'Burning wings: much faster, and whatever comes close gets burnt.' }],
  frost: [{ k: 'bridge', name: 'Ice Bridge', icon: 'icebridge', cd: 9, desc: 'Fly over water and it freezes into a bridge you can walk on.' }, { k: 'blizzard', name: 'Blizzard', icon: 'blizzard', cd: 16, desc: 'A snowstorm around you that freezes every monster in it.' }, { k: 'icicles', name: 'Icicle Rain', icon: 'icicle', cd: 13, desc: 'Icicles fall from the sky where you look.' }],
  gold: [{ k: 'dash', name: 'Lightning Dash', icon: 'dash', cd: 6, desc: 'Zips forward like a flash of lightning.' }, { k: 'field', name: 'Thunder Ball', icon: 'thunderball', cd: 15, desc: 'A crackling ball of lightning around you both.' }, { k: 'storm', name: 'Thunderstorm', icon: 'storm', cd: 26, desc: 'Calls a real storm. Lightning finds every monster around.' }],
  forest: [{ k: 'rain', name: 'Healing Rain', icon: 'healrain', cd: 20, desc: 'A warm green rain that makes everyone under it better.' }, { k: 'bloom', name: 'Flower Trail', icon: 'bloom', cd: 16, desc: 'Fly low and flowers, berries and crops grow behind you.' }, { k: 'twister', name: 'Leaf Twister', icon: 'twister', cd: 14, desc: 'A whirlwind of leaves that sweeps monsters off their feet.' }],
  star: [{ k: 'blink', name: 'Blink', icon: 'blink', cd: 5, desc: 'Gone! And there you are again, a good way further on.' }, { k: 'cloak', name: 'Star Cloak', icon: 'cloak', cd: 22, desc: 'You both turn into starlight, and monsters can\'t see you.' }, { k: 'starfall', name: 'Shooting Stars', icon: 'starfall', cd: 16, desc: 'Stars fall on monsters and send them to sleep.' }],
  balaur: BALAUR_TRICKS,
};
export const trickOf = (color, k) => (TRICKS[color] || TRICKS.ember).findIndex((t) => t.k === k);
const r1 = (v) => Math.round(v * 10) / 10;

export class Tricks {
  constructor(g) { this.g = g; this.on = []; this.melt = []; }
  // the button (or key 1, 2, 3) for one of its tricks
  use(d, i) {
    const g = this.g, T = (TRICKS[d.color] || TRICKS.ember)[i]; if (!T || g.riding !== d || d.injured) return false;
    if (d.level < i + 2) { g.ui.toast(`${T.name}: ${d.name} learns it when you are ${BOND_NAME[i + 1].toLowerCase()}`, 'fail'); g.audio.sfx('miss'); return false; }
    if (d.cds[i] > 0 || d.auto) return false;
    if (this['do_' + T.k](d, i) === false) return false; d.cds[i] = T.cd; d.love(2, 'trick', 6); g.ui.trickName && g.ui.trickName(T.name); d.voice('attack'); if (g.quests) g.quests.add('trick', 1); return true;
  }
  add(T, tick, end) { this.on.push({ t: 0, T, tick, end }); }
  clear() { for (const e of this.on) if (e.end) try { e.end(); } catch (er) { /* the island is going anyway */ } this.on = []; if (this.g.shows) this.g.shows.clear(); this.unfreeze(true); if (this.g.lights) for (const k of ['trick', 'trick2']) this.g.lights.clearExtra(k); this.g.cloakT = 0; }
  update(dt) {
    for (let i = this.on.length - 1; i >= 0; i--) { const e = this.on[i]; e.t += dt; let keep = true; try { keep = e.tick(dt, e.t, e.t / e.T) !== false; } catch (er) { keep = false; console.error('trick', er); } if (!keep || e.t >= e.T) { this.on.splice(i, 1); if (e.end) e.end(); } }
    if (this.melt.length) this.unfreeze(false, dt); if (this.g.cloakT > 0) this.g.cloakT -= dt;
  }
  // a friend's dragon did a trick: the same show on this screen, without the hits (those are counted where the monsters live)
  show(m, r) { const at = new THREE.Vector3(+m.p[0] || 0, +m.p[1] || 0, +m.p[2] || 0), to = Array.isArray(m.q) ? new THREE.Vector3(+m.q[0] || 0, +m.q[1] || 0, +m.q[2] || 0) : at; const follow = () => (r && r.mount && r.ride === 'dragon' ? r.mount.pos : at); const fn = this['fx_' + m.k]; if (fn) fn.call(this, { at, to, h: +m.h || 0, follow, ghost: true }); }
  tell(k, at, to, h) { const n = this.g.net; if (n && n.active) n.fx('trick', { k, p: [r1(at.x), r1(at.y), r1(at.z)], q: to ? [r1(to.x), r1(to.y), r1(to.z)] : undefined, h: r1(h || 0) }); }
  // everything near `at` feels it: monsters are hurt, wild Voxlings only get dizzy.  tall: also everything up to so far below
  hit(at, r, dmg, o = {}) {
    const g = this.g; let n = 0;
    if (g.monsters) for (const m of [...g.monsters.list]) { if (!m.alive || m.leaving) continue; const R = r + (m.radius || 0.5), c = m.center(tv), d = o.tall ? (c.y > at.y - o.tall && c.y < at.y + 7 ? Math.hypot(c.x - at.x, c.z - at.z) : 1e9) : c.distanceTo(at); if (d > R) continue; m.hurt(Math.max(1, Math.round(dmg * (1 - 0.4 * d / R))), { from: at, by: 'dragon', ...o }); n++; }
    if (o.dizzy) for (const c of g.spawner.list) if (c.wild && !c.busy && c.root.visible && c.center(tv).distanceTo(at) < r) g.combat.dizzy(c, 7, at); if (g.pvp && o.duel !== false) g.pvp.blast(at, r * 0.55); return n;
  }
  monstersNear(at, r) { const g = this.g; return g.monsters ? g.monsters.list.filter((m) => m.alive && !m.leaving && m.pos.distanceTo(at) < r) : []; }
  groundY(x, z, y = H + 30) { const w = this.g.world; if (x < 1 || z < 1 || x > W - 2 || z > D - 2) return SEA + 1; const f = w.floorBelow(x, Math.min(H - 1, y), z, H); return w.get(Math.floor(x), SEA, Math.floor(z)) === B.WATER && f <= SEA + 1 ? SEA + 0.9 : f; }
  glow(x, y, z, vx, vy, vz, life, size, c, k = 1, grav = 0, drag = 1) { this.g.vfx.glow.add(x, y, z, vx, vy, vz, life, size, c[0] * k, c[1] * k, c[2] * k, grav, drag); }

  // ---------------------------------------------------------------- fire
  do_meteor(d) {
    const g = this.g, aim = g.combat.aim(90).point; const f0 = this.groundY(d.pos.x, d.pos.z, d.pos.y + 1); let up = d.pos.y - f0 < 14 ? 0.5 : 0, t = 0; const dir = new THREE.Vector3(); let aimed = false, shell = null; g.audio.sfx('whoosh', 0.8);
    d.auto = (dt) => {
      t += dt; d.safeT = 0.5; if (aimed) { shell.m.position.set(d.pos.x + dir.x * 2.6, d.pos.y + 1.3 + dir.y * 2.6, d.pos.z + dir.z * 2.6); } if (up > 0) { up -= dt; d.step(dt, d.vel.x * 0.9, 30, d.vel.z * 0.9); d.pitch = 0.9; d.tuckT = 0.4; return true; }
      if (!aimed) { aimed = true; dir.copy(aim).sub(d.pos); const flat = Math.hypot(dir.x, dir.z); if (dir.y > -flat * 0.55) dir.y = -Math.max(4, flat * 0.75); dir.normalize(); if (Math.hypot(dir.x, dir.z) > 0.05) d.h = Math.atan2(dir.x, dir.z); g.audio.sfx('roar', 0.9); g.audio.sfx('rocket'); this.tell('meteor', d.pos, null, d.h); shell = g.shows.shape('shell', 0, [5, 3.2, 0.7], [4, 0.7, 0.08], { scale: [9, 2.4], scroll: [0.6, -4.5], T: 4 }); shell.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate()); shell.m.scale.set(2.5, 8.5, 2.5); }
      const s = 50; d.vel.set(dir.x * s, dir.y * s, dir.z * s); d.vy = dir.y * s; const r = d.step(dt, dir.x * s, dir.y * s, dir.z * s); d.pitch = -1.05; d.tuckT = 0.3; d.roll += dt * 5; this.flames(d.pos, dir, 1);
      if (r.floor || r.hit || t > 3.2) { g.shows.drop(shell); d.roll = 0; d.vy = 12; d.vel.set(dir.x * 14, 12, dir.z * 14); d.onGround = false; const at = new THREE.Vector3(d.pos.x, d.pos.y, d.pos.z); this.fx_crash({ at }); this.tell('crash', at); this.hit(at, 8, 15, { fire: true, knock: 12, dizzy: true }); return false; }
      return true;
    };
  }
  flames(at, dir, k) { for (let i = 0; i < 9 * k; i++) { const u = rand(0, 1); this.glow(at.x + dir.x * 2 + rand(-0.9, 0.9), at.y + 1.4 + dir.y * 2 + rand(-0.8, 0.9), at.z + dir.z * 2 + rand(-0.9, 0.9), -dir.x * rand(4, 12) + rand(-2, 2), -dir.y * rand(4, 12) + rand(-1, 2), -dir.z * rand(4, 12) + rand(-2, 2), rand(0.3, 0.75), rand(0.3, 0.75), [3, 0.8 + u * 1.5, 0.15 + u * 0.3], 1, -1, 1.4); } if (Math.random() < 0.6) this.g.vfx.burst('smoke', tv.set(at.x, at.y + 1.5, at.z), 1); if (this.g.lights) this.g.lights.setExtra('trick', at.x, at.y + 1, at.z, 0xff8a30, 5, 18); }
  fx_meteor({ at, follow }) { this.add(1.6, () => { const p = follow ? follow() : at; this.flames(p, tv3.set(0, -0.8, 0), 0.7); }, () => this.g.lights && this.g.lights.clearExtra('trick')); }
  fx_crash({ at }) {
    const g = this.g; g.combat.explodeFx(at, 1.35); g.shows.shape('wall', 0, [5, 3, 0.6], [4, 0.6, 0.06], { scale: [22, 2], scroll: [0.3, -2.4], T: 0.95, tick: (e, k) => { const R = 1.5 + (1 - (1 - k) ** 2) * 10; e.m.position.set(at.x, at.y - 0.2, at.z); e.m.scale.set(R, 3.4 * (1 - k * 0.75), R); e.u.uA.value = 1 - k * k; } }); if (g.lights) g.lights.clearExtra('trick'); g.shake = Math.max(g.shake || 0, clamp(1.1 - at.distanceTo(g.player.pos) / 40, 0, 0.8));
    this.add(0.9, (dt, t, k) => { const R = 1 + k * 10; for (let i = 0; i < 16; i++) { const a = rand(0, 6.28), x = at.x + Math.cos(a) * R, z = at.z + Math.sin(a) * R; const y = this.groundY(x, z, at.y + 5); this.glow(x, y + 0.2, z, Math.cos(a) * 2, rand(1.5, 4), Math.sin(a) * 2, rand(0.3, 0.6), rand(0.3, 0.6) * (1.2 - k), [3, 1, 0.2], 1, -1, 1.5); } });
  }
  do_ring(d) { const at = d.pos.clone().setY(d.pos.y + 1.4); this.fx_ring({ at, follow: () => d.pos, d }); this.tell('ring', at); }
  fx_ring({ follow, d, ghost, at }) {
    const g = this.g; g.audio.sfx('fx_ember', 0.7); g.audio.sfx('whoosh', 0.7); const done = new Set(); for (const q of [0, 0.16]) g.shows.shape('wall', 0, [5, 3.1, 0.7], [4, 0.6, 0.06], { scale: [26, 2], scroll: [0.5, -2.2], T: 0.95 + q, tick: (e, k) => { const p = follow ? follow() : at, u = clamp((e.t - q) / 0.95, 0, 1), R = 2 + u * 13; e.m.visible = e.t > q; e.m.position.set(p.x, p.y - 0.6 - u * 3, p.z); e.m.scale.set(R, 4.4 - q * 9, R); e.m.rotation.y = u * 1.4; e.u.uA.value = (1 - u * u) * 1.15; } });
    this.add(0.95, (dt, t, k) => { const p = follow ? follow() : at, R = 2 + k * 13, y = p.y + 1.4; for (let i = 0; i < 34; i++) { const a = rand(0, 6.283); this.glow(p.x + Math.cos(a) * R, y + rand(-0.5, 0.5) - k * 2, p.z + Math.sin(a) * R, Math.cos(a) * 9, rand(-1, 2), Math.sin(a) * 9, rand(0.25, 0.5), rand(0.35, 0.7) * (1.25 - k * 0.7), [3, 0.7 + Math.random(), 0.15], 1, -0.5, 1.5); }
      if (g.lights) g.lights.setExtra('trick', p.x, y, p.z, 0xff8a30, 5, 10 + R); if (!ghost) for (const m of this.monstersNear(p, R + 3)) if (!done.has(m)) { done.add(m); m.hurt(9, { from: p.clone(), by: 'dragon', fire: true, knock: 9 }); } }, () => g.lights && g.lights.clearExtra('trick')); void d;
  }
  do_phoenix(d) { d.fastT = 9; d.fastK = 1.55; this.fx_phoenix({ follow: () => d.pos, h: () => d.h, d }); this.tell('phoenix', d.pos, null, d.h); }
  fx_phoenix({ follow, d, ghost }) {
    const g = this.g; let tick = 0; g.audio.sfx('fx_ember', 0.6); g.audio.sfx('evolve'); const id = 'phx' + Math.random();
    this.add(9, (dt) => { const p = follow(); const h = d ? d.h : 0; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = rand(0.35, 1), rx = -Math.cos(h) * s, rz = Math.sin(h) * s; this.glow(p.x + rx * u * 2.6 - Math.sin(h) * rand(0, 1.4), p.y + 1.5 + rand(-0.2, 0.5), p.z + rz * u * 2.6 - Math.cos(h) * rand(0, 1.4), rand(-0.6, 0.6), rand(0.5, 2), rand(-0.6, 0.6), rand(0.4, 0.9), rand(0.25, 0.55), [3, 0.9 + Math.random() * 1.2, 0.2], 1, -1, 1); } if (d) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = 0.55 + i * 0.6; (s < 0 ? d.parts.wingL : d.parts.wingR).localToWorld(tv2.set(s * u, 0.15, -0.6 - i * 0.05)); g.flightfx.ribbon(id + s + i, tv2, 0.55, [[2.6, 1.7, 0.4], [2.6, 0.9, 0.15], [2.4, 0.4, 0.05]][i], 0.55 - i * 0.08); }
      if (g.lights) g.lights.setExtra('trick', p.x, p.y + 1.5, p.z, 0xffa040, 5.5, 20); tick -= dt; if (!ghost && tick <= 0) { tick = 0.35; this.hit(p, 4.5, 4, { fire: true, knock: 7, duel: false, tall: 13 }); } }, () => g.lights && g.lights.clearExtra('trick'));
  }

  // ---------------------------------------------------------------- ice
  do_bridge(d) {
    const g = this.g, w = g.world; const fx = Math.sin(d.h), fz = Math.cos(d.h); let wet = false; for (let k = 0; k < 34 && !wet; k += 2) { const x = Math.floor(d.pos.x + fx * k), z = Math.floor(d.pos.z + fz * k); if (w.get(x, SEA, z) === B.WATER && w.get(x, SEA + 1, z) !== B.WATER) wet = true; }
    if (!wet) { g.ui.toast('Fly over the sea or a lake, and it freezes into a bridge', 'fail'); g.audio.sfx('miss'); return false; }
    const x0 = d.pos.x, z0 = d.pos.z; let k = 0; g.audio.sfx('freeze', 0.8); g.audio.sfx('fx_frost');
    this.add(2.6, (dt) => { const k1 = k + dt * 24; for (; k < k1; k += 0.7) { const x = x0 + fx * k, z = z0 + fz * k; for (let s = -1; s <= 1; s++) this.freeze(Math.floor(x - fz * s), Math.floor(z + fx * s)); if (Math.random() < 0.5) g.vfx.burst('ice', tv.set(x, SEA + 1.2, z), 4, { speed: 0.6 }); this.glow(d.pos.x + rand(-0.4, 0.4), d.pos.y + 1, d.pos.z + rand(-0.4, 0.4), fx * 14 + rand(-2, 2), -12, fz * 14 + rand(-2, 2), 0.5, 0.3, [1, 2, 3], 1, 0, 0.6); } if (Math.random() < dt * 5) g.audio.sfx('freeze', rand(0.6, 0.9)); });
  }
  // ice that turns back into water by itself after a while (and is saved as water)
  freeze(x, z) { const w = this.g.world; if (x < 1 || z < 1 || x > W - 2 || z > D - 2) return; if (w.get(x, SEA, z) !== B.WATER || w.get(x, SEA + 1, z) === B.WATER) return; if (!w.setBlock(x, SEA, z, B.ICE)) return; w.temp = w.temp || new Map(); w.temp.set((x * D + z) * H + SEA, B.WATER); this.melt.push([x, SEA, z, 150 + Math.random() * 25]); this.g.updateMapPixel(x, z); }
  unfreeze(all, dt = 0) { const w = this.g.world; let n = 0; for (let i = this.melt.length - 1; i >= 0; i--) { const m = this.melt[i]; m[3] -= dt; if (!all && (m[3] > 0 || n > 5)) continue; n++; this.melt.splice(i, 1); if (w.temp) w.temp.delete((m[0] * D + m[2]) * H + m[1]); if (w.get(m[0], m[1], m[2]) === B.ICE) { w.setBlock(m[0], m[1], m[2], B.WATER); this.g.updateMapPixel(m[0], m[2]); } } }
  do_blizzard(d) { this.fx_blizzard({ follow: () => d.pos }); this.tell('blizzard', d.pos); }
  fx_blizzard({ follow, ghost }) {
    const g = this.g; let tick = 0, a0 = 0; g.audio.sfx('fx_gale'); g.audio.sfx('fx_frost'); for (const [R, h, y, w] of [[12.5, 24, -17, 1], [9, 19, -13, -0.7], [5.5, 14, -9, 1.6]]) g.shows.shape('wall', 1, [1.5, 1.7, 1.9], [0.5, 0.8, 1.2], { scale: [26, 13], scroll: [w * 9, 0.4], a: 0, T: 7, tick: (e, k) => { const p = follow(); e.m.position.set(p.x, p.y + y, p.z); e.m.scale.set(R, h, R); e.u.uA.value = 0.5 * Math.min(1, e.t * 2, (7 - e.t) * 1.5); } });
    this.add(7, (dt, t) => { const p = follow(); a0 += dt * 4; for (let i = 0; i < 30; i++) { const a = a0 + rand(0, 6.28), R = rand(2.5, 12.5), y = rand(-13, 5); g.vfx.soft.add(p.x + Math.cos(a) * R, p.y + 1 + y, p.z + Math.sin(a) * R, -Math.sin(a) * 11, rand(-1.5, 1), Math.cos(a) * 11, rand(0.35, 0.8), rand(0.07, 0.17), 1, 1, 1, 0.5, 0.5); }
      if (Math.random() < dt * 2.5) g.audio.sfx('fx_gale'); tick -= dt; if (!ghost && tick <= 0) { tick = 0.6; this.hit(p, 13.5, 2, { freeze: 2.4, soft: true, duel: false, tall: 32 }); } void t; });
  }
  do_icicles(d) { const p = d.pos.clone(), to = this.target(d, 46); this.fx_icicles({ to }); this.tell('icicles', p, to); }
  fx_icicles({ to, ghost }) {
    const g = this.g; let n = 0; g.audio.sfx('fx_frost');
    this.add(3.4, (dt, t) => { while (n < 24 && t > n * 0.12) { n++; const a = rand(0, 6.28), R = Math.sqrt(Math.random()) * 6.5, x = to.x + Math.cos(a) * R, z = to.z + Math.sin(a) * R, y = this.groundY(x, z, to.y + 7), sz = rand(0.7, 1.5); g.shows.fall('ice', x, y, z, { size: sz, top: 26, T: 0.5, stay: 2.6, land: () => { g.vfx.burst('ice', tv.set(x, y + 0.3, z), 12); if (n % 2) g.audio.sfx('snip', 0.8); if (!ghost) this.hit(tv2.set(x, y + 0.6, z).clone(), 2.6, 6, { freeze: 1.8, dizzy: true }); } }); } });
  }
  // where you look, or the nearest monster around there
  target(d, range) { const g = this.g, a = g.combat.aim(range).point.clone(); let best = null, bd = 15; for (const m of this.monstersNear(a, 16)) { const q = m.pos.distanceTo(a); if (q < bd) { bd = q; best = m; } } if (best) a.copy(best.pos); else if (a.distanceTo(d.pos) > range - 1) a.y = this.groundY(a.x, a.z); a.x = clamp(a.x, 3, W - 3); a.z = clamp(a.z, 3, D - 3); return a; }

  // ---------------------------------------------------------------- lightning
  do_dash(d) {
    const g = this.g, from = d.pos.clone().setY(d.pos.y + 1.4); const P = g.player, cp = Math.cos(P.pitch * 0.8), dir = new THREE.Vector3(Math.sin(d.h) * cp, Math.sin(P.pitch * 0.8), Math.cos(d.h) * cp); let left = 28, t = 0; const seen = new Set(); g.audio.sfx('zap'); g.audio.sfx('whoosh', 1.3); this.g.post && this.g.post.flash(0.12);
    d.auto = (dt) => { t += dt; d.safeT = 0.4; d.tuckT = 0.25; const s = 105, go = Math.min(left, s * dt); left -= go; d.vel.set(dir.x * s, dir.y * s, dir.z * s); d.vy = 0; const r = d.step(go / s, dir.x * s, dir.y * s, dir.z * s); for (const m of this.monstersNear(d.pos, 5)) if (!seen.has(m)) { seen.add(m); m.hurt(10, { from: d.pos.clone(), by: 'dragon', freeze: 1.2, knock: 8 }); g.combat.zap(tv.set(d.pos.x, d.pos.y + 1.4, d.pos.z).clone(), m.center(tv2).clone()); } for (let i = 0; i < 8; i++) this.glow(d.pos.x + rand(-1.4, 1.4), d.pos.y + rand(0, 2.6), d.pos.z + rand(-1.4, 1.4), rand(-3, 3), rand(-3, 3), rand(-3, 3), rand(0.15, 0.4), rand(0.08, 0.2), [3, 2.8, 0.9], 1, 0, 2);
      if (left <= 0.01 || r.hit || t > 0.8) { const to = d.pos.clone().setY(d.pos.y + 1.4); this.fx_dash({ at: from, to }); this.tell('dash', from, to); d.vel.set(dir.x * 26, 0, dir.z * 26); d.vy = dir.y * 14; d.mom = Math.max(d.mom, 0.5); return false; } return true; };
  }
  fx_dash({ at, to, ghost }) { const g = this.g; g.audio.sfx('zap'); const me = !ghost && g.riding && g.riding.type === 'dragon' ? g.riding : null; let z = 0; this.add(0.9, (dt, t) => { z -= dt; if (z > 0) return; z = 0.06 + t * 0.12; const c = me ? me.pos : to, p = new THREE.Vector3(c.x + rand(-2, 2), c.y + rand(0, 2.6), c.z + rand(-2, 2)); g.shows.bolt(p, p.clone().add(tv.set(rand(-2.4, 2.4), rand(-1.6, 1.6), rand(-2.4, 2.4))), 0.06, [6, 5.4, 2.4], 0.2); }); for (let i = 0; i < 4; i++) g.shows.bolt(at.clone().add(tv.set(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6))), to.clone(), 0.17 - i * 0.03, [6, 5.4, 2.4], 0.4 + i * 0.08); this.add(0.4, () => { for (let i = 0; i < 10; i++) { const u = Math.random(); this.glow(at.x + (to.x - at.x) * u + rand(-0.5, 0.5), at.y + (to.y - at.y) * u + rand(-0.5, 0.5), at.z + (to.z - at.z) * u + rand(-0.5, 0.5), 0, rand(-1, 1), 0, 0.3, rand(0.1, 0.24), [3, 2.8, 1], 1, 0, 1); } }); if (g.lights) g.lights.flash(to.x, to.y, to.z, 0xfff0a0, 9, 24, 0.35); }
  do_field(d) { this.fx_field({ follow: () => d.pos }); this.tell('field', d.pos); }
  fx_field({ follow, ghost }) {
    const g = this.g; let z = 0; g.audio.sfx('shield'); g.audio.sfx('zap'); g.shows.shape('ball', 2, [3.4, 3.2, 1.5], [1.4, 1.3, 3], { scale: [14, 8], scroll: [1.3, 2.1], T: 8, tick: (e) => { const p = follow(); e.m.position.set(p.x, p.y + 1.4, p.z); const R = 4.3 * (1 + Math.sin(e.t * 9) * 0.03) * Math.min(1, e.t * 5); e.m.scale.setScalar(R); e.m.rotation.y = e.t; e.u.uA.value = 0.42 * Math.min(1, (8 - e.t) * 2); } });
    this.add(8, (dt) => { const p = tv3.copy(follow()).setY(follow().y + 1.4); for (let i = 0; i < 12; i++) { const u = rand(-1, 1), a = rand(0, 6.28), q = Math.sqrt(1 - u * u), R = 3.6; this.glow(p.x + Math.cos(a) * q * R, p.y + u * R, p.z + Math.sin(a) * q * R, -Math.sin(a) * 4, rand(-2, 2), Math.cos(a) * 4, rand(0.12, 0.3), rand(0.08, 0.2), [2.8, 2.7, 1.2], 1, 0, 0.5); }
      if (g.lights) g.lights.setExtra('trick', p.x, p.y, p.z, 0xfff0a0, 3.5 + Math.random() * 2.5, 15); z -= dt; if (z <= 0) { z = 0.4; const L = ghost ? [] : this.monstersNear(p, 21).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)); if (L.length) { const m = L[0]; g.shows.bolt(p.clone(), m.center(tv2).clone(), 0.12); g.audio.sfx('zap'); m.hurt(5, { from: p.clone(), by: 'dragon', freeze: 0.8, soft: true }); } else { const a = rand(0, 6.28), e = tv2.set(p.x + Math.cos(a) * 4.5, p.y + rand(-3, 3), p.z + Math.sin(a) * 4.5).clone(); if (Math.random() < 0.6) g.shows.bolt(p.clone(), e, 0.07, [6, 5.4, 2.4], 0.22); } } }, () => g.lights && g.lights.clearExtra('trick'));
  }
  do_storm(d) { this.fx_storm({ follow: () => d.pos }); this.tell('storm', d.pos); }
  fx_storm({ follow, ghost }) {
    const g = this.g, was = g.weather.forced; g.weather.force('storm'); g.audio.thunder && g.audio.thunder(0.1, 1); let z = 1.2;
    this.add(14, (dt) => { z -= dt; if (z > 0) return; z = rand(0.5, 1); const p = follow(), L = ghost ? [] : this.monstersNear(p, 44); let at, m = null; if (L.length) { m = L[Math.floor(Math.random() * L.length)]; at = m.pos.clone(); } else { const a = rand(0, 6.28), R = rand(9, 34); at = new THREE.Vector3(p.x + Math.cos(a) * R, 0, p.z + Math.sin(a) * R); at.y = this.groundY(at.x, at.z); }
      this.fx_bolt({ to: at }); if (!ghost) { this.tell('bolt', p, at); if (m) this.hit(at.clone().setY(at.y + 0.8), 3.6, 14, { freeze: 1.4, knock: 10 }); } }, () => { if (g.weather.forced === 'storm') g.weather.force(was === 'storm' ? null : was); });
  }
  fx_bolt({ to }) { const g = this.g, sky = new THREE.Vector3(to.x + rand(-5, 5), Math.max(H + 6, to.y + 40), to.z + rand(-5, 5)); g.shows.bolt(sky, to.clone(), 0.3, [8, 8.4, 10], 0.42); g.shows.bolt(sky.clone(), to.clone(), 0.14, [8, 8.4, 10], 0.3); g.audio.sfx('zap'); g.audio.sfx('boom', clamp(1 - to.distanceTo(g.player.pos) / 70, 0.15, 0.7)); g.vfx.burst('spark', tv.set(to.x, to.y + 0.4, to.z), 16); if (g.lights) g.lights.flash(to.x, to.y + 3, to.z, 0xdfe8ff, 12, 34, 0.35); }

  // ---------------------------------------------------------------- healing
  do_rain(d) { this.fx_rain({ follow: () => d.pos }); this.tell('rain', d.pos); }
  fx_rain({ follow, ghost }) {
    const g = this.g; let z = 0, fl = 0; g.audio.sfx('heal'); g.audio.sfx('fx_bloom'); g.shows.shape('wall', 1, [1.1, 2.6, 0.9], [0.5, 1.5, 0.3], { scale: [60, 2.2], scroll: [0, 3.4], T: 11, tick: (e) => { const p = follow(), f = this.groundY(p.x, p.z, p.y); e.m.position.set(p.x, f - 1, p.z); e.m.scale.set(12, Math.max(4, p.y - f + 3), 12); e.u.uA.value = 0.5 * Math.min(1, e.t, 11 - e.t); } }); g.shows.shape('wall', 1, [1.6, 2.6, 0.7], [0.5, 1.5, 0.3], { scale: [40, 2.2], scroll: [0, 2.8], T: 11, tick: (e) => { const p = follow(), f = this.groundY(p.x, p.z, p.y); e.m.position.set(p.x, f - 1, p.z); e.m.scale.set(6.5, Math.max(4, p.y - f + 3), 6.5); e.u.uA.value = 0.5 * Math.min(1, e.t, 11 - e.t); } });
    this.add(11, (dt) => { const p = follow(), R = 12; for (let i = 0; i < 20; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * R; this.glow(p.x + Math.cos(a) * r, p.y + rand(0, 3), p.z + Math.sin(a) * r, 0, -13, 0, rand(0.7, 1.4), rand(0.14, 0.28), i % 4 ? [0.8, 2.6, 0.9] : [2.8, 2.6, 0.9], 1, 0, 0); } if (g.lights) g.lights.setExtra('trick', p.x, p.y - 1, p.z, 0x8aff8a, 3, 18);
      z -= dt; if (z <= 0) { z = 1; const P = g.player.pos, inRain = Math.hypot(P.x - p.x, P.z - p.z) < R + 2; if (inRain && g.health && g.health.down <= 0) { if (!g.health.full) { g.health.heal(1); g.vfx.burst('heal', tv.set(P.x, P.y + 1, P.z), 8); } for (const m of g.team || []) if (m.hp > 0 && g.monStats) { const mx = g.monStats(m).hp; m.hp = Math.min(mx, m.hp + Math.ceil(mx * 0.06)); } } if (g.pets) for (const q of g.pets.list) if (q.root.visible && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < R + 2) { if (!q.injured && q.hp < q.maxHp) q.heal(0.1); } }
      if (!ghost) { fl -= dt; if (fl <= 0) { fl = 0.45; const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * R; this.grow(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, p.y); } } }, () => g.lights && g.lights.clearExtra('trick'));
  }
  // something grows here: a flower on bare grass, berries on an empty bush, ripe crops
  grow(x, z, y = H) {
    const g = this.g, w = g.world; x = Math.floor(x); z = Math.floor(z); if (x < 2 || z < 2 || x > W - 3 || z > D - 3) return false; const f = Math.floor(w.floorBelow(x + 0.5, Math.min(H - 2, y + 1), z + 0.5, 60)); if (f <= 0 || f > H - 3) return false; const under = w.get(x, f - 1, z), at = w.get(x, f, z);
    if (under === B.BUSH_EMPTY) { w.setBlock(x, f - 1, z, B.BERRY_BUSH); g.vfx.burst('leaf', tv.set(x + 0.5, f, z + 0.5), 8); return true; } if (g.farm && g.farm.grow && g.farm.grow(x, f, z)) { g.vfx.burst('leaf', tv.set(x + 0.5, f + 0.5, z + 0.5), 8); return true; }
    if (at !== B.AIR || (under !== B.GRASS && under !== B.MOSS) || (w.arenaAt && w.arenaAt(x, z, 0))) return false; const L = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_PINK, B.TALL_GRASS]; w.setBlock(x, f, z, L[randInt(0, L.length - 1)]); g.vfx.burst('leaf', tv.set(x + 0.5, f + 0.4, z + 0.5), 5, { speed: 0.5 }); g.vfx.burst('sparkle', tv.set(x + 0.5, f + 0.5, z + 0.5), 2); return true;
  }
  do_bloom(d) {
    const g = this.g; const f = this.groundY(d.pos.x, d.pos.z, d.pos.y + 1); if (d.pos.y - f > 26) { g.ui.toast('Fly lower, just over the treetops', 'fail'); g.audio.sfx('miss'); return false; } g.audio.sfx('fx_bloom'); let k = 0;
    this.add(12, (dt) => { const p = d.pos; for (let i = 0; i < 5; i++) g.vfx.cube(p.x + rand(-3.4, 3.4), p.y + rand(-0.6, 0.8), p.z + rand(-3.4, 3.4), rand(-1.6, 1.6), rand(-1, 1), rand(-1.6, 1.6), rand(1.6, 3), rand(0.14, 0.26), [0xff7ab8, 0xffd24a, 0xffffff, 0xff9ad0, 0x8ae0ff][randInt(0, 4)], 2.4, true, 0.7); for (let i = 0; i < 4; i++) { const c = [[3, 1, 1.6], [3, 2.4, 0.6], [1, 2.6, 0.8], [2.4, 1.4, 3]][randInt(0, 3)]; this.glow(p.x + rand(-3, 3), p.y + rand(-0.5, 1), p.z + rand(-3, 3), rand(-1, 1), -rand(3, 7), rand(-1, 1), rand(0.8, 1.8), rand(0.08, 0.16), c, 0.8, 0, 0.3); } k += dt * (10 + d.speed); while (k > 2.2) { k -= 2.2; this.grow(p.x + rand(-4, 4), p.z + rand(-4, 4), p.y); } if (Math.random() < dt * 1.5) g.audio.sfx('fx_bloom'); });
  }
  do_twister(d) { const to = this.target(d, 44); this.fx_twister({ to }); this.tell('twister', d.pos, to); }
  fx_twister({ to, ghost }) {
    const g = this.g, at = to.clone(); let z = 0; g.audio.sfx('fx_gale'); at.y = this.groundY(at.x, at.z, at.y + 6); for (const [R, h, w, a] of [[5.2, 16, 1.5, 0.95], [4, 14, 2.1, 0.8], [2.6, 12, 3, 0.7]]) g.shows.shape('funnel', 1, [0.75, 1.5, 0.5], [0.28, 0.62, 0.2], { scale: [10, 9], scroll: [w * 5, -1.2], a: 0, solid: true, T: 7, tick: (e) => { e.m.position.set(at.x + Math.sin(e.t * 2.4) * 0.5, at.y, at.z + Math.cos(e.t * 2) * 0.5); const q = Math.min(1, e.t * 1.6); e.m.scale.set(R * q, h * q, R * q); e.m.rotation.set(Math.sin(e.t * 1.7) * 0.07, 0, Math.cos(e.t * 1.3) * 0.07); e.u.uA.value = a * Math.min(1, e.t * 2, (7 - e.t) * 2); } });
    this.add(7, (dt, t) => { const a0 = t * 7; for (let i = 0; i < 18; i++) { const u = Math.random(), a = a0 + rand(0, 6.28), R = 0.7 + u * u * 4.6, y = at.y + u * 13; g.vfx.soft.add(at.x + Math.cos(a) * R, y, at.z + Math.sin(a) * R, -Math.sin(a) * 9, rand(1, 4), Math.cos(a) * 9, rand(0.3, 0.7), rand(0.14, 0.3), ...[[0.4, 0.85, 0.35], [0.6, 1, 0.4], [0.95, 0.8, 0.35], [0.3, 0.6, 0.25]][i % 4], 0, 0.6); } if (Math.random() < dt * 2) g.audio.sfx('fx_gale');
      const L = ghost ? [] : this.monstersNear(at, 24); let near = null, nd = 1e9; for (const m of L) { const q = Math.hypot(m.pos.x - at.x, m.pos.z - at.z); if (q < nd) { nd = q; near = m; } } if (near && nd > 1.5) { at.x += (near.pos.x - at.x) / nd * dt * 5; at.z += (near.pos.z - at.z) / nd * dt * 5; at.y = this.groundY(at.x, at.z, at.y + 5); }
      z -= dt; if (z <= 0 && !ghost) { z = 0.5; for (const m of L) if (Math.hypot(m.pos.x - at.x, m.pos.z - at.z) < 5 && m.pos.y - at.y < 13) { m.hurt(3, { from: tv.set(at.x + rand(-1, 1), at.y, at.z + rand(-1, 1)).clone(), by: 'dragon', knock: 3 }); if (m.vy !== undefined && !m.proxy) m.vy = 9; } } });
  }

  // ---------------------------------------------------------------- stardust
  do_blink(d) {
    const g = this.g, w = g.world, P = g.player, p = P.pitch * 0.85, cp = Math.cos(p), dir = tv.set(Math.sin(d.h) * cp, Math.sin(p), Math.cos(d.h) * cp).clone(); let leafy = false; const solid = (x, y, z) => { const b = w.get(Math.floor(x), Math.floor(y), Math.floor(z)); return IS_SOLID[b] && (leafy ? !isLeaves(b) : true); };
    // never into the middle of a tree top, unless there is nowhere else to go
    let to = null; for (let n = 0; n < 46 && !to; n += 1) { leafy = n >= 23; const k = 30 - (n % 23); const x = d.pos.x + dir.x * k, y = clamp(d.pos.y + dir.y * k, 2, H + 36), z = d.pos.z + dir.z * k; if (x < 5 || z < 5 || x > W - 5 || z > D - 5) continue; let ok = true; for (const [a, b, c] of [[0, 0.6, 0], [0, 1.8, 0], [0, 3, 0], [1.6, 1, 0], [-1.6, 1, 0], [0, 1, 1.8], [0, 1, -1.8]]) if (solid(x + a, y + b, z + c)) { ok = false; break; } if (ok) to = new THREE.Vector3(x, y, z); }
    if (!to) { g.ui.toast('No room to blink there', 'fail'); g.audio.sfx('miss'); return false; } const from = d.pos.clone(); d.pos.copy(to); d.vel.set(dir.x * 22, 0, dir.z * 22); d.vy = dir.y * 12; d.safeT = 0.5; d.onGround = false; P.camInit = false; this.fx_blink({ at: from, to }); this.tell('blink', from, to);
  }
  fx_blink({ at, to }) { const g = this.g; g.audio.sfx('portal', 1.4); g.audio.sfx('fx_lumen'); for (const [p, o] of [[at.clone(), 1], [to.clone(), 0]]) { g.shows.shape('ball', 2, [3, 1.8, 4.4], [2, 1, 3], { scale: [16, 9], scroll: [2, 1], T: 0.55, tick: (e, k) => { e.m.position.set(p.x, p.y + 1.4, p.z); e.m.scale.setScalar(o ? 3.6 * (1 - k) + 0.05 : 0.4 + k * 4.5); e.u.uA.value = 0.8 * (1 - k); } }); if (o) g.flightfx.boom(tv.set(p.x, p.y + 1.4, p.z), 0, 0, [1.2, 0.7, 2]); } for (const [p, out] of [[at, 1], [to, -1]]) for (let i = 0; i < 46; i++) { const u = rand(-1, 1), a = rand(0, 6.28), q = Math.sqrt(1 - u * u), s = rand(3, 9), R = out > 0 ? 0.4 : 3.4; this.glow(p.x + Math.cos(a) * q * R, p.y + 1.4 + u * R, p.z + Math.sin(a) * q * R, Math.cos(a) * q * s * out, u * s * out, Math.sin(a) * q * s * out, rand(0.35, 0.7), rand(0.1, 0.24), [[2, 1, 3], [3, 2.6, 3], [1, 2.6, 2.4]][i % 3], 1, 0, 1.2); } if (g.lights) { g.lights.flash(at.x, at.y + 1, at.z, 0xc89aff, 6, 18, 0.4); g.lights.flash(to.x, to.y + 1, to.z, 0xc89aff, 7, 20, 0.5); } }
  do_cloak(d) { this.g.cloakT = 11; this.fx_cloak({ follow: () => d.pos, mat: d.mat }); this.tell('cloak', d.pos); }
  fx_cloak({ follow, mat }) {
    const g = this.g; g.audio.sfx('fx_lumen'); g.audio.sfx('shield'); const u = mat && mat.userData.u;
    this.add(11, (dt, t) => { const p = follow(); if (u) { u.uFlashColor.value.setRGB(0.5, 0.3, 1.3); u.uFlash.value = 0.75 + Math.sin(t * 3) * 0.2; } for (let i = 0; i < 12; i++) this.glow(p.x + rand(-2.8, 2.8), p.y + rand(-0.3, 3.2), p.z + rand(-2.8, 2.8), rand(-0.3, 0.3), rand(-0.2, 0.7), rand(-0.3, 0.3), rand(0.4, 1.1), rand(0.09, 0.26), [[2, 1.2, 3], [3, 3, 3], [1, 2.4, 3]][i % 3], 1, 0, 0.5); }, () => { if (u) u.uFlash.value = 0; });
  }
  do_starfall(d) { const p = d.pos.clone(), to = this.target(d, 50); this.fx_starfall({ at: p, to }); this.tell('starfall', p, to); }
  fx_starfall({ to, ghost }) {
    const g = this.g; let n = 0; g.audio.sfx('fx_lumen');
    this.add(5.4, (dt, t) => { while (n < 22 && t > n * 0.22) { n++; const L = ghost ? [] : this.monstersNear(to, 26); let x, z, y; if (L.length && n % 3) { const m = L[n % L.length]; x = m.pos.x; z = m.pos.z; y = m.pos.y; } else { const a = rand(0, 6.28), R = Math.sqrt(Math.random()) * 12; x = to.x + Math.cos(a) * R; z = to.z + Math.sin(a) * R; y = this.groundY(x, z, to.y + 12); }
      this.star(x, y, z, () => { g.vfx.burst('sparkle', tv.set(x, y + 0.5, z), 12, { speed: 1 }); g.vfx.burst('success', tv.set(x, y + 0.4, z), 9, { speed: 0.45 }); if (n % 2) g.audio.sfx('fx_lumen'); if (!ghost) this.hit(tv2.set(x, y + 0.7, z).clone(), 3, 7, { freeze: 2.8, dizzy: true }); }); } });
  }
  star(x, y, z, land) { const g = this.g, id = 'star' + (this.sn = ((this.sn || 0) + 1) % 12), c = [[2.4, 2, 0.8], [1.5, 1, 2.4], [0.8, 2, 2.3]][randInt(0, 2)]; g.shows.fall('star', x, y, z, { ox: rand(-18, 18), oz: rand(-18, 18), top: 40, size: rand(0.7, 1.1), T: 0.75, land, trail: (p) => { g.flightfx.ribbon(id, p, 0.7, c, 0.28); this.glow(p.x, p.y, p.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), 0.5, 0.3, c, 1.2, 0, 1); } }); }
}
Object.assign(Tricks.prototype, balaurTricks); // the Night Balaur's own three
