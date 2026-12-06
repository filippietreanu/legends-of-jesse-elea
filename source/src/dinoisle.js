// Dino Island life: Dr. Digby's fossil hunt (five fossils wake Tyrannox, the king of the island, in Rex Valley),
// dino eggs from the nests that hatch into baby dino Voxlings, Granny Tundra's daily hot cocoa and her igloo,
// and a few hints for anyone hunting Bigfoot up on the glacier.
import * as THREE from 'three';
import { ITEMS } from './blocks.js';
import { itemIcon } from './textures.js';
import { SPECIES_BY_ID, makeMon, monStats } from './creatures/species.js';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { rand } from './util.js';

export const FOSSILS_NEEDED = 5;
export const freshDino = () => ({ rex: false, fossils: 0, hatched: 0, cocoaDay: 0, igloo: false, met: false, grannyMet: false, rexBack: 0, rexThanks: false });
// which baby hatches out of an egg (rarer ones are rarer)
const HATCH = [['trikeet', 26], ['raptorix', 22], ['stegobloom', 14], ['longneckle', 12], ['ankylock', 12], ['frillzap', 12], ['pterowing', 10], ['rexlet', 5]];
const tv = new THREE.Vector3();

// a speckled egg that wobbles in front of you before it cracks open
function eggModel(m) {
  const p = m.part('egg', { pivot: [0, 0, 0] });
  p.ell(0, 6, 0, 4.2, 6, 4.2, 0xf0e6cc);
  p.paint((x, y, z) => (((x * 7 + y * 13 + z * 5) % 9 + 9) % 9 === 0 ? 0x5aa86a : y < 2 ? 0xe0d4b4 : null));
}

export class DinoIsle {
  constructor(g) { this.g = g; this.fx = null; }
  get s() { const g = this.g; if (!g.dino) g.dino = freshDino(); return g.dino; }
  say(who, line, kind = 'bonus') { this.g.ui.toast(`${who}: “${line}”`, kind); }
  give(list) { const g = this.g; for (const [k, n] of list) { if (k === 'coins') { g.addCoins(n); continue; } g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', itemIcon(k)); } }

  // ---------------------------------------------------------------- Dr. Digby at the dig site
  talkDigby(r) {
    const g = this.g, S = this.s; const who = 'Dr. Digby';
    if (!S.met) {
      S.met = true;
      this.say(who, `Welcome to my dig site! Long ago, the great Tyrannox fell asleep in Rex Valley, and its bones turned into fossils. Mine the stripy Fossil Rocks in the red cliffs and bring me ${FOSSILS_NEEDED} fossils. If we put the old bones back together, the king of Dino Island will wake up!`);
      g.ui.hint('Fossil Rocks are stripy and bony. Look in the Red Badlands cliffs and deep underground, then bring fossils back to Dr. Digby.', 9000);
      g.save(); return;
    }
    const have = g.inv.count('fossil');
    if (!S.rex && have > 0) {
      const n = Math.min(have, FOSSILS_NEEDED - S.fossils); g.inv.take('fossil', n); S.fossils += n; g.addCoins(15 * n);
      g.audio.sfx('crate'); g.vfx.burst('success', tv.set(r.pos.x, r.pos.y + 1.6, r.pos.z), 24);
      if (S.fossils < FOSSILS_NEEDED) { this.say(who, `Marvellous! ${n > 1 ? `${n} more pieces` : 'Another piece'} of the puzzle. That's ${S.fossils} of ${FOSSILS_NEEDED}!`); g.save(); return; }
      this.wakeRex(r); return;
    }
    if (!S.rex) { this.say(who, `Bring me fossils from the stripy rocks in the red cliffs. So far we have ${S.fossils} of ${FOSSILS_NEEDED}!`, ''); return; }
    // after Tyrannox is awake: amber swaps, and a thank-you once the king is caught
    const caught = g.journal.caught.has('tyrannox');
    if (caught && !S.rexThanks) { S.rexThanks = true; this.say(who, 'You caught Tyrannox, the king of the dinosaurs! You are the greatest dino explorer there has ever been. Please, take my very best treasures!'); this.give([['evo_crystal', 1], ['prism', 3], ['coins', 100]]); g.audio.sfx('fanfare'); g.save(); return; }
    if (g.inv.count('amber') >= 3) { g.inv.take('amber', 3); this.say(who, 'Three pieces of lovely amber! In return, here is a dino egg I found in the dig. Keep it warm!'); this.give([['dino_egg', 1]]); g.audio.sfx('pickup'); g.save(); return; }
    if (have > 0) { g.inv.take('fossil', have); g.addCoins(15 * have); this.say(who, `More fossils for my museum! Here are ${15 * have} coins.`); g.save(); return; }
    this.say(who, caught ? 'Bring me 3 pieces of golden amber and I will swap them for a dino egg!' : 'Tyrannox is awake in Rex Valley, past the volcano! Take Prism Orbs, and be brave. Oh, and I swap 3 pieces of amber for a dino egg.', '');
  }
  wakeRex(r) {
    const g = this.g, S = this.s; S.rex = true;
    this.say('Dr. Digby', 'That\'s all of them! The bones fit together perfectly… wait. Do you hear that?');
    g.audio.sfx('fanfare'); this.give([['prism', 3], ['amber', 2]]);
    setTimeout(() => {
      g.audio.cry({ cry: { base: 90, mod: 1, len: 1.6, shape: 'roar' } }, 2.2);
      g.shake = Math.max(g.shake || 0, 1.3); if (g.post && g.post.flash) g.post.flash(0.25);
      g.ui.banner('ROAAAR!', 'Tyrannox has woken up in Rex Valley!', 4200);
      setTimeout(() => g.ui.hint('Tyrannox, the legendary king of Dino Island, is waiting in Rex Valley. Bring Prism Orbs and your strongest team!', 10000), 4400);
    }, 1800);
    g.save();
  }

  // ---------------------------------------------------------------- Granny Tundra in the igloo village
  talkGranny(r) {
    const g = this.g, S = this.s; const who = 'Granny Tundra';
    if (!S.grannyMet) { S.grannyMet = true; this.say(who, 'Hello, dearie! You look frozen. Come and see me every day and I\'ll make you a mug of my famous hot cocoa. And if you catch a baby Mammoss, I\'ll show you how to build an igloo!'); }
    const day = g.dayCount | 0;
    if (S.cocoaDay !== day) { S.cocoaDay = day; if (S.grannyMet) this.say(who, 'Here you are, two mugs of hot cocoa with extra marshmallows. Drink up!'); this.give([['hot_cocoa', 2]]); g.audio.sfx('drink'); g.vfx.burst('heal', tv.set(r.pos.x, r.pos.y + 1.4, r.pos.z), 16); g.save(); return; }
    const mammoth = g.journal.caught.has('mammoss') || g.journal.caught.has('mammothor');
    if (mammoth && !S.igloo) { S.igloo = true; this.say(who, 'You caught a Mammoss! You\'re a real ice-age explorer now. Here, take this igloo kit, and you can make more from snow bricks.'); this.give([['kit_igloo', 1]]); g.audio.sfx('fanfare'); g.save(); return; }
    const tips = ['Shhh… Bigfoot comes out at dusk, high up on the glacier. Walk very quietly!', 'Mammoss herds love the open steppe. They\'re gentle as lambs.', 'Sabre-tooth kittens are shy. Hold out a Sweet Lure and they come right up to you.', 'Cave bears sleep in the icy caves. Don\'t wake them before breakfast!', 'You had your cocoa today, dearie. Come back tomorrow for more!'];
    this.say(who, !mammoth ? 'Catch a baby Mammoss on the steppe and I\'ll show you how to build an igloo!' : tips[Math.floor(Math.random() * tips.length)], '');
  }

  // ---------------------------------------------------------------- items
  useCocoa() {
    const g = this.g; if (!g.inv.take('hot_cocoa')) return;
    g.health.heal(6); for (const m of g.team) if (m.hp > 0) { const st = monStats(m); m.hp = Math.min(st.hp, m.hp + Math.ceil(st.hp * 0.3)); }
    if (g.companion && g.companion.mon) g.companion.hp = g.companion.mon.hp; if (g.pets) for (const p of g.pets.list) if (p.with) { p.heal(0.3); p.happyT = 2; }
    g.audio.sfx('drink'); g.vfx.burst('heal', tv.set(g.player.pos.x, g.player.pos.y + 1, g.player.pos.z), 24);
    g.ui.toast('Mmm, hot cocoa! +3 hearts, and your whole team feels warm and cosy.', 'good', itemIcon('hot_cocoa'));
  }
  // hatch a dino egg: it wobbles in front of you, then cracks open into a baby dino Voxling
  useEgg() {
    const g = this.g; if (this.fx) return; if (!g.inv.take('dino_egg')) return;
    const P = g.player.pos; const yaw = g.player.yaw; const x = P.x - Math.sin(yaw) * 2, z = P.z - Math.cos(yaw) * 2; const f = g.world.floorBelow(x, P.y + 2, z, 6);
    const inst = instantiate('fx_dino_egg', eggModel, makeCreatureMaterial()); inst.root.position.set(x, f > 0 ? f : P.y, z); inst.root.scale.setScalar(0.9); g.scene.add(inst.root);
    this.fx = { inst, t: 0 }; g.audio.sfx('pickup'); g.ui.toast('The egg is wobbling…', 'bonus', itemIcon('dino_egg'));
  }
  hatch(pos) {
    const g = this.g, S = this.s; let tot = 0; for (const [, w] of HATCH) tot += w; let r = Math.random() * tot, id = HATCH[0][0]; for (const [k, w] of HATCH) { r -= w; if (r <= 0) { id = k; break; } }
    const mon = makeMon(id, 5, { radiant: Math.random() < 1 / 60 }); const sp = SPECIES_BY_ID[id]; const first = !g.journal.caught.has(id);
    g.journal.caught.add(id); g.journal.seen.add(id); S.hatched = (S.hatched | 0) + 1;
    const where = g.team.length < 6 ? (g.team.push(mon), 'joined your team') : (g.sanctuary.push(mon), 'went to the Sanctuary');
    g.vfx.burst('success', pos, 50, { speed: 1 }); g.vfx.burst('sparkle', pos, 30); g.audio.sfx('fanfare'); g.audio.cry(sp);
    g.ui.banner('Crack! Your egg hatched!', `A baby ${sp.name}${mon.radiant ? ' (Radiant!)' : ''} ${where}`, 3600);
    if (first) setTimeout(() => g.ui.capCard(sp, mon), 1200);
    if (!g.companion && g.companionOut && g.respawnCompanion) g.respawnCompanion();
    g.quests && g.quests.add('catch', 1); g.save();
  }
  update(dt) {
    const F = this.fx; if (!F) return; F.t += dt; const R = F.inst.root;
    R.rotation.z = Math.sin(F.t * (8 + F.t * 6)) * Math.min(0.35, F.t * 0.25); R.position.y += Math.sin(F.t * 20) * 0.002;
    if (F.t > 1.1 && Math.random() < 0.3) this.g.vfx.burst('sparkle', tv.set(R.position.x + rand(-0.3, 0.3), R.position.y + rand(0.3, 0.8), R.position.z + rand(-0.3, 0.3)), 1);
    if (F.t > 1.9) { const pos = tv.set(R.position.x, R.position.y + 0.5, R.position.z).clone(); this.g.scene.remove(R); this.fx = null; this.hatch(pos); }
  }
  clear() { if (this.fx) { this.g.scene.remove(this.fx.inst.root); this.fx = null; } }
}
