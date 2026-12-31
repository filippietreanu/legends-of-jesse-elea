// Touch controls: floating thumb-stick (left), drag-to-look (right), action buttons and a utility row.
// Everything feeds the same `input` state the keyboard/mouse path uses, so gameplay code stays shared.
// the word on the big button for the old weapons
const LAB = { battle_axe: 'Chop', mace: 'Thump', scythe: 'Reap', grapple: 'Shoot', greatsword: 'Hold!', daggers: 'Stab', spear: 'Hold!', lance: 'Charge', throwing_axe: 'Throw', hand_cannon: 'Fire!', fire_pot: 'Throw', war_horn: 'Blow' };
export const USABLE = new Set(['armor_copper', 'armor_iron', 'armor_ruby', 'armor_dragon', 'sky_suit', 'tonic', 'revive', 'lure', 'team_tonic', 'golden_revive', 'star_snack', 'evo_crystal', 'cure', 'power_potion', 'guard_potion', 'swift_potion', 'health_potion', 'big_health_potion', 'cat_potion', 'restore_potion', 'golden_apple', 'honey_cake', 'berry_cake', 'carrot', 'bread', 'pumpkin_pie', 'dates', 'sun_disc', 'fish', 'salmon', 'cooked_fish', 'pufferfish', 'message_bottle', 'seashell', 'treasure_map', 'cupcake', 'smoothie', 'pizza', 'ice_pop', 'sushi', 'bubble_wand', 'confetti', 'ball', 'dino_egg', 'hot_cocoa', 'mega_nuke', 'golden_whistle', 'covrigi', 'papanasi', 'popcorn', 'ice_cream']);
import { ITEMS } from './blocks.js';
import { input } from './input.js';
import { itemIcon } from './textures.js';
import { icon } from './icons.js';

const LOOK = 2.4; // touch pixels → mouse-pixel equivalents
const R = 54; // stick radius in px

export class Touch {
  constructor(g) {
    this.g = g; this.on = false; this.joyId = null; this.lookId = null; this.origin = [0, 0]; this.last = [0, 0]; this.actMode = 'throw'; this.heldKey = undefined;
    this.build();
  }
  build() {
    const el = document.createElement('div'); el.id = 'touch'; el.className = 'hidden';
    el.innerHTML = `<div id="t-zone"></div>
      <div id="t-joy"><div class="base"></div><div class="knob"></div></div>
      <div id="t-joyhint"></div>
      <div id="t-right">
        <button class="tb big" id="t-act"><img alt=""><span class="lb">Throw</span></button>
        <button class="tb" id="t-mine">${icon('pick')}<span class="lb">Mine</span></button>
        <button class="tb" id="t-jump">${icon('up')}<span class="lb">Jump</span></button>
        <button class="tb sm" id="t-sneak">${icon('sneak')}<span class="lb">Sneak</span></button>
        <button class="tb sm" id="t-call" aria-label="Whistle for your dragon">${icon('whistle')}</button>
      </div>`;
    document.body.appendChild(el); this.el = el;
    this.zone = el.querySelector('#t-zone'); this.joy = el.querySelector('#t-joy'); this.knob = this.joy.querySelector('.knob');
    const zone = this.zone;
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return; e.preventDefault(); this.g.audio.init();
      const stickSide = document.body.classList.contains('lefty') ? e.clientX > innerWidth * 0.58 : e.clientX < innerWidth * 0.42;
      if (stickSide && this.joyId === null) { this.joyId = e.pointerId; this.origin = [e.clientX, e.clientY]; this.joy.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; this.knob.style.transform = 'translate(-50%, -50%)'; this.joy.classList.add('on'); this.el.classList.add('moving'); }
      else if (this.lookId === null) { this.lookId = e.pointerId; this.last = [e.clientX, e.clientY]; }
      else return;
      try { zone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.joyId) {
        const dx = e.clientX - this.origin[0], dy = e.clientY - this.origin[1]; const m = Math.hypot(dx, dy); const k = m > R ? R / m : 1;
        input.joyX = (dx * k) / R; input.joyY = (-dy * k) / R; input.joySprint = m > R * 1.32 && -dy > Math.abs(dx) * 0.5;
        this.knob.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`; this.joy.classList.toggle('sprint', input.joySprint);
      } else if (e.pointerId === this.lookId) { this.look(e); }
    });
    const end = (e) => {
      if (e.pointerId === this.joyId) { this.joyId = null; input.joyX = input.joyY = 0; input.joySprint = false; this.joy.classList.remove('on', 'sprint'); this.el.classList.remove('moving'); }
      if (e.pointerId === this.lookId) this.lookId = null;
    };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
    // buttons
    const hold = (btn, down, up, dragLook) => {
      let id = null;
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; this.last = [e.clientX, e.clientY]; try { btn.setPointerCapture(id); } catch (err) { /* ignore */ } btn.classList.add('on'); this.g.audio.init(); down && down(); });
      btn.addEventListener('pointermove', (e) => { if (e.pointerId === id && dragLook) this.look(e); });
      const rel = (e) => { if (e.pointerId !== id) return; id = null; btn.classList.remove('on'); up && up(); };
      btn.addEventListener('pointerup', rel); btn.addEventListener('pointercancel', rel); btn.addEventListener('lostpointercapture', rel);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    const $ = (s) => el.querySelector(s);
    hold($('#t-jump'), () => { input.keys.add('Space'); input.pressed.add('Space'); }, () => input.keys.delete('Space'));
    hold($('#t-mine'), () => { if (this.riding === 'heli' || this.riding === 'dragon') input.vRocket = true; else input.mineHold = true; }, () => { input.mineHold = false; }, true);
    hold($('#t-act'), () => { if (this.actMode === 'vgun') input.vGun = true; else if (this.actMode === 'vbomb') input.vBomb = true; else if (this.actMode === 'mine') input.mineHold = true; else if (this.actMode === 'fire') { input.fireHold = true; input.clicked[2] = true; } else if (this.actMode === 'swing') input.clicked[0] = true; else input.clicked[2] = true; }, () => { input.mineHold = false; input.fireHold = false; input.vGun = false; }, true);
    hold($('#t-call'), () => { if (this.g.dragons) this.g.dragons.whistle(); });
    hold($('#t-sneak'), () => { if (this.riding) { input.keys.add('KeyC'); return; } if (input.keys.has('KeyC')) input.keys.delete('KeyC'); else input.keys.add('KeyC'); $('#t-sneak').classList.toggle('lit', input.keys.has('KeyC')); }, () => { if (this.riding) input.keys.delete('KeyC'); });
  }
  look(e) { input.dx += (e.clientX - this.last[0]) * LOOK; input.dy += (e.clientY - this.last[1]) * LOOK; this.last = [e.clientX, e.clientY]; }
  setEnabled(v) { this.on = v; input.touch = v; document.body.classList.toggle('touch', v); this.show(this.visible); }
  show(v) { this.visible = v; this.el.classList.toggle('hidden', !(v && this.on)); if (!v) this.reset(); }
  // in a vehicle the jump and sneak buttons become Up / Down (helicopter), Hop (kart) or Boost (plane)
  ridingMode(type) {
    const flyer = type === 'heli' || type === 'dragon' || type === 'suit' || type === 'balloon'; this.el.classList.toggle('riding-soft', type === 'jet' || type === 'balloon'); if (type === 'ride') { this.reset(); }  this.riding = type; const el = this.el, gun = type === 'cannon' || type === 'tank' || type === 'catapult' || type === 'elephant' || type === 'bombard' || type === 'fighter' || type === 'ship' || type === 'train'; el.classList.toggle('riding', !!type); el.classList.toggle('riding-ship', type === 'ship'); el.classList.toggle('sky', !!(type === 'ship' && this.g.riding && this.g.riding.ship && this.g.riding.ship.o.sky)); el.classList.toggle('riding-fighter', type === 'fighter'); el.classList.toggle('riding-heli', flyer); el.classList.toggle('riding-guns', gun); el.classList.toggle('riding-one', type === 'catapult' || type === 'glider' || type === 'train'); el.classList.toggle('riding-two', type === 'bombard'); el.classList.toggle('riding-race', type === 'racer' || type === 'crosser');
    el.querySelector('#t-jump .lb').textContent = flyer || type === 'ship' ? 'Up' : type === 'kart' || type === 'jetski' ? 'Hop' : type === 'cannon' ? 'Fly!' : type === 'elephant' ? 'Trumpet' : type === 'tank' ? 'Rocket' : type === 'boat' ? 'Horn' : type === 'plane' ? 'Boost' : type === 'racer' || type === 'crosser' ? 'Turbo' : type === 'jet' || type === 'fighter' ? 'Roll' : type === 'pig' || type === 'camel' || type === 'chariot' ? 'Hop' : type === 'horse' ? 'Leap' : 'Jump';
    el.querySelector('#t-sneak .lb').textContent = flyer || type === 'ship' ? 'Down' : type === 'fighter' ? 'Faster' : 'Sneak'; if (type) { input.keys.delete('KeyC'); el.querySelector('#t-sneak').classList.remove('lit'); }
    el.querySelector('#t-mine .lb').textContent = type === 'heli' ? 'Rocket' : type === 'dragon' ? 'Fireball' : type === 'cannon' || type === 'bombard' ? 'Zoom' : type === 'elephant' ? 'Stamp' : type === 'tank' ? 'Gun' : type === 'fighter' ? 'Missile' : type === 'ship' ? 'Harpoon' : 'Mine'; input.vGun = false;
    const pic = (id, n) => el.querySelector(`#${id} .ic use`).setAttribute('href', '#i-' + n); pic('t-mine', type === 'dragon' ? 'fire' : type === 'heli' ? 'boom' : type === 'cannon' || type === 'bombard' ? 'aim' : type === 'elephant' ? 'stamp' : type === 'tank' ? 'bullets' : type === 'fighter' ? 'missile' : type === 'ship' ? 'harpoon' : 'pick'); pic('t-sneak', flyer || type === 'ship' ? 'fallen' : type === 'fighter' ? 'bolt' : 'sneak'); pic('t-jump', type === 'cannon' ? 'shellman' : type === 'elephant' ? 'sound' : type === 'tank' ? 'missile' : type === 'jet' || type === 'fighter' ? 'roll' : type === 'plane' || type === 'racer' || type === 'crosser' ? 'bolt' : type === 'boat' ? 'sound' : 'up');
    this.heldKey = undefined;
  }
  reset() { this.joyId = this.lookId = null; input.joyX = input.joyY = 0; input.joySprint = false; input.mineHold = false; input.fireHold = false; input.keys.delete('Space'); this.joy.classList.remove('on', 'sprint'); this.el.classList.remove('moving'); this.el.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); }
  // keep the action button's icon/label in step with the selected item
  update() {
    if (!this.on || !this.visible) return; const dg = this.g.dragons, wd = dg && !this.g.riding ? dg.whistler : null, call = !!wd && !wd.swoop && (!wd.with || !wd.root.visible || wd.pos.distanceTo(this.g.player.pos) > 11); if (call !== this._call) { this._call = call; this.el.querySelector('#t-call').classList.toggle('on', call); }
    const k = this.g.inv.selected(); const n = k ? this.g.inv.count(k) : 0; const fishing = k === 'fishing_rod' && this.g.fishing ? this.g.fishing.state : ''; const key = (k || '') + ':' + (n > 0) + ':' + (this.riding || '') + ':' + fishing;
    if (key === this.heldKey) return; this.heldKey = key;
    let mode = 'mine', label = 'Mine';
    const it = n > 0 && ITEMS[k];
    if (this.riding === 'heli' || this.riding === 'plane' || this.riding === 'dragon') { mode = this.riding === 'plane' ? 'vbomb' : 'vgun'; label = this.riding === 'heli' ? 'Fire' : this.riding === 'dragon' ? 'Flame' : 'Bomb'; }
    else if (this.riding === 'jet') { mode = 'swing'; label = 'Smoke'; }
    else if (this.riding === 'cannon' || this.riding === 'tank' || this.riding === 'catapult' || this.riding === 'bombard' || this.riding === 'fighter' || this.riding === 'ship') { mode = 'vgun'; label = 'Fire!'; } else if (this.riding === 'elephant') { mode = 'vgun'; label = 'Trunk'; } else if (this.riding === 'train') { mode = 'vgun'; label = 'Whistle'; }
    else if (n > 0 && k === 'fishing_rod') { mode = 'fish'; label = fishing === 'bite' ? 'Reel!' : fishing && fishing !== 'idle' ? 'Reel in' : 'Cast'; }
    else if (it && it.weapon) { const melee = k.startsWith('sword_') || k === 'dragonfang' || k === 'trident' || ['longsword', 'war_hammer', 'halberd', 'morning_star', 'shield', 'battle_axe', 'mace', 'scythe', 'grapple'].includes(k); mode = melee ? 'swing' : 'fire'; label = LAB[k] ? LAB[k] : k === 'shield' ? 'Bash' : k === 'war_hammer' ? 'Slam' : melee ? 'Swing' : k === 'flail' ? 'Whirl' : k === 'longbow' ? 'Draw' : k === 'crossbow' ? 'Shoot' : k === 'garlic' ? 'Throw' : 'Fire'; }
    else if (it && (it.vehicle || it.place)) { mode = 'place'; label = it.kit || it.bridge ? 'Build' : 'Place'; }
    else if (it && it.seed && n > 0) { mode = 'place'; label = 'Plant'; }
    else if (n > 0 && k === 'firework') { mode = 'place'; label = 'Launch'; }
    else if (n > 0 && (k === 'orb' || k === 'prism' || k === 'berry')) { mode = 'throw'; label = k === 'berry' ? 'Toss' : 'Throw'; }
    else if (n > 0 && it && it.toy) { mode = 'use'; label = k === 'ball' ? 'Throw' : k === 'confetti' ? 'Pop!' : 'Blow'; }
    else if (n > 0 && k === 'treasure_map') { mode = 'use'; label = 'Look'; }
    else if (n > 0 && USABLE.has(k)) { mode = 'use'; label = 'Use'; }
    else if (n > 0 && k.startsWith('b:')) { mode = 'place'; label = 'Place'; }
    this.actMode = mode; const b = this.el.querySelector('#t-act'); b.querySelector('.lb').textContent = label; const img = b.querySelector('img');
    if (this.riding === 'jet') { img.style.display = 'none'; b.dataset.mode = mode; return; }
    const ik = mode === 'vgun' ? (this.riding === 'dragon' ? 'ember_core' : this.riding === 'cannon' || this.riding === 'tank' || this.riding === 'catapult' || this.riding === 'elephant' || this.riding === 'bombard' || this.riding === 'fighter' ? this.riding : this.riding === 'ship' ? 'cannon' : this.riding === 'train' ? 'golden_whistle' : 'energy_cell') : mode === 'vbomb' ? 'b:115' : k;
    if (ik && (n > 0 || mode === 'vgun' || mode === 'vbomb')) { img.src = itemIcon(ik); img.style.display = ''; } else img.style.display = 'none';
    b.dataset.mode = mode; b.classList.toggle('bite', mode === 'fish' && fishing === 'bite');
  }
}
