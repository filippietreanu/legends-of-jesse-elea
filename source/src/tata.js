// Tata: Jesse's dad, the island's Champion and its wise old trainer. Talk to him at the Grand Arena for advice,
// shop for potions and gear with coins, sell spare materials, swap items, and train your Voxlings.
import { ITEMS, RUNES, B, BLOCKS, VEHICLES, TREASURES } from './blocks.js';
import { itemIcon, petIcon } from './textures.js';
import { SPECIES_BY_ID, TYPES, CHART, monStats, xpToNext, evoOf } from './creatures/species.js';
import { GYMS, GYM_ORDER } from './npcs.js';
import { mulberry32 } from './util.js';

const $ = (id) => document.getElementById(id);
const LOGS = [B.OAK_LOG, B.BIRCH_LOG, B.CHERRY_LOG, B.PINE_LOG, B.CHARRED_LOG, B.ELDER_LOG, B.PALM_LOG, B.JUNGLE_LOG, B.BEECH_LOG, B.GNARLED_LOG].map((b) => 'b:' + b);
const dirName = (dx, dz) => { const a = Math.atan2(dx, -dz); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
// [item, how many, price in coins, section]
const SHOP = [
  ['health_potion', 1, 20, 'Potions'], ['big_health_potion', 1, 60, 'Potions'], ['cat_potion', 1, 60, 'Potions'], ['tonic', 1, 30, 'Potions'], ['revive', 1, 35, 'Potions'], ['cure', 1, 20, 'Potions'],
  ['power_potion', 1, 30, 'Potions'], ['guard_potion', 1, 30, 'Potions'], ['swift_potion', 1, 30, 'Potions'], ['team_tonic', 1, 80, 'Potions'],
  ['orb', 5, 25, 'Catching'], ['prism', 1, 40, 'Catching'], ['lure', 1, 25, 'Catching'],
  ['energy_cell', 12, 20, 'Ammo'], ['fuel', 12, 20, 'Ammo'], ['rocket', 3, 40, 'Ammo'], ['b:' + B.TNT, 2, 25, 'Ammo'], ['firework', 3, 15, 'Ammo'],
  ['iron', 3, 30, 'Materials'], ['copper', 3, 15, 'Materials'], ['cobalt', 2, 25, 'Materials'], ['coal', 4, 10, 'Materials'], ['sunstone', 1, 40, 'Materials'],
  ['sword_iron', 1, 90, 'Gear'], ['blaster', 1, 150, 'Gear'], ['flamethrower', 1, 180, 'Gear'], ['kart', 1, 300, 'Gear'], ['heli', 1, 600, 'Gear'], ['plane', 1, 700, 'Gear'], ['balloon', 1, 450, 'Gear'], ['jet', 1, 1200, 'Gear'],
  ['rune', 1, 120, 'Special'], ['star_snack', 1, 100, 'Special'], ['evo_crystal', 1, 250, 'Special'],
  ['restore_potion', 1, 25, 'Potions'], ['wheat_seeds', 5, 8, 'Farm'], ['carrot', 3, 10, 'Farm'], ['pumpkin_seeds', 3, 12, 'Farm'], ['sapling', 2, 12, 'Farm'],
  ['kit_cabin', 1, 220, 'Houses'], ['kit_kennel', 1, 60, 'Houses'], ['kit_cathouse', 1, 60, 'Houses'], ['kit_garden', 1, 80, 'Houses'], ['kit_roost', 1, 120, 'Houses'],
];
// what Tata pays for spare things: [batch, coins]
const SELL = {
  ['b:' + B.COBBLE]: [10, 4], ['b:' + B.DIRT]: [10, 2], ['b:' + B.SAND]: [10, 3], ['b:' + B.GRAVEL]: [10, 3], ['b:' + B.PLANKS]: [10, 4], ['b:' + B.GRANITE]: [10, 5], ['b:' + B.MARBLE]: [10, 5], ['b:' + B.BASALT]: [10, 5],
  ['b:' + B.SNOW]: [10, 2], ['b:' + B.ASH]: [10, 2], ['b:' + B.SANDSTONE]: [10, 4], ['b:' + B.CLAY]: [10, 4], ['b:' + B.MAGMA_ROCK]: [5, 6], ['b:' + B.OBSIDIAN]: [3, 8],
  ['b:' + B.OAK_LOG]: [5, 5], ['b:' + B.BIRCH_LOG]: [5, 5], ['b:' + B.CHERRY_LOG]: [5, 5], ['b:' + B.PINE_LOG]: [5, 5], ['b:' + B.CHARRED_LOG]: [5, 5], ['b:' + B.ELDER_LOG]: [5, 5], ['b:' + B.PALM_LOG]: [5, 5], ['b:' + B.JUNGLE_LOG]: [5, 5], ['b:' + B.BEECH_LOG]: [5, 5], ['b:' + B.GNARLED_LOG]: [5, 5],
  golden_scarab: [1, 25], fossil: [1, 10], amber: [1, 12], gold_bar: [1, 40], lapis: [1, 15], golden_mask: [1, 300], fish: [2, 3], salmon: [1, 3], tropical_fish: [1, 12], pufferfish: [1, 15], golden_fish: [1, 60], seashell: [2, 3], starfish: [1, 8], pearl: [1, 50], old_boot: [1, 1], cooked_fish: [2, 4], ['b:' + B.PALM_LOG]: [5, 5], ['b:' + B.SANDSTONE_BRICK]: [10, 5], ['b:' + B.MUD_BRICK]: [10, 4],
  coal: [1, 2], copper: [1, 3], iron: [1, 5], cobalt: [1, 4], sunstone: [1, 10], crystal: [1, 7], ruby: [1, 15], verdite: [1, 15], amethyst: [1, 8],
  fiber: [5, 2], berry: [3, 2], stick: [10, 2], gloom_shard: [1, 5], ember_core: [1, 7], frost_core: [1, 7],
  wheat: [3, 3], carrot: [3, 3], pumpkin: [1, 4], egg: [2, 3], milk: [1, 3], dragon_scale: [1, 12],
};
const SWAPS = [
  [[['gloom_shard', 4]], ['rune', 1]], [[['b:' + B.COBBLE, 16]], ['iron', 2]], [[[LOGS, 8]], ['copper', 3]], [[['berry', 5]], ['health_potion', 1]],
  [[['coal', 6]], ['sunstone', 1]], [[['copper', 4]], ['cobalt', 1]], [[['orb', 8]], ['prism', 1]], [[['amethyst', 2], ['berry', 2]], ['cat_potion', 1]],
];
const SPECIALS = [
  [[['ruby', 2]], ['evo_crystal', 1]], [[['iron', 4]], ['rocket', 6]], [[['sunstone', 2]], ['star_snack', 1]], [[['verdite', 2]], ['team_tonic', 1]],
  [[['b:' + B.SAND, 20]], ['b:' + B.TNT, 4]], [[['fiber', 10]], ['firework', 6]], [[['crystal', 3]], ['golden_revive', 1]], [[['b:' + B.DIRT, 30]], ['orb', 10]],
];
const trainCost = (m) => 15 + m.level * 6;

export class Tata {
  constructor(g) { this.g = g; this.tab = 'talk'; this.tipAt = 0; }
  has(k, n) { const inv = this.g.inv; if (Array.isArray(k)) return k.some((x) => inv.count(x) >= n); return inv.count(k) >= n; }
  pick(k, n) { if (!Array.isArray(k)) return k; return k.find((x) => this.g.inv.count(x) >= n) || k[0]; }
  give(k, n) { const g = this.g; const key = k === 'rune' ? RUNES[Math.floor(Math.random() * RUNES.length)] : k; g.inv.add(key, n); if (!key.startsWith('b:') && ITEMS[key] && (ITEMS[key].weapon || ITEMS[key].vehicle || key === 'health_potion')) g.inv.assign(key); g.ui.toast(`+${n} ${g.inv.name(key)}`, 'bonus', itemIcon(key)); return key; }
  specials() { const g = this.g; const r = mulberry32(((g.world.seed | 0) ^ (g.dayCount * 104729)) >>> 0); const a = Math.floor(r() * SPECIALS.length); let b = Math.floor(r() * SPECIALS.length); if (b === a) b = (a + 3) % SPECIALS.length; return [SPECIALS[a], SPECIALS[b]]; }
  // ---------------------------------------------------------------- advice
  advice() {
    const g = this.g, inv = g.inv, P = g.player.pos, tips = [];
    const tired = g.team.filter((m) => m.hp <= 0).length, hurt = g.team.some((m) => m.hp > 0 && m.hp < monStats(m).hp * 0.5);
    if (tired) tips.push(`${tired > 1 ? `${tired} of your Voxlings are hurt` : 'One of your Voxlings is hurt'}. Give them a Restore Potion: brew one from 3 Glowberries and a crystal in Craft → Health & Pets, or buy one in my shop.`);
    else if (hurt) tips.push('Your Voxlings look tired. Rest by the campfire at camp and everyone gets better.');
    const hurtPet = g.pets && g.pets.list.find((p) => p.injured); if (hurtPet) tips.push(`${hurtPet.name} is hurt! A Restore Potion will make ${hurtPet.isDragon ? 'it' : 'her'} better. Open your Pets and tap Give one.`);
    if (g.homes && !g.homes.base) tips.push('Why not build your own base? Craft a house kit in Craft → Houses, then point at flat ground. Your pets can live there too!');
    else if (g.homes && g.homes.base && !g.homes.has('kennel')) tips.push('Hera would love a kennel at your base! Craft a Dog Kennel kit in Craft → Houses.');
    if (g.farm && !g.farm.list.length && inv.count('wheat_seeds') > 0) tips.push('You have Wheat Seeds! Plant them on grass or dirt and they grow into wheat. Plant them next to water and they grow even faster.');
    { const E = g.dragons && g.dragons.isleEgg; if (E && (!g.pets || !g.pets.dragon || Math.random() < 0.35)) tips.push(g.world.dracula ? 'They say a black egg hangs on a chain in the tallest tower of Dracula\'s castle. The Count keeps that door locked, so you will have to win his dance first!' : `There's a dragon egg in a nest on the roof of the castle, ${Math.round(Math.hypot(E.pos.x - P.x, E.pos.z - P.z))} blocks ${dirName(E.pos.x - P.x, E.pos.z - P.z)} of here! Every island's egg hatches into a different kind of dragon.`);
      else if (g.pets && !g.pets.dragon && !g.eggTaken && !E) tips.push(g.world.norse ? 'Have you climbed to the top of the World Tree? I heard there is a dragon egg up there!' : 'Sail to Runeheim (Pause → Sail to another island). People say a dragon egg waits at the top of its World Tree!'); }
    { const d = g.pets && g.pets.dragon; if (d && d.stage === 2 && g.portals && g.portals.usable) tips.push(`See the glowing rings high in the sky near camp? They are dragon portals! Fly ${d.name} through one and you zoom straight to another island. Fly back through it to come home.`);
      if (d && d.runes && d.runes.length < 2 && RUNES.some((r) => inv.count(r) > 0)) tips.push(`Dragons can wear runes too! Open your Pets and put one in ${d.name}'s rune slots: it changes colour and gets a new power.`); }
    if (Math.random() < 0.3) tips.push('Horses love carrots! Feed one and lead it home, or hop on and press Shift (or push the stick all the way) to gallop.');
    if (g.world.egypt && g.world.egyptVillage) tips.push('Chariots wait on the road just outside Queen Nefera\'s village. Hop in and race across the sand!');
    if (g.world.dracula) tips.push('Vampires hate garlic and sunshine. The castle kitchen is full of garlic, and it grows wild in the woods!', 'Wait on a platform and the train takes you right round Transylvania. You may jump off, if you like flying!', 'Somebody with a golden ! over their head? They have something for you.');
    if (g.world.dino && g.world.volcano) tips.push('Ptero Raiders circle the volcano. Fly your dragon close and they want a sky battle! A Calm Rune lets you fly past in peace.');
    if (g.pets && g.pets.dragon && g.pets.dragon.stage < 2) tips.push(`${g.pets.dragon.name} grows by eating treats (Pets → Feed) and by winning battles with you. Soon you will be able to fly on it!`);
    if (g.world.norse && !g.swordTaken && g.world.dragonLair) { const L = g.world.dragonLair; tips.push(`The wild dragons guard a legendary sword called Dragonfang on the peak ${Math.round(Math.hypot(L.x - P.x, L.z - P.z))} blocks ${dirName(L.x - P.x, L.z - P.z)} of here. Pull it out and they get cross!`); }
    const Pm = g.world.pyramid;
    if (Pm && !g.staffTaken) tips.push(g.tombOpen ? `The seal on the Great Pyramid is broken! Go down the stairs inside to the burial chamber and take the Sun Staff. It's ${Math.round(Math.hypot(Pm.cx - P.x, Pm.cz - P.z))} blocks ${dirName(Pm.cx - P.x, Pm.cz - P.z)} of here.` : `The Great Pyramid is ${Math.round(Math.hypot(Pm.cx - P.x, Pm.cz - P.z))} blocks ${dirName(Pm.cx - P.x, Pm.cz - P.z)} of here. Five mummy guards protect its sealed tomb (${g.tombBeaten | 0}/5 beaten). Bring a good sword!`);
    if (g.world.temple && !g.egyptHero) { const T = g.world.temple; tips.push(`The gods of Egypt wait in the Temple of the Sun, ${Math.round(Math.hypot(T.cx - P.x, T.cz - P.z))} blocks ${dirName(T.cx - P.x, T.cz - P.z)} of here. Beat Anubis, Bastet and Thoth for amazing gifts, then face Ra!`); }
    if (g.world.sphinx && g.sphinxDay !== g.dayCount) { const S = g.world.sphinx; tips.push(`The Sphinx asks one riddle every day, ${Math.round(Math.hypot(S.x - P.x, S.z - P.z))} blocks ${dirName(S.x - P.x, S.z - P.z)} of here. Answer it right for a treasure!`); }
    if (TREASURES.some((k) => inv.count(k) > 0)) tips.push('You have treasure from Sunsand! I\'ll buy Golden Scarabs, Gold Bars and Lapis Gems for lots of coins. Look in my Sell tab.');
    if (g.world.beach && inv.count('fishing_rod') <= 0) tips.push('Captain Marina at the Coral Bay Beach Club has a spare fishing rod for you, and the speed boats and jet skis at her dock are free to ride!');
    if (inv.count('fishing_rod') > 0 && !(g.fishCaught > 0)) tips.push('With your fishing rod, aim at the water and click to cast. When the float dips under, click again quickly! Sometimes a water Voxling bites, and then you can battle and catch it.');
    if (['tropical_fish', 'pufferfish', 'golden_fish', 'seashell'].some((k) => inv.count(k) > 0)) tips.push('I collect Rainbow Fish, Puffer Fish, Golden Fish and seashells. Look in my Sell tab!');
    if (!g.vehicles.list.some((v) => v.def && v.def.water && !v.rental) && inv.count('boat') + inv.count('jetski') <= 0 && inv.count('iron') >= 4) tips.push('You can build your own Speed Boat (planks, iron and copper) or a Jet Ski in Craft → Vehicles. They float on the sea, rivers and lakes!');
    if (g.world.olympus && !g.olympusHero) { const O = g.world.olympus; tips.push(`Look up! The gods of Olympus live on a cloud ${Math.round(Math.hypot(O.x - P.x, O.z - P.z))} blocks ${dirName(O.x - P.x, O.z - P.z)} of here. Climb the cloud stairs and beat them for amazing gifts.`); }
    if (g.health && g.health.hp <= 10) tips.push(g.world.beach ? 'You look a bit bumped and bruised, champ. Drink a Health Potion, rest by the campfire, or get a cold coconut drink at the Coconut Shack on the beach.' : 'You look a bit bumped and bruised, champ. Drink a Health Potion, or have a rest by the campfire.');
    if (Math.random() < 0.3) tips.push('Little crabs live on sandy beaches by the sea. Walk up slowly, and they will wave their claws at you. If you run at them, they scuttle away sideways!');
    const loose = RUNES.filter((r) => inv.count(r) > 0);
    if (loose.length && g.pets && g.pets.hera.runes.length < 3) tips.push(`You've got a ${ITEMS[loose[0]].name} in your bag! Open your Bag, go to Pets, and put it on Hera's collar. She'll love it.`);
    if (!['sword_wood', 'sword_stone', 'sword_iron', 'sword_ruby', 'sword_lava', 'blaster', 'flamethrower', 'freeze_ray', 'rocket_launcher'].some((k) => inv.count(k) > 0) && g.settings.monsters !== false) tips.push('Night monsters come out after dark. Craft a Wooden Sword (2 planks and a stick) so you can bonk them, and set Hera to Attack with H.');
    if (inv.count('blaster') <= 0 && inv.count('iron') >= 3 && inv.count('cobalt') >= 2 && inv.count('copper') >= 2) tips.push('You have everything for a Laser Blaster! Look in Craft under Weapons.');
    if (!g.vehicles.list.length && !VEHICLES.some((k) => inv.count(k) > 0)) tips.push(inv.count('iron') >= 4 && inv.count('copper') >= 4 ? 'You could build a Hover Kart now! Craft, then Vehicles. It even floats over water.' : 'Gather 4 iron, 4 copper, 4 planks and a cobalt shard and you can build a Hover Kart. Or save up 300 coins and buy one from me!');
    if (g.pets && !g.pets.metCats) { const H = g.pets.home; tips.push(`Have you met Maisie and Dora yet? Their garden is ${Math.round(Math.hypot(H.x - P.x, H.z - P.z))} blocks ${dirName(H.x - P.x, H.z - P.z)} of here. Brew a Cat Summon Potion and they'll help you in tough battles.`); }
    // the next gym to try, and what beats it
    const gyms = g.world.gyms.filter((A) => !g.badges.has(A.type)).sort((a, b) => Math.hypot(a.cx - P.x, a.cz - P.z) - Math.hypot(b.cx - P.x, b.cz - P.z));
    if (gyms.length) {
      const A = gyms[0], Gm = GYMS[A.type]; const strong = Object.keys(CHART).filter((t) => (CHART[t][A.type] || 1) > 1).map((t) => TYPES[t].name);
      const mine = g.team.find((m) => SPECIES_BY_ID[m.species].types.some((t) => (CHART[t] && CHART[t][A.type] || 1) > 1));
      tips.push(`The ${Gm.gym} is ${Math.round(Math.hypot(A.cx - P.x, A.cz - P.z))} blocks ${dirName(A.cx - P.x, A.cz - P.z)} of here. ${Gm.leader} uses ${TYPES[A.type].name} Voxlings${strong.length ? `, so ${strong.join(' or ')} moves hit them extra hard` : ''}.${mine ? ` Your ${SPECIES_BY_ID[mine.species].name} would be great there!` : ''}`);
    } else if (g.world.gyms.length && !g.champion) tips.push('All eight badges! Jesse, Elea and I are ready for you. Press F next to me when you want the Championship battle.');
    else if (g.champion) tips.push(g.world.egypt ? 'Our Champion! Did you know the mummies in the desert hate sunlight? The Sun Staff is the best way to send them packing.' : 'Our Champion! Have you sailed to Sunsand Egypt? There are pyramids, a Sphinx and Voxlings you won\'t find anywhere else. Pause → Sail to another island.');
    const evo = g.team.map((m) => [m, SPECIES_BY_ID[m.species]]).find(([m, sp]) => sp.evo && m.level < sp.evo.level && sp.evo.level - m.level <= 4);
    if (evo) tips.push(`Your ${evo[1].name} is only ${evo[1].evo.level - evo[0].level} level${evo[1].evo.level - evo[0].level > 1 ? 's' : ''} away from evolving! Win a few more battles, or let me train it.`);
    tips.push('Catching tip: weaken a wild Voxling in battle first, or bonk it with your sword so it gets dizzy. Sneaking up on it (C) helps too!');
    tips.push('Need coins? Sell me your spare blocks and gems. You also earn coins from battles, quests, crates and night monsters.');
    if (g.quests) { g.quests.ensure(); const left = g.quests.list.filter((q) => !q.done); if (left.length) tips.push(`Today's quest${left.length > 1 ? 's' : ''}: ${left.map((q) => g.quests.text(q)).join(', ')}. Finish all three for a bonus prize!`); }
    if (g.world.lava) tips.push('Careful on this island: lava is far too hot to walk on. A Hover Kart can float right over it, though!');
    if (g.world.xmas) tips.push('Santa gives out a present every day at his workshop. Don\'t forget to visit him!');
    return tips;
  }
  // ---------------------------------------------------------------- panel
  open(tab) { this.tab = tab || 'talk'; this.render(); this.g.ui.show('tata'); this.g.ui.show('dim'); }
  render() {
    const g = this.g, inv = g.inv, el = $('tata'); const coins = g.coins || 0;
    const tabs = [['talk', 'Talk'], ['shop', 'Shop'], ['sell', 'Sell'], ['swap', 'Swap'], ['train', 'Train']];
    let body = '';
    if (this.tab === 'talk') {
      const tips = this.advice(); const n = tips.length; const show = [0, 1, 2].map((i) => tips[(this.tipAt + i) % n]).filter((t, i, a) => a.indexOf(t) === i);
      const r = g.rangers.byId(300); const champ = g.champion ? 'You beat us fair and square. The island\'s Champion!' : g.badges.size >= g.world.gyms.length ? 'All eight badges! When you\'re ready, Jesse, Elea and I will battle you.' : `You have ${g.badges.size} of ${g.world.gyms.length} Gym Badges. Win them all and Jesse, Elea and I will battle you for the title of Champion!`;
      body = `<div class="tata-talk"><img src="${petIcon('tata')}" class="tface"><div><div class="tbubble"><b>Tata:</b> Hey, champ! ${champ}</div>${show.map((t) => `<div class="tbubble tip">💡 ${t}</div>`).join('')}<button class="btn small" id="t-more">More advice</button></div></div>
        <div style="margin-top:14px;color:#9fb0cc;font-weight:700;font-size:var(--s3)">Shop: buy potions, ammo and gear with coins · Sell: swap spare blocks and gems for coins · Swap: trade items for things you need · Train: level up your Voxlings.</div>`;
      void r;
    } else if (this.tab === 'shop') {
      let sec = '';
      body = `<div class="shop">${SHOP.map(([k, n, price, s], i) => { const head = s !== sec ? `<div class="rcat">${(sec = s)}</div>` : ''; const ok = coins >= price; const icon = itemIcon(k === 'rune' ? 'rune_treasure' : k); const name = k === 'rune' ? 'Mystery Rune' : g.inv.name(k);
        return head + `<div class="recipe ${ok ? '' : 'no'}"><img src="${icon}"><span>${name}${n > 1 ? ' ×' + n : ''}</span><span class="have">${k !== 'rune' && inv.count(k) ? 'have ' + inv.count(k) : ''}</span><span class="price">${price} <i class="coin"></i></span><button class="btn small ${ok ? 'primary' : ''}" data-buy="${i}" ${ok ? '' : 'disabled'}>Buy</button></div>`; }).join('')}</div>`;
    } else if (this.tab === 'sell') {
      const keys = Object.keys(SELL).filter((k) => inv.count(k) >= SELL[k][0]);
      body = keys.length ? `<div class="shop">${keys.map((k) => { const [b, c] = SELL[k]; const all = Math.floor(inv.count(k) / b);
        return `<div class="recipe"><img src="${itemIcon(k)}"><span>${g.inv.name(k)} <span class="have">×${inv.count(k)}</span></span><span class="price">${b > 1 ? b + ' for ' : ''}${c} <i class="coin"></i></span><button class="btn small primary" data-sell="${k}:1">Sell ${b > 1 ? b : 1}</button>${all > 1 ? `<button class="btn small" data-sell="${k}:${all}">Sell all (${all * c} <i class="coin"></i>)</button>` : ''}</div>`; }).join('')}</div>`
        : '<div style="color:#9fb0cc;font-weight:700">Nothing to sell yet. I buy stone, dirt, sand, logs, coal, metals, gems, plant fiber and monster drops. Go mining and come back!</div>';
      body += '<div style="margin-top:10px;color:#9fb0cc;font-weight:700;font-size:var(--s3)">Tata never buys your orbs, potions, tools, weapons or runes, so you can\'t sell anything important by mistake.</div>';
    } else if (this.tab === 'swap') {
      const all = [...SWAPS.map((s) => [s, false]), ...this.specials().map((s) => [s, true])];
      body = `<div class="shop">${all.map(([[need, out], sp], i) => { const ok = need.every(([k, n]) => this.has(k, n)); const outIcon = itemIcon(out[0] === 'rune' ? 'rune_treasure' : out[0]);
        return `${i === SWAPS.length ? '<div class="rcat">Today\'s special swaps</div>' : ''}<div class="recipe ${ok ? '' : 'no'}">${need.map(([k, n]) => `<img src="${itemIcon(this.pick(k, n))}"><span>×${n}</span>`).join('<span class="arrow">+</span>')}<span class="arrow">→</span><img src="${outIcon}"><span>${out[0] === 'rune' ? 'Mystery Rune' : g.inv.name(out[0])}${out[1] > 1 ? ' ×' + out[1] : ''}${sp ? ' ⭐' : ''}</span><button class="btn small ${ok ? 'primary' : ''}" data-swap="${i}" ${ok ? '' : 'disabled'}>Swap</button></div>`; }).join('')}</div>`;
    } else {
      body = `<div style="color:#c8d4ec;font-weight:700;font-size:var(--s3);margin-bottom:10px">Tata has trained Voxlings for years. For a few coins he'll give one of yours a training session: +1 level, straight away!</div><div class="shop">${g.team.map((m, i) => { const sp = SPECIES_BY_ID[m.species]; const cost = trainCost(m); const ok = coins >= cost && m.level < 60; const ev = sp.evo && m.level + 1 >= sp.evo.level ? ' <span style="color:#7dffb2">· will evolve!</span>' : '';
        return `<div class="recipe ${ok ? '' : 'no'}"><img src="${g.ui.portraits.get(m.species, m.radiant)}" style="width:40px;height:40px"><span>${sp.name} · Lv ${m.level}${ev}</span><span class="price">${cost} <i class="coin"></i></span><button class="btn small ${ok ? 'primary' : ''}" data-train="${i}" ${ok ? '' : 'disabled'}>Train +1 Lv</button></div>`; }).join('')}</div>`;
    }
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Tata <span style="font-size:var(--s2);color:#9fb0cc;font-weight:800">Champion · Mentor · Trader</span><span class="coins-big"><i class="coin"></i> ${coins}</span></h2>
      <div class="bag-tabs">${tabs.map(([k, l]) => `<button data-ttab="${k}" class="${this.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}
      <div class="menu" style="margin-top:18px"><button class="btn primary" id="tata-close">Bye, Tata!</button></div>`;
    el.querySelectorAll('[data-ttab]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.tab = b.dataset.ttab; this.render(); });
    const more = el.querySelector('#t-more'); if (more) more.onclick = () => { g.audio.sfx('click'); this.tipAt += 3; this.render(); };
    el.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => { const [k, n, price] = SHOP[+b.dataset.buy]; if ((g.coins || 0) < price) return; g.coins -= price; const got = this.give(k, n); g.audio.sfx('coin'); if (got.startsWith('rune_')) g.audio.sfx('shrine'); g.save(); this.render(); });
    el.querySelectorAll('[data-sell]').forEach((b) => b.onclick = () => { const [k0, a, b2] = b.dataset.sell.split(':'); const k = b2 !== undefined ? k0 + ':' + a : k0; const times = +(b2 !== undefined ? b2 : a); const [batch, c] = SELL[k]; let n = 0; for (let t = 0; t < times; t++) { if (!inv.take(k, batch)) break; n++; } if (!n) return; g.addCoins(n * c, true); g.audio.sfx('coin'); g.ui.toast(`Sold ${n * batch} ${g.inv.name(k)} for ${n * c} coins`, 'bonus'); g.save(); this.render(); });
    el.querySelectorAll('[data-swap]').forEach((b) => b.onclick = () => { const all = [...SWAPS, ...this.specials()]; const [need, out] = all[+b.dataset.swap]; if (!need.every(([k, n]) => this.has(k, n))) return; need.forEach(([k, n]) => inv.take(this.pick(k, n), n)); const got = this.give(out[0], out[1]); g.audio.sfx('crate'); if (got.startsWith('rune_')) g.audio.sfx('shrine'); g.save(); this.render(); });
    el.querySelectorAll('[data-train]').forEach((b) => b.onclick = () => { const m = g.team[+b.dataset.train]; if (!m) return; const cost = trainCost(m); if ((g.coins || 0) < cost || m.level >= 60) return; g.coins -= cost; m.xp = 0; g.gainXP(m, xpToNext(m.level)); if (m.hp > 0) m.hp = monStats(m).hp; g.audio.sfx('levelup'); g.save(); this.render(); });
    $('tata-close').onclick = () => g.closeMenus(); el.querySelector('[data-x]').onclick = () => g.closeMenus();
  }
}
