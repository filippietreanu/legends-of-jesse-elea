// Everything can be blown up. What the weapons knock out of the village, the park, a gym or your own house is not saved with the island
// (world.hurt remembers what stood there), and in the night the builders come and put it all back. If you start building in a hole, that
// hole is yours and stays. Buildings that lose their footing come down in one piece and leave a heap of rubble, wood catches fire,
// and walls get black. Whoever fires works out what breaks, and tells the others exactly which blocks.
import * as THREE from 'three';
import { B, BLOCKS, IS_CROSS, IS_CUBE, IS_OPAQUE, IS_SOLID, isCrate, isLeaves, isLog, RAINBOW } from '../blocks.js';
import { W, D, H, SEA } from '../world.js';
import { clamp, rand, hash3 } from '../util.js';
import { Geo } from '../mesher.js';
import { Blobs, Flames, Soot, Rubble, Rings, SMOKE, DARK, DUST, WHITE } from './boomfx.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// blocks hold on to each other over an edge as well (that is how roofs are stepped). Down comes last, so that it is looked at first
const NB = []; for (const y of [1, 0, -1]) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n && n < 3) NB.push([x, y, z]); } NB.sort((a, b) => b[1] - a[1] || Math.abs(b[0]) + Math.abs(b[2]) - Math.abs(a[0]) - Math.abs(a[2]));
const set = (...L) => { const a = new Uint8Array(256); for (const b of L) if (b !== undefined) a[b] = 1; return a; };
// never harmed: water, the way into the pyramid, the World Tree, the rainbow bridge … whatever an adventure cannot do without
const NEVER = set(B.AIR, B.WATER, B.LAVA, B.BEDROCK, B.ORB_SHRINE, B.POTION_FLASK, B.PYRAMID_STONE, B.TOMB_SEAL, B.TOMB_GLYPH, B.RUNESTONE, B.ELDER_LOG, B.ELDER_LEAVES, B.GOLDEN_APPLE, B.BUNKER_STEEL, ...RAINBOW);
// the ground itself (it holds everything else up)
const EARTH = set(B.GRASS, B.DIRT, B.STONE, B.SAND, B.SNOW, B.SNOW_GRASS, B.ICE, B.GRAVEL, B.SANDSTONE, B.CLAY, B.LIMESTONE, B.GRANITE, B.MARBLE, B.BASALT, B.ASH, B.MAGMA_ROCK, B.OBSIDIAN, B.MUD, B.GLACIER, B.BEDROCK, B.COAL_ORE, B.IRON_ORE, B.COPPER_ORE, B.COBALT_ORE, B.SUN_ORE, B.RUBY_ORE, B.VERDITE_ORE, B.CRYSTAL, B.AMETHYST, B.FOSSIL_ORE, B.AMBER_ORE, B.CLOUD, B.LAVA, B.FARMLAND);
const WOODY = set(B.OAK_LOG, B.BIRCH_LOG, B.CHERRY_LOG, B.PINE_LOG, B.PALM_LOG, B.JUNGLE_LOG, B.BEECH_LOG, B.GNARLED_LOG, B.PLANKS, B.DARK_PLANKS, B.CARVED_WOOD, B.CARVED_OAK, B.TIMBER_WALL, B.THATCH, B.HAY, B.BOOKSHELF, B.DOCK_PLANK, B.ROOF_WOOD, B.ROOF_STRAW, B.FENCE_WOOD, B.CANVAS, B.OAK_LEAVES, B.BIRCH_LEAVES, B.AUTUMN_LEAVES, B.CHERRY_LEAVES, B.PINE_LEAVES, B.PALM_LEAVES, B.JUNGLE_LEAVES, B.FERN_LEAVES, B.CLOTH_WHITE, B.CLOTH_RED, B.CLOTH_ORANGE, B.CLOTH_YELLOW, B.CLOTH_GREEN, B.CLOTH_CYAN, B.CLOTH_BLUE, B.CLOTH_PURPLE, B.CLOTH_PINK, B.CLOTH_BLACK, B.BANNER_RED, B.CARPET_RED, B.IVY, B.SUNFLOWER, B.SUNFLOWER_STALK, B.TALL_GRASS, B.FERN, B.COBWEB);
const STAY = set(B.STONE_BRICKS, B.MOSSY_BRICKS, B.COBBLE, B.MOSSY_COBBLE, B.BRICKS, B.CASTLE_STONE, B.CASTLE_DARK, B.PLASTER_WHITE, B.PLASTER_BLUE, B.PLASTER_YELLOW, B.PLASTER_GREEN, B.PLASTER_PINK, B.SANDSTONE_BRICK, B.MUD_BRICK, B.MAGMA_BRICK, B.ICE_BRICK, B.DARK_BRICK, B.STONE, B.LIMESTONE, B.PLANKS, B.DARK_PLANKS, B.TIMBER_WALL, B.STREET, B.PAVING); // what a heap of rubble is made of
const r2 = (v) => Math.round(v * 100) / 100;

export class War {
  constructor(g) {
    this.g = g; const s = g.scene, small = g.touchCapable; this.small = small; this.blobs = new Blobs(s, small ? 90 : 170); this.flames = new Flames(s, small ? 40 : 90); this.soot = new Soot(s, small ? 800 : 1600); this.rubble = new Rubble(s, small ? 150 : 340); this.rings = new Rings(s);
    this.fires = []; this.smokes = []; this.pieces = []; this.targets = new Set(); this.healing = null; this.day = null; this.burnQ = []; this.burnT = 0; this.scare = []; this.thud = 0; this.rubble.onHit = (r) => { if (r.size > 0.4 && this.thud <= 0 && this.near(r, 40)) { this.thud = 0.07; g.audio.sfx('rockfall', clamp(1.1 - Math.hypot(r.x - g.player.pos.x, r.z - g.player.pos.z) / 40, 0.15, 1)); } };
  }
  get w() { return this.g.world; }
  near(p, d) { const P = this.g.player.pos; return Math.hypot(p.x - P.x, p.z - P.z) < d; }
  clear() { for (const k of ['blobs', 'flames', 'soot', 'rubble', 'rings']) this[k].clear(); for (const p of this.pieces) this.gone(p); this.pieces = []; this.fires = []; this.smokes = []; this.healing = null; this.day = null; this.burnQ = []; this.scare = []; this.targets.clear(); for (let k = 0; k < 3; k++) if (this.g.lights) this.g.lights.clearExtra('fire' + k); }

  // ---------------------------------------------------------------- what may break, and for how long
  // 0: never. 1: for good (a hole you dug with TNT in the wild). 2: until tomorrow morning
  zones(x, y, z, r) {
    const g = this.g, w = g.world, L = []; const c = w.camp, ring = (px, pz, R, k = 2) => { if (Math.hypot(px - x, pz - z) < R + r + 1) L.push([px, pz, R * R, k]); }; if (c) ring(c.x + 0.5, c.z + 0.5, 9); const h = g.pets && g.pets.home; if (h) ring(h.x, h.z, 5); for (const p of g.rangers.list) ring(p.home.x, p.home.z, 5); for (const s of w.safe || []) ring(s.x, s.z, s.r);
    const O = w.olympus, V = w.dragonLair; if (O && O.stair) ring(O.stair.x, O.stair.z, 8, 0); if (V) ring(V.x, V.z, 3, 0); if (w.castle) ring(127, 107, 46); return L;
  }
  rule(x, y, z, b, Z, war) {
    if (NEVER[b] || isCrate(b) || y < 1) return 0; const g = this.g, w = g.world, d = BLOCKS[b]; if (!d) return 0; if (g.drac && g.drac.guarded(x, y, z)) return 0; if ((w.flats && w.flats.keep(x, y, z)) || (w.port && w.port.keep(x, y, z))) return 0; let k = war || d.hardness < 0 ? 2 : 1;
    if (Z) for (const q of Z) { const e = (x + 0.5 - q[0]) ** 2 + (z + 0.5 - q[1]) ** 2; if (e < q[2]) { if (!q[3]) return 0; k = 2; } }
    if (k === 1 && (w.arenaAt(x, z, 1) || (g.homes && g.homes.protects(x, y, z)) || w.edits.has((x * D + z) * H + y))) k = 2; return k;
  }
  // a single block (a bolt, a sword, a spark): the same rules
  breakOne(x, y, z, nb = B.AIR, war = false) {
    const w = this.w, b = w.get(x, y, z), k = this.rule(x, y, z, b, this.zones(x, y, z, 1), war); if (!k) return false; if (k === 1) w.setBlock(x, y, z, nb); else { this.hurt([[x, y, z, nb]]); } this.g.updateMapPixel(x, z); return k;
  }
  // blocks that are only gone until tomorrow: [x, y, z, what is there now]
  hurt(cells, tell = true) {
    const w = this.w, out = []; for (const [x, y, z, b] of cells) if (w.hurtBlock(x, y, z, b)) { out.push((x * D + z) * H + y, b); this.g.updateMapPixel(x, z); } if (tell && out.length) for (let i = 0; i < out.length; i += 1200) this.tell({ k: 'h', c: out.slice(i, i + 1200) }); return out.length / 2;
  }
  tell(d) { const n = this.g.net; if (n && n.active) n.fx('war', d); }

  // ---------------------------------------------------------------- after a bang: called by combat.explode with everything it broke
  // cells: [x, y, z, block]. o: fire (sets things alight), quiet (a small one), war (one of the big guns)
  after(pos, r, cells, o = {}) {
    const g = this.g, w = g.world; this.soot.burn(w, pos.x, pos.y, pos.z, r * (o.quiet ? 1.15 : 1.35) + 0.4); this.soot.check(w, true); const n = Math.min(cells.length, Math.round((o.quiet ? 5 : 9 + r * 5) * (this.small ? 0.5 : 1)));
    for (let i = 0; i < n; i++) { const c = cells[Math.floor(Math.random() * cells.length)], d = BLOCKS[c[3]]; if (!d || d.kind === 'cross' || d.kind === 'none') continue; const dx = c[0] + 0.5 - pos.x, dy = c[1] + 0.5 - pos.y, dz = c[2] + 0.5 - pos.z, l = Math.hypot(dx, dy, dz) || 1, v = rand(4, 11) * (0.6 + r * 0.14); this.rubble.add(c[0] + 0.5, c[1] + 0.7, c[2] + 0.5, (dx / l) * v + rand(-2, 2), Math.abs(dy / l) * v * 0.7 + rand(4, 9) * (0.7 + r * 0.1), (dz / l) * v + rand(-2, 2), rand(0.22, 0.62), c[3], { tint: this.tint(c[3], c[0], c[2]), hot: !o.quiet && Math.random() < 0.3 ? rand(0.8, 2.2) : 0 }); }
    if (!cells.length) return; if (o.fire || !o.quiet) this.kindle(pos, r, o.fire ? 9 : 4); if (r > 2.9) this.smokes.push({ x: pos.x, y: pos.y - 0.6, z: pos.z, t: 0, len: rand(9, 15), size: r * 0.32, n: 0 }); if (this.smokes.length > 14) { const i = this.smokes.findIndex((s) => !s.on); if (i >= 0) this.smokes.splice(i, 1); }
    this.shake(cells, pos);
  }
  tint(b, x, z) { const d = BLOCKS[b], w = this.w, q = (Math.floor(x) * D + Math.floor(z)) * 3; if (!d.tint) return null; const T = d.tint === 'grass' ? w.grassTint : w.foliageTint, k = (v) => v / 255; if (b === B.GRASS) return null; return [k(T[q]), k(T[q + 1]), k(T[q + 2])]; }
  // the bang itself: fire, smoke, dust, sparks and a push of air. big: 1 is a stick of TNT
  boom(pos, big = 1) {
    const g = this.g, w = g.world, q = this.small ? 0.6 : 1, x = pos.x, y = pos.y, z = pos.z, F = this.blobs; const wet = w.get(Math.floor(x), Math.floor(y), Math.floor(z)) === B.WATER, floor = w.floorBelow(x, y + 0.5, z, 5), low = floor > 0;
    F.add(x, y, z, 0, 1, 0, 0.55, 0.5 * big, 2.1 * big, 1.5, SMOKE); const n = Math.round((7 + 5 * big) * q); for (let i = 0; i < n; i++) { const a = rand(0, 6.283), u = rand(low ? -0.05 : -0.8, 1), s = Math.sqrt(Math.max(0, 1 - u * u)), v = rand(2.5, 7.5) * big; F.add(x + Math.cos(a) * s * 0.5 * big, y + u * 0.4 * big, z + Math.sin(a) * s * 0.5 * big, Math.cos(a) * s * v, u * v * 0.8 + 1, Math.sin(a) * s * v, rand(0.8, 1.7), 0.3 * big, rand(0.75, 1.35) * big, rand(0.75, 1.25), i & 1 ? SMOKE : DARK, { drag: 3.2 }); }
    for (let i = 0; i < Math.round((4 + 3 * big) * q); i++) F.add(x + rand(-1, 1) * big, y + rand(0, 0.8) * big, z + rand(-1, 1) * big, rand(-1, 1), rand(1.4, 3.4) * (0.7 + big * 0.3), rand(-1, 1), rand(2.2, 4), 0.4 * big, rand(1.1, 2) * big, rand(0, 0.35), i % 3 ? SMOKE : DARK, { wait: rand(0.05, 0.3), up: 1.2, drag: 0.8 });
    if (low && !wet) for (let i = 0; i < Math.round(10 * q); i++) { const a = (i / 10) * 6.283 + rand(-0.2, 0.2), v = rand(5, 9) * big; F.add(x + Math.cos(a) * big * 0.7, floor + 0.3, z + Math.sin(a) * big * 0.7, Math.cos(a) * v, 0.5, Math.sin(a) * v, rand(0.9, 1.7), 0.25 * big, rand(0.6, 1.1) * big, 0, DUST, { drag: 3.6, up: 0.3 }); }
    if (wet) { for (let i = 0; i < 50 * big; i++) { const a = rand(0, 6.283), v = rand(1, 5) * big; g.vfx.soft.add(x, SEA + 1, z, Math.cos(a) * v, rand(6, 15) * big, Math.sin(a) * v, rand(0.9, 1.7), rand(0.14, 0.3), 0.8, 0.92, 1, 15, 0.4); } g.audio.sfx('splash', 1); }
    for (let i = 0; i < 46 * big * q; i++) { const u = rand(-0.2, 1), a = rand(0, 6.283), s = rand(6, 19) * Math.sqrt(big), t = Math.sqrt(Math.max(0, 1 - u * u)); g.vfx.glow.add(x, y, z, Math.cos(a) * s * t, u * s + 2, Math.sin(a) * s * t, rand(0.35, 1.1), rand(0.06, 0.16), 3.2, 1.5, 0.4, 13, 1.1); }
    if (low) this.rings.add(x, floor + 0.15, z, 5.5 * big, 0.5); const P = g.player.pos, d = Math.hypot(P.x - x, P.y + 0.9 - y, P.z - z); if (g.lights) g.lights.flash(x, y + 1, z, 0xffa040, 10 * big, 24 * Math.sqrt(big), 0.6);
    g.audio.sfx(d > 45 ? 'boomfar' : 'boom', clamp((d > 45 ? 1.5 : 1.3) - d / (d > 45 ? 190 : 75), 0.12, 1.25)); g.shake = Math.max(g.shake || 0, clamp(1.35 - d / (24 * Math.sqrt(big)), 0, 1.2) * Math.min(1.5, big)); if (d < 11 * big) g.post.flash(0.22 * (1 - d / (11 * big))); if (d < 26 && g.buzz) g.buzz(50); this.panic(pos, 26 * Math.sqrt(big));
  }
  panic(pos, r) { this.scare.push({ x: pos.x, y: pos.y, z: pos.z, r }); if (this.scare.length > 6) this.scare.shift(); }

  // ---------------------------------------------------------------- fire: it burns, spreads a little, and leaves black beams behind
  kindle(pos, r, most) {
    const w = this.w, R = Math.ceil(r + 1.6), L = []; for (let i = 0; i < 90; i++) { const x = Math.floor(pos.x + rand(-R, R)), y = Math.floor(pos.y + rand(-R, R)), z = Math.floor(pos.z + rand(-R, R)); if (WOODY[w.get(x, y, z)] && Math.hypot(x + 0.5 - pos.x, y + 0.5 - pos.y, z + 0.5 - pos.z) < r + 1.8) L.push([x, y, z]); } for (const [x, y, z] of L.slice(0, most)) this.light(x, y, z, 14);
  }
  // set one block alight. left: how many more it may set alight after it
  light(x, y, z, left = 8) { const w = this.w, b = w.get(x, y, z); if (!WOODY[b] || this.fires.length >= (this.small ? 26 : 60) || this.fires.some((f) => f.x === x && f.y === y && f.z === z)) return false; if (!this.rule(x, y, z, b, null, true)) return false; const soft = isLeaves(b) || IS_CROSS[b] || !IS_CUBE[b]; const f = { x, y, z, b, t: 0, len: soft ? rand(1.6, 3.4) : rand(4.5, 9), left, next: rand(0.8, 2.2), s: rand(0.8, 1.25), r: Math.random() }; this.fires.push(f); this.tell({ k: 'f', p: [x, y, z], n: r2(f.len) }); return true; }
  burning(dt) {
    const g = this.g, w = g.world, L = this.fires, F = this.flames.L; F.length = 0; let near = []; const P = g.player.pos; for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i]; f.t += dt; const b = f.ghost ? B.PLANKS : w.get(f.x, f.y, f.z); if (f.t > f.len || (!f.ghost && !WOODY[b])) { L.splice(i, 1); if (!f.ghost && WOODY[b] && f.t > f.len) { this.burnQ.push([f.x, f.y, f.z, isLog(b) && Math.random() < 0.6 ? B.CHARRED_LOG : B.AIR]); } continue; }
      if (!f.ghost) { f.next -= dt; if (f.next <= 0 && f.left > 0) { f.next = rand(0.7, 2); const d = DIR[Math.floor(Math.random() * 6)], up = Math.random() < 0.35 ? DIR[2] : d; if (this.light(f.x + up[0], f.y + up[1], f.z + up[2], f.left - 2)) f.left -= 2; } }
      const k = Math.min(1, f.t * 2.5) * Math.min(1, (f.len - f.t) * 1.5), open = !IS_OPAQUE[w.get(f.x, f.y + 1, f.z)]; F.push({ x: f.x + 0.5, y: f.y + (open ? 0.75 : 0.1), z: f.z + 0.5, s: (open ? 1.1 : 1.35) * f.s * (0.6 + 0.4 * k), r: f.r, k }); if (Math.random() < dt * 1.6) this.blobs.add(f.x + 0.5, f.y + 1.5, f.z + 0.5, rand(-0.3, 0.3), rand(1.2, 2.2), rand(-0.3, 0.3), rand(1.4, 2.4), 0.2, rand(0.5, 0.9), 0.15, DARK, { up: 1.1 }); if (Math.random() < dt * 5) g.vfx.burst('ember', tv.set(f.x + 0.5, f.y + 1, f.z + 0.5), 1, { speed: 0.9 }); const d = (f.x - P.x) ** 2 + (f.z - P.z) ** 2; if (d < 1600) near.push([d, f]);
      if (d < 3.2 && Math.abs(f.y - P.y) < 2 && !g.riding && !g.settings.peaceful && g.health && (f.ouch = (f.ouch || 0) - dt) <= 0) { f.ouch = 1.2; g.health.damage(1, { from: tv.set(f.x + 0.5, f.y, f.z + 0.5).clone(), kind: 'fire' }); }
    }
    near.sort((a, b) => a[0] - b[0]); for (let k = 0; k < 2; k++) { const f = near[k * 3] && near[k * 3][1]; if (f && g.lights) g.lights.setExtra('fire' + k, f.x + 0.5, f.y + 1.6, f.z + 0.5, 0xff7a28, 3.4 + Math.sin(this.soot.time * 11 + k) * 0.6, 13); else if (g.lights) g.lights.clearExtra('fire' + k); }
    this.crackT = (this.crackT || 0) - dt; if (near.length && near[0][0] < 500 && this.crackT <= 0) { this.crackT = rand(0.12, 0.4); g.audio.sfx('crackle', clamp(1 - Math.sqrt(near[0][0]) / 24, 0.1, 1)); }
    this.burnT -= dt; if (this.burnQ.length && this.burnT <= 0) { this.burnT = 0.4; const q = this.burnQ.splice(0); this.hurt(q); this.soot.check(w, true); const cut = q.filter((c) => c[3] === B.AIR); if (cut.length) this.shake(cut.map(([x, y, z]) => [x, y, z, B.PLANKS]), null, true); } this.flames.update();
  }

  // ---------------------------------------------------------------- whatever has nothing left to stand on comes down
  // cells: what has just gone. Everything next to it that no longer reaches the ground is let go
  // most: how many blocks may come down at once
  shake(cells, from = null, gentle = false, most = 0) {
    const w = this.w, seen = new Set(), data = w.data; let budget = 3; const start = []; for (const [x, y, z] of cells) for (const d of NB) { const a = x + d[0], b = y + d[1], c = z + d[2]; if (b < 1 || b >= H || a < 1 || c < 1 || a >= W - 1 || c >= D - 1) continue; const q = data[(a * D + c) * H + b]; if (IS_SOLID[q] && !isLeaves(q) && !(EARTH[q] && b < SEA + 1)) start.push([a, b, c]); }
    start.sort((p, q) => q[1] - p[1]); for (const s of start) { const i = (s[0] * D + s[2]) * H + s[1]; if (seen.has(i) || budget <= 0) continue; const C = this.loose(s, seen, most); if (!C) continue; this.letGo(C, from, gentle); budget--; }
  }
  // follow the blocks from one to the next: null if they reach the ground (or are too many to fall), otherwise all of them
  loose(s, seen, most = 0) {
    const w = this.w, data = w.data, C = [], st = [s], mine = new Set([(s[0] * D + s[2]) * H + s[1]]), MAX = most || (this.small ? 1300 : 2600); let safe = false; const Z = this.zones(s[0], s[1], s[2], 30);
    while (st.length) {
      const [x, y, z] = st.pop(), i = (x * D + z) * H + y, b = data[i]; seen.add(i); C.push([x, y, z, b]); if (C.length > MAX || y < 3 || NEVER[b] || isCrate(b)) { safe = true; break; } if (EARTH[b] && EARTH[data[i - 1]] && EARTH[data[i - 2]] && EARTH[data[i - 3]]) { safe = true; break; } if (C.length % 7 === 0 && !this.rule(x, y, z, b, Z, true)) { safe = true; break; }
      for (const d of NB) { const a = x + d[0], e = y + d[1], c = z + d[2]; if (a < 1 || c < 1 || a >= W - 1 || c >= D - 1 || e < 0 || e >= H) continue; const j = (a * D + c) * H + e, q = data[j]; if (mine.has(j) || !IS_SOLID[q] || isLeaves(q)) continue; mine.add(j); st.push([a, e, c]); }
    }
    if (safe) { for (const j of mine) seen.add(j); return null; }
    // a tree takes its leaves along (those that are not held by another trunk)
    if (C.some((c) => isLog(c[3]))) { let edge = C.slice(); for (let step = 0; step < 4 && C.length < MAX * 1.6; step++) { const next = []; for (const [x, y, z] of edge) for (const d of DIR) { const a = x + d[0], e = y + d[1], c = z + d[2], j = (a * D + c) * H + e; if (e < 0 || e >= H || mine.has(j) || a < 0 || c < 0 || a >= W || c >= D || !isLeaves(data[j]) || NEVER[data[j]]) continue; mine.add(j); const q = [a, e, c, data[j]]; next.push(q); C.push(q); } edge = next; } }
    return C;
  }
  letGo(C, from, gentle) {
    const w = this.w; if (C.length < 4) { for (const [x, y, z, b] of C) this.rubble.add(x + 0.5, y + 0.5, z + 0.5, rand(-1, 1), 0, rand(-1, 1), 0.7, b, { tint: this.tint(b, x, z) }); this.hurt(C.map(([x, y, z]) => [x, y, z, B.AIR])); return; }
    let x0 = 1e9, z0 = 1e9, y0 = 1e9, x1 = -1, z1 = -1, y1 = -1, mx = 0, mz = 0; for (const [x, y, z] of C) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); mx += x + 0.5; mz += z + 0.5; } mx /= C.length; mz /= C.length;
    // which way it goes over: towards the side that was shot away, or (a tree) away from whoever felled it
    let a = from ? Math.atan2(from.x - mx, from.z - mz) : rand(0, 6.283); if (from && Math.hypot(from.x - mx, from.z - mz) < 0.6) a = Math.atan2(mx - this.g.player.pos.x, mz - this.g.player.pos.z); const extra = []; for (const [x, y, z] of C) { const q = w.get(x, y + 1, z); if (q !== B.AIR && !IS_SOLID[q] && q !== B.WATER && !NEVER[q]) extra.push([x, y + 1, z, B.AIR]); for (const d of [DIR[0], DIR[1], DIR[4], DIR[5]]) { const p = w.get(x + d[0], y, z + d[2]), k = BLOCKS[p]; if (k && k.kind === 'hang') extra.push([x + d[0], y, z + d[2], B.AIR]); } }
    const box = [x0, y0, z0, x1, y1, z1], S = { a, box, n: C.length, gentle }; this.fall(C, S); const out = C.map(([x, y, z]) => [x, y, z, B.AIR]).concat(extra); this.tell({ k: 'd', c: C.map(([x, y, z]) => (x * D + z) * H + y), a: r2(a), g: gentle ? 1 : 0 }); this.hurt(out);
  }
  fall(C, S) {
    const g = this.g, [x0, y0, z0, x1, y1, z1] = S.box, tall = y1 - y0 + 1, wide = Math.max(1, Math.min(x1 - x0, z1 - z0) + 1); const dx = Math.sin(S.a), dz = Math.cos(S.a); let low = 1e9; for (const c of C) low = Math.min(low, c[1]); let far = -1e9; for (const c of C) if (c[1] <= low + 1) far = Math.max(far, (c[0] + 0.5) * dx + (c[2] + 0.5) * dz); const cx = (x0 + x1 + 1) / 2, cz = (z0 + z1 + 1) / 2, q = far - (cx * dx + cz * dz); const piv = new THREE.Vector3(cx + dx * q, low, cz + dz * q); // (it goes over the edge of its foot)
    const grp = this.piece(C, piv); grp.position.copy(piv); g.scene.add(grp); const step = Math.max(1, Math.floor(C.length / 46)); const over = tall > wide * 1.1, up = low + (over ? tall * 0.4 : 0), probe = C.filter((c, i) => (i % step === 0 || c[1] === y1) && c[1] >= up).slice(0, 70); const foot = C.filter((c) => c[1] <= low + 1); this.pieces.push({ foot: foot.filter((c, i) => i % Math.ceil(foot.length / 20) === 0), grp, C, piv, axis: new THREE.Vector3(dz, 0, -dx), th: 0, om: tall > wide * 1.1 ? 0.12 : 0.02, vy: 0, dy: 0, probe, tall, t: 0, ghost: S.ghost, a: S.a, gentle: S.gentle, topple: tall > wide * 1.1 }); while (this.pieces.length > 6) this.crash(this.pieces[0]);
    if (this.near(piv, 60)) { g.audio.sfx('creak', 0.55); g.audio.sfx('rumble', clamp(C.length / 500, 0.35, 1)); }
  }
  // the falling part as one mesh, made of the same blocks it was built from. Its middle is the edge it turns on
  piece(C, o) {
    const w = this.w, g = this.g, ids = new Map(); for (const c of C) ids.set((c[0] * D + c[2]) * H + c[1], c[3]); const G = [new Geo(2048), new Geo(1024)], L = w.light.L, lit = [255, 0, 0, 0]; for (const [x, y, z, b] of C) {
      const d = BLOCKS[b], i = (x * D + z) * H + y, cut = d.cutout, q = G[cut ? 1 : 0]; if (!d.layers || d.kind === 'cross' || d.kind === 'flat' || d.kind === 'hang') continue; const t = b === B.GRASS ? null : this.tint(b, x, z), c = t ? t.map((v) => v * 255) : [255, 255, 255], v = 0.97 + hash3(x, y, z, 3) * 0.06; const thin = d.kind === 'fence' || d.kind === 'pane' ? 0.32 : 0;
      for (let f = 0; f < 6; f++) { const n = F6[f], j = ((x + n.n[0]) * D + z + n.n[2]) * H + y + n.n[1], nb = ids.get(j); if (nb !== undefined && (IS_OPAQUE[nb] || nb === b) && !thin) continue; const l = L[j] || 15; lit[0] = Math.max(40, (l & 15) * 17); lit[1] = ((l >> 4) & 15) * 17; lit[2] = ((l >> 8) & 15) * 17; lit[3] = (l >> 12) * 17; q.ensure(4, 6); for (let k = 0; k < 4; k++) { const p = n.c[k]; q.v(x - o.x + (thin ? thin + p[0] * (1 - 2 * thin) : p[0]), y - o.y + p[1], z - o.z + (thin ? thin + p[2] * (1 - 2 * thin) : p[2]), n.n[0] * 127, n.n[1] * 127, n.n[2] * 127, CU[k] * 255, CV[k] * 255, Math.min(255, c[0] * v), Math.min(255, c[1] * v), Math.min(255, c[2] * v), 240, 0, Math.round(d.emissive * 255), d.layers[d.kind === 'roof' ? 2 : f], cut ? 100 : 0, lit); } q.quad(false); }
    }
    const grp = new THREE.Group(); G.forEach((q, k) => { if (!q.n) return; const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(q.pos.slice(0, q.n * 3), 3)); e.setAttribute('normal', new THREE.BufferAttribute(q.nor.slice(0, q.n * 3), 3, true)); e.setAttribute('uv', new THREE.BufferAttribute(q.uv.slice(0, q.n * 2), 2, true)); e.setAttribute('aTint', new THREE.BufferAttribute(q.tint.slice(0, q.n * 4), 4, true)); e.setAttribute('aInfo', new THREE.BufferAttribute(q.info.slice(0, q.n * 4), 4, true)); e.setAttribute('aLight', new THREE.BufferAttribute(q.light.slice(0, q.n * 4), 4, true)); e.setIndex(new THREE.BufferAttribute(q.index.slice(0, q.ni), 1)); e.computeBoundingSphere(); const m = new THREE.Mesh(e, k ? g.mats.cutout : g.mats.opaque); m.castShadow = m.receiveShadow = true; if (k) m.customDepthMaterial = g.mats.depth; grp.add(m); }); return grp;
  }
  at(p, c, out) { return out.set(c[0] + 0.5 - p.piv.x, c[1] + 0.5 - p.piv.y, c[2] + 0.5 - p.piv.z).applyAxisAngle(p.axis, p.th).add(p.piv).setY(out.y + p.dy); }
  tumble(dt) {
    const w = this.w, inside = (v) => v.y < 0 || IS_SOLID[w.get(Math.floor(v.x), Math.floor(v.y), Math.floor(v.z))]; for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i]; if (!p) continue; p.t += dt; const L = Math.max(2, p.tall); p.om += (p.topple ? 15 / L : 3 / L) * Math.sin(p.th + 0.07) * dt * (p.gentle ? 0.8 : 1); p.th += p.om * dt;
      // the first part of the way straight down, until its foot stands on something; then it tips over that edge
      if (p.fell === undefined) p.fell = !p.topple || w.floorBelow(p.piv.x, p.piv.y + 0.4, p.piv.z, 40) < p.piv.y - 0.05; if (p.fell) { p.vy -= 22 * dt; const d0 = p.dy; p.dy += p.vy * dt; if (p.topple) { let n = 0; for (const c of p.foot) { this.at(p, c, tv); tv.y -= 0.5; if (inside(tv)) n++; } if (n && p.dy < -0.35) { p.dy = Math.min(0, d0); p.fell = false; p.om = Math.max(p.om, 0.34); this.thump(p, -p.vy); p.vy = 0; } } }
      p.grp.position.set(p.piv.x, p.piv.y + p.dy, p.piv.z); p.grp.quaternion.setFromAxisAngle(p.axis, p.th); if (Math.random() < dt * 14) { const c = p.C[Math.floor(Math.random() * p.C.length)]; this.at(p, c, tv); this.blobs.add(tv.x, tv.y, tv.z, rand(-0.6, 0.6), -1, rand(-0.6, 0.6), rand(0.7, 1.3), 0.2, rand(0.5, 1), 0, DUST, { up: 0 }); }
      let hit = 0; const most = Math.max(1, p.probe.length * 0.07); if (p.topple ? p.th > 0.3 : p.vy < -1.5) for (const c of p.probe) { this.at(p, c, tv); tv.y -= 0.25; if (inside(tv) && ++hit > most) break; } if (hit > most || p.t > 7 || p.th > 1.62) this.crash(p);
    }
  }
  // its foot has come down on something
  thump(p, v) { const g = this.g; for (const c of p.foot) { this.at(p, c, tv); this.blobs.add(tv.x, tv.y - 0.4, tv.z, rand(-3, 3), rand(0.4, 1.6), rand(-3, 3), rand(0.9, 1.8), 0.3, rand(0.7, 1.4), 0, DUST, { drag: 2.4, up: 0.3 }); if (Math.random() < 0.4) this.rubble.add(tv.x, tv.y, tv.z, rand(-4, 4), rand(2, 5), rand(-4, 4), rand(0.3, 0.6), c[3], { tint: this.tint(c[3], c[0], c[2]) }); } const d = Math.hypot(p.piv.x - g.player.pos.x, p.piv.z - g.player.pos.z), k = clamp(v / 12, 0.2, 1); g.audio.sfx('crunch', clamp(k * (1.3 - d / 80), 0.1, 1.2)); g.shake = Math.max(g.shake || 0, clamp(k * (0.9 - d / 45), 0, 0.8)); }
  crash(p) {
    const i = this.pieces.indexOf(p); if (i >= 0) this.pieces.splice(i, 1); const g = this.g, w = g.world, C = p.C, n = C.length, q = this.small ? 0.5 : 1; let loud = 0, mx = 0, my = 0, mz = 0; const V = new THREE.Vector3().crossVectors(p.axis, UP); const heap = [], seen = new Set(), M = Math.min(n, Math.round(130 * q)), step = n / M; const P = g.player.pos;
    for (let k = 0; k < M; k++) { const c = C[Math.floor(k * step)], d = BLOCKS[c[3]]; this.at(p, c, tv); mx += tv.x / M; my += tv.y / M; mz += tv.z / M; const h = c[1] - p.piv.y, sp = p.om * h; if (d.kind !== 'cross') this.rubble.add(tv.x, Math.max(tv.y, 0.5), tv.z, V.x * sp * 0.4 + rand(-2.5, 2.5), Math.min(0, p.vy) * 0.2 + rand(1, 5), V.z * sp * 0.4 + rand(-2.5, 2.5), isLeaves(c[3]) ? rand(0.3, 0.6) : rand(0.35, 0.95), c[3], { tint: this.tint(c[3], c[0], c[2]), life: rand(7, 14) }); if (k % 4 === 0) this.blobs.add(tv.x, tv.y, tv.z, rand(-3, 3), rand(0.5, 2.5), rand(-3, 3), rand(1.3, 2.6), 0.4, rand(1, 2), 0, DUST, { drag: 2.2, up: 0.4 }); }
    // part of it stays as a heap
    if (!p.ghost) { const want = Math.min(140, Math.round(n * 0.2)); for (let k = 0; k < want * 3 && heap.length < want; k++) { const c = C[Math.floor(Math.random() * n)]; if (!STAY[c[3]] && !isLog(c[3])) continue; this.at(p, c, tv); const x = Math.floor(tv.x + rand(-1, 1)), z = Math.floor(tv.z + rand(-1, 1)); if (x < 2 || z < 2 || x > W - 3 || z > D - 3) continue; const f = w.floorBelow(x + 0.5, Math.max(tv.y, 1) + 2.5, z + 0.5, 30); if (!(f > 0) || f >= H - 2) continue; let y = Math.round(f); while (seen.has((x * D + z) * H + y)) y++; if (y > f + 2 || w.get(x, y, z) === B.WATER || IS_SOLID[w.get(x, y, z)] || (Math.hypot(x + 0.5 - P.x, z + 0.5 - P.z) < 1.6 && Math.abs(y - P.y) < 3)) continue; seen.add((x * D + z) * H + y); heap.push([x, y, z, isLog(c[3]) ? c[3] : BLOCKS[c[3]].kind === 'cube' ? c[3] : B.COBBLE]); } this.hurt(heap); this.crush(p); }
    loud = clamp(n / 260, 0.3, 1.2); const d = Math.hypot(mx - P.x, my - P.y, mz - P.z); g.audio.sfx('crash', clamp(loud * (1.25 - d / 90), 0.1, 1.2)); g.shake = Math.max(g.shake || 0, clamp(loud * (1.1 - d / 45), 0, 1)); this.gone(p); this.panic({ x: mx, y: my, z: mz }, 22);
  }
  gone(p) { this.g.scene.remove(p.grp); for (const m of p.grp.children) m.geometry.dispose(); }
  // everything besides monsters that a weapon can hit: people, the nest's crystals … test(centre, radius) says whether it is in the way
  others(test, dmg, o = {}) { const g = this.g, from = o.from || g.player.pos; let n = 0; for (const t of [...this.targets]) if (t.alive !== false && !t.mine && !(o.seen && o.seen.has(t)) && test(t.center(tv), t.radius || 1)) { if (o.seen) o.seen.add(t); t.hurt(dmg, { from, by: o.by || 'player', knock: o.knock, side: o.side }); n++; } if (g.people) for (const q of [...g.people.all()]) { if (!g.people.up(q) || (o.seen && o.seen.has(q))) continue; const p = g.people.posOf(q); if (!test(tv.set(p.x, p.y + 0.9, p.z), 0.5)) continue; if (o.seen) o.seen.add(q); if (g.people.hurt(q, dmg, { from, knock: o.knock ?? 6, by: o.by, side: o.side, up: o.up })) n++; } return n; }
  hitWedge(P, yaw, reach, half, dmg, o) { return this.others((c, r) => { const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz) - r; return d < reach && Math.abs(c.y - P.y - 1) < 2.2 + r && (d < 0.4 || Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw))) < half); }, dmg, o); }
  hitPoint(p, r0, dmg, o) { return this.others((c, r) => Math.hypot(c.x - p.x, (c.y - p.y) * 0.75, c.z - p.z) < r + r0, dmg, o); }
  hitCone(from, dir, range, cone, dmg, o) { return this.others((c, r) => { const x = c.x - from.x, y = c.y - from.y, z = c.z - from.z, d = Math.hypot(x, y, z) || 1; return d < range + r && (x * dir.x + y * dir.y + z * dir.z) / d > cone - Math.min(0.2, r * 0.08); }, dmg, o); }
  // whoever stands underneath
  crush(p) {
    const g = this.g, pts = p.probe.map((c) => this.at(p, c, new THREE.Vector3())), hit = (q, r) => pts.some((v) => Math.hypot(v.x - q.x, v.z - q.z) < 1.3 + r && v.y - q.y < 5 && v.y - q.y > -1.5); const dmg = 12 + p.C.length * 0.08; for (const m of g.monsters.list) if (m.alive && !m.leaving && hit(m.pos, m.radius * 0.6)) m.hurt(dmg, { from: p.piv, by: 'player', knock: 5 }); for (const t of this.targets) if (t.alive !== false && hit(t.pos || t.center(new THREE.Vector3()), t.radius || 1)) t.hurt(dmg, { from: p.piv, by: 'player' }); if (g.people) g.people.crush(hit); if (g.vehicles) for (const v of [...g.vehicles.list]) if (v !== g.riding && hit(v.pos, 1)) v.damage(dmg); if (hit(g.player.pos, 0.2) && !g.riding && !g.settings.peaceful && g.health) g.health.damage(4, { from: p.piv.clone(), kind: 'hit' });
  }

  // ---------------------------------------------------------------- smoke that goes on for a while: craters, wrecks, broken rides
  smoke(dt) { for (let i = this.smokes.length - 1; i >= 0; i--) { const s = this.smokes[i]; s.t += dt; if (s.t > s.len || (s.on && !s.on(s))) { this.smokes.splice(i, 1); continue; } s.n -= dt; if (s.n > 0) continue; s.n = s.every || 0.3; if (Math.hypot(s.x - this.g.camera.position.x, s.z - this.g.camera.position.z) > 130) continue; const k = 1 - s.t / s.len; this.blobs.add(s.x + rand(-0.5, 0.5) * s.size, s.y, s.z + rand(-0.5, 0.5) * s.size, rand(-0.25, 0.25), rand(1.3, 2.3), rand(-0.25, 0.25), rand(2.4, 4), 0.25 * s.size, rand(1, 1.7) * s.size * (0.5 + 0.5 * k), s.hot ? 0.5 * k : 0.1 * k, s.dark ? DARK : SMOKE, { up: 0.8, drag: 0.5 }); } }

  // ---------------------------------------------------------------- in the night the builders come
  rebuild(quiet) { const w = this.w; if (!w.hurt.size || this.healing) return 0; this.healing = [...w.hurt.keys()].sort((a, b) => (a % H) - (b % H)); if (this.hold) { this.healing = this.healing.filter((i) => { const y = i % H, c = (i - y) / H, z = c % D; return !this.hold((c - z) / D, y, z); }); if (!this.healing.length) { this.healing = null; return 0; } } const n = this.healing.length; if (!quiet && n > 60) this.g.ui.toast('Hammering in the night… the builders are putting everything back together!', 'good'); return n; }
  mend(dt) {
    const L = this.healing; if (!L) return; const g = this.g, w = g.world, P = g.player.pos, v = g.riding; let n = Math.max(24, Math.ceil(L.length / 40)), k = 0; const late = []; while (n-- > 0 && k < L.length) { const i = L[k++], y = i % H, c = (i - y) / H, z = c % D, x = (c - z) / D; if (!w.hurt.has(i)) continue; const b = w.hurt.get(i); if (IS_SOLID[b] && Math.hypot(x + 0.5 - P.x, z + 0.5 - P.z) < (v ? 3.4 : 1.4) && y > P.y - 1.2 && y < P.y + 3.2) { late.push(i); continue; } w.healBlock(i); g.updateMapPixel(x, z); if (n % 9 === 0 && b !== B.AIR && Math.hypot(x - P.x, z - P.z) < 34) { g.vfx.burst('dust', tv.set(x + 0.5, y + 0.8, z + 0.5), 1); this.tapT = (this.tapT || 0) - 1; if (this.tapT <= 0) { this.tapT = 4; g.audio.sfx('hammer', clamp(1 - Math.hypot(x - P.x, z - P.z) / 40, 0.1, 0.8)); } } }
    L.splice(0, k); if (late.length) L.push(...late); if (!L.length || (late.length && L.length === late.length && (this.waitT = (this.waitT || 0) + dt) > 20)) { this.healing = null; this.waitT = 0; } this.soot.check(w, true);
  }

  // ---------------------------------------------------------------- playing together
  net(id, d) {
    if (!d || typeof d !== 'object') return; const w = this.w, un = (i) => { const y = i % H, c = (i - y) / H, z = c % D; return [(c - z) / D, y, z]; }, ok = (i) => Number.isInteger(i) && i >= 0 && i < W * D * H;
    if (d.k === 'h' && Array.isArray(d.c)) { for (let i = 0; i + 1 < d.c.length; i += 2) if (ok(d.c[i]) && BLOCKS[d.c[i + 1] & 255]) { const [x, y, z] = un(d.c[i]); w.hurtBlock(x, y, z, d.c[i + 1] & 255); this.g.updateMapPixel(x, z); } if (Array.isArray(d.p)) this.soot.burn(w, +d.p[0], +d.p[1], +d.p[2], clamp(+d.p[3] || 3, 1, 9)); this.soot.check(w, true); }
    else if (d.k === 'd' && Array.isArray(d.c)) { const C = d.c.slice(0, 4500).filter(ok).map((i) => { const p = un(i); return [p[0], p[1], p[2], w.data[i]]; }).filter((c) => c[3] !== B.AIR); if (C.length < 2) return; let b = [1e9, 1e9, 1e9, -1, -1, -1]; for (const c of C) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], c[k]); b[k + 3] = Math.max(b[k + 3], c[k]); } this.fall(C, { a: +d.a || 0, box: b, ghost: true, gentle: !!d.g }); }
    else if (d.k === 'f' && Array.isArray(d.p)) this.fires.push({ x: d.p[0] | 0, y: d.p[1] | 0, z: d.p[2] | 0, t: 0, len: clamp(+d.n || 4, 1, 12), ghost: true, s: 1, r: Math.random(), left: 0, next: 9 });
    else if (d.k === 'heal') this.rebuild(true); else if (this.more) this.more(id, d);
  }
  // somebody has just arrived: everything that is broken right now
  greet() { const w = this.w, out = []; for (const i of w.hurt.keys()) out.push(i, w.data[i]); for (let i = 0; i < out.length; i += 2400) this.tell({ k: 'h', c: out.slice(i, i + 2400) }); }

  update(dt) {
    const g = this.g, w = g.world; this.thud -= dt; if (this.day === null) this.day = g.dayCount; else if (g.dayCount !== this.day) { this.day = g.dayCount; if (!(g.net && g.net.isGuest)) { this.rebuild(); this.tell({ k: 'heal' }); } if (this.onMorning) this.onMorning(); }
    this.burning(dt); this.smoke(dt); this.tumble(dt); this.mend(dt); this.rubble.update(dt, w, this.blobs); this.blobs.update(dt, this.g.camera.position); this.soot.update(dt, w); this.rings.update(dt); this.scare.length = 0;
  }
}
const F6 = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] }, { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] }, { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
], CU = [0, 1, 1, 0], CV = [0, 0, 1, 1];
void tv2; void tq; void WHITE;
