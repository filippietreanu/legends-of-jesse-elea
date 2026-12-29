// Farming: plant Wheat Seeds, Carrots and Pumpkin Seeds on grass or dirt and they grow in three stages (faster near
// water). Press E on a ripe crop to harvest it (it replants itself), or break it. Saplings grow into real trees.
import * as THREE from 'three';
import { B, IS_SOLID, IS_CROSS, isLeaves, ITEMS } from './blocks.js';
import { BIOME, W, D, H, SEA } from './world.js';
import { rand, randInt } from './util.js';

export const CROPS = {
  wheat: { name: 'wheat', blocks: [B.WHEAT_1, B.WHEAT_2, B.WHEAT_3], t: 40, give: [['wheat', 1, 3], ['wheat_seeds', 1, 2]], seed: 'wheat_seeds' },
  carrot: { name: 'carrots', blocks: [B.CARROT_1, B.CARROT_2, B.CARROT_3], t: 45, give: [['carrot', 2, 4]], seed: 'carrot' },
  pumpkin: { name: 'pumpkin', blocks: [B.PUMPKIN_1, B.PUMPKIN_2, B.PUMPKIN_3], t: 55, give: [['pumpkin', 1, 2], ['pumpkin_seeds', 1, 2]], seed: 'pumpkin_seeds' },
  tree: { name: 'tree', blocks: [B.SAPLING], t: 110, seed: 'sapling' },
};
const STAGE_OF = new Map(); for (const [k, c] of Object.entries(CROPS)) c.blocks.forEach((b, i) => STAGE_OF.set(b, [k, i]));
const SOIL = new Set([B.GRASS, B.DIRT, B.SNOW_GRASS, B.FARMLAND, B.CLAY]);
const tv = new THREE.Vector3();
export const isCrop = (b) => STAGE_OF.has(b);

export class Farm {
  constructor(g) { this.g = g; this.list = []; this.tick = 0; }
  load(arr) { this.list = Array.isArray(arr) ? arr.filter((c) => CROPS[c.k]).map((c) => ({ x: c.x, y: c.y, z: c.z, k: c.k, s: c.s || 0, t: c.t ?? CROPS[c.k].t, wet: null })) : []; }
  toJSON() { return this.list.map(({ x, y, z, k, s, t }) => ({ x, y, z, k, s, t: Math.round(t) })); }
  find(x, y, z) { return this.list.find((c) => c.x === x && c.y === y && c.z === z); }
  // can this seed go here? (aiming at the top of grass, dirt or farmland with room above)
  canPlant(item, bt) { const w = this.g.world; const k = ITEMS[item] && ITEMS[item].seed; if (!k || !bt || bt.ny !== 1) return false; if (!SOIL.has(bt.b)) return false; const above = w.get(bt.x, bt.y + 1, bt.z); return above === B.AIR || (IS_CROSS[above] && !isCrop(above) && above !== B.SAPLING); }
  plant(item, bt) {
    const g = this.g, w = g.world; const k = ITEMS[item].seed; const C = CROPS[k];
    if (!this.canPlant(item, bt)) { g.ui.toast('Plant it on top of grass or dirt', 'fail'); return false; }
    if (bt.y + 1 >= H - 1 || !g.combat.safeCell(bt.x, bt.y + 1, bt.z) && !(g.homes && g.homes.base)) { g.ui.toast('You can\'t plant here', 'fail'); return false; }
    if (!g.inv.take(item)) return false;
    if (k !== 'tree') w.setBlock(bt.x, bt.y, bt.z, B.FARMLAND);
    w.setBlock(bt.x, bt.y + 1, bt.z, C.blocks[0]); g.updateMapPixel(bt.x, bt.z);
    this.list.push({ x: bt.x, y: bt.y + 1, z: bt.z, k, s: 0, t: C.t * rand(0.85, 1.15), wet: null });
    g.audio.sfx('dig'); g.vfx.burst('dust', tv.set(bt.x + 0.5, bt.y + 1.1, bt.z + 0.5), 4, { color: [0.5, 0.35, 0.2] }); g.player.throwT = 0.25;
    if (!g._farmTip) { g._farmTip = true; g.ui.hint(k === 'tree' ? 'Your sapling will grow into a tree in a couple of minutes!' : 'Your seeds will grow in three steps. Plants near water grow faster! Press E on a ripe one to harvest it.', 8000); }
    g.quests && g.quests.add('craft', 0);
    return true;
  }
  isRipe(bt) { const s = bt && STAGE_OF.get(bt.b); return !!s && s[0] !== 'tree' && s[1] === 2; }
  // harvest a ripe crop with E: you get the food and it starts growing again
  harvest(bt) {
    const g = this.g, w = g.world; const [k] = STAGE_OF.get(bt.b); const C = CROPS[k]; let got = [];
    for (const [it, lo, hi] of C.give) { const n = randInt(lo, hi); if (it === C.seed && n <= 1) continue; const add = it === C.seed ? n - 1 : n; if (add > 0) { g.inv.add(it, add); got.push(`${add} ${ITEMS[it].name}`); } }
    w.setBlock(bt.x, bt.y, bt.z, C.blocks[0]); let c = this.find(bt.x, bt.y, bt.z); if (!c) { c = { x: bt.x, y: bt.y, z: bt.z, k, s: 0, t: 0, wet: null }; this.list.push(c); } c.s = 0; c.t = C.t * rand(0.85, 1.15);
    g.audio.sfx('pickup'); g.vfx.burst('leaf', tv.set(bt.x + 0.5, bt.y + 0.5, bt.z + 0.5), 8); g.ui.toast(`Harvested ${got.join(' and ')}!`, 'bonus', g.itemIcon(C.give[0][0])); g.quests && g.quests.add('pet', 0);
    return true;
  }
  // a crop was broken by hand: ripe ones give their food, unripe ones give the seed back
  breakDrop(h) {
    const g = this.g; const st = STAGE_OF.get(h.b); if (!st) return; const [k, s] = st; const C = CROPS[k];
    const i = this.list.findIndex((c) => c.x === h.x && c.y === h.y && c.z === h.z); if (i >= 0) this.list.splice(i, 1);
    if (k === 'tree') { g.inv.add('sapling', 1); return; }
    if (s === 2) { for (const [it, lo, hi] of C.give) { const n = randInt(lo, hi); g.inv.add(it, n); } g.ui.toast(`Harvested the ${C.name}!`, 'bonus', g.itemIcon(C.give[0][0])); }
    else { g.inv.add(C.seed, 1); g.ui.toast(`It wasn't ripe yet: you got the ${ITEMS[C.seed].name.toLowerCase()} back`, '', g.itemIcon(C.seed)); }
  }
  nearWater(x, y, z) { const w = this.g.world; for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (const dy of [-1, -2]) if (w.get(x + dx, y + dy, z + dz) === B.WATER) return true; return false; }
  update(dt) {
    this.tick -= dt; if (this.tick > 0) return; const step = 0.5 - this.tick; this.tick = 0.5;
    const g = this.g, w = g.world, P = g.player.pos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i]; const C = CROPS[c.k]; const b = w.get(c.x, c.y, c.z);
      if (b !== C.blocks[c.s]) { this.list.splice(i, 1); continue; }
      if (c.k !== 'tree' && c.s >= 2) continue;
      if (c.wet === null || Math.random() < 0.01) c.wet = this.nearWater(c.x, c.y, c.z);
      c.t -= step * (c.wet ? 1.6 : 1);
      if (c.t > 0) continue;
      const near = Math.hypot(c.x - P.x, c.z - P.z) < 48;
      if (c.k === 'tree') { this.list.splice(i, 1); this.growTree(c.x, c.y, c.z); continue; }
      c.s++; c.t = C.t * rand(0.85, 1.15); w.setBlock(c.x, c.y, c.z, C.blocks[c.s]);
      if (near) g.vfx.burst('sparkle', tv.set(c.x + 0.5, c.y + 0.6, c.z + 0.5), c.s === 2 ? 6 : 2);
    }
  }
  // a healing rain or a flower trail came by: this one shoots up to its next size
  grow(x, y, z) { const c = this.find(x, y, z); if (!c || (c.k !== 'tree' && c.s >= 2)) return false; c.t = 0; return true; }
  // a sapling becomes a tree that fits where it grew
  growTree(x, y, z) {
    const g = this.g, w = g.world; const bio = w.biomeAt(x, z);
    let log = B.OAK_LOG, leaf = B.OAK_LEAVES, h = randInt(4, 6), r = 2.3, pine = false;
    if (w.norse) { log = B.BIRCH_LOG; leaf = Math.random() < 0.5 ? B.AUTUMN_LEAVES : B.BIRCH_LEAVES; }
    else if (bio === BIOME.CHERRY) { log = B.CHERRY_LOG; leaf = B.CHERRY_LEAVES; }
    else if (bio === BIOME.AUTUMN) { log = B.OAK_LOG; leaf = B.AUTUMN_LEAVES; }
    else if (bio === BIOME.TUNDRA || bio === BIOME.SNOWPEAK || bio === BIOME.MOUNTAIN || w.xmas) { log = B.PINE_LOG; leaf = w.xmas ? B.SNOWY_PINE : B.PINE_LEAVES; pine = true; h = randInt(6, 8); }
    else if (bio === BIOME.FOREST && Math.random() < 0.4) { log = B.BIRCH_LOG; leaf = B.BIRCH_LEAVES; }
    if (w.egypt) {
      // on Sunsand a sapling grows into a date palm with drooping fronds
      h = randInt(5, 7); if (y + h + 3 >= H) h = Math.max(3, H - y - 4); const top = y + h; const cols2 = new Set([x * D + z]);
      const free2 = (bx, by, bz) => { const b = w.get(bx, by, bz); return b === B.AIR || (IS_CROSS[b] && !isCrop(b)) || isLeaves(b); };
      for (let i = 0; i < h; i++) w.setBlock(x, y + i, z, B.PALM_LOG);
      const put = (bx, by, bz) => { if (free2(bx, by, bz)) { w.setBlock(bx, by, bz, B.PALM_LEAVES); cols2.add(bx * D + bz); } };
      put(x, top, z); put(x, top + 1, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = dx && dz ? 3 : 4; for (let k = 1; k <= n; k++) { const yy = top - Math.max(0, k - 2) - (dx && dz ? 1 : 0); put(x + dx * k, yy, z + dz * k); if (k === n) put(x + dx * k, yy - 1, z + dz * k); } }
      for (const c of cols2) g.updateMapPixel(Math.floor(c / D), c % D);
      if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 40) { g.vfx.burst('leaf', tv.set(x + 0.5, y + h * 0.6, z + 0.5), 20, { speed: 1 }); g.vfx.burst('sparkle', tv, 12); g.audio.sfx('shrine'); g.ui.toast('Your sapling grew into a palm tree!', 'bonus'); }
      return;
    }
    if (y + h + 3 >= H) h = Math.max(3, H - y - 4);
    const free = (bx, by, bz) => { const b = w.get(bx, by, bz); return b === B.AIR || (IS_CROSS[b] && !isCrop(b)) || isLeaves(b); };
    const cols = new Set();
    if (pine) { for (let ly = 2; ly <= h + 1; ly++) { const rr = Math.max(0.6, (h + 1 - ly) * 0.45 + 0.6); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dz * dz <= rr * rr && (dx || dz || ly > h) && free(x + dx, y + ly, z + dz)) { w.setBlock(x + dx, y + ly, z + dz, leaf); cols.add((x + dx) * D + z + dz); } } }
    else { const cy = y + h - 1; for (let dx = -3; dx <= 3; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -3; dz <= 3; dz++) { const d = Math.hypot(dx, dy * 1.2, dz); if (d <= r + Math.random() * 0.5 && free(x + dx, cy + dy, z + dz)) { w.setBlock(x + dx, cy + dy, z + dz, leaf); cols.add((x + dx) * D + z + dz); } } }
    for (let i = 0; i < h; i++) w.setBlock(x, y + i, z, log);
    for (const c of cols) g.updateMapPixel(Math.floor(c / D), c % D); g.updateMapPixel(x, z);
    if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 40) { g.vfx.burst('leaf', tv.set(x + 0.5, y + h * 0.6, z + 0.5), 20, { speed: 1 }); g.vfx.burst('sparkle', tv, 12); g.audio.sfx('shrine'); g.ui.toast('Your sapling grew into a tree!', 'bonus'); }
  }
}
void IS_SOLID; void W; void SEA;
