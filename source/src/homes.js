// Houses and your base. Craft a house kit (Bag → Crafting → Houses) from blocks you mined and crafted, aim at the
// ground and it builds itself in front of you. Your first house becomes your base: night monsters don't come near,
// weapons and explosions can't break what you built (you can still change it block by block), you wake up there if
// you get knocked out, and pets you send home go there. A kennel, a cat house, a dragon roost and a fenced pet garden
// give each pet its own place at the base.
import * as THREE from 'three';
import { B, IS_SOLID, ITEMS, isLeaves, isLog, BLOCKS } from './blocks.js';
import { W, D, H, SEA } from './world.js';
import { rand } from './util.js';

// w = width (across), d = depth (front to back), h = how tall it gets above the floor
export const KITS = {
  kit_cabin: { k: 'cabin', name: 'Cozy Cabin', house: true, w: 7, d: 7, h: 10 },
  kit_cottage: { k: 'cottage', name: 'Stone Cottage', house: true, w: 7, d: 7, h: 11 },
  kit_longhouse: { k: 'longhouse', name: 'Viking Longhouse', house: true, w: 7, d: 11, h: 10 },
  kit_kennel: { k: 'kennel', name: 'Dog Kennel', pet: 'hera', w: 3, d: 3, h: 6 },
  kit_cathouse: { k: 'cathouse', name: 'Cat House', pet: 'cats', w: 3, d: 3, h: 8 },
  kit_roost: { k: 'roost', name: 'Dragon Roost', pet: 'dragon', w: 7, d: 7, h: 11 },
  kit_garden: { k: 'garden', name: 'Pet Garden', pet: 'garden', w: 11, d: 11, h: 3 },
};
const BY_K = Object.fromEntries(Object.entries(KITS).map(([item, v]) => [v.k, Object.assign({ item }, v)]));
const tv = new THREE.Vector3();
const FLOWERS = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_PINK];

// a gable roof running front to back over a building `hw` blocks either side of the middle, starting at height y0
function gable(put, hw, d, y0, roof, fill, over = 1) {
  for (let k = 0; k <= hw + over; k++) {
    const y = y0 + k; const off = hw + over - k;
    for (let v = -over; v < d + over; v++) { put(-off, v, y, roof); if (off) put(off, v, y, roof); }
    if (off > 0 && fill) for (const v of [0, d - 1]) for (let u = -off + 1; u < off; u++) put(u, v, y, fill);
  }
}
// every design writes blocks with put(u, v, y, block): u across (0 = middle), v from the front wall (0) to the back,
// y up from the floor (0 = the floor itself)
const DESIGNS = {
  cabin(put, hash) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.PLANKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; const corner = Math.abs(u) === hw && (v === 0 || v === d - 1); for (let y = 1; y <= 4; y++) put(u, v, y, corner ? B.OAK_LOG : y === 4 ? B.OAK_LOG : B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR);
    for (const u of [-2, 2]) put(u, 0, 2, B.GLASS); for (const s of [-1, 1]) { put(s * hw, 2, 2, B.GLASS); put(s * hw, 4, 2, B.GLASS); } put(-1, d - 1, 2, B.GLASS); put(1, d - 1, 2, B.GLASS);
    gable(put, hw, d, 5, B.DARK_PLANKS, B.PLANKS);
    put(-2, 4, 1, B.CLOTH_RED); put(-2, 5, 1, B.CLOTH_WHITE); put(2, 5, 1, B.BOOKSHELF); put(2, 5, 2, B.LANTERN); put(1, 5, 1, B.BOOKSHELF);
    put(0, 2, 0, B.CLOTH_YELLOW); put(0, 3, 0, B.CLOTH_YELLOW); put(2, 2, 1, B.PLANKS); put(2, 2, 2, B.LANTERN);
    for (const u of [-1, 1]) put(u, -1, 1, B.TORCH); for (let v = -3; v <= -1; v++) put(0, v, 0, B.GRAVEL);
    void hash;
  },
  cottage(put) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.STONE_BRICKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; for (let y = 1; y <= 4; y++) put(u, v, y, y === 1 ? B.COBBLE : B.STONE_BRICKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR);
    for (const u of [-2, 2]) put(u, 0, 2, B.GLASS); for (const s of [-1, 1]) put(s * hw, 3, 2, B.GLASS); put(-1, d - 1, 2, B.GLASS);
    gable(put, hw, d, 5, B.DARK_PLANKS, B.STONE_BRICKS);
    // a fireplace with a chimney poking through the roof
    put(2, 5, 1, B.BRICKS); put(1, 5, 1, B.BRICKS); put(2, 4, 1, B.BRICKS); put(2, 5, 2, B.LANTERN); for (let y = 3; y <= 11; y++) put(2, 5, y, B.BRICKS);
    put(-2, 4, 1, B.CLOTH_BLUE); put(-2, 5, 1, B.CLOTH_WHITE); put(-2, 2, 1, B.BOOKSHELF); put(-2, 2, 2, B.LANTERN);
    for (let v = 1; v <= 4; v++) put(0, v, 0, B.CLOTH_RED); for (let v = -3; v <= -1; v++) put(0, v, 0, B.COBBLE); for (const u of [-1, 1]) put(u, -1, 1, B.FLOWER_RED);
  },
  longhouse(put) {
    const hw = 3, d = 11;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.DARK_PLANKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; const corner = Math.abs(u) === hw && (v === 0 || v === d - 1); for (let y = 1; y <= 3; y++) put(u, v, y, corner ? B.PINE_LOG : y === 3 ? B.CARVED_WOOD : B.DARK_PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR); put(-1, 0, 1, B.CARVED_WOOD); put(1, 0, 1, B.CARVED_WOOD); put(-1, 0, 2, B.CARVED_WOOD); put(1, 0, 2, B.CARVED_WOOD);
    // round shields on the walls
    for (const v of [3, 7]) { put(-hw, v, 2, B.CLOTH_RED); put(hw, v, 2, B.CLOTH_BLUE); }
    gable(put, hw, d, 4, B.THATCH, B.DARK_PLANKS);
    put(0, -1, 9, B.CARVED_WOOD); put(0, -1, 10, B.CARVED_WOOD); put(0, d, 9, B.CARVED_WOOD); put(0, d, 10, B.CARVED_WOOD);
    // a fire pit in the middle and benches down the sides
    for (const [u, v] of [[-1, 5], [1, 5], [0, 4], [0, 6]]) put(u, v, 0, B.COBBLE); put(0, 5, 1, B.LANTERN);
    for (let v = 2; v <= 8; v++) { if (v === 5) continue; put(-2, v, 1, B.PLANKS); put(2, v, 1, B.PLANKS); }
    put(-2, 9, 1, B.CLOTH_RED); put(-2, 9, 2, B.AIR); put(2, 9, 1, B.CLOTH_BLUE);
    for (const u of [-1, 1]) put(u, -1, 1, B.TORCH);
  },
  kennel(put) {
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 0, B.PLANKS);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) { if (Math.abs(u) < 1 && v === 1) continue; for (let y = 1; y <= 2; y++) put(u, v, y, B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 1, 0, B.CLOTH_YELLOW);
    gable(put, 1, 3, 3, B.CLOTH_RED, B.PLANKS);
    put(1, -1, 1, B.FLOWER_YELLOW);
  },
  cathouse(put) {
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 0, B.PLANKS);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) { if (Math.abs(u) < 1 && v === 1) continue; for (let y = 1; y <= 2; y++) put(u, v, y, B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 1, 0, B.CLOTH_PINK);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 3, (u + v) % 2 ? B.CLOTH_PINK : B.CLOTH_PURPLE);
    for (const u of [-1, 1]) for (const v of [0, 2]) { put(u, v, 4, B.OAK_LOG); put(u, v, 5, B.OAK_LOG); }
    gable(put, 1, 3, 6, B.CLOTH_PURPLE, null);
    // a scratching post to climb
    for (let y = 1; y <= 3; y++) put(2, 1, y, B.CANVAS); put(-2, -1, 1, B.FLOWER_PINK);
  },
  roost(put) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, Math.abs(u) === hw || v === 0 || v === d - 1 ? B.COBBLE : B.THATCH);
    for (const u of [-hw, hw]) for (const v of [0, d - 1]) for (let y = 1; y <= 5; y++) put(u, v, y, B.OAK_LOG);
    for (const u of [-hw, hw]) for (let v = 0; v < d; v++) put(u, v, 5, B.OAK_LOG);
    gable(put, hw, d, 6, B.THATCH, null);
    // a straw nest with soft golden cushions to sleep on
    for (let u = -2; u <= 2; u++) for (let v = 1; v <= 5; v++) { const r = Math.hypot(u, v - 3); if (r > 1.6 && r < 2.6) put(u, v, 1, B.THATCH); }
    for (const [u, v] of [[0, 3], [-1, 3], [1, 3], [0, 2], [0, 4]]) put(u, v, 0, B.CLOTH_YELLOW);
    put(-hw, -1, 1, B.TORCH); put(hw, -1, 1, B.TORCH);
  },
  garden(put, hash) {
    const hw = 5, d = 11;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) {
      const edge = Math.abs(u) === hw || v === 0 || v === d - 1; put(u, v, 0, B.GRASS);
      if (edge) { if (v === 0 && Math.abs(u) <= 1) continue; put(u, v, 1, (u + v) % 2 === 0 ? B.OAK_LOG : B.PLANKS); continue; }
      const h = hash(u, v); if (h < 0.1) put(u, v, 1, FLOWERS[Math.floor(h * 50) % FLOWERS.length]); else if (h < 0.16) put(u, v, 1, B.TALL_GRASS);
    }
    put(3, 7, 0, B.WATER); put(3, 8, 0, B.WATER); put(2, 7, 0, B.STONE_BRICKS); put(2, 8, 0, B.STONE_BRICKS); put(3, 7, 1, B.AIR); put(3, 8, 1, B.AIR);
    put(-3, 8, 1, B.BERRY_BUSH); put(-2, 8, 1, B.BERRY_BUSH);
  },
};
// where each pet likes to be inside its building (u, v, y, wander radius)
const SPOTS = { kennel: [0, 1, 1, 2.5], cathouse: [0, 1, 1, 2.5], roost: [0, 3, 1, 2], garden: [0, 5, 1, 3.6], cabin: [0, -3, 1, 4], cottage: [0, -3, 1, 4], longhouse: [0, -3, 1, 4] };

export class Homes {
  constructor(g) { this.g = g; this.list = []; this.base = null; this.jobs = []; }
  load(o) {
    this.list = (o && Array.isArray(o.list) ? o.list : []).filter((s) => BY_K[s.k]).map((s) => this.frame(s));
    this.base = o && o.base ? o.base : null; this.attach();
  }
  toJSON() { return { base: this.base, list: this.list.map(({ k, ox, oz, fy, fx, fz }) => ({ k, ox, oz, fy, fx, fz })) }; }
  // turn a saved building into its world footprint
  frame(s) {
    const K = BY_K[s.k]; const rx = s.fz, rz = -s.fx; const hw = (K.w - 1) / 2; const over = s.k === 'garden' ? 0 : 1;
    const xs = [], zs = []; for (const u of [-hw - over, hw + over]) for (const v of [-over - (s.k === 'cabin' || s.k === 'cottage' ? 3 : 1), K.d - 1 + over]) { xs.push(s.ox + u * rx + v * s.fx); zs.push(s.oz + u * rz + v * s.fz); }
    return Object.assign({}, s, { rx, rz, box: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: s.fy - 1, y1: s.fy + K.h + 1 } });
  }
  at(s, u, v) { return [s.ox + u * s.rx + v * s.fx, s.oz + u * s.rz + v * s.fz]; }
  has(k) { return this.list.some((s) => s.k === k); }
  // the pets' home becomes your base (and their own buildings, once built)
  attach() {
    const g = this.g; if (!g.pets || !this.base) return;
    g.pets.home = this.yard(); for (const p of g.pets.list) if (!p.with) p.goHomeNow();
  }
  yard() { const b = this.base; return { x: b.x, y: b.y, z: b.z }; }
  spotFor(id) {
    if (!this.base) return null;
    const want = id === 'hera' ? 'kennel' : id === 'dragon' ? 'roost' : id === 'maisie' || id === 'dora' ? 'cathouse' : null;
    const s = (want && this.list.find((q) => q.k === want)) || this.list.find((q) => q.k === 'garden'); const off = id === 'maisie' ? -0.6 : id === 'dora' ? 0.6 : 0;
    if (s) { const [u, v, y, r] = SPOTS[s.k]; const [x, z] = this.at(s, u + off, v); return { x: x + 0.5, y: s.fy + y, z: z + 0.5, r }; }
    const o = { hera: [0.2, 1.6], maisie: [-1.2, -0.4], dora: [1.2, 0.6], dragon: [-4, 3] }[id] || [0, 0]; const b = this.base; return { x: b.x + o[0], y: b.y, z: b.z + o[1], r: 4 };
  }
  protects(x, y, z) { for (const s of this.list) { const b = s.box; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0 && y <= b.y1) return true; } return false; }
  nearBase(x, z, r) { const b = this.base; return !!b && (x - b.x) ** 2 + (z - b.z) ** 2 < r * r; }
  respawnSpot() { if (!this.base) return null; const b = this.base; const f = this.g.world.floorBelow(b.x, b.y + 4, b.z, 12); return { x: b.x, y: (f > 0 ? f : b.y) + 0.1, z: b.z }; }
  // ---------------------------------------------------------------- building
  place(item, bt) {
    const g = this.g, w = g.world, K = KITS[item]; if (!K) return false;
    if (this.jobs.length) { g.ui.toast('Hang on, still building the last one!', 'fail'); return false; }
    if (!bt || bt.ny !== 1) { g.ui.toast('Aim at the ground where you want to build it', 'fail'); return false; }
    if (K.pet && !this.base) { g.ui.toast('Build a house first: it becomes your base. Then build pet homes next to it!', 'fail'); return false; }
    // face the way you are looking, snapped to north / south / east / west
    const P = g.player.pos; let fx = bt.x + 0.5 - P.x, fz = bt.z + 0.5 - P.z; if (Math.abs(fx) > Math.abs(fz)) { fx = Math.sign(fx); fz = 0; } else { fz = Math.sign(fz) || 1; fx = 0; }
    // it builds in front of you: if you're standing where its front path would go, it slides further away
    const fy = bt.y; let s = null, b = null;
    for (let k = 0; k <= 8; k++) { s = this.frame({ k: K.k, ox: bt.x + fx * (1 + k), oz: bt.z + fz * (1 + k), fy, fx, fz }); b = s.box; if (!(P.x > b.x0 - 0.4 && P.x < b.x1 + 1.4 && P.z > b.z0 - 0.4 && P.z < b.z1 + 1.4)) break; }
    if (K.pet && !this.nearBase((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 40)) { g.ui.toast(`Build the ${K.name} near your base (it is ${Math.round(Math.hypot(this.base.x - P.x, this.base.z - P.z))} blocks away)`, 'fail'); return false; }
    if (b.x0 < 3 || b.z0 < 3 || b.x1 > W - 4 || b.z1 > D - 4 || b.y1 > H - 2) { g.ui.toast('Too close to the edge of the world', 'fail'); return false; }
    if (fy <= SEA) { g.ui.toast('Find some dry land to build on', 'fail'); return false; }
    // not inside gyms, camp, the World Tree or other special places, and not on top of something you already built
    const c = w.camp; let lo = 1e9, hi = -1e9, wet = 0, n = 0;
    // the real ground height (trees and plants don't count: they get cleared away when it builds)
    const ground = (x, z) => { for (let y = Math.min(H - 2, fy + 8); y >= Math.max(1, fy - 24); y--) { const q = w.get(x, y, z); if (q === B.WATER || (IS_SOLID[q] && !isLeaves(q) && !isLog(q))) return y; } return -1; };
    for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) {
      if (w.arenaAt(x, z, 0) || (x - c.x) ** 2 + (z - c.z) ** 2 < 100 || this.list.some((q) => x >= q.box.x0 && x <= q.box.x1 && z >= q.box.z0 && z <= q.box.z1)) { g.ui.toast('Something special is already here. Try another spot!', 'fail'); return false; }
      if (!g.combat.safeCell(x, fy + 1, z) && !(g.pets && g.pets.home && (x - g.pets.home.x) ** 2 + (z - g.pets.home.z) ** 2 < 16)) { g.ui.toast('You can\'t build here. Try another spot!', 'fail'); return false; }
      const top = ground(x, z); n++; if (w.get(x, Math.max(top, 0), z) === B.WATER || top < SEA) wet++; if (top >= 0) { lo = Math.min(lo, top); hi = Math.max(hi, top); }
    }
    if (wet > n * 0.3) { g.ui.toast('Too much water here. Find dry land!', 'fail'); return false; }
    if (hi - fy > 5 || fy - lo > 6) { g.ui.toast('This spot is too bumpy. Find somewhere flatter!', 'fail'); return false; }
    if (P.x > b.x0 - 0.4 && P.x < b.x1 + 1.4 && P.z > b.z0 - 0.4 && P.z < b.z1 + 1.4 && P.y < b.y1 + 1) { g.ui.toast('Step back so it has room to build!', 'fail'); return false; }
    if (!g.inv.take(item)) return false;
    // what to build: clear the space, lay a foundation down to the ground, then the building itself from the bottom up
    const plan = new Map(); const hash = (u, v) => ((Math.sin(u * 127.1 + v * 311.7 + fy * 74.7) * 43758.5453) % 1 + 1) % 1;
    DESIGNS[K.k]((u, v, y, blk) => { const [x, z] = this.at(s, u, v); plan.set(`${x},${fy + y},${z}`, [x, fy + y, z, blk]); }, hash);
    const clears = [], found = [], build = [];
    for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) {
      for (let y = fy + 1; y <= b.y1; y++) { const cur = w.get(x, y, z); if (cur !== B.AIR && !plan.has(`${x},${y},${z}`) && BLOCKS[cur].hardness >= 0) clears.push([x, y, z, B.AIR]); }
      if (plan.has(`${x},${fy},${z}`)) for (let y = fy - 1; y >= Math.max(1, fy - 8); y--) { const cur = w.get(x, y, z); if (IS_SOLID[cur] && cur !== B.WATER) break; found.push([x, y, z, K.k === 'garden' ? B.DIRT : B.COBBLE]); }
    }
    for (const p of plan.values()) build.push(p);
    clears.sort((a, z) => z[1] - a[1]); found.sort((a, z) => a[1] - z[1]); build.sort((a, z) => a[1] - z[1]);
    const all = [...clears, ...found, ...build]; const per = Math.max(10, Math.ceil(all.length / 90));
    this.jobs.push({ s, K, item, all, i: 0, per, t: 0 }); g.audio.sfx('crate');
    g.ui.toast(`Building your ${K.name}…`, 'bonus', g.itemIcon(item));
    return true;
  }
  update(dt) {
    const g = this.g, w = g.world; const job = this.jobs[0]; if (!job) return;
    job.t += dt; const cols = new Set();
    for (let k = 0; k < job.per && job.i < job.all.length; k++, job.i++) {
      const [x, y, z, b] = job.all[job.i]; w.setBlock(x, y, z, b); cols.add(x * D + z);
      if (b !== B.AIR && Math.random() < 0.25) g.vfx.burst('sparkle', tv.set(x + 0.5, y + 0.5, z + 0.5), 1);
    }
    for (const c of cols) g.updateMapPixel(Math.floor(c / D), c % D);
    if (job.i % (job.per * 4) < job.per) g.audio.sfx('place');
    if (job.i >= job.all.length) { this.jobs.shift(); this.finish(job); }
  }
  finish(job) {
    const g = this.g; const { s, K } = job; this.list.push(s);
    const [cx, cz] = this.at(s, 0, Math.floor(K.d / 2)); g.vfx.burst('success', tv.set(cx + 0.5, s.fy + 2, cz + 0.5), 50, { speed: 1 }); g.audio.sfx('fanfare');
    if (K.house && !this.base) {
      const [yx, yz] = this.at(s, 0, -3); this.base = { x: yx + 0.5, y: s.fy + 1, z: yz + 0.5, k: s.k };
      g.ui.banner(`Your ${K.name} is ready!`, 'This is now your base: pets you send home wait here', 4200);
      setTimeout(() => g.ui.hint('Build a Dog Kennel, a Cat House, a Dragon Roost or a Pet Garden next to it and your pets move in! (Bag → Crafting → Houses)', 10000), 4500);
      this.attach(); g.quests && g.quests.add('craft', 1);
    } else if (K.house) g.ui.banner(`Your ${K.name} is ready!`, 'Another house for your base', 3400);
    else {
      const who = K.pet === 'hera' ? 'Hera has her own kennel!' : K.pet === 'cats' ? 'Maisie and Dora moved in!' : K.pet === 'dragon' ? (g.pets && g.pets.dragon ? `${g.pets.dragon.name} has a roost to sleep in!` : 'Ready for when you have a dragon!') : 'The pets can play in the garden';
      g.ui.banner(`${K.name} built!`, who, 3600);
      if (g.pets) for (const p of g.pets.list) if (!p.with) p.goHomeNow();
      if (K.pet === 'cats' && g.pets && !g.pets.catsWith) g.pets.metCats = true;
    }
    g.save && g.save();
  }
  // the Pets tab: what is at your base and how far away it is
  summaryHTML(P) {
    const g = this.g; const item = (k, label) => `<span style="margin-right:12px;color:${this.has(k) ? '#7dffb2' : '#9fb0cc'}">${this.has(k) ? '✓' : '·'} ${label}</span>`;
    if (!this.base) return `<div class="basebox"><b style="font-size:16px">🏠 Build your own base</b><div style="font-size:13px;color:#d0dbf0;font-weight:700;margin-top:6px;line-height:1.5">Craft a house kit in <b>Bag → Crafting → Houses</b> using blocks you mined and crafted (planks, stone, glass…). Pick it in your hotbar and ${g.touchUI && g.touchUI.on ? 'tap Build' : 'right-click the ground'}: it builds itself! Your first house becomes your base, and pets you send home go there.</div></div>`;
    const b = this.base; const dd = Math.round(Math.hypot(b.x - P.x, b.z - P.z)); const dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((Math.atan2(b.x - P.x, -(b.z - P.z)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
    return `<div class="basebox"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:16px">🏠 Your base${dd > 6 ? ` · ${dd} blocks ${dir}` : ' · you are here!'}</b>${dd > 12 ? '<button class="btn small primary" data-gobase="1">Go to my base</button>' : ''}</div>
      <div style="font-size:13px;font-weight:800;margin-top:8px">${item('kennel', 'Dog Kennel (Hera)')}${item('cathouse', 'Cat House (Maisie &amp; Dora)')}${item('roost', 'Dragon Roost')}${item('garden', 'Pet Garden')}</div>
      <div style="font-size:12px;color:#9fb0cc;font-weight:700;margin-top:6px">Night monsters stay away from your base, and weapons and explosions can't break your buildings. If you get knocked out you wake up here.</div></div>`;
  }
  goBase() {
    const g = this.g; const s = this.respawnSpot(); if (!s) return; if (g.riding) g.vehicles.dismount(true);
    g.post.flash(0.7); g.player.pos.set(s.x, s.y, s.z); g.player.vel.set(0, 0, 0); g.player.camInit = false; g.audio.sfx('shrine');
    if (g.pets) for (const p of g.pets.list) if (p.with) p.place(); g.respawnCompanion && g.respawnCompanion(); g.ui.toast('Home sweet home!', 'good');
  }
}
void rand; void ITEMS; void isLeaves;
