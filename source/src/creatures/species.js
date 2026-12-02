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

export const SPECIES = [
  {
    id: 'mossybara', xspawn: [[BI.MEADOW, 10], [BI.CHERRY, 12], [BI.FOREST, 6]], name: 'Mossybara', types: ['bloom'], rarity: 1, base: { hp: 62, atk: 48, def: 60, spd: 38 }, catchRate: 0.7,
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
    id: 'cindermole', xspawn: [[BI.MOUNTAIN, 30], [BI.SNOWPEAK, 8]], name: 'Cindermole', types: ['ember'], rarity: 1, base: { hp: 54, atk: 62, def: 50, spd: 46 }, catchRate: 0.62,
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
    id: 'splatypus', xspawn: [[BI.BEACH, 30], [BI.RIVER, 40], [BI.OCEAN, 10]], name: 'Splatypus', types: ['tide'], rarity: 1, base: { hp: 58, atk: 50, def: 56, spd: 44 }, catchRate: 0.66,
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
    id: 'coilmoth', xspawn: [[BI.MEADOW, 12], [BI.FOREST, 14], [BI.CHERRY, 12]], name: 'Coilmoth', types: ['volt'], rarity: 2, base: { hp: 48, atk: 64, def: 42, spd: 70 }, catchRate: 0.48,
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
    id: 'shardstag', xspawn: [[BI.MOUNTAIN, 30], [BI.FOREST, 16], [BI.SNOWPEAK, 14]], name: 'Shardstag', types: ['stone'], rarity: 2, base: { hp: 66, atk: 66, def: 72, spd: 52 }, catchRate: 0.4,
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
    id: 'frostlop', xspawn: [[BI.MEADOW, 35], [BI.FOREST, 18], [BI.SNOWPEAK, 35], [BI.BEACH, 20], [BI.MOUNTAIN, 20]], name: 'Frostlop', types: ['frost'], rarity: 1, base: { hp: 56, atk: 52, def: 50, spd: 60 }, catchRate: 0.64,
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
    id: 'propellid', xspawn: [[BI.MEADOW, 12], [BI.BEACH, 14], [BI.MOUNTAIN, 18]], name: 'Propellid', types: ['gale'], rarity: 2, base: { hp: 50, atk: 56, def: 52, spd: 68 }, catchRate: 0.5,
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
    id: 'hollowisp', xspawn: [[BI.FOREST, 16], [BI.MEADOW, 10], [BI.CHERRY, 8]], name: 'Hollowisp', types: ['shade'], rarity: 2, base: { hp: 50, atk: 68, def: 46, spd: 62 }, catchRate: 0.42,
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
    id: 'prismite', xspawn: [[BI.CHERRY, 24], [BI.MEADOW, 8], [BI.SNOWPEAK, 10]], name: 'Prismite', types: ['lumen'], rarity: 3, base: { hp: 52, atk: 64, def: 58, spd: 64 }, catchRate: 0.34,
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
    id: 'narwhisk', xspawn: [[BI.OCEAN, 60]], name: 'Narwhisk', types: ['tide'], rarity: 2, base: { hp: 70, atk: 60, def: 58, spd: 48 }, catchRate: 0.48,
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
    id: 'capling', xspawn: [[BI.FOREST, 24], [BI.CHERRY, 12]], name: 'Capling', types: ['bloom'], rarity: 1, base: { hp: 52, atk: 46, def: 58, spd: 40 }, catchRate: 0.75,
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
    id: 'aurowl', xspawn: [[BI.SNOWPEAK, 6], [BI.MOUNTAIN, 2]], name: 'Aurowl', types: ['frost', 'lumen'], rarity: 5, base: { hp: 92, atk: 90, def: 84, spd: 86 }, catchRate: 0.07,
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
    id: 'twinklefir', name: 'Twinklefir', types: ['bloom', 'lumen'], rarity: 2, base: { hp: 60, atk: 54, def: 64, spd: 44 }, catchRate: 0.5, xmasOnly: true, noHat: true,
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
    id: 'giftling', name: 'Giftling', types: ['neutral'], rarity: 2, base: { hp: 58, atk: 60, def: 60, spd: 58 }, catchRate: 0.48, xmasOnly: true, noHat: true,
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
    id: 'jinglehoof', name: 'Jinglehoof', types: ['frost', 'gale'], rarity: 2, base: { hp: 64, atk: 62, def: 56, spd: 70 }, catchRate: 0.45, xmasOnly: true, noHat: true,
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
    id: 'waddlefrost', name: 'Waddlefrost', types: ['tide', 'frost'], rarity: 1, base: { hp: 66, atk: 54, def: 58, spd: 42 }, catchRate: 0.62, xmasOnly: true, noHat: true,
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
];
export const SPECIES_BY_ID = {}; SPECIES.forEach((s, i) => { s.index = i + 1; SPECIES_BY_ID[s.id] = s; });
export const STARTERS = ['mossybara', 'cindermole', 'splatypus'];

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
