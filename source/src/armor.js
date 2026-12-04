// Armour and the Sky Suit.
// Craft a set of armour in Bag → Crafting → Armour and Jesse puts it on straight away. It shows on him and takes the sting
// out of monster hits; like tools it wears out a little with each hit and can be repaired. Use it from the bag (or pick it in
// the hotbar and use it) to take it off or swap sets.
// The Sky Suit is our own design: a steel suit with teal lights, a visor helmet, a little jetpack and rocket boots. Double-tap
// Jump (or press X) to take off, hold Jump to rise and Sneak to sink, Sprint to zoom. It runs on suit power, which refills on
// the ground; in the air an Energy Cell tops it up. Run out and the suit glides you gently down.
import * as THREE from 'three';
import { input, down } from './input.js';
import { itemIcon } from './textures.js';

export const ARMORS = {
  armor_copper: { name: 'Copper Armour', cut: 0.3, col: 0xd8783a, colD: 0x9a4a20, trim: 0xffc890 },
  armor_iron: { name: 'Iron Armour', cut: 0.45, col: 0xd4d8e0, colD: 0x7e8694, trim: 0xf6f8fc },
  armor_ruby: { name: 'Ruby Armour', cut: 0.6, col: 0xd02838, colD: 0x7a0e1c, trim: 0xffd24a, gem: 0xff6a7a },
  armor_dragon: { name: 'Dragon Scale Armour', cut: 0.75, col: 0x4e7c86, colD: 0x24363e, trim: 0xffb84a, gem: 0xff7a3a },
  sky_suit: { name: 'Sky Suit', cut: 0.5, col: 0xc4ccd6, colD: 0x5a6878, trim: 0x2ad8c8, gem: 0x4ff0e0, suit: true },
};
export const isArmor = (k) => !!ARMORS[k];
const tv = new THREE.Vector3();

export class Armor {
  constructor(g) { this.g = g; this.worn = null; this.power = 100; this.flying = false; this.lastJump = 0; this.flameT = 0; this.flyT = 0; this.emptyTip = 0; }
  load(o) { this.flying = false; this.worn = o && ARMORS[o.worn] && this.g.inv.count(o.worn) > 0 ? o.worn : null; this.power = o && o.power != null ? Math.min(100, Math.max(0, o.power)) : 100; }
  toJSON() { return { worn: this.worn, power: Math.round(this.power) }; }
  get def() { return this.worn ? ARMORS[this.worn] : null; }
  get suit() { return this.worn === 'sky_suit'; }
  look() { const d = this.def; return d ? { col: d.col, colD: d.colD, trim: d.trim, gem: d.gem, suit: !!d.suit, key: this.worn } : null; }
  put(k, quiet) {
    const g = this.g; if (!ARMORS[k] || g.inv.count(k) <= 0) return false;
    if (this.flying) this.land(true);
    this.worn = k; g.player.rebuild(); g.ui.hotKey = ''; if (g.health) g.health._key = '';
    if (!quiet) {
      g.audio.sfx('levelup'); g.vfx.burst('sparkle', tv.set(g.player.pos.x, g.player.pos.y + 1, g.player.pos.z), 26);
      const fly = ARMORS[k].suit ? (input.touch ? ' Double-tap Jump to fly!' : ' Double-tap Space (or press X) to fly!') : ' Monster hits hurt much less now.';
      g.ui.toast(`You put on the ${ARMORS[k].name}!${fly}`, 'good', itemIcon(k));
    }
    return true;
  }
  off(quiet) {
    const g = this.g; if (!this.worn) return; const k = this.worn; if (this.flying) this.land(true);
    this.worn = null; g.player.rebuild(); g.ui.hotKey = ''; if (g.health) g.health._key = '';
    if (!quiet) { g.audio.sfx('click'); g.ui.toast(`You took off the ${ARMORS[k].name}. Use it again to put it back on.`, '', itemIcon(k)); }
  }
  toggle(k) { if (this.worn === k) this.off(); else this.put(k); }
  // newly crafted armour goes straight on if it is better than what you're wearing
  crafted(k) { if (!ARMORS[k]) return; const d = this.def; if (!d || (ARMORS[k].cut > d.cut && !d.suit) || k === 'sky_suit') this.put(k); }
  // a hit: the armour takes part of it (and wears a little); what is left gets through
  absorb(n) {
    const d = this.def; if (!d || n <= 0) return n; const g = this.g, k = this.worn;
    const left = n * (1 - d.cut); const out = Math.floor(left) + (Math.random() < left - Math.floor(left) ? 1 : 0);
    const P = g.player.pos; g.vfx.burst('spark', tv.set(P.x, P.y + 1.1, P.z), 10, { color: d.suit ? [0.5, 1.4, 1.3] : [1.4, 1.2, 0.8] }); g.audio.sfx('bump');
    if (out <= 0 && (!this._blockTip || performance.now() - this._blockTip > 9000)) { this._blockTip = performance.now(); g.ui.toast(`Your ${d.name} blocked the hit!`, 'good', itemIcon(k)); }
    g.inv.wearOut(k, Math.max(1, Math.round(n * d.cut * 2))); if (g.health) g.health._key = '';
    if (g.inv.count(k) <= 0) { this.worn = null; this.flying = false; g.touchUI && g.touchUI.ridingMode(null); g.player.rebuild(); }
    return out;
  }
  dura() { return this.worn ? this.g.inv.dura(this.worn) : 1; }

  // ---------------------------------------------------------------- flying in the Sky Suit
  canFly() { const g = this.g; return this.suit && g.inv.count('sky_suit') > 0 && g.state === 'play' && !g.riding && !(g.health && g.health.down > 0); }
  toggleFly() { if (this.flying) this.land(); else this.takeOff(); }
  takeOff() {
    const g = this.g; if (!this.canFly()) { if (!this.suit && g.inv.count('sky_suit') > 0) g.ui.toast('Put on your Sky Suit first (Bag → use it)', 'fail', itemIcon('sky_suit')); return false; }
    if (this.power < 6 && !this.useCell()) { g.ui.toast('The Sky Suit is out of power. Stand on the ground for a moment to recharge it!', 'fail', itemIcon('sky_suit')); return false; }
    const P = g.player; this.flying = true; this.flyT = 0; P.onGround = false; P.vel.y = Math.max(P.vel.y, 7); P.crouch = false;
    g.audio.sfx('rocket', 1.3); g.vfx.burst('ember', tv.set(P.pos.x, P.pos.y + 0.1, P.pos.z), 22, { color: [1, 0.8, 0.4] }); g.vfx.burst('smoke', tv, 6);
    g.touchUI && g.touchUI.ridingMode('suit');
    if (!this._tip) { this._tip = true; g.ui.hint(input.touch ? 'You\'re flying! Hold Up to rise and Down to sink. Hold Down all the way to the ground to land.' : 'You\'re flying! Hold Space to rise, C to sink, Shift to zoom. Sink to the ground (or press X) to land.', 8000); }
    return true;
  }
  land(quiet) { const g = this.g; if (!this.flying) return; this.flying = false; g.touchUI && g.touchUI.ridingMode(null); if (!quiet) g.audio.sfx('land'); }
  useCell() { const g = this.g; if (g.inv.count('energy_cell') <= 0) return false; g.inv.take('energy_cell'); this.power = Math.min(100, this.power + 50); g.audio.sfx('pickup'); g.ui.toast('An Energy Cell powered up your Sky Suit (+50)', 'good', itemIcon('energy_cell')); g.ui.hotKey = ''; return true; }
  // called every frame (after the player has moved)
  update(dt) {
    const g = this.g, P = g.player;
    if (!this.flying) { if (P.onGround || P.inWater) this.power = Math.min(100, this.power + dt * 16); return; }
    if (!this.canFly() || P.inWater) { this.land(); return; }
    this.flyT += dt;
    const up = down('Space'); const boost = P.sprinting;
    if (this.power > 0) {
      this.power = Math.max(0, this.power - dt * (2.4 + (up ? 1.6 : 0) + (boost ? 2 : 0)));
      if (this.power < 15 && this.power + dt * 6 >= 15) g.ui.toast('Sky Suit power is low!', 'fail', itemIcon('sky_suit'));
      if (this.power <= 0 && !this.useCell() && performance.now() - this.emptyTip > 5000) { this.emptyTip = performance.now(); g.ui.toast('Out of suit power! Gliding down…', 'fail', itemIcon('sky_suit')); }
    }
    // touch down: on the ground and not climbing
    if (P.onGround && this.flyT > 0.5 && !up) { this.land(); return; }
    // rocket flames from the boots and the little jetpack
    this.flameT -= dt; if (this.flameT <= 0 && this.power > 0) {
      this.flameT = 0.035; const yaw = P.bodyYaw || 0; const s = Math.sin(yaw), c = Math.cos(yaw); const hot = up || boost ? 1.4 : 1;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 2; k++) g.vfx.glow.add(P.pos.x + c * side * 0.15 + (Math.random() - 0.5) * 0.06, P.pos.y - 0.04, P.pos.z - s * side * 0.15 + (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.5, -3.6 * hot, (Math.random() - 0.5) * 0.5, 0.26, 0.15 + Math.random() * 0.06, 3, 1.6 * hot, 0.5, 0, 1.6);
        g.vfx.glow.add(P.pos.x + c * side * 0.12 + s * 0.32, P.pos.y + 0.55, P.pos.z - s * side * 0.12 + c * 0.32, (Math.random() - 0.5) * 0.3, -2.6 * hot, (Math.random() - 0.5) * 0.3, 0.22, 0.12, 0.8, 2.4, 2.6, 0, 1.5);
      }
      if (Math.random() < 0.12) g.vfx.burst('smoke', tv.set(P.pos.x, P.pos.y - 0.3, P.pos.z), 1, { color: [0.75, 0.78, 0.82] });
    }
  }
  hudInfo() {
    if (!this.flying) return null; const P = this.g.player; const gy = this.g.world.floorBelow(P.pos.x, P.pos.y + 0.2, P.pos.z, 60);
    return { type: 'suit', speed: Math.round(Math.hypot(P.vel.x, P.vel.z) * 3.6), alt: Math.max(0, Math.round(P.pos.y - (gy > 0 ? gy : P.pos.y))), hp: this.dura(), fuel: this.power / 100, cells: this.g.inv.count('energy_cell') };
  }
}
