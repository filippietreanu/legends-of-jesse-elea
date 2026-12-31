// The parachute. Jump out of anything that is high up and it opens by itself; steer with the stick and you land as softly as a feather.
// (Best friends with your dragon? Then it is the dragon that catches you, see DragonKeeper.rescue.)
import * as THREE from 'three';
import { Shape } from './kit.js';
import { SEA } from '../world.js';
import { clamp, damp, easeOutBack } from '../util.js';

const tv = new THREE.Vector3(); const PAIRS = [[0xff5a4a, 0xfff4e0], [0x3fa8ff, 0xfff4e0], [0xffc23a, 0xff5a7a], [0x5be37d, 0xfff4e0], [0xb46cff, 0xffe04a]];
export function canopy(k = 0) {
  const [A, B] = PAIRS[k % PAIRS.length], S = new Shape(), n = 12, R = 2.7, H = 1.5, rings = 5, P = (i, j) => { const t = (j / rings) * 1.35, a = (i / n) * Math.PI * 2, r = (Math.sin(t) / Math.sin(1.35)) * R; return [Math.sin(a) * r, Math.cos(t) * H * 1.3, Math.cos(a) * r]; };
  for (let i = 0; i < n; i++) { const c = i & 1 ? A : B; for (let j = 0; j < rings; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1); if (j === rings - 1) { const m = [(d[0] + e[0]) / 2 * 0.96, d[1] + 0.24, (d[2] + e[2]) / 2 * 0.96]; S.tri(a, e, m, c); S.tri(a, m, b, c); S.tri(b, m, d, c); S.tri(e, a, m, c); S.tri(m, a, b, c); S.tri(m, b, d, c); } else { S.quad(a, e, d, b, c); S.quad(a, b, d, e, c, 0, 0.8); } } const e = P(i, rings); if (!(i & 1)) S.beam(e, [e[0] * 0.05, -2.35, e[2] * 0.02 + 0.1], 0.025, 0.025, 0xf4f0e6); }
  return S;
}
export class Chute {
  constructor(g) { this.g = g; this.open = false; this.k = 0; this.t = 0; this.fall = 0; this.armed = 0; this.mesh = null; this.swing = 0; this.n = 0; }
  // you have just been thrown (or have jumped) out of something
  thrown() { this.armed = 9; this.fall = 0; }
  // Hera has a parachute of her own
  heraOn() { const h = this.g.pets && this.g.pets.hera; if (!h || !h.with || h.injured || h.seat) return; this.hera = h; h.seat = true; this.hs = canopy(3).mesh(undefined, { kind: 4 }); this.hs.scale.setScalar(0.01); this.g.scene.add(this.hs); }
  heraOff() { const h = this.hera; if (!h) return; this.hera = null; h.seat = null; h.root.rotation.set(0, h.yaw, 0); h.place(); this.g.scene.remove(this.hs); this.hs.geometry.dispose(); this.hs = null; }
  show() { const g = this.g; if (this.mesh) g.scene.remove(this.mesh), this.mesh.geometry.dispose(); this.mesh = canopy((g.settings.color ?? 0) + this.n++).mesh(undefined, { kind: 4 }); g.scene.add(this.mesh); }
  update(dt) {
    const g = this.g, P = g.player, v = P.vel; this.t += dt; if (this.armed > 0) { this.armed -= dt; if (P.onGround && this.armed < 8.6) this.armed = 0; }
    const falling = g.state === 'play' && !g.riding && !P.onGround && !P.inWater && !P.ride && !(g.armor && g.armor.flying) && !(g.health && g.health.down > 0);
    if (!this.open) {
      this.fall = falling && v.y < (this.armed > 0 ? -5 : -14) ? this.fall + dt : 0; if (this.fall > (this.dragonComing() ? 0.9 : this.armed > 0 ? 0.2 : 0.42) && this.height() > (this.armed > 0 ? 6.5 : 12)) { this.open = true; this.k = 0; this.fall = 0; g.audio.sfx('chute'); this.show(); this.heraOn(); g.shake = Math.max(g.shake || 0, 0.18); if (!this.tip) { this.tip = true; g.ui.hint(g.touchUI && g.touchUI.on ? 'Steer your parachute with the stick' : 'Steer your parachute with W A S D', 4500); } }
    } else if (!falling) { this.open = false; this.t = 0; this.heraOff(); if (P.onGround) { g.audio.sfx('land'); g.vfx.burst('smoke', tv.set(P.pos.x, P.pos.y + 0.2, P.pos.z), 8, { color: [0.8, 0.78, 0.7] }); if (this.landed) this.landed(P.pos); } }
    if (this.hera) { const h = this.hera, a = P.yaw + 1.9, w = Math.sin(this.t * 1.3) * 0.25; h.pos.set(P.pos.x + Math.sin(a) * 3.1 + w, P.pos.y + 0.5 + Math.sin(this.t * 0.9) * 0.3, P.pos.z + Math.cos(a) * 3.1); h.root.position.copy(h.pos); h.yaw = P.yaw + Math.PI; h.root.rotation.set(0, h.yaw, Math.sin(this.t * 1.3) * 0.12); this.hs.position.set(h.pos.x, h.pos.y + 2.1, h.pos.z); this.hs.scale.setScalar(damp(this.hs.scale.x, 0.56, 7, dt)); }
    const m = this.mesh; if (!m) return; this.k = damp(this.k, this.open ? 1 : 0, this.open ? 7 : 5, dt); if (!this.open && this.k < 0.03) { g.scene.remove(m); m.geometry.dispose(); this.mesh = null; return; }
    const s = this.open ? easeOutBack(clamp(this.k, 0, 1)) : this.k; m.scale.set(s, this.open ? 0.4 + 0.6 * s : s, s); const hs = Math.hypot(v.x, v.z); this.swing = damp(this.swing, clamp(hs / 9, 0, 0.5), 2, dt); const yaw = hs > 0.5 ? Math.atan2(v.x, v.z) : P.yaw; m.rotation.set(0, 0, 0); tv.set(Math.sin(yaw) * this.swing, 1, Math.cos(yaw) * this.swing).normalize(); m.quaternion.setFromUnitVectors(m.up, tv); m.position.set(P.pos.x, P.pos.y + (this.open ? 3.7 : 1.4 + this.k * 2), P.pos.z).addScaledVector(tv.setY(0), 1.2);
  }
  // called by the player's movement while it is open
  steer(dt, v) { v.y = damp(v.y, -3.5, 4.5, dt); }
  dragonComing() { const d = this.g.dragons; return !!(d && d.whistler) && this.fall < 0.9; }
  height() { const P = this.g.player.pos, f = this.g.world.floorBelow(P.x, P.y, P.z, 90); return P.y - Math.max(f, SEA); }
  clear() { this.heraOff(); this.open = false; this.fall = this.armed = 0; if (this.mesh) { this.g.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
}
