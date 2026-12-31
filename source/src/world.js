import { Simplex } from './noise.js';
import { B, IS_SOLID, BLOCKS, isLeaves, isLog, IS_CROSS, isCrate as isCrateId } from './blocks.js';
import { mulberry32, hash2, hash3, clamp, lerp, smoothstep, srgbToLin, hexRgb } from './util.js';
import { placeStructures, arenaLocal } from './structures.js';
import { NORSE_BIOME_NAMES, carveFjords, buildWorldTree, placeSprings, placeRuneStones, tidyNorse } from './norse.js';
import { EGYPT_BIOME_NAMES, makeNile, palm, acacia, giantPalms, placeOases, tidyEgypt } from './egypt.js';
import { buildBeachClub } from './beachgen.js';
import { DINO_BIOME_NAMES, raiseVolcano, carveRexValley, forcedBiome, jungleTree, bigJungleTree, treeFern, cycad, swampTree, araucaria, tidyDino } from './dino.js';
import { pickWar, buildWar } from './war/sites.js';
import { pickSites, buildSites } from './towns.js';
import { replayCrater } from './crater.js';
import { generateDracula } from './drac/isle.js';
import { BIOMES as DRAC_BIOME_NAMES } from './drac/plan.js';
import { layTrack } from './race/plan.js';
import { layFlats } from './tanks/plan.js';
import { layAirport } from './air/plan.js';
import { layHarbour } from './ships/plan.js';
import { hasRail, layRail } from './rail/plan.js';

export const W = 384, D = 384, H = 96, SEA = 30;
export const BIOME = { OCEAN: 0, BEACH: 1, MEADOW: 2, FOREST: 3, CHERRY: 4, AUTUMN: 5, DESERT: 6, TUNDRA: 7, MOUNTAIN: 8, SNOWPEAK: 9, RIVER: 10 };
export const BIOME_NAMES = ['Open Sea', 'Sunny Shore', 'Sunlit Meadow', 'Whispering Woods', 'Blossom Grove', 'Amber Woods', 'Dune Sea', 'Frostfield Tundra', 'Stonecrest Highlands', 'Frostpeak Summit', 'Riverlands'];
export const XMAS_BIOME_NAMES = ['Frozen Sea', 'Frosted Shore', 'Snowy Meadow', 'Winter Woods', 'Candy Grove', 'Winter Woods', 'Snowdrift', 'Frostfield', 'Icy Highlands', 'Frostpeak Summit', 'Frozen River'];
export const LAVA_BIOME_NAMES = ['Ash Sea', 'Ashen Shore', 'Scorched Plains', 'Scorched Plains', 'Glowcap Hollow', 'Ember Woods', 'Cinder Dunes', 'Smoke Flats', 'Obsidian Peaks', 'Volcano Crown', 'Hot Spring River'];
export const RANGER_NAMES = ['Mira', 'Tobin', 'Juno', 'Ravi', 'Kenji', 'Zara', 'Bram', 'Lila', 'Otto', 'Nell', 'Ivo', 'Sora'];
const yieldFrame = () => new Promise((r) => setTimeout(r, 0));

function linTint(hex) { const [r, g, b] = hexRgb(hex); return [Math.round(srgbToLin(r) * 255), Math.round(srgbToLin(g) * 255), Math.round(srgbToLin(b) * 255)]; }
function bilerp(c00, c10, c01, c11, tx, ty) { const o = []; for (let k = 0; k < 3; k++) o[k] = lerp(lerp(c00[k], c10[k], tx), lerp(c01[k], c11[k], tx), ty); return o; }
const GR = { cd: hexRgb(0x86b47a), cw: hexRgb(0x5aa676), wd: hexRgb(0x98c04c), ww: hexRgb(0x52b23c) };
const FO = { cd: hexRgb(0x6e9a62), cw: hexRgb(0x468a5a), wd: hexRgb(0x88a83e), ww: hexRgb(0x3f9e32) };

// grass and leaves in quiet, natural greens instead of bright neon ones
export const calm = (c) => [Math.min(255, c[0] * 0.7 + c[1] * 0.22 + 4), c[1] * 0.9, Math.min(255, c[2] * 0.8 + 4)];
// what somebody has to put there himself. (A lost potion, a berry that grows back or the ice under a dragon's breath come by themselves: they don't make a hole yours.)
const BUILT = (b) => IS_SOLID[b] && !IS_CROSS[b] && !isLeaves(b) && b !== B.ICE && b !== B.FARMLAND && b !== B.TREASURE && b !== B.BERRY_BUSH && b !== B.BUSH_EMPTY;
export class World {
  constructor(seed, theme = 'classic') {
    this.seed = seed | 0; this.theme = theme; this.xmas = theme === 'xmas'; this.lava = theme === 'lava'; this.norse = theme === 'norse'; this.egypt = theme === 'egypt'; this.dino = theme === 'dino'; this.dracula = theme === 'dracula'; this.digSite = null; this.rexValley = null; this.iglooVillage = null; this.nests = []; this.mammothBones = []; this.pyramid = null; this.sphinx = null; this.temple = null; this.egyptVillage = null; this.oases = []; this.nile = null; this.worldTree = null; this.skyHall = null; this.norseVillage = null; this.dragonLair = null; this.olympus = null; this.runeStones = []; this.springs = []; this.fjords = []; this.volcano = null; this.fortress = null; this.rangers = []; this.friends = []; this.geodes = []; this.potions = [];
    this.gyms = []; this.arenas = []; this.grand = null; this.village = null; this.goblin = null;
    this.K = { W, D, H, SEA, BIOME };
    this.data = new Uint8Array(W * D * H);
    this.ground = new Int16Array(W * D);
    this.biome = new Uint8Array(W * D);
    this.grassTint = new Uint8Array(W * D * 3);
    this.foliageTint = new Uint8Array(W * D * 3);
    this.edits = new Map(); this.hurt = new Map();
    this.crates = [];
    this.ruins = [];
    this.spawn = { x: W / 2, y: 40, z: D / 2 };
    this.camp = { x: W / 2, y: 40, z: D / 2 };
    this.onChange = null;
  }
  idx(x, y, z) { return (x * D + z) * H + y; }
  inBounds(x, y, z) { return x >= 0 && z >= 0 && x < W && z < D && y >= 0 && y < H; }
  get(x, y, z) {
    x |= 0; y |= 0; z |= 0;
    if (y < 0) return B.BEDROCK; if (y >= H || x < 0 || z < 0 || x >= W || z >= D) return B.AIR;
    return this.data[(x * D + z) * H + y];
  }
  getF(x, y, z) { return this.get(Math.floor(x), Math.floor(y), Math.floor(z)); }
  isSolid(x, y, z) { return IS_SOLID[this.get(x, y, z)] === 1; }
  biomeName(b) { return (this.xmas ? XMAS_BIOME_NAMES : this.lava ? LAVA_BIOME_NAMES : this.norse ? NORSE_BIOME_NAMES : this.egypt ? EGYPT_BIOME_NAMES : this.dino ? DINO_BIOME_NAMES : this.dracula ? DRAC_BIOME_NAMES : BIOME_NAMES)[b]; }
  // the arena/structure footprint containing (x, z), with a margin
  arenaAt(x, z, margin = 3) { for (const A of this.arenas) { const [u, v] = arenaLocal(A, x, z); if (Math.abs(u) <= A.HU + 1 + margin && Math.abs(v) <= A.HV + 1 + margin) return A; } return null; }
  biomeAt(x, z) { x = clamp(Math.floor(x), 0, W - 1); z = clamp(Math.floor(z), 0, D - 1); return this.biome[x * D + z]; }
  groundAt(x, z) { x = clamp(Math.floor(x), 0, W - 1); z = clamp(Math.floor(z), 0, D - 1); return this.ground[x * D + z]; }
  // top surface of first solid block at or below y (returns y of block top), or -1
  floorBelow(x, y, z, maxDown = 10) {
    const xi = Math.floor(x), zi = Math.floor(z); let yi = Math.floor(y);
    for (let i = 0; i <= maxDown; i++, yi--) { if (yi < 0) return 0; if (IS_SOLID[this.get(xi, yi, zi)]) return yi + 1; }
    return -1;
  }
  setRaw(x, y, z, b) { if (this.inBounds(x, y, z)) this.data[(x * D + z) * H + y] = b; }
  setBlock(x, y, z, b) {
    if (!this.inBounds(x, y, z)) return false;
    const i = (x * D + z) * H + y; if (this.data[i] === b) return false;
    this.data[i] = b; this.edits.set(i, b); if (this.hurt.size) { this.hurt.delete(i); if (BUILT(b)) this.claim(x, y, z); }
    this.recomputeColumn(x, z);
    if (this.onChange) this.onChange(x, y, z, b);
    return true;
  }
  // what the big guns knock out of the island is only gone until tomorrow: it is not one of your changes and is never saved.
  // hurt: cell → the block that belongs there (see war/blast.js)
  hurtBlock(x, y, z, b) {
    if (!this.inBounds(x, y, z)) return false; const i = (x * D + z) * H + y, was = this.data[i]; if (was === b) return false;
    if (!this.hurt.has(i)) this.hurt.set(i, was); else if (this.hurt.get(i) === b) this.hurt.delete(i); this.data[i] = b; this.recomputeColumn(x, z); if (this.onChange) this.onChange(x, y, z, b); return true;
  }
  healBlock(i) { const b = this.hurt.get(i); if (b === undefined) return false; this.hurt.delete(i); if (this.data[i] === b) return false; this.data[i] = b; const y = i % H, c = (i - y) / H, z = c % D, x = (c - z) / D; this.recomputeColumn(x, z); if (this.onChange) this.onChange(x, y, z, b); return true; }
  // you have started to build in a hole: from now on the hole is yours, and nobody fills it in
  claim(x, y, z) { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) { if (!this.inBounds(x + a, y + b, z + c)) continue; const i = ((x + a) * D + z + c) * H + y + b; if (this.hurt.has(i)) { this.hurt.delete(i); this.edits.set(i, this.data[i]); } } }
  recomputeColumn(x, z) {
    const base = (x * D + z) * H; let g = 0;
    for (let y = H - 1; y >= 0; y--) { const b = this.data[base + y]; if (IS_SOLID[b] && !isLeaves(b) && !isLog(b)) { g = y; break; } }
    this.ground[x * D + z] = g;
  }
  // buildings and craters added after the island was first made (v1.14): picked once, saved with the island as a short
  // list and rebuilt every time it loads, before your own edits go back on top (see towns.js and crater.js)
  setupExtras(ex, edits) {
    if (!ex || !Array.isArray(ex.sites)) ex = { v: 1, sites: pickSites(this, edits), craters: (ex && ex.craters) || [] };
    if (!Array.isArray(ex.craters)) ex.craters = [];
    this.extras = ex; buildSites(this, ex.sites); if (this.dracula) { if (!ex.war) ex.war = pickWar(this, edits); try { buildWar(this, ex.war, edits); } catch (e) { console.warn('war', e); } }
    if (this.lava || this.egypt) { try { layTrack(this, ex, edits); } catch (e) { console.warn('track', e); } }
    if (this.dino) { try { layFlats(this, ex, edits); } catch (e) { console.warn('flats', e); } }
    if (this.norse) { try { layHarbour(this, ex, edits); } catch (e) { console.warn('harbour', e); } }
    if (this.theme === 'classic') { try { layAirport(this, ex, edits); } catch (e) { console.warn('port', e); } }
    if (hasRail(this)) { try { layRail(this, ex, edits); } catch (e) { console.warn('rail', e); } }
    if (ex.craters.length) { const ed = new Set(); if (edits) for (let k = 0; k < edits.length; k += 2) ed.add(edits[k]); for (const c of ex.craters) replayCrater(this, c, ed); }
  }
  // (ice that is going to melt again is saved as the water it was)
  serializeEdits() { const out = [], T = this.temp; for (const [i, b] of this.edits) out.push(i, T && T.has(i) ? T.get(i) : b); return out; }
  applyEdits(arr) {
    const touched = new Set();
    for (let k = 0; k < arr.length; k += 2) { const i = arr[k], b = arr[k + 1]; if (i >= 0 && i < this.data.length) { this.data[i] = b; this.edits.set(i, b); touched.add(Math.floor(i / H)); } }
    for (const col of touched) this.recomputeColumn(Math.floor(col / D), col % D);
  }
  raycast(ox, oy, oz, dx, dy, dz, maxDist, skipPlants = false) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    // a direction with no x (or y or z) never crosses those walls; spelling it out avoids 0 × Infinity = NaN on whole-number spots
    const tdx = dx === 0 ? Infinity : Math.abs(1 / dx), tdy = dy === 0 ? Infinity : Math.abs(1 / dy), tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
    let tmx = dx === 0 ? Infinity : dx > 0 ? (x + 1 - ox) * tdx : (ox - x) * tdx;
    let tmy = dy === 0 ? Infinity : dy > 0 ? (y + 1 - oy) * tdy : (oy - y) * tdy;
    let tmz = dz === 0 ? Infinity : dz > 0 ? (z + 1 - oz) * tdz : (oz - z) * tdz;
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 400; i++) {
      const b = this.get(x, y, z);
      if (b !== B.AIR && b !== B.WATER && !(skipPlants && IS_CROSS[b])) return { x, y, z, nx, ny, nz, b, t };
      if (tmx < tmy && tmx < tmz) { t = tmx; tmx += tdx; x += sx; nx = -sx; ny = 0; nz = 0; }
      else if (tmy < tmz) { t = tmy; tmy += tdy; y += sy; nx = 0; ny = -sy; nz = 0; }
      else { t = tmz; tmz += tdz; z += sz; nx = 0; ny = 0; nz = -sz; }
      if (t > maxDist) return null;
    }
    return null;
  }
  // segment clearance for camera
  rayClear(ox, oy, oz, dx, dy, dz, maxDist, throughLeaves = false) {
    // only solid blocks count: a carpet, a chain or a cobweb is no wall (and there may well be a floor behind it)
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz), t = 0; const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = dx === 0 ? Infinity : Math.abs(1 / dx), tdy = dy === 0 ? Infinity : Math.abs(1 / dy), tdz = dz === 0 ? Infinity : Math.abs(1 / dz);
    let tmx = dx === 0 ? Infinity : dx > 0 ? (x + 1 - ox) * tdx : (ox - x) * tdx, tmy = dy === 0 ? Infinity : dy > 0 ? (y + 1 - oy) * tdy : (oy - y) * tdy, tmz = dz === 0 ? Infinity : dz > 0 ? (z + 1 - oz) * tdz : (oz - z) * tdz;
    for (let i = 0; i < 400; i++) { const b = this.get(x, y, z); if (IS_SOLID[b] && !(throughLeaves && isLeaves(b))) return t; if (tmx < tmy && tmx < tmz) { t = tmx; tmx += tdx; x += sx; } else if (tmy < tmz) { t = tmy; tmy += tdy; y += sy; } else { t = tmz; tmz += tdz; z += sz; } if (t > maxDist) return maxDist; }
    return maxDist;
  }

  async generate(onProgress = () => {}) {
    if (this.dracula) { this.noiseFlowers = new Simplex(mulberry32(this.seed)); await generateDracula(this, onProgress, yieldFrame); return; } // (Transylvania is made by hand, see drac/)
    const seed = this.seed, rng = mulberry32(seed);
    const nA = new Simplex(rng), nB = new Simplex(rng), nC = new Simplex(rng), nM = new Simplex(rng), nR = new Simplex(rng), nT = new Simplex(rng), nX = new Simplex(rng);
    this.noiseFlowers = nX;
    const N = W * D; const hf = new Float32Array(N), tempA = new Float32Array(N), moistA = new Float32Array(N), riverA = new Float32Array(N), contA = new Float32Array(N), mmA = new Float32Array(N), valA = new Float32Array(N);
    const nile = this.egypt ? makeNile(seed, W, D) : null; this.nile = nile; const nD = this.egypt ? new Simplex(mulberry32(seed + 2468)) : null;
    onProgress(0.02, 'Shaping the island');
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        const i = x * D + z;
        const dx = (x - W / 2) / (W / 2), dz = (z - D / 2) / (D / 2);
        let d = Math.sqrt(dx * dx + dz * dz) + nA.fbm2(x * 0.006, z * 0.006, 3) * 0.24;
        const cont = 1 - smoothstep(0.56, 0.93, d);
        const base = nB.fbm2(x * 0.009, z * 0.009, 4);
        const hills = nC.fbm2(x * 0.022, z * 0.022, 3);
        const mm = this.norse ? smoothstep(0.0, 0.44, nM.fbm2(x * 0.0045 + 31, z * 0.0045 + 17, 3)) : this.egypt ? smoothstep(0.16, 0.56, nM.fbm2(x * 0.0045 + 31, z * 0.0045 + 17, 3)) : smoothstep(0.08, 0.5, nM.fbm2(x * 0.0045 + 31, z * 0.0045 + 17, 3));
        const ridge = nM.ridged2(x * 0.0115 + 5, z * 0.0115 + 9, 4);
        if (this.egypt) {
          // Sunsand: low rolling desert, long dune ridges, flat-topped mesas with cliff steps, and the Nile's green valley
          let h = SEA - 15 + cont * (17.5 + base * 4.6 + hills * 2.4) + smoothstep(0.55, 0.85, cont) * 2.6 + cont * cont * mm * Math.pow(ridge, 1.2) * 34;
          if (h > SEA + 9) { const k = (h - SEA - 9) / 4.5, fl = Math.floor(k); h = SEA + 9 + (fl + smoothstep(0.62, 0.96, k - fl)) * 4.5; }
          const nd = nile.dist(x, z), hw = nile.hw(z), bank = 19 + nB.noise2(x * 0.02, z * 0.02) * 6;
          const duneMask = smoothstep(-0.05, 0.35, nD.fbm2(x * 0.005 + 70, z * 0.005 - 30, 2)) * smoothstep(0.45, 0.78, cont) * (1 - mm) * smoothstep(hw + bank, hw + bank + 26, nd);
          const wu = x * 0.866 + z * 0.5, wv = -x * 0.5 + z * 0.866; const rn = 1 - Math.abs(nD.noise2(wu * 0.03, wv * 0.011));
          h += Math.pow(rn, 2.4) * 6.5 * duneMask + nD.noise2(x * 0.09, z * 0.09) * 0.6 * duneMask;
          let rf = 0, val = 0;
          if (cont > 0.22) {
            if (nd < hw) { h = Math.min(h, SEA - 2.5 - 2.5 * (1 - nd / hw)); rf = 1; }
            else if (nd < hw + bank + 14) { const k = 1 - smoothstep(hw + bank * 0.55, hw + bank + 14, nd); const target = SEA + 1.1 + (nd - hw) * 0.085; if (h > target || cont > 0.5) h = h + (target - h) * k; val = k; }
          }
          hf[i] = h; riverA[i] = rf; contA[i] = cont; mmA[i] = mm; valA[i] = val;
          tempA[i] = 0.55 + nT.fbm2(x * 0.0032, z * 0.0032, 2) * 0.2; moistA[i] = nA.fbm2(x * 0.004 + 100, z * 0.004 + 100, 2);
          continue;
        }
        if (this.dino) {
          // Dino Island: warm jungle hills, swamps flattened just above the water, stepped red badlands, rivers,
          // and an ice age across the north
          const zn = z / D + nT.noise2(x * 0.011, z * 0.011) * 0.05; const cold = 1 - smoothstep(0.34, 0.44, zn);
          const m = nA.fbm2(x * 0.004 + 100, z * 0.004 + 100, 2);
          let h = SEA - 15 + cont * (17.5 + base * 6 + hills * 4) + cont * cont * mm * Math.pow(ridge, 1.3) * (44 + cold * 10);
          const sw = smoothstep(0.08, 0.3, m) * (1 - cold) * smoothstep(0.5, 0.72, cont) * (1 - mm);
          if (sw > 0 && h < SEA + 10) h = lerp(h, SEA + 0.7 + nC.noise2(x * 0.08, z * 0.08) * 1.5, sw);
          const dry = smoothstep(-0.2, -0.38, m) * (1 - cold);
          if (dry > 0 && h > SEA + 7) { const k = (h - SEA - 7) / 4, fl = Math.floor(k); h = lerp(h, SEA + 7 + (fl + smoothstep(0.6, 0.95, k - fl)) * 4, dry); }
          const rv = Math.abs(nR.fbm2(x * 0.0031 + 7, z * 0.0031 + 3, 2)); let rf = 0;
          if (cont > 0.4) { rf = 1 - smoothstep(0.012, 0.05, rv); const target = SEA - 3.2; if (h > target && rf > 0) h = lerp(h, target, rf * (1 - mm * 0.85)); }
          hf[i] = h; riverA[i] = rf * (1 - mm * 0.85); contA[i] = cont; mmA[i] = mm;
          tempA[i] = 0.5 - 1.3 * cold + nT.fbm2(x * 0.0032, z * 0.0032, 2) * 0.15; moistA[i] = m;
          continue;
        }
        let h = SEA - 15 + cont * (17.5 + base * 5.5 + hills * 3.4) + cont * cont * mm * Math.pow(ridge, 1.35) * (this.norse ? 52 : 48);
        const rv = Math.abs(nR.fbm2(x * 0.0031 + 7, z * 0.0031 + 3, 2));
        let rf = 0;
        if (cont > 0.4 && !this.norse) { rf = 1 - smoothstep(0.012, 0.05, rv); const target = SEA - 3.2; if (h > target && rf > 0) h = lerp(h, target, rf * (1 - mm * 0.85)); }
        hf[i] = h; riverA[i] = rf * (1 - mm * 0.85); contA[i] = cont; mmA[i] = mm;
        tempA[i] = this.xmas ? -0.62 + nT.fbm2(x * 0.0032, z * 0.0032, 2) * 0.15 : this.norse ? -0.4 + nT.fbm2(x * 0.0032, z * 0.0032, 2) * 0.55 : nT.fbm2(x * 0.0032, z * 0.0032, 2) * 0.7 + (z / D - 0.5) * 1.05;
        moistA[i] = nA.fbm2(x * 0.004 + 100, z * 0.004 + 100, 2);
      }
    }
    if (this.lava) {
      // a big volcano, away from the middle of the island (where camp usually ends up)
      const vr = mulberry32(seed + 616); let best = null;
      for (let t = 0; t < 800; t++) {
        const x = 56 + vr() * (W - 112), z = 56 + vr() * (D - 112); const i = (x | 0) * D + (z | 0); const dc = Math.hypot(x - W / 2, z - D / 2);
        if (dc < 62 || dc > 118 || contA[i] < 0.75) continue; const sc = contA[i] + vr() * 0.3; if (!best || sc > best.sc) best = { x: Math.round(x), z: Math.round(z), sc };
      }
      if (best) {
        const R = 50, top = SEA + 52, cr = 7.5; const rimH = SEA + 2 + (top - SEA - 2) * Math.pow(1 - cr / R, 1.35);
        this.volcano = { x: best.x, z: best.z, R, top: Math.round(rimH), crater: cr, lavaY: Math.round(rimH) - 3 };
        for (let x = best.x - R; x <= best.x + R; x++) for (let z = best.z - R; z <= best.z + R; z++) {
          if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) continue; const d = Math.hypot(x - best.x, z - best.z); if (d > R) continue;
          const i = x * D + z; const k = 1 - d / R; const n = nC.noise2(x * 0.09, z * 0.09) * 1.8;
          const coneH = (dd) => SEA + 2 + (top - SEA - 2) * Math.pow(Math.max(0, 1 - dd / R), 1.35);
          let hv = coneH(d) + n * k; if (d < cr) hv = coneH(cr) - 5; else if (d < cr + 2) hv = coneH(d) + 1;
          if (hv > hf[i]) { hf[i] = hv; riverA[i] = 0; } mmA[i] = Math.max(mmA[i], 0.6 * k + 0.2);
        }
      }
    }
    if (this.norse) carveFjords(this, seed, hf, riverA, contA, mmA);
    if (this.dino) { raiseVolcano(this, seed, hf, riverA, contA, mmA, tempA, nC); carveRexValley(this, seed, hf, riverA, contA, mmA, tempA); }
    await yieldFrame(); onProgress(0.12, 'Painting biomes');
    const hi = this.ground;
    for (let i = 0; i < N; i++) hi[i] = Math.max(2, Math.min(H - 8, Math.floor(hf[i])));
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const i = x * D + z, h = hf[i];
      const t = tempA[i] - Math.max(0, h - (SEA + 16)) * 0.032, m = moistA[i];
      const cherry = nB.noise2(x * 0.0075 + 300, z * 0.0075 + 300);
      let b;
      if (this.dino) {
        const fb = forcedBiome(this, x, z, BIOME);
        if (h < SEA - 0.4 && fb < 0) b = riverA[i] > 0.25 && contA[i] > 0.5 ? BIOME.RIVER : BIOME.OCEAN;
        else if (fb >= 0) b = fb;
        else if (t < -0.3) b = (h > SEA + 17 || (h > SEA + 9 && mmA[i] > 0.4)) ? BIOME.SNOWPEAK : BIOME.TUNDRA;
        else if (h < SEA + 1.7 && contA[i] < 0.9 && riverA[i] < 0.15) b = BIOME.BEACH;
        else if (h > SEA + 22 || (h > SEA + 14 && mmA[i] > 0.45)) b = BIOME.MOUNTAIN;
        else if (m > 0.08 && h < SEA + 4.5) b = BIOME.CHERRY;
        else if (m < -0.22) b = BIOME.DESERT;
        else if (m > 0.0 || cherry > 0.3) b = BIOME.FOREST;
        else if (cherry < -0.2) b = BIOME.AUTUMN;
        else b = BIOME.MEADOW;
      } else
      if (this.egypt) {
        const val = valA[i];
        if (h < SEA - 0.4) b = riverA[i] > 0.5 && contA[i] > 0.22 ? BIOME.RIVER : BIOME.OCEAN;
        else if (val > 0.5) b = h < SEA + 1.55 && val > 0.85 ? BIOME.CHERRY : (m > 0.12 || cherry > 0.3) ? BIOME.FOREST : BIOME.MEADOW;
        else if (h < SEA + 1.7 && contA[i] < 0.9) b = BIOME.BEACH;
        else if (h > SEA + 22) b = BIOME.SNOWPEAK;
        else if (h > SEA + 9.5 && mmA[i] > 0.28) b = BIOME.MOUNTAIN;
        else if (m > 0.3 && contA[i] > 0.6) b = BIOME.AUTUMN;
        else if (cherry < -0.38 || m < -0.42) b = BIOME.TUNDRA;
        else b = BIOME.DESERT;
      } else
      if (this.norse) {
        if (h < SEA - 0.4) b = riverA[i] > 0.5 && contA[i] > 0.3 ? BIOME.RIVER : BIOME.OCEAN;
        else if (h < SEA + 1.7 && contA[i] < 0.9) b = BIOME.BEACH;
        else if (h > SEA + 27) b = BIOME.SNOWPEAK;
        else if (h > SEA + 14 && mmA[i] > 0.42) b = BIOME.MOUNTAIN;
        else if (cherry > 0.36) b = BIOME.CHERRY;
        else if (t < -0.56) b = BIOME.TUNDRA;
        else if (m > 0.1) b = BIOME.FOREST;
        else if (m < -0.3) b = BIOME.DESERT;
        else if (cherry < -0.22) b = BIOME.AUTUMN;
        else b = BIOME.MEADOW;
      } else
      if (this.lava) {
        if (h < SEA - 0.4) b = riverA[i] > 0.25 && contA[i] > 0.5 ? BIOME.RIVER : BIOME.OCEAN;
        else if (h < SEA + 1.7 && contA[i] < 0.9 && riverA[i] < 0.15) b = BIOME.BEACH;
        else if (h > SEA + 27) b = BIOME.SNOWPEAK;
        else if (h > SEA + 16 && mmA[i] > 0.45) b = BIOME.MOUNTAIN;
        else if (cherry > 0.32) b = BIOME.CHERRY;
        else if (m > 0.12) b = BIOME.AUTUMN;
        else if (m < -0.22) b = BIOME.DESERT;
        else b = BIOME.MEADOW;
      } else
      if (this.xmas) {
        if (h < SEA - 0.4) b = riverA[i] > 0.25 && contA[i] > 0.5 ? BIOME.RIVER : BIOME.OCEAN;
        else if (h < SEA + 1.7 && contA[i] < 0.9 && riverA[i] < 0.15) b = BIOME.BEACH;
        else if (h > SEA + 27) b = BIOME.SNOWPEAK;
        else if (h > SEA + 16 && mmA[i] > 0.45) b = BIOME.MOUNTAIN;
        else if (cherry > 0.3) b = BIOME.CHERRY;
        else if (m > 0.0) b = BIOME.FOREST;
        else b = BIOME.MEADOW;
      } else
      if (h < SEA - 0.4) b = riverA[i] > 0.25 && contA[i] > 0.5 ? BIOME.RIVER : BIOME.OCEAN;
      else if (h < SEA + 1.7 && contA[i] < 0.9 && riverA[i] < 0.15) b = t < -0.45 ? BIOME.TUNDRA : BIOME.BEACH;
      else if (h > SEA + 27) b = t < 0.05 || h > SEA + 37 ? BIOME.SNOWPEAK : BIOME.MOUNTAIN;
      else if (h > SEA + 16 && mmA[i] > 0.45) b = BIOME.MOUNTAIN;
      else if (t < -0.4) b = BIOME.TUNDRA;
      else if (t > 0.36 && m < 0.08) b = BIOME.DESERT;
      else if (cherry > 0.36 && t > -0.28 && t < 0.34) b = BIOME.CHERRY;
      else if (t < -0.14) b = BIOME.AUTUMN;
      else if (m > 0.1) b = BIOME.FOREST;
      else b = BIOME.MEADOW;
      this.biome[i] = b;
      const tx = clamp((t + 0.6) / 1.2, 0, 1), ty = clamp((m + 0.45) / 0.9, 0, 1);
      let g = bilerp(GR.cd, GR.wd, GR.cw, GR.ww, tx, ty), f = bilerp(FO.cd, FO.wd, FO.cw, FO.ww, tx, ty);
      if (b === BIOME.CHERRY) { g = [g[0] * 0.6 + 0x9a * 0.4, g[1] * 0.6 + 0xd8 * 0.4, g[2] * 0.6 + 0x6a * 0.4]; }
      if (b === BIOME.AUTUMN) { g = [g[0] * 0.5 + 0xc0 * 0.5, g[1] * 0.5 + 0xb2 * 0.5, g[2] * 0.5 + 0x52 * 0.5]; }
      if (this.lava) { g = [g[0] * 0.35 + 0x9a * 0.65, g[1] * 0.35 + 0x8e * 0.65, g[2] * 0.35 + 0x4a * 0.65]; f = [f[0] * 0.4 + 0x8a * 0.6, f[1] * 0.4 + 0x62 * 0.6, f[2] * 0.4 + 0x2a * 0.6]; }
      if (this.egypt) {
        const mix = (c, k, a) => [c[0] * (1 - a) + k[0] * a, c[1] * (1 - a) + k[1] * a, c[2] * (1 - a) + k[2] * a];
        const K = b === BIOME.AUTUMN ? [0xc4, 0xb0, 0x4a] : b === BIOME.CHERRY ? [0x56, 0xb0, 0x3c] : b === BIOME.FOREST ? [0x4c, 0xaa, 0x3a] : b === BIOME.MEADOW ? [0x6a, 0xbc, 0x3a] : [0xa8, 0xa8, 0x52];
        g = mix(g, K, 0.72); f = mix(f, b === BIOME.AUTUMN ? [0x86, 0x98, 0x3a] : [0x48, 0x9c, 0x36], 0.62);
      }
      if (this.dino) {
        const mix = (c, k, a) => [c[0] * (1 - a) + k[0] * a, c[1] * (1 - a) + k[1] * a, c[2] * (1 - a) + k[2] * a]; const cold = t < -0.3;
        const K = cold ? [0x9c, 0xb4, 0x8a] : b === BIOME.FOREST ? [0x3a, 0x9c, 0x2c] : b === BIOME.CHERRY ? [0x5a, 0x8c, 0x3a] : b === BIOME.AUTUMN ? [0x86, 0xac, 0x3c] : b === BIOME.DESERT ? [0xae, 0x9e, 0x56] : b === BIOME.MOUNTAIN ? [0x6a, 0xa0, 0x4a] : [0x5e, 0xb4, 0x38];
        g = mix(g, K, 0.72); f = mix(f, cold ? [0x5c, 0x7e, 0x5a] : b === BIOME.CHERRY ? [0x4a, 0x7c, 0x30] : b === BIOME.AUTUMN ? [0x5e, 0x9a, 0x30] : [0x2c, 0x8e, 0x2a], 0.62);
      }
      if (this.norse) {
        const mix = (c, k, a) => [c[0] * (1 - a) + k[0] * a, c[1] * (1 - a) + k[1] * a, c[2] * (1 - a) + k[2] * a];
        const K = b === BIOME.DESERT ? [0x8e, 0x8a, 0x52] : b === BIOME.AUTUMN ? [0xa8, 0xb0, 0x4a] : b === BIOME.CHERRY ? [0x48, 0xa0, 0x4c] : [0x5c, 0xae, 0x5e];
        g = mix(g, K, 0.6); f = mix(f, b === BIOME.AUTUMN ? [0xe0, 0xb8, 0x3a] : [0x3e, 0x8a, 0x4e], 0.5);
      }
      g = calm(g); f = calm(f);
      const gl = linTint((Math.round(g[0]) << 16) | (Math.round(g[1]) << 8) | Math.round(g[2]));
      const fl = linTint((Math.round(f[0]) << 16) | (Math.round(f[1]) << 8) | Math.round(f[2]));
      this.grassTint.set(gl, i * 3); this.foliageTint.set(fl, i * 3);
    }
    await yieldFrame(); onProgress(0.22, 'Laying stone and soil');
    const data = this.data;
    // kinds of stone: granite and marble blobs everywhere, basalt down deep (smooth 3D noise on a coarse lattice)
    const nS = new Simplex(mulberry32(seed + 991)); const LX = (W >> 2) + 2, LY = (H >> 2) + 2, LZ = (D >> 2) + 2; const latA = new Float32Array(LX * LY * LZ), latB = new Float32Array(LX * LY * LZ);
    for (let i = 0; i < LX; i++) for (let j = 0; j < LY; j++) for (let k = 0; k < LZ; k++) { const o = (i * LY + j) * LZ + k; latA[o] = nS.noise3(i * 0.18, j * 0.28, k * 0.18); latB[o] = nS.noise3(i * 0.24 + 40, j * 0.24, k * 0.24 + 40); }
    const lat = (L, x, y, z) => { const fx = x / 4, fy = y / 4, fz = z / 4; const i = fx | 0, j = fy | 0, k = fz | 0; const tx = fx - i, ty = fy - j, tz = fz - k; const o = (a, b, c) => L[((i + a) * LY + (j + b)) * LZ + (k + c)];
      return lerp(lerp(lerp(o(0, 0, 0), o(1, 0, 0), tx), lerp(o(0, 1, 0), o(1, 1, 0), tx), ty), lerp(lerp(o(0, 0, 1), o(1, 0, 1), tx), lerp(o(0, 1, 1), o(1, 1, 1), tx), ty), tz); };
    const stoneKind = (x, y, z) => { const n = lat(latA, x, y, z); if (n > 0.46) return B.GRANITE; if (n < -0.5) return B.MARBLE; if (y < 16 && lat(latB, x, y, z) > 0.3) return B.BASALT; return B.STONE; };
    const oreOrStone = (x, y, z, depth, slope) => {
      if (this.dino && depth > 0 && depth < 18) { const f = hash3(x >> 1, y >> 1, z >> 1, seed + 81); if (f < 0.022) return B.FOSSIL_ORE; if (f > 0.9955 && depth > 2) return B.AMBER_ORE; }
      if (depth > 1 || slope >= 3) {
        const c = hash3(x >> 1, y >> 1, z >> 1, seed + 5);
        if (depth > 1 || hash3(x, y, z, seed + 6) < 0.5) {
          if (c < 0.016) return B.COBALT_ORE; if (c < 0.042) return B.COAL_ORE; if (c < 0.058) return B.COPPER_ORE; if (c < 0.07 && y < SEA + 18) return B.IRON_ORE;
          if (c > 0.9955 && y < SEA + 14) return B.SUN_ORE; if (c > 0.993 && y < SEA - 2) return B.RUBY_ORE; if (c > 0.9905 && y < SEA + 6) return B.VERDITE_ORE;
        }
      }
      return stoneKind(x, y, z);
    };
    const glacierN = (x, z) => nX.noise2(x * 0.035 + 500, z * 0.035 - 200);
    const slopeAt = (x, z) => { const h = hi[x * D + z]; let s = 0; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = clamp(x + ax, 0, W - 1), nz = clamp(z + az, 0, D - 1); s = Math.max(s, Math.abs(hi[nx * D + nz] - h)); } return s; };
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        const i = x * D + z, h = hi[i], b = this.biome[i], base = i * H, slope = slopeAt(x, z);
        const cold = tempA[i] < -0.45;
        data[base] = B.BEDROCK;
        for (let y = 1; y <= h; y++) {
          const depth = h - y; let blk = B.STONE;
          if (this.lava && b !== BIOME.OCEAN && b !== BIOME.RIVER) {
            switch (b) {
              case BIOME.BEACH: blk = depth === 0 ? (hash2(x, z, seed + 7) < 0.55 ? B.ASH : B.GRAVEL) : depth < 4 ? B.GRAVEL : B.BASALT; break;
              case BIOME.DESERT: blk = depth < 3 ? B.ASH : depth < 7 ? B.BASALT : B.STONE; break;
              case BIOME.MOUNTAIN: blk = depth === 0 ? (slope >= 3 ? (hash2(x, z, seed + 9) < 0.3 ? B.OBSIDIAN : B.BASALT) : (hash2(x, z, seed + 5) < 0.3 ? B.ASH : B.BASALT)) : depth < 3 ? B.BASALT : B.STONE; break;
              case BIOME.SNOWPEAK: blk = depth === 0 ? (slope >= 3 ? (hash2(x, z, seed + 3) < 0.25 ? B.MAGMA_ROCK : B.BASALT) : B.ASH) : depth < 2 ? B.ASH : B.BASALT; break;
              default:
                if (slope >= 4) blk = depth < 1 && slope < 5 ? B.DIRT : B.BASALT;
                else blk = depth === 0 ? (h <= SEA ? B.GRAVEL : (b === BIOME.MEADOW && hash2(x >> 2, z >> 2, seed + 13) < 0.2 ? B.ASH : B.GRASS)) : depth < 4 ? (h <= SEA ? B.GRAVEL : B.DIRT) : B.STONE;
            }
            if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
            else if (blk === B.BASALT && depth > 0 && hash3(x, y, z, seed + 17) < 0.04) blk = B.MAGMA_ROCK;
            data[base + y] = blk; continue;
          }
          if (this.egypt && b !== BIOME.OCEAN && b !== BIOME.RIVER) {
            switch (b) {
              case BIOME.BEACH: blk = depth < 4 ? B.SAND : depth < 8 ? B.SANDSTONE : B.STONE; break;
              case BIOME.DESERT: blk = depth < 5 ? B.SAND : depth < 11 ? B.SANDSTONE : B.STONE; if (slope >= 4 && depth < 7) blk = B.SANDSTONE; break;
              case BIOME.TUNDRA: { const hh = hash2(x >> 2, z >> 2, seed + 71), hf2 = hash2(x, z, seed + 75); blk = depth === 0 ? (hh < 0.22 ? (hf2 < 0.8 ? B.GRAVEL : B.SAND) : hh < 0.6 ? (hf2 < 0.85 ? B.SANDSTONE : B.SAND) : B.SAND) : depth < 8 ? B.SANDSTONE : B.STONE; break; }
              case BIOME.MOUNTAIN: case BIOME.SNOWPEAK: {
                // layered cliffs: bands of sandstone and red clay (and pink granite up on the highest cliffs), sand on the flat tops
                if (depth === 0 && slope < 3) blk = hash2(x, z, seed + 72) < 0.72 ? B.SAND : B.SANDSTONE;
                else if (depth > 14) blk = B.STONE;
                else { const band = ((y + Math.floor(hash2(x >> 3, z >> 3, seed + 73) * 2)) % 9 + 9) % 9; blk = band < 2 ? B.CLAY : band === 5 && b === BIOME.SNOWPEAK ? B.GRANITE : band === 6 && b === BIOME.SNOWPEAK ? B.CLAY : B.SANDSTONE; }
                break;
              }
              default:
                if (slope >= 4) blk = depth < 9 ? B.SANDSTONE : B.STONE;
                else blk = depth === 0 ? (h <= SEA ? (hash2(x, z, seed + 74) < 0.5 ? B.CLAY : B.SAND) : B.GRASS) : depth < 3 ? (h <= SEA ? B.SAND : B.DIRT) : depth < 9 ? B.SANDSTONE : B.STONE;
            }
            if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
            data[base + y] = blk; continue;
          }
          if (this.dino && b !== BIOME.OCEAN && b !== BIOME.RIVER) {
            const V = this.volcano; const vd = V ? Math.hypot(x - V.x, z - V.z) : 999;
            switch (b) {
              case BIOME.BEACH: blk = depth < 4 ? B.SAND : depth < 8 ? B.SANDSTONE : B.STONE; if (depth > 2 && depth < 8 && hash3(x, y, z, seed + 84) < 0.01) blk = B.AMBER_ORE; break;
              case BIOME.CHERRY: blk = depth === 0 ? (h <= SEA + 1 || hash2(x >> 1, z >> 1, seed + 85) < 0.45 ? B.MUD : B.GRASS) : depth < 3 ? B.MUD : depth < 6 ? B.CLAY : B.STONE; break;
              case BIOME.DESERT: {
                // red badlands: bands of clay and sandstone, sand and gravel on the flat tops, fossils sticking out of the cliffs
                if (depth === 0 && slope < 3) { const pt = hash2(x >> 3, z >> 3, seed + 86) + (hash2(x, z, seed + 92) - 0.5) * 0.35; blk = pt < 0.6 ? B.SAND : pt < 0.82 ? B.CLAY : B.GRAVEL; }
                else if (depth > 16) blk = B.STONE;
                else { const band = ((y + Math.floor(hash2(x >> 3, z >> 3, seed + 87) * 2)) % 7 + 7) % 7; blk = band < 2 ? B.CLAY : band === 4 ? B.GRANITE : B.SANDSTONE; if (slope >= 2 && hash3(x, y, z, seed + 88) < 0.045) blk = B.FOSSIL_ORE; }
                break;
              }
              case BIOME.TUNDRA: blk = depth === 0 ? (slope >= 4 ? B.STONE : hash2(x >> 2, z >> 2, seed + 89) < 0.16 ? B.GRAVEL : hash2(x >> 1, z >> 1, seed + 90) < 0.3 ? B.SNOW : B.SNOW_GRASS) : depth < 3 && slope < 4 ? B.DIRT : B.STONE; break;
              case BIOME.SNOWPEAK: { const gl = glacierN(x, z) > 0.0; blk = depth === 0 ? (slope >= 4 ? B.STONE : gl ? B.GLACIER : B.SNOW) : depth < 3 && slope < 4 ? (gl ? B.GLACIER : B.SNOW) : B.STONE; break; }
              case BIOME.MOUNTAIN:
                if (vd < (V ? V.R * 0.62 : 0)) blk = depth === 0 ? (slope >= 3 ? (hash2(x, z, seed + 9) < 0.25 ? B.OBSIDIAN : B.BASALT) : (hash2(x, z, seed + 5) < 0.4 ? B.ASH : B.BASALT)) : depth < 4 ? B.BASALT : B.STONE;
                else blk = depth === 0 ? (slope >= 3 ? (hash2(x >> 1, z >> 1, seed + 9) < 0.3 ? B.GRANITE : B.STONE) : (hash2(x, z, seed + 5) < 0.14 ? B.GRAVEL : B.GRASS)) : depth < 3 && slope < 3 ? B.DIRT : B.STONE;
                break;
              default:
                if (slope >= 4) blk = depth < 1 && slope < 5 ? B.DIRT : B.STONE;
                else blk = depth === 0 ? (h <= SEA ? B.SAND : (b === BIOME.AUTUMN && hash2(x >> 1, z >> 1, seed + 91) < 0.22 ? B.DIRT : B.GRASS)) : depth < 4 ? (h <= SEA ? B.SAND : B.DIRT) : B.STONE;
            }
            if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
            data[base + y] = blk; continue;
          }
          if (this.norse && b !== BIOME.OCEAN && b !== BIOME.RIVER) {
            switch (b) {
              case BIOME.BEACH: blk = depth === 0 ? (hash2(x, z, seed + 7) < 0.5 ? B.GRAVEL : hash2(x, z, seed + 8) < 0.35 ? B.STONE : B.SAND) : depth < 3 ? B.GRAVEL : B.STONE; break;
              case BIOME.SNOWPEAK: { const gl = glacierN(x, z) > 0.05; blk = depth === 0 ? (slope >= 4 ? B.STONE : gl ? B.GLACIER : B.SNOW) : depth < 3 && slope < 4 ? (gl ? B.GLACIER : B.SNOW) : B.STONE; break; }
              case BIOME.MOUNTAIN: blk = depth === 0 ? (slope >= 3 ? (hash2(x >> 1, z >> 1, seed + 9) < 0.35 ? B.GRANITE : B.STONE) : (h > SEA + 21 ? B.SNOW : hash2(x, z, seed + 5) < 0.14 ? B.GRAVEL : B.SNOW_GRASS)) : depth < 3 && slope < 3 ? B.DIRT : B.STONE; break;
              case BIOME.TUNDRA: blk = depth === 0 ? (slope >= 4 ? B.STONE : B.SNOW) : depth < 2 && slope < 4 ? B.SNOW : depth < 4 ? B.DIRT : B.STONE; break;
              case BIOME.FOREST: blk = depth === 0 ? (slope >= 4 ? B.STONE : B.SNOW_GRASS) : depth < 4 ? B.DIRT : B.STONE; break;
              default:
                if (slope >= 4) blk = depth < 1 && slope < 5 ? B.DIRT : (hash2(x >> 1, z >> 1, seed + 31) < 0.3 ? B.GRANITE : B.STONE);
                else blk = depth === 0 ? (h <= SEA ? B.GRAVEL : B.GRASS) : depth < 4 ? (h <= SEA ? B.GRAVEL : B.DIRT) : B.STONE;
            }
            if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
            data[base + y] = blk; continue;
          }
          if (this.xmas && b !== BIOME.OCEAN && b !== BIOME.RIVER && b !== BIOME.SNOWPEAK) {
            if (b === BIOME.BEACH) blk = depth === 0 ? B.SNOW : depth < 4 ? B.SAND : depth < 7 ? B.SANDSTONE : B.STONE;
            else if (b === BIOME.MOUNTAIN) blk = depth === 0 ? (slope >= 3 ? B.STONE : B.SNOW) : depth < 3 && slope < 3 ? B.DIRT : B.STONE;
            else blk = slope >= 4 ? (depth < 1 ? B.SNOW : B.STONE) : depth === 0 ? (h <= SEA ? B.SNOW : B.SNOW_GRASS) : depth < 4 ? B.DIRT : B.STONE;
            if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
            data[base + y] = blk; continue;
          }
          switch (b) {
            case BIOME.OCEAN: case BIOME.RIVER:
              if (depth < 3) blk = h >= SEA - 5 ? B.SAND : (hash2(x >> 2, z >> 2, seed) < 0.5 ? B.GRAVEL : B.SAND); if (depth === 0 && h < SEA - 9 && hash2(x, z, seed + 3) < 0.3) blk = B.CLAY; break;
            case BIOME.BEACH: blk = depth < 4 ? B.SAND : depth < 7 ? B.SANDSTONE : B.STONE; break;
            case BIOME.DESERT: blk = depth < 4 ? B.SAND : depth < 8 ? B.SANDSTONE : B.STONE; if (slope >= 4 && depth < 6) blk = B.SANDSTONE; break;
            case BIOME.TUNDRA: blk = depth === 0 ? (slope >= 4 ? B.STONE : B.SNOW_GRASS) : depth < 4 ? (slope >= 4 ? B.STONE : B.DIRT) : B.STONE; break;
            case BIOME.SNOWPEAK: blk = depth === 0 ? (slope >= 4 ? B.STONE : B.SNOW) : depth < 2 && slope < 3 ? B.SNOW : B.STONE; break;
            case BIOME.MOUNTAIN: blk = depth === 0 ? (slope >= 3 ? B.STONE : (hash2(x, z, seed + 5) < 0.12 ? B.GRAVEL : B.GRASS)) : depth < 3 && slope < 3 ? B.DIRT : B.STONE; break;
            default:
              if (slope >= 4) blk = depth < 1 && slope < 5 ? B.DIRT : B.STONE;
              else blk = depth === 0 ? (h <= SEA ? B.SAND : B.GRASS) : depth < 4 ? (h <= SEA ? B.SAND : B.DIRT) : B.STONE;
          }
          if (blk === B.STONE) blk = oreOrStone(x, y, z, depth, slope);
          data[base + y] = blk;
        }
        if (this.norse) {
          // open fjords, frozen lakes and ice floes along the coast
          if (h < SEA) for (let y = h + 1; y <= SEA; y++) data[base + y] = B.WATER;
          if (h < SEA && b === BIOME.OCEAN && (contA[i] > 0.58 || (contA[i] > 0.22 && h > SEA - 6 && glacierN(x * 1.7 + 40, z * 1.7) > 0.12))) data[base + SEA] = B.ICE;
          continue;
        }
        if (this.dino) {
          // the ice age freezes rivers, lakes and the sea along the northern coast, but leaves open water further out
          if (h < SEA) for (let y = h + 1; y <= SEA; y++) data[base + y] = B.WATER;
          if (h < SEA && cold && (b !== BIOME.OCEAN || contA[i] > 0.62 || (contA[i] > 0.4 && glacierN(x * 1.6, z * 1.6) > 0.15))) data[base + SEA] = B.ICE;
          continue;
        }
        if (h < SEA) for (let y = h + 1; y <= SEA; y++) data[base + y] = (y === SEA && cold && b !== BIOME.OCEAN) ? B.ICE : B.WATER;
        if (h < SEA && cold && b === BIOME.OCEAN && contA[i] > 0.3) data[base + SEA] = B.ICE;
        if (this.xmas && h < SEA && (b === BIOME.RIVER || contA[i] > 0.52 || (h > SEA - 5 && contA[i] > 0.3 && hash2(x >> 3, z >> 3, seed + 41) < 0.7))) data[base + SEA] = B.ICE;
      }
    }
    if (this.lava) this.addLava(seed);
    if (this.dino && this.volcano) this.addLava(seed, true);
    await yieldFrame(); onProgress(0.4, 'Planting forests');
    this.findCamp();
    const mask = new Uint8Array(N);
    const markMask = (x, z, r) => { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { const xx = x + a, zz = z + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; } };
    markMask(this.camp.x, this.camp.z, 9);
    const trng = mulberry32(seed + 77);
    // giant blossom tree near camp
    if (this.egypt) giantPalms(this, this.camp.x - 14, this.camp.z - 10, trng, mask);
    else if (this.dino) { const gx = clamp(this.camp.x - 14, 12, W - 12), gz = clamp(this.camp.z - 10, 12, D - 12); const gy = this.ground[gx * D + gz] + 1; if (gy > SEA + 1) { bigJungleTree(this, gx, gy, gz, trng, 5); this.giant = { x: gx, z: gz, y: gy }; for (let a = -9; a <= 9; a++) for (let c = -9; c <= 9; c++) { const xx = gx + a, zz = gz + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; } } }
    else this.giantTree(this.camp.x - 14, this.camp.z - 10, trng, mask);
    for (let x = 3; x < W - 3; x++) {
      for (let z = 3; z < D - 3; z++) {
        const i = x * D + z; if (mask[i]) continue;
        const h = hi[i], b = this.biome[i], top = data[i * H + h];
        if (h + 12 >= H || h < SEA) continue;
        const r = hash2(x, z, seed + 11);
        let p = 0;
        switch (b) { case BIOME.FOREST: p = 0.05; break; case BIOME.AUTUMN: p = 0.045; break; case BIOME.CHERRY: p = 0.028; break; case BIOME.MEADOW: p = 0.0045; break; case BIOME.TUNDRA: p = 0.022; break; case BIOME.MOUNTAIN: p = 0.01; break; case BIOME.DESERT: p = 0.006; break; }
        if (this.xmas) p = { [BIOME.FOREST]: 0.05, [BIOME.CHERRY]: 0.032, [BIOME.MEADOW]: 0.006, [BIOME.MOUNTAIN]: 0.012, [BIOME.BEACH]: 0.002 }[b] || 0;
        if (this.lava) p = { [BIOME.AUTUMN]: 0.04, [BIOME.CHERRY]: 0.018, [BIOME.MEADOW]: 0.004, [BIOME.MOUNTAIN]: 0.005 }[b] || 0;
        if (this.egypt) p = { [BIOME.FOREST]: 0.034, [BIOME.MEADOW]: 0.0055, [BIOME.CHERRY]: 0.012, [BIOME.AUTUMN]: 0.011, [BIOME.BEACH]: 0.0035 }[b] || 0;
        if (this.dino) p = { [BIOME.FOREST]: 0.062, [BIOME.CHERRY]: 0.026, [BIOME.AUTUMN]: 0.04, [BIOME.MEADOW]: 0.007, [BIOME.TUNDRA]: 0.012, [BIOME.MOUNTAIN]: 0.008, [BIOME.DESERT]: 0.0016, [BIOME.BEACH]: 0.003 }[b] || 0;
        if (this.norse) p = { [BIOME.FOREST]: 0.052, [BIOME.AUTUMN]: 0.042, [BIOME.CHERRY]: 0.016, [BIOME.MEADOW]: 0.006, [BIOME.TUNDRA]: 0.01, [BIOME.MOUNTAIN]: 0.012, [BIOME.DESERT]: 0.0025 }[b] || 0;
        if (r < p) {
          const y = h + 1;
          if (this.egypt) { if (top !== B.GRASS && top !== B.SAND) continue; if (b === BIOME.AUTUMN) acacia(this, x, y, z, trng); else palm(this, x, y, z, trng); markMask(x, z, 2); continue; }
          if (this.dino) {
            if (b === BIOME.TUNDRA) { if (top !== B.SNOW_GRASS && top !== B.SNOW && top !== B.DIRT) continue; this.pine(x, y, z, trng, false, true); markMask(x, z, 2); continue; }
            if (top !== B.GRASS && top !== B.DIRT && top !== B.MUD && top !== B.SAND) continue;
            const k = trng();
            if (b === BIOME.FOREST) { if (k < 0.16 && x > 6 && z > 6 && x < W - 7 && z < D - 7) { bigJungleTree(this, x, y, z, trng); markMask(x, z, 5); continue; } if (k < 0.72) jungleTree(this, x, y, z, trng); else treeFern(this, x, y, z, trng); }
            else if (b === BIOME.CHERRY) { if (k < 0.75) swampTree(this, x, y, z, trng); else treeFern(this, x, y, z, trng); }
            else if (b === BIOME.AUTUMN) { if (k < 0.45) cycad(this, x, y, z, trng); else if (k < 0.8) treeFern(this, x, y, z, trng); else araucaria(this, x, y, z, trng); }
            else if (b === BIOME.MEADOW) { if (k < 0.4) treeFern(this, x, y, z, trng); else if (k < 0.7) araucaria(this, x, y, z, trng); else cycad(this, x, y, z, trng); }
            else if (b === BIOME.MOUNTAIN) araucaria(this, x, y, z, trng);
            else cycad(this, x, y, z, trng);
            markMask(x, z, 2); continue;
          }
          if (b === BIOME.DESERT) { if (top === B.SAND) { const ch = 1 + Math.floor(trng() * 3); for (let k = 0; k < ch; k++) this.setRaw(x, y + k, z, B.CACTUS); markMask(x, z, 1); } continue; }
          if (top !== B.GRASS && top !== B.SNOW_GRASS && top !== B.DIRT && !((this.xmas || this.norse) && top === B.SNOW)) continue;
          if (this.norse) {
            if (b === BIOME.AUTUMN) { if (trng() < 0.8) this.birch(x, y, z, trng, B.AUTUMN_LEAVES); else this.pine(x, y, z, trng, false, false); }
            else if (b === BIOME.CHERRY) { if (trng() < 0.6) this.birch(x, y, z, trng); else this.oak(x, y, z, trng, B.OAK_LEAVES); }
            else if (b === BIOME.MEADOW || b === BIOME.DESERT) { if (trng() < 0.45) this.birch(x, y, z, trng); else this.pine(x, y, z, trng, false, false); }
            else this.pine(x, y, z, trng, false, true);
            markMask(x, z, 2); continue;
          }
          if (this.xmas) { this.pine(x, y, z, trng, b === BIOME.CHERRY); markMask(x, z, 2); continue; }
          if (this.lava) { this.charredTree(x, y, z, trng, b === BIOME.CHERRY); markMask(x, z, 2); continue; }
          if (b === BIOME.FOREST) { if (trng() < 0.32) this.birch(x, y, z, trng); else this.oak(x, y, z, trng, B.OAK_LEAVES); }
          else if (b === BIOME.AUTUMN) { if (trng() < 0.25) this.pine(x, y, z, trng); else this.oak(x, y, z, trng, B.AUTUMN_LEAVES); }
          else if (b === BIOME.CHERRY) this.cherry(x, y, z, trng);
          else if (b === BIOME.TUNDRA || b === BIOME.MOUNTAIN) this.pine(x, y, z, trng);
          else this.oak(x, y, z, trng, trng() < 0.15 ? B.BIRCH_LEAVES : B.OAK_LEAVES);
          markMask(x, z, 2);
        }
      }
    }
    await yieldFrame(); onProgress(0.55, 'Growing flowers');
    for (let x = 1; x < W - 1; x++) {
      for (let z = 1; z < D - 1; z++) {
        const i = x * D + z, h = hi[i], b = this.biome[i];
        if (h + 2 >= H) continue;
        const top = data[i * H + h]; if (data[i * H + h + 1] !== B.AIR) continue;
        const r = hash2(x, z, seed + 21), r2 = hash2(x, z, seed + 22);
        let plant = 0;
        if (this.lava) {
          if (top === B.GRASS) {
            if (b === BIOME.CHERRY) { if (r < 0.035) plant = B.GLOWSHROOM; else if (r2 < 0.035) plant = B.FIRE_FLOWER; else if (r < 0.2) plant = B.TALL_GRASS; else if (r < 0.26) plant = B.FERN; else if (r2 > 0.994) plant = B.BERRY_BUSH; }
            else if (b === BIOME.AUTUMN) { if (r < 0.1) plant = B.TALL_GRASS; else if (r < 0.15) plant = B.FERN; else if (r2 < 0.03) plant = B.FIRE_FLOWER; else if (r2 > 0.993) plant = B.BERRY_BUSH; }
            else { if (r < 0.1) plant = B.TALL_GRASS; else if (r2 < 0.016) plant = B.FIRE_FLOWER; else if (r2 > 0.995) plant = B.BERRY_BUSH; else if (r < 0.105) plant = B.DEAD_BUSH; }
          } else if (top === B.ASH) { if (r < 0.012) plant = B.DEAD_BUSH; else if (r2 < 0.005) plant = B.FIRE_FLOWER; }
          else if ((top === B.BASALT || top === B.OBSIDIAN) && b === BIOME.MOUNTAIN && r < 0.003) { this.setRaw(x, h + 1, z, B.CRYSTAL); if (r2 < 0.5) this.setRaw(x, h + 2, z, B.CRYSTAL); }
          if (plant) data[i * H + h + 1] = plant;
          continue;
        }
        if (this.dino) {
          const fl = nX.noise2(x * 0.07, z * 0.07);
          let wet = false; if (top === B.GRASS || top === B.MUD || top === B.SAND) { for (let a = -2; a <= 2 && !wet; a++) for (let c = -2; c <= 2; c++) { const xx = x + a, zz = z + c; if (xx < 0 || zz < 0 || xx >= W || zz >= D) continue; if (data[(xx * D + zz) * H + SEA] === B.WATER) { wet = true; break; } } }
          if (top === B.GRASS) {
            if (b === BIOME.FOREST) { if (r < 0.12) plant = B.GIANT_FERN; else if (r < 0.3) plant = B.FERN; else if (r < 0.4) plant = B.TALL_GRASS; else if (r2 < 0.012) plant = B.GLOWSHROOM; else if (fl > 0.55 && r < 0.46) plant = r2 < 0.5 ? B.FLOWER_RED : B.FLOWER_PINK; else if (r2 > 0.994) plant = B.BERRY_BUSH; }
            else if (b === BIOME.CHERRY) { if (wet && r < 0.42) plant = B.HORSETAIL; else if (r < 0.15) plant = B.FERN; else if (r < 0.22) plant = B.HORSETAIL; else if (r2 < 0.01) plant = B.GLOWSHROOM; }
            else if (b === BIOME.AUTUMN) { if (r < 0.06) plant = B.GIANT_FERN; else if (r < 0.25) plant = B.FERN; else if (r < 0.3) plant = B.TALL_GRASS; else if (r2 < 0.006) plant = B.BERRY_BUSH; }
            else if (b === BIOME.MEADOW) { if (fl > 0.45 && r < 0.4) plant = [B.FLOWER_YELLOW, B.FLOWER_WHITE, B.FLOWER_PINK][Math.floor(hash2(x >> 3, z >> 3, seed + 23) * 3)]; else if (r < 0.2) plant = B.FERN; else if (r < 0.34) plant = B.TALL_GRASS; else if (r < 0.36) plant = B.GIANT_FERN; else if (r2 < 0.005) plant = B.BERRY_BUSH; }
            else if (b === BIOME.MOUNTAIN) { if (r < 0.08) plant = B.TALL_GRASS; else if (r < 0.1) plant = B.FERN; }
            else { if (r < 0.12) plant = B.TALL_GRASS; }
          } else if (top === B.MUD) { if (wet && r < 0.45) plant = B.HORSETAIL; else if (r < 0.1) plant = B.HORSETAIL; else if (r2 < 0.008) plant = B.GLOWSHROOM; }
          else if (top === B.SNOW_GRASS) { if (r < 0.03) plant = B.FERN; else if (r2 < 0.006) plant = B.FROSTBLOOM; else if (r2 > 0.997) plant = B.BERRY_BUSH; }
          else if (top === B.SNOW) { if (r2 < 0.004) plant = B.FROSTBLOOM; }
          else if ((top === B.SAND || top === B.GRAVEL) && b === BIOME.DESERT) { if (r < 0.01) plant = B.DEAD_BUSH; else if (r2 > 0.9984 && data[i * H + h + 2] === B.AIR) { data[i * H + h + 1] = B.SANDSTONE; if (r2 > 0.9993) data[i * H + h + 2] = B.CLAY; } }
          else if (top === B.SAND && b === BIOME.BEACH) { if (r2 > 0.9965) plant = B.SEASHELL; }
          else if ((top === B.STONE || top === B.GRANITE || top === B.SNOW || top === B.GLACIER) && (b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK) && r < 0.003) { this.setRaw(x, h + 1, z, B.CRYSTAL); if (r2 < 0.5) this.setRaw(x, h + 2, z, B.CRYSTAL); }
          if (plant) data[i * H + h + 1] = plant;
          continue;
        }
        if (this.egypt) {
          const fl = nX.noise2(x * 0.07, z * 0.07);
          let wet = false; if (top === B.GRASS || top === B.SAND || top === B.CLAY) { for (let a = -2; a <= 2 && !wet; a++) for (let c = -2; c <= 2; c++) { const xx = x + a, zz = z + c; if (xx < 0 || zz < 0 || xx >= W || zz >= D) continue; if (data[(xx * D + zz) * H + SEA] === B.WATER) { wet = true; break; } } }
          if (top === B.GRASS) {
            if (wet && h <= SEA + 2 && r < 0.42) plant = B.PAPYRUS;
            else if (b === BIOME.CHERRY) { if (r < 0.3) plant = B.PAPYRUS; else if (r < 0.42) plant = B.TALL_GRASS; else if (r2 < 0.035) plant = B.LOTUS; }
            else if (b === BIOME.FOREST) { if (r < 0.16) plant = B.TALL_GRASS; else if (r < 0.2) plant = B.FERN; else if (r2 < 0.006) plant = B.BERRY_BUSH; else if (fl > 0.5 && r < 0.3) plant = B.FLOWER_YELLOW; }
            else if (b === BIOME.AUTUMN) { if (r < 0.36) plant = B.TALL_GRASS; else if (r2 < 0.02) plant = B.DEAD_BUSH; else if (fl > 0.5 && r < 0.46) plant = B.FLOWER_YELLOW; }
            else { if (fl > 0.45 && r < 0.42) plant = [B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.LOTUS][Math.floor(hash2(x >> 3, z >> 3, seed + 23) * 4)]; else if (r < 0.22) plant = B.TALL_GRASS; else if (r2 < 0.004) plant = B.BERRY_BUSH; }
          } else if ((top === B.SAND || top === B.CLAY) && wet && h <= SEA + 1 && b !== BIOME.BEACH) { if (r < 0.4) plant = B.PAPYRUS; }
          else if (top === B.SAND && (b === BIOME.DESERT || b === BIOME.TUNDRA)) { if (r < 0.006) plant = B.DEAD_BUSH; else if (r2 > 0.9982 && data[i * H + h + 2] === B.AIR) { data[i * H + h + 1] = B.SANDSTONE; if (r2 > 0.9992) data[i * H + h + 2] = B.SANDSTONE; } }
          else if (top === B.GRAVEL && r < 0.01) plant = B.DEAD_BUSH;
          if (plant) data[i * H + h + 1] = plant;
          continue;
        }
        if (this.norse) {
          const fl = nX.noise2(x * 0.07, z * 0.07);
          if (top === B.GRASS) {
            if (b === BIOME.DESERT) { if (r < 0.34) plant = B.HEATHER; else if (r < 0.42) plant = B.TALL_GRASS; else if (r2 < 0.004) plant = B.BERRY_BUSH; else if (r2 > 0.9975 && data[i * H + h + 2] === B.AIR) { data[i * H + h + 1] = hash2(x, z, seed + 61) < 0.5 ? B.MOSSY_COBBLE : B.COBBLE; } }
            else if (b === BIOME.CHERRY) { if (fl > 0.3 && r < 0.32) plant = B.FLOWER_BLUE; else if (r < 0.16) plant = B.FERN; else if (r < 0.3) plant = B.TALL_GRASS; else if (r2 < 0.012) plant = B.GLOWSHROOM; else if (r2 > 0.993) plant = B.BERRY_BUSH; }
            else if (b === BIOME.AUTUMN) { if (r < 0.14) plant = B.TALL_GRASS; else if (r < 0.2) plant = B.FERN; else if (fl > 0.45 && r < 0.42) plant = B.FLOWER_YELLOW; else if (r2 < 0.006) plant = B.BERRY_BUSH; }
            else { if (fl > 0.38 && r < 0.46) plant = [B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_YELLOW][Math.floor(hash2(x >> 3, z >> 3, seed + 23) * 3)]; else if (r < 0.28) plant = B.TALL_GRASS; else if (r < 0.31) plant = B.HEATHER; else if (r2 < 0.004) plant = B.BERRY_BUSH; }
          } else if (top === B.SNOW_GRASS) { if (r < 0.045) plant = B.FERN; else if (r2 < 0.007) plant = B.FROSTBLOOM; else if (r2 > 0.996) plant = B.BERRY_BUSH; }
          else if (top === B.SNOW) { if (r2 < 0.0045) plant = B.FROSTBLOOM; }
          else if ((top === B.STONE || top === B.GRANITE || top === B.SNOW || top === B.GLACIER) && (b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK) && r < 0.003) { this.setRaw(x, h + 1, z, B.CRYSTAL); if (r2 < 0.5) this.setRaw(x, h + 2, z, B.CRYSTAL); }
          if (plant) data[i * H + h + 1] = plant;
          continue;
        }
        if (this.xmas) {
          const fl = nX.noise2(x * 0.07, z * 0.07);
          if (top === B.SNOW_GRASS) {
            if (b === BIOME.MEADOW) { if (fl > 0.45 && r < 0.35) plant = B.POINSETTIA; else if (r < 0.04) plant = B.FERN; else if (r2 < 0.006) plant = B.BERRY_BUSH; else if (r2 > 0.9984 && data[i * H + h + 3] === B.AIR) { data[i * H + h + 1] = B.SNOW; data[i * H + h + 2] = B.SNOW; data[i * H + h + 3] = B.SNOWMAN_HEAD; } }
            else if (b === BIOME.FOREST) { if (r < 0.06) plant = B.FERN; else if (r2 < 0.006) plant = B.BERRY_BUSH; else if (r < 0.068) plant = B.GLOWSHROOM; }
            else if (b === BIOME.CHERRY) { if (fl > 0.2 && r < 0.3) plant = B.POINSETTIA; else if (r2 < 0.005) plant = B.BERRY_BUSH; else if (r2 > 0.9965 && data[i * H + h + 3] === B.AIR) { const n = 2 + (r2 > 0.998 ? 1 : 0); for (let k = 1; k <= n; k++) data[i * H + h + k] = B.CANDY_CANE; } }
          } else if ((top === B.STONE || top === B.SNOW) && (b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK) && r < 0.0035) { this.setRaw(x, h + 1, z, B.CRYSTAL); if (r2 < 0.5) this.setRaw(x, h + 2, z, B.CRYSTAL); }
          if (plant) data[i * H + h + 1] = plant;
          continue;
        }
        if (top === B.GRASS) {
          const fl = nX.noise2(x * 0.07, z * 0.07);
          const fk = nX.noise2(x * 0.03 + 50, z * 0.03 + 50);
          const flowerType = fk < -0.3 ? B.FLOWER_BLUE : fk < 0 ? B.FLOWER_YELLOW : fk < 0.3 ? B.FLOWER_RED : B.FLOWER_WHITE;
          switch (b) {
            case BIOME.MEADOW: if (fl > 0.42 && r < 0.5) plant = flowerType; else if (r < 0.3) plant = B.TALL_GRASS; else if (r2 < 0.004) plant = B.BERRY_BUSH; break;
            case BIOME.FOREST: if (r < 0.17) plant = B.TALL_GRASS; else if (r < 0.27) plant = B.FERN; else if (r < 0.285) plant = B.GLOWSHROOM; else if (r2 < 0.007) plant = B.BERRY_BUSH; else if (fl > 0.55 && r < 0.4) plant = flowerType; break;
            case BIOME.CHERRY: if (fl > 0.25 && r < 0.4) plant = r2 < 0.5 ? B.FLOWER_PINK : B.FLOWER_WHITE; else if (r < 0.24) plant = B.TALL_GRASS; else if (r2 < 0.004) plant = B.BERRY_BUSH; break;
            case BIOME.AUTUMN: if (r < 0.15) plant = B.TALL_GRASS; else if (r < 0.22) plant = B.FERN; else if (r < 0.232) plant = B.GLOWSHROOM; else if (r2 < 0.006) plant = B.BERRY_BUSH; break;
            case BIOME.MOUNTAIN: if (r < 0.1) plant = B.TALL_GRASS; else if (r < 0.125) plant = B.FLOWER_BLUE; break;
            default: if (r < 0.12) plant = B.TALL_GRASS;
          }
        } else if (top === B.SNOW_GRASS) { if (r < 0.03) plant = B.FERN; }
        else if (top === B.SAND && b === BIOME.DESERT) { if (r < 0.012) plant = B.DEAD_BUSH; }
        else if ((top === B.STONE || top === B.SNOW) && (b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK) && r < 0.0035) {
          this.setRaw(x, h + 1, z, B.CRYSTAL); if (r2 < 0.5) this.setRaw(x, h + 2, z, B.CRYSTAL); if (r2 < 0.3 && data[((x + 1) * D + z) * H + h + 1] === B.AIR) this.setRaw(x + 1, h + 1, z, B.CRYSTAL);
        }
        if (plant) data[i * H + h + 1] = plant;
      }
    }
    if (this.egypt) { onProgress(0.6, 'Filling the oases'); await yieldFrame(); placeOases(this, mulberry32(seed + 9494), mask, nile); }
    if (this.norse) { onProgress(0.6, 'Growing the World Tree'); await yieldFrame(); buildWorldTree(this, mulberry32(seed + 9191), mask); placeSprings(this, mulberry32(seed + 9292)); placeRuneStones(this, mulberry32(seed + 9393)); }
    await yieldFrame(); onProgress(0.64, 'Hiding crystal caves');
    this.placeGeodes();
    this.placePotions();
    await yieldFrame(); onProgress(0.66, 'Raising ruins');
    this.buildRuins(trng);
    this.buildCamp();
    this.placeCrates(trng, mask);
    this.placeRangers(trng);
    await yieldFrame(); onProgress(0.69, 'Building battle gyms');
    placeStructures(this);
    this.placeFriends();
    this.potions = this.potions.filter((p) => this.get(p.x, p.y, p.z) === B.POTION_FLASK);
    if (this.norse) tidyNorse(this);
    if (this.egypt) tidyEgypt(this);
    if (this.dino) tidyDino(this);
    // v1.11: the beach club goes in last, with its own random numbers, so the rest of the island is unchanged
    this.beach = null; if (this.egypt) try { buildBeachClub(this); } catch (e) { console.warn('beach club', e); this.beach = null; }
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) this.recomputeColumn(x, z);
    onProgress(0.72, 'Island ready');
  }

  findCamp() {
    const hi = this.ground; let best = null;
    for (let r = 0; r < 140 && !best; r += 3) {
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2 + r * 0.1;
        const x = Math.round(W / 2 + Math.cos(ang) * r), z = Math.round(D / 2 + Math.sin(ang) * r);
        if (x < 20 || z < 20 || x > W - 20 || z > D - 20) continue;
        const b = this.biome[x * D + z], h = hi[x * D + z];
        if (b !== BIOME.MEADOW && b !== BIOME.FOREST && b !== BIOME.CHERRY) continue;
        if (h < SEA + 2 || h > SEA + 10) continue;
        if (this.dino && ((this.rexValley && Math.hypot(x - this.rexValley.x, z - this.rexValley.z) < 40) || (this.volcano && Math.hypot(x - this.volcano.x, z - this.volcano.z) < this.volcano.R + 8))) continue;
        let mn = 999, mx = -999;
        for (let dx = -7; dx <= 7; dx += 2) for (let dz = -7; dz <= 7; dz += 2) { const hh = hi[(x + dx) * D + z + dz]; mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
        if (mx - mn <= 3 && mn > SEA) { best = { x, z, h }; break; }
      }
    }
    if (!best) best = { x: W / 2, z: D / 2, h: Math.max(SEA + 2, hi[(W / 2) * D + D / 2]) };
    this.camp = { x: best.x, y: best.h + 1, z: best.z };
    // flatten
    const h0 = best.h;
    for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++) {
      if (dx * dx + dz * dz > 85) continue;
      const x = best.x + dx, z = best.z + dz, i = x * D + z, base = i * H;
      for (let y = 1; y <= h0; y++) if (this.data[base + y] === B.AIR || this.data[base + y] === B.WATER) this.data[base + y] = y === h0 ? B.GRASS : B.DIRT;
      this.data[base + h0] = B.GRASS;
      for (let y = h0 + 1; y < Math.min(H, h0 + 14); y++) this.data[base + y] = B.AIR;
      if (this.xmas) this.data[base + h0] = B.SNOW_GRASS;
      this.ground[i] = h0;
    }
  }
  buildCamp() {
    const { x: cx, z: cz } = this.camp; const y0 = this.camp.y;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) this.setRaw(cx + dx, y0 - 1, cz + dz, B.GRAVEL);
    // tent
    const tx = cx + 5, tz0 = cz - 4, tz1 = cz - 1;
    for (let z = tz0; z <= tz1; z++) {
      for (let x = tx - 2; x <= tx + 2; x++) this.setRaw(x, y0 - 1, z, B.PLANKS);
      this.setRaw(tx - 2, y0, z, B.CANVAS); this.setRaw(tx + 2, y0, z, B.CANVAS);
      this.setRaw(tx - 1, y0 + 1, z, B.CANVAS); this.setRaw(tx + 1, y0 + 1, z, B.CANVAS);
      this.setRaw(tx, y0 + 2, z, B.CANVAS);
    }
    for (let x = tx - 1; x <= tx + 1; x++) this.setRaw(x, y0, tz0, B.CANVAS); this.setRaw(tx, y0 + 1, tz0, B.CANVAS);
    // lantern posts
    for (const [dx, dz] of [[-5, -5], [-5, 5], [5, 5], [9, -2]]) { const post = this.xmas ? B.CANDY_CANE : this.lava ? B.BASALT : this.norse ? B.CARVED_WOOD : this.egypt ? B.PALM_LOG : this.dino ? B.JUNGLE_LOG : B.OAK_LOG; this.setRaw(cx + dx, y0, cz + dz, post); this.setRaw(cx + dx, y0 + 1, cz + dz, post); this.setRaw(cx + dx, y0 + 2, cz + dz, B.LANTERN); }
    // log seats
    this.setRaw(cx - 3, y0, cz, B.OAK_LOG); this.setRaw(cx, y0, cz - 3, B.OAK_LOG);
    // flowers ring
    for (let a = 0; a < 40; a++) { const ang = (a / 40) * Math.PI * 2; const x = Math.round(cx + Math.cos(ang) * 8), z = Math.round(cz + Math.sin(ang) * 8); if (this.get(x, y0, z) === B.AIR && (this.get(x, y0 - 1, z) === B.GRASS || this.get(x, y0 - 1, z) === B.SNOW_GRASS) && a % 3 !== 0) this.setRaw(x, y0, z, this.xmas ? B.POINSETTIA : this.lava ? B.FIRE_FLOWER : this.norse ? [B.FLOWER_BLUE, B.HEATHER, B.FLOWER_WHITE, B.HEATHER][a % 4] : this.egypt ? [B.FLOWER_YELLOW, B.LOTUS, B.FLOWER_BLUE, B.FLOWER_WHITE][a % 4] : this.dino ? [B.FERN, B.FLOWER_RED, B.GIANT_FERN, B.FLOWER_PINK][a % 4] : [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_WHITE, B.FLOWER_PINK][a % 4]); }
    const box = this.xmas ? B.GIFT : B.CRATE; this.setRaw(cx - 3, y0, cz + 3, box); this.crates.push({ x: cx - 3, y: y0, z: cz + 3 });
    this.setRaw(cx + 3, y0, cz + 4, B.BERRY_BUSH);
    this.spawn = { x: cx + 0.5, y: y0, z: cz + 4.5 };
  }
  setLeaf(x, y, z, b) { if (!this.inBounds(x, y, z)) return; const i = this.idx(x, y, z); const c = this.data[i]; if (c === B.AIR || IS_CROSS[c]) this.data[i] = b; }
  trunk(x, y, z, n, log) { for (let k = 0; k < n; k++) if (this.inBounds(x, y + k, z)) this.data[this.idx(x, y + k, z)] = log; }
  oak(x, y, z, r, leaves) {
    const th = 4 + Math.floor(r() * 3); this.trunk(x, y, z, th, B.OAK_LOG); const top = y + th;
    for (let dy = -3; dy <= 1; dy++) {
      const rad = dy <= -2 ? 2.4 : dy === -1 ? 2.2 : dy === 0 ? 1.5 : 1.0;
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        const d = dx * dx + dz * dz; if (d > rad * rad + 0.6) continue;
        if (d > (rad - 0.8) ** 2 && r() < 0.28) continue;
        if (dy === -3 && d > 2 && r() < 0.7) continue;
        this.setLeaf(x + dx, top + dy, z + dz, leaves);
      }
    }
  }
  birch(x, y, z, r, leaves = B.BIRCH_LEAVES) {
    const th = 5 + Math.floor(r() * 3); this.trunk(x, y, z, th, B.BIRCH_LOG); const top = y + th;
    for (let dy = -3; dy <= 1; dy++) { const rad = dy === 1 ? 0.9 : dy === 0 ? 1.3 : 1.8; for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const d = dx * dx + dz * dz; if (d > rad * rad + 0.5 || (d > 2 && r() < 0.3)) continue; this.setLeaf(x + dx, top + dy, z + dz, leaves); } }
  }
  pine(x, y, z, r, decorate = false, snowy = this.xmas) {
    const th = 7 + Math.floor(r() * 4); this.trunk(x, y, z, th, B.PINE_LOG); const top = y + th;
    const L = snowy ? B.SNOWY_PINE : B.PINE_LEAVES;
    this.setLeaf(x, top, z, L); this.setLeaf(x, top + 1, z, L);
    if (decorate && r() < 0.7) this.setLeaf(x, top + 2, z, B.STAR);
    let rad = 1;
    for (let yy = top - 1; yy >= y + 2; yy--) {
      const k = top - yy; const rr = (k % 2 === 0 ? 1.2 : 2.2) + Math.min(1.4, k * 0.22);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const d = dx * dx + dz * dz; if (d === 0 || d > rr * rr) continue; if (d > (rr - 0.7) ** 2 && r() < 0.35) continue; this.setLeaf(x + dx, yy, z + dz, decorate && r() < 0.2 ? B.LIGHTS : L); }
      rad++;
    }
  }
  cherry(x, y, z, r) {
    const th = 4 + Math.floor(r() * 2); this.trunk(x, y, z, th, B.CHERRY_LOG);
    const lx = r() < 0.5 ? 1 : -1; this.setRaw(x + lx, y + th - 1, z, B.CHERRY_LOG); this.setRaw(x + lx, y + th, z, B.CHERRY_LOG);
    const top = y + th + 1, cx = x + lx * 0.5;
    for (let dy = -2; dy <= 1; dy++) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
      const e = (dx - lx * 0.5) ** 2 / 11 + dz * dz / 11 + (dy + 0.3) ** 2 / 3.2; if (e > 1) continue; if (e > 0.75 && r() < 0.35) continue;
      this.setLeaf(Math.round(cx + dx), top + dy, z + dz, B.CHERRY_LEAVES);
      if (dy === -2 && e > 0.55 && r() < 0.3) this.setLeaf(Math.round(cx + dx), top - 3, z + dz, B.CHERRY_LEAVES);
    }
  }
  giantTree(x, z, r, mask) {
    x = clamp(x, 12, W - 12); z = clamp(z, 12, D - 12);
    let y = this.ground[x * D + z] + 1; if (y < SEA + 1) return;
    if (this.xmas) return this.giantXmasTree(x, y, z, r, mask);
    const LOG = this.lava ? B.CHARRED_LOG : this.norse ? B.BIRCH_LOG : B.CHERRY_LOG, LEAF = this.lava ? B.EMBER_LEAVES : this.norse ? B.AUTUMN_LEAVES : B.CHERRY_LEAVES;
    for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) { const g = this.ground[(x + dx) * D + z + dz]; for (let yy = g + 1; yy < y; yy++) this.setRaw(x + dx, yy, z + dz, LOG); this.trunk(x + dx, y, z + dz, 11, LOG); }
    const top = y + 11;
    for (const [bx, bz] of [[3, 0], [-2, 2], [0, -3], [2, 3]]) for (let k = 1; k <= 3; k++) this.setRaw(x + Math.round(bx * k / 3), top - 3 + k, z + Math.round(bz * k / 3), LOG);
    for (let dy = -4; dy <= 3; dy++) for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) {
      const e = dx * dx / 50 + dz * dz / 50 + (dy + 0.5) ** 2 / 10; if (e > 1 || (e > 0.8 && r() < 0.4)) continue;
      this.setLeaf(x + dx, top + dy, z + dz, LEAF);
      if (dy === -4 && r() < 0.35) { const hang = 1 + Math.floor(r() * 3); for (let k = 1; k <= hang; k++) this.setLeaf(x + dx, top + dy - k, z + dz, LEAF); }
    }
    for (let a = -9; a <= 9; a++) for (let c = -9; c <= 9; c++) { const xx = x + a, zz = z + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; }
    this.giant = { x, z, y };
  }
  giantXmasTree(x, y, z, r, mask) {
    for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) { const g = this.ground[(x + dx) * D + z + dz]; for (let yy = g + 1; yy < y; yy++) this.setRaw(x + dx, yy, z + dz, B.PINE_LOG); this.trunk(x + dx, y, z + dz, 17, B.PINE_LOG); }
    const top = y + 18;
    for (let yy = y + 3; yy <= top; yy++) {
      const k = (top - yy) / (top - y - 3); const rad = 1 + k * 6.3 + ((top - yy) % 3 === 0 ? 0.7 : 0);
      for (let dx = -8; dx <= 9; dx++) for (let dz = -8; dz <= 9; dz++) { const d = Math.hypot(dx - 0.5, dz - 0.5); if (d > rad) continue; if (d > rad - 0.8 && r() < 0.3) continue; this.setLeaf(x + dx, yy, z + dz, r() < 0.2 ? B.LIGHTS : B.SNOWY_PINE); }
    }
    for (const [dx, dy] of [[0, 1], [1, 1], [0, 2], [1, 2], [-1, 2], [2, 2], [0, 3], [1, 3]]) this.setRaw(x + dx, top + dy, z, B.STAR);
    for (const [dx, dz] of [[-2, -2], [3, -2], [-2, 3], [3, 3]]) { const g = this.ground[(x + dx) * D + z + dz] + 1; if (this.get(x + dx, g, z + dz) === B.AIR || IS_CROSS[this.get(x + dx, g, z + dz)]) { this.setRaw(x + dx, g, z + dz, B.GIFT); this.crates.push({ x: x + dx, y: g, z: z + dz }); } }
    for (let a = -9; a <= 9; a++) for (let c = -9; c <= 9; c++) { const xx = x + a, zz = z + c; if (xx >= 0 && zz >= 0 && xx < W && zz < D) mask[xx * D + zz] = 1; }
    this.giant = { x, z, y };
  }
  // Amethyst geodes: hollow crystal caves with a marble shell, mostly buried, a few cracked open on the mountains
  placeGeodes() {
    const r = mulberry32(this.seed + 3131); this.geodes = [];
    for (let t = 0; t < 900 && this.geodes.length < 16; t++) {
      const x = 14 + Math.floor(r() * (W - 28)), z = 14 + Math.floor(r() * (D - 28)); const i = x * D + z; const g = this.ground[i], b = this.biome[i];
      const R = 3 + Math.floor(r() * 2); const open = (b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK) && this.geodes.filter((q) => q.open).length < 4 && r() < 0.5;
      const cy = open ? g - R + 1 : Math.floor(5 + R + r() * Math.max(1, g - R * 2 - 12));
      if (!open && (cy + R > g - 4 || cy - R < 3)) continue; if (g <= SEA + 1 && open) continue;
      if (this.geodes.some((q) => Math.hypot(q.x - x, q.z - z) < 24)) continue;
      for (let dx = -R - 1; dx <= R + 1; dx++) for (let dy = -R - 1; dy <= R + 1; dy++) for (let dz = -R - 1; dz <= R + 1; dz++) {
        const X = x + dx, Y = cy + dy, Z = z + dz; if (!this.inBounds(X, Y, Z) || Y < 2) continue; const cur = this.get(X, Y, Z); if (cur === B.WATER || cur === B.BEDROCK) continue;
        const d = Math.hypot(dx, dy * 1.1, dz);
        if (d <= R - 1.5) this.setRaw(X, Y, Z, B.AIR); else if (d <= R - 0.5) this.setRaw(X, Y, Z, B.AMETHYST); else if (d <= R + 0.5 && cur !== B.AIR && !isLeaves(cur) && !isLog(cur) && !IS_CROSS[cur]) this.setRaw(X, Y, Z, B.MARBLE);
      }
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) for (let y = cy - R; y < cy + R; y++) {
        if (this.get(x + dx, y, z + dz) === B.AMETHYST && this.get(x + dx, y + 1, z + dz) === B.AIR && Math.hypot(dx, y + 1 - cy, dz) <= R - 1.5) { if (r() < 0.5) this.setRaw(x + dx, y + 1, z + dz, B.AMETHYST_CLUSTER); break; }
      }
      this.geodes.push({ x, y: cy, z, R, open });
    }
  }
  // glowing lost potions lying around the island (collect by tapping/mining them)
  placePotions() {
    const r = mulberry32(this.seed + 4242); this.potions = [];
    for (let t = 0; t < 4000 && this.potions.length < 48; t++) {
      const x = 8 + Math.floor(r() * (W - 16)), z = 8 + Math.floor(r() * (D - 16)); if (!this.potionSpotOk(x, z)) continue;
      if (this.potions.some((p) => Math.hypot(p.x - x, p.z - z) < 14)) continue;
      const y = this.ground[x * D + z] + 1; this.setRaw(x, y, z, B.POTION_FLASK); this.potions.push({ x, y, z });
    }
  }
  potionSpotOk(x, z) {
    if (x < 4 || z < 4 || x >= W - 4 || z >= D - 4) return false;
    const i = x * D + z; const g = this.ground[i]; if (g <= SEA || g + 2 >= H) return false;
    const top = this.get(x, g, z); if (![B.GRASS, B.SAND, B.SNOW_GRASS, B.SNOW, B.DIRT, B.GRAVEL, B.STONE].includes(top)) return false;
    const above = this.get(x, g + 1, z); if (above !== B.AIR && !IS_CROSS[above]) return false;
    if (Math.hypot(x - this.camp.x, z - this.camp.z) < 12) return false;
    if (this.arenas.length && this.arenaAt(x, z, 2)) return false;
    return true;
  }
  // Harry, Summer Rose, Josh, Noah and Uncle Smelly Bum each hang out somewhere on the island
  placeFriends() {
    const r = mulberry32(this.seed + 5151); this.friends = [];
    const defs = [
      { key: 'harry', near: [26, 70], biomes: [BIOME.MEADOW, BIOME.FOREST, BIOME.CHERRY] },
      { key: 'summer', biomes: [BIOME.CHERRY, BIOME.MEADOW] },
      { key: 'josh', biomes: [BIOME.MOUNTAIN, BIOME.AUTUMN, BIOME.TUNDRA] },
      { key: 'noah', biomes: [BIOME.BEACH] },
      { key: 'smelly', biomes: [BIOME.FOREST, BIOME.AUTUMN, BIOME.MEADOW] },
    ];
    for (const d of defs) {
      let best = null;
      for (let t = 0; t < 2600; t++) {
        const x = 14 + Math.floor(r() * (W - 28)), z = 14 + Math.floor(r() * (D - 28)); const dc = Math.hypot(x - this.camp.x, z - this.camp.z);
        if (d.near ? dc < d.near[0] || dc > d.near[1] : dc < 50) continue;
        const i = x * D + z; const b = this.biome[i]; const g = this.ground[i]; if (b === BIOME.OCEAN || b === BIOME.RIVER || g <= SEA || g + 6 >= H) continue;
        if (this.arenaAt(x, z, 8)) continue;
        if ([...this.friends, ...this.rangers].some((q) => Math.hypot(q.x - x, q.z - z) < 36)) continue;
        let mn = 999, mx = -999; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const h = this.ground[(x + a) * D + z + c]; mn = Math.min(mn, h); mx = Math.max(mx, h); }
        if (mx - mn > 1 || mn <= SEA) continue;
        const score = (d.biomes.includes(b) ? 2 : 0) + r(); if (!best || score > best.score) best = { x, z, g, score };
        if (best.score >= 2 && t > 400) break;
      }
      if (!best) continue;
      const { x, z, g } = best;
      for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let y = g + 1; y <= g + 4; y++) if (!isCrateId(this.get(x + a, y, z + c))) this.setRaw(x + a, y, z + c, B.AIR);
      // a lantern post so they are easy to find, even at night
      const px = x + 2, pz = z + 1; if (this.inBounds(px, g + 3, pz) && IS_SOLID[this.get(px, g, pz)]) { this.setRaw(px, g + 1, pz, B.PLANKS); this.setRaw(px, g + 2, pz, B.PLANKS); this.setRaw(px, g + 3, pz, B.LANTERN); }
      this.friends.push({ key: d.key, x: x + 0.5, y: g + 1, z: z + 0.5 });
    }
  }
  // Lava Kingdom: fill the crater, send lava flows down the volcano and dot glowing pools around the island
  addLava(seed, volcanoOnly = false) {
    const r = mulberry32(seed + 717); const V = this.volcano; const data = this.data;
    const topAt = (x, z) => { for (let y = H - 2; y > 1; y--) { const b = data[(x * D + z) * H + y]; if (b !== B.AIR && !IS_CROSS[b]) return y; } return 1; };
    if (V) {
      for (let x = V.x - 9; x <= V.x + 9; x++) for (let z = V.z - 9; z <= V.z + 9; z++) { if (Math.hypot(x - V.x, z - V.z) >= V.crater) continue; const t = topAt(x, z); for (let y = t + 1; y <= V.lavaY; y++) data[(x * D + z) * H + y] = B.LAVA; data[(x * D + z) * H + t] = B.MAGMA_ROCK; }
      const nFlows = 4; V.flows = [];
      for (let f = 0; f < nFlows; f++) {
        let a = (f / nFlows) * Math.PI * 2 + r() * 0.9; let d = V.crater + 2; const path = [];
        while (d < V.R * 0.92) {
          a += (r() - 0.5) * 0.14; const x = Math.round(V.x + Math.cos(a) * d), z = Math.round(V.z + Math.sin(a) * d); if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) break;
          const t = topAt(x, z); if (t <= SEA + 1) break;
          for (const [ox, oz] of [[0, 0], [1, 0], [0, 1]]) { const xx = x + ox, zz = z + oz; const tt = topAt(xx, zz); if (Math.abs(tt - t) > 2) continue; data[(xx * D + zz) * H + tt] = B.LAVA; data[(xx * D + zz) * H + tt - 1] = B.MAGMA_ROCK; for (let y = tt + 1; y < tt + 4; y++) if (IS_CROSS[data[(xx * D + zz) * H + y]]) data[(xx * D + zz) * H + y] = B.AIR; }
          path.push([x, z]); d += 0.7;
        }
        V.flows.push(path);
      }
    }
    if (volcanoOnly) return;
    // pools with obsidian rims, mostly in the hot dry biomes
    const ok = [BIOME.MEADOW, BIOME.DESERT, BIOME.MOUNTAIN, BIOME.AUTUMN, BIOME.SNOWPEAK]; this.lavaPools = [];
    for (let t = 0; t < 1500 && this.lavaPools.length < 26; t++) {
      const x = 12 + Math.floor(r() * (W - 24)), z = 12 + Math.floor(r() * (D - 24)); const i = x * D + z; if (!ok.includes(this.biome[i])) continue;
      const h = this.ground[i]; if (h <= SEA + 1) continue; if (this.lavaPools.some((p) => Math.hypot(p.x - x, p.z - z) < 30)) continue;
      const rad = 1.6 + r() * 2.4;
      for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) {
        const xx = x + dx, zz = z + dz; const d = Math.hypot(dx, dz) + (hash2(xx, zz, seed + 3) - 0.5) * 1.2; const hh = this.ground[xx * D + zz]; if (Math.abs(hh - h) > 1) continue;
        const col = (xx * D + zz) * H;
        if (d <= rad) { data[col + hh] = B.LAVA; data[col + hh - 1] = B.MAGMA_ROCK; for (let y = hh + 1; y < hh + 3; y++) if (IS_CROSS[data[col + y]]) data[col + y] = B.AIR; }
        else if (d <= rad + 1.3) data[col + hh] = hash2(xx, zz, seed + 4) < 0.55 ? B.OBSIDIAN : B.MAGMA_ROCK;
      }
      this.lavaPools.push({ x, z, r: rad });
    }
  }
  charredTree(x, y, z, r, glowy) {
    const th = 4 + Math.floor(r() * 4); this.trunk(x, y, z, th, B.CHARRED_LOG); const top = y + th;
    for (const [bx, bz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (r() < 0.6) { const by = top - 1 - Math.floor(r() * 2); this.setRaw(x + bx, by, z + bz, B.CHARRED_LOG); if (r() < 0.5) this.setRaw(x + bx * 2, by + 1, z + bz * 2, B.CHARRED_LOG); }
    const dens = glowy ? 0.7 : 0.45;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (dx * dx + dz * dz > 5 - (dy === 1 ? 2 : 0) || r() > dens) continue; this.setLeaf(x + dx, top + dy, z + dz, B.EMBER_LEAVES); }
  }
  placeRangers(r) {
    const spots = this.ruins.map((q) => ({ x: q.x + 3, z: q.z + 2 }));
    let tries = 0;
    const ok = (x, z) => { const i = x * D + z; const b = this.biome[i]; if (b === BIOME.OCEAN || b === BIOME.RIVER) return false; if (this.ground[i] <= SEA || this.ground[i] + 4 >= H) return false; return !spots.some((s) => Math.hypot(s.x - x, s.z - z) < 42); };
    // one friendly ranger close to camp
    for (let k = 0; k < 60; k++) { const a = r() * Math.PI * 2, d = 24 + r() * 10; const x = Math.round(this.camp.x + Math.cos(a) * d), z = Math.round(this.camp.z + Math.sin(a) * d); if (x > 10 && z > 10 && x < W - 10 && z < D - 10 && ok(x, z)) { spots.unshift({ x, z }); break; } }
    while (spots.length < 10 && tries++ < 1500) { const x = 12 + Math.floor(r() * (W - 24)), z = 12 + Math.floor(r() * (D - 24)); if (Math.hypot(x - this.camp.x, z - this.camp.z) < 45) continue; if (ok(x, z)) spots.push({ x, z }); }
    spots.forEach((s, i) => {
      const g = this.ground[s.x * D + s.z];
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let yy = g + 1; yy <= g + 3; yy++) if (this.inBounds(s.x + dx, yy, s.z + dz) && !isCrateId(this.get(s.x + dx, yy, s.z + dz))) this.setRaw(s.x + dx, yy, s.z + dz, B.AIR);
      this.rangers.push({ id: i, name: RANGER_NAMES[i % RANGER_NAMES.length], x: s.x + 0.5, y: g + 1, z: s.z + 0.5, seed: Math.floor(r() * 1e9) });
    });
  }
  buildRuins(r) {
    let placed = 0, tries = 0;
    while (placed < 8 && tries++ < 600) {
      const x = 20 + Math.floor(r() * (W - 40)), z = 20 + Math.floor(r() * (D - 40)); const b = this.biome[x * D + z];
      if (![BIOME.MEADOW, BIOME.FOREST, BIOME.AUTUMN, BIOME.CHERRY, BIOME.TUNDRA, BIOME.DESERT].includes(b)) continue;
      if (Math.hypot(x - this.camp.x, z - this.camp.z) < 45) continue;
      if (this.ruins.some((q) => Math.hypot(q.x - x, q.z - z) < 50)) continue;
      const h = this.ground[x * D + z]; if (h <= SEA + 1) continue;
      const desert = b === BIOME.DESERT && !this.dino; const mat1 = this.dino ? B.MOSSY_BRICKS : this.xmas ? B.BRICKS : this.lava ? B.MAGMA_BRICK : this.egypt ? B.SANDSTONE_BRICK : desert ? B.SANDSTONE : B.MOSSY_COBBLE, mat2 = this.dino ? (r() < 0.35 ? B.BONE_BLOCK : B.MOSSY_COBBLE) : this.xmas ? (r() < 0.3 ? B.CANDY_CANE : B.BRICKS) : this.lava ? B.BASALT : this.egypt ? B.HIEROGLYPH : desert ? B.SANDSTONE : B.COBBLE;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2; const px = Math.round(x + Math.cos(ang) * 4.5), pz = Math.round(z + Math.sin(ang) * 4.5);
        const g = this.ground[px * D + pz]; const ph = 1 + Math.floor(r() * 4);
        for (let yy = g + 1; yy <= g + ph; yy++) this.setRaw(px, yy, pz, r() < 0.5 ? mat1 : mat2);
      }
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const g = this.ground[(x + dx) * D + z + dz]; this.setRaw(x + dx, g, z + dz, r() < 0.6 ? mat2 : mat1); for (let yy = g + 1; yy < g + 5; yy++) this.setRaw(x + dx, yy, z + dz, B.AIR); }
      const g = this.ground[x * D + z];
      this.setRaw(x, g + 1, z, this.xmas ? B.GIFT : this.egypt ? B.TREASURE : B.CRATE); this.crates.push({ x, y: g + 1, z });
      if (this.egypt) { this.setRaw(x + 2, g + 1, z + 2, B.TORCH); this.setRaw(x - 2, g + 1, z - 2, B.CLAY); } else { this.setRaw(x + 2, g + 1, z + 2, B.CRYSTAL); this.setRaw(x - 2, g + 1, z - 2, B.CRYSTAL); }
      this.ruins.push({ x, z }); placed++;
    }
  }
  placeCrates(r, mask) {
    let placed = 0, tries = 0;
    const target = this.xmas ? 64 : 46; const box = this.xmas ? B.GIFT : B.CRATE;
    while (placed < target && tries++ < 5000) {
      const x = 8 + Math.floor(r() * (W - 16)), z = 8 + Math.floor(r() * (D - 16)); const i = x * D + z; const b = this.biome[i];
      if (b === BIOME.OCEAN || b === BIOME.RIVER) continue;
      const h = this.ground[i]; if (h < SEA || h + 3 >= H) continue;
      if (this.crates.some((c) => Math.abs(c.x - x) + Math.abs(c.z - z) < (this.xmas ? 18 : 22))) continue;
      const above = this.data[i * H + h + 1]; if (above !== B.AIR && !IS_CROSS[above]) continue; if (this.data[i * H + h] === B.LAVA) continue;
      this.data[i * H + h + 1] = box; this.crates.push({ x, y: h + 1, z }); placed++;
    }
  }
}
