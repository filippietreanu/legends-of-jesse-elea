// A stand not far from the camp: a round platform with something shiny turning on it, a big sign and two flags. Every island's great adventure starts at
// one of these: step up, press E, and off you go.
import * as THREE from 'three';
import { Shape, sign } from '../drac/kit.js';
import { freeSpot } from '../war/catapult.js';
import { windMaterial } from '../war/crowd.js';

// a flag, coloured point by point, so that the wind can move it. pick(column, row, columns, rows) → [r, g, b] (0 to 1, dark is dark)
export function windFlag(uT, w, h, nx, ny, pick, phase = 0) {
  const g = new THREE.PlaneGeometry(w, h, nx * 2, ny * 2).toNonIndexed(), u = g.attributes.uv, n = u.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { let x = 0, y = 0; for (let j = 0; j < 3; j++) { x += u.getX(i + j) / 3; y += u.getY(i + j) / 3; } const v = pick(Math.floor(x * nx), Math.floor(y * ny), nx, ny); for (let j = 0; j < 3; j++) c.set(v, (i + j) * 3); } g.translate(w / 2, 0, 0); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n), 1)); return new THREE.Mesh(g, windMaterial(uT, w, phase));
}
export const CHEQUERS = (x, y) => ((x + y) & 1 ? [0.86, 0.86, 0.84] : [0.012, 0.012, 0.014]);
export class Stand {
  // o: { name, say (second line of the sign), sub, icon, col, plate, edge, metal, bg, flag, model: () => Object3D, up, turn, r, away: positions to keep clear of }
  constructor(g, o) {
    this.g = g; this.o = o; this.uT = { value: 0 }; const w = g.world, A = [...g.vehicles.list.filter((v) => v.rental).map((v) => v.pos), ...(g.spots || []), ...(o.away || [])], s = freeSpot(w, 3, 12, 46, A) || freeSpot(w, 2, 12, 60, A) || freeSpot(w, 1, 9, 70, A) || freeSpot(w, 1, 6, 90) || { x: w.camp.x + 6.5, y: w.groundAt(w.camp.x + 6, w.camp.z) + 1, z: w.camp.z + 0.5 }; this.at = s; const h = (this.h = Math.atan2(w.camp.x + 0.5 - s.x, w.camp.z + 0.5 - s.z)), S = new Shape(), G = (this.root = new THREE.Group()); G.position.set(s.x, s.y, s.z); G.rotation.y = h; g.scene.add(G); Shape.mat = Shape.mat || new Shape().mesh().material;
    S.ring([0, 0.17, 0], 2.42, 0.16, 0.36, o.edge, { axis: 'y', n: 40 }); S.disc([0, 0.35, 0], 2.44, o.plate, { n: 40 }); S.ring([0, 0.36, 0], 2.0, 0.06, 0.03, 0xffd24a, { axis: 'y', n: 40 });
    for (const x of [-2.5, 2.5]) { S.pole([x, 0, -2.1], [x, 4.6, -2.1], 0.1, o.metal, { sides: 8 }); S.ball(x, 4.7, -2.1, 0.17, 0xffd24a, 0.3, 1, 8); } S.beam([-2.5, 2.25, -2.1], [2.5, 2.25, -2.1], 0.12, 0.12, o.edge); S.beam([-2.5, 3.75, -2.1], [2.5, 3.75, -2.1], 0.12, 0.12, o.edge); G.add(S.mesh(Shape.mat));
    const b = sign(`${o.name.toUpperCase()}\n${o.say}`, { w: 1024, h: 300, width: 4.7, bg: o.bg, edge: '#ffd24a' }); b.position.set(0, 3, -2.06); G.add(b); [-2.5, 2.5].forEach((x, i) => { const q = windFlag(this.uT, 1.5, 1, o.grid ? o.grid[0] : 6, o.grid ? o.grid[1] : 4, o.flag || CHEQUERS, i * 2); q.position.set(x + 0.08, 4.05, -2.1); if (i === 0) { q.position.x = x - 0.08; q.rotation.y = Math.PI; } G.add(q); });
    this.show(); this.floor = g.floors.add({ x0: s.x - 2.6, z0: s.z - 2.6, x1: s.x + 2.6, z1: s.z + 2.6, at: (x, z) => (Math.hypot(x - s.x, z - s.z) < 2.55 ? s.y + 0.35 : null) }); if (g.spots) g.spots.push({ x: s.x, y: s.y + 5, z: s.z, name: o.name, icon: o.icon, sub: o.sub, col: o.col || '#ffd24a' });
  }
  // (again after you have chosen another colour)
  show() { if (this.thing) { this.root.remove(this.thing); this.thing.traverse((q) => { if (q.geometry && !q.isSkinnedMesh) q.geometry.dispose(); }); } const m = (this.thing = this.o.model()); m.position.y += 0.37 + (this.o.up || 0); m.rotation.y = this.th ?? 0.6; this.root.add(m); }
  near(P, r = 4.6) { const a = this.at; return Math.hypot(P.x - a.x, P.z - a.z) < r && Math.abs(P.y - a.y) < 3; }
  // the place in front of it, where you come back to
  get front() { const a = this.at, x = a.x + Math.sin(this.h) * 4, z = a.z + Math.cos(this.h) * 4, f = this.g.world.floorBelow(x, a.y + 2, z, 12); return { x, y: f > 0 ? f : a.y, z }; }
  update(dt) { this.uT.value = (this.uT.value + dt) % 1000; const c = this.g.camera.position; this.root.visible = Math.hypot(c.x - this.at.x, c.z - this.at.z) < 190; if (this.o.turn !== false) { this.th = (this.th ?? 0.6) + dt * 0.35; this.thing.rotation.y = this.th; } }
  clear() { this.g.floors.remove(this.floor); this.g.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry && !o.isSkinnedMesh) o.geometry.dispose(); }); }
}
// black for a moment while you are taken somewhere else. who: only if this is still the current one when it is dark
export function blink(fn, still = () => true) { let e = document.getElementById('fadeblack'); if (!e) { e = document.createElement('div'); e.id = 'fadeblack'; document.body.appendChild(e); } e.classList.add('on'); return setTimeout(() => { try { if (still()) fn(); } finally { setTimeout(() => e.classList.remove('on'), 180); } }, 400); }
// you, your friends and your pets stand here now
export function putAt(g, p, yaw) { const P = g.player; P.pos.set(p.x, p.y + 0.05, p.z); P.vel.set(0, 0, 0); if (yaw !== undefined) P.yaw = yaw; P.pitch = -0.1; P.camInit = false; P.flyFov = 0; if (g.pets) for (const q of g.pets.list) if (q.with) q.place(); if (g.companionOut && g.respawnCompanion) g.respawnCompanion(); if (g.save) g.save(); }
