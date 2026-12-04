import { hash3 } from '../util.js';
import { BIOME as BI } from '../world.js';

export const TYPES = {
  bloom: { name: 'Bloom', color: '#5fd068', glyph: 'leaf' },
  ember: { name: 'Ember', color: '#ff7a3a', glyph: 'flame' },
  tide: { name: 'Tide', color: '#3fa8ff', glyph: 'drop' },
  volt: { name: 'Volt', color: '#ffd23a', glyph: 'bolt' },
  stone: { name: 'Stone', color: '#b59a7a', glyph: 'rock' },
  frost: { name: 'Frost', color: '#8fe8ff', glyph: 'flake' },
  gale: { name: 'Gale', color: '#7fe0c8', glyph: 'wind' },
  shade: { name: 'Shade', color: '#a07aff', glyph: 'moon' },
  lumen: { name: 'Lumen', color: '#ffb0e8', glyph: 'star' },
  neutral: { name: 'Neutral', color: '#c8c8d0', glyph: 'dot' },
};
export const CHART = {
  ember: { bloom: 2, frost: 2, tide: 0.5, stone: 0.5, ember: 0.5 },
  tide: { ember: 2, stone: 2, bloom: 0.5, tide: 0.5 },
  bloom: { tide: 2, stone: 2, ember: 0.5, bloom: 0.5, gale: 0.5 },
  volt: { tide: 2, gale: 2, stone: 0.5, volt: 0.5, bloom: 0.5 },
  stone: { ember: 2, volt: 2, gale: 2, tide: 0.5, bloom: 0.5 },
  frost: { bloom: 2, gale: 2, ember: 0.5, frost: 0.5, tide: 0.5 },
  gale: { bloom: 2, stone: 0.5, volt: 0.5 },
  shade: { lumen: 2, shade: 0.5 },
  lumen: { shade: 2, lumen: 0.5 },
  neutral: { stone: 0.5 },
};
export function effectiveness(moveType, defTypes) { let m = 1; for (const t of defTypes) m *= (CHART[moveType] && CHART[moveType][t]) || 1; return m; }

export const MOVES = {
  pounce: { name: 'Pounce', type: 'neutral', power: 40, acc: 100, fx: 'lunge' },
  headbonk: { name: 'Headbonk', type: 'neutral', power: 60, acc: 92, fx: 'lunge' },
  brace: { name: 'Brace', type: 'neutral', power: 0, acc: 100, fx: 'buff', self: { def: 1 }, desc: 'Raises Defense.' },
  thorn_lash: { name: 'Thorn Lash', type: 'bloom', power: 45, acc: 100, fx: 'vines' },
  pollen_storm: { name: 'Pollen Storm', type: 'bloom', power: 78, acc: 90, fx: 'leafstorm' },
  rootbind: { name: 'Rootbind', type: 'bloom', power: 30, acc: 95, fx: 'roots', status: { stun: 0.35 } },
  leafmend: { name: 'Leafmend', type: 'bloom', power: 0, acc: 100, fx: 'heal', heal: 0.35, desc: 'Restores 35% HP.' },
  cinder_spit: { name: 'Cinder Spit', type: 'ember', power: 45, acc: 100, fx: 'fireball', status: { burn: 0.15 } },
  magma_burrow: { name: 'Magma Burrow', type: 'ember', power: 80, acc: 88, fx: 'eruption' },
  stoke: { name: 'Stoke', type: 'ember', power: 0, acc: 100, fx: 'buff', self: { atk: 1 }, desc: 'Raises Attack.' },
  spout_shot: { name: 'Spout Shot', type: 'tide', power: 45, acc: 100, fx: 'waterjet' },
  riptide_slam: { name: 'Riptide Slam', type: 'tide', power: 78, acc: 90, fx: 'wave' },
  tidal_rest: { name: 'Tidal Rest', type: 'tide', power: 0, acc: 100, fx: 'heal', heal: 0.3, desc: 'Restores 30% HP.' },
  coil_zap: { name: 'Coil Zap', type: 'volt', power: 45, acc: 100, fx: 'zap', status: { stun: 0.2 } },
  static_storm: { name: 'Static Storm', type: 'volt', power: 82, acc: 85, fx: 'lightning' },
  charge_up: { name: 'Charge Up', type: 'volt', power: 0, acc: 100, fx: 'buff', self: { atk: 1, spd: 1 }, desc: 'Raises Attack and Speed.' },
  shard_volley: { name: 'Shard Volley', type: 'stone', power: 50, acc: 95, fx: 'shards' },
  boulder_drop: { name: 'Boulder Drop', type: 'stone', power: 85, acc: 85, fx: 'boulder' },
  rime_breath: { name: 'Rime Breath', type: 'frost', power: 45, acc: 100, fx: 'frostbreath', status: { chill: 0.25 } },
  hailshard: { name: 'Hailshard', type: 'frost', power: 78, acc: 90, fx: 'hail' },
  wind_slice: { name: 'Wind Slice', type: 'gale', power: 45, acc: 100, fx: 'windslice' },
  tempest_spin: { name: 'Tempest Spin', type: 'gale', power: 78, acc: 90, fx: 'tornado' },
  tailwind: { name: 'Tailwind', type: 'gale', power: 0, acc: 100, fx: 'buff', self: { spd: 2 }, desc: 'Sharply raises Speed.' },
  gloom_pulse: { name: 'Gloom Pulse', type: 'shade', power: 50, acc: 100, fx: 'darkorb' },
  phantom_grip: { name: 'Phantom Grip', type: 'shade', power: 78, acc: 90, fx: 'darkorb', foe: { atk: -1, chance: 0.25 } },
  prism_ray: { name: 'Prism Ray', type: 'lumen', power: 55, acc: 100, fx: 'beam' },
  mend_glow: { name: 'Mend Glow', type: 'lumen', power: 0, acc: 100, fx: 'heal', heal: 0.4, desc: 'Restores 40% HP.' },
  aurora_gale: { name: 'Aurora Gale', type: 'frost', power: 95, acc: 90, fx: 'aurora' },
  // ---- extra moves (evolutions learn the big ones)
  quick_dash: { name: 'Quick Dash', type: 'neutral', power: 40, acc: 100, fx: 'lunge', priority: 1, desc: 'Always strikes first.' },
  body_slam: { name: 'Body Slam', type: 'neutral', power: 85, acc: 88, fx: 'lunge', status: { stun: 0.15 } },
  roar: { name: 'Mighty Roar', type: 'neutral', power: 0, acc: 100, fx: 'buff', foeStat: { atk: -1 }, desc: "Lowers the foe's Attack." },
  seed_bomb: { name: 'Seed Bomb', type: 'bloom', power: 65, acc: 100, fx: 'leafstorm' },
  petal_dance: { name: 'Petal Dance', type: 'bloom', power: 100, acc: 85, fx: 'leafstorm' },
  spore_cloud: { name: 'Spore Cloud', type: 'bloom', power: 0, acc: 85, fx: 'roots', inflict: { stun: 1 }, desc: 'Holds the foe fast.' },
  flame_wheel: { name: 'Flame Wheel', type: 'ember', power: 65, acc: 100, fx: 'fireball', status: { burn: 0.12 } },
  inferno_blast: { name: 'Inferno Blast', type: 'ember', power: 102, acc: 80, fx: 'eruption', status: { burn: 0.3 } },
  heat_haze: { name: 'Heat Haze', type: 'ember', power: 0, acc: 100, fx: 'buff', self: { eva: 1, atk: 1 }, desc: 'Raises Attack and Evasion.' },
  bubble_beam: { name: 'Bubble Beam', type: 'tide', power: 62, acc: 100, fx: 'waterjet', foe: { spd: -1, chance: 0.3 } },
  hydro_cannon: { name: 'Hydro Cannon', type: 'tide', power: 102, acc: 82, fx: 'wave' },
  mist_veil: { name: 'Mist Veil', type: 'tide', power: 0, acc: 100, fx: 'heal', heal: 0.2, self: { eva: 1 }, desc: 'Heals a little and raises Evasion.' },
  spark_fang: { name: 'Spark Fang', type: 'volt', power: 65, acc: 100, fx: 'zap', status: { stun: 0.2 } },
  thunder_crash: { name: 'Thunder Crash', type: 'volt', power: 102, acc: 80, fx: 'lightning', status: { stun: 0.2 } },
  rock_roll: { name: 'Rock Roll', type: 'stone', power: 62, acc: 95, fx: 'boulder' },
  quake: { name: 'Quake', type: 'stone', power: 100, acc: 85, fx: 'eruption' },
  stone_wall: { name: 'Stone Wall', type: 'stone', power: 0, acc: 100, fx: 'buff', self: { def: 2 }, desc: 'Sharply raises Defense.' },
  ice_fang: { name: 'Ice Fang', type: 'frost', power: 65, acc: 100, fx: 'frostbreath', status: { chill: 0.2 } },
  blizzard_burst: { name: 'Blizzard Burst', type: 'frost', power: 102, acc: 80, fx: 'hail', status: { chill: 0.3 } },
  gust_wing: { name: 'Gust Wing', type: 'gale', power: 62, acc: 100, fx: 'windslice' },
  hurricane: { name: 'Hurricane', type: 'gale', power: 102, acc: 80, fx: 'tornado' },
  feather_dance: { name: 'Feather Dance', type: 'gale', power: 0, acc: 100, fx: 'windslice', foeStat: { atk: -2 }, desc: "Sharply lowers the foe's Attack." },
  shadow_bite: { name: 'Shadow Bite', type: 'shade', power: 65, acc: 100, fx: 'darkorb', foe: { def: -1, chance: 0.25 } },
  nightmare_wave: { name: 'Nightmare Wave', type: 'shade', power: 100, acc: 85, fx: 'darkorb' },
  fade_out: { name: 'Fade Out', type: 'shade', power: 0, acc: 100, fx: 'buff', self: { eva: 2 }, desc: 'Sharply raises Evasion.' },
  sparkle_burst: { name: 'Sparkle Burst', type: 'lumen', power: 65, acc: 100, fx: 'beam' },
  solar_lance: { name: 'Solar Lance', type: 'lumen', power: 100, acc: 88, fx: 'beam' },
  dazzle: { name: 'Dazzle', type: 'lumen', power: 0, acc: 95, fx: 'beam', foeStat: { acc: -1 }, inflict: { stun: 0.35 }, desc: 'Lowers accuracy and may hold the foe fast.' },
};

// Passive abilities: every Voxling line has one (see battle.js for how each works)
export const ABILITIES = {
  thick_moss: { name: 'Thick Moss', desc: 'Takes 25% less damage from Ember and Frost moves.' },
  last_stand: { name: 'Last Stand', desc: 'Moves hit 50% harder when below a third of its HP.' },
  slick_skin: { name: 'Slick Skin', desc: 'Sometimes slips out of the way of attacks.' },
  static_fuzz: { name: 'Static Fuzz', desc: 'Attackers may be held fast by a static shock.' },
  crystal_hide: { name: 'Crystal Hide', desc: 'Strong match-ups do 30% less damage to it.' },
  snow_cloak: { name: 'Snow Cloak', desc: 'Sometimes vanishes into the snow to dodge, and is never chilled.' },
  swift_wings: { name: 'Swift Wings', desc: 'Its Speed is 25% higher.' },
  night_veil: { name: 'Night Veil', desc: 'Shade moves are stronger, and even stronger at night.' },
  glow_aura: { name: 'Glow Aura', desc: 'Restores a little HP at the end of every turn.' },
  frost_touch: { name: 'Frost Touch', desc: 'Its hits may chill the foe.' },
  spore_skin: { name: 'Spore Skin', desc: 'Attackers may breathe in spores and be held fast.' },
  aurora_born: { name: 'Aurora Born', desc: 'Never gets a status problem and slowly heals each turn.' },
  lucky_star: { name: 'Lucky Star', desc: 'Lands critical hits twice as often.' },
  bramble_coat: { name: 'Bramble Coat', desc: 'Attackers get pricked by thorns.' },
  mud_bath: { name: 'Mud Bath', desc: 'Heals when its HP drops below half.' },
  hot_coals: { name: 'Hot Coals', desc: 'Attackers may get burned.' },
  quick_paws: { name: 'Quick Paws', desc: 'Its Speed is 25% higher and it lands more critical hits.' },
};

const hsh = (x, y, z, s = 1) => hash3(x, y, z, s);
const M = (x, s) => (s < 0 ? x : -x - 1); // mirror voxel coordinate (authored for left side)

function eyes(m, parent, head, spots, col, hi = 0xffffff, glowEye = 0, glowHi = 0) {
  // spots: array of [x,y,z] voxels for LEFT eye; mirrored for right
  for (const s of [-1, 1]) {
    const name = s < 0 ? 'eyeL' : 'eyeR';
    const pv = spots[0]; const e = m.part(name, { parent, pivot: [s < 0 ? pv[0] + 0.5 : -pv[0] - 0.5, pv[1] + 0.5, pv[2] + 0.5], anim: { type: 'blink' } });
    spots.forEach(([x, y, z], i) => { const X = M(x, s); head.del(X, y, z); e.set(X, y, z, i === spots.length - 1 && hi ? hi : col, i === spots.length - 1 && hi ? glowHi : glowEye); });
  }
}

// frontmost voxel of a part along +z at (x, y) — handy for placing eyes and noses on round heads
function frontZ(p, x, y) { for (let z = 40; z >= -40; z--) if (p.has(x, y, z)) return z; return null; }
function topY(p, x, z) { for (let y = 40; y >= -30; y--) if (p.has(x, y, z)) return y; return null; }
function eyesFront(m, parent, head, x, ys, col, hi = 0xffffff, glowEye = 0, glowHi = 0) {
  const z = frontZ(head, x, ys[0]); if (z === null) return;
  eyes(m, parent, head, ys.map((y) => [x, y, frontZ(head, x, y) ?? z]), col, hi, glowEye, glowHi);
}
// recolour voxels across a model (or only some parts); fn returns a colour, [colour, glow] or null to keep
function recolor(m, fn, names) { for (const p of names ? names.map((n) => m.byName[n]).filter(Boolean) : m.parts) for (const v of p.vox.values()) { const r = fn(v[3], v[4], v[0], v[1], v[2], p); if (r === null || r === undefined) continue; if (Array.isArray(r)) { v[3] = r[0]; v[4] = r[1]; } else v[3] = r; } }
// push spikes outward from a part's surface (quills, crystals, thorns)
function spikes(p, cx, cy, cz, test, len, col, tipCol, glow = 0, seed = 1) {
  const add = [];
  for (const v of p.vox.values()) { const [x, y, z] = v; if (!test(x, y, z) || !p.surface(x, y, z) || hsh(x, y, z, seed) > 0.32) continue; const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dz = z + 0.5 - cz; const L = Math.hypot(dx, dy, dz) || 1; add.push([x, y, z, dx / L, dy / L, dz / L]); }
  for (const [x, y, z, nx, ny, nz] of add) for (let k = 1; k <= len; k++) { const X = Math.round(x + nx * k), Y = Math.round(y + ny * k), Z = Math.round(z + nz * k); if (!p.has(X, Y, Z)) p.set(X, Y, Z, k === len ? tipCol : col, k === len ? glow : 0); }
}

export const SPECIES = [
  {
    id: 'mossybara', xspawn: [[BI.MEADOW, 10], [BI.CHERRY, 12], [BI.FOREST, 6]], name: 'Mossybara', types: ['bloom'], rarity: 1, base: { hp: 62, atk: 48, def: 60, spd: 38 }, catchRate: 0.7, ability: 'thick_moss',
    moves: [['pounce', 1], ['thorn_lash', 1], ['leafmend', 8], ['pollen_storm', 15]], temperament: 'calm', habitat: 'land', size: 1.0, speed: 1.2,
    spawn: [[BI.MEADOW, 40], [BI.FOREST, 18], [BI.CHERRY, 30], [BI.AUTUMN, 12], [BI.BEACH, 6]], time: 'day', group: [1, 3],
    cry: { base: 220, mod: 1.5, len: 0.35, shape: 'hum' },
    desc: 'A serene, moss-backed grazer that naps in warm meadows. Flowers bloom on its head when it is truly relaxed.',
    build(m) {
      const fur = 0x9a7350, furD = 0x6f5236, furL = 0xc4a07a, mossC = [0x6fae45, 0x5f9e3c, 0x86c255, 0x4f8a32], snout = 0x6e5238, dark = 0x1e1510;
      const body = m.part('body', { pivot: [0, 6, 0], anim: { type: 'breathe' } });
      body.ell(0, 7.5, 0, 5.3, 4.3, 7.6, fur);
      body.paint((x, y) => (y < 5 ? furL : null));
      body.paint((x, y, z) => (y >= 10 || (y >= 8 && hsh(x, y, z) < 0.35 && Math.abs(x) >= 4)) ? mossC[Math.floor(hsh(x, y, z, 3) * 4)] : null);
      const head = m.part('head', { parent: 'body', pivot: [0, 9, 6], anim: { type: 'head' } });
      head.box(-4, 7, 5, 3, 13, 12, fur); head.carve((x, y, z) => (Math.abs(x + 0.5) > 3 && (y === 13 || y === 7) && (z === 12 || z === 5)));
      head.box(-3, 7, 13, 2, 10, 14, snout); head.set(-2, 9, 14, dark).set(1, 9, 14, dark);
      head.paint((x, y, z) => (y === 13 && hsh(x, y, z) < 0.6 ? mossC[0] : null));
      head.box(-4, 13, 7, -3, 14, 8, furD); head.box(2, 13, 7, 3, 14, 8, furD);
      eyes(m, 'head', head, [[-4, 11, 10], [-4, 12, 10]], dark, 0xffffff);
      const fl = m.part('flower', { parent: 'head', pivot: [0, 14, 9], anim: { type: 'sway' } });
      fl.box(-2, 14, 8, 1, 14, 11, 0x5aa648); fl.box(-1, 15, 9, 0, 15, 10, 0xffd84a, 0.3);
      for (const [x, z] of [[-2, 9], [-2, 10], [1, 9], [1, 10], [-1, 8], [0, 8], [-1, 11], [0, 11]]) fl.set(x, 15, z, 0xffb6d0, 0.15);
      for (const [x, z] of [[-1, 9], [0, 10]]) fl.set(x, 16, z, 0xff8fb6, 0.2);
      for (const [n, x, z, ph] of [['legFL', -4, 4, 0], ['legFR', 2, 4, Math.PI], ['legBL', -4, -5, Math.PI], ['legBR', 2, -5, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 4.5, z + 1], anim: { type: 'leg', phase: ph, amp: 0.7 } }); l.box(x, 0, z, x + 2, 4, z + 2, furD); l.box(x, 0, z + 1, x + 2, 0, z + 2, 0x3e2c1e);
      }
    },
  },
  {
    id: 'cindermole', xspawn: [[BI.MOUNTAIN, 30], [BI.SNOWPEAK, 8]], name: 'Cindermole', types: ['ember'], rarity: 1, base: { hp: 54, atk: 62, def: 50, spd: 46 }, catchRate: 0.62, ability: 'hot_coals',
    moves: [['pounce', 1], ['cinder_spit', 1], ['stoke', 8], ['magma_burrow', 15]], temperament: 'shy', habitat: 'land', size: 1.0, speed: 1.3, burrow: true,
    spawn: [[BI.DESERT, 50], [BI.MOUNTAIN, 30], [BI.AUTUMN, 10], [BI.SNOWPEAK, 4]], time: 'any', group: [1, 2],
    cry: { base: 330, mod: 3.1, len: 0.28, shape: 'chirp' },
    desc: 'It tunnels through warm stone, leaving glowing trails. The cracks on its back flare brighter when it is excited.',
    build(m) {
      const coal = 0x3a3330, coalL = 0x4d4540, lava = [0xff6a1a, 0xff9a2a, 0xffc040];
      const body = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
      body.ell(0, 5.5, -1, 5.2, 4.4, 6.8, coal);
      body.paint((x, y, z) => (y < 3 ? coalL : null));
      body.paint((x, y, z) => { const c = Math.abs(Math.sin(x * 0.9 + z * 0.55) + Math.cos(z * 0.7 - y * 0.5)) < 0.22; if (y > 4 && body.surface(x, y, z) && (c || hsh(x, y, z) < 0.05)) return [lava[Math.floor(hsh(x, y, z, 5) * 3)], 1]; return null; });
      const head = m.part('head', { parent: 'body', pivot: [0, 6, 5], anim: { type: 'head' } });
      head.ell(0, 6.5, 7.5, 3.6, 3.1, 3.4, coal);
      head.box(-1, 5, 10, 0, 6, 12, 0xc8704f); head.box(-1, 5, 13, 0, 6, 13, 0xff9a6a, 0.6);
      eyes(m, 'head', head, [[-3, 8, 9]], 0xffd84a, 0, 1);
      for (const s of [-1, 1]) {
        const c = m.part(s < 0 ? 'clawL' : 'clawR', { parent: 'body', pivot: [s < 0 ? -4 : 4, 3, 5], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.8 } });
        c.box(M(-6, s) < M(-3, s) ? M(-6, s) : M(-3, s), 0, 4, M(-6, s) < M(-3, s) ? M(-3, s) : M(-6, s), 2, 7, 0x4a403a);
        for (const x of [-6, -5, -4]) c.set(M(x, s), 0, 8, 0xeae0d2);
        const b = m.part(s < 0 ? 'legBL' : 'legBR', { parent: 'body', pivot: [s < 0 ? -3 : 3, 2.5, -5], anim: { type: 'leg', phase: s < 0 ? Math.PI : 0, amp: 0.6 } });
        b.box(Math.min(M(-5, s), M(-3, s)), 0, -6, Math.max(M(-5, s), M(-3, s)), 2, -4, coal);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 5, -7], anim: { type: 'tail', amp: 0.5, speed: 6 } }); t.box(-1, 4, -10, 0, 5, -8, coal); t.set(-1, 5, -10, 0xffa030, 1).set(0, 5, -10, 0xff6a1a, 1);
    },
  },
  {
    id: 'splatypus', xspawn: [[BI.BEACH, 30], [BI.RIVER, 40], [BI.OCEAN, 10]], name: 'Splatypus', types: ['tide'], rarity: 1, base: { hp: 58, atk: 50, def: 56, spd: 44 }, catchRate: 0.66, ability: 'slick_skin',
    moves: [['pounce', 1], ['spout_shot', 1], ['tidal_rest', 8], ['riptide_slam', 15]], temperament: 'curious', habitat: 'amphibious', size: 1.0, speed: 1.1,
    spawn: [[BI.BEACH, 45], [BI.RIVER, 50], [BI.OCEAN, 14], [BI.MEADOW, 4]], time: 'any', group: [1, 2],
    cry: { base: 440, mod: 2.0, len: 0.25, shape: 'quack' },
    desc: 'A cheerful paddler that surfs river currents. It blows bubbles from its bill to say hello.',
    build(m) {
      const blue = 0x2f5fa8, blueD = 0x24497f, aqua = 0x5fc6e6, belly = 0xdbe8f0, bill = 0x3d4450;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      body.ell(0, 4.5, 0, 5.2, 3.4, 7.2, blue);
      body.paint((x, y) => (y < 3 ? belly : null));
      body.paint((x, y, z) => (y >= 6 && ((z + Math.round(Math.sin(x * 0.9) * 1.4) + 40) % 4 === 0) ? aqua : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 5, 6], anim: { type: 'head' } });
      head.ell(0, 5.5, 8, 3.8, 3.1, 3.2, blue); head.paint((x, y) => (y < 4 ? belly : null));
      head.box(-3, 4, 10, 2, 5, 14, bill); head.box(-3, 4, 14, 2, 4, 14, 0x535d6a); head.set(-1, 5, 12, 0x2a3038).set(0, 5, 12, 0x2a3038);
      eyes(m, 'head', head, [[-3, 7, 9]], 0x14181e, 0);
      head.set(-3, 8, 9, blueD).set(2, 8, 9, blueD);
      const tail = m.part('tail', { parent: 'body', pivot: [0, 4.5, -7], anim: { type: 'tailV', amp: 0.35, speed: 5 } });
      tail.box(-3, 4, -13, 2, 4, -7, blueD); tail.paint((x, y, z) => ((x + z) % 3 === 0 ? aqua : null));
      for (const [n, x, z, ph] of [['legFL', -5, 3, 0], ['legFR', 3, 3, Math.PI], ['legBL', -5, -4, Math.PI], ['legBR', 3, -4, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 2, z + 1], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 0, z, x + 1, 1, z + 2, bill); l.box(x - 1, 0, z + 2, x + 2, 0, z + 3, bill);
      }
    },
  },
  {
    id: 'coilmoth', xspawn: [[BI.MEADOW, 12], [BI.FOREST, 14], [BI.CHERRY, 12]], name: 'Coilmoth', types: ['volt'], rarity: 2, base: { hp: 48, atk: 64, def: 42, spd: 70 }, catchRate: 0.48, ability: 'static_fuzz',
    moves: [['coil_zap', 1], ['wind_slice', 1], ['charge_up', 8], ['static_storm', 16]], temperament: 'shy', habitat: 'air', size: 1.0, speed: 1.6, hover: 2.2,
    spawn: [[BI.MEADOW, 18], [BI.FOREST, 16], [BI.CHERRY, 10], [BI.AUTUMN, 10]], time: 'dusk', group: [1, 2],
    cry: { base: 880, mod: 7.0, len: 0.22, shape: 'buzz' },
    desc: 'Drawn to lantern light after sunset. Its antennae store static that crackles across its patterned wings.',
    build(m) {
      const cream = 0xf2ead2, band = 0xffd23f, wingC = 0xfff3b0, edge = 0xd8b44a, glow = 0x5ef0ff;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      body.ell(0, 0, -1, 3, 3, 4.6, cream); body.paint((x, y, z) => ((z + 8) % 3 === 0 ? band : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 1, 4], anim: { type: 'head' } });
      head.ell(0, 1, 5.5, 3.1, 2.9, 2.5, 0xf7f0dc);
      for (const s of [-1, 1]) {
        for (const [x, y, z] of [[-3, 1, 6], [-3, 2, 6], [-2, 1, 7], [-2, 2, 7], [-3, 1, 5], [-3, 2, 5]]) head.set(M(x, s), y, z, 0x3a2a5a, 0);
        head.set(M(-2, s), 2, 7, 0x9ffcff, 0.9);
        const a = m.part(s < 0 ? 'antL' : 'antR', { parent: 'head', pivot: [s * 1, 3, 6], anim: { type: 'ear', amp: 0.25 } });
        for (const [x, y, z] of [[-1, 4, 6], [-2, 5, 7], [-2, 6, 7], [-3, 7, 8]]) a.set(M(x, s), y, z, 0x8a7040);
        a.set(M(-3, s), 8, 8, glow, 1); a.set(M(-4, s), 8, 8, glow, 1);
        const wf = m.part(s < 0 ? 'wingFL' : 'wingFR', { parent: 'body', pivot: [s * 2.5, 1, 1], anim: { type: 'wing', side: s, amp: 0.75, speed: 13 } });
        for (let x = -14; x <= -3; x++) for (let z = -3; z <= 6; z++) { const e = ((x + 8.5) / 5.6) ** 2 + ((z - 1.5) / 4.2) ** 2; if (e > 1) continue; const c = e > 0.7 ? edge : ((x * 3 + z * 2 + 40) % 7 === 0 || (e < 0.25 && e > 0.12) ? glow : wingC); wf.set(M(x, s), 1, z, c, c === glow ? 0.85 : 0); }
        const wb = m.part(s < 0 ? 'wingBL' : 'wingBR', { parent: 'body', pivot: [s * 2.5, 0, -2], anim: { type: 'wing', side: s, amp: 0.6, speed: 13, phase: 0.6 } });
        for (let x = -11; x <= -3; x++) for (let z = -9; z <= -1; z++) { const e = ((x + 7) / 4.2) ** 2 + ((z + 5) / 3.6) ** 2; if (e > 1) continue; const c = e > 0.65 ? edge : (e < 0.2 ? glow : wingC); wb.set(M(x, s), 0, z, c, c === glow ? 0.8 : 0); }
      }
    },
  },
  {
    id: 'shardstag', xspawn: [[BI.MOUNTAIN, 30], [BI.FOREST, 16], [BI.SNOWPEAK, 14]], name: 'Shardstag', types: ['stone'], rarity: 2, base: { hp: 66, atk: 66, def: 72, spd: 52 }, catchRate: 0.4, ability: 'crystal_hide',
    moves: [['headbonk', 1], ['shard_volley', 1], ['brace', 9], ['boulder_drop', 17]], temperament: 'shy', habitat: 'land', size: 1.15, speed: 2.2,
    spawn: [[BI.MOUNTAIN, 35], [BI.AUTUMN, 22], [BI.FOREST, 8], [BI.TUNDRA, 12], [BI.SNOWPEAK, 10]], time: 'any', group: [1, 2],
    cry: { base: 160, mod: 1.2, len: 0.6, shape: 'call' },
    desc: 'Crystal antlers grow a new ring every winter. Herds gather on cliff ledges where their antlers catch the moonlight.',
    build(m) {
      const st = 0x7d7f86, stD = 0x5d5f66, stL = 0x9a9ca3, moss = 0x6f8f4a, cry = 0xb07cff, cryL = 0xe0c8ff;
      const body = m.part('body', { pivot: [0, 10, 0], anim: { type: 'breathe' } });
      body.ell(0, 11, 0, 4.2, 3.6, 7.2, st);
      body.paint((x, y, z) => (y < 9 ? stL : (y > 12 && hsh(x, y, z) < 0.25 ? moss : (hsh(x, y, z, 2) < 0.08 ? stD : null))));
      const head = m.part('head', { parent: 'body', pivot: [0, 13, 6], anim: { type: 'head' } });
      head.box(-2, 12, 5, 1, 16, 8, st); head.box(-2, 15, 7, 1, 18, 12, st); head.box(-1, 15, 13, 0, 16, 13, stD); head.set(-1, 16, 13, 0x2a2a30).set(0, 16, 13, 0x2a2a30);
      head.box(-3, 18, 9, -3, 19, 10, stD); head.box(2, 18, 9, 2, 19, 10, stD);
      eyes(m, 'head', head, [[-2, 17, 10]], 0xffb84a, 0, 0.6);
      for (const s of [-1, 1]) {
        const a = m.part(s < 0 ? 'antlerL' : 'antlerR', { parent: 'head', pivot: [s * 1, 19, 9] });
        for (const [x, y, z, t] of [[-1, 19, 9, 0], [-2, 20, 9, 0], [-2, 21, 9, 0], [-3, 22, 9, 0], [-3, 23, 8, 0], [-4, 24, 8, 1], [-2, 22, 10, 0], [-2, 23, 11, 1], [-4, 23, 9, 0], [-5, 24, 10, 1], [-3, 24, 7, 1], [-1, 21, 8, 1]]) a.set(M(x, s), y, z, t ? cryL : cry, t ? 1 : 0.85);
      }
      for (const [n, x, z, ph] of [['legFL', -3, 4, 0], ['legFR', 1, 4, Math.PI], ['legBL', -3, -5, Math.PI], ['legBR', 1, -5, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 9, z + 1], anim: { type: 'leg', phase: ph, amp: 0.55 } }); l.box(x, 1, z, x + 1, 9, z + 1, stD); l.box(x, 0, z, x + 1, 0, z + 1, 0x34343a);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 13, -7], anim: { type: 'tail', amp: 0.4, speed: 4 } }); t.box(-1, 12, -9, 0, 13, -7, 0xe8e8ec);
    },
  },
  {
    id: 'frostlop', xspawn: [[BI.MEADOW, 35], [BI.FOREST, 18], [BI.SNOWPEAK, 35], [BI.BEACH, 20], [BI.MOUNTAIN, 20]], name: 'Frostlop', types: ['frost'], rarity: 1, base: { hp: 56, atk: 52, def: 50, spd: 60 }, catchRate: 0.64, ability: 'snow_cloak',
    moves: [['pounce', 1], ['rime_breath', 1], ['brace', 7], ['hailshard', 15]], temperament: 'shy', habitat: 'land', size: 0.95, speed: 2.0, hop: true,
    spawn: [[BI.TUNDRA, 60], [BI.SNOWPEAK, 30], [BI.MOUNTAIN, 8]], time: 'any', group: [1, 3],
    cry: { base: 660, mod: 1.0, len: 0.18, shape: 'squeak' },
    desc: 'Its long ears freeze into crystal tips in deep winter. It thumps the snow to warn friends of danger.',
    build(m) {
      const wh = 0xf4f8ff, sh = 0xcfe2f5, ice = 0x9fd8ff;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, -0.5, 4.1, 4.2, 4.6, wh); body.paint((x, y) => (y < 3 ? sh : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 8, 3], anim: { type: 'head' } });
      head.ell(0, 9, 4, 3.7, 3.4, 3.3, 0xf8fbff); head.set(-1, 8, 7, 0xf0a0b8).set(0, 8, 7, 0xf0a0b8);
      eyes(m, 'head', head, [[-3, 10, 6], [-3, 11, 6]], 0x223344, 0x9fd8ff, 0, 0.5);
      for (const s of [-1, 1]) {
        const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 3.5, 11.5, 4], anim: { type: 'ear', amp: 0.18 } });
        e.box(Math.min(M(-5, s), M(-4, s)), 5, 3, Math.max(M(-5, s), M(-4, s)), 11, 5, wh);
        e.paint((x, y) => (y <= 6 ? [ice, 0.45] : null));
      }
      for (const [n, x, z, ph, big] of [['legFL', -3, 2, 0, 0], ['legFR', 1, 2, 0, 0], ['legBL', -4, -4, Math.PI, 1], ['legBR', 1, -4, Math.PI, 1]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 2, z + 1], anim: { type: 'leg', phase: ph, amp: 0.5 } }); l.box(x, 0, z, x + 1 + big, 1, z + 2 + big * 2, big ? wh : sh);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 5, -5], anim: { type: 'tail', amp: 0.3, speed: 8 } }); t.ell(0, 5, -5.5, 1.7, 1.7, 1.5, 0xffffff);
    },
  },
  {
    id: 'propellid', xspawn: [[BI.MEADOW, 12], [BI.BEACH, 14], [BI.MOUNTAIN, 18]], name: 'Propellid', types: ['gale'], rarity: 2, base: { hp: 50, atk: 56, def: 52, spd: 68 }, catchRate: 0.5, ability: 'swift_wings',
    moves: [['wind_slice', 1], ['pounce', 1], ['tailwind', 8], ['tempest_spin', 15]], temperament: 'curious', habitat: 'air', size: 1.0, speed: 2.0, hover: 2.6,
    spawn: [[BI.MEADOW, 20], [BI.BEACH, 15], [BI.DESERT, 25], [BI.MOUNTAIN, 20], [BI.CHERRY, 14]], time: 'day', group: [1, 1],
    cry: { base: 520, mod: 4.0, len: 0.3, shape: 'whirr' },
    desc: 'A beetle that grew its own rotor. It rides warm updrafts over cliffs and is notoriously nosy.',
    build(m) {
      const teal = 0x2fb8a8, tealD = 0x1f7a70, cream = 0xf0e6c8;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      body.ell(0, 0, 0, 4.2, 3.1, 4.6, teal);
      body.paint((x, y, z) => { if (y < -1) return cream; const a = Math.atan2(z + 0.5, x + 0.5) * 3 + Math.hypot(x + 0.5, z + 0.5); return y >= 1 && ((a % 3) + 3) % 3 < 0.9 ? 0xe8fff8 : null; });
      const head = m.part('head', { parent: 'body', pivot: [0, -0.5, 4], anim: { type: 'head' } });
      head.box(-2, -2, 4, 1, 1, 7, tealD); head.set(-1, 2, 7, 0xffd86a).set(0, 2, 7, 0xffd86a).set(0, 3, 7, 0xffe89a);
      eyes(m, 'head', head, [[-2, -1, 7], [-2, 0, 7]], 0x0f1a1a, 0xffffff);
      const prop = m.part('prop', { parent: 'body', pivot: [0, 3.5, 0], anim: { type: 'spin', speed: 22 } });
      prop.box(-1, 3, -1, 0, 4, 0, 0x8a8f98);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; for (let r = 1; r <= 8; r++) { const x = Math.round(Math.cos(a) * r - 0.5), z = Math.round(Math.sin(a) * r - 0.5); prop.set(x, 4, z, r >= 7 ? teal : 0xf4f4f4); } }
      for (const s of [-1, 1]) for (const z of [2, 0, -2]) { const l = m.part(`leg${s}${z}`, { parent: 'body', pivot: [s * 3, -2.5, z + 0.5], anim: { type: 'dangle', phase: z } }); l.box(M(-3, s), -4, z, M(-3, s), -3, z, 0x1f5a54); }
    },
  },
  {
    id: 'hollowisp', xspawn: [[BI.FOREST, 16], [BI.MEADOW, 10], [BI.CHERRY, 8]], name: 'Hollowisp', types: ['shade'], rarity: 2, base: { hp: 50, atk: 68, def: 46, spd: 62 }, catchRate: 0.42, ability: 'night_veil',
    moves: [['gloom_pulse', 1], ['pounce', 1], ['brace', 8], ['phantom_grip', 15]], temperament: 'curious', habitat: 'air', size: 1.0, speed: 1.3, hover: 1.6,
    spawn: [[BI.FOREST, 16], [BI.AUTUMN, 18], [BI.MEADOW, 10], [BI.TUNDRA, 10], [BI.DESERT, 10], [BI.CHERRY, 8]], time: 'night', group: [1, 1],
    cry: { base: 140, mod: 0.5, len: 0.7, shape: 'moan' },
    desc: 'A drifting shadow that collects lost things. It only appears after dark and fades into mist at dawn.',
    build(m) {
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'hover' } });
      body.box(-4, 0, -4, 3, 7, 3, 0x2a2140);
      body.carve((x, y, z) => (Math.abs(x + 0.5) > 3 && Math.abs(z + 0.5) > 3) || ((y === 7 || y === 0) && (Math.abs(x + 0.5) > 3 || Math.abs(z + 0.5) > 3)));
      body.paint((x, y) => (y < 2 ? 0x1c1630 : y > 5 ? 0x352a52 : null));
      for (let y = -1; y >= -4; y--) for (let x = -3; x <= 2; x++) for (let z = -3; z <= 2; z++) if (hsh(x, y, z) < 0.55 + y * 0.12) body.set(x, y, z, 0x3a2a5a, 0.25);
      for (const s of [-1, 1]) for (const [x, y] of [[-3, 4], [-2, 4], [-3, 5], [-2, 5]]) body.set(M(x, s), y, 3, 0xc48cff, 1);
      body.set(-1, 2, 3, 0xa070ff, 0.8).set(0, 2, 3, 0xa070ff, 0.8);
      for (let k = 0; k < 3; k++) { const o = m.part('orb' + k, { parent: 'body', pivot: [0, 4 + k, 0], anim: { type: 'orbit', speed: 1.6 + k * 0.4, phase: k * 2.1 } }); o.box(6, 3 + k, -1, 7, 4 + k, 0, 0x8a5cff, 0.9); }
    },
  },
  {
    id: 'prismite', xspawn: [[BI.CHERRY, 24], [BI.MEADOW, 8], [BI.SNOWPEAK, 10]], name: 'Prismite', types: ['lumen'], rarity: 3, base: { hp: 52, atk: 64, def: 58, spd: 64 }, catchRate: 0.34, ability: 'glow_aura',
    moves: [['prism_ray', 1], ['pounce', 1], ['mend_glow', 9], ['static_storm', 18]], temperament: 'shy', habitat: 'air', size: 0.9, speed: 1.4, hover: 1.8,
    spawn: [[BI.CHERRY, 22], [BI.MEADOW, 10], [BI.SNOWPEAK, 8], [BI.FOREST, 6]], time: 'night', group: [1, 1],
    cry: { base: 990, mod: 2.5, len: 0.5, shape: 'chime' },
    desc: 'Born where moonlight meets crystal. It refracts starlight into tiny rainbows that dance across the grass.',
    build(m) {
      const pal = [0xbff3ff, 0xd8c8ff, 0xffd6f5, 0xfff7c0, 0xc8ffe0];
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      for (let y = -4; y <= 4; y++) { const r = 4 - Math.abs(y); for (let x = -r - 1; x <= r; x++) for (let z = -r - 1; z <= r; z++) if (Math.abs(x + 0.5) + Math.abs(z + 0.5) <= r + 0.5) body.set(x, y, z, pal[(y + 4) % 5], 0.45); }
      for (const s of [-1, 1]) { body.set(M(-2, s), 0, 2, 0x2a2440, 0); body.set(M(-2, s), 1, 2, 0xffffff, 0.8); }
      for (const s of [-1, 1]) { const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 3, 1, 0], anim: { type: 'wing', side: s, amp: 0.4, speed: 6 } }); for (const [x, y] of [[-4, 1], [-5, 1], [-6, 1], [-4, 2], [-5, 2], [-4, 3], [-5, 0], [-6, 2]]) w.set(M(x, s), y, 0, 0xe8f8ff, 0.7); }
      for (let k = 0; k < 2; k++) { const o = m.part('mote' + k, { parent: 'body', pivot: [0, k * 2 - 1, 0], anim: { type: 'orbit', speed: 2.4 - k, phase: k * 3 } }); o.set(6, k * 2 - 1, 0, 0xffffff, 1.2); }
    },
  },
  {
    id: 'narwhisk', xspawn: [[BI.OCEAN, 60]], name: 'Narwhisk', types: ['tide'], rarity: 2, base: { hp: 70, atk: 60, def: 58, spd: 48 }, catchRate: 0.48, ability: 'last_stand',
    moves: [['spout_shot', 1], ['headbonk', 1], ['tidal_rest', 9], ['riptide_slam', 14]], temperament: 'curious', habitat: 'water', size: 1.2, speed: 1.8,
    spawn: [[BI.OCEAN, 60], [BI.RIVER, 8]], time: 'any', group: [1, 2],
    cry: { base: 300, mod: 0.8, len: 0.8, shape: 'song' },
    desc: 'Pods of Narwhisk sing at the edge of the sea. Their spiral horns are said to point toward hidden treasure.',
    build(m) {
      const bl = 0x5d7fa8, spot = 0x4a6890, belly = 0xe8f0f6;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      body.ell(0, 0, 0, 4.6, 4, 8.2, bl);
      body.paint((x, y, z) => (y < -1 ? belly : (hsh(x, y, z) < 0.12 ? spot : null)));
      for (const s of [-1, 1]) { body.set(M(-4, s), 1, 5, 0x10161e); body.set(M(-4, s), 2, 5, 0x10161e); }
      const horn = m.part('horn', { parent: 'body', pivot: [0, 1.5, 8] });
      for (let z = 8; z <= 16; z++) { const c = z % 2 ? 0xf3ead6 : 0xc8bca0; horn.set(-1, 1, z, c); if (z < 11) { horn.set(0, 1, z, c); horn.set(-1, 2, z, c); horn.set(0, 2, z, c); } }
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 4, -2, 3], anim: { type: 'fin', side: s } }); f.box(Math.min(M(-7, s), M(-5, s)), -3, 2, Math.max(M(-7, s), M(-5, s)), -3, 5, spot); }
      const tail = m.part('tail', { parent: 'body', pivot: [0, 0, -7], anim: { type: 'tailV', amp: 0.4, speed: 3 } });
      tail.box(-1, -1, -11, 0, 0, -7, bl); tail.box(-5, -1, -13, 4, -1, -11, spot); tail.carve((x, y, z) => z === -13 && Math.abs(x + 0.5) < 1.5);
    },
  },
  {
    id: 'capling', xspawn: [[BI.FOREST, 24], [BI.CHERRY, 12]], name: 'Capling', types: ['bloom'], rarity: 1, base: { hp: 52, atk: 46, def: 58, spd: 40 }, catchRate: 0.75, ability: 'spore_skin',
    moves: [['pounce', 1], ['rootbind', 1], ['leafmend', 7], ['pollen_storm', 16]], temperament: 'calm', habitat: 'land', size: 0.85, speed: 0.9,
    spawn: [[BI.FOREST, 35], [BI.AUTUMN, 25], [BI.CHERRY, 15], [BI.MEADOW, 8]], time: 'any', group: [1, 3],
    cry: { base: 560, mod: 1.5, len: 0.2, shape: 'pop' },
    desc: 'A sleepy forest sprite whose cap glows softly at night. Patches of glowshrooms often mark a Capling nap spot.',
    build(m) {
      const stem = 0xefe3c8, cap = 0x2f8f9e, gill = 0xd8f0e8, glow = 0x7ffff0;
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'breathe' } });
      body.box(-3, 1, -2, 2, 6, 2, stem); body.carve((x, y, z) => Math.abs(x + 0.5) > 2 && Math.abs(z) > 1);
      eyes(m, 'body', body, [[-2, 4, 2], [-2, 5, 2]], 0x2a2030, 0xffffff);
      body.set(-3, 3, 2, 0xf4a8a8).set(2, 3, 2, 0xf4a8a8);
      const c = m.part('cap', { parent: 'body', pivot: [0, 7, 0], anim: { type: 'wobble' } });
      [6.6, 6.1, 5.2, 4.1, 2.6].forEach((r, i) => { const y = 7 + i; for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) if ((x + 0.5) ** 2 + (z + 0.5) ** 2 <= r * r) c.set(x, y, z, i === 0 ? gill : cap); });
      c.paint((x, y, z) => (y > 7 && c.surface(x, y, z) && hsh(x, y, z) < 0.16 ? [glow, 1] : null));
      for (const [n, x, ph] of [['legL', -2, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 1, 0], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x - (x < 0 ? 1 : 0), 0, -1, x + (x < 0 ? 0 : 1), 0, 1, 0xd8ccae); }
    },
  },
  {
    id: 'aurowl', xspawn: [[BI.SNOWPEAK, 6], [BI.MOUNTAIN, 2]], name: 'Aurowl', types: ['frost', 'lumen'], rarity: 5, base: { hp: 92, atk: 90, def: 84, spd: 86 }, catchRate: 0.07, ability: 'aurora_born',
    moves: [['prism_ray', 1], ['hailshard', 1], ['mend_glow', 1], ['aurora_gale', 1]], temperament: 'bold', habitat: 'land', size: 1.85, speed: 1.0, legendary: true,
    spawn: [[BI.SNOWPEAK, 3], [BI.TUNDRA, 1]], time: 'night', group: [1, 1],
    cry: { base: 260, mod: 1.25, len: 1.2, shape: 'hoot' },
    desc: 'A legend of the northern peaks. Its wings shimmer with the aurora, and its gaze is said to see through time.',
    build(m) {
      const wh = 0xeef2ff, chev = 0xc8d0e8;
      const body = m.part('body', { pivot: [0, 8, 0], anim: { type: 'breathe' } });
      body.ell(0, 9, 0, 6, 8, 5.5, wh); body.paint((x, y, z) => (z > 2 && (y + Math.abs(x + 0.5)) % 4 === 0 ? chev : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 16, 0], anim: { type: 'head' } });
      head.ell(0, 19.5, 0.5, 6, 5, 5, 0xf4f6ff); head.paint((x, y, z) => (z >= 3 ? 0xffffff : null));
      for (const s of [-1, 1]) {
        for (let x = -4; x <= -2; x++) for (let y = 19; y <= 21; y++) head.set(M(x, s), y, 5, (x === -3 && y === 20) ? 0x302010 : 0xffd56a, (x === -3 && y === 20) ? 0 : 1);
        for (let y = 23; y <= 25; y++) head.set(M(-5, s), y, 0, 0x9fffd0, 0.6);
        const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 6, 14, 0], anim: { type: 'wing', side: s, amp: 0.25, speed: 2 } });
        for (let x = -16; x <= -6; x++) for (let y = 3; y <= 14; y++) { if (y < 3 + (x + 16) * 0.6) continue; const t = (-x - 6) / 10; const c = t < 0.35 ? 0xf0f4ff : t < 0.65 ? 0x9fffd0 : t < 0.85 ? 0x7dd8ff : 0xb58cff; w.set(M(x, s), y, (x + 16) % 3 === 0 ? -1 : 0, c, t > 0.35 ? 0.55 : 0); }
      }
      head.set(-1, 17, 6, 0xe0b050).set(0, 17, 6, 0xe0b050).set(-1, 18, 6, 0xe0b050).set(0, 18, 6, 0xe0b050);
      const t = m.part('tail', { parent: 'body', pivot: [0, 3, -5] }); t.box(-3, 2, -7, 2, 4, -5, 0xd8e0f8);
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'footL' : 'footR', { parent: 'body', pivot: [s * 2.5, 1, 1], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.3 } }); f.box(Math.min(M(-4, s), M(-2, s)), 0, 0, Math.max(M(-4, s), M(-2, s)), 1, 3, 0xd8b060); }
    },
  },
  {
    id: 'twinklefir', name: 'Twinklefir', types: ['bloom', 'lumen'], rarity: 2, base: { hp: 60, atk: 54, def: 64, spd: 44 }, catchRate: 0.5, ability: 'bramble_coat', xmasOnly: true, noHat: true,
    moves: [['thorn_lash', 1], ['prism_ray', 1], ['mend_glow', 8], ['pollen_storm', 15]], temperament: 'curious', habitat: 'land', size: 1.0, speed: 1.0, hop: true,
    spawn: [], xspawn: [[BI.FOREST, 26], [BI.CHERRY, 30], [BI.MEADOW, 14]], time: 'any', group: [1, 2],
    cry: { base: 720, mod: 3.0, len: 0.4, shape: 'chime' },
    desc: 'A little fir that wandered off from the holiday grove. Its ornaments twinkle brighter the happier it feels. Holiday special.',
    build(m) {
      const greens = [0x2f7a46, 0x3f9a55, 0x24603a, 0x358a4c], orn = [0xff3a4a, 0xffd24a, 0x4ad0ff, 0xff8ae0];
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'breathe' } });
      for (let y = 2; y <= 13; y++) { const tier = (y - 2) % 4; const r = (14 - y) * 0.4 + (3 - tier) * 0.34; for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) if ((x + 0.5) ** 2 + (z + 0.5) ** 2 <= r * r) body.set(x, y, z, greens[Math.floor(hsh(x, y, z) * 4)]); }
      body.paint((x, y, z) => (body.surface(x, y, z) && y > 2 && y < 13 && hsh(x, y, z, 9) < 0.11 ? [orn[Math.floor(hsh(x, y, z, 4) * 4)], 1] : null));
      eyes(m, 'body', body, [[-2, 7, 2], [-2, 8, 2]], 0x1a1a24, 0xffffff);
      body.set(-1, 6, 3, 0x1a1a24).set(0, 6, 3, 0x1a1a24);
      const st = m.part('star', { parent: 'body', pivot: [0, 14.5, 0], anim: { type: 'spin', speed: 1.4 } });
      for (const [x, y, z] of [[-1, 14, 0], [0, 14, 0], [-1, 15, 0], [0, 15, 0], [-2, 15, 0], [1, 15, 0], [-1, 16, 0], [0, 16, 0], [-1, 15, -1], [-1, 15, 1]]) st.set(x, y, z, 0xffd24a, 1.2);
      for (const [n, x, ph] of [['legL', -2, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2, 0], anim: { type: 'leg', phase: ph, amp: 0.5 } }); l.box(x, 0, -1, x, 1, 0, 0x6b4a2b); }
    },
  },
  {
    id: 'giftling', name: 'Giftling', types: ['neutral'], rarity: 2, base: { hp: 58, atk: 60, def: 60, spd: 58 }, catchRate: 0.48, ability: 'lucky_star', xmasOnly: true, noHat: true,
    moves: [['pounce', 1], ['headbonk', 1], ['brace', 8], ['prism_ray', 14]], temperament: 'shy', habitat: 'land', size: 0.9, speed: 1.8, hop: true,
    spawn: [], xspawn: [[BI.CHERRY, 30], [BI.MEADOW, 16], [BI.FOREST, 8]], time: 'any', group: [1, 2],
    cry: { base: 620, mod: 2.0, len: 0.25, shape: 'pop' },
    desc: 'A present that hops away when you try to open it. Nobody knows what is inside, not even the Giftling. Holiday special.',
    build(m) {
      const red = 0xc8202a, gold = 0xffd24a;
      const body = m.part('body', { pivot: [0, 1, 0], anim: { type: 'breathe' } });
      body.box(-4, 1, -4, 3, 8, 3, red); body.paint((x, y, z) => (x === -1 || x === 0 || z === -1 || z === 0 ? [gold, 0.35] : null));
      eyes(m, 'body', body, [[-3, 5, 3], [-3, 6, 3]], 0x1a1a24, 0xffffff);
      body.set(-2, 4, 3, 0x7a1018).set(1, 4, 3, 0x7a1018);
      const lid = m.part('lid', { parent: 'body', pivot: [0, 9, -4.5], anim: { type: 'lid' } });
      lid.box(-5, 9, -5, 4, 10, 4, 0xa81820); lid.paint((x, y, z) => (x === -1 || x === 0 || z === -1 || z === 0 ? [gold, 0.35] : null));
      for (const [x, y, z] of [[-3, 11, 0], [-2, 12, 0], [-2, 11, 0], [1, 11, 0], [2, 12, 0], [1, 11, -1], [-2, 11, -1], [-1, 11, 0], [0, 11, 0]]) lid.set(x, y, z, gold, 0.5);
      for (const [n, x, z, ph] of [['legFL', -4, 2, 0], ['legFR', 3, 2, Math.PI], ['legBL', -4, -4, Math.PI], ['legBR', 3, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 1, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.5 } }); l.box(x, 0, z, x, 0, z + 1, 0x7a1018); }
    },
  },
  {
    id: 'jinglehoof', name: 'Jinglehoof', types: ['frost', 'gale'], rarity: 2, base: { hp: 64, atk: 62, def: 56, spd: 70 }, catchRate: 0.45, ability: 'swift_wings', xmasOnly: true, noHat: true,
    moves: [['pounce', 1], ['wind_slice', 1], ['rime_breath', 6], ['tailwind', 10], ['tempest_spin', 16]], temperament: 'shy', habitat: 'land', size: 1.1, speed: 2.1,
    spawn: [], xspawn: [[BI.FOREST, 22], [BI.MEADOW, 16], [BI.TUNDRA, 26]], time: 'any', group: [2, 4],
    cry: { base: 240, mod: 1.6, len: 0.5, shape: 'call' },
    desc: 'A reindeer Voxling whose antlers chime like little bells. Herds trot through the snowy woods at dusk, and on very cold nights they seem to bound a little too high. Holiday special.',
    build(m) {
      const fur = 0x8a5a34, furD = 0x5e3c22, belly = 0xe6d4b8, ant = 0xdcc8a0, antD = 0xb8a070, dark = 0x1e1510;
      const body = m.part('body', { pivot: [0, 10, 0], anim: { type: 'breathe' } });
      body.ell(0, 11, 0, 4.1, 3.5, 7.0, fur);
      body.paint((x, y, z) => (y < 9 ? belly : z < -5 && y > 10 ? 0xf4eee2 : (hsh(x, y, z, 2) < 0.06 ? furD : null)));
      const head = m.part('head', { parent: 'body', pivot: [0, 13, 6], anim: { type: 'head' } });
      head.box(-2, 12, 5, 1, 16, 8, fur); head.box(-3, 16, 7, 2, 19, 11, fur); head.box(-2, 16, 12, 1, 18, 13, furD);
      head.set(-1, 17, 13, dark).set(0, 17, 13, dark);
      head.box(-3, 12, 5, 2, 13, 8, 0xc8202a); head.set(-1, 11, 8, 0xffd24a, 0.9).set(0, 11, 8, 0xffd24a, 0.9).set(-1, 10, 8, 0xffe58a, 0.9).set(0, 10, 8, 0xffe58a, 0.9);
      head.box(-4, 18, 8, -4, 19, 9, furD); head.box(3, 18, 8, 3, 19, 9, furD);
      eyes(m, 'head', head, [[-3, 18, 10], [-3, 18, 11]], dark, 0xffffff);
      for (const s of [-1, 1]) {
        const a = m.part(s < 0 ? 'antlerL' : 'antlerR', { parent: 'head', pivot: [s * 1.5, 19.5, 9], anim: { type: 'sway' } });
        for (const [x, y, z, t] of [[-2, 20, 9, 0], [-2, 21, 9, 0], [-3, 22, 9, 0], [-3, 23, 8, 0], [-4, 24, 8, 0], [-4, 25, 7, 1], [-3, 22, 10, 0], [-3, 23, 11, 1], [-5, 24, 9, 0], [-6, 25, 9, 1], [-4, 25, 8, 0], [-5, 26, 8, 1], [-2, 21, 8, 1]]) a.set(M(x, s), y, z, t ? antD : ant);
      }
      for (const [n, x, z, ph] of [['legFL', -3, 4, 0], ['legFR', 1, 4, Math.PI], ['legBL', -3, -5, Math.PI], ['legBR', 1, -5, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 9, z + 1], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 1, z, x + 1, 9, z + 1, furD); l.box(x, 0, z, x + 1, 0, z + 1, 0x2a1e14);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 12, -7], anim: { type: 'tail', amp: 0.5, speed: 6 } }); t.box(-1, 11, -9, 0, 13, -7, 0xffffff);
    },
  },
  {
    id: 'waddlefrost', name: 'Waddlefrost', types: ['tide', 'frost'], rarity: 1, base: { hp: 66, atk: 54, def: 58, spd: 42 }, catchRate: 0.62, ability: 'frost_touch', xmasOnly: true, noHat: true,
    moves: [['pounce', 1], ['spout_shot', 1], ['rime_breath', 6], ['brace', 9], ['riptide_slam', 14], ['hailshard', 18]], temperament: 'curious', habitat: 'land', size: 0.9, speed: 1.1,
    spawn: [], xspawn: [[BI.BEACH, 45], [BI.TUNDRA, 18], [BI.SNOWPEAK, 12], [BI.MEADOW, 6]], time: 'any', group: [2, 5],
    cry: { base: 430, mod: 2.4, len: 0.16, shape: 'quack' },
    desc: 'A plump penguin Voxling that toboggans across frozen lakes on its belly. Colonies huddle together and squabble over the warmest spot. Holiday special.',
    build(m) {
      const blk = 0x1e2430, blkL = 0x2e3646, wh = 0xf6f8fc, beak = 0xffa030, scarf = 0xd8202a;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'wobble' } });
      body.ell(0, 6, 0, 3.9, 5.4, 3.4, blk);
      body.paint((x, y, z) => (z >= 1 && Math.abs(x + 0.5) < 3 && y < 10 ? wh : (hsh(x, y, z, 3) < 0.06 ? blkL : null)));
      body.box(-4, 10, -3, 3, 10, 3, scarf); body.box(1, 6, -4, 2, 9, -4, scarf);
      const head = m.part('head', { parent: 'body', pivot: [0, 11, 0], anim: { type: 'head' } });
      head.ell(0, 13, 0.5, 3.2, 2.9, 3.0, blk);
      head.paint((x, y, z) => (z >= 2 && y <= 13 && Math.abs(x + 0.5) < 2.4 ? wh : null));
      head.box(-1, 12, 3, 0, 13, 5, beak);
      eyes(m, 'head', head, [[-2, 14, 3]], 0x10141c, 0xffffff);
      for (const s of [-1, 1]) {
        const w = m.part(s < 0 ? 'flipL' : 'flipR', { parent: 'body', pivot: [s * 3.8, 9, 0], anim: { type: 'wing', side: s, speed: 5, amp: 0.25 } });
        w.box(Math.min(M(-5, s), M(-4, s)), 3, -1, Math.max(M(-5, s), M(-4, s)), 9, 1, blk);
      }
      for (const [n, x, ph] of [['legL', -3, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 1, 0.5], anim: { type: 'leg', phase: ph, amp: 0.35 } }); l.box(x, 0, -1, x + 1, 0, 2, beak); }
    },
  },
  {
    id: 'sparkit', name: 'Sparkit', types: ['volt'], rarity: 1, base: { hp: 50, atk: 58, def: 44, spd: 72 }, catchRate: 0.6, ability: 'quick_paws',
    moves: [['pounce', 1], ['coil_zap', 1], ['quick_dash', 6], ['charge_up', 10], ['spark_fang', 15]], temperament: 'shy', habitat: 'land', size: 0.95, speed: 2.3,
    spawn: [[BI.MEADOW, 22], [BI.DESERT, 18], [BI.MOUNTAIN, 14], [BI.AUTUMN, 10]], xspawn: [[BI.MEADOW, 12], [BI.MOUNTAIN, 10]], time: 'day', group: [1, 2],
    cry: { base: 760, mod: 4.0, len: 0.2, shape: 'chirp' },
    desc: 'A quick little fox that charges its tail by racing through dry grass. When it is happy, the zigzag on its back crackles.',
    build(m) {
      const fur = 0x3f6fa0, furD = 0x2c5078, belly = 0xe8eef6, stripe = 0xffd23a, tip = 0x7ff6ff;
      const body = m.part('body', { pivot: [0, 6, 0], anim: { type: 'breathe' } });
      body.ell(0, 6, -0.5, 3.6, 3.1, 6.0, fur);
      body.paint((x, y) => (y < 5 ? belly : null));
      body.paint((x, y, z) => { const zz = ((z % 4) + 4) % 4; const cx = zz < 2 ? 0.6 : -0.6; return y >= 8 && body.surface(x, y, z) && Math.abs(x + 0.5 - cx) < 1 ? [stripe, 0.55] : null; });
      const head = m.part('head', { parent: 'body', pivot: [0, 8, 5], anim: { type: 'head' } });
      head.ell(0, 9, 7, 3.2, 2.9, 3.0, fur);
      head.box(-1, 7, 9, 0, 8, 11, belly); head.set(-1, 8, 11, 0x161c26).set(0, 8, 11, 0x161c26);
      head.box(-4, 7, 6, -3, 8, 8, belly); head.box(2, 7, 6, 3, 8, 8, belly);
      eyesFront(m, 'head', head, -2, [9, 10], 0x142033, 0xffffff);
      for (const s of [-1, 1]) {
        const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2, 11.5, 7], anim: { type: 'ear', amp: 0.2 } });
        for (const [x, y, z] of [[-3, 11, 6], [-2, 11, 6], [-3, 11, 7], [-2, 11, 7], [-3, 12, 6], [-2, 12, 6], [-3, 12, 7], [-2, 12, 7], [-3, 13, 6], [-2, 13, 6], [-2, 13, 7]]) e.set(M(x, s), y, z, z === 7 && y > 11 ? 0x23324e : fur);
        e.set(M(-2, s), 14, 6, tip, 1);
      }
      for (const [n, x, z, ph] of [['legFL', -3, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 1, -4, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 1, 3.5, z + 1], anim: { type: 'leg', phase: ph, amp: 0.75 } }); l.box(x, 0, z, x + 1, 3, z + 1, furD); l.box(x, 0, z + 1, x + 1, 0, z + 1, belly);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 7, -6], anim: { type: 'tail', amp: 0.5, speed: 5 } });
      t.ell(0, 8, -8.5, 1.7, 1.7, 2.4, fur); t.ell(0, 10.2, -11, 1.9, 2.1, 1.9, stripe, 0.75); t.set(-1, 11, -11, tip, 1).set(0, 11, -12, tip, 1);
    },
  },
  {
    id: 'thornhog', name: 'Thornhog', types: ['bloom'], rarity: 1, base: { hp: 58, atk: 54, def: 66, spd: 40 }, catchRate: 0.62, ability: 'bramble_coat',
    moves: [['pounce', 1], ['thorn_lash', 1], ['brace', 7], ['rootbind', 11], ['seed_bomb', 16]], temperament: 'shy', habitat: 'land', size: 0.9, speed: 1.4,
    spawn: [[BI.FOREST, 22], [BI.AUTUMN, 20], [BI.CHERRY, 10], [BI.MEADOW, 6]], xspawn: [[BI.FOREST, 14]], time: 'any', group: [1, 2],
    cry: { base: 520, mod: 2.2, len: 0.18, shape: 'squeak' },
    desc: 'A round little forager whose quills are really leaves. Wild berries grow between them, and it shares them with friends.',
    build(m) {
      const q = [0x4f8a3a, 0x5f9e44, 0x3f7a30], tan = 0xd8aa78, tanD = 0xb08458;
      const body = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, 0, 4.4, 3.8, 5.0, q[0]);
      body.paint((x, y, z) => (y < 3 || (z >= 3 && y < 6) ? tan : q[Math.floor(hsh(x, y, z, 2) * 3)]));
      spikes(body, 0, 4, -0.5, (x, y, z) => y >= 5 && z < 4, 2, 0x4a8236, 0x8ac860, 0, 3);
      body.paint((x, y, z) => (y >= 6 && z < 4 && body.surface(x, y, z) && hsh(x, y, z, 7) < 0.05 ? [0xff5a7a, 0.35] : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 4.5, 4], anim: { type: 'head' } });
      head.ell(0, 4.5, 6, 2.6, 2.3, 2.4, tan); head.box(-1, 3, 8, 0, 4, 9, tanD); head.set(-1, 4, 9, 0x2a1a14).set(0, 4, 9, 0x2a1a14);
      head.set(-2, 7, 5, tanD).set(1, 7, 5, tanD);
      eyesFront(m, 'head', head, -2, [5, 6], 0x1a1410, 0xffffff);
      for (const [n, x, z, ph] of [['legFL', -3, 2, 0], ['legFR', 2, 2, Math.PI], ['legBL', -3, -3, Math.PI], ['legBR', 2, -3, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 1.5, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.7 } }); l.box(x, 0, z, x, 1, z + 1, tanD);
      }
    },
  },
  {
    id: 'mudsnout', name: 'Mudsnout', types: ['stone', 'tide'], rarity: 1, base: { hp: 68, atk: 56, def: 58, spd: 36 }, catchRate: 0.66, ability: 'mud_bath',
    moves: [['pounce', 1], ['spout_shot', 1], ['brace', 6], ['shard_volley', 10], ['riptide_slam', 16]], temperament: 'calm', habitat: 'land', size: 0.95, speed: 1.1,
    spawn: [[BI.RIVER, 14], [BI.FOREST, 12], [BI.BEACH, 10], [BI.AUTUMN, 10], [BI.MEADOW, 6]], xspawn: [[BI.FOREST, 8], [BI.BEACH, 8]], time: 'any', group: [1, 3],
    cry: { base: 260, mod: 6.0, len: 0.3, shape: 'hum' },
    desc: 'It rolls in riverbank mud until it is caked in a cool, crunchy shell. Splashing it with water makes it squeal with joy.',
    build(m) {
      const pink = 0xd8a090, pinkD = 0xb87e70, snout = 0xf0b4a4, mud = [0x6a4a30, 0x7a5a3a, 0x5a3e28];
      const body = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
      body.ell(0, 5.5, 0, 4.2, 3.8, 5.6, pink);
      body.paint((x, y, z) => (Math.sin(x * 0.9 + z * 0.3) + Math.cos(z * 0.8 + y * 0.5) > 0.85 || y < 3 ? mud[Math.floor(hsh(x, y, z, 4) * 3)] : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 6, 5], anim: { type: 'head' } });
      head.ell(0, 6.5, 6.8, 3.2, 3.0, 2.6, pink);
      head.box(-2, 5, 8, 1, 7, 9, snout); head.set(-1, 6, 9, 0x6a2e2e).set(0, 6, 9, 0x6a2e2e);
      head.paint((x, y, z) => (y < 5 && hsh(x, y, z, 6) < 0.5 ? mud[0] : null));
      eyesFront(m, 'head', head, -2, [8, 9], 0x1e1414, 0xffffff);
      for (const s of [-1, 1]) { const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2.5, 9, 6.5], anim: { type: 'ear', amp: 0.25 } }); for (const [x, y, z] of [[-3, 9, 6], [-3, 9, 7], [-4, 9, 7], [-4, 8, 8], [-3, 10, 6]]) e.set(M(x, s), y, z, pinkD); }
      for (const [n, x, z, ph] of [['legFL', -3, 2, 0], ['legFR', 2, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 2, -4, 0]]) {
        const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2.5, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 1, z, x, 2, z + 1, pinkD); l.box(x, 0, z, x, 0, z + 1, 0x3a2a22);
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 6.5, -5.5], anim: { type: 'tail', amp: 0.6, speed: 9 } });
      for (const [x, y, z] of [[-1, 6, -6], [-1, 7, -6], [-1, 7, -7], [0, 7, -7], [0, 6, -7]]) t.set(x, y, z, pinkD);
    },
  },
  {
    id: 'glimmerfly', name: 'Glimmerfly', types: ['lumen', 'bloom'], rarity: 2, base: { hp: 46, atk: 58, def: 44, spd: 74 }, catchRate: 0.5, ability: 'glow_aura',
    moves: [['prism_ray', 1], ['wind_slice', 1], ['mend_glow', 8], ['pollen_storm', 14], ['sparkle_burst', 18]], temperament: 'curious', habitat: 'air', size: 0.85, speed: 1.5, hover: 2.0,
    spawn: [[BI.MEADOW, 14], [BI.CHERRY, 18], [BI.FOREST, 6]], xspawn: [[BI.CHERRY, 10]], time: 'day', group: [1, 3],
    cry: { base: 1100, mod: 3.0, len: 0.35, shape: 'chime' },
    desc: 'Its wings soak up sunlight all day and glow softly at dusk. Flowers seem to bloom wherever a Glimmerfly has rested.',
    build(m) {
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      body.box(-1, -1, -4, 0, 0, 2, 0x3a2a5a); body.paint((x, y, z) => (z % 2 === 0 ? 0x4a3a72 : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 0, 3], anim: { type: 'head' } });
      head.ell(0, 0, 4.2, 1.9, 1.8, 1.7, 0x4a3a6a);
      for (const s of [-1, 1]) { head.set(M(-2, s), 0, 4, 0x8ff8ff, 0.8); head.set(M(-2, s), 1, 4, 0xffffff, 0.8);
        const a = m.part(s < 0 ? 'antL' : 'antR', { parent: 'head', pivot: [s * 0.5, 1.5, 5], anim: { type: 'ear', amp: 0.3 } });
        for (const [x, y, z] of [[-1, 2, 5], [-1, 3, 6], [-2, 4, 6], [-2, 5, 7]]) a.set(M(x, s), y, z, 0x2a2040); a.set(M(-2, s), 6, 7, 0xffd24a, 1);
        const pal = (e) => (e < 0.3 ? 0xff9ae0 : e < 0.62 ? 0xffd86a : e < 0.85 ? 0x7ae8ff : 0x5a4ab8);
        const wf = m.part(s < 0 ? 'wingFL' : 'wingFR', { parent: 'body', pivot: [s * 1, 0, 1], anim: { type: 'wing', side: s, amp: 0.85, speed: 9 } });
        for (let x = -13; x <= -1; x++) for (let z = -2; z <= 8; z++) { const e = ((x + 7) / 6.2) ** 2 + ((z - 3) / 5.2) ** 2; if (e > 1) continue; const spot = ((x + 7) ** 2 + (z - 4) ** 2) < 2.2; wf.set(M(x, s), 0, z, spot ? 0xffffff : pal(e), spot ? 1 : e < 0.85 ? 0.35 : 0); }
        const wb = m.part(s < 0 ? 'wingBL' : 'wingBR', { parent: 'body', pivot: [s * 1, -0.5, -2], anim: { type: 'wing', side: s, amp: 0.7, speed: 9, phase: 0.5 } });
        for (let x = -10; x <= -1; x++) for (let z = -10; z <= -1; z++) { const e = ((x + 5) / 4.6) ** 2 + ((z + 5) / 4.4) ** 2; if (e > 1) continue; wb.set(M(x, s), -1, z, pal(e), e < 0.85 ? 0.3 : 0); }
      }
    },
  },
  // ---------------------------------------------------------------- Runeheim Voxlings
  {
    id: 'pufflet', name: 'Pufflet', types: ['gale', 'frost'], rarity: 1, base: { hp: 50, atk: 52, def: 46, spd: 66 }, catchRate: 0.68, ability: 'swift_wings', norseOnly: true,
    moves: [['pounce', 1], ['gust_wing', 1], ['rime_breath', 6], ['quick_dash', 10], ['ice_fang', 15]], temperament: 'curious', habitat: 'land', size: 0.85, speed: 1.5, hop: true,
    spawn: [], nspawn: [[BI.BEACH, 40], [BI.RIVER, 22], [BI.MEADOW, 10], [BI.TUNDRA, 12]], time: 'any', group: [1, 3],
    cry: { base: 900, mod: 6.0, len: 0.16, shape: 'chirp' },
    desc: 'A round little seabird that waddles along the fjords. It can carry six tiny fish in its stripy beak at once.',
    build(m) {
      const blk = 0x23262e, wht = 0xf4f2ec, beakR = 0xff5a2a, beakY = 0xffc23a, beakG = 0x9aa0aa, feet = 0xff8a2a, dark = 0x14161a;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, 0, 3.8, 4.2, 3.6, blk);
      body.paint((x, y, z) => (z >= 1 && y <= 7 && Math.abs(x + 0.5) < 3.1 ? wht : null));
      body.box(-1, 3, -5, 0, 4, -4, blk);
      const head = m.part('head', { parent: 'body', pivot: [0, 8, 1], anim: { type: 'head' } });
      head.ell(0, 10.5, 1.2, 3.3, 3, 3.1, blk);
      head.paint((x, y, z) => (z >= 2 && y <= 11 && Math.abs(x + 0.5) >= 1 ? wht : null));
      head.box(-1, 9, 4, 0, 11, 5, beakR); head.box(-1, 9, 6, 0, 10, 6, beakR); head.set(-1, 11, 4, beakY).set(0, 11, 4, beakY); head.set(-1, 9, 4, beakG).set(0, 9, 4, beakG); head.set(-1, 10, 6, beakY).set(0, 10, 6, beakY);
      eyesFront(m, 'head', head, -2, [11, 12], dark, 0xffffff);
      for (const s of [-1, 1]) {
        const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 3.5, 7.5, 0], anim: { type: 'wing', side: s, amp: 0.45, speed: 7 } });
        for (let y = 3; y <= 7; y++) for (let z = -2; z <= 1; z++) if (!(y === 3 && z === 1)) w.set(M(-4, s), y, z, blk);
        const l = m.part(s < 0 ? 'legL' : 'legR', { parent: 'body', pivot: [s < 0 ? -1.5 : 1.5, 1.5, 0.5], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.5 } });
        l.box(M(-2, s), 0, 0, M(-2, s), 1, 0, feet); l.box(Math.min(M(-3, s), M(-1, s)), 0, 1, Math.max(M(-3, s), M(-1, s)), 0, 2, feet);
      }
    },
  },
  {
    id: 'frostpup', name: 'Frostpup', types: ['frost'], rarity: 1, base: { hp: 54, atk: 60, def: 48, spd: 62 }, catchRate: 0.64, ability: 'frost_touch', norseOnly: true,
    moves: [['pounce', 1], ['rime_breath', 1], ['quick_dash', 7], ['ice_fang', 12], ['roar', 16]], temperament: 'shy', habitat: 'land', size: 0.9, speed: 1.6,
    spawn: [], nspawn: [[BI.TUNDRA, 36], [BI.FOREST, 22], [BI.SNOWPEAK, 18], [BI.MOUNTAIN, 10]], time: 'any', group: [1, 2],
    cry: { base: 620, mod: 4.0, len: 0.22, shape: 'call' },
    desc: 'A fluffy wolf pup with frosty ears. Its howl makes snowflakes dance, and its tail glows faintly blue on cold nights.',
    build(m) {
      const fur = 0xeef2f6, furD = 0xc8d4e0, ice = 0x8fd8ff, nose = 0x2a3240, dark = 0x1a2030;
      const body = m.part('body', { pivot: [0, 6, 0], anim: { type: 'breathe' } });
      body.ell(0, 6.5, -0.5, 3.2, 3.1, 5.2, fur); body.paint((x, y, z) => (y > 8 && ((x + z * 2 + 40) % 5 === 0) ? furD : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 9, 4], anim: { type: 'head' } });
      head.ell(0, 10, 5.6, 3, 2.8, 2.8, fur); head.box(-1, 8, 8, 0, 9, 10, furD); head.set(-1, 9, 10, nose).set(0, 9, 10, nose);
      eyesFront(m, 'head', head, -2, [11], dark, 0, 0, 0); head.paint((x, y, z) => (y === 11 && (x === -2 || x === 1) && z >= 6 ? [ice, 0.8] : null));
      for (const s of [-1, 1]) {
        const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 1.6, 12.5, 5], anim: { type: 'ear', amp: 0.6 } });
        for (const [x, y, z, c] of [[-3, 12, 5, fur], [-2, 12, 5, fur], [-3, 13, 5, fur], [-2, 13, 5, ice], [-3, 14, 5, fur], [-3, 12, 4, fur], [-2, 12, 4, fur]]) e.set(M(x, s), y, z, c, c === ice ? 0.4 : 0);
      }
      for (const [n, x, z, ph] of [['legFL', -3, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 1, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 4.5, z + 1], anim: { type: 'leg', phase: ph, amp: 0.7 } }); l.box(x, 0, z, x + 1, 4, z + 1, fur); l.box(x, 0, z, x + 1, 0, z + 1, furD); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 8, -5], anim: { type: 'tail', speed: 4, amp: 0.5 } });
      for (const [y, z] of [[8, -6], [9, -7], [10, -7], [11, -8], [12, -8]]) { t.set(-1, y, z, y > 10 ? ice : fur, y > 10 ? 0.6 : 0); t.set(0, y, z, y > 10 ? ice : fur, y > 10 ? 0.6 : 0); }
    },
  },
  {
    id: 'trundle', name: 'Trundle', types: ['stone', 'bloom'], rarity: 1, base: { hp: 66, atk: 54, def: 70, spd: 34 }, catchRate: 0.62, ability: 'thick_moss', norseOnly: true,
    moves: [['headbonk', 1], ['rock_roll', 1], ['brace', 6], ['seed_bomb', 12], ['boulder_drop', 17]], temperament: 'calm', habitat: 'land', size: 1.0, speed: 1.0,
    spawn: [], nspawn: [[BI.MOUNTAIN, 34], [BI.DESERT, 26], [BI.MEADOW, 14], [BI.FOREST, 8]], time: 'any', group: [1, 2],
    cry: { base: 160, mod: 1.2, len: 0.4, shape: 'hum' },
    desc: 'It looks like a mossy boulder until it opens its sleepy eyes. Vikings say a Trundle that sits by your door brings good luck.',
    build(m) {
      const rock = [0x8a8a8e, 0x7a7a80, 0x9a9a9e, 0x6e6e74], moss = [0x5f9e3c, 0x6fae45, 0x4f8a32], dark = 0x1e1a18, tusk = 0xf2ead8;
      const body = m.part('body', { pivot: [0, 6, 0], anim: { type: 'wobble' } });
      body.ell(0, 6.5, 0, 5.2, 5, 5, rock[0]);
      body.paint((x, y, z) => { const h = hsh(x, y, z, 4); if (y >= 9 && (y >= 10 || h < 0.6)) return moss[Math.floor(h * 3)]; return rock[Math.floor(h * 4)]; });
      for (const [x, z] of [[-2, -1], [1, 1], [-1, 2]]) { const y = topY(body, x, z); if (y !== null) body.set(x, y + 1, z, x === 1 ? 0xffd24a : 0xff8ad0, 0.2); }
      for (const [x, y] of [[-3, 7], [-2, 7], [1, 7], [2, 7]]) { const z = frontZ(body, x, y); if (z !== null) body.set(x, y, z, x === -2 || x === 1 ? 0xffffff : dark, 0); }
      for (const x of [-2, -1, 0, 1]) { const z = frontZ(body, x, 4); if (z !== null) body.set(x, 4, z, dark); }
      for (const x of [-3, 2]) { const z = frontZ(body, x, 4); if (z !== null) { body.set(x, 4, z + 1, tusk); body.set(x, 5, z + 1, tusk); } }
      for (const [n, x, z, ph] of [['legFL', -4, 2, 0], ['legFR', 2, 2, Math.PI], ['legBL', -4, -4, Math.PI], ['legBR', 2, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 2, z + 1], anim: { type: 'leg', phase: ph, amp: 0.5 } }); l.box(x, 0, z, x + 2, 2, z + 2, rock[3]); }
    },
  },
  {
    id: 'runebug', name: 'Runebug', types: ['lumen', 'stone'], rarity: 2, base: { hp: 48, atk: 50, def: 62, spd: 52 }, catchRate: 0.56, ability: 'glow_aura', norseOnly: true,
    moves: [['pounce', 1], ['prism_ray', 1], ['shard_volley', 8], ['mend_glow', 10], ['sparkle_burst', 14]], temperament: 'curious', habitat: 'land', size: 0.8, speed: 1.3,
    spawn: [], nspawn: [[BI.CHERRY, 40], [BI.AUTUMN, 26], [BI.FOREST, 14], [BI.MEADOW, 6]], time: 'any', group: [1, 3],
    cry: { base: 1500, mod: 12, len: 0.12, shape: 'chime' },
    desc: 'The glowing marks on its shell match the carvings on the old rune stones. Nobody knows which came first.',
    build(m) {
      const shell = 0x1e4a5a, shellD = 0x163a48, glow = 0x6af6ff, legC = 0x1a2228, eye = 0xfff0a0;
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'breathe' } });
      body.ell(0, 4, -0.5, 3.6, 2.6, 4.6, shell);
      body.paint((x, y, z) => { if (y < 3) return shellD; if (x === -1 || x === 0) return y >= 5 ? shellD : null; return null; });
      // glowing rune marks on the shell: a diamond and two little lines on each side
      for (const s of [-1, 1]) for (const [x, z] of [[-3, 1], [-2, 2], [-3, -1], [-2, -2], [-2, 0], [-3, -3], [-2, -4]]) { const X = M(x, s); const y = topY(body, X, z); if (y !== null) body.set(X, y, z, glow, 0.95); }
      const head = m.part('head', { parent: 'body', pivot: [0, 3.5, 4], anim: { type: 'head' } });
      head.ell(0, 3.6, 5.2, 2, 1.6, 1.6, legC); eyesFront(m, 'head', head, -2, [4], eye, 0, 0.9);
      for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'antL' : 'antR', { parent: 'head', pivot: [s, 5, 6], anim: { type: 'ear', amp: 0.8 } }); for (const [x, y, z] of [[-1, 5, 6], [-2, 6, 7], [-2, 7, 8]]) a.set(M(x, s), y, z, legC); a.set(M(-3, s), 8, 8, glow, 0.9); }
      for (const [n, x, z, ph] of [['legFL', -4, 2, 0], ['legFR', 3, 2, Math.PI], ['legML', -4, -1, Math.PI], ['legMR', 3, -1, 0], ['legBL', -4, -4, 0], ['legBR', 3, -4, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.set(x, 1, z, legC).set(x + (x < 0 ? -1 : 1), 0, z, legC); }
    },
  },
  // ---------------------------------------------------------------- Lava Kingdom Voxlings
  {
    id: 'cinderbat', name: 'Cinderbat', types: ['ember', 'shade'], rarity: 1, base: { hp: 48, atk: 60, def: 42, spd: 74 }, catchRate: 0.6, ability: 'night_veil', lavaOnly: true,
    moves: [['gloom_pulse', 1], ['cinder_spit', 1], ['quick_dash', 6], ['flame_wheel', 12], ['shadow_bite', 17]], temperament: 'curious', habitat: 'air', size: 0.85, speed: 1.9, hover: 2.4,
    spawn: [], lspawn: [[BI.AUTUMN, 22], [BI.MOUNTAIN, 14], [BI.MEADOW, 10], [BI.SNOWPEAK, 12]], time: 'any', group: [1, 3],
    cry: { base: 1300, mod: 9.0, len: 0.14, shape: 'squeak' },
    desc: 'It roosts in warm volcanic caves and flutters out at dusk. The glowing veins in its wings get brighter when it is excited.',
    build(m) {
      const fur = 0x3a3238, mem = 0xd8541a, memL = 0xff9a3a, bone = 0x2a242a;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      body.ell(0, 0, 0, 2.8, 2.8, 3.2, fur); body.paint((x, y, z) => (z >= 1 && y < 1 ? 0x4e444e : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 1.5, 2.5], anim: { type: 'head' } });
      head.ell(0, 2.2, 3.2, 2.4, 2.2, 2.2, fur);
      eyesFront(m, 'head', head, -2, [3], 0xffd040, 0, 1);
      const fz = frontZ(head, -1, 1); if (fz !== null) head.set(-1, 1, fz + 1, 0xffffff).set(0, 1, fz + 1, 0xffffff);
      for (const s of [-1, 1]) {
        for (const [x, y, z, c] of [[-2, 4, 3, fur], [-2, 5, 3, fur], [-2, 6, 3, fur], [-3, 4, 3, fur], [-3, 5, 3, fur], [-2, 5, 4, mem], [-2, 4, 4, mem]]) head.set(M(x, s), y, z, c, c === mem ? 0.4 : 0);
        const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 2.5, 0.5, 0], anim: { type: 'wing', side: s, amp: 0.9, speed: 10 } });
        for (let x = -14; x <= -3; x++) for (let z = -4; z <= 4; z++) {
          const top = Math.round(4 - Math.abs(x + 9) * 0.25); const scallop = ((((-x) % 4) + 4) % 4) < 2 ? -3 : -4;
          if (z > top || z < scallop + (x < -12 ? 2 : 0)) continue;
          const boneLine = x === -6 || x === -10 || x === -13 || z === top;
          w.set(M(x, s), 0, z, boneLine ? bone : ((x + z * 3 + 40) % 7 === 0 ? memL : mem), boneLine ? 0 : (x + z * 3 + 40) % 7 === 0 ? 0.9 : 0.25);
        }
      }
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'footL' : 'footR', { parent: 'body', pivot: [s * 1, -2, -1], anim: { type: 'dangle', phase: s } }); f.set(M(-1, s), -3, -1, bone).set(M(-1, s), -4, -1, bone); }
    },
  },
  {
    id: 'magmallow', name: 'Magmallow', types: ['ember', 'stone'], rarity: 1, base: { hp: 64, atk: 52, def: 62, spd: 38 }, catchRate: 0.66, ability: 'hot_coals', lavaOnly: true, lavaWalker: true,
    moves: [['pounce', 1], ['cinder_spit', 1], ['brace', 6], ['rock_roll', 12], ['flame_wheel', 16]], temperament: 'calm', habitat: 'land', size: 0.85, speed: 1.2, hop: true,
    spawn: [], lspawn: [[BI.MEADOW, 28], [BI.DESERT, 22], [BI.SNOWPEAK, 14], [BI.MOUNTAIN, 10]], time: 'any', group: [1, 3],
    cry: { base: 380, mod: 2.0, len: 0.3, shape: 'pop' },
    desc: 'A squishy blob that toasts itself on warm rocks until its outside goes golden and crunchy. It smells a bit like a campfire treat.',
    build(m) {
      const cream = 0xf4ead8, toast = [0xe0b070, 0xc8904a, 0xa86a30], lava = [0xff6a1a, 0xff9a2a, 0xffc040];
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      for (let y = 1; y <= 9; y++) { const r = y === 1 || y === 9 ? 3.6 : 4.3; for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) if ((x + 0.5) ** 2 + (z + 0.5) ** 2 <= r * r) body.set(x, y, z, cream); }
      body.paint((x, y, z) => { if (!body.surface(x, y, z)) return null; const n = Math.sin(x * 0.9 + z * 0.4) + Math.cos(z * 0.8 - x * 0.3 + y * 0.6); if (y >= 6 && n > 0.2) return toast[Math.floor(hsh(x, y, z, 3) * 3)]; if (y <= 2 && hsh(x, y, z, 5) < 0.45) return [lava[Math.floor(hsh(x, y, z, 6) * 3)], 1]; return null; });
      // big friendly face: 2x2 eyes with a shine, a smile and rosy cheeks
      for (const [x, y, c] of [[-3, 5, 0x1e140f], [-2, 5, 0x1e140f], [-3, 6, 0x1e140f], [-2, 6, 0xffffff], [1, 5, 0x1e140f], [2, 5, 0x1e140f], [1, 6, 0xffffff], [2, 6, 0x1e140f],
        [-1, 3, 0x7a2a1a], [0, 3, 0x7a2a1a], [-2, 4, 0x7a2a1a], [1, 4, 0x7a2a1a], [-4, 4, 0xff9a9a], [3, 4, 0xff9a9a]]) { const z = frontZ(body, x, y); if (z !== null) body.set(x, y, z, c); }
      for (const [n, x, ph] of [['legL', -3, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 1, 0], anim: { type: 'leg', phase: ph, amp: 0.4 } }); l.box(x, 0, -1, x + 1, 0, 1, 0x5a3a24); }
    },
  },
  {
    id: 'obsidillo', name: 'Obsidillo', types: ['stone', 'shade'], rarity: 2, base: { hp: 60, atk: 58, def: 74, spd: 44 }, catchRate: 0.5, ability: 'crystal_hide', lavaOnly: true, lavaWalker: true,
    moves: [['pounce', 1], ['shard_volley', 1], ['brace', 7], ['shadow_bite', 12], ['rock_roll', 16]], temperament: 'shy', habitat: 'land', size: 0.9, speed: 1.5,
    spawn: [], lspawn: [[BI.MOUNTAIN, 24], [BI.SNOWPEAK, 18], [BI.DESERT, 10]], time: 'any', group: [1, 2],
    cry: { base: 300, mod: 3.0, len: 0.25, shape: 'chirp' },
    desc: 'Its shell is made of glassy volcanic obsidian. When it is scared it rolls into a shiny black ball and bounces away.',
    build(m) {
      const ob = 0x2a2036, obL = 0x4a3a62, skin = 0xb8a0a0, skinD = 0x947a7a;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, -0.5, 3.8, 3.6, 5.4, ob);
      body.paint((x, y, z) => (y < 3 ? skin : (((z % 3) + 3) % 3 === 0 ? obL : (hsh(x, y, z, 4) < 0.05 ? [0xb07aff, 0.9] : null))));
      const head = m.part('head', { parent: 'body', pivot: [0, 4, 4.5], anim: { type: 'head' } });
      head.ell(0, 4, 6.5, 2.0, 1.8, 2.6, skin); head.box(-1, 3, 8, 0, 4, 9, skinD); head.set(-1, 4, 9, 0x2a1a1a).set(0, 4, 9, 0x2a1a1a);
      head.box(-2, 6, 5, 1, 6, 7, ob);
      eyesFront(m, 'head', head, -2, [5], 0x1a1018, 0, 0);
      for (const s of [-1, 1]) { head.set(M(-2, s), 7, 5, skin).set(M(-2, s), 8, 5, skin).set(M(-2, s), 9, 5, skinD); }
      for (const [n, x, z, ph] of [['legFL', -3, 2, 0], ['legFR', 2, 2, Math.PI], ['legBL', -3, -4, Math.PI], ['legBR', 2, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.box(x, 0, z, x, 1, z + 1, skinD); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 3, -5.5], anim: { type: 'tail', amp: 0.35, speed: 5 } }); for (let z = -6; z >= -9; z--) { const y = 3 + Math.floor((-6 - z) * 0.3); t.set(-1, y, z, z % 2 ? ob : obL).set(0, y, z, z % 2 ? ob : obL); }
    },
  },
  {
    id: 'scorchsnail', name: 'Scorchsnail', types: ['ember', 'tide'], rarity: 2, base: { hp: 66, atk: 50, def: 66, spd: 30 }, catchRate: 0.55, ability: 'mud_bath', lavaOnly: true, lavaWalker: true,
    moves: [['spout_shot', 1], ['cinder_spit', 1], ['tidal_rest', 8], ['bubble_beam', 13], ['magma_burrow', 17]], temperament: 'calm', habitat: 'land', size: 0.85, speed: 0.7,
    spawn: [], lspawn: [[BI.BEACH, 24], [BI.RIVER, 16], [BI.MEADOW, 8]], time: 'any', group: [1, 2],
    cry: { base: 200, mod: 1.0, len: 0.5, shape: 'hum' },
    desc: 'It carries a tiny volcano on its back and lounges in hot springs all day. Now and then its shell puffs out a smoke ring.',
    build(m) {
      const skin = 0x6a9a9a, skinL = 0x9ac8c0, rock = [0x5a4a44, 0x4a3c36, 0x6a5a52], lava = 0xff8a2a;
      const body = m.part('body', { pivot: [0, 1.5, 0], anim: { type: 'breathe' } });
      body.ell(0, 1.8, 1, 2.6, 1.8, 6, skin); body.paint((x, y) => (y < 1 ? skinL : null));
      body.ell(0, 3, 6, 2.2, 2.2, 2, skin);
      eyesFront(m, 'body', body, -1, [3], 0x1a2020, 0, 0);
      for (const x of [-1, 0]) { const z = frontZ(body, x, 2); if (z !== null) body.set(x, 2, z, 0x3a5a5a); }
      for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'antL' : 'antR', { parent: 'body', pivot: [s * 1, 4.5, 6.5], anim: { type: 'ear', amp: 0.3 } }); a.set(M(-1, s), 5, 7, skin).set(M(-1, s), 6, 7, skin).set(M(-2, s), 7, 8, 0x1a2020).set(M(-2, s), 8, 8, 0xffffff, 0.3); }
      const sh = m.part('shell', { parent: 'body', pivot: [0, 3.5, -1], anim: { type: 'wobble' } });
      for (let y = 3; y <= 10; y++) { const r = 4.4 - (y - 3) * 0.5; for (let x = -5; x <= 4; x++) for (let z = -6; z <= 3; z++) { const dd = Math.hypot(x + 0.5, z + 1.5); if (dd > r) continue; if (y >= 9 && dd < 1.1) continue; const spiral = Math.abs((((Math.atan2(z + 1.5, x + 0.5) + y * 0.9) % 1.6) + 1.6) % 1.6 - 0.8) < 0.18; const lv = spiral && dd > r - 1; sh.set(x, y, z, lv ? lava : rock[Math.floor(hsh(x, y, z, 2) * 3)], lv ? 0.9 : 0); } }
      sh.set(-1, 9, -2, 0xffd040, 1).set(0, 9, -2, 0xffc040, 1).set(-1, 9, -1, 0xff9a2a, 1).set(0, 9, -1, 0xffd040, 1);
    },
  },
  {
    id: 'ignaroc', name: 'Ignaroc', types: ['ember', 'gale'], rarity: 5, base: { hp: 90, atk: 96, def: 78, spd: 92 }, catchRate: 0.07, ability: 'last_stand', lavaOnly: true, lavaWalker: true, needsHero: true,
    moves: [['inferno_blast', 1], ['hurricane', 1], ['heat_haze', 1], ['solar_lance', 1]], temperament: 'bold', habitat: 'land', size: 1.9, speed: 1.0, legendary: true,
    spawn: [], lspawn: [[BI.SNOWPEAK, 4], [BI.MOUNTAIN, 1]], time: 'any', group: [1, 1],
    cry: { base: 330, mod: 1.6, len: 1.1, shape: 'call' },
    desc: 'A legendary firebird that nests in the volcano\'s crown. It only shows itself to the hero who brought peace to the Lava Kingdom.',
    build(m) {
      const red = 0xd8401a, redD = 0xa82a12, gold = 0xffc040, flame = [0xfff2a0, 0xffd040, 0xff9a2a, 0xff5a1a];
      const body = m.part('body', { pivot: [0, 8, 0], anim: { type: 'breathe' } });
      body.ell(0, 9, 0, 5.4, 7.2, 5.4, red); body.paint((x, y, z) => (z > 2 && y < 12 ? gold : (hsh(x, y, z, 3) < 0.1 ? redD : null)));
      const head = m.part('head', { parent: 'body', pivot: [0, 16, 0.5], anim: { type: 'head' } });
      head.ell(0, 18.5, 1.5, 3.8, 3.6, 3.8, red); head.box(-1, 17, 5, 0, 18, 7, gold); head.set(-1, 17, 7, 0xd89020).set(0, 17, 7, 0xd89020);
      eyesFront(m, 'head', head, -2, [19, 20], 0xffffff, 0xfff2a0, 0.6, 1);
      for (const [x, z, h] of [[-1, 0, 6], [0, 0, 6], [-1, -2, 5], [0, -2, 4], [-2, -1, 4], [1, -1, 4], [-1, 2, 3], [0, 2, 3]]) { const y0 = topY(head, x, z) ?? 21; for (let k = 1; k <= h; k++) head.set(x, y0 + k, z - Math.floor(k * 0.4), flame[Math.min(3, Math.floor((k / h) * 4))], 1); }
      for (const s of [-1, 1]) {
        const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 5, 13, 0], anim: { type: 'wing', side: s, amp: 0.3, speed: 2.4 } });
        for (let x = -18; x <= -5; x++) for (let y = 2; y <= 14; y++) { if (y < 2 + (x + 18) * 0.65) continue; const t = (-x - 5) / 13; w.set(M(x, s), y, (x + 18) % 3 === 0 ? -1 : 0, flame[Math.min(3, Math.floor((1 - t) * 3.99))], 0.35 + t * 0.6); }
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, 4, -5], anim: { type: 'tail', amp: 0.25, speed: 2 } });
      for (let k = 0; k < 12; k++) for (const x of [-2, -1, 0, 1]) { if (Math.abs(x + 0.5) > 2.2 - k * 0.12) continue; t.set(x, 4 - Math.floor(k * 0.35), -6 - k, flame[Math.min(3, Math.floor(k / 3))], 0.8); }
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'footL' : 'footR', { parent: 'body', pivot: [s * 2.5, 1, 1], anim: { type: 'leg', phase: s < 0 ? 0 : Math.PI, amp: 0.3 } }); f.box(Math.min(M(-4, s), M(-2, s)), 0, 0, Math.max(M(-4, s), M(-2, s)), 1, 3, gold); }
    },
  },  // ---------------------------------------------------------------- Sunsand Egypt Voxlings
  {
    id: 'snappadile', name: 'Snappadile', types: ['tide', 'stone'], rarity: 1, base: { hp: 62, atk: 60, def: 62, spd: 40 }, catchRate: 0.6, ability: 'mud_bath', egyptOnly: true,
    moves: [['pounce', 1], ['spout_shot', 1], ['brace', 5], ['shard_volley', 9], ['bubble_beam', 14], ['rock_roll', 18], ['body_slam', 22]], temperament: 'bold', habitat: 'amphibious', size: 1.0, speed: 1.3,
    spawn: [], espawn: [[BI.RIVER, 40], [BI.CHERRY, 26], [BI.BEACH, 8]], time: 'any', group: [1, 2],
    cry: { base: 260, mod: 3, len: 0.32, shape: 'hum' },
    desc: 'A baby crocodile with a big toothy grin. It loves sunbathing on the warm riverbanks and snaps happily at bubbles.',
    build(m) {
      const g1 = 0x4a8a3a, g2 = 0x3a6e2e, g3 = 0x5c9e46, belly = 0xd8dca0, eye = 0xffd040;
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'breathe' } });
      body.ell(0, 3.4, -0.5, 3.8, 2.4, 6.2, g1);
      body.paint((x, y, z) => { if (y < 2.5) return belly; if (y >= 4 && (x === -1 || x === 0) && ((z + 20) % 2 === 0)) return g2; return hsh(x, y, z, 4) < 0.18 ? g3 : null; });
      for (let z = -5; z <= 4; z += 2) for (const x of [-2, 1]) { const y = topY(body, x, z); if (y !== null) body.set(x, y + 1, z, g2); }
      const head = m.part('head', { parent: 'body', pivot: [0, 3.5, 5], anim: { type: 'head' } });
      head.box(-3, 2, 5, 2, 5, 8, g1); head.box(-2, 2, 9, 1, 3, 14, g1); head.box(-2, 4, 9, 1, 4, 10, g1); head.box(-2, 2, 9, 1, 2, 14, belly);
      head.set(-2, 3, 14, 0x1a2418).set(1, 3, 14, 0x1a2418); head.box(-1, 4, 11, 0, 4, 11, g3);
      for (let z = 9; z <= 14; z++) { const top = z % 2 === 0; head.set(-3, top ? 2 : 3, z, 0xffffff); head.set(2, top ? 3 : 2, z, 0xffffff); }
      head.set(-3, 3, 9, g1).set(2, 3, 9, g1);
      for (const s of [-1, 1]) { const x = M(-3, s); head.box(Math.min(x, M(-2, s)), 6, 6, Math.max(x, M(-2, s)), 7, 7, g1); head.set(x, 7, 7, eye).set(M(-2, s), 7, 7, 0x1a1420); head.set(x, 6, 8, eye, 0.1); }
      for (const [n, x, z, ph] of [['legFL', -5, 3, 0], ['legFR', 3, 3, Math.PI], ['legBL', -5, -4, Math.PI], ['legBR', 3, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 2, z + 1], anim: { type: 'leg', phase: ph, amp: 0.55 } }); l.box(x, 0, z, x + 1, 2, z + 1, g2); l.set(x + (x < 0 ? -1 : 2), 0, z + 1, g2); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 3, -6], anim: { type: 'tail', amp: 0.45, speed: 3 } });
      for (let k = 0; k < 9; k++) { const w = k < 3 ? 2 : k < 6 ? 1 : 0; for (let x = -1 - w; x <= w; x++) for (let y = 2; y <= 3 + (k < 4 ? 1 : 0); y++) t.set(x, y - Math.floor(k / 4), -7 - k, y === 2 ? belly : g1); if (k % 2 === 0) t.set(-1, 4 + (k < 4 ? 1 : 0) - Math.floor(k / 4), -7 - k, g2).set(0, 4 + (k < 4 ? 1 : 0) - Math.floor(k / 4), -7 - k, g2); }
    },
  },
  {
    id: 'fennix', name: 'Fennix', types: ['ember'], rarity: 1, base: { hp: 48, atk: 60, def: 42, spd: 74 }, catchRate: 0.6, ability: 'quick_paws', egyptOnly: true,
    moves: [['pounce', 1], ['cinder_spit', 1], ['quick_dash', 5], ['flame_wheel', 12], ['heat_haze', 16]], temperament: 'shy', habitat: 'land', size: 0.85, speed: 2.4,
    spawn: [], espawn: [[BI.DESERT, 30], [BI.TUNDRA, 22], [BI.AUTUMN, 12], [BI.MOUNTAIN, 6]], time: 'any', group: [1, 2],
    cry: { base: 980, mod: 6, len: 0.16, shape: 'squeak' },
    desc: 'A little desert fox with enormous ears. It can hear a beetle walking on the other side of a sand dune, and it keeps warm by glowing at night.',
    build(m) {
      const fur = 0xf0d6a0, furD = 0xd8b478, cream = 0xfff4e0, inner = 0xffb8a0, nose = 0x2a1a14;
      const body = m.part('body', { pivot: [0, 5, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, -0.5, 3, 2.7, 4.8, fur); body.paint((x, y) => (y < 4 ? cream : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 7, 4], anim: { type: 'head' } });
      head.ell(0, 8.2, 5.4, 3.0, 2.6, 2.7, fur); head.box(-1, 7, 7, 0, 8, 9, cream); head.set(-1, 8, 9, nose).set(0, 8, 9, nose);
      head.box(-3, 6, 5, -2, 7, 7, cream); head.box(1, 6, 5, 2, 7, 7, cream);
      eyesFront(m, 'head', head, -2, [8, 9], 0x1a1014, 0xffffff);
      for (const s of [-1, 1]) {
        const e = m.part(s < 0 ? 'earL' : 'earR', { parent: 'head', pivot: [s * 2, 10, 5], anim: { type: 'ear', amp: 0.35 } });
        for (let y = 10; y <= 16; y++) { const w = y < 12 ? 4 : y < 14 ? 3 : y < 15 ? 2 : 1; const x0 = -1 - Math.floor((y - 10) * 0.7); for (let k = 0; k < w; k++) { const edge = k === 0 || k === w - 1; e.set(M(x0 - k, s), y, 5, !edge && w > 2 ? inner : fur); e.set(M(x0 - k, s), y, 4, furD); } }
      }
      for (const [n, x, z, ph] of [['legFL', -2, 2, 0], ['legFR', 1, 2, Math.PI], ['legBL', -2, -3, Math.PI], ['legBR', 1, -3, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 3, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.8 } }); l.box(x, 0, z, x, 3, z, furD); l.set(x, 0, z + 1, cream); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 6, -5], anim: { type: 'tail', amp: 0.55, speed: 4 } });
      t.ell(0, 6.2, -6.8, 1.7, 1.7, 2.6, fur); t.ell(0, 6.6, -9.4, 1.5, 1.5, 1.3, 0x3a2418);
    },
  },
  {
    id: 'scarabix', name: 'Scarabix', types: ['stone'], rarity: 1, base: { hp: 56, atk: 52, def: 72, spd: 38 }, catchRate: 0.64, ability: 'crystal_hide', egyptOnly: true,
    moves: [['pounce', 1], ['shard_volley', 1], ['brace', 6], ['rock_roll', 11], ['stone_wall', 16]], temperament: 'curious', habitat: 'land', size: 0.8, speed: 1.2,
    spawn: [], espawn: [[BI.DESERT, 24], [BI.TUNDRA, 26], [BI.MOUNTAIN, 14], [BI.MEADOW, 6]], time: 'any', group: [1, 3],
    cry: { base: 1400, mod: 20, len: 0.1, shape: 'buzz' },
    desc: 'A shiny beetle that rolls balls of sand across the dunes all day long. Long ago people thought it pushed the sun across the sky.',
    build(m) {
      const sh = 0x1e5a6a, sh2 = 0x2a7a8a, gold = 0xffc83a, leg = 0x1a2a30, sand = 0xe8cc8a;
      const body = m.part('body', { pivot: [0, 3, 0], anim: { type: 'breathe' } });
      body.ell(0, 3.6, -1, 3.6, 2.6, 4.2, sh);
      body.paint((x, y, z) => { if (y < 2) return 0x163e48; if (x === -1 || x === 0) return y >= 4 ? gold : null; return hsh(x, y, z, 5) < 0.12 ? sh2 : null; });
      for (const s of [-1, 1]) { const y = topY(body, M(-2, s), -1); if (y !== null) body.set(M(-2, s), y, -1, 0x7ff6ff, 0.3); }
      const head = m.part('head', { parent: 'body', pivot: [0, 3, 3], anim: { type: 'head' } });
      head.box(-2, 2, 3, 1, 4, 5, sh); for (const x of [-3, -2, -1, 0, 1, 2]) head.set(x, 4 - (Math.abs(x + 0.5) > 2 ? 1 : 0), 6, gold);
      eyesFront(m, 'head', head, -2, [4], 0xfff0a0, 0, 0.9);
      for (const [n, x, z, ph] of [['legFL', -4, 2, 0], ['legFR', 3, 2, Math.PI], ['legML', -4, -1, Math.PI], ['legMR', 3, -1, 0], ['legBL', -4, -4, 0], ['legBR', 3, -4, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 2, z + 0.5], anim: { type: 'leg', phase: ph, amp: 0.6 } }); l.set(x, 1, z, leg).set(x + (x < 0 ? -1 : 1), 0, z, leg); }
      const ball = m.part('ball', { parent: 'body', pivot: [0, 2.5, 9], anim: { type: 'wobble' } });
      ball.ell(-0.5, 2.6, 9, 2.6, 2.6, 2.6, sand); ball.paint((x, y, z) => (hsh(x, y, z, 9) < 0.25 ? 0xd8b878 : hsh(x, y, z, 10) < 0.06 ? 0xfff0c0 : null));
    },
  },
  {
    id: 'ibisu', name: 'Ibisu', types: ['gale', 'tide'], rarity: 2, base: { hp: 52, atk: 58, def: 48, spd: 70 }, catchRate: 0.5, ability: 'swift_wings', egyptOnly: true,
    moves: [['wind_slice', 1], ['spout_shot', 1], ['quick_dash', 6], ['gust_wing', 11], ['bubble_beam', 15], ['feather_dance', 19], ['hurricane', 26]], temperament: 'curious', habitat: 'land', size: 1.0, speed: 1.6,
    spawn: [], espawn: [[BI.CHERRY, 32], [BI.MEADOW, 14], [BI.FOREST, 8], [BI.BEACH, 6]], time: 'day', group: [1, 3],
    cry: { base: 620, mod: 5, len: 0.22, shape: 'call' },
    desc: 'A wise wading bird that pokes its long curved beak into the river mud. It is said to remember everything it has ever seen.',
    build(m) {
      const wht = 0xf6f4ee, wht2 = 0xe4e0d6, blk = 0x1e1e26, leg = 0x2a2a30;
      const body = m.part('body', { pivot: [0, 8, 0], anim: { type: 'breathe' } });
      body.ell(0, 9.2, -0.8, 2.6, 2.5, 4.0, wht); body.paint((x, y, z) => (z < -3 && y > 8 ? blk : y < 8 ? wht2 : null));
      for (let k = 0; k < 4; k++) body.set(-1, 10 + k, 2 + Math.floor(k * 0.5), blk).set(0, 10 + k, 2 + Math.floor(k * 0.5), blk);
      const head = m.part('head', { parent: 'body', pivot: [0, 13, 3], anim: { type: 'head' } });
      head.ell(-0.5, 14, 3.6, 1.6, 1.6, 1.8, blk);
      for (const s of [-1, 1]) head.set(M(-2, s), 14, 4, 0xffffff).set(M(-2, s), 14, 5, 0x0a0a10);
      for (const [z, y] of [[5, 14], [6, 14], [7, 13], [8, 13], [9, 12], [10, 12], [11, 11], [12, 10]]) head.set(-1, y, z, z < 7 ? blk : 0x2a2a34);
      for (const s of [-1, 1]) { const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 2.5, 10, 0], anim: { type: 'wing', side: s, amp: 0.12, speed: 2 } }); for (let z = -6; z <= 2; z++) for (let y = 8; y <= 10; y++) { if (z < -4 && y < 9) continue; w.set(M(-3, s), y, z, z < -3 ? blk : z < -1 && y === 10 ? 0xd8d4c8 : wht2); } }
      for (const [n, x, ph] of [['legL', -2, 0], ['legR', 1, Math.PI]]) { const l = m.part(n, { parent: 'body', pivot: [x + 0.5, 7, -0.5], anim: { type: 'leg', phase: ph, amp: 0.5 } }); l.box(x, 0, -1, x, 6, -1, leg); l.box(x, 0, 0, x, 0, 1, leg); l.set(x, 3, -1, 0x3a3a44); }
    },
  },
  {
    id: 'cobrette', name: 'Cobrette', types: ['shade'], rarity: 2, base: { hp: 50, atk: 66, def: 46, spd: 62 }, catchRate: 0.48, ability: 'night_veil', egyptOnly: true,
    moves: [['gloom_pulse', 1], ['pounce', 1], ['shadow_bite', 9], ['fade_out', 13], ['phantom_grip', 17]], temperament: 'curious', habitat: 'land', size: 0.9, speed: 1.4,
    spawn: [], espawn: [[BI.DESERT, 16], [BI.TUNDRA, 24], [BI.MOUNTAIN, 14], [BI.AUTUMN, 8]], time: 'any', group: [1, 1],
    cry: { base: 520, mod: 30, len: 0.4, shape: 'whirr' },
    desc: 'A little cobra that spreads its painted hood to look bigger. The two eye-spots on the back of the hood keep watch while it naps.',
    build(m) {
      const sk = 0xc8a050, sk2 = 0x8a6a2a, band = 0x2a2420, belly = 0xf0e0b0;
      const body = m.part('body', { pivot: [0, 1.5, 0], anim: { type: 'wobble' } });
      for (let k = 0; k < 28; k++) { const a = k * 0.42, r = 4.2 - k * 0.09; const x = Math.cos(a) * r, z = Math.sin(a) * r - 1; for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) body.set(Math.round(x + dx - 0.5), 0 + (k > 20 ? 1 : 0), Math.round(z + dz - 0.5), k % 5 === 0 ? band : sk); }
      for (let y = 1; y <= 6; y++) body.box(-1, y, 1 + Math.floor(y * 0.2), 0, y, 2 + Math.floor(y * 0.2), y % 3 === 0 ? band : y === 1 ? sk2 : belly);
      const head = m.part('head', { parent: 'body', pivot: [0, 7, 2], anim: { type: 'head' } });
      for (let y = 5; y <= 10; y++) for (let x = -4; x <= 3; x++) { const w = y < 7 ? 2 + (y - 5) : y < 9 ? 4 : 3; if (Math.abs(x + 0.5) > w) continue; head.set(x, y, 2, Math.abs(x + 0.5) > w - 1 ? sk2 : sk); head.set(x, y, 1, sk2); }
      for (const s of [-1, 1]) { head.set(M(-3, s), 8, 1, 0xf0e0b0).set(M(-2, s), 8, 1, band); }
      head.box(-2, 9, 3, 1, 11, 5, sk); head.box(-1, 9, 6, 0, 10, 6, sk2); head.set(-1, 8, 6, 0xd8402a).set(0, 8, 6, 0xd8402a).set(-1, 7, 6, 0xd8402a);
      for (const s of [-1, 1]) { head.set(M(-2, s), 11, 5, 0xffffff).set(M(-2, s), 10, 5, 0x1a1420).set(M(-1, s), 11, 5, 0xffe070, 0.3); }
      for (let y = 5; y <= 9; y++) head.set(-1, y, 3, belly).set(0, y, 3, belly);
      const tail = m.part('tail', { parent: 'body', pivot: [3, 1, -3], anim: { type: 'tail', amp: 0.4, speed: 5 } }); tail.set(4, 1, -4, sk).set(5, 2, -4, band).set(5, 3, -5, sk);
    },
  },
  {
    id: 'hippuddle', name: 'Hippuddle', types: ['tide'], rarity: 1, base: { hp: 78, atk: 54, def: 64, spd: 28 }, catchRate: 0.62, ability: 'thick_moss', egyptOnly: true,
    moves: [['pounce', 1], ['spout_shot', 1], ['brace', 6], ['bubble_beam', 12], ['body_slam', 16], ['mist_veil', 20], ['hydro_cannon', 28]], temperament: 'bold', habitat: 'amphibious', size: 1.15, speed: 0.9,
    spawn: [], espawn: [[BI.RIVER, 30], [BI.CHERRY, 16], [BI.MEADOW, 4]], time: 'any', group: [1, 2],
    cry: { base: 180, mod: 2, len: 0.5, shape: 'moan' },
    desc: 'A round, gentle hippo that spends hot days with only its ears and nose poking out of the Nile. Its yawns are enormous.',
    build(m) {
      const sk = 0x8a7a9a, sk2 = 0x75668a, pink = 0xf0a0b0, belly = 0xb0a0b8;
      const body = m.part('body', { pivot: [0, 4, 0], anim: { type: 'breathe' } });
      body.ell(0, 5, -0.5, 4.6, 3.8, 5.6, sk); body.paint((x, y, z) => (y < 3 ? belly : hsh(x, y, z, 6) < 0.1 ? sk2 : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 6, 5], anim: { type: 'head' } });
      head.ell(0, 6.6, 6.6, 3.6, 2.8, 2.6, sk); head.box(-3, 3, 8, 2, 6, 10, sk); head.box(-3, 3, 8, 2, 3, 10, pink); head.box(-3, 4, 10, 2, 4, 10, pink);
      head.set(-2, 6, 10, 0x3a2a3a).set(1, 6, 10, 0x3a2a3a); head.set(-3, 4, 10, 0xffffff).set(2, 4, 10, 0xffffff);
      for (const s of [-1, 1]) { head.set(M(-3, s), 9, 7, sk).set(M(-3, s), 9, 6, sk2); head.set(M(-3, s), 10, 6, sk).set(M(-3, s), 10, 5, pink); }
      eyesFront(m, 'head', head, -2, [8], 0x1a1420, 0xffffff);
      for (const [n, x, z, ph] of [['legFL', -4, 2, 0], ['legFR', 2, 2, Math.PI], ['legBL', -4, -4, Math.PI], ['legBR', 2, -4, 0]]) { const l = m.part(n, { parent: 'body', pivot: [x + 1, 2.5, z + 1], anim: { type: 'leg', phase: ph, amp: 0.4 } }); l.box(x, 0, z, x + 1, 2, z + 1, sk2); l.box(x, 0, z + 1, x + 1, 0, z + 1, 0xd8d0dc); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 5, -6], anim: { type: 'tail', amp: 0.6, speed: 6 } }); t.set(-1, 5, -7, sk).set(0, 5, -7, sk).set(-1, 4, -8, sk2);
    },
  },
  {
    id: 'solarion', name: 'Solarion', types: ['lumen', 'gale'], rarity: 5, base: { hp: 92, atk: 94, def: 80, spd: 96 }, catchRate: 0.07, ability: 'aurora_born', egyptOnly: true, needsStaff: true,
    moves: [['solar_lance', 1], ['hurricane', 1], ['inferno_blast', 1], ['mend_glow', 1]], temperament: 'bold', habitat: 'air', size: 1.7, speed: 1.2, hover: 3, legendary: true,
    spawn: [], espawn: [[BI.SNOWPEAK, 5], [BI.MOUNTAIN, 2]], time: 'day', group: [1, 1],
    cry: { base: 720, mod: 2, len: 0.9, shape: 'call' },
    desc: 'A legendary falcon with a sun blazing behind its head. It only shows itself to the hero who carries the Pharaoh\'s Sun Staff.',
    build(m) {
      const fe = 0x8a5a2a, fe2 = 0xb07a3a, chest = 0xf6ead0, gold = 0xffc83a, slate = 0x3a4256;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'hover' } });
      body.ell(0, 0, 0, 3.8, 4.2, 5.0, fe); body.paint((x, y, z) => (z > 1 && y < 2 ? (hsh(x, y, z, 2) < 0.2 ? 0xe0d0b0 : chest) : hsh(x, y, z, 8) < 0.15 ? fe2 : null));
      const head = m.part('head', { parent: 'body', pivot: [0, 3.5, 3], anim: { type: 'head' } });
      head.ell(0, 5, 4, 2.6, 2.4, 2.6, slate); for (const s of [-1, 1]) { head.set(M(-2, s), 4, 6, chest).set(M(-2, s), 3, 6, chest).set(M(-2, s), 5, 6, 0x1a1420); head.set(M(-3, s), 5, 5, gold, 0.6); }
      head.box(-1, 4, 7, 0, 5, 7, gold); head.box(-1, 3, 8, 0, 4, 8, 0x2a2a30); head.set(-1, 2, 8, 0x2a2a30).set(0, 2, 8, 0x2a2a30);
      for (let x = -5; x <= 4; x++) for (let y = 4; y <= 13; y++) { const d = Math.hypot(x + 0.5, y - 8.5); if (d <= 4.4) head.set(x, y, 1, d > 3.5 ? gold : 0xff6a1a, d > 3.5 ? 1 : 0.85); }
      head.set(-1, 6, 6, gold, 0.6).set(0, 6, 6, gold, 0.6).set(-1, 7, 6, 0xd8402a, 0.6);
      for (const s of [-1, 1]) {
        const w = m.part(s < 0 ? 'wingL' : 'wingR', { parent: 'body', pivot: [s * 3, 1, 0], anim: { type: 'wing', side: s, amp: 0.55, speed: 3.2 } });
        for (let x = -18; x <= -3; x++) for (let z = -6; z <= 4; z++) {
          const t = (-x - 3) / 15; const top = Math.round(4 - t * 2.5), bot = Math.round(-5 + t * 2.5); if (z > top || z < bot) continue;
          if (t > 0.55 && z < bot + 3 && ((-x) % 2 === 0)) continue; // separated flight feathers at the wing tip
          const y = t > 0.5 ? 1 : 0; const edge = z === top; const tip = t > 0.8 || (z <= bot + 1 && t > 0.3);
          w.set(M(x, s), y, z, edge ? fe2 : tip ? gold : z < 0 ? 0x6a4420 : fe, tip ? 0.55 : 0);
        }
      }
      const t = m.part('tail', { parent: 'body', pivot: [0, -1, -4], anim: { type: 'tailV', amp: 0.2, speed: 2 } });
      for (let k = 0; k < 7; k++) for (let x = -1 - Math.floor(k / 3); x <= Math.floor(k / 3); x++) t.set(x, -1 - Math.floor(k * 0.3), -5 - k, k > 4 ? gold : fe, k > 4 ? 0.5 : 0);
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'footL' : 'footR', { parent: 'body', pivot: [s * 1.5, -3, 1], anim: { type: 'dangle', phase: s } }); f.box(Math.min(M(-2, s), M(-1, s)), -5, 0, Math.max(M(-2, s), M(-1, s)), -4, 2, gold); }
    },
  },
  // ---------------------------------------------------------------- water Voxlings (v1.11): most easily caught with a fishing rod
  {
    id: 'finnick', name: 'Finnick', types: ['tide'], rarity: 1, base: { hp: 50, atk: 54, def: 46, spd: 70 }, catchRate: 0.62, ability: 'slick_skin', fish: true,
    moves: [['spout_shot', 1], ['quick_dash', 1], ['bubble_beam', 9], ['mist_veil', 13], ['riptide_slam', 17]], temperament: 'curious', habitat: 'water', size: 0.75, speed: 2.2,
    spawn: [[BI.OCEAN, 26], [BI.RIVER, 26], [BI.BEACH, 6]], xspawn: [[BI.OCEAN, 18]], nspawn: [[BI.OCEAN, 22], [BI.RIVER, 22]], espawn: [[BI.OCEAN, 26], [BI.RIVER, 26]], time: 'any', group: [1, 3],
    cry: { base: 1150, mod: 8, len: 0.14, shape: 'chirp' },
    desc: 'A quick little fish with a big striped fin. Schools of Finnick flash silver when they all turn at once.',
    build(m) {
      const back = 0x3a78c8, side = 0xa8d0ee, belly = 0xf4fbff, fin = 0x5aa8e8, stripe = 0x2a5aa8;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      body.ell(0, 0, 0, 2.6, 3.0, 6.2, side);
      body.paint((x, y, z) => (y >= 2 ? back : y <= -2 ? belly : y === 0 && Math.abs(x + 0.5) > 1.5 ? stripe : null));
      eyes(m, 'body', body, [[-3, 1, 3], [-3, 2, 3]], 0x14101c, 0xffffff);
      { const fz = frontZ(body, -1, -1); if (fz !== null) body.set(-1, -1, fz + 1, 0xe87a8a).set(0, -1, fz + 1, 0xe87a8a); }
      const df = m.part('dfin', { parent: 'body', pivot: [0, 3, 0], anim: { type: 'sway' } });
      for (let z = -4; z <= 2; z++) { const h = Math.max(1, Math.round(3 - Math.abs(z + 1) * 0.6)); for (let y = 3; y <= 2 + h; y++) for (const x of [-1, 0]) df.set(x, y, z, z % 2 === 0 && y === 2 + h ? 0xffffff : fin); }
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 2.5, -1, 1], anim: { type: 'fin', side: s } }); f.box(Math.min(M(-5, s), M(-3, s)), -1, 0, Math.max(M(-5, s), M(-3, s)), -1, 2, fin); f.set(M(-5, s), -2, 0, fin); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 0, -5], anim: { type: 'tail', amp: 0.5, speed: 7 } });
      t.box(-1, -1, -7, 0, 0, -5, side); for (let k = 0; k < 4; k++) { t.box(-1, 1 + k, -8 - k, 0, 1 + k, -7 - k, fin); t.box(-1, -2 - k, -8 - k, 0, -2 - k, -7 - k, fin); }
    },
  },
  {
    id: 'puffbub', name: 'Puffbub', types: ['tide'], rarity: 1, base: { hp: 66, atk: 44, def: 70, spd: 34 }, catchRate: 0.6, ability: 'bramble_coat', fish: true,
    moves: [['spout_shot', 1], ['brace', 1], ['bubble_beam', 8], ['tidal_rest', 12], ['body_slam', 18]], temperament: 'shy', habitat: 'water', size: 0.8, speed: 1.0,
    spawn: [[BI.OCEAN, 18], [BI.BEACH, 10]], xspawn: [[BI.OCEAN, 6]], nspawn: [[BI.OCEAN, 6]], espawn: [[BI.OCEAN, 26], [BI.BEACH, 14]], time: 'any', group: [1, 2],
    cry: { base: 620, mod: 3, len: 0.3, shape: 'squeak' },
    desc: 'When something surprises it, Puffbub gulps water and puffs up into a spiky ball twice its size. Then it giggles and lets the water out.',
    build(m) {
      const yel = 0xffd24a, yelD = 0xf0b030, spot = 0xe0862a, belly = 0xfff4d0, fin = 0xffa63a, lip = 0xff8a9a;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      body.ell(0, 0, 0, 4.2, 4.0, 4.6, yel);
      body.paint((x, y, z) => (y <= -2 ? belly : hsh(x, y, z, 7) < 0.12 && y > -1 ? spot : y >= 3 ? yelD : null));
      spikes(body, 0, 0, 0, (x, y, z) => z < 3 && y > -3, 1, yelD, 0xfff0c0, 0, 5);
      eyes(m, 'body', body, [[-3, 1, 3], [-3, 2, 3]], 0x14101c, 0xffffff);
      { const fz = frontZ(body, -1, -1); if (fz !== null) { body.box(-2, -2, fz + 1, 1, -1, fz + 1, lip); body.set(-1, -2, fz + 2, 0x8a3a4a).set(0, -2, fz + 2, 0x8a3a4a); } }
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 4, 0, 1], anim: { type: 'fin', side: s } }); f.box(Math.min(M(-6, s), M(-5, s)), -1, 0, Math.max(M(-6, s), M(-5, s)), 0, 2, fin); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 0, -4], anim: { type: 'tail', amp: 0.45, speed: 6 } });
      t.box(-1, -1, -6, 0, 0, -5, yelD); for (let k = 0; k < 3; k++) for (let y = -1 - k; y <= k; y++) t.set(-1, y, -7 - k, fin).set(0, y, -7 - k, fin);
    },
  },
  {
    id: 'jellybell', name: 'Jellybell', types: ['tide', 'volt'], rarity: 2, base: { hp: 54, atk: 62, def: 48, spd: 52 }, catchRate: 0.45, ability: 'static_fuzz', fish: true,
    moves: [['coil_zap', 1], ['spout_shot', 1], ['bubble_beam', 10], ['spark_fang', 14], ['static_storm', 20]], temperament: 'calm', habitat: 'water', size: 0.85, speed: 0.8,
    spawn: [[BI.OCEAN, 14]], xspawn: [[BI.OCEAN, 10]], nspawn: [[BI.OCEAN, 12]], espawn: [[BI.OCEAN, 18]], time: 'any', group: [1, 3],
    cry: { base: 1500, mod: 12, len: 0.25, shape: 'chime' },
    desc: 'It drifts along like a little glowing bell. Its ribbon tentacles tingle with electricity, so give it a gentle wave instead of a hug.',
    build(m) {
      const bell = 0xd8a8ff, rim = 0xff9ad8, top = 0xf0d8ff, tent = [0xffb8e8, 0xc8a8ff, 0xa8e8ff];
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'wobble' } });
      for (let y = 0; y <= 6; y++) { const r = 4.6 * Math.sqrt(Math.max(0, 1 - (y / 6.8) ** 2)); for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d <= r && (d > r - 1.6 || y >= 5)) body.set(x, y, z, y === 0 ? rim : y >= 5 ? top : bell, y === 0 ? 0.5 : 0.35); } }
      for (const s of [-1, 1]) { const zf = frontZ(body, M(-2, s), 3) ?? 3; body.set(M(-2, s), 3, zf, 0x2a1838, 0).set(M(-2, s), 4, frontZ(body, M(-2, s), 4) ?? zf, 0xffffff, 0.5); body.set(M(-3, s), 2, frontZ(body, M(-3, s), 2) ?? 3, 0xff8ab0, 0.4); }
      { const zf = frontZ(body, -1, 1) ?? 4; body.set(-1, 1, zf, 0xff6a9a, 0.3).set(0, 1, zf, 0xff6a9a, 0.3); }
      for (const [x, z] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) for (let y = -6; y <= 0; y++) body.set(x, y, z, y % 2 ? 0xfff0fa : 0xffc8ec, 0.4);
      [[-4, 0], [3, 0], [-1, 3], [0, -4], [-3, -3], [2, 2], [2, -3], [-3, 2]].forEach(([x, z], i) => {
        const t = m.part('tent' + i, { parent: 'body', pivot: [x + 0.5, 0, z + 0.5], anim: { type: 'dangle', phase: i * 0.9 } });
        for (let y = -1; y >= -9 + (i % 3); y--) t.set(x + Math.round(Math.sin(y * 0.8 + i) * 0.6), y, z, tent[i % 3], 0.45);
      });
    },
  },
  {
    id: 'rayglide', name: 'Rayglide', types: ['tide', 'gale'], rarity: 2, base: { hp: 60, atk: 58, def: 52, spd: 72 }, catchRate: 0.45, ability: 'swift_wings', fish: true,
    moves: [['wind_slice', 1], ['spout_shot', 1], ['tailwind', 9], ['bubble_beam', 13], ['gust_wing', 17], ['riptide_slam', 22]], temperament: 'curious', habitat: 'water', size: 1.1, speed: 1.8,
    spawn: [[BI.OCEAN, 10]], xspawn: [[BI.OCEAN, 4]], nspawn: [[BI.OCEAN, 5]], espawn: [[BI.OCEAN, 16]], time: 'any', group: [1, 1],
    cry: { base: 700, mod: 2, len: 0.6, shape: 'song' },
    desc: 'A manta ray with coral-pink patterns. It flies under the waves on its wide wings and sometimes leaps clean out of the sea.',
    build(m) {
      const top = 0x2a5a6a, topL = 0x3a7080, coral = 0xff8a7a, under = 0xf0f4f8;
      const shape = (x, z) => Math.abs(x + 0.5) / 12.5 + Math.abs(z - 0.5) / 7.5 <= 1 && z <= 6;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      const wl = m.part('wingL', { parent: 'body', pivot: [-4, 1, 0], anim: { type: 'wing', side: -1, amp: 0.35, speed: 2.6 } });
      const wr = m.part('wingR', { parent: 'body', pivot: [4, 1, 0], anim: { type: 'wing', side: 1, amp: 0.35, speed: 2.6 } });
      for (let x = -13; x <= 12; x++) for (let z = -8; z <= 7; z++) {
        if (!shape(x, z)) continue; const p = x < -4 ? wl : x > 3 ? wr : body; const th = Math.abs(x + 0.5) < 4 ? 2 : 1;
        for (let y = 0; y <= th; y++) p.set(x, y, z, y === 0 ? under : hsh(x, 0, z, 3) < 0.14 ? coral : (x + z) % 5 === 0 ? topL : top);
      }
      for (const s of [-1, 1]) { const x = M(-4, s); body.box(Math.min(x, M(-3, s)), 1, 7, Math.max(x, M(-3, s)), 1, 9, coral); body.set(M(-4, s), 2, 5, 0xfafafa).set(M(-4, s), 2, 4, 0x14101c); }
      body.box(-2, 1, 6, 1, 1, 6, 0x1a3a44);
      const t = m.part('tail', { parent: 'body', pivot: [0, 1, -7], anim: { type: 'tail', amp: 0.4, speed: 3 } });
      for (let z = -8; z >= -18; z--) t.set(-1, 1, z, z < -15 ? coral : top);
    },
  },
  {
    id: 'glimmangler', name: 'Glimmangler', types: ['tide', 'lumen'], rarity: 3, base: { hp: 64, atk: 70, def: 54, spd: 44 }, catchRate: 0.35, ability: 'glow_aura', fish: true,
    moves: [['prism_ray', 1], ['spout_shot', 1], ['dazzle', 10], ['bubble_beam', 14], ['sparkle_burst', 18], ['hydro_cannon', 26]], temperament: 'shy', habitat: 'water', size: 0.95, speed: 1.1,
    spawn: [[BI.OCEAN, 7]], xspawn: [[BI.OCEAN, 5]], nspawn: [[BI.OCEAN, 7]], espawn: [[BI.OCEAN, 7]], time: 'night', group: [1, 1],
    cry: { base: 320, mod: 4, len: 0.5, shape: 'hum' },
    desc: 'It lives in the deep, dark sea and comes up at night. The glowing lantern on its head lights up the water and lures curious fish close.',
    build(m) {
      const ind = 0x2a2a5e, indL = 0x3e3e84, belly = 0x6a6aa8, glowS = 0x9ad8ff, lamp = 0xfff2a0;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      body.ell(0, 0, 0, 4, 3.8, 4.6, ind);
      body.paint((x, y, z) => (y <= -2 ? belly : y >= 2 ? indL : hsh(x, y, z, 5) < 0.08 ? [glowS, 0.7] : null));
      for (let x = -3; x <= 2; x++) for (const y of [-2, -1]) { const fz = frontZ(body, x, y); if (fz === null) continue; body.set(x, y, fz, 0x14101c); if ((x + y + 10) % 2 === 0 && Math.abs(x + 0.5) < 2.6) body.set(x, y, fz + 1, 0xf4f4ff); }
      for (const s of [-1, 1]) for (const [x, y, c, gl] of [[-3, 1, 0xfff6c8, 0.25], [-3, 2, 0xfff6c8, 0.25], [-2, 2, 0xfff6c8, 0.25], [-2, 1, 0x14101c, 0]]) { const X = M(x, s); const fz = frontZ(body, X, y); if (fz !== null) body.set(X, y, fz, c, gl); }
      const lure = m.part('lure', { parent: 'body', pivot: [-0.5, 4, 0], anim: { type: 'sway' } });
      for (const [y, z] of [[4, 0], [5, 0], [6, 1], [7, 2], [8, 3], [8, 4], [8, 5], [7, 6]]) lure.set(-1, y, z, indL);
      lure.box(-2, 5, 6, 0, 6, 7, lamp, 1.2); lure.set(-1, 4, 7, lamp, 1.2);
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 4, -1, 0], anim: { type: 'fin', side: s } }); f.box(Math.min(M(-6, s), M(-5, s)), -2, -1, Math.max(M(-6, s), M(-5, s)), -1, 1, indL); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 0, -4], anim: { type: 'tail', amp: 0.4, speed: 4 } });
      t.box(-1, -1, -6, 0, 0, -5, ind); for (let k = 0; k < 3; k++) for (let y = -1 - k; y <= k; y++) t.set(-1, y, -7 - k, indL).set(0, y, -7 - k, indL);
    },
  },
  {
    id: 'lumawhale', name: 'Lumawhale', types: ['tide', 'lumen'], rarity: 5, base: { hp: 112, atk: 86, def: 94, spd: 58 }, catchRate: 0.06, ability: 'aurora_born', fish: true,
    moves: [['hydro_cannon', 1], ['solar_lance', 1], ['mend_glow', 1], ['riptide_slam', 1]], temperament: 'bold', habitat: 'water', size: 2.3, speed: 1.0, legendary: true,
    spawn: [], time: 'night', group: [1, 1],
    cry: { base: 160, mod: 0.6, len: 1.4, shape: 'song' },
    desc: 'A gentle giant that swims through the night sea under the stars. The stars on its back glow brighter when it sings, and sailors say its song brings fair winds.',
    build(m) {
      const blue = 0x2e5aa0, blueL = 0x4a7cc4, belly = 0xe4eefa, groove = 0xb4c8e8, star = 0xfff2a0;
      const body = m.part('body', { pivot: [0, 0, 0], anim: { type: 'swim' } });
      body.ell(0, 0, 0, 6, 5.2, 15, blue); body.ell(0, 0.5, 8, 6.2, 5.6, 7, blue);
      body.paint((x, y, z) => (y <= -2 ? ((x + 20) % 2 === 0 && y <= -3 && z > -6 ? groove : belly) : hsh(x, y, z, 11) < 0.08 && y >= 1 ? [star, 0.9] : y >= 3 ? blueL : null));
      for (let z = 7; z <= 14; z++) for (const s of [-1, 1]) { for (let x = -7; x <= 6; x++) { const X = s < 0 ? x : -x - 1; if (body.has(X, -1, z) && !body.has(X + (s < 0 ? -1 : 1), -1, z)) { body.set(X, -1 + (z > 12 ? 1 : 0), z, 0x1a2a4a); break; } } }
      eyes(m, 'body', body, [[-7, 1, 10], [-7, 2, 10]], 0x14101c, 0xffffff, 0, 0.4);
      body.set(-1, 5, 6, 0x1a2a4a).set(0, 5, 6, 0x1a2a4a);
      for (let k = 0; k < 4; k++) body.set(k % 2 ? 0 : -1, 6 + k, 6 - (k > 1 ? 1 : 0), 0xe8f6ff, 0.6);
      for (const s of [-1, 1]) { const f = m.part(s < 0 ? 'finL' : 'finR', { parent: 'body', pivot: [s * 5, -3, 4], anim: { type: 'fin', side: s } }); for (let k = 0; k < 7; k++) f.box(Math.min(M(-6 - k, s), M(-5 - k, s)), -4 - Math.floor(k / 2), 4 - k, Math.max(M(-6 - k, s), M(-5 - k, s)), -4 - Math.floor(k / 2), 5 - k, k > 4 ? belly : blue); }
      const t = m.part('tail', { parent: 'body', pivot: [0, 0, -14], anim: { type: 'tailV', amp: 0.3, speed: 2 } });
      t.box(-2, -1, -20, 1, 1, -14, blue); for (let x = -9; x <= 8; x++) { const d = Math.abs(x + 0.5); t.set(x, 0, -21 - Math.floor(d / 3), d > 6 ? blueL : blue); if (d < 7) t.set(x, 0, -22 - Math.floor(d / 3), blue); }
      for (const [x, z] of [[-4, -21], [3, -21], [-7, -23], [6, -23]]) t.set(x, 1, z, star, 0.9);
    },
  },
];

// ---------------------------------------------------------------- evolutions
// Each evolved form reuses its base model and adds decorations on top, so the family resemblance stays.
// where the classic Voxlings live on the Lava Kingdom island (their evolutions inherit a thinner version)
const LAVA_SPAWNS = {
  cindermole: [[BI.MEADOW, 30], [BI.DESERT, 30], [BI.MOUNTAIN, 25], [BI.SNOWPEAK, 10]], shardstag: [[BI.MOUNTAIN, 25], [BI.AUTUMN, 10]], hollowisp: [[BI.AUTUMN, 16], [BI.CHERRY, 12], [BI.MEADOW, 8]],
  propellid: [[BI.MEADOW, 10], [BI.BEACH, 10], [BI.MOUNTAIN, 12]], coilmoth: [[BI.CHERRY, 12], [BI.AUTUMN, 10]], capling: [[BI.CHERRY, 26], [BI.AUTUMN, 10]], prismite: [[BI.CHERRY, 10], [BI.MOUNTAIN, 8]],
  sparkit: [[BI.MEADOW, 16], [BI.DESERT, 18]], mudsnout: [[BI.RIVER, 16], [BI.BEACH, 14]], thornhog: [[BI.AUTUMN, 14]], splatypus: [[BI.RIVER, 30], [BI.BEACH, 16]], narwhisk: [[BI.OCEAN, 50]],
  glimmerfly: [[BI.CHERRY, 8]], mossybara: [[BI.CHERRY, 6]],
};
SPECIES.forEach((sp) => { if (LAVA_SPAWNS[sp.id]) sp.lspawn = LAVA_SPAWNS[sp.id]; });
// where the classic Voxlings live on Sunsand
const EGYPT_SPAWNS = {
  splatypus: [[BI.RIVER, 22], [BI.BEACH, 18], [BI.CHERRY, 8]], mudsnout: [[BI.RIVER, 14], [BI.CHERRY, 18], [BI.MEADOW, 6]], narwhisk: [[BI.OCEAN, 50]], sparkit: [[BI.DESERT, 14], [BI.MEADOW, 12], [BI.TUNDRA, 8]],
  cindermole: [[BI.MOUNTAIN, 22], [BI.SNOWPEAK, 14], [BI.DESERT, 8]], propellid: [[BI.BEACH, 12], [BI.MOUNTAIN, 12], [BI.SNOWPEAK, 8]], glimmerfly: [[BI.FOREST, 14], [BI.MEADOW, 10]], mossybara: [[BI.MEADOW, 12], [BI.FOREST, 8], [BI.CHERRY, 6]],
  thornhog: [[BI.AUTUMN, 16], [BI.FOREST, 6]], hollowisp: [[BI.DESERT, 6], [BI.TUNDRA, 8], [BI.MOUNTAIN, 6]], prismite: [[BI.SNOWPEAK, 10], [BI.MOUNTAIN, 6]], shardstag: [[BI.MOUNTAIN, 10], [BI.AUTUMN, 6]], coilmoth: [[BI.FOREST, 8], [BI.MEADOW, 6]],
};
SPECIES.forEach((sp) => { if (EGYPT_SPAWNS[sp.id]) sp.espawn = EGYPT_SPAWNS[sp.id]; });
const EVOLUTIONS = [
  { from: 'finnick', id: 'finblade', name: 'Finblade', level: 20, types: ['tide', 'gale'],
    moves: [['spout_shot', 1], ['quick_dash', 1], ['bubble_beam', 9], ['mist_veil', 13], ['riptide_slam', 17], ['wind_slice', 20], ['hydro_cannon', 26], ['hurricane', 32]],
    desc: 'A swordfish knight with a long silver blade on its nose and a sail on its back. It races across the sea faster than a speed boat.',
    deco(m) {
      recolor(m, (c) => (c === 0x3a78c8 ? 0x1e3e7a : c === 0xa8d0ee ? 0x8ab4dc : c === 0x5aa8e8 ? 0x2a6ad8 : null));
      const B = m.byName.body; const fz = frontZ(B, -1, 0); if (fz !== null) { for (let z = fz + 1; z <= fz + 9; z++) { B.set(-1, 0, z, z > fz + 7 ? 0xffffff : 0xd8e0ec, z > fz + 7 ? 0.3 : 0); if (z < fz + 4) B.set(0, 0, z, 0xd8e0ec); } }
      const F = m.byName.dfin; for (let z = -5; z <= 3; z++) { const h = Math.max(1, Math.round(4.6 - Math.abs(z + 1) * 0.55)); for (let y = 3; y <= 2 + h; y++) for (const x of [-1, 0]) F.set(x, y, z, y === 2 + h ? 0x5ab8ff : 0x2a6ad8); }
      for (const z of [-3, 0, 3]) { const y = topY(B, -2, z); if (y !== null) B.set(-3, Math.max(0, y - 1), z, 0xe8f0fa, 0.2).set(2, Math.max(0, y - 1), z, 0xe8f0fa, 0.2); }
    } },
  { from: 'puffbub', id: 'pufflord', name: 'Pufflord', level: 22, types: ['tide', 'stone'],
    moves: [['spout_shot', 1], ['brace', 1], ['bubble_beam', 8], ['tidal_rest', 12], ['body_slam', 18], ['shard_volley', 22], ['stone_wall', 26], ['hydro_cannon', 30]],
    desc: 'The king of the puffer fish. Its spines have grown into a golden crown, and when it puffs up even boats sail around it.',
    deco(m) {
      recolor(m, (c) => (c === 0xffd24a ? 0x3ac0b0 : c === 0xf0b030 ? 0x2a9a90 : c === 0xe0862a ? 0x7a4ad8 : c === 0xfff0c0 ? 0xf4f0ff : c === 0xffa63a ? 0x7a4ad8 : null));
      const B = m.byName.body; spikes(B, 0, 0, 0, (x, y, z) => y > 0 && z < 2, 1, 0x2a9a90, 0x8ae8d8, 0, 9);
      for (const [x, z] of [[-2, -1], [1, -1], [-1, 1], [0, 1], [-2, 1], [1, 1], [-1, -2], [0, -2]]) { const y = topY(B, x, z); if (y !== null) { B.set(x, y + 1, z, 0xffd24a, 0.4); if ((x + z) % 2 === 0) B.set(x, y + 2, z, 0xffd24a, 0.5); } }
    } },
  { from: 'snappadile', id: 'crocolossus', name: 'Crocolossus', level: 24,
    moves: [['pounce', 1], ['spout_shot', 1], ['brace', 5], ['shard_volley', 9], ['bubble_beam', 14], ['rock_roll', 18], ['body_slam', 22], ['riptide_slam', 24], ['quake', 28], ['hydro_cannon', 32]],
    desc: 'It has grown huge and wears plates of sandstone on its back like armour. Boats on the Nile give it plenty of room.',
    deco(m) {
      recolor(m, (c) => (c === 0x4a8a3a ? 0x3e7036 : c === 0x5c9e46 ? 0x4a8240 : null));
      const B = m.byName.body; for (let z = -5; z <= 4; z += 3) { const y = topY(B, -1, z); if (y === null) continue; for (let x = -3; x <= 2; x++) { B.set(x, y + 1, z, 0xe8d4a0); B.set(x, y + 1, z + 1, 0xd8c08a); } B.set(-1, y + 2, z, 0xffd24a, 0.3).set(0, y + 2, z, 0xffd24a, 0.3); }
      const T = m.byName.tail; for (let k = 0; k < 9; k += 3) T.set(-1, 5 - Math.floor(k / 4), -7 - k, 0xffd24a, 0.3).set(0, 5 - Math.floor(k / 4), -7 - k, 0xffd24a, 0.3);
    } },
  { from: 'fennix', id: 'fennaflare', name: 'Fennaflare', level: 20, types: ['ember', 'lumen'],
    moves: [['pounce', 1], ['cinder_spit', 1], ['quick_dash', 5], ['flame_wheel', 12], ['heat_haze', 16], ['sparkle_burst', 20], ['inferno_blast', 26], ['solar_lance', 30]],
    desc: 'Its huge ears glow with sunlight and its tail burns like a little torch. Desert travellers follow it home at night.',
    deco(m) {
      const flame = [0xfff2a0, 0xffd040, 0xff9a2a];
      for (const s of [-1, 1]) { const e = m.byName[s < 0 ? 'earL' : 'earR']; recolor(m, (c) => (c === 0xffb8a0 ? [0xffd040, 0.7] : null), [s < 0 ? 'earL' : 'earR']); for (let k = 0; k < 3; k++) e.set(M(-5 - (k > 1 ? 1 : 0), s), 17 + k, 5, flame[k], 1); }
      const T = m.byName.tail; recolor(m, (c) => (c === 0x3a2418 ? [0xff9a2a, 0.9] : null), ['tail']); for (let k = 0; k < 4; k++) T.set(-1 + (k % 2), 8 + k, -10 - Math.floor(k / 2), flame[Math.min(2, k)], 1);
      const B = m.byName.body; for (const z of [-3, 0, 3]) { const y = topY(B, 0, z); if (y !== null) B.set(0, y, z, 0xffd040, 0.6).set(-1, y, z, 0xffd040, 0.6); }
    } },
  { from: 'scarabix', id: 'sunscarab', name: 'Sunscarab', level: 22, types: ['stone', 'lumen'],
    moves: [['pounce', 1], ['shard_volley', 1], ['brace', 6], ['rock_roll', 11], ['stone_wall', 16], ['prism_ray', 22], ['solar_lance', 28], ['quake', 32]],
    desc: 'Instead of a ball of sand it now pushes a tiny glowing sun. Wherever it walks, the night is a little less dark.',
    deco(m) {
      recolor(m, (c) => (c === 0xe8cc8a || c === 0xd8b878 || c === 0xfff0c0 ? [0xff9a2a, 0.9] : c === 0x1e5a6a ? 0x2a4a8a : c === 0x2a7a8a ? 0x3a5aa8 : null));
      const Bl = m.byName.ball; Bl.paint((x, y, z) => (Bl.surface(x, y, z) && hsh(x, y, z, 3) < 0.4 ? [0xffd040, 1] : null));
      const B = m.byName.body; for (const [x, z] of [[-3, -2], [2, -2], [-3, 1], [2, 1]]) { const y = topY(B, x, z); if (y !== null) B.set(x, y, z, 0xffd24a, 0.5); }
    } },
  { from: 'cobrette', id: 'cobraja', name: 'Cobraja', level: 24, types: ['shade', 'ember'],
    moves: [['gloom_pulse', 1], ['pounce', 1], ['shadow_bite', 9], ['fade_out', 13], ['phantom_grip', 17], ['flame_wheel', 24], ['nightmare_wave', 28], ['inferno_blast', 32]],
    desc: 'A royal cobra with a hood striped in gold and lapis blue. Pharaohs once wore little golden cobras like it on their crowns.',
    deco(m) {
      const H = m.byName.head; H.paint((x, y, z) => (z === 2 && y >= 5 ? ((y % 2) ? 0xffd24a : 0x2a5ad8) : null));
      for (const x of [-2, -1, 0, 1]) H.set(x, 12, 4, 0xffd24a, 0.4); H.set(-1, 13, 4, 0xd8402a, 0.6).set(0, 13, 4, 0xd8402a, 0.6);
      recolor(m, (c) => (c === 0xc8a050 ? 0xd8b048 : c === 0x2a2420 ? 0x2a3a8a : null), ['body']);
    } },

  { from: 'cinderbat', id: 'infernabat', name: 'Infernabat', level: 16,
    moves: [['gloom_pulse', 1], ['cinder_spit', 1], ['quick_dash', 6], ['shadow_bite', 17], ['flame_wheel', 12], ['fade_out', 22], ['nightmare_wave', 26], ['inferno_blast', 30]],
    desc: 'Flames dance on the tips of its huge wings. A flock of Infernabats over the volcano looks like a firework show.',
    deco(m) {
      const H = m.byName.head, flame = [0xfff2a0, 0xffd040, 0xff9a2a];
      for (const [x, h] of [[-1, 3], [0, 3], [-2, 2], [1, 2]]) { const y = topY(H, x, 3); if (y === null) continue; for (let k = 1; k <= h; k++) H.set(x, y + k, 3, flame[Math.min(2, k - 1)], 1); }
      for (const s of [-1, 1]) { const w = m.byName[s < 0 ? 'wingL' : 'wingR']; for (const [x, z] of [[-15, 1], [-16, 0], [-15, -1], [-12, -5], [-8, -5], [-4, -5], [-16, 2], [-17, 1]]) w.set(M(x, s), 0, z, flame[(x + z + 30) % 3], 1); }
      const t = m.part('tailF', { parent: 'body', pivot: [0, 0, -3], anim: { type: 'tail', amp: 0.4, speed: 4 } }); for (let k = 0; k < 4; k++) t.set(-1, -Math.floor(k * 0.5), -4 - k, flame[Math.min(2, k)], 1).set(0, -Math.floor(k * 0.5), -4 - k, flame[Math.min(2, k)], 1);
    } },
  { from: 'magmallow', id: 'moltenmound', name: 'Moltenmound', level: 16,
    moves: [['pounce', 1], ['cinder_spit', 1], ['rock_roll', 12], ['flame_wheel', 16], ['body_slam', 20], ['brace', 6], ['heat_haze', 24], ['inferno_blast', 30]],
    desc: 'It has toasted for so long that a little volcano grew on its head. Lava bubbles out of the top whenever it laughs.',
    deco(m) {
      recolor(m, (c) => (c === 0xf4ead8 ? 0xe8d4b0 : c === 0xe0b070 ? 0x8a5a30 : c === 0xc8904a ? 0x6a4224 : c === 0xa86a30 ? 0x4a2c18 : null), ['body']);
      const B = m.byName.body;
      for (const [x, z, len] of [[-4, 0, 4], [3, -1, 3], [0, 3, 5], [-2, -4, 4], [2, 2, 3]]) { const y = topY(B, x, z); if (y === null) continue; for (let k = 0; k < len; k++) { let zz = z; while (zz < 6 && B.has(x, y - k, zz + 1)) zz++; B.set(x, y - k, zz, [0xff6a1a, 0xff9a2a, 0xffc040][k % 3], 1); } }
      for (let y = 10; y <= 12; y++) { const r = 3.2 - (y - 10) * 0.9; for (let x = -4; x <= 3; x++) for (let z = -4; z <= 3; z++) { const d = Math.hypot(x + 0.5, z + 0.5); if (d > r) continue; const hot = d < r - 1.2 && y === 12; B.set(x, y, z, hot ? 0xffc040 : 0x4a2c18, hot ? 1 : 0); } }
      B.set(-1, 13, -1, 0xffd040, 1).set(0, 13, 0, 0xff9a2a, 1);
    } },
  { from: 'obsidillo', id: 'basaltitan', name: 'Basaltitan', level: 18,
    moves: [['pounce', 1], ['shard_volley', 1], ['shadow_bite', 12], ['rock_roll', 16], ['stone_wall', 20], ['brace', 7], ['quake', 26], ['nightmare_wave', 32]],
    desc: 'Tall basalt columns have grown along its back. It can stand still for days, and travellers mistake it for a rocky hill.',
    deco(m) {
      recolor(m, (c, g) => (c === 0x2a2036 ? 0x3a3a44 : c === 0x4a3a62 ? 0x50505c : g > 0 && c === 0xb07aff ? [0xff8a2a, 0.9] : null), ['body', 'tail']);
      const B = m.byName.body; const col = [0x4a4a54, 0x5a5a66, 0x6a6a74];
      for (let z = -5; z <= 3; z += 2) for (const x of [-2, 0]) { const y = topY(B, x, z); if (y === null) continue; const h = 2 + Math.floor(hsh(x, 0, z, 7) * 3); for (let k = 1; k <= h; k++) { B.set(x, y + k, z, col[(k + x + z + 20) % 3]); B.set(x + 1, y + k, z, col[(k + x + z + 21) % 3]); } B.set(x, y + 1, z + 1, 0xff7a2a, 0.9); }
      for (const [n, x] of [['legFL', -3], ['legFR', 2]]) m.byName[n].set(x, 0, 4, 0xe8e0d0).set(x, 0, 5, 0xe8e0d0);
    } },
  { from: 'scorchsnail', id: 'geyserell', name: 'Geyserell', level: 18,
    moves: [['spout_shot', 1], ['cinder_spit', 1], ['bubble_beam', 13], ['magma_burrow', 17], ['mist_veil', 21], ['tidal_rest', 8], ['hydro_cannon', 28]],
    desc: 'A steaming geyser shoots out of its shell every hour, right on time. Other Voxlings gather round for a warm shower.',
    deco(m) {
      const S = m.byName.shell; recolor(m, (c) => (c === 0xff8a2a ? [0x7ff6ff, 0.8] : c === 0xffd040 || c === 0xffc040 || c === 0xff9a2a ? [0xd8fbff, 1] : null), ['shell']);
      for (let y = 10; y <= 15; y++) { S.set(-1, y, -2, 0xd8fbff, 0.9).set(0, y, -1, 0x9ff4ff, 0.8); if (y > 12) { S.set(-2, y, -2, 0xc8f4ff, 0.7).set(1, y, -1, 0xc8f4ff, 0.7); } }
      for (let x = -5; x <= 4; x++) for (let z = -6; z <= 3; z++) { const d = Math.hypot(x + 0.5, z + 1.5); if (d > 3.6 && d <= 4.6 && hsh(x, 3, z, 9) < 0.7) S.set(x, 3, z, [0x5a9a3a, 0x6aaa45, 0x4a8a30][Math.floor(hsh(x, 3, z, 2) * 3)]); }
    } },
  { from: 'mossybara', id: 'bloomybara', name: 'Bloomybara', level: 14,
    moves: [['pounce', 1], ['thorn_lash', 1], ['pollen_storm', 15], ['seed_bomb', 18], ['body_slam', 22], ['leafmend', 8], ['petal_dance', 28]],
    desc: 'When a Mossybara is truly happy, its moss bursts into a garden. Butterflies follow it everywhere it naps.',
    deco(m) {
      const B = m.byName.body, H = m.byName.head, F = m.byName.flower; const petals = [0xffb6d0, 0xfff07a, 0xffffff, 0xff8fb6], leaf = [0x4f9a40, 0x6fbe4a, 0x3f8a32];
      for (const [x, z, k] of [[-3, -5, 0], [1, -4, 1], [-2, -1, 2], [2, 1, 3], [-3, 3, 1], [0, -2, 0], [1, 4, 2]]) { const y = topY(B, x, z); if (y === null) continue; for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) B.set(x + dx, y + 1, z + dz, petals[k], 0.2); B.set(x, y + 1, z, 0xffd84a, 0.45); }
      B.paint((x, y, z, c) => (y >= 10 && B.surface(x, y, z) && hsh(x, y, z, 21) < 0.5 ? leaf[Math.floor(hsh(x, y, z, 3) * 3)] : null));
      for (const [x, z] of [[-4, 6], [3, 6]]) { H.set(x, 14, z, 0x5aa648); for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) H.set(x + dx, 15, z + dz, 0xfff07a, 0.25); H.set(x, 15, z, 0xff9a3a, 0.4); }
      for (let x = -4; x <= 3; x++) for (let z = 6; z <= 13; z++) { const d = (x + 0.5) ** 2 + (z - 9.5) ** 2; if (d > 5 && d < 13) F.set(x, 15, z, d < 8.5 ? 0xff8fb6 : 0xffc8dc, 0.15); }
    } },
  { from: 'cindermole', id: 'magmole', name: 'Magmole', level: 14, types: ['ember', 'stone'],
    moves: [['pounce', 1], ['cinder_spit', 1], ['magma_burrow', 15], ['rock_roll', 17], ['flame_wheel', 20], ['stoke', 8], ['inferno_blast', 28]],
    desc: 'Its back has cooled into basalt plates with lava glowing in the cracks. It can tunnel through solid rock in seconds.',
    deco(m) {
      const B = m.byName.body, H = m.byName.head; const rock = [0x2a2422, 0x3a3230, 0x4a403c], lava = [0xff6a1a, 0xff9a2a, 0xffc040];
      for (let z = -6; z <= 4; z += 2) { const y = topY(B, -1, z); if (y === null) continue; const h = z > -3 && z < 3 ? 4 : 3; for (let k = 1; k <= h; k++) for (const x of [-2, -1, 0, 1]) { if ((x === -2 || x === 1) && k > h - 2) continue; const seam = x === -1 || x === 0 ? k === h || k === 1 : false; B.set(x, y + k, z, seam ? lava[(k + z + 9) % 3] : rock[(k + z + 9) % 3], seam ? 1 : 0); } }
      B.paint((x, y, z, c, ) => (B.surface(x, y, z) && y > 4 && hsh(x, y, z, 17) < 0.08 ? [lava[2], 1] : null));
      H.set(-1, 9, 9, rock[1]).set(0, 9, 9, rock[1]).set(-1, 10, 9, lava[2], 1).set(0, 10, 9, lava[0], 1).set(-1, 11, 10, lava[2], 1);
    } },
  { from: 'splatypus', id: 'torrentypus', name: 'Torrentypus', level: 14,
    moves: [['pounce', 1], ['spout_shot', 1], ['riptide_slam', 15], ['bubble_beam', 18], ['quick_dash', 21], ['tidal_rest', 8], ['hydro_cannon', 28]],
    desc: 'It rides waterfalls upstream just for fun. The glowing stripes on its back pulse like waves.',
    deco(m) {
      const B = m.byName.body, H = m.byName.head, T = m.byName.tail; const fin = 0x5fc6e6, finD = 0x2f8fc0, glow = 0x9ff4ff;
      for (let z = -4; z <= 3; z++) { const y = topY(B, -1, z); if (y === null) continue; const h = Math.max(1, Math.round(3.4 - Math.abs(z + 0.5) * 0.7)); for (let k = 1; k <= h; k++) for (const x of [-1, 0]) B.set(x, y + k, z, k === h ? glow : fin, k === h ? 0.6 : 0.15); }
      for (let z = 6; z <= 9; z++) { const y = topY(H, -1, z); if (y !== null) for (const x of [-1, 0]) { H.set(x, y + 1, z, fin, 0.2); if (z > 6 && z < 9) H.set(x, y + 2, z, glow, 0.6); } }
      for (let x = -5; x <= 4; x++) T.set(x, 4, -13, Math.abs(x + 0.5) > 3 ? glow : finD, Math.abs(x + 0.5) > 3 ? 0.6 : 0);
      for (let x = -4; x <= 3; x++) T.set(x, 4, -14, glow, 0.6);
      B.paint((x, y, z, c) => (B.surface(x, y, z) && y >= 6 && c === 0x5fc6e6 ? [glow, 0.4] : null));
    } },
  { from: 'coilmoth', id: 'stormmoth', name: 'Stormmoth', level: 16, types: ['volt', 'gale'],
    moves: [['coil_zap', 1], ['wind_slice', 1], ['static_storm', 16], ['gust_wing', 19], ['spark_fang', 22], ['charge_up', 8], ['thunder_crash', 30]],
    desc: 'Storm clouds gather wherever it flies. Lightning flickers along the jagged edges of its wings.',
    deco(m) {
      recolor(m, (c) => (c === 0xfff3b0 ? 0xbcd0ff : c === 0xd8b44a ? 0x3a4aa8 : c === 0x5ef0ff ? [0xfff06a, 1] : c === 0xf2ead2 ? 0x2a3050 : c === 0xf7f0dc ? 0x3a4270 : c === 0xffd23f ? [0xfff06a, 0.6] : null));
      for (const s of [-1, 1]) {
        const wf = m.byName[s < 0 ? 'wingFL' : 'wingFR'];
        for (const [x, z] of [[-15, 3], [-16, 4], [-17, 4], [-16, 5], [-15, 6], [-17, 6], [-18, 7], [-14, 7], [-13, 8], [-12, 8], [-14, -3], [-15, -4], [-16, -4]]) wf.set(M(x, s), 1, z, 0xfff06a, 1);
        const a = m.byName[s < 0 ? 'antL' : 'antR']; a.set(M(-4, s), 9, 9, 0x8a7040).set(M(-5, s), 10, 9, 0xfff06a, 1);
      }
    } },
  { from: 'shardstag', id: 'geostag', name: 'Geostag', level: 16, types: ['stone', 'lumen'],
    moves: [['headbonk', 1], ['shard_volley', 1], ['brace', 9], ['boulder_drop', 17], ['sparkle_burst', 20], ['stone_wall', 24], ['quake', 30]],
    desc: 'Its crystal antlers are said to hold the starlight of a thousand winters. Golden veins sparkle in its stony hide.',
    deco(m) {
      const B = m.byName.body; const cry = 0xb07cff, cryL = 0xe0c8ff;
      for (const s of [-1, 1]) { const a = m.byName[s < 0 ? 'antlerL' : 'antlerR']; for (const [x, y, z, t] of [[-4, 25, 8, 0], [-5, 26, 8, 0], [-5, 27, 7, 1], [-6, 26, 9, 0], [-7, 27, 9, 1], [-3, 25, 6, 0], [-3, 26, 5, 1], [-6, 25, 10, 0], [-6, 26, 11, 1], [-2, 23, 12, 0], [-2, 24, 13, 1]]) a.set(M(x, s), y, z, t ? cryL : cry, t ? 1 : 0.85); }
      for (const [x, z, h] of [[-1, -4, 3], [0, -1, 2], [-1, 2, 3], [-2, -2, 2], [1, 1, 2]]) { const y = topY(B, x, z); if (y === null) continue; for (let k = 1; k <= h; k++) B.set(x, y + k, z, k === h ? cryL : cry, k === h ? 1 : 0.8); }
      B.paint((x, y, z, c) => (B.surface(x, y, z) && c !== cry && c !== cryL && hsh(x, y, z, 11) < 0.05 ? [0xffe08a, 0.7] : null));
    } },
  { from: 'frostlop', id: 'blizzlop', name: 'Blizzlop', level: 14,
    moves: [['pounce', 1], ['rime_breath', 1], ['hailshard', 15], ['ice_fang', 18], ['quick_dash', 21], ['brace', 7], ['blizzard_burst', 28]],
    desc: 'It wears a crown of ice that never melts. One thump of its big foot can start a snowfall.',
    deco(m) {
      const H = m.byName.head; const ice = 0x9fd8ff, iceL = 0xd8f4ff;
      for (const [x, h] of [[-3, 1], [-2, 2], [-1, 3], [0, 3], [1, 2], [2, 1]]) { const y = topY(H, x, 4); if (y === null) continue; for (let k = 1; k <= h; k++) H.set(x, y + k, 4, k === h ? iceL : ice, 0.7); }
      for (let x = -5; x <= 4; x++) for (let z = 0; z <= 7; z++) { const d = ((x + 0.5) / 4.6) ** 2 + ((z - 3.5) / 3.8) ** 2; if (d < 1 && d > 0.45) { H.set(x, 6, z, 0xffffff); if (d > 0.7 && hsh(x, 6, z, 5) < 0.5) H.set(x, 7, z, 0xf4f8ff); } }
      for (const s of [-1, 1]) { const e = m.byName[s < 0 ? 'earL' : 'earR']; for (const z of [3, 4, 5]) { e.set(M(-5, s), 4, z, ice, 0.6); e.set(M(-4, s), 4, z, ice, 0.6); } e.set(M(-5, s), 3, 4, iceL, 1).set(M(-4, s), 3, 4, iceL, 1); }
    } },
  { from: 'propellid', id: 'cyclonid', name: 'Cyclonid', level: 16, types: ['gale', 'stone'],
    moves: [['wind_slice', 1], ['pounce', 1], ['tempest_spin', 15], ['rock_roll', 18], ['gust_wing', 21], ['tailwind', 8], ['hurricane', 29]],
    desc: 'An armored flyer with twin rotors. It can hover perfectly still in the middle of a hurricane.',
    deco(m) {
      const B = m.byName.body, P = m.byName.prop, H = m.byName.head;
      B.paint((x, y, z) => (y >= 1 && B.surface(x, y, z) ? ((Math.abs(x + 0.5) + Math.abs(z + 0.5)) % 4 < 1 ? 0x9aaaa6 : 0x3a6a64) : null));
      for (let k = 0; k < 3; k++) { const a = ((k + 0.5) / 3) * Math.PI * 2; for (let r = 1; r <= 7; r++) { const x = Math.round(Math.cos(a) * r - 0.5), z = Math.round(Math.sin(a) * r - 0.5); P.set(x, 5, z, r >= 6 ? 0xffd86a : 0xdfe8ee, r >= 6 ? 0.5 : 0); } }
      P.box(-1, 5, -1, 0, 5, 0, 0x8a8f98);
      H.set(-1, 2, 8, 0x9aaaa6).set(0, 2, 8, 0x9aaaa6).set(-1, 3, 8, 0x9aaaa6).set(-1, 4, 9, 0xffd86a, 0.6);
    } },
  { from: 'hollowisp', id: 'duskwisp', name: 'Duskwisp', level: 16, types: ['shade', 'ember'],
    moves: [['gloom_pulse', 1], ['pounce', 1], ['phantom_grip', 15], ['flame_wheel', 18], ['shadow_bite', 21], ['fade_out', 24], ['nightmare_wave', 29]],
    desc: 'A crown of ghostly flame flickers on its head. It guides lost travellers home through the dark woods.',
    deco(m) {
      const B = m.byName.body; const fl = [0xff7a3a, 0xffb04a, 0xc48cff, 0x9a5cff];
      for (let x = -3; x <= 2; x++) for (let z = -3; z <= 2; z++) { if (hsh(x, 9, z, 2) < 0.35) continue; const h = 1 + Math.floor(hsh(x, 8, z, 4) * 3.2); for (let k = 0; k < h; k++) B.set(x, 8 + k, z, fl[(k + ((x + z + 20) % 2) * 2) % 4], 1); }
      recolor(m, (c) => (c === 0x8a5cff ? [0xff8a3a, 1] : null), ['orb0', 'orb1', 'orb2']);
      recolor(m, (c, g) => (c === 0xc48cff && g >= 1 ? [0xffb04a, 1] : null), ['body']);
      for (let k = 3; k < 5; k++) { const o = m.part('orb' + k, { parent: 'body', pivot: [0, 2 + k, 0], anim: { type: 'orbit', speed: 1.2 + k * 0.3, phase: k * 1.7 } }); o.box(-8, 2 + k, -1, -7, 3 + k, 0, 0xc48cff, 0.9); }
    } },
  { from: 'prismite', id: 'prismaria', name: 'Prismaria', level: 18,
    moves: [['prism_ray', 1], ['pounce', 1], ['static_storm', 18], ['sparkle_burst', 20], ['dazzle', 23], ['mend_glow', 9], ['solar_lance', 30]],
    desc: 'A ring of light spins around it, splitting every sunbeam into rainbows.',
    deco(m) {
      const B = m.byName.body; const pal = [0xbff3ff, 0xd8c8ff, 0xffd6f5, 0xfff7c0, 0xc8ffe0];
      for (let y = 4; y <= 7; y++) { B.set(-1, y, -1, pal[y % 5], 0.8); if (y < 6) { B.set(0, y, -1, pal[(y + 1) % 5], 0.7); B.set(-1, y, 0, pal[(y + 2) % 5], 0.7); B.set(0, y, 0, pal[(y + 3) % 5], 0.7); } }
      for (let y = -4; y >= -7; y--) { B.set(-1, y, -1, pal[(-y) % 5], 0.8); if (y > -6) { B.set(0, y, 0, pal[(-y + 2) % 5], 0.7); B.set(-1, y, 0, pal[(-y + 1) % 5], 0.7); } }
      const halo = m.part('halo', { parent: 'body', pivot: [0, 0, 0], anim: { type: 'spin', speed: 1.1 } });
      for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2; halo.set(Math.round(Math.cos(a) * 7.5 - 0.5), 0, Math.round(Math.sin(a) * 7.5 - 0.5), pal[k % 5], 1); }
    } },
  { from: 'pufflet', id: 'puffjarl', name: 'Puffjarl', level: 16,
    moves: [['gust_wing', 1], ['rime_breath', 1], ['tailwind', 14], ['feather_dance', 18], ['hurricane', 22], ['blizzard_burst', 26]],
    desc: 'The chief of the sea cliffs. The feathery horns on its head make it look just like a little Viking.',
    deco(m) {
      const H = m.byName.head; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) H.set(M(-3 - (k > 1 ? 1 : 0), s), 12 + k, 1 - Math.floor(k / 2), 0xf2ead8);
      H.paint((x, y, z) => (y === 12 && z <= 2 && z >= -1 && Math.abs(x + 0.5) <= 3 && !H.has(x, y + 1, z) ? [0xffd24a, 0.2] : null));
      recolor(m, (c) => (c === 0xff5a2a ? 0xff3a2a : null));
    } },
  { from: 'frostpup', id: 'frostfang', name: 'Frostfang', level: 18, types: ['frost', 'shade'],
    moves: [['ice_fang', 1], ['shadow_bite', 1], ['hailshard', 16], ['roar', 20], ['nightmare_wave', 24], ['blizzard_burst', 28]],
    desc: 'A great frost wolf with a mane of ice crystals. It runs with the northern lights on the darkest nights.',
    deco(m) {
      recolor(m, (c) => (c === 0xeef2f6 ? 0xd8e4f0 : c === 0xc8d4e0 ? 0x8a9ab8 : null));
      const B = m.byName.body; spikes(B, -0.5, 7, 1, (x, y, z) => y >= 8 && z >= -1, 2, 0xbfeeff, 0x8fe8ff, 0.7, 5);
    } },
  { from: 'trundle', id: 'boulderoll', name: 'Boulderoll', level: 17,
    moves: [['rock_roll', 1], ['seed_bomb', 1], ['stone_wall', 15], ['boulder_drop', 18], ['quake', 22], ['solar_lance', 28]],
    desc: 'A little tree has taken root on its mossy back. It rolls down mountainsides for fun, and the tree never falls off.',
    deco(m) {
      const B = m.byName.body; const y0 = topY(B, -1, 0); if (y0 === null) return;
      for (let y = y0 + 1; y <= y0 + 4; y++) B.set(-1, y, 0, 0x6a4a2a);
      for (let x = -4; x <= 3; x++) for (let y = y0 + 4; y <= y0 + 7; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(x + 0.5, (y - y0 - 5.5) * 1.3, z); if (d <= 3.2 && hsh(x, y, z, 9) < 0.92) B.set(x, y, z, hsh(x, y, z, 2) < 0.2 ? 0xffd24a : 0x4f9a30, hsh(x, y, z, 2) < 0.2 ? 0.3 : 0); }
    } },
  { from: 'runebug', id: 'runescarab', name: 'Runescarab', level: 20,
    moves: [['prism_ray', 1], ['shard_volley', 1], ['dazzle', 16], ['mend_glow', 18], ['solar_lance', 24], ['aurora_gale', 28]],
    desc: 'Its golden-edged shell shines with three bright runes. Travellers follow its light through the darkest pine woods.',
    deco(m) {
      const B = m.byName.body; B.paint((x, y, z) => (B.surface(x, y, z) && y === 3 ? 0xffc83a : null));
      const H = m.byName.head; for (let k = 0; k < 3; k++) H.set(-1, 5 + k, 6 + k, k === 2 ? 0x6af6ff : 0x1a2228, k === 2 ? 1 : 0);
      recolor(m, (c, gl) => (c === 0x6af6ff && gl > 0.5 ? [0xb8fbff, 1] : null));
    } },
  { from: 'narwhisk', id: 'glaciwhisk', name: 'Glaciwhisk', level: 16, types: ['tide', 'frost'],
    moves: [['spout_shot', 1], ['headbonk', 1], ['riptide_slam', 14], ['ice_fang', 18], ['bubble_beam', 21], ['tidal_rest', 9], ['blizzard_burst', 28]],
    desc: 'Its horn has turned to living ice. Pods of Glaciwhisk sing beneath the frozen sea.',
    deco(m) {
      recolor(m, (c) => (c === 0x5d7fa8 ? 0x8fc8e8 : c === 0x4a6890 ? 0x6aa8d8 : c === 0xf3ead6 ? [0xd8f6ff, 0.5] : c === 0xc8bca0 ? [0x9fe0ff, 0.5] : null));
      const Hn = m.byName.horn; for (let z = 17; z <= 19; z++) Hn.set(-1, 1, z, 0xd8f6ff, 0.7);
      const B = m.byName.body; for (const z of [-4, -1, 2]) { const y = topY(B, -1, z); if (y === null) continue; const h = z === -1 ? 3 : 2; for (let k = 1; k <= h; k++) B.set(-1, y + k, z, k > 1 ? 0xd8f6ff : 0x9fe0ff, 0.6); }
    } },
  { from: 'capling', id: 'fungrove', name: 'Fungrove', level: 14, types: ['bloom', 'lumen'],
    moves: [['pounce', 1], ['rootbind', 1], ['pollen_storm', 16], ['sparkle_burst', 18], ['spore_cloud', 22], ['leafmend', 7], ['solar_lance', 30]],
    desc: 'Tiny mushrooms sprout on its giant cap and glow like lanterns. Forest Voxlings gather under it when it rains.',
    deco(m) {
      const C = m.byName.cap;
      recolor(m, (c) => (c === 0x2f8f9e ? 0x6a3fb8 : c === 0x7ffff0 ? [0xffe07a, 1] : null), ['cap']);
      for (let x = -8; x <= 7; x++) for (let z = -8; z <= 7; z++) { const d = (x + 0.5) ** 2 + (z + 0.5) ** 2; if (d <= 7.6 * 7.6 && d > 6.6 * 6.6) C.set(x, 7, z, 0x6a3fb8); }
      for (const [x, z, h, col] of [[-4, -2, 2, 0x7ffff0], [3, 1, 3, 0xffe07a], [0, -5, 2, 0xff9ae0], [-2, 4, 1, 0x7ffff0]]) { const y = topY(C, x, z); if (y === null) continue; for (let k = 1; k <= h; k++) C.set(x, y + k, z, 0xefe3c8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) C.set(x + a, y + h + 1, z + b, a === 0 && b === 0 ? 0xffffff : col, 0.9); }
    } },
  { from: 'twinklefir', id: 'evergleam', name: 'Evergleam', level: 16,
    moves: [['thorn_lash', 1], ['prism_ray', 1], ['pollen_storm', 15], ['seed_bomb', 18], ['sparkle_burst', 22], ['mend_glow', 8], ['petal_dance', 28]],
    desc: 'A grand little tree wrapped in golden garland. Its star shines bright enough to guide travellers home. Holiday special.',
    deco(m) {
      const B = m.byName.body, S = m.byName.star;
      B.paint((x, y, z, c) => (B.surface(x, y, z) && !B.has(x, y + 1, z) && hsh(x, y, z, 13) < 0.45 && B.get(x, y, z)[4] === 0 ? 0xf4f8ff : null));
      for (let k = 0; k < 64; k++) { const t = k / 64; const y = 3 + Math.round(t * 9.5); const a = t * Math.PI * 5; const r = (14 - y) * 0.4 + 1.25; B.set(Math.round(Math.cos(a) * r - 0.5), y, Math.round(Math.sin(a) * r - 0.5), k % 3 ? 0xffd24a : 0xfff6e0, 0.8); }
      for (const [x, y, z] of [[-3, 15, 0], [2, 15, 0], [-1, 17, 0], [0, 17, 0], [-1, 18, 0], [-2, 16, 0], [1, 16, 0]]) S.set(x, y, z, 0xffe680, 1.3);
    } },
  { from: 'giftling', id: 'parcelord', name: 'Parcelord', level: 16,
    moves: [['pounce', 1], ['headbonk', 1], ['prism_ray', 14], ['quick_dash', 18], ['roar', 20], ['body_slam', 24], ['brace', 8]],
    desc: 'A royal present with a golden bow. Legend says it holds exactly what you wished for, if only it would sit still. Holiday special.',
    deco(m) {
      recolor(m, (c) => (c === 0xc8202a ? 0x5a2aa8 : c === 0xa81820 ? 0x4a1f90 : c === 0x7a1018 ? 0x2a1050 : null));
      const L = m.byName.lid; for (const [x, y, z] of [[-4, 12, 0], [-4, 13, 0], [-3, 14, 0], [-2, 13, 0], [3, 12, 0], [3, 13, 0], [2, 14, 0], [1, 13, 0], [-1, 12, 0], [0, 12, 0], [-1, 12, 1], [0, 12, -1]]) L.set(x, y, z, 0xffd24a, 0.6);
      const B = m.byName.body; for (const [x, y, z] of [[-4, 6, 1], [3, 6, -2], [-2, 3, 3], [1, 7, -4]]) B.set(x, y, z, 0x7ffff0, 1);
    } },
  { from: 'jinglehoof', id: 'jinglestag', name: 'Jinglestag', level: 16,
    moves: [['pounce', 1], ['wind_slice', 1], ['rime_breath', 6], ['tempest_spin', 16], ['ice_fang', 18], ['tailwind', 10], ['hurricane', 26], ['blizzard_burst', 30]],
    desc: 'Golden bells ring on its great antlers as it bounds through the snowy woods. Herds are led by the one with the loudest bells. Holiday special.',
    deco(m) {
      const B = m.byName.body;
      for (const s of [-1, 1]) { const a = m.byName[s < 0 ? 'antlerL' : 'antlerR']; for (const [x, y, z, t] of [[-5, 26, 7, 0], [-6, 27, 7, 1], [-7, 26, 9, 0], [-8, 27, 9, 1], [-4, 26, 6, 0], [-4, 27, 5, 1], [-3, 24, 12, 0], [-3, 25, 13, 1]]) a.set(M(x, s), y, z, t ? 0xfff2c0 : 0xdcc8a0, t ? 0.4 : 0);
        for (const [x, y, z] of [[-6, 26, 7], [-8, 26, 9], [-4, 26, 5]]) a.set(M(x, s), y - 1, z, 0xffd24a, 0.9); }
      for (let x = -5; x <= 4; x++) for (let y = 8; y <= 14; y++) if (B.has(x, y, 2) && B.surface(x, y, 2)) B.set(x, y, 2, 0xc8202a);
      for (const z of [-3, 0, 3]) { B.set(-5, 10, z, 0xffd24a, 0.9); B.set(4, 10, z, 0xffd24a, 0.9); }
    } },
  { from: 'waddlefrost', id: 'emperfrost', name: 'Emperfrost', level: 14,
    moves: [['pounce', 1], ['spout_shot', 1], ['rime_breath', 6], ['riptide_slam', 14], ['hailshard', 18], ['body_slam', 21], ['brace', 9], ['blizzard_burst', 28]],
    desc: 'A proud penguin with a golden collar and an icy crown. It leads its colony through the coldest blizzards. Holiday special.',
    deco(m) {
      const H = m.byName.head, B = m.byName.body;
      H.paint((x, y, z) => (y >= 11 && y <= 13 && z >= 0 && z <= 2 && Math.abs(x + 0.5) >= 2 && H.surface(x, y, z) ? 0xffc83a : null));
      B.paint((x, y, z) => (y >= 8 && y <= 9 && z >= 1 && B.surface(x, y, z) && Math.abs(x + 0.5) < 3 ? 0xfff2c8 : null));
      for (const [x, h] of [[-2, 1], [-1, 2], [0, 2], [1, 1]]) { const y = topY(H, x, 0); if (y === null) continue; for (let k = 1; k <= h; k++) H.set(x, y + k, 0, 0x9fe8ff, 0.8); }
      for (let y = 3; y <= 9; y++) B.set(1, y, -4, 0xd8202a).set(2, y, -4, 0xd8202a);
    } },
  { from: 'sparkit', id: 'boltail', name: 'Boltail', level: 16,
    moves: [['pounce', 1], ['coil_zap', 1], ['quick_dash', 6], ['spark_fang', 15], ['static_storm', 19], ['charge_up', 10], ['thunder_crash', 28]],
    desc: 'Its tail stores enough lightning to light up a whole village. It runs so fast that thunder can never catch it.',
    deco(m) {
      recolor(m, (c) => (c === 0x3f6fa0 ? 0x2f4f8a : c === 0x2c5078 ? 0x1f3866 : null));
      const T = m.byName.tail, H = m.byName.head;
      for (const [x, y, z, w] of [[0, 12, -12, 0], [-1, 13, -12, 0], [-1, 14, -13, 0], [0, 15, -13, 1], [0, 16, -14, 0], [-1, 17, -14, 1], [-1, 12, -13, 1], [0, 13, -13, 1]]) T.set(x, y, z, w ? 0xffffff : 0xffd23a, 1);
      for (const [x, y, z] of [[-4, 11, 5], [3, 11, 5], [-4, 10, 4], [3, 10, 4], [-3, 12, 4], [2, 12, 4], [-1, 12, 4], [0, 13, 4]]) H.set(x, y, z, 0xffd23a, 0.7);
      for (const n of ['legFL', 'legFR', 'legBL', 'legBR']) m.byName[n].paint((x, y) => (y === 2 ? [0xffd23a, 0.5] : null));
    } },
  { from: 'thornhog', id: 'brambleback', name: 'Brambleback', level: 16, types: ['bloom', 'shade'],
    moves: [['pounce', 1], ['thorn_lash', 1], ['rootbind', 11], ['seed_bomb', 16], ['shadow_bite', 19], ['bramble_lash', 23], ['brace', 7], ['petal_dance', 28]].filter(([k]) => k !== 'bramble_lash'),
    desc: 'Its leafy quills have grown into thorny brambles with glowing berries. Only its best friends are allowed to pet it.',
    deco(m) {
      const B = m.byName.body;
      recolor(m, (c) => (c === 0x4f8a3a || c === 0x5f9e44 || c === 0x3f7a30 || c === 0x4a8236 ? 0x3a4a34 : c === 0x8ac860 ? [0xb07aff, 0.5] : c === 0xff5a7a ? [0xc060ff, 0.9] : null), ['body']);
      spikes(B, 0, 4, -0.5, (x, y, z) => y >= 6 && z < 3, 3, 0x2a3626, 0xd8b0ff, 0.6, 9);
    } },
  { from: 'mudsnout', id: 'bogboar', name: 'Bogboar', level: 15,
    moves: [['pounce', 1], ['spout_shot', 1], ['shard_volley', 10], ['riptide_slam', 16], ['rock_roll', 19], ['body_slam', 22], ['brace', 6], ['quake', 30]],
    desc: 'Moss and smooth stones have grown on its muddy back. It is very gentle, but nothing can push it over.',
    deco(m) {
      recolor(m, (c) => (c === 0xd8a090 ? 0x9a6a50 : c === 0xb87e70 ? 0x7a5040 : c === 0xf0b4a4 ? 0xc89a88 : null));
      const B = m.byName.body, H = m.byName.head;
      B.paint((x, y, z) => (y >= 8 && B.surface(x, y, z) && hsh(x, y, z, 3) < 0.6 ? [0x5f8a3a, 0x6f9a45, 0x4f7a30][Math.floor(hsh(x, y, z, 8) * 3)] : null));
      for (let z = -4; z <= 3; z += 2) { const y = topY(B, -1, z); if (y === null) continue; B.set(-1, y + 1, z, 0x8a8a90).set(0, y + 1, z, 0x9a9aa0).set(-1, y + 1, z + 1, 0x7a7a80).set(0, y + 2, z, 0xa8a8ae); }
      for (const s of [-1, 1]) H.set(M(-3, s), 5, 9, 0xeae2d2).set(M(-3, s), 6, 10, 0xeae2d2).set(M(-3, s), 7, 10, 0xfaf6ee);
    } },
  { from: 'glimmerfly', id: 'radiawing', name: 'Radiawing', level: 18, types: ['lumen', 'gale'],
    moves: [['prism_ray', 1], ['wind_slice', 1], ['pollen_storm', 14], ['sparkle_burst', 18], ['gust_wing', 21], ['dazzle', 24], ['mend_glow', 8], ['solar_lance', 30]],
    desc: 'Its golden wings shine like a sunrise. Seeing one is said to bring a whole day of good luck.',
    deco(m) {
      recolor(m, (c) => (c === 0x5a4ab8 ? [0xffd24a, 0.6] : c === 0xff9ae0 ? [0xfff2c8, 0.5] : null), ['wingFL', 'wingFR', 'wingBL', 'wingBR']);
      for (const s of [-1, 1]) { const wf = m.byName[s < 0 ? 'wingFL' : 'wingFR']; for (const [x, z] of [[-14, 3], [-15, 3], [-16, 2], [-14, 6], [-15, 7], [-13, 9], [-12, 10], [-10, 10], [-14, 0], [-15, -1]]) wf.set(M(x, s), 0, z, 0xffe680, 1); }
      const t = m.part('streamer', { parent: 'body', pivot: [0, -1, -4], anim: { type: 'tail', amp: 0.4, speed: 3 } });
      for (let k = 0; k < 7; k++) { const y = -1 - Math.floor(k * 0.4); t.set(-1, y, -5 - k, k % 2 ? 0xfff2c8 : 0xffd24a, 0.8); t.set(0, y, -5 - k, k % 2 ? 0x7ae8ff : 0xffd24a, 0.8); }
    } },
];
function makeEvolution(b, e) {
  const k = e.boost || 1.3, st = b.base; const thin = (list) => (list ? list.map(([bi, w]) => [bi, Math.max(1, Math.round(w * 0.15))]) : list);
  const sp = Object.assign({}, b, {
    id: e.id, name: e.name, types: e.types || b.types, rarity: Math.min(4, (b.rarity || 1) + 1),
    base: { hp: Math.round(st.hp * k), atk: Math.round(st.atk * k), def: Math.round(st.def * k), spd: Math.round(st.spd * (k - 0.06)) },
    catchRate: +(b.catchRate * 0.5).toFixed(3), moves: e.moves, size: +(b.size * (e.grow || 1.28)).toFixed(3), speed: b.speed * 1.05,
    spawn: thin(b.spawn), xspawn: thin(b.xspawn), lspawn: thin(b.lspawn), nspawn: thin(b.nspawn), espawn: thin(b.espawn), group: [1, 1], minLevel: e.level, evoFrom: b.id, evo: null, hover: b.hover ? b.hover * 1.1 : b.hover,
    cry: Object.assign({}, b.cry, { base: Math.round(b.cry.base * 0.78), len: b.cry.len * 1.2 }),
    desc: e.desc, build(m) { b.build(m); e.deco(m); },
  });
  b.evo = { to: e.id, level: e.level };
  return sp;
}
for (const e of EVOLUTIONS) { const i = SPECIES.findIndex((x) => x.id === e.from); SPECIES.splice(i + 1, 0, makeEvolution(SPECIES[i], e)); }
export const SPECIES_BY_ID = {}; SPECIES.forEach((s, i) => { s.index = i + 1; SPECIES_BY_ID[s.id] = s; });
export const STARTERS = ['mossybara', 'cindermole', 'splatypus'];
// the right form of a species for a given level (trainers' Voxlings evolve, young ones stay small)
export function formForLevel(id, level) {
  let sp = SPECIES_BY_ID[id]; if (!sp) return id;
  while (sp.evoFrom && level < sp.minLevel) sp = SPECIES_BY_ID[sp.evoFrom];
  while (sp.evo && level >= sp.evo.level) sp = SPECIES_BY_ID[sp.evo.to];
  return sp.id;
}
export const evoOf = (sp) => (sp && sp.evo ? SPECIES_BY_ID[sp.evo.to] : null);
export const preEvoOf = (sp) => (sp && sp.evoFrom ? SPECIES_BY_ID[sp.evoFrom] : null);

export function statsFor(sp, level) {
  const b = sp.base; const L = level;
  return { hp: Math.floor((b.hp * 2 * L) / 50 + L + 12), atk: Math.floor((b.atk * 2 * L) / 50 + 6), def: Math.floor((b.def * 2 * L) / 50 + 6), spd: Math.floor((b.spd * 2 * L) / 50 + 6) };
}
export function movesAt(sp, level) { const ms = sp.moves.filter(([, l]) => l <= level).map(([id]) => id); return ms.slice(-4); }
export const xpToNext = (lvl) => Math.round(12 * Math.pow(lvl, 1.55));
export function makeMon(speciesId, level, opts = {}) {
  const sp = SPECIES_BY_ID[speciesId]; const st = statsFor(sp, level);
  return { uid: Math.random().toString(36).slice(2, 10), species: speciesId, level, xp: 0, hp: st.hp, radiant: !!opts.radiant, caughtAt: Date.now(), moves: movesAt(sp, level) };
}
export function monStats(mon) { return statsFor(SPECIES_BY_ID[mon.species], mon.level); }
