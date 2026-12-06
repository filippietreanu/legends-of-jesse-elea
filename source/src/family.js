// Uncle Ted and Auntie Harriet live at the camp on every island (they just stand there: no world blocks change).
//  - Uncle Ted's Ring Dash: he puts out a loop of glowing rings round the camp. Run, ride or fly through them all
//    before the clock runs out, and try to beat your best time.
//  - Auntie Harriet bakes with you: bring her the ingredients for today's bake and she makes cupcakes and a surprise.
//    Once a day she also makes everyone a cup of tea that makes you, your pets and your Voxlings all better.
import * as THREE from 'three';
import { B, ITEMS, IS_CROSS } from './blocks.js';
import { SEA, W, D } from './world.js';
import { rand, randInt, clamp, mulberry32 } from './util.js';
import { itemIcon } from './textures.js';
import { dirName } from './noah.js';
import { monStats } from './creatures/species.js';

const tv = new THREE.Vector3();
const FLOWERS = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_PINK, B.POINSETTIA].map((b) => 'b:' + b);
const FISHES = ['fish', 'salmon', 'cooked_fish'];
// [what (a list means any of them), how many, its name, where to find it]
const ING = {
  berry: ['berry', 'Glowberries', 'pick them from berry bushes'],
  flower: [FLOWERS, 'flowers', 'any colour: pick them in the grass'],
  wheat: ['wheat', 'wheat', 'grow it from wheat seeds'],
  egg: ['egg', 'eggs', 'chickens lay them'],
  milk: ['milk', 'milk', 'pat a cow to get some'],
  carrot: ['carrot', 'carrots', 'grow them in the ground'],
  pumpkin: ['pumpkin', 'pumpkin', 'grow one from pumpkin seeds'],
  fish: [FISHES, 'fish', 'catch one with a fishing rod'],
};
// what Auntie Harriet bakes with you. The first bake of the day is always an easy one (berries and flowers).
const BAKES = [
  { name: 'Fairy Cupcakes', easy: true, need: [['berry', 3], ['flower', 2]] },
  { name: 'Flower Biscuits', easy: true, need: [['flower', 3], ['berry', 2]] },
  { name: 'Rainbow Buns', easy: true, need: [['berry', 2], ['flower', 4]] },
  { name: 'Berry Muffins', need: [['berry', 3], ['wheat', 2]] },
  { name: 'Sunny Pancakes', need: [['egg', 2], ['milk', 1]] },
  { name: 'Carrot Cake', need: [['carrot', 2], ['egg', 1]] },
  { name: 'Pumpkin Cupcakes', need: [['pumpkin', 1], ['berry', 2]] },
  { name: 'Rainbow Cake', need: [['berry', 2], ['flower', 2], ['egg', 1]] },
  { name: 'Fish Pie', need: [['fish', 1], ['wheat', 2]] },
];
const GIFTS = [['star_snack', 1, 14], ['golden_apple', 1, 7], ['restore_potion', 1, 18], ['health_potion', 2, 16], ['honey_cake', 1, 14], ['prism', 1, 12], ['evo_crystal', 1, 4], ['berry_cake', 1, 15]];
const TED_PRIZES = [['energy_cell', 8], ['swift_potion', 1], ['orb', 4], ['health_potion', 1], ['fuel', 12], ['prism', 1], ['power_potion', 1]];

export class FamilyGames {
  constructor(g) { this.g = g; this.dash = null; this.chipT = 0; this.baking = false; }
  get name() { return this.g.heroName || 'sweetheart'; }
  get champ() { return this.g.heroName || 'champ'; }
  say(who, text, kind = 'bonus') { this.g.ui.toast(`${who}: “${text}”`, kind); }
  day() { return this.g.dayCount | 0; }

  // ---------------------------------------------------------------- the little menus
  panel(r) { if (r.d.key === 'ted') this.tedPanel(r); else this.harrietPanel(r); }
  open(title, sub, body, tiles, onPick) {
    const g = this.g; const el = document.getElementById('pause'); if (!el) return;
    g.state = 'menu'; g.menuKind = 'family'; if (document.pointerLockElement) document.exitPointerLock();
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>${title}</h2><p class="csub" style="text-align:left;margin-top:-6px">${sub}</p>${body || ''}
      <div class="ptiles">${tiles.map(([k, i, l, s, cls]) => `<button class="ptile ${cls || ''}" data-n="${k}"><span class="pi">${i}</span><span>${l}</span>${s ? `<small style="font-size:11px;font-weight:700;opacity:.8">${s}</small>` : ''}</button>`).join('')}</div>`;
    const close = () => { g.ui.closePanels(); g.state = 'play'; g.menuKind = null; };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); close(); };
    el.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); onPick(b.dataset.n, close); });
    g.ui.show('pause'); g.ui.show('dim');
  }

  // ---------------------------------------------------------------- Uncle Ted's Ring Dash
  tedPanel(r) {
    const g = this.g; const best = g.tedBest || 0;
    if (!g.tedMet) { g.tedMet = true; g.save && g.save(); }
    const tiles = [
      ['dash', '🏁', 'Ring Dash', this.dash ? 'You are racing now!' : best ? `Your best: ${best.toFixed(1)} seconds` : 'Run through all my rings!', 'primary'],
      ...(r.canBattle ? [['battle', '⚔️', 'Battle', 'My speedy Voxlings vs yours']] : []),
      ['bye', '👋', 'See you later', ''],
    ];
    this.open('Uncle Ted', `“Alright ${this.champ}! Fancy a race through my rings? Run, ride or fly: just go through every ring before the clock runs out!”`, '', tiles, (k, close) => {
      close();
      if (k === 'dash') this.startDash(r);
      else if (k === 'battle') { if (g.team.some((m) => m.hp > 0)) g.battle.startTrainer(r); else g.ui.toast('Your team needs rest first', 'fail'); }
      else this.say('Uncle Ted', `Off you go, ${this.champ}! Come back for a race any time.`, '');
    });
  }
  // a loop of rings round the camp, on dry ground you can reach, starting near Ted
  course(r) {
    const g = this.g, w = g.world, C = w.camp; const N = 8; const rings = [];
    const a0 = Math.atan2(r.pos.z - C.z, r.pos.x - C.x); const turn = Math.random() < 0.5 ? 1 : -1; const ph = rand(0, 6);
    for (let k = 0; k < N; k++) {
      let got = null;
      for (let t = 0; t < 14 && !got; t++) {
        const a = a0 + turn * (k + 0.6) * (Math.PI * 2 / N) + (t ? rand(-0.18, 0.18) : 0); const R = clamp(18 + 6 * Math.sin(k * 2.1 + ph) - t * 1.2, 9, 26);
        const x = Math.floor(C.x + Math.cos(a) * R), z = Math.floor(C.z + Math.sin(a) * R);
        if (x < 6 || z < 6 || x > W - 7 || z > D - 7 || w.arenaAt(x, z, 2)) continue;
        const gy = w.groundAt(x, z); if (gy <= SEA || Math.abs(gy - C.y) > 10) continue;
        if (g.homes && g.homes.protects(x, gy, z)) continue;
        let free = true; for (let y = gy + 1; y <= gy + 3; y++) { const q = w.get(x, y, z); if (q !== B.AIR && !IS_CROSS[q]) free = false; } if (!free) continue;
        const prev = rings[rings.length - 1]; if (prev && Math.abs(prev.gy - gy) > 6) continue;
        got = { x: x + 0.5, y: gy + 2.3, z: z + 0.5, gy };
      }
      if (got) rings.push(got);
    }
    return rings.length >= 5 ? rings : null;
  }
  startDash(r) {
    const g = this.g; if (this.dash) { this.say('Uncle Ted', 'You\'re already racing! Go, go, go!'); return; }
    if (g.noah && g.noah.hs) { this.say('Uncle Ted', 'Finish playing hide and seek with Noah first, then we\'ll race!', ''); return; }
    const rings = this.course(r); if (!rings) { this.say('Uncle Ted', 'Hmm, there\'s no room for my rings round here. Let\'s race on another island!', ''); return; }
    // how long you get: enough to run it comfortably, with a bit to spare
    let L = Math.hypot(rings[0].x - g.player.pos.x, rings[0].z - g.player.pos.z); for (let k = 1; k < rings.length; k++) L += Math.hypot(rings[k].x - rings[k - 1].x, rings[k].z - rings[k - 1].z);
    const limit = Math.round(clamp(L / 3.2 + 14, 35, 150));
    const geo = new THREE.TorusGeometry(1.4, 0.2, 10, 40); const matNext = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 0.5) }); const matLater = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.6, 2.2), transparent: true, opacity: 0.75 });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.5), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }));
    const meshes = rings.map((q, k) => {
      const m = new THREE.Mesh(geo, matLater); m.position.set(q.x, q.y, q.z);
      const from = k ? rings[k - 1] : r.pos; const to = rings[k + 1] || q; m.rotation.y = Math.atan2((to.x - from.x) || 0.01, (to.z - from.z) || 0.01); g.scene.add(m); return m;
    });
    g.scene.add(beam);
    this.dash = { r, rings, meshes, geo, matNext, matLater, beam, i: 0, phase: 'count', cd: 3, beat: 0, left: limit, limit, time: 0, t: 0 };
    this.colorRings(); r.waveT = 2;
    g.ui.banner('Ring Dash!', `Go through all ${rings.length} rings in ${limit} seconds`, 2600); g.audio.sfx('notice');
    this.say('Uncle Ted', `On your marks, ${this.champ}… follow the gold ring!`);
  }
  colorRings() {
    const R = this.dash; if (!R) return;
    R.meshes.forEach((m, k) => { m.visible = k >= R.i; m.material = k === R.i ? R.matNext : R.matLater; m.scale.setScalar(1); });
    const q = R.rings[R.i]; if (q) R.beam.position.set(q.x, q.y + 15.5, q.z);
  }
  updateDash(dt) {
    const g = this.g, R = this.dash; if (!R) return; R.t += dt;
    const m = R.meshes[R.i]; if (m) m.scale.setScalar(1 + Math.sin(R.t * 6) * 0.07);
    if (g.state !== 'play') return; // the clock stops in menus and battles
    if (R.phase === 'count') {
      R.cd -= dt; const n = Math.ceil(R.cd);
      if (n !== R.beat && n > 0) { R.beat = n; g.audio.sfx('click'); g.ui.gameChip(`🏁 Ring Dash · <b class="t">${n}</b> · get ready…`); }
      if (R.cd <= 0) { R.phase = 'go'; g.audio.sfx('horn'); g.ui.banner('GO!', '', 900); }
      return;
    }
    R.left -= dt; R.time += dt;
    const P = g.player.pos, q = R.rings[R.i]; const ride = !!g.riding || !!(g.armor && g.armor.flying);
    const hd = Math.hypot(P.x - q.x, P.z - q.z), vd = Math.abs(P.y + 0.9 - q.y);
    if (hd < (ride ? 3.3 : 2.0) && vd < (ride ? 3.8 : 2.3)) { this.passRing(); return; }
    if (R.left <= 0) { this.endDash(false); return; }
    if (Math.hypot(P.x - g.world.camp.x, P.z - g.world.camp.z) > 110) { this.endDash(false, 'far'); return; }
    this.chipT -= dt; if (this.chipT <= 0) {
      this.chipT = 0.1; const dn = dirName(q.x - P.x, q.z - P.z);
      g.ui.gameChip(`🏁 <b class="t${R.left < 10 ? ' low' : ''}">${Math.ceil(R.left)}</b>s · ⭕ ${R.i}/${R.rings.length} · next ring ${Math.round(hd)} blocks ${dn}`);
    }
  }
  passRing() {
    const g = this.g, R = this.dash; const q = R.rings[R.i];
    g.vfx.burst('success', tv.set(q.x, q.y, q.z), 34, { speed: 0.7 }); g.vfx.burst('sparkle', tv.set(q.x, q.y, q.z), 16); g.audio.sfx('pickup', 1 + R.i * 0.08);
    R.i++; if (R.i >= R.rings.length) { this.endDash(true); return; }
    this.colorRings(); this.chipT = 0;
  }
  endDash(won, why) {
    const g = this.g, R = this.dash; if (!R) return; this.dash = null; this.cleanup(R); g.ui.gameChip(null);
    if (won) {
      const t = R.time; const best = g.tedBest || 0; const record = !best || t < best - 0.05; if (record) g.tedBest = Math.round(t * 10) / 10;
      if (g.tedDay !== this.day()) { g.tedDay = this.day(); g.tedWins = 0; } g.tedWins = (g.tedWins | 0) + 1; const prize = g.tedWins <= 3;
      g.audio.sfx('fanfare'); const P = g.player.pos; g.vfx.burst('confetti', tv.set(P.x, P.y + 2.2, P.z), 80); g.vfx.burst('success', tv.set(P.x, P.y + 1.4, P.z), 40, { speed: 0.8 });
      g.ui.banner(record && best ? 'New record!' : 'Ring Dash complete!', `${t.toFixed(1)} seconds${best && !record ? ` · your best is ${best.toFixed(1)}` : ''}`, 3400);
      setTimeout(() => this.say('Uncle Ted', record && best ? `WOW! A new record, ${this.champ}! You're faster than a rocket!` : `Brilliant running, ${this.champ}! Now can you go even faster?`), 1200);
      if (prize) {
        const [k, n] = TED_PRIZES[randInt(0, TED_PRIZES.length - 1)]; if (ITEMS[k]) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); }
        g.addCoins(randInt(15, 30) + (record && best ? 15 : 0));
      } else g.ui.toast('Uncle Ted\'s prizes come back tomorrow, but you can keep racing for a record!', 'good');
      g.quests && g.quests.add('dash', 1);
    } else if (why === 'far') this.say('Uncle Ted', 'Whoa, you ran right off the course! Come back and have another go.', '');
    else if (why !== 'quiet') { g.ui.banner('Time\'s up!', `You got ${R.i} of ${R.rings.length} rings. Have another go!`, 3000); this.say('Uncle Ted', 'So close! Have another go: follow the gold ring and its light!', ''); g.audio.sfx('chirp', 1.2); }
    g.save && g.save();
  }
  cleanup(R) { const g = this.g; for (const m of R.meshes) g.scene.remove(m); g.scene.remove(R.beam); R.geo.dispose(); R.matNext.dispose(); R.matLater.dispose(); R.beam.geometry.dispose(); R.beam.material.dispose(); }
  // the next ring on the minimap and the island map
  drawMark(c, x, z, s = 3) { c.save(); c.translate(x, z); c.strokeStyle = '#000'; c.lineWidth = s * 0.9; c.beginPath(); c.arc(0, 0, s, 0, 6.3); c.stroke(); c.strokeStyle = '#ffd24a'; c.lineWidth = s * 0.5; c.stroke(); c.restore(); }
  nextRing() { const R = this.dash; return R ? R.rings[R.i] : null; }

  // ---------------------------------------------------------------- Auntie Harriet's baking and tea
  order() {
    const g = this.g; if (g.bakeDay !== this.day()) { g.bakeDay = this.day(); g.bakes = 0; }
    const n = g.bakes | 0; const rng = mulberry32(this.day() * 7919 + n * 104729 + (g.world.seed | 0) * 31 + 17);
    const pool = n === 0 ? BAKES.filter((b) => b.easy) : BAKES; return pool[Math.floor(rng() * pool.length)];
  }
  have(what) { const ks = Array.isArray(what) ? what : [what]; return ks.reduce((s, k) => s + this.g.inv.count(k), 0); }
  harrietPanel(r) {
    const g = this.g; if (this.baking) { this.say('Auntie Harriet', 'Nearly ready! I can smell it already…', ''); return; }
    if (!g.harrietMet) { g.harrietMet = true; g.inv.add('cupcake', 2); g.ui.toast('Auntie Harriet gave you 2 Cupcakes to say hello!', 'bonus', itemIcon('cupcake')); g.save && g.save(); }
    if (g.bakeDay !== this.day()) { g.bakeDay = this.day(); g.bakes = 0; }
    const left = 3 - (g.bakes | 0); const B0 = this.order(); const tea = g.teaDay !== this.day();
    const need = B0.need.map(([id, n]) => { const [k, nm, where] = ING[id]; const got = Math.min(n, this.have(k)); return { k, n, nm, where, got, ok: got >= n, icon: Array.isArray(k) ? k[0] : k }; });
    const ready = left > 0 && need.every((q) => q.ok);
    const body = left > 0 ? `<div class="basebox" style="margin:4px 0 10px"><b style="font-size:15px">🧁 Today: ${B0.name}</b>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${need.map((q) => `<div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px"><img src="${itemIcon(q.icon)}" width="26" height="26" style="image-rendering:pixelated"><span style="color:${q.ok ? '#7dffb2' : '#fff'}">${q.ok ? '✓' : ''} ${q.got}/${q.n} ${q.nm}</span><small style="color:#9fb0cc;font-weight:700">${q.where}</small></div>`).join('')}</div></div>`
      : '<div class="basebox" style="margin:4px 0 10px"><b style="font-size:15px">🧁 That\'s all the baking for today!</b><div style="font-size:13px;color:#d0dbf0;font-weight:700;margin-top:6px">Come back tomorrow and we\'ll bake something new.</div></div>';
    const tiles = [
      ...(left > 0 ? [['bake', '🧁', ready ? 'Bake it!' : 'Bake with me', ready ? 'You have everything!' : 'Bring me what\'s on the list', ready ? 'primary' : '']] : []),
      ['tea', '🫖', 'Cup of tea', tea ? 'Makes everyone better' : 'More tea tomorrow', !ready && tea ? 'primary' : ''],
      ['bye', '👋', 'See you later', ''],
    ];
    this.open('Auntie Harriet', `“Hello ${this.name}, my darling! Shall we bake something yummy together?”`, body, tiles, (k, close) => {
      close();
      if (k === 'bake') { if (ready) this.bake(r, B0); else this.say('Auntie Harriet', `We need ${need.filter((q) => !q.ok).map((q) => `${q.n - q.got} more ${q.nm}`).join(' and ')}. Off you go, ${this.name}: I'll warm up the oven!`, ''); }
      else if (k === 'tea') this.tea(r);
      else this.say('Auntie Harriet', `Bye bye, ${this.name}! Come back soon!`, '');
    });
  }
  take(what, n) { const g = this.g; const ks = Array.isArray(what) ? what : [what]; for (const k of ks) { const c = Math.min(n, g.inv.count(k)); if (c > 0) { g.inv.take(k, c); n -= c; } if (n <= 0) break; } }
  bake(r, B0) {
    const g = this.g; if (!B0.need.every(([id, n]) => this.have(ING[id][0]) >= n)) { this.say('Auntie Harriet', 'Oh! We\'re missing something. Check the list, my darling!', ''); return; }
    for (const [id, n] of B0.need) this.take(ING[id][0], n);
    g.bakes = (g.bakes | 0) + 1; this.baking = true; r.waveT = 2.4;
    g.ui.banner(`Baking ${B0.name}…`, 'Into the oven it goes!', 2200); g.audio.sfx('crate');
    const p = new THREE.Vector3(r.pos.x, r.pos.y + 1.4, r.pos.z); let k = 0;
    const puff = setInterval(() => { g.vfx.burst('smoke', p, 3); g.vfx.burst('sparkle', p, 4); if (++k > 8) clearInterval(puff); }, 220);
    setTimeout(() => {
      this.baking = false; g.audio.sfx('fanfare'); g.vfx.burst('success', p, 40, { speed: 0.6 }); g.vfx.burst('hearts', p, 12);
      g.ui.banner('Ding! It\'s ready!', `${B0.name} with Auntie Harriet`, 2800);
      const n = randInt(2, 3); g.inv.add('cupcake', n); g.ui.toast(`+${n} Cupcakes`, 'bonus', itemIcon('cupcake'));
      const tot = GIFTS.reduce((s, q) => s + q[2], 0); let x = Math.random() * tot; let gift = GIFTS[0]; for (const q of GIFTS) { x -= q[2]; if (x <= 0) { gift = q; break; } }
      if (ITEMS[gift[0]]) { g.inv.add(gift[0], gift[1]); g.ui.toast(`Auntie Harriet's surprise: +${gift[1]} ${ITEMS[gift[0]].name}`, 'bonus', itemIcon(gift[0])); }
      g.addCoins(randInt(10, 20)); g.quests && g.quests.add('bake', 1);
      if (g.pets) for (const q of g.pets.list) if (q.with) q.happyT = 3;
      setTimeout(() => this.say('Auntie Harriet', ['Mmm, smell that! You\'re a wonderful baker!', 'Perfect! Save one for your Voxlings!', 'Look how fluffy they are! Well done, my darling!'][randInt(0, 2)]), 900);
      g.save && g.save();
    }, 2300);
  }
  tea(r) {
    const g = this.g; if (g.teaDay === this.day()) { this.say('Auntie Harriet', 'The kettle\'s having a rest. Come back tomorrow for another cuppa!', ''); return; }
    g.teaDay = this.day(); r.waveT = 2;
    g.health.heal(99); for (const m of g.team) m.hp = monStats(m).hp; if (g.companion && g.companion.mon) g.companion.hp = g.companion.mon.hp;
    let pets = 0; if (g.pets) for (const p of g.pets.list) if (p.with) { if (p.injured) p.restore(); else p.heal(1); pets++; }
    const P = g.player.pos; g.vfx.burst('heal', tv.set(P.x, P.y + 1, P.z), 30); g.vfx.burst('hearts', tv.set(P.x, P.y + 2, P.z), 10); g.audio.sfx('heal'); g.audio.sfx('drink');
    g.ui.banner('A lovely cup of tea', `You${pets ? ', your pets' : ''} and your Voxlings all feel better`, 3000);
    this.say('Auntie Harriet', `There you go, ${this.name}: a cup of tea and a biscuit. Everyone's all better now!`);
    g.save && g.save();
  }

  update(dt) { if (this.dash) this.updateDash(dt); }
  clear() { if (this.dash) { const R = this.dash; this.dash = null; this.cleanup(R); this.g.ui.gameChip(null); } this.baking = false; }
}
