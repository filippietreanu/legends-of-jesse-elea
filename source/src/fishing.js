// Fishing! Hold a Fishing Rod, aim at water and click (or tap Cast) to cast the float. Wait for a bite, and when the
// float dips under, click again quickly to reel in: a fish, something funny (a soggy boot!), a little treasure, or
// sometimes a water Voxling that leaps out of the water for a battle. Works from the shore, a dock, or a boat.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { B, ITEMS, IS_SOLID } from './blocks.js';
import { SPECIES_BY_ID } from './creatures/species.js';
import { SEA, BIOME } from './world.js';
import { rand, randInt, clamp } from './util.js';
import { itemIcon } from './textures.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();
const SEG = 18;
// a red-and-white float with a little stick on top
function bobberBuilder(m) {
  const p = m.part('b', { pivot: [0, 0, 0] });
  for (let x = -3; x <= 2; x++) for (let y = -3; y <= 2; y++) for (let z = -3; z <= 2; z++) { const d = Math.hypot(x + 0.5, y + 0.5, z + 0.5); if (d <= 2.7) p.set(x, y, z, y >= 0 ? 0xe8303a : 0xfafafa, y >= 0 ? 0.15 : 0); }
  p.box(-1, 3, -1, 0, 5, 0, 0x2a2a30); p.set(-1, 6, -1, 0xffd24a, 0.5);
}
const NOTES = [
  'Ahoy! Whoever finds this bottle: the best fishing is at dawn and at night, when the big ones come up. — Captain Marina',
  'Dear finder, I hid some coins in this bottle for you. Spend them on something fun! — A friendly pirate',
  'If you hear singing out at sea at night, look for the glowing whale. Very few people have ever seen it!',
  'Roses are red, the sea is blue, I put a treasure in here just for you!',
  'Help! I am a message stuck in a bottle. Thank you for letting me out!',
  'Dolphins love racing speed boats. Go fast and they might jump right next to you!',
];

export class Fishing {
  constructor(g) {
    this.g = g; this.state = 'idle'; this.t = 0; this.mat = makeCreatureMaterial(); this.fx = [];
    const inst = instantiate('bobber', bobberBuilder, this.mat); this.bob = inst.root; this.bob.visible = false; g.scene.add(this.bob);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 3), 3));
    this.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x34343c, transparent: true, opacity: 0.85 })); this.line.frustumCulled = false; this.line.visible = false; g.scene.add(this.line);
    this.alert = document.createElement('div'); this.alert.id = 'fish-alert'; this.alert.className = 'hidden'; document.body.appendChild(this.alert);
  }
  get busy() { return this.state !== 'idle'; }
  // the tip of the rod, in the world: up and to the right of the hand
  tip(out) {
    const g = this.g, P = g.player, cam = g.camera;
    if (P.camMode === 'first' && !g.riding) return cam.localToWorld(out.set(0.46, -0.15, -0.7));
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    return out.set(P.pos.x + rx * 0.45 + fx * 0.9, P.pos.y + 2.5, P.pos.z + rz * 0.45 + fz * 0.9);
  }
  // where a cast lands: the first water surface along the view, or a few blocks ahead if you look up a little
  target() {
    const g = this.g, w = g.world, P = g.player; const eye = tv.set(P.pos.x, P.pos.y + P.eye, P.pos.z); const dir = P.viewDir(tv2);
    const surf = (x, z, yTop) => { const xi = Math.floor(x), zi = Math.floor(z); for (let y = Math.floor(yTop); y >= Math.floor(yTop) - 10; y--) { const b = w.get(xi, y, zi); if (b === B.WATER) return w.get(xi, y + 1, zi) === B.WATER ? -1 : y; if (IS_SOLID[b]) return -1; } return -1; };
    for (let d = 1.5; d <= 15; d += 0.25) {
      const x = eye.x + dir.x * d, y = eye.y + dir.y * d, z = eye.z + dir.z * d; const b = w.get(Math.floor(x), Math.floor(y), Math.floor(z));
      if (b === B.WATER) { const wy = surf(x, z, y + 1); if (wy >= 0) return { x, y: wy + 0.9, z, wy }; }
      if (IS_SOLID[b]) break;
    }
    // looking out over the water: drop the float about eight blocks out in front
    const L = Math.hypot(dir.x, dir.z) || 1;
    for (const d of [8, 6, 10, 4.5, 12]) { const x = eye.x + (dir.x / L) * d, z = eye.z + (dir.z / L) * d; const wy = surf(x, z, eye.y + 1); if (wy >= 0 && Math.abs(wy - eye.y) < 9) return { x, y: wy + 0.9, z, wy }; }
    return null;
  }
  click() {
    const g = this.g; if (this.state === 'idle') return this.cast();
    if (this.state === 'bite') return this.reel(true);
    if (this.state === 'wait' || this.state === 'fly') { g.audio.sfx('reel'); this.stop(); g.ui.toast('You reel in your line. Wait until the float dips under, then click!', ''); }
  }
  cast() {
    const g = this.g; const at = this.target();
    if (!at) { g.ui.toast('Aim at the water to cast your line', 'fail', itemIcon('fishing_rod')); return; }
    this.tip(tv3); this.from = tv3.clone(); this.at = at; this.flyT = 0; this.flyDur = 0.35 + Math.hypot(at.x - tv3.x, at.z - tv3.z) * 0.035;
    this.state = 'fly'; this.bob.visible = true; this.line.visible = true; this.bob.position.copy(this.from);
    g.audio.sfx('cast'); g.player.heldSwing = 1; this.casts = (this.casts || 0) + 1;
    if (!g._fishTip) { g._fishTip = true; g.ui.hint(`Wait for the float to dip under the water, then ${g.touchUI && g.touchUI.on ? 'tap Reel!' : 'click again'} quickly to reel in!`, 7000); }
  }
  stop() { this.state = 'idle'; this.bob.visible = false; this.line.visible = false; this.alert.className = 'hidden'; this.hooked = null; }
  // what's on the line? Fish and odd things, or now and then a water Voxling
  roll() {
    const g = this.g, w = g.world, a = this.at; const xi = Math.floor(a.x), zi = Math.floor(a.z);
    const bio = w.biomeAt(xi, zi); const sea = bio === BIOME.OCEAN || bio === BIOME.BEACH; const river = bio === BIOME.RIVER || (!sea && a.wy === SEA);
    let depth = 0; for (let y = a.wy; y > a.wy - 6 && w.get(xi, y, zi) === B.WATER; y--) depth++;
    const night = g.sky.isNight, warm = !(w.xmas || w.norse), cold = !!(w.xmas || w.norse), deep = depth >= 3;
    const healthy = g.team.some((m) => m.hp > 0);
    if (a.wy === SEA && healthy && Math.random() < 0.2 + (night ? 0.08 : 0) + (deep ? 0.04 : 0)) {
      const pool = [['finnick', 40], ['puffbub', sea ? (warm ? 26 : 8) : 0], ['jellybell', sea ? 16 : 0], ['rayglide', sea && deep ? 11 : 0], ['glimmangler', night && deep ? 12 : 0],
        ['narwhisk', sea ? (cold ? 12 : 5) : 0], ['snappadile', w.egypt && river ? 16 : 0], ['hippuddle', w.egypt && river ? 9 : 0], ['splatypus', river && !w.egypt ? 10 : 0], ['lumawhale', night && sea && deep ? 1.4 : 0],
        ['plesiodon', w.dino ? (sea ? 14 : river ? 8 : 0) : 0], ['orcalot', sea ? (deep ? 7 : 3) : 0], ['leapfin', sea ? 9 : 0], ['turtide', sea ? (warm ? 9 : 4) : 0], ['octopop', sea && deep ? 8 : sea ? 3 : 0]];
      const id = pick(pool); if (id && SPECIES_BY_ID[id]) return { voxling: id };
    }
    return { item: pick([['fish', 40], ['salmon', river || cold ? 20 : 6], ['tropical_fish', sea && warm ? 16 : 2], ['pufferfish', sea && warm ? 6 : 1], ['golden_fish', 1.3], ['old_boot', 6], ['seashell', sea ? 6 : 0], ['starfish', sea ? 5 : 0], ['pearl', sea && deep ? 0.8 : 0.1], ['message_bottle', sea ? 2.5 : 0.6], ['treasure', 1.6]]) };
  }
  reel(onBite) {
    const g = this.g; if (!onBite) { this.stop(); return; }
    const res = this.roll(); this.alert.className = 'hidden'; g.inv.wearOut('fishing_rod');
    if (res.voxling) return this.hook(res.voxling);
    let key = res.item; if (key === 'treasure') key = Math.random() < 0.5 ? g.randomPotion() : 'coins';
    this.state = 'reel'; this.reelT = 0; this.prize = key; g.audio.sfx('reel'); g.audio.sfx('splash', 0.8); g.vfx.burst('splash', tv.set(this.at.x, this.at.y, this.at.z), 8);
    this.makeSprite(key === 'coins' ? 'coin' : key);
  }
  makeSprite(key) {
    if (this.sprite) { this.g.scene.remove(this.sprite); this.sprite.material.map && this.sprite.material.map.dispose(); this.sprite.material.dispose(); }
    const tex = new THREE.TextureLoader().load(itemIcon(key)); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); this.sprite.scale.setScalar(0.7); this.sprite.position.set(this.at.x, this.at.y, this.at.z); this.g.scene.add(this.sprite);
  }
  land(key) {
    const g = this.g; if (this.sprite) { g.scene.remove(this.sprite); this.sprite.material.map && this.sprite.material.map.dispose(); this.sprite.material.dispose(); this.sprite = null; }
    g.audio.sfx('catch');
    if (key === 'coins') { const n = randInt(12, 30); g.addCoins(n, true); g.ui.toast(`You fished up a little bag of ${n} coins!`, 'bonus', itemIcon('coin')); }
    else {
      g.inv.add(key, 1); const fish = ['fish', 'salmon', 'tropical_fish', 'pufferfish', 'golden_fish'].includes(key);
      if (key === 'pearl') g.audio.sfx('fanfare');
      const msg = key === 'old_boot' ? 'You caught… a Soggy Boot! Well, it\'s something!' : key === 'golden_fish' ? 'WOW! A shiny Golden Fish!' : key === 'message_bottle' ? 'A Message in a Bottle! Use it to read the note.' : key === 'pearl' ? 'WOW! You fished up a shiny Pearl!' : key === 'starfish' ? 'A Starfish! Tata will love it for his aquarium.' : fish ? `You caught a ${ITEMS[key].name}!` : `+1 ${ITEMS[key].name}`;
      g.ui.toast(msg, key === 'golden_fish' ? 'bonus' : 'good', itemIcon(key));
      if (fish) { g.quests && g.quests.add('fish', 1); const day = g.dayCount | 0; if (g.fishDay !== day) { g.fishDay = day; g.fishToday = 0; } g.fishToday = (g.fishToday | 0) + 1; g.fishCaught = (g.fishCaught | 0) + 1; }
      if (key === 'golden_fish') { g.vfx.burst('success', tv.set(g.player.pos.x, g.player.pos.y + 1.4, g.player.pos.z), 30); g.audio.sfx('fanfare'); }
    }
    this.stop();
  }
  // a water Voxling on the line! It leaps out of the water and the battle begins
  hook(id) {
    const g = this.g, a = this.at, w = g.world; const sp = SPECIES_BY_ID[id];
    const dc = Math.hypot(a.x - w.camp.x, a.z - w.camp.z); const bb = g.badges ? Math.floor(g.badges.size * 1.5) : 0;
    let level = clamp(2 + Math.floor(dc / 22) + randInt(-1, 2) + bb, 3, 40); if (sp.legendary) level = randInt(34, 40);
    let use = id; if (sp.evo && level >= sp.evo.level && Math.random() < 0.4) use = sp.evo.to;
    this.state = 'hooked'; this.hookT = 0.75; this.bob.visible = false;
    g.audio.sfx('splash', 1.3); g.audio.sfx('bite'); for (let i = 0; i < 3; i++) g.vfx.burst('splash', tv.set(a.x + rand(-0.6, 0.6), a.y, a.z + rand(-0.6, 0.6)), 10);
    g.ui.banner(sp.legendary ? 'Something ENORMOUS is on the line!' : 'Whoa, a big one!', `A wild ${SPECIES_BY_ID[use].name} leaps out of the water!`, 2000);
    const c = g.spawner.spawnAt(use, new THREE.Vector3(a.x, SEA + 0.72, a.z), { level, radiant: Math.random() < 1 / 90 }); c.noticed = true; this.hooked = c;
    if (g.buzz) g.buzz(60);
  }
  update(dt) {
    const g = this.g; if (this.state === 'idle') return;
    if (g.state !== 'play') { if (g.state === 'battle' || g.state === 'title') this.stop(); return; }
    const sel = g.inv.selected(); const P = g.player.pos;
    if (sel !== 'fishing_rod' || g.inv.count('fishing_rod') <= 0 || (g.riding && !(g.riding.def && g.riding.def.water))) { this.stop(); return; }
    this.t += dt; const a = this.at;
    if (Math.hypot(a.x - P.x, a.z - P.z) > 24) { g.ui.toast('Your line went too far and came loose!', 'fail'); this.stop(); return; }
    if (this.state === 'fly') {
      this.flyT += dt; const k = Math.min(1, this.flyT / this.flyDur);
      this.bob.position.lerpVectors(this.from, tv.set(a.x, a.y, a.z), k); this.bob.position.y += Math.sin(Math.PI * k) * (1 + this.flyDur * 2);
      if (k >= 1) { this.state = 'wait'; this.waitT = rand(2.6, 8.5) * (g.sky.isNight ? 0.85 : 1); this.nibT = rand(1, 3); g.audio.sfx('plop'); g.vfx.burst('splash', tv.set(a.x, a.y, a.z), 4); }
    } else if (this.state === 'wait') {
      this.waitT -= dt; this.nibT -= dt; let dip = 0;
      if (this.nibT < 0) { this.nibT = rand(1.4, 3.2); this.nib = 0.25; if (Math.random() < 0.6) g.audio.sfx('plop', 0.5); }
      if (this.nib > 0) { this.nib -= dt; dip = -Math.sin((this.nib / 0.25) * Math.PI) * 0.12; }
      this.bob.position.set(a.x, a.y - 0.05 + Math.sin(this.t * 2.4) * 0.04 + dip, a.z);
      if (this.waitT <= 0) { this.state = 'bite'; this.biteT = g.touchUI && g.touchUI.on ? 1.7 : 1.35; g.audio.sfx('bite'); g.vfx.burst('splash', tv.set(a.x, a.y, a.z), 8); this.alert.textContent = g.touchUI && g.touchUI.on ? '❗ Tap Reel!' : '❗ Click to reel in!'; this.alert.className = ''; if (g.buzz) g.buzz(40); }
    } else if (this.state === 'bite') {
      this.biteT -= dt; this.bob.position.set(a.x + Math.sin(this.t * 30) * 0.04, a.y - 0.32, a.z + Math.cos(this.t * 27) * 0.04);
      if (Math.random() < dt * 12) g.vfx.burst('splash', tv.set(a.x, a.y, a.z), 1);
      if (this.biteT <= 0) { this.alert.className = 'hidden'; this.state = 'wait'; this.waitT = rand(3, 7); this.nibT = rand(1, 2); g.ui.toast('It got away! Click quicker when the float dips under.', ''); }
    } else if (this.state === 'reel') {
      this.reelT += dt; const k = Math.min(1, this.reelT / 0.6); const to = tv2.set(P.x, P.y + 1.3, P.z);
      if (this.sprite) { this.sprite.position.lerpVectors(tv.set(a.x, a.y, a.z), to, k); this.sprite.position.y += Math.sin(Math.PI * k) * 1.6; }
      this.bob.position.copy(this.sprite ? this.sprite.position : to);
      if (k >= 1) this.land(this.prize);
    } else if (this.state === 'hooked') {
      this.hookT -= dt; const c = this.hooked;
      if (c && c.alive) c.pos.y = SEA + 0.72 + Math.max(0, Math.sin((1 - this.hookT / 0.75) * Math.PI)) * 2.2;
      if (this.hookT <= 0) { this.stop(); if (c && c.alive) { c.pos.y = SEA + 0.72; if (g.team.some((m) => m.hp > 0)) g.battle.start(c); } }
    }
    // the fishing line hangs from the rod tip to the float with a little sag
    if (this.line.visible) {
      const pos = this.line.geometry.attributes.position; const t0 = this.tip(tv3); const b = this.bob.position;
      const sag = this.state === 'fly' || this.state === 'reel' ? 0.05 : this.state === 'bite' ? 0.02 : 0.35;
      for (let i = 0; i < SEG; i++) { const k = i / (SEG - 1); pos.setXYZ(i, t0.x + (b.x - t0.x) * k, t0.y + (b.y + 0.35 - t0.y) * k - Math.sin(Math.PI * k) * sag * Math.hypot(b.x - t0.x, b.z - t0.z) * 0.15, t0.z + (b.z - t0.z) * k); }
      pos.needsUpdate = true;
    }
  }
  // read a Message in a Bottle
  readBottle() {
    const g = this.g; if (!g.inv.take('message_bottle')) return; const note = NOTES[Math.floor(Math.random() * NOTES.length)];
    const r = Math.random(); let gift;
    if (r < 0.45) { const n = randInt(15, 40); g.addCoins(n, true); gift = `${n} coins`; } else if (r < 0.75) { g.inv.add('prism', 1); gift = 'a Prism Orb'; } else { const k = g.randomPotion(); g.inv.add(k, 1); gift = `a ${ITEMS[k].name}`; }
    g.audio.sfx('pickup'); g.ui.banner('A message in a bottle!', `“${note}”`, 5200); setTimeout(() => g.ui.toast(`Inside the bottle there was also ${gift}!`, 'bonus'), 1800);
  }
  clear() { this.stop(); if (this.sprite) { this.g.scene.remove(this.sprite); this.sprite = null; } }
}
function pick(list) { let tot = 0; for (const [, w] of list) tot += w; let r = Math.random() * tot; for (const [k, w] of list) { r -= w; if (r <= 0 && w > 0) return k; } return list[0][0]; }
