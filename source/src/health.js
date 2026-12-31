// Jesse's hearts: 10 hearts (20 health). Night monsters can knock some off; they come back on their own after a
// little while, and Health Potions refill them. Lose them all and Hera helps you back to camp (you keep everything).
import { clamp } from './util.js';
import { itemIcon } from './textures.js';

const $ = (id) => document.getElementById(id);
export class Health {
  constructor(g) { this.g = g; this.max = 20; this.hp = 20; this.invuln = 0; this.since = 99; this.regenT = 0; this.down = 0; this.hurtFx = 0; this._key = ''; }
  get full() { return this.hp >= this.max; }
  damage(n, o = {}) {
    const g = this.g; if (this.down > 0 || this.invuln > 0 || g.state !== 'play' || n <= 0) return false;
    if (g.pets && g.pets.shield() && Math.random() < 0.5) {
      this.invuln = 0.5; g.audio.sfx('shield'); const P = g.player.pos;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; g.vfx.glow.add(P.x + Math.cos(a) * 0.9, P.y + 1 + Math.sin(i) * 0.4, P.z + Math.sin(a) * 0.9, Math.cos(a) * 0.6, 0.4, Math.sin(a) * 0.6, 0.5, 0.14, 1.4, 1.2, 3, 0, 1); }
      if (!this._shieldTip || performance.now() - this._shieldTip > 8000) { this._shieldTip = performance.now(); g.ui.toast('Hera\'s Shield Rune blocked the hit!', 'good'); }
      return false;
    }
    if (g.arms && g.arms.blocks(o.from)) { this.invuln = 0.35; return false; }
    if (g.armor && g.armor.worn) { n = g.armor.absorb(n); if (n <= 0) { this.invuln = 0.5; return false; } }
    this.hp = Math.max(0, this.hp - n); this.invuln = 0.7; g.buzz && g.buzz(45); this.since = 0; this.hurtFx = 1; this._key = '';
    g.audio.sfx('hurt'); g.shake = Math.max(g.shake || 0, 0.35);
    const P = g.player; if (o.from) { const dx = P.pos.x - o.from.x, dz = P.pos.z - o.from.z, L = Math.hypot(dx, dz) || 1; const k = P.hull && P.hull.on ? 0.55 : 1; /* (on a ship or a train you keep your feet) */ P.vel.x += (dx / L) * 6 * k; P.vel.z += (dz / L) * 6 * k; P.vel.y = Math.max(P.vel.y, 5 * k); P.onGround = false; }
    if (this.hp <= 0 && g.inv && g.inv.count('cat_charm') > 0 && g.catCharmDay !== g.dayCount) {
      // Bastet's Nine Lives Charm: once a day it catches you before you are knocked out
      g.catCharmDay = g.dayCount; this.hp = this.max; this.invuln = 2.5; this._key = ''; g.audio.sfx('meow', 1.1); g.audio.sfx('shrine'); g.post && g.post.flash && g.post.flash(0.25);
      const Pp = g.player.pos; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.vfx.glow.add(Pp.x + Math.cos(a) * 0.8, Pp.y + 0.4 + (i % 3) * 0.5, Pp.z + Math.sin(a) * 0.8, Math.cos(a) * 0.8, 1.2, Math.sin(a) * 0.8, 0.7, 0.14, 3, 2.4, 0.8, 0, 1); }
      g.ui.banner('Bastet\'s charm saved you!', 'All your hearts are back. It works again tomorrow.', 3000); g.save && g.save(); return true;
    }
    if (this.hp <= 0) this.knockOut();
    else if (this.hp <= 6 && !this._lowTip) { this._lowTip = true; g.ui.hint('Low on hearts! Drink a Health Potion, or run back to the campfire', 7000); }
    return true;
  }
  heal(n) { const was = this.hp; this.hp = clamp(this.hp + n, 0, this.max); this._key = ''; if (this.hp > 6) this._lowTip = false; return this.hp - was; }
  knockOut() {
    const g = this.g; this.down = 2.6; this.hp = 0; if (g.armor) g.armor.land(true);
    if (g.riding) g.vehicles.dismount(true);
    let how = ''; for (const q of g.games || []) if (q.knocked && !how) how = q.knocked(); g.ui.banner('Knocked out!', how ? how : g.army && g.army.respawnSpot() ? 'Your friends carry you back to the tents…' : g.drac && g.drac.respawnSpot() ? 'Hera pulls you up into the castle yard…' : g.homes && g.homes.base ? 'Hera helps you back to your base…' : 'Hera helps you back to camp…', 2800); g.audio.sfx('faint'); g.post.flash(0.6);
    document.body.classList.add('ko');
  }
  respawn() {
    const g = this.g, spot = (g.army && g.army.respawnSpot()) || (g.drac && g.drac.respawnSpot()); const s = spot || (g.homes && g.homes.respawnSpot()) || g.world.spawn; g.player.pos.set(s.x, s.y + 0.1, s.z); g.player.vel.set(0, 0, 0); g.player.camInit = false;
    this.hp = this.max; this._key = ''; this.invuln = 3; this.since = 99; document.body.classList.remove('ko');
    if ((g.games || []).some((q) => q.wake && q.wake())) { g.respawnCompanion && g.respawnCompanion(); return; }
    if (g.monsters) g.monsters.clearNear(g.player.pos, 60);
    if (g.pets) g.pets.placeAll();
    g.respawnCompanion && g.respawnCompanion();
    g.ui.toast('You feel much better! You kept all your things.', 'good'); if (s === spot) g.drac.woke();
  }
  update(dt) {
    const g = this.g;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.down > 0) { this.down -= dt; if (this.down <= 0) this.respawn(); }
    this.since += dt;
    // hearts come back by themselves after a short break from danger (faster with Hera's Heal Rune)
    const heraHeal = g.pets && g.pets.hera.has('rune_heal') && g.pets.hera.root.visible && g.pets.hera.pos.distanceTo(g.player.pos) < 14;
    const ankh = g.inv && g.inv.count('ankh') > 0;
    if (this.hp < this.max && this.hp > 0 && this.since > (ankh ? 1 : heraHeal ? 3 : 6)) { this.regenT += dt; if (this.regenT > (ankh ? 1.1 : heraHeal ? 1.2 : 2.5)) { if (ankh && Math.random() < 0.5) g.vfx.burst('heal', g.player.pos.clone().setY(g.player.pos.y + 1), 3); this.regenT = 0; this.heal(1); if (heraHeal) g.vfx.burst('heal', g.player.pos.clone().setY(g.player.pos.y + 1), 4); } }
    if (this.hurtFx > 0) { this.hurtFx = Math.max(0, this.hurtFx - dt * 1.8); }
    const low = this.hp > 0 && this.hp <= 4 ? 0.25 + 0.15 * Math.sin(performance.now() / 180) : 0;
    $('hurt').style.opacity = Math.max(this.hurtFx * 0.85, low).toFixed(3);
  }
  hud() {
    const A = this.g.armor && this.g.armor.worn; const ad = A ? Math.round(this.g.inv.dura(A) * 20) * 5 : 0;
    const key = this.hp + '/' + this.max + (A ? A + ad : ''); if (key === this._key) return; this._key = key;
    const el = $('hearts'); let h = '';
    for (let i = 0; i < this.max / 2; i++) { const v = this.hp - i * 2; h += `<span class="ht ${v >= 2 ? 'f' : v === 1 ? 'h' : 'e'}"></span>`; }
    if (A) h += `<span class="arm" title="Armour"><img src="${itemIcon(A)}"><b style="color:${ad > 50 ? '#9dffc8' : ad > 20 ? '#ffd24a' : '#ff8a8a'}">${ad}%</b></span>`;
    el.innerHTML = h; el.classList.toggle('low', this.hp <= 4); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  toJSON() { return { hp: this.hp }; }
  load(o) { this.hp = clamp(o && o.hp > 0 ? o.hp : this.max, 1, this.max); this._key = ''; this.down = 0; document.body.classList.remove('ko'); }
}
