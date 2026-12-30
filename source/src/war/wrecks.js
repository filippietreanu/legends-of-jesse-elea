// What is left of a car, a tank or a jet that blew up: it jumps into the air, loses its turret, lands on its side, burns and stands there black
// and smoking for a minute or so.
import * as THREE from 'three';
import { clamp, damp, rand } from '../util.js';

const tv = new THREE.Vector3();
export class Wrecks {
  constructor(g) { this.g = g; this.L = []; }
  get most() { return this.g.war.small ? 4 : 9; }
  // takes over the model (so the vehicle must not throw it away). false: this one does not leave a wreck
  add(v) {
    const g = this.g, w = g.world; if (!v.root || !v.mat || (v.def && v.def.water) || v.type === 'glider' || v.type === 'balloon' || v.type === 'catapult') return false; const p = v.root.position, f = w.floorBelow(p.x, p.y + 1, p.z, 60), top = v.parts && (v.parts.turret || v.parts.barrel); while (this.L.length >= this.most) this.drop(0);
    const s = { root: v.root, mat: v.mat, p, t: 0, vx: (v.vel ? v.vel.x : 0) * 0.35, vz: (v.vel ? v.vel.z : 0) * 0.35, vy: rand(4.5, 7.5), rx: 0, rz: 0, sx: rand(-2.2, 2.2), sz: rand(-2.6, 2.6), down: false, fy: f, top, ty: 0, tv: rand(9, 13), ts: rand(-5, 5), tx: rand(-1.4, 1.4), y0: top ? top.position.clone() : null, h: v.h || 0 }; this.L.push(s); for (const k of ['wheelFL', 'wheelFR', 'wheelBL', 'wheelBR', 'rotor', 'prop']) void k;
    for (let k = 0; k < 3; k++) g.war.fires.push({ x: p.x - 0.5 + rand(-0.6, 0.6), y: p.y + 0.4, z: p.z - 0.5 + rand(-0.6, 0.6), t: 0, len: rand(7, 12), ghost: true, s: rand(1, 1.5), r: Math.random(), left: 0, next: 99, on: s }); g.war.smokes.push({ x: p.x, y: p.y + 1.2, z: p.z, t: 0, len: 42, size: 0.8, n: 0, every: 0.34, dark: true, hot: true, on: () => { return !s.gone; } }); return true;
  }
  drop(i) { const s = this.L[i]; if (!s) return; s.gone = true; this.g.scene.remove(s.root); s.mat.dispose(); this.L.splice(i, 1); }
  update(dt) {
    const g = this.g, w = g.world, P = g.player.pos; for (let i = this.L.length - 1; i >= 0; i--) {
      const s = this.L[i], u = s.mat.userData.u, p = s.p; s.t += dt; u.uSoot.value = damp(u.uSoot.value, 0.94, 3, dt); u.uFlash.value = 0; u.uGlow.value = Math.max(0, 1.6 - s.t * 0.5); if (s.t > 80 || Math.hypot(p.x - P.x, p.z - P.z) > 190) { this.drop(i); continue; }
      if (!s.down) { s.vy -= 22 * dt; p.x += s.vx * dt; p.z += s.vz * dt; p.y += s.vy * dt; s.rx += s.sx * dt; s.rz += s.sz * dt; const f = w.floorBelow(p.x, Math.max(p.y, s.fy) + 1.2, p.z, 40); if (s.vy < 0 && f > 0 && p.y <= f + 0.05) { p.y = f; if (s.vy < -9) { s.vy *= -0.25; s.sx *= 0.4; s.sz *= 0.4; } else { s.down = true; s.fx = clamp(s.rx, -0.14, 0.14) || 0.05; s.fz = clamp(s.rz, -0.2, 0.2) || 0.12; } g.audio.sfx('crash', clamp(0.8 - p.distanceTo(P) / 70, 0.1, 0.8)); g.vfx.burst('dust', tv.set(p.x, p.y + 0.1, p.z), 12); } } else { s.rx = damp(s.rx, s.fx, 8, dt); s.rz = damp(s.rz, s.fz, 8, dt); p.y -= s.t > 74 ? dt * 0.35 : 0; }
      s.root.rotation.set(s.rx, s.h, s.rz); if (s.top) { if (s.tv !== 0) { s.tv -= 20 * dt; s.ty += s.tv * dt; const low = s.down ? -s.y0.y * 0.75 : -0.2; if (s.tv < 0 && s.ty < low) { s.ty = low; if (s.tv < -7) s.tv *= -0.25; else s.tv = 0; } s.top.rotation.x += s.ts * dt * (s.tv ? 1 : 0); s.top.position.set(s.y0.x + s.tx * Math.min(1, s.t * 1.2) * 1.5, s.y0.y + s.ty, s.y0.z - Math.min(1.6, s.t * 1.4)); } }
    }
  }
  clear() { while (this.L.length) this.drop(0); }
}
