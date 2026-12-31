// Crates between the clouds: each hangs on three balloons. Fly through one and it is yours.
import * as THREE from 'three';
import { Shape, sign } from '../drac/kit.js';
import { DROPS, Drops } from '../tanks/drops.js';
import { SEA } from '../world.js';
import { clamp, rand } from '../util.js';
import { missile } from './fighter.js';

const KEYS = ['fix', 'shield', 'triple', 'rapid', 'strike', 'fix'], tv = new THREE.Vector3(), LET = { fix: '+', shield: 'S', triple: '3', rapid: '!', strike: 'X' };
export class AirDrops extends Drops {
  add(k, x, z, y, id) {
    const D = DROPS[k], m = new THREE.Group(), S = new Shape(); S.box(-0.9, -0.9, -0.9, 0.9, 0.9, 0.9, 0xb8844a); for (const a of [-1, 1]) for (const b of [-1, 1]) S.box(a * 0.84 - 0.1, -0.95, b * 0.84 - 0.1, a * 0.84 + 0.1, 0.95, b * 0.84 + 0.1, 0x7a5228); for (const h of [-0.86, 0.86]) S.box(-0.96, h - 0.08, -0.96, 0.96, h + 0.08, 0.96, 0x7a5228);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283, bx = Math.cos(a) * 1.15, bz = Math.sin(a) * 1.15, by = 4.6 + (i & 1) * 0.6; S.ball(bx, by, bz, 1.0, i === 0 ? D.col : i === 1 ? 0xf6f2e6 : D.col, 0.25, 1.15, 14); S.beam([bx, by - 1.1, bz], [bx * 0.3, 0.95, bz * 0.3], 0.03, 0.03, 0xe8e4d8); } m.add(S.mesh(Shape.mat));
    for (let i = 0; i < 4; i++) { const p = sign(LET[k], { w: 128, h: 128, width: 1.3, bg: D.css, edge: '#ffffff', fg: '#10141f', both: false }); p.position.set(Math.sin((i * Math.PI) / 2) * 0.97, 0, Math.cos((i * Math.PI) / 2) * 0.97); p.rotation.y = (i * Math.PI) / 2; m.add(p); }
    const R = new THREE.Mesh((this.rg = this.rg || new THREE.TorusGeometry(4.2, 0.16, 8, 40)), new THREE.MeshBasicMaterial({ color: new THREE.Color(D.col).multiplyScalar(1.7), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); R.position.set(x, y + 1.4, z); this.T.root.add(m, R); const q = { k, x, z, y, m, R, t: 0, id }; this.L.push(q); return q;
  }
  gone(q) { super.gone(q); this.T.root.remove(q.R); }
  update(dt) {
    const g = this.g, T = this.T, A = T.area; if (T.lead && T.state === 'run') { this.t -= dt; if (this.t <= 0 && this.L.length < 4) { this.t = rand(8, 13); const a = rand(0, 6.283), d = rand(10, 95), x = clamp(A.x + Math.cos(a) * d, 20, 364), z = clamp(A.z + Math.sin(a) * d, 20, 364), y = Math.max(rand(48, 74), g.world.groundAt(Math.floor(x), Math.floor(z)) + 16), k = KEYS[Math.floor(Math.random() * KEYS.length)], id = ++this.n; this.add(k, x, z, y, id); T.say({ a: 'd', b: 'n', q: k, x: Math.round(x * 10), z: Math.round(z * 10), y: Math.round(y * 10), n: id }); } }
    for (let i = this.L.length - 1; i >= 0; i--) {
      const q = this.L[i]; q.t += dt; const y = q.y + Math.sin(q.t * 0.9) * 0.8; q.m.position.y = y; q.R.position.y = y + 1.4; q.m.rotation.y += dt * 0.6; const c0 = g.camera.position; q.R.lookAt(c0); q.R.material.opacity = 0.4 + Math.sin(q.t * 4) * 0.2; if (q.t > 70) { this.gone(q); this.L.splice(i, 1); continue; }
      for (const c of T.crew) { if (!T.up(c) || !T.own(c) || (c.who === 'ai' && T.mode === 'free')) continue; const p = T.posOf(c); if (Math.hypot(p.x - q.x, p.y + 1.5 - y - 1, p.z - q.z) < (c.who === 'me' ? 7 : 5.2)) { T.say({ a: 'd', b: 'g', n: q.id, i: c.id }); this.give(q, c); break; } }
    }
  }
  give(q, c) {
    const g = this.g, T = this.T, i = this.L.indexOf(q); if (i < 0) return; this.L.splice(i, 1); this.gone(q); const D = DROPS[q.k]; g.vfx.burst('success', tv.set(q.x, q.y + 1, q.z), 30, { speed: 1.1 }); if (c.who === 'me') { g.audio.sfx('buff'); T.hud.big(q.k === 'strike' ? 'A missile for everybody!' : D.name, q.k === 'triple' ? 'Your gun shoots three ways' : '', 1.4); } if (q.k === 'fix') { c.hp = Math.min(c.max, c.hp + c.max * 0.6); if (c.v) { c.v.hp = c.hp; c.v.pod = 4; } } else if (q.k !== 'strike') c[q.k] = D.len; else if (T.own(c)) this.strike(c);
  }
  // one missile for each of the others
  strike(c) { const T = this.T, E = T.crew.filter((o) => o.side !== c.side && T.up(o)), more = T.mode === 'free' ? [...this.g.war.targets].filter((t) => t.alive && !t.mine && !t.crew && c.v && t.center(tv).distanceTo(c.v.pos) < 150).slice(0, 6) : []; [...E.map((o) => T.mark(o)), ...more].slice(0, 6).forEach((t, i) => setTimeout(() => { if (T.state !== 'run' || !c.v) return; const p = c.v.pod; c.v.pod = 4; missile(c.v, t, { foe: c.side !== T.mine, by: c.who === 'me' ? 'player' : 'mate', n: c.id + 1 }); c.v.pod = p; }, 150 + i * 140)); }
  net(d) { const T = this.T; if (d.b === 'n' && DROPS[d.q]) this.add(d.q, clamp(+d.x / 10, 0, 384), clamp(+d.z / 10, 0, 384), clamp(+d.y / 10, SEA, 130), d.n); else super.net(d); void T; }
}
