// What is left of a car, a tank or a jet that blew up: it jumps into the air, loses its turret, lands on its side, burns and stands there black
// and smoking for a minute or so. What is shot out of the sky flies on, burning, turns round and round, and hits the ground or the sea.
import * as THREE from 'three';
import { D, SEA, W } from '../world.js';
import { clamp, damp, rand } from '../util.js';

const tv = new THREE.Vector3();
export class Wrecks {
  constructor(g) { this.g = g; this.L = []; }
  get most() { return this.g.war.small ? 4 : 9; }
  // takes over the model (so the vehicle must not throw it away). false: this one does not leave a wreck
  add(v) {
    const g = this.g, w = g.world; if (!v.root || !v.mat || (v.def && v.def.water) || v.type === 'glider' || v.type === 'balloon' || v.type === 'catapult') return false; const p = v.root.position, f = w.floorBelow(p.x, p.y + 1, p.z, 60), top = v.parts && (v.parts.turret || v.parts.barrel); while (this.L.length >= this.most) this.drop(0);
    const fly = v.sky || (v.def && (v.def.sky || v.type === 'plane' || v.type === 'heli' || v.type === 'jet') && p.y - Math.max(f, SEA) > 5 ? v.vel : null); if (fly) { this.shot(v, fly); return true; }
    const s = { root: v.root, mat: v.mat, p, t: 0, vx: (v.vel ? v.vel.x : 0) * 0.35, vz: (v.vel ? v.vel.z : 0) * 0.35, vy: rand(4.5, 7.5), rx: 0, rz: 0, sx: rand(-2.2, 2.2), sz: rand(-2.6, 2.6), down: false, fy: f, top, ty: 0, tv: rand(9, 13), ts: rand(-5, 5), tx: rand(-1.4, 1.4), y0: top ? top.position.clone() : null, h: v.h || 0 }; this.L.push(s); this.burn(s, p); return true;
  }
  // out of the sky: it keeps its speed, the nose goes down, and round and round it goes
  shot(v, q) { const l = Math.hypot(q.x, q.z), s = { root: v.root, mat: v.mat, p: v.root.position, t: 0, vx: q.x * 0.92, vy: Math.min(q.y * 0.6, 8) + 2, vz: q.z * 0.92, rx: -(v.pitch || 0), rz: v.rr ?? v.roll ?? 0, sz: rand(2.2, 4.6) * (Math.random() < 0.5 ? -1 : 1), turn: rand(-0.35, 0.35), h: l > 4 ? Math.atan2(q.x, q.z) : v.h || 0, sky: true, down: false, fy: 0, top: null }; this.L.push(s); if (v.parts && v.parts.burn) v.parts.burn.visible = false; this.g.audio.near('fall', s.p, 0.9, 1, 170); }
  // … until there is something in the way
  falling(s, dt) {
    const g = this.g, w = g.world, p = s.p, P = g.player.pos, c = Math.cos(s.turn * dt), n = Math.sin(s.turn * dt), x = s.vx * c + s.vz * n; s.vz = s.vz * c - s.vx * n; s.vx = x; const k = 1 - dt * 0.12; s.vx *= k; s.vz *= k; s.vy -= 11 * dt; p.x = clamp(p.x + s.vx * dt, 1, W - 2); p.z = clamp(p.z + s.vz * dt, 1, D - 2); p.y += s.vy * dt; s.h = Math.atan2(s.vx, s.vz); s.rx = damp(s.rx, -Math.atan2(s.vy, Math.hypot(s.vx, s.vz)), 2.2, dt); s.rz += s.sz * dt;
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const b = rand(-1.6, 0.4); g.war.blobs.add(p.x + Math.sin(s.h) * b, p.y + 1.3, p.z + Math.cos(s.h) * b, s.vx * 0.16 + rand(-0.7, 0.7), rand(0, 1.4), s.vz * 0.16 + rand(-0.7, 0.7), rand(1.4, 2.7), 0.45, rand(1.1, 2.2), i ? 1.3 : 0, [0.09, 0.09, 0.1], { up: 0.9, soft: 0.85 }); }
    const f = w.floorBelow(p.x, Math.min(p.y + 2.5, 94), p.z, 6), wet = p.y < SEA + 0.9 && !(f > SEA + 0.5); if (wet) { const q = tv.set(p.x, SEA + 0.9, p.z); g.vfx.burst('splash', q, 60, { speed: 1.6 }); for (let i = 0; i < 16; i++) g.war.blobs.add(q.x + rand(-1.5, 1.5), q.y, q.z + rand(-1.5, 1.5), rand(-3, 3), rand(6, 15), rand(-3, 3), rand(1, 1.9), 0.3, rand(0.9, 2), 0, [0.86, 0.93, 0.98], { up: -13, drag: 0.6, soft: 0.8 }); g.audio.near('splash', q, 1.2, 0.6, 170); s.sky = false; s.down = s.sunk = true; s.t = 74; s.fx = s.rx; s.fz = s.rz; return; }
    if (f > 0 && p.y <= f + 0.4) { p.y = f; const q = new THREE.Vector3(p.x, f + 0.8, p.z), d = q.distanceTo(P); g.combat.explodeFx(q, 1.6); g.audio.sfx('boom', clamp(1.1 - d / 120, 0.08, 1)); if (d < 40) g.shake = Math.max(g.shake || 0, 0.8 - d / 50); s.sky = false; s.down = true; s.fx = 0.12; s.fz = clamp(Math.sin(s.rz) * 0.3, -0.3, 0.3); s.rz = Math.sin(s.rz); s.rx = clamp(s.rx, -0.4, 0.7); this.burn(s, p); }
  }
  burn(s, p) { const g = this.g; for (let k = 0; k < 3; k++) g.war.fires.push({ x: p.x - 0.5 + rand(-0.6, 0.6), y: p.y + 0.4, z: p.z - 0.5 + rand(-0.6, 0.6), t: 0, len: rand(7, 12), ghost: true, s: rand(1, 1.5), r: Math.random(), left: 0, next: 99, on: s }); g.war.smokes.push({ x: p.x, y: p.y + 1.2, z: p.z, t: 0, len: 42, size: 0.8, n: 0, every: 0.34, dark: true, hot: true, on: () => { return !s.gone; } }); }
  drop(i) { const s = this.L[i]; if (!s) return; s.gone = true; this.g.scene.remove(s.root); s.mat.dispose(); this.L.splice(i, 1); }
  update(dt) {
    const g = this.g, w = g.world, P = g.player.pos; for (let i = this.L.length - 1; i >= 0; i--) {
      const s = this.L[i], u = s.mat.userData.u, p = s.p; s.t += dt; u.uSoot.value = damp(u.uSoot.value, 0.94, 3, dt); u.uFlash.value = 0; u.uGlow.value = Math.max(0, 1.6 - s.t * 0.5); if (s.t > 80 || Math.hypot(p.x - P.x, p.z - P.z) > 190) { this.drop(i); continue; }
      if (s.sky) this.falling(s, dt);
      else if (!s.down) { s.vy -= 22 * dt; p.x += s.vx * dt; p.z += s.vz * dt; p.y += s.vy * dt; s.rx += s.sx * dt; s.rz += s.sz * dt; const f = w.floorBelow(p.x, Math.max(p.y, s.fy) + 1.2, p.z, 40); if (s.vy < 0 && f > 0 && p.y <= f + 0.05) { p.y = f; if (s.vy < -9) { s.vy *= -0.25; s.sx *= 0.4; s.sz *= 0.4; } else { s.down = true; s.fx = clamp(s.rx, -0.14, 0.14) || 0.05; s.fz = clamp(s.rz, -0.2, 0.2) || 0.12; } g.audio.sfx('crash', clamp(0.8 - p.distanceTo(P) / 70, 0.1, 0.8)); g.vfx.burst('dust', tv.set(p.x, p.y + 0.1, p.z), 12); } } else { s.rx = damp(s.rx, s.fx, 8, dt); s.rz = damp(s.rz, s.fz, 8, dt); p.y -= s.t > 74 ? dt * (s.sunk ? 1.4 : 0.35) : 0; }
      s.root.rotation.set(s.rx, s.h, s.rz); if (s.top) { if (s.tv !== 0) { s.tv -= 20 * dt; s.ty += s.tv * dt; const low = s.down ? -s.y0.y * 0.75 : -0.2; if (s.tv < 0 && s.ty < low) { s.ty = low; if (s.tv < -7) s.tv *= -0.25; else s.tv = 0; } s.top.rotation.x += s.ts * dt * (s.tv ? 1 : 0); s.top.position.set(s.y0.x + s.tx * Math.min(1, s.t * 1.2) * 1.5, s.y0.y + s.ty, s.y0.z - Math.min(1.6, s.t * 1.4)); } }
    }
  }
  clear() { while (this.L.length) this.drop(0); }
}
