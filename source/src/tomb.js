// The Great Pyramid's secrets: the five mummy guards in the Hall of Guards, the golden seal they protect, the Sun Staff
// floating over its altar in the burial chamber, and the Sphinx, who asks a riddle once a day.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { B, ITEMS } from './blocks.js';
import { arenaLocal } from './structures.js';
import { rand } from './util.js';
import { Monster } from './monsters.js';
import { itemIcon } from './textures.js';
import { humanBuilder } from './player.js';

const tv = new THREE.Vector3();
// the Sun Staff: a golden staff banded with lapis, with horns of gold cradling a blazing sun disc and a little cobra in front
export function sunStaffBuilder(m) {
  const p = m.part('staff', { pivot: [0, 0, 0] });
  const gold = [0xffd24a, 0xffc83a, 0xe8a828], lap = 0x2a5ad8;
  for (let y = -16; y <= 12; y++) { const band = (y + 16) % 7 === 0; for (const [x, z] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) p.set(x, y, z, band ? lap : gold[(x + z + y + 20) % 3], band ? 0.15 : 0.3); }
  p.box(-2, -18, -2, 1, -17, 1, gold[0], 0.4); p.box(-2, 12, -2, 1, 13, 1, gold[0], 0.4);
  for (const sd of [-1, 1]) for (const [x, y] of [[2, 13], [3, 14], [4, 15], [5, 16], [5, 17], [5, 18], [5, 19], [4, 20], [3, 21]]) { const X = sd < 0 ? -x - 1 : x; p.set(X, y, -1, gold[0], 0.45).set(X, y, 0, gold[1], 0.45); }
  for (let x = -5; x <= 4; x++) for (let y = 13; y <= 24; y++) { const d = Math.hypot(x + 0.5, y - 18.5); if (d > 4.6) continue; const rim = d > 3.6; p.set(x, y, -1, rim ? 0xffc040 : d < 1.8 ? 0xfff2a0 : 0xff6a1a, rim ? 1 : 0.95); if (!rim) p.set(x, y, -2, 0xd8401a, 0.6); }
  for (const [y, c] of [[14, gold[0]], [15, gold[0]], [16, gold[0]], [17, 0xd8402a]]) p.set(-1, y, 1, c, 0.5).set(0, y, 1, c, 0.5);
  p.set(-1, 18, 1, gold[0], 0.5).set(0, 18, 1, gold[0], 0.5).set(-1, 18, 2, 0x1a1420).set(0, 18, 2, 0x1a1420);
}
// The two guardian statues either side of the golden seal: life-size, black as night, with a gilded headcloth, collar,
// kilt, bracelets and sandals, a tall staff in one hand and a mace in the other (like the real tomb guardians of old Egypt)
const KA = { skin: 0x26232c, jacket: 0x26232c, jacketD: 0x1e1b24, shirt: 0x26232c, pants: 0xffd24a, boot: 0xe8b830, hair: 0x26232c, hat: 0xffd24a, hatD: 0xd89a28,
  style: 'nemes', hairStyle: 'none', collar: true, armband: 0xffd24a, belt: 0xffd24a, pack: false, iris: 0x14101a, eye: 0x14101a, cheek: 0x26232c };
export function kaStatueBuilder(m) {
  humanBuilder(KA)(m);
  const gold = 0xffd24a;
  m.byName.torso.paint((x, y) => (y === 8 ? 0xe8b830 : null));
  // a gold triangle apron at the front of the kilt
  for (const sd of [-1, 1]) m.byName[sd < 0 ? 'legL' : 'legR'].paint((x, y, z) => (z === 1 && y >= 4 && y <= 7 && Math.abs(x + 0.5) <= y - 3.5 ? 0xffe27a : null));
  const R = m.byName.armR, L = m.byName.armL;
  for (let y = 0; y <= 22; y++) R.set(5, y, 1, y >= 21 ? gold : 0xe8b830, y >= 21 ? 0.3 : 0.15);
  R.set(4, 22, 1, gold, 0.3).set(5, 23, 1, gold, 0.3);
  for (let y = 4; y <= 8; y++) L.set(-6, y, 1, 0xe8b830, 0.15);
  L.box(-7, 2, 0, -6, 3, 2, gold, 0.25);
}
// A black jackal lying on top of a golden shrine, ears up and keeping watch over the way in
export function jackalStatueBuilder(m) {
  const p = m.part('body', { pivot: [0, 0, 0] });
  const fur = 0x1e1c24, furL = 0x2c2934, gold = 0xffd24a;
  p.ell(0, 5, -5, 4.5, 4.2, 10, fur);
  for (const sd of [-1, 1]) p.ell(sd * 3, 4.5, -10, 2.6, 4.2, 4.6, fur);
  p.ell(0, 6, 4, 4, 5, 4.5, fur);
  for (const sd of [-1, 1]) { const x0 = sd < 0 ? -3 : 1; p.box(x0, 0, 2, x0 + 1, 2, 12, fur); p.box(x0, 0, 12, x0 + 1, 1, 13, furL); }
  p.box(-2, 8, 4, 1, 14, 8, fur);
  p.box(-3, 13, 5, 2, 18, 10, fur); p.carve((x, y, z) => (y === 18 || y === 13) && (x === -3 || x === 2) && (z === 5 || z === 10));
  p.box(-2, 13, 11, 1, 15, 13, fur); p.box(-1, 13, 14, 0, 14, 16, fur); p.box(-1, 14, 16, 0, 14, 16, 0x0a0a0e);
  for (const sd of [-1, 1]) {
    const ex = sd < 0 ? -3 : 2;
    p.set(ex, 16, 10, gold, 0.4).set(sd < 0 ? -2 : 1, 16, 11, gold, 0.35).set(ex, 15, 10, 0xfff2c0, 0.2);
    for (let y = 19; y <= 25; y++) { const wdt = y < 22 ? 2 : y < 24 ? 1 : 0; for (let k = 0; k <= wdt; k++) { const x = sd < 0 ? -3 + k : 2 - k; p.set(x, y, 7, fur); p.set(x, y, 8, k === 0 || y >= 24 ? fur : gold, k === 0 || y >= 24 ? 0 : 0.25); } }
  }
  p.paint((x, y, z) => (y >= 11 && y <= 12 && z >= 3 && z <= 9 && Math.abs(x + 0.5) <= 3 ? (y === 11 ? gold : 0x2a5ad8) : null));
  p.paint((x, y, z, c) => (y === 11 && c === gold ? [gold, 0.3] : null));
  for (let x = -2; x <= 1; x++) p.set(x, 10, 9, gold, 0.3).set(x, 9, 9, 0xd8402a, 0.2);
  for (let z = -15; z >= -22; z--) p.set(-1 - Math.max(0, z + 18), 1, z, fur).set(-Math.max(0, z + 18), 1, z, fur);
  p.paint((x, y, z, c) => (c === fur && y >= 9 && y <= 10 && z <= -2 && z >= -12 ? furL : null));
}
const RIDDLES = [
  ['What has a face and two hands, but no arms or legs?', ['A clock', 'A cat', 'A tree'], 0],
  ['The more of them you take, the more you leave behind. What are they?', ['Footsteps', 'Cookies', 'Coins'], 0],
  ['What has keys but cannot open a single lock?', ['A piano', 'A door', 'A treasure chest'], 0],
  ['What gets wetter the more it dries?', ['A towel', 'The sun', 'Sand'], 0],
  ['What can you catch but never throw?', ['A cold', 'A ball', 'A fish'], 0],
  ['What walks on four legs in the morning, two legs at noon and three legs in the evening?', ['A person, who crawls as a baby and uses a stick when old', 'A camel', 'A mummy'], 0],
  ['What goes up but never ever comes down?', ['Your age', 'A balloon', 'A bird'], 0],
  ['What has lots of eyes but cannot see?', ['A potato', 'A spider', 'An owl'], 0],
  ['What is full of holes but still holds water?', ['A sponge', 'A bucket', 'A boat'], 0],
  ['What runs all the way round a garden but never moves?', ['A fence', 'A dog', 'A river'], 0],
  ['What has a neck but no head, and wears a cap?', ['A bottle', 'A giraffe', 'A mummy'], 0],
  ['What has one eye but cannot see?', ['A needle', 'A pirate', 'A storm'], 0],
  ['What comes down but never goes up?', ['Rain', 'A kite', 'Smoke'], 0],
  ['I am tall when I am young and short when I am old. What am I?', ['A candle', 'A tree', 'A pyramid'], 0],
];

export class TombKeeper {
  constructor(g) { this.g = g; this.t = 0; this.staff = null; this.guards = []; this.inside = false; this.sealMsgT = 0; this.build(); }
  get P() { return this.g.world.pyramid; }
  build() {
    const g = this.g; this.clear(); const Pm = this.P; if (!Pm) return;
    // the guardian statues are models rather than blocks, so they can have proper faces, ears and gold trim
    this.statueMat = makeCreatureMaterial(); this.statues = [];
    for (const st of Pm.statues || []) {
      const ka = st.kind === 'ka'; const inst = instantiate(ka ? 'ka_statue' : 'jackal_statue', ka ? kaStatueBuilder : jackalStatueBuilder, this.statueMat);
      inst.root.position.set(st.x, st.y, st.z); inst.root.rotation.y = Pm.yaw; inst.root.scale.setScalar(ka ? 1.32 : 1.6); inst.mesh.castShadow = false;
      g.scene.add(inst.root); this.statues.push(inst.root);
    }
    if (!g.staffTaken) {
      const mat = makeCreatureMaterial(); const inst = instantiate('sun_staff', sunStaffBuilder, mat);
      inst.root.position.set(Pm.staff.x, Pm.staff.y + 0.6, Pm.staff.z); g.scene.add(inst.root); this.staff = { root: inst.root, mat, pos: inst.root.position, y0: Pm.staff.y + 0.6 };
    }
    if (g.tombOpen) for (const [x, y, z] of Pm.seal) if (g.world.get(x, y, z) === B.TOMB_SEAL) g.world.setBlock(x, y, z, B.AIR);
  }
  clear() {
    const g = this.g; if (this.staff) { g.scene.remove(this.staff.root); this.staff.mat.dispose(); this.staff = null; }
    for (const r of this.statues || []) g.scene.remove(r); this.statues = []; if (this.statueMat) { this.statueMat.dispose(); this.statueMat = null; }
    this.dropGuards(); if (g.lights) g.lights.clearExtra('sunstaff_altar');
  }
  dropGuards() { for (const m of this.guards) if (m.alive) { m.alive = false; m.leaving = 0.35; } this.guards = []; }
  local(x, z) { return arenaLocal(this.P.A, x, z); }
  // anywhere in the pyramid's corridors and halls (or the treasure rooms and the chamber underneath)
  inPyramid(p) { const Pm = this.P; const [u, v] = this.local(p.x, p.z); return Math.abs(v) <= 16 && u <= Pm.R + 3 && u >= -Pm.R && p.y >= Pm.fy - 10 && p.y <= Pm.fy + 8; }
  update(dt) {
    const g = this.g, Pm = this.P; if (!Pm) return; this.t += dt; const P = g.player.pos;
    if (this.staff) {
      const s = this.staff; s.root.rotation.y += dt * 0.9; s.pos.y = s.y0 + Math.sin(this.t * 1.6) * 0.12;
      if (Math.random() < dt * 7) g.vfx.glow.add(s.pos.x + rand(-0.6, 0.6), s.pos.y + rand(0.4, 1.8), s.pos.z + rand(-0.6, 0.6), 0, rand(0.2, 0.6), 0, rand(0.7, 1.1), rand(0.06, 0.11), 3, 2.2, 0.6, -0.2, 1);
      const near = Math.hypot(s.pos.x - P.x, s.pos.z - P.z) < 40 && Math.abs(s.pos.y - P.y) < 14; if (g.lights) { if (near) g.lights.setExtra('sunstaff_altar', s.pos.x, s.pos.y + 1.3, s.pos.z, 0xffb040, 3.2, 12); else g.lights.clearExtra('sunstaff_altar'); }
    }
    const inside = this.inPyramid(P) && g.state === 'play';
    if (inside && !this.inside) this.enter();
    this.inside = inside;
    if (!g.tombOpen && inside && !this.guards.length && g.monsters) this.spawnGuards();
    if (this.guards.length && Math.hypot(P.x - Pm.cx, P.z - Pm.cz) > 85) this.dropGuards();
    this.guards = this.guards.filter((m) => m.alive);
    for (const m of this.guards) m.calm = !inside && Math.hypot(m.pos.x - P.x, m.pos.z - P.z) > 12;
    if (!g.tombOpen && inside) { const [u, v] = this.local(P.x, P.z); if (u < Pm.hallU[0] + 1.6 && Math.abs(v) < 2.5 && P.y < Pm.fy + 4 && performance.now() - this.sealMsgT > 7000) { this.sealMsgT = performance.now(); g.ui.toast(`The golden seal won't budge… Beat the mummy guards first (${g.tombBeaten | 0}/5)`, 'fail'); g.audio.sfx('bump'); } }
  }
  enter() {
    const g = this.g; if (this.welcomed) return; this.welcomed = true;
    if (g.tombOpen) { g.ui.banner('The Great Pyramid', g.staffTaken ? 'The tomb is quiet now' : 'The seal is broken: go down to the burial chamber!', 2600); return; }
    g.ui.banner('The Great Pyramid', 'Mummies guard the sealed tomb!', 2800); g.audio.sfx('moan', 0.8);
    setTimeout(() => g.ui.hint(`Five mummy guards protect the golden seal. Beat them all${g.settings.peaceful ? ' (in Peaceful mode they just shuffle about)' : ''} and the way down to the burial chamber opens. Swords, blasters and Hera all work!`, 9000), 1200);
  }
  spawnGuards() {
    const g = this.g, Pm = this.P; const done = g.tombBeaten | 0;
    Pm.guards.forEach((s, i) => {
      if (i < done) return;
      const m = new Monster(g, s.captain ? 'mummycaptain' : 'mummy', new THREE.Vector3(s.x, s.y, s.z)); m.guard = true; m.persist = true; m.calm = true; m.yaw = Pm.yaw;
      g.monsters.list.push(m); this.guards.push(m); g.vfx.burst('smoke', m.center(tv), 6, { color: [0.95, 0.85, 0.6] });
    });
  }
  guardDown(m) {
    const g = this.g; this.guards = this.guards.filter((q) => q !== m); g.tombBeaten = Math.min(5, (g.tombBeaten | 0) + 1);
    if (g.tombBeaten >= 5) setTimeout(() => this.openSeal(), 700); else g.ui.toast(`Mummy guards beaten: ${g.tombBeaten} / 5`, 'bonus');
    g.quests && g.quests.add('monster', 1); g.save && g.save();
  }
  openSeal() {
    const g = this.g, Pm = this.P; if (!Pm || g.tombOpen) return; g.tombOpen = true;
    for (const [x, y, z] of Pm.seal) if (g.world.get(x, y, z) === B.TOMB_SEAL) { g.world.setBlock(x, y, z, B.AIR); g.vfx.burst('block', tv.set(x, y, z), 12, { color: [0.98, 0.8, 0.3], speed: 1.5 }); g.vfx.burst('smoke', tv.set(x + 0.5, y + 0.5, z + 0.5), 6, { color: [0.95, 0.85, 0.6] }); }
    const [x, y, z] = Pm.seal[4]; g.audio.sfx('boom', 0.8); g.audio.sfx('crack'); g.shake = Math.max(g.shake || 0, 0.5); if (g.lights) g.lights.flash(x + 0.5, y + 0.5, z + 0.5, 0xffd070, 8, 20, 0.7);
    g.ui.banner('The seal crumbles!', 'The stairs down to the burial chamber are open', 3600); g.audio.sfx('fanfare');
    setTimeout(() => g.ui.hint('Go down the stairs behind the seal. The Pharaoh\'s treasure, and the Sun Staff, wait in the burial chamber below!', 9000), 2000);
    g.save && g.save();
  }
  near(o, P, r) { return o && Math.hypot(o.x - P.x, o.z - P.z) < r && Math.abs(o.y - P.y) < 3.5; }
  sphinxSpot() { const S = this.g.world.sphinx; return S && S.riddle; }
  prompt(P) {
    const g = this.g, items = [];
    if (this.staff && this.near(this.staff.pos, P, 3.6)) items.push(['E', 'Take the Sun Staff']);
    const R = this.sphinxSpot(); if (R && this.near(R, P, 5)) items.push(['E', g.sphinxDay === g.dayCount ? 'Talk to the Sphinx' : 'Answer the Sphinx\'s riddle']);
    return items;
  }
  interact(P) {
    if (this.staff && this.near(this.staff.pos, P, 3.6)) { this.takeStaff(); return true; }
    const R = this.sphinxSpot(); if (R && this.near(R, P, 5)) { this.riddle(); return true; }
    return false;
  }
  takeStaff() {
    const g = this.g; const s = this.staff; const at = tv.set(s.pos.x, s.pos.y + 1, s.pos.z).clone();
    g.scene.remove(s.root); s.mat.dispose(); this.staff = null; g.staffTaken = true; if (g.lights) g.lights.clearExtra('sunstaff_altar');
    g.inv.add('sun_staff', 1); g.inv.assign && g.inv.assign('sun_staff');
    g.vfx.burst('success', at, 60, { speed: 1.1 }); g.vfx.burst('sparkle', at, 30); g.audio.sfx('fanfare'); g.post && g.post.flash && g.post.flash(0.35); if (g.lights) g.lights.flash(at.x, at.y, at.z, 0xffc040, 10, 24, 0.8);
    g.ui.badgeCard('sun_staff', 'You found the Sun Staff!', 'Click to blast balls of sunlight. Mummies hate it!', 'The legendary staff of the Pharaohs is yours');
    setTimeout(() => g.ui.hint('Hold the Sun Staff at night and it glows like a lantern. The gods of Egypt wait in the Temple of the Sun…', 9000), 4200);
    g.quests && g.quests.add('crate', 1); g.save && g.save();
  }
  explorerHint() {
    const g = this.g; if (!this.P) return;
    setTimeout(() => g.ui.toast(g.staffTaken ? 'Professor Amira: “You found the Sun Staff! What an adventure!”' : g.tombOpen ? 'Professor Amira: “The seal is open! Hurry down the stairs to the burial chamber!”' : `Professor Amira: “Mummy guards beaten so far: ${g.tombBeaten | 0} of 5.”`, 'good'), 900);
  }
  // ---- the Sphinx asks one riddle a day
  riddle() {
    const g = this.g;
    if (g.sphinxDay === g.dayCount) { g.ui.toast('The Sphinx: “Enough riddles for today, little one. Come back tomorrow!”'); g.audio.sfx('hum', 0.6); return; }
    const el = document.getElementById('dragon-panel'); if (!el) return;
    const k = Math.abs((g.dayCount * 5 + (g.world.seed | 0) + (g.riddleN | 0) * 3) % RIDDLES.length); const [q, opts, right] = RIDDLES[k];
    const order = [0, 1, 2].sort(() => Math.random() - 0.5);
    g.state = 'menu'; g.menuKind = 'riddle'; g.suppressPause = true; document.exitPointerLock && document.pointerLockElement && document.exitPointerLock();
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2 style="margin-top:0">The Sphinx's riddle 🦁</h2>
      <p style="font-weight:700;color:#c8d4ec;margin:0 0 10px">The great stone lion opens its eyes and speaks:</p>
      <div style="font-size:var(--s1);font-weight:800;line-height:1.4;margin:0 0 16px;color:#ffe9a8">“${q}”</div>
      <div style="display:flex;flex-direction:column;gap:8px">${order.map((i) => `<button class="btn" data-a="${i}" style="text-align:left">${opts[i]}</button>`).join('')}</div>
      <p style="font-size:var(--s3);color:#9fb0cc;font-weight:700;margin:14px 0 0">Answer right and the Sphinx gives you a treasure. One riddle a day!</p>`;
    const close = () => { g.ui.show('dragon-panel', false); g.closeMenus(); };
    el.querySelector('[data-x]').onclick = () => { g.audio.sfx('click'); close(); };
    el.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => {
      g.sphinxDay = g.dayCount; g.riddleN = (g.riddleN | 0) + 1; close();
      const P = g.player.pos;
      if (+b.dataset.a === right) {
        const rew = [['golden_scarab', 1], ['orb', 4], [Math.random() < 0.5 ? 'star_snack' : 'prism', 1], ['dates', 2]];
        g.audio.sfx('fanfare'); g.ui.banner('Correct!', 'The Sphinx smiles and gives you a treasure', 2800);
        for (const [it, n] of rew) { g.inv.add(it, n); g.ui.toast(`+${n} ${ITEMS[it].name}`, 'bonus', itemIcon(it)); }
        for (let i = 0; i < 4; i++) setTimeout(() => g.vfx.burst('success', tv.set(P.x + rand(-1.5, 1.5), P.y + 2, P.z + rand(-1.5, 1.5)), 22, { speed: 0.8 }), i * 180);
      } else {
        g.audio.sfx('miss'); g.ui.toast(`The Sphinx: “Not quite! The answer was: ${opts[right]}. Come back tomorrow for a new riddle!”`, 'fail');
        g.inv.add('orb', 1); g.ui.toast('+1 Capture Orb for trying', 'bonus', itemIcon('orb'));
      }
      g.save && g.save();
    });
    g.ui.show('dragon-panel'); g.ui.show('dim'); g.audio.sfx('hum', 0.6);
  }
}
