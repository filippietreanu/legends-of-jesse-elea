// Daily quests: three little goals every day, with prizes. Finish all three for a bonus.
import { ITEMS, RUNES, VEHICLES } from './blocks.js';
import { mulberry32 } from './util.js';

const dragonLv = (g) => Math.max(0, ...((g.pets && g.pets.list) || []).filter((p) => p.type === 'dragon' && p.stage >= 2).map((p) => p.level || 1));
const POOL = [
  { id: 'catch', text: (n) => `Catch ${n} Voxling${n > 1 ? 's' : ''}`, n: [1, 3], reward: [['orb', 6], ['berry', 2]] },
  { id: 'battle', text: (n) => `Win ${n} battle${n > 1 ? 's' : ''}`, n: [2, 4], reward: [['power_potion', 1], ['health_potion', 1]] },
  { id: 'monster', text: (n) => `Defeat ${n} night monsters`, n: [3, 6], reward: [['rune', 1], ['energy_cell', 8]], ok: (g) => g.settings.monsters !== false },
  { id: 'ore', text: (n) => `Mine ${n} ore blocks`, n: [4, 8], reward: [['iron', 3], ['copper', 3]] },
  { id: 'craft', text: (n) => `Craft ${n} things`, n: [2, 4], reward: [['health_potion', 2]] },
  { id: 'crate', text: (n) => `Open ${n} supply crate${n > 1 ? 's' : ''}`, n: [1, 2], reward: [['prism', 1], ['orb', 3]] },
  { id: 'pet', text: (n) => `Give Hera ${n} pats`, n: [3, 5], reward: [['cat_potion', 1]] },
  { id: 'dig', text: (n) => `Find ${n} treasure${n > 1 ? 's' : ''} with Hera`, n: [1, 2], reward: [['star_snack', 1]] },
  { id: 'potion', text: (n) => `Find ${n} lost potion${n > 1 ? 's' : ''}`, n: [1, 3], reward: [['tonic', 1], ['health_potion', 1]] },
  { id: 'boom', text: (n) => `Blow up ${n} TNT`, n: [2, 3], reward: [['rocket', 4], ['b:115', 2]], ok: (g) => g.inv.count('b:115') > 0 || g.inv.count('coal') > 1 },
  { id: 'fish', text: (n) => `Catch ${n} fish`, n: [2, 4], reward: [['prism', 1], ['cooked_fish', 2]], ok: (g) => g.inv.count('fishing_rod') > 0 },
  { id: 'dash', text: () => 'Finish Uncle Ted\'s Ring Dash', n: [1, 1], reward: [['swift_potion', 1], ['energy_cell', 8]], ok: (g) => !!(g.rangers && g.rangers.list.some((r) => r.d && r.d.key === 'ted')) },
  { id: 'bake', text: () => 'Bake something with Auntie Harriet', n: [1, 1], reward: [['honey_cake', 1], ['berry', 4]], ok: (g) => !!(g.rangers && g.rangers.list.some((r) => r.d && r.d.key === 'harriet')) },
  { id: 'fetch', text: (n) => `Play fetch with Hera ${n} times`, n: [2, 3], reward: [['berry', 3], ['star_snack', 1]], ok: (g) => g.inv.count('ball') > 0 && !!(g.pets && g.pets.hera && g.pets.hera.with) },
  { id: 'hide', text: () => 'Find Cousin Noah in hide and seek', n: [1, 1], reward: [['prism', 1], ['honey_cake', 1]], ok: (g) => !!(g.rangers && g.rangers.list.some((r) => r.d && r.d.key === 'noah')) },
  { id: 'ride', text: (n) => `Travel ${n} blocks in a vehicle`, n: [150, 300], reward: [['fuel', 12], ['energy_cell', 8]], ok: (g) => g.vehicles && (g.vehicles.list.length > 0 || VEHICLES.some((k) => g.inv.count(k) > 0)) },
  { id: 'feed', text: (n) => `Feed your dragon from your hand ${n > 1 ? n + ' times' : ''}`.trim(), n: [1, 2], reward: [['star_snack', 1], ['berry', 3]], ok: (g) => !!(g.pets && g.pets.dragon) },
  { id: 'trick', text: (n) => `Use ${n} flying tricks`, n: [3, 5], reward: [['star_snack', 1], ['energy_cell', 8]], ok: (g) => dragonLv(g) >= 2 },
  { id: 'super', text: () => 'Fly faster than sound', n: [1, 1], reward: [['prism', 1], ['star_snack', 1]], ok: (g) => dragonLv(g) >= 5 },
  { id: 'race', text: () => 'Drive in a race', n: [1, 1], reward: [['star_snack', 1], ['prism', 1]], ok: (g) => !!(g.race && g.race.on) },
  { id: 'pirate', text: () => 'Beat a pirate ship', n: [1, 1], reward: [['star_snack', 1], ['prism', 1]], ok: (g) => !!(g.ships && g.ships.on) },
  { id: 'rail', text: () => 'Find a secret on the Island Express', n: [1, 1], reward: [['star_snack', 1], ['prism', 1]], ok: (g) => !!(g.rail && g.rail.on && g.rail.secrets.count < g.rail.secrets.L.length) },
  { id: 'dogfight', text: () => 'Fight a dogfight in a jet', n: [1, 1], reward: [['star_snack', 1], ['prism', 1]], ok: (g) => !!(g.air && g.air.on) },
  { id: 'fly', text: () => 'Score points in a free flight', n: [1, 1], reward: [['star_snack', 2]], ok: (g) => !!(g.air && g.air.on) },
  { id: 'tank', text: () => 'Fight a tank battle', n: [1, 1], reward: [['star_snack', 1], ['prism', 1]], ok: (g) => !!(g.tanks && g.tanks.on) },
  { id: 'saved', text: () => 'Jump from high up and let your dragon catch you', n: [1, 1], reward: [['prism', 1], ['rune', 1]], ok: (g) => dragonLv(g) >= 5 },
];
export class Quests {
  constructor(g) { this.g = g; this.day = 0; this.list = []; this.bonus = false; }
  ensure() {
    const g = this.g; if (this.day === g.dayCount && this.list.length) return;
    this.day = g.dayCount; this.bonus = false;
    const r = mulberry32(((g.world.seed | 0) ^ (g.dayCount * 7919)) >>> 0);
    const pool = POOL.filter((q) => !q.ok || q.ok(g)); const pick = [];
    while (pick.length < 3 && pool.length) { const i = Math.floor(r() * pool.length); pick.push(pool.splice(i, 1)[0]); }
    this.list = pick.map((q) => { const need = q.n[0] + Math.floor(r() * (q.n[1] - q.n[0] + 1)); return { id: q.id, need: q.id === 'ride' ? Math.round(need / 50) * 50 : need, have: 0, done: false }; });
    g.ui.questsKey = '';
  }
  def(id) { return POOL.find((q) => q.id === id); }
  text(q) { return this.def(q.id).text(q.need); }
  add(id, n = 1) {
    const g = this.g; if (!g.started) return; this.ensure();
    for (const q of this.list) {
      if (q.id !== id || q.done) continue; q.have = Math.min(q.need, q.have + n); g.ui.questsKey = '';
      if (q.have >= q.need) this.complete(q);
    }
  }
  complete(q) {
    const g = this.g; q.done = true; g.audio.sfx('levelup');
    g.ui.banner('Quest complete!', this.text(q), 2600); g.addCoins && g.addCoins(30);
    for (const [k0, n] of this.def(q.id).reward) { const k = k0 === 'rune' ? RUNES[Math.floor(Math.random() * RUNES.length)] : k0; g.inv.add(k, n); g.ui.toast(`+${n} ${g.inv.name(k)}`, 'bonus', g.itemIcon(k)); }
    if (!this.bonus && this.list.every((x) => x.done)) {
      this.bonus = true; const r = RUNES[Math.floor(Math.random() * RUNES.length)];
      setTimeout(() => { g.ui.banner('All of today\'s quests done!', 'Bonus prize', 3000); g.audio.sfx('fanfare'); for (const [k, n] of [[r, 1], ['star_snack', 1], ['prism', 2]]) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); } g.save && g.save(); }, 2800);
    }
    g.save && g.save();
  }
  toJSON() { return { day: this.day, list: this.list, bonus: this.bonus }; }
  load(o) { if (!o || !Array.isArray(o.list)) return; this.day = o.day || 0; this.list = o.list.filter((q) => this.def(q.id)); this.bonus = !!o.bonus; }
}
