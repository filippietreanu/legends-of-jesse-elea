// Crates that come down on parachutes in the middle of a tank battle. Whoever drives over one first gets what is in it.
import * as THREE from 'three';
import { Shape, sign } from '../drac/kit.js';
import { clamp, rand } from '../util.js';

export const DROPS = { fix: { name: 'Mended!', icon: 'wrench', col: 0x5be37d, css: '#5be37d', len: 0 }, shield: { name: 'Shield!', icon: 'shield', col: 0x49c8ff, css: '#49c8ff', len: 9 }, triple: { name: 'Three at once!', icon: 'cluster', col: 0xffb03a, css: '#ffb03a', len: 15 }, rapid: { name: 'Quick fire!', icon: 'bolt', col: 0xffe04a, css: '#ffe04a', len: 11 }, strike: { name: 'Air strike!', icon: 'missile', col: 0xff5a4a, css: '#ff5a4a', len: 0 } };
const KEYS = Object.keys(DROPS), tv = new THREE.Vector3(), LET = { fix: '+', shield: 'S', triple: '3', rapid: '!', strike: 'X' };
export class Drops {
  constructor(g, T) { this.g = g; this.T = T; this.L = []; this.t = 9; this.n = 0; }
  clear() { for (const q of this.L) this.gone(q); this.L = []; this.t = 9; }
  gone(q) { this.T.root.remove(q.m); q.m.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  // k: what is in it
  add(k, x, z, y, id) {
    const g = this.g, D = DROPS[k], m = new THREE.Group(), S = new Shape(), c = 0xb8844a; S.box(-0.62, 0.1, -0.62, 0.62, 1.34, 0.62, c); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(a * 0.58 - 0.08, 0.06, b * 0.58 - 0.08, a * 0.58 + 0.08, 1.38, b * 0.58 + 0.08, 0x7a5228); for (const h of [0.12, 1.28]) { S.box(-0.66, h - 0.06, -0.66, 0.66, h + 0.06, 0.66, 0x7a5228); } m.add(S.mesh(Shape.mat));
    for (let i = 0; i < 4; i++) { const p = sign(LET[k], { w: 128, h: 128, width: 0.92, bg: D.css, edge: '#ffffff', fg: '#10141f', both: false }); p.position.set(Math.sin((i * Math.PI) / 2) * 0.68, 0.7, Math.cos((i * Math.PI) / 2) * 0.68); p.rotation.y = (i * Math.PI) / 2; m.add(p); }
    const C = new Shape(); for (let i = 0; i < 12; i++) { const a0 = (i / 12) * 6.283, a1 = ((i + 1) / 12) * 6.283, col = i & 1 ? 0xf6f2e6 : D.col, P = (a, r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]; C.tri([0, 5.3, 0], P(a0, 1.5, 4.85), P(a1, 1.5, 4.85), col); C.quad(P(a0, 1.5, 4.85), P(a0, 2.3, 3.9), P(a1, 2.3, 3.9), P(a1, 1.5, 4.85), col); if (i % 3 === 0) C.beam(P(a0, 2.3, 3.9), [0, 1.35, 0], 0.03, 0.03, 0xe8e4d8); } const ch = C.mesh((this.cmat = this.cmat || (() => { const q = Shape.mat.clone(); q.side = THREE.DoubleSide; return q; })())); m.add(ch); const R = new THREE.Mesh((this.rg = this.rg || new THREE.RingGeometry(1.5, 1.9, 32)), new THREE.MeshBasicMaterial({ color: new THREE.Color(D.col).multiplyScalar(1.8), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); R.rotation.x = -Math.PI / 2; R.position.set(x, y + 0.08, z); this.T.root.add(R); m.position.set(x, y + 34, z); this.T.root.add(m); const q = { k, x, z, y, y0: y + 34, m, ch, R, t: 0, id, down: false }; this.L.push(q); return q;
  }
  update(dt) {
    const g = this.g, T = this.T; if (T.lead && T.state === 'run' && T.mode !== 'free') { this.t -= dt; if (this.t <= 0 && this.L.length < 3) { this.t = rand(10, 16); const i = T.map.random(21, T.F), x = T.map.x(i), z = T.map.z(i), y = g.world.floorBelow(x, T.F.y + 5, z, 14), k = KEYS[Math.floor(Math.random() * KEYS.length)], id = ++this.n; this.add(k, x, z, y, id); T.say({ a: 'd', b: 'n', q: k, x: Math.round(x * 10), z: Math.round(z * 10), y: Math.round(y * 10), n: id }); g.audio.near && g.audio.near('whistledown', tv.set(x, y + 20, z), 0.5, 0.7, 80); } }
    for (let i = this.L.length - 1; i >= 0; i--) {
      const q = this.L[i]; q.t += dt; if (!q.down) { q.y0 -= dt * 7.5; if (q.y0 <= q.y) { q.y0 = q.y; q.down = true; q.ch.visible = false; g.vfx.burst('dust', tv.set(q.x, q.y + 0.2, q.z), 14); g.audio.near && g.audio.near('land', tv, 0.7, 1, 60); } } q.m.position.y = q.y0 + (q.down ? Math.abs(Math.sin(q.t * 2.6)) * 0.16 : 0); q.m.rotation.y += dt * (q.down ? 0.9 : 0.4); q.m.rotation.z = q.down ? 0 : Math.sin(q.t * 1.7) * 0.12; q.R.material.opacity = 0.35 + Math.sin(q.t * 5) * 0.2; if (q.t > 45) { this.gone(q); T.root.remove(q.R); this.L.splice(i, 1); continue; } if (q.y0 > q.y + 1.6) continue;
      for (const c of T.crew) { if (!T.up(c) || !T.own(c)) continue; const p = T.posOf(c); if (Math.hypot(p.x - q.x, p.z - q.z) < 2.7) { T.say({ a: 'd', b: 'g', n: q.id, i: c.id }); this.give(q, c); break; } }
    }
  }
  give(q, c) {
    const g = this.g, T = this.T, i = this.L.indexOf(q); if (i < 0) return; this.L.splice(i, 1); this.gone(q); T.root.remove(q.R); const D = DROPS[q.k], p = T.posOf(c); g.vfx.burst('success', tv.set(q.x, q.y + 1, q.z), 26, { speed: 0.8 }); if (c.who === 'me') { g.audio.sfx('buff'); T.hud.big(D.name, q.k === 'triple' ? 'Your big gun shoots three shells' : q.k === 'strike' ? 'Look up!' : '', 1.4); } if (q.k === 'fix') { c.hp = Math.min(c.max, c.hp + c.max * 0.7); if (c.v) c.v.hp = c.hp; } else if (q.k !== 'strike') c[q.k] = D.len; else if (T.own(c)) this.strike(c); void p;
  }
  // nine heavy balls out of the sky, on the heads of the other side
  strike(c) { const g = this.g, T = this.T, E = T.crew.filter((o) => o.side !== c.side && T.up(o)); if (!E.length) return; for (let i = 0; i < 9; i++) setTimeout(() => { if (T.state !== 'run') return; const o = E[i % E.length], p = T.posOf(o), a = tv.set(p.x + rand(-4.5, 4.5) + 6, p.y + 48, p.z + rand(-4.5, 4.5) + 6).clone(), v = new THREE.Vector3(-3.4, -24, -3.4); g.guns.fire('ball', a, v, { foe: c.side !== T.mine, by: c.who === 'me' ? 'player' : 'mate', n: c.id + 1, dmg: 60 }); }, 500 + i * 210); g.audio.sfx('whistledown', 1); }
  net(d) { const T = this.T; if (d.b === 'n' && DROPS[d.q]) this.add(d.q, clamp(+d.x / 10, 0, 384), clamp(+d.z / 10, 0, 384), clamp(+d.y / 10, 0, 96), d.n); else if (d.b === 'g') { const q = this.L.find((e) => e.id === d.n), c = T.crew[d.i]; if (q && c) this.give(q, c); } }
}
