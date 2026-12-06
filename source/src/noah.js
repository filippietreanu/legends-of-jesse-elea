// Cousin Noah's games. He hangs out on a beach on every island, and as well as battling he can:
//  - play hide and seek: he counts you in, hides somewhere close by, and giggles now and then so you can find him;
//  - give you a treasure map once a day: a golden chest is buried somewhere on the island and the map marks it with an X.
import * as THREE from 'three';
import { B, IS_SOLID, ITEMS, isLeaves, isLog } from './blocks.js';
import { W, D, H, SEA } from './world.js';
import { rand, randInt } from './util.js';
import { itemIcon } from './textures.js';

const tv = new THREE.Vector3();
export const dirName = (dx, dz) => { const a = Math.atan2(dx, -dz); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
const HIDE_LINES = ['Hee hee! You found me!', 'Aww, how did you see me? You are SO good at this!', 'Found me! Okay, my turn next time… just kidding, I love hiding!', 'You found me! I thought nobody would ever look there!'];
const GIGGLES = ['Noah giggles somewhere', 'You hear a little “hee hee!”', 'Something rustles', 'Shhh… was that Noah?'];

export class NoahGames {
  constructor(g) { this.g = g; this.hs = null; this.huntHintT = 4; }
  get noah() { const R = this.g.rangers; return R ? R.list.find((r) => r.d && r.d.key === 'noah') : null; }
  get name() { return this.g.heroName || 'cousin'; }
  say(text, kind = 'bonus') { this.g.ui.toast(`Cousin Noah: “${text}”`, kind); }

  // ---------------------------------------------------------------- talking to Noah: a little menu of things to do together
  panel(r) {
    const g = this.g; const el = document.getElementById('pause'); if (!el) return;
    // talking to him while he's hiding means you found him!
    if (this.hs && this.hs.phase === 'seek') { this.endHide(true); return; }
    if (this.hs) { this.say('No peeking! I\'m still counting… I mean hiding!', ''); return; }
    g.state = 'menu'; g.menuKind = 'noah'; if (document.pointerLockElement) document.exitPointerLock();
    const H = this.g.treasureHunt; const huntHere = H && H.theme === g.world.theme;
    const mapDone = g.noahMapDay === g.dayCount && !H;
    const tiles = [
      ['hide', '🙈', 'Hide and seek', this.hs ? 'We are playing now!' : 'I hide, you find me'],
      ['hunt', '🗺️', 'Treasure hunt', H ? (huntHere ? 'Follow the X on your map' : 'Your map is for another island') : mapDone ? 'New map tomorrow' : 'X marks the spot'],
      ...(r.canBattle ? [['battle', '⚔️', 'Battle', 'My sea Voxlings vs yours']] : []),
      ['bye', '👋', 'See you later', ''],
    ];
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Cousin Noah</h2><p class="csub" style="text-align:left;margin-top:-6px">“Hey ${this.name}! What do you want to do?”</p>
      <div class="ptiles">${tiles.map(([k, i, l, sub]) => `<button class="ptile ${k === 'hide' ? 'primary' : ''}" data-n="${k}"><span class="pi">${i}</span><span>${l}</span>${sub ? `<small style="font-size:11px;font-weight:700;opacity:.8">${sub}</small>` : ''}</button>`).join('')}</div>`;
    const close = () => { g.ui.closePanels(); g.state = 'play'; g.menuKind = null; g.requestLock && g.requestLock(); };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); close(); };
    el.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => {
      g.audio.sfx('click'); const k = b.dataset.n; close();
      if (k === 'hide') this.startHide(r); else if (k === 'hunt') this.startHunt(r);
      else if (k === 'battle') { if (g.team.some((m) => m.hp > 0)) g.battle.startTrainer(r); else g.ui.toast('Your team needs rest first', 'fail'); }
      else this.say(`See you later, ${this.name}!`, '');
    });
    g.ui.show('pause'); g.ui.show('dim');
  }

  // ---------------------------------------------------------------- hide and seek
  // a spot 12–32 blocks from Noah, on dry ground with room to stand, ideally tucked behind something so you can't see him straight away
  hidingSpot(n) {
    const g = this.g, w = g.world, P = g.player.pos, eye = tv.set(P.x, P.y + 1.6, P.z).clone();
    let best = null;
    for (let t = 0; t < 140; t++) {
      const a = rand(0, Math.PI * 2), d = rand(12, 32); const x = Math.floor(n.home.x + Math.cos(a) * d), z = Math.floor(n.home.z + Math.sin(a) * d);
      if (x < 4 || z < 4 || x > W - 5 || z > D - 5 || w.arenaAt(x, z, 2)) continue;
      const f = w.floorBelow(x + 0.5, n.home.y + 8, z + 0.5, 16); if (!(f > SEA + 0.5) || Math.abs(f - n.home.y) > 7) continue;
      const fy = Math.floor(f); const under = w.get(x, fy - 1, z); if (!IS_SOLID[under] || under === B.WATER || isLeaves(under) || under === B.LAVA) continue;
      if (IS_SOLID[w.get(x, fy, z)] || IS_SOLID[w.get(x, fy + 1, z)]) continue;
      // cover: solid blocks, leaves and logs close around him
      let cover = 0; for (let ox = -2; ox <= 2; ox++) for (let oz = -2; oz <= 2; oz++) for (let oy = 0; oy <= 2; oy++) { const q = w.get(x + ox, fy + oy, z + oz); if (q !== B.AIR && (IS_SOLID[q] || isLeaves(q) || isLog(q))) cover++; }
      // can you see him from where you stand?
      let hidden = false; const hx = x + 0.5, hy = fy + 1.4, hz = z + 0.5;
      for (let k = 1; k < 12 && !hidden; k++) { const s = k / 12; const q = w.get(Math.floor(eye.x + (hx - eye.x) * s), Math.floor(eye.y + (hy - eye.y) * s), Math.floor(eye.z + (hz - eye.z) * s)); if (q !== B.AIR && (IS_SOLID[q] || isLeaves(q))) hidden = true; }
      const score = cover * 0.6 + (hidden ? 8 : 0) + rand(0, 2);
      if (!best || score > best.score) best = { x: hx, y: fy, z: hz, score };
    }
    return best;
  }
  startHide(n) {
    const g = this.g; if (this.hs) { this.say('We are already playing! Come and find me!'); return; }
    if (g.family && g.family.dash) { this.say('Finish Uncle Ted\'s Ring Dash first, then come and play!', ''); return; }
    const spot = this.hidingSpot(n); if (!spot) { this.say('Hmm, there is nowhere good to hide around here. Let\'s play somewhere else!'); return; }
    this.hs = { n, spot, phase: 'count', t: 3.6, left: 120, hintT: 10, beat: 0 };
    g.ui.banner('Hide and seek!', `Close your eyes, ${this.name}… Noah is hiding!`, 3000); g.audio.sfx('notice');
    this.say('Cover your eyes and count to ten! No peeking!');
  }
  endHide(found) {
    const g = this.g, h = this.hs; if (!h) return; this.hs = null; const n = h.n; g.ui.gameChip(null);
    g.vfx.burst('sparkle', tv.set(n.pos.x, n.pos.y + 1.2, n.pos.z), 24); n.waveT = 2.4;
    if (found) {
      const day = g.dayCount | 0; if (g.noahHideDay !== day) { g.noahHideDay = day; g.noahHideWins = 0; }
      g.noahHideWins = (g.noahHideWins | 0) + 1; const prize = g.noahHideWins <= 3;
      g.audio.sfx('fanfare'); g.vfx.burst('success', tv.set(n.pos.x, n.pos.y + 1, n.pos.z), 40, { speed: 0.7 }); g.vfx.burst('hearts', tv.set(n.pos.x, n.pos.y + 2, n.pos.z), 10);
      g.ui.banner('You found Noah!', `${Math.round(120 - h.left)} seconds · great seeking!`, 3000); this.say(HIDE_LINES[randInt(0, HIDE_LINES.length - 1)]);
      if (prize) {
        const loot = [['berry', randInt(2, 4)], [['orb', 3], ['health_potion', 1], ['honey_cake', 1], ['cooked_fish', 2], ['tonic', 1]][randInt(0, 4)]];
        if (Math.random() < 0.35) loot.push(['prism', 1]); if (Math.random() < 0.15) loot.push(['star_snack', 1]);
        for (const [k, c] of loot) { if (!ITEMS[k]) continue; g.inv.add(k, c); g.ui.toast(`+${c} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
        g.addCoins(randInt(15, 30)); g.quests && g.quests.add('hide', 1);
      } else g.ui.toast('That was fun! (Noah\'s prizes come back tomorrow, but you can keep playing.)', 'good');
    } else {
      g.ui.banner('Noah wins this time!', 'He was hiding close by', 2600); this.say('Here I am! I was right here the whole time! Hee hee!', ''); g.audio.sfx('chirp', 1.4);
    }
    setTimeout(() => { if (this.hs) return; g.vfx.burst('sparkle', tv.set(n.pos.x, n.pos.y + 1.2, n.pos.z), 20); n.goHome(); }, 2600);
    g.save && g.save();
  }
  updateHide(dt) {
    const g = this.g, h = this.hs; if (!h) return; const P = g.player.pos, n = h.n;
    if (h.phase === 'count') {
      h.t -= dt; const k = Math.min(10, Math.max(1, Math.ceil((3.6 - h.t) / 0.36)));
      if (k !== h.beat) { h.beat = k; g.ui.gameChip(`🙈 Hide and seek · Noah is hiding… <b class="t">${k}</b>`); g.audio.sfx('click'); }
      if (h.t <= 0) { h.phase = 'seek'; g.vfx.burst('sparkle', tv.set(n.pos.x, n.pos.y + 1.2, n.pos.z), 20); n.moveTo(h.spot, rand(0, Math.PI * 2)); g.ui.hint('Ready or not, here I come! Find Cousin Noah!', 4000); g.audio.sfx('notice'); }
      return;
    }
    h.left -= dt; const d = Math.hypot(P.x - h.spot.x, P.z - h.spot.z);
    if (d < 2.4 && Math.abs(P.y - h.spot.y) < 2.6) { this.endHide(true); return; }
    if (d > 90) { this.hs = null; g.ui.gameChip(null); this.say('You went too far away, so I came back. Let\'s play again soon!', ''); n.goHome(); return; }
    if (h.left <= 0) { this.endHide(false); return; }
    h.hintT -= dt;
    if (h.hintT <= 0) { h.hintT = rand(12, 17); g.audio.sfx('chirp', 1.5); g.ui.toast(`${GIGGLES[randInt(0, GIGGLES.length - 1)]} to the ${dirName(h.spot.x - P.x, h.spot.z - P.z)}…`, 'good'); }
    h.tick = (h.tick || 0) - dt; if (h.tick <= 0) { h.tick = 0.25; const heat = d < 6 ? '🔥 Really hot!' : d < 12 ? '♨️ Warm…' : d < 22 ? '🙂 Getting closer…' : '❄️ Cold'; g.ui.gameChip(`🙈 Find Noah! ${heat} · <b class="t${h.left < 15 ? ' low' : ''}">${Math.ceil(h.left)}</b>s`); }
  }

  // ---------------------------------------------------------------- treasure hunt: a golden chest buried somewhere, X marks the spot
  huntSpot(n) {
    const w = this.g.world, c = w.camp; const base = this.g.homes && this.g.homes.base;
    for (let t = 0; t < 600; t++) {
      const a = rand(0, Math.PI * 2), d = rand(45, 115); const x = Math.floor(n.home.x + Math.cos(a) * d), z = Math.floor(n.home.z + Math.sin(a) * d);
      if (x < 8 || z < 8 || x > W - 9 || z > D - 9 || w.arenaAt(x, z, 6) || Math.hypot(x - c.x, z - c.z) < 20) continue;
      if (base && Math.hypot(x - base.x, z - base.z) < 16) continue; if (this.g.homes && this.g.homes.protects(x, w.groundAt(x, z), z)) continue;
      const gy = w.groundAt(x, z); if (gy <= SEA + 1 || gy >= H - 6) continue; const top = w.get(x, gy, z);
      if (!IS_SOLID[top] || isLeaves(top) || isLog(top) || top === B.WATER || top === B.LAVA || top === B.ICE || top === B.TREASURE) continue;
      if (IS_SOLID[w.get(x, gy + 1, z)] || IS_SOLID[w.get(x, gy - 1, z)] === 0) continue;
      let flat = true; for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(w.groundAt(x + ox, z + oz) - gy) > 2) flat = false; if (!flat) continue;
      return { x, y: gy - 1, z };
    }
    return null;
  }
  startHunt(n) {
    const g = this.g, H = g.treasureHunt;
    if (H) { if (H.theme === g.world.theme) { this.say(`Your treasure is still buried ${Math.round(Math.hypot(H.x - g.player.pos.x, H.z - g.player.pos.z))} blocks to the ${dirName(H.x - g.player.pos.x, H.z - g.player.pos.z)}! Look for the red X on your map.`); } else this.say('Your treasure map is for another island! Sail back there to find it.'); return; }
    if (g.noahMapDay === g.dayCount) { this.say('I only have one map a day. Come back tomorrow for a new one!', ''); return; }
    const s = this.huntSpot(n); if (!s) { this.say('Hmm, I can\'t find a good spot to bury it today. Try again tomorrow!', ''); return; }
    const w = g.world; w.setBlock(s.x, s.y, s.z, B.TREASURE); g.updateMapPixel && g.updateMapPixel(s.x, s.z);
    g.treasureHunt = { x: s.x, y: s.y, z: s.z, theme: w.theme }; g.noahMapDay = g.dayCount;
    g.inv.add('treasure_map', 1); g.ui.toast('+1 Noah\'s Treasure Map', 'bonus', itemIcon('treasure_map')); g.audio.sfx('pickup');
    this.say(`I buried a treasure chest for you, ${this.name}! It's ${Math.round(Math.hypot(s.x - g.player.pos.x, s.z - g.player.pos.z))} blocks to the ${dirName(s.x - g.player.pos.x, s.z - g.player.pos.z)}. X marks the spot: dig there!`);
    g.ui.hint('Look for the red X on your minimap and map (M). Stand on it and dig down!', 9000); this.huntHintT = 25; g.save && g.save();
  }
  isHuntChest(x, y, z) { const H = this.g.treasureHunt; return !!H && H.theme === this.g.world.theme && H.x === x && H.y === y && H.z === z; }
  openHuntChest(x, y, z) {
    const g = this.g; g.world.setBlock(x, y, z, B.AIR); g.updateMapPixel && g.updateMapPixel(x, z); g.treasureHunt = null; g.inv.take('treasure_map');
    const loot = [['prism', randInt(1, 2)], ['orb', randInt(3, 6)], [['ruby', 'sunstone', 'amethyst', 'crystal'][randInt(0, 3)], randInt(1, 2)]];
    if (Math.random() < 0.5) loot.push(['star_snack', 1]); if (Math.random() < 0.3) loot.push(['golden_apple', 1]); if (Math.random() < 0.25) loot.push(['evo_crystal', 1]);
    for (const [k, c] of loot) { if (!ITEMS[k]) continue; g.inv.add(k, c); g.ui.toast(`+${c} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
    g.addCoins(randInt(50, 90)); g.quests && g.quests.add('crate', 1);
    const p = tv.set(x + 0.5, y + 0.6, z + 0.5); g.audio.sfx('fanfare'); g.audio.sfx('crate'); g.vfx.burst('success', p, 50, { speed: 0.7 }); g.vfx.burst('sparkle', p, 30); g.vfx.burst('block', new THREE.Vector3(x, y, z), 14, { color: [1, 0.82, 0.3] });
    g.ui.banner('You found the treasure!', 'Cousin Noah\'s buried chest', 3200);
    setTimeout(() => this.say(`You found it! You're the best treasure hunter, ${this.name}!`), 1600);
    g.save && g.save(); return true;
  }
  updateHunt(dt) {
    const g = this.g, H = g.treasureHunt; if (!H || H.theme !== g.world.theme) return;
    if (g.world.get(H.x, H.y, H.z) !== B.TREASURE) { g.treasureHunt = null; return; } // dug up some other way
    this.huntHintT -= dt; if (this.huntHintT > 0) return; const P = g.player.pos; const d = Math.hypot(H.x + 0.5 - P.x, H.z + 0.5 - P.z);
    if (d < 2.5) { this.huntHintT = 6; g.ui.hint('X marks the spot! Dig straight down right here ⛏', 5000); }
    else if (d < 12) { this.huntHintT = 8; g.ui.hint(`The treasure is really close: ${Math.round(d)} blocks ${dirName(H.x - P.x, H.z - P.z)}!`, 5000); }
    else { this.huntHintT = 30; g.ui.hint(`Noah's treasure: ${Math.round(d)} blocks to the ${dirName(H.x - P.x, H.z - P.z)} (the red X on your map)`, 6000); }
  }
  // the treasure map: using it shows where the X is
  useMap() {
    const g = this.g, H = g.treasureHunt; const P = g.player.pos;
    if (!H) { g.ui.toast('This old map has already been used. Ask Cousin Noah for a new one tomorrow!', 'fail'); return; }
    if (H.theme !== g.world.theme) { g.ui.toast('This map is for another island. Sail back there to dig up the treasure!', 'fail'); return; }
    g.ui.toast(`X marks the spot: ${Math.round(Math.hypot(H.x - P.x, H.z - P.z))} blocks to the ${dirName(H.x - P.x, H.z - P.z)}. Dig down when you're standing on it!`, 'bonus', itemIcon('treasure_map'));
  }
  // red X on the minimap and the island map
  drawX(c, x, z, s = 3.4) { c.save(); c.translate(x, z); c.strokeStyle = '#000'; c.lineWidth = s * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-s, -s); c.lineTo(s, s); c.moveTo(s, -s); c.lineTo(-s, s); c.stroke(); c.strokeStyle = '#ff3a3a'; c.lineWidth = s * 0.5; c.stroke(); c.restore(); }
  update(dt) { if (this.g.state !== 'play' && this.g.state !== 'menu') return; this.updateHide(dt); this.updateHunt(dt); }
  clear() { if (this.hs) { const n = this.hs.n; this.hs = null; this.g.ui.gameChip(null); try { n.goHome(); } catch (e) { /* gone */ } } }
}
