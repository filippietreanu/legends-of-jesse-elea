// Weapons, projectiles, TNT and explosions. Weapons only ever hurt night monsters: a wild Voxling that gets hit
// just goes dizzy for a while (stars spin round its head), which makes it much easier to catch.
import * as THREE from 'three';
import { B, BLOCKS, IS_SOLID, IS_CROSS, ITEMS, isCrate, isLeaves, RUNES } from './blocks.js';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { clamp, rand, hash3 } from './util.js';
import { W, D, H, SEA } from './world.js';
import { input } from './input.js';
import { DRAGON_POWERS } from './dragon.js';
import { ARM_WEAPONS } from './drac/arms.js';
import { ARM2_WEAPONS } from './war/morearms.js';
import { batBuilder } from './drac/models.js';

export const WEAPONS = {
  sword_wood: { kind: 'melee', dmg: 3, reach: 3.3, rate: 0.42, power: 0.55 },
  sword_stone: { kind: 'melee', dmg: 4, reach: 3.4, rate: 0.42, power: 0.75 },
  sword_iron: { kind: 'melee', dmg: 6, reach: 3.5, rate: 0.4, power: 1.0 },
  sword_ruby: { kind: 'melee', dmg: 9, reach: 3.6, rate: 0.38, power: 1.6 },
  sword_lava: { kind: 'melee', dmg: 8, reach: 3.6, rate: 0.38, fire: true, power: 1.4 },
  trident: { kind: 'melee', dmg: 8, reach: 4.4, rate: 0.36, power: 1.3, splash: true },
  thunderbolt: { kind: 'bolt', rate: 0.9, dmg: 10, range: 70 },
  sun_staff: { kind: 'staff', rate: 0.42, dmg: 9, speed: 40, radius: 2.8 },
  dragonfang: { kind: 'melee', dmg: 14, reach: 4.2, rate: 0.34, power: 2.4, fire: true, wave: true },
  blaster: { kind: 'gun', ammo: 'energy_cell', rate: 0.2, dmg: 4, speed: 54, proj: 'bolt' },
  freeze_ray: { kind: 'gun', ammo: 'energy_cell', rate: 0.42, dmg: 2, speed: 42, proj: 'freeze', freeze: 4 },
  flamethrower: { kind: 'flame', ammo: 'fuel', every: 0.45, range: 7.5 },
  rocket_launcher: { kind: 'gun', ammo: 'rocket', rate: 0.85, dmg: 14, speed: 30, proj: 'rocket', radius: 2.8 },
};
Object.assign(WEAPONS, ARM_WEAPONS, ARM2_WEAPONS); // the ones from Dracula's castle fight in their own ways (drac/arms.js)
export const isWeapon = (k) => !!(k && WEAPONS[k]);
const FLAMMABLE = new Set([B.TALL_GRASS, B.FERN, B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_PINK, B.DEAD_BUSH, B.BUSH_EMPTY, B.POINSETTIA, B.OAK_LEAVES, B.BIRCH_LEAVES, B.AUTUMN_LEAVES, B.CHERRY_LEAVES, B.PINE_LEAVES, B.SNOWY_PINE, B.EMBER_LEAVES, B.SNOW, B.ICE, B.CACTUS,
  B.OAK_LOG, B.BIRCH_LOG, B.CHERRY_LOG, B.PINE_LOG, B.CHARRED_LOG, B.PLANKS, B.DARK_PLANKS, B.CARVED_WOOD, B.THATCH, B.CANVAS, B.BOOKSHELF, B.HEATHER, B.FROSTBLOOM, B.GLOWSHROOM, B.BERRY_BUSH, B.SNOW_GRASS,
  B.CLOTH_WHITE, B.CLOTH_RED, B.CLOTH_ORANGE, B.CLOTH_YELLOW, B.CLOTH_GREEN, B.CLOTH_CYAN, B.CLOTH_BLUE, B.CLOTH_PURPLE, B.CLOTH_PINK, B.CLOTH_BLACK]);
// fire leaves scorched earth behind instead of a hole
const SCORCH = new Map([[B.GRASS, B.DIRT], [B.SNOW_GRASS, B.DIRT]]);
const NO_BLAST = new Set([B.WATER, B.LAVA, B.ORB_SHRINE, B.POTION_FLASK, B.BEDROCK]);
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3(), tv3 = new THREE.Vector3();

function tntBuilder(m) {
  const p = m.part('tnt', { pivot: [0, 0, 0] });
  for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) for (let y = 0; y <= 11; y++) {
    const edge = x === -6 || x === 5 || z === -6 || z === 5 || y === 0 || y === 11; if (!edge) continue;
    const seam = (x + 6) % 4 === 3 || (z + 6) % 4 === 3; const band = y >= 5 && y <= 7;
    p.set(x, y, z, band ? (y === 6 && ((x + z) & 1) ? 0x2a2420 : 0xe8d4a0) : seam ? 0x9a1a1a : 0xd8302a);
  }
  p.box(-1, 12, -1, 0, 13, 0, 0x2a2420); p.set(0, 14, -1, 0x2a2420); p.set(0, 15, -1, 0xffd040, 1);
}
function bombBuilder(m) {
  const p = m.part('bm', { pivot: [0, 0, 0] });
  p.ell(-0.5, -0.5, 0, 2.6, 2.6, 4.2, 0x3a3a44); p.paint((x, y, z) => (z === 1 || z === 0 ? 0xe8302a : null));
  for (const [x, y] of [[-3, -1], [2, -1], [-1, -3], [-1, 2], [0, -3], [0, 2], [-3, 0], [2, 0]]) p.set(x, y, -5, 0x5a5a64).set(x, y, -6, 0x5a5a64);
  p.set(-1, -1, 4, 0xffd24a, 0.8).set(0, -1, 4, 0xffd24a, 0.8);
}
function rocketBuilder(m) {
  const p = m.part('rk', { pivot: [0, 0, 0] });
  p.box(-1, -1, -5, 0, 0, 4, 0xe8e8ec); p.box(-1, -1, 5, 0, 0, 6, 0xe8302a); p.set(-1, 0, 7, 0xe8302a);
  for (const [x, y] of [[-2, -1], [1, -1], [-1, -2], [-1, 1], [0, -2], [0, 1], [-2, 0], [1, 0]]) p.set(x, y, -5, 0x3a5ad8).set(x, y, -4, 0x3a5ad8);
  p.box(-1, -1, -6, 0, 0, -6, 0xffa030, 1);
}

export class Combat {
  constructor(g) {
    this.g = g; this.proj = []; this.tnts = []; this.cool = 0; this.flameAmmoT = 0; this.flameTick = 0; this.burnCell = null; this.burnT = 0; this.flameOn = false; this.dizzyMsgT = 0; this.ammoMsgT = 0;
    this.geo = { bolt: new THREE.BoxGeometry(0.07, 0.07, 0.75), ball: new THREE.IcosahedronGeometry(0.17, 1), pebble: new THREE.BoxGeometry(0.24, 0.24, 0.24), spark: new THREE.BoxGeometry(0.1, 0.1, 0.1) };
    const basic = (r, gg, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, gg, b) });
    this.mat = { tracer: basic(3.2, 2.4, 0.6), bolt: basic(0.4, 3.2, 2.6), freeze: basic(1.4, 2.8, 3.4), fireball: basic(3.2, 1.3, 0.25), sunball: basic(3.4, 2.6, 0.9), firework: basic(3, 2.6, 1.6), pebble: new THREE.MeshLambertMaterial({ color: 0x8a8580 }), snowball: new THREE.MeshLambertMaterial({ color: 0xf4f8ff }) };
    this.rocketMat = makeCreatureMaterial(); this.vCool = 0; this.vRocketCool = 0; this.gunShots = 0; this.barrel = 1; this.blockDmg = new Map(); this.dmgT = 0;
    this.sight = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.4, 0.4), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    this.sight.rotation.x = -Math.PI / 2; this.sight.visible = false; this.sight.renderOrder = 6; g.scene.add(this.sight); this.sightT = 0;
  }
  clear() { if (this.sight) this.sight.visible = false; for (const p of this.proj) this.g.scene.remove(p.mesh); this.proj = []; for (const t of this.tnts) { this.g.scene.remove(t.root); t.mat.dispose(); } this.tnts = []; this.stopFlame(); }
  // ---------------------------------------------------------------- aiming
  aim(range = 70) {
    const g = this.g, cam = g.camera; const dir = cam.getWorldDirection(tv).clone(); const o = cam.position;
    const h = g.world.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, range, true);
    let dist = h ? h.t : range; let target = null;
    // a little aim help: snap to a monster close to the crosshair
    const cone = input.touch ? 0.12 : 0.07;
    if (g.monsters) for (const m of g.monsters.list) {
      if (!m.alive) continue; const c = m.center(tv2); const to = tv3.copy(c).sub(o); const d = to.length(); if (d > range || d > dist + 1) continue;
      const ang = Math.acos(clamp(to.dot(dir) / d, -1, 1)); if (ang < cone + Math.atan2(m.radius, d) && (!target || d < target.d)) target = { m, d, p: c.clone() };
    }
    const point = target ? target.p : o.clone().addScaledVector(dir, dist);
    return { dir, point, block: h };
  }
  muzzle() { return this.g.handFrom(); }
  // ---------------------------------------------------------------- player weapons (called every frame while a weapon is held)
  handle(sel, dt, o) {
    const g = this.g, wd = WEAPONS[sel]; if (!wd) { this.stopFlame(); return; }
    this.cool -= dt; if (wd.arm) { this.stopFlame(); if (g.arms) g.arms.handle(sel, wd, dt, o); return; }
    if (wd.kind === 'melee') { this.stopFlame(); if (o.click && this.cool <= 0) { this.cool = wd.rate; if (this.swing(wd)) g.inv.wearOut(sel); } return; }
    const firing = o.held || o.click;
    if (wd.kind === 'flame') { if (firing) this.flame(dt, wd, sel); else this.stopFlame(); return; }
    this.stopFlame();
    if (wd.kind === 'bolt') { if (o.click && this.cool <= 0) { this.cool = wd.rate; this.thunder(wd); } return; }
    if (wd.kind === 'staff') {
      // the Sun Staff: a blazing ball of sunlight that bursts over a wide area (it never breaks and needs no ammo)
      if (firing && this.cool <= 0) {
        this.cool = wd.rate; const a = this.aim(); const from = this.muzzle(); const v = a.point.clone().sub(from).normalize();
        g.player.heldSwing = 0.8; g.player.throwT = 0.25; this.spawn('sunball', from.addScaledVector(v, 0.4), v.multiplyScalar(wd.speed), { owner: 'player', dmg: wd.dmg, radius: wd.radius });
        g.audio.sfx('fx_lumen', 1.1); if (g.lights) g.lights.flash(from.x, from.y, from.z, 0xffd070, 3, 8, 0.15);
      }
      return;
    }
    if (firing && this.cool <= 0) {
      if (!g.inv.take(wd.ammo)) { this.cool = 0.4; this.noAmmo(wd.ammo); return; }
      g.inv.wearOut(sel);
      this.cool = wd.rate; const a = this.aim(); const from = this.muzzle(); const v = a.point.clone().sub(from).normalize();
      g.player.heldSwing = 0.6; g.player.throwT = 0.2;
      if (wd.proj === 'rocket') { this.spawn('rocket', from, v.multiplyScalar(wd.speed), { owner: 'player', dmg: wd.dmg, radius: wd.radius }); g.audio.sfx('rocket'); this.g.shake = Math.max(this.g.shake || 0, 0.25); }
      else { this.spawn(wd.proj, from, v.multiplyScalar(wd.speed), { owner: 'player', dmg: wd.dmg, freeze: wd.freeze || 0 }); g.audio.sfx(wd.proj === 'freeze' ? 'freeze' : 'laser'); }
      if (g.lights) g.lights.flash(from.x, from.y, from.z, wd.proj === 'freeze' ? 0x8ae8ff : wd.proj === 'rocket' ? 0xffa040 : 0x5affe0, 2.5, 6, 0.12);
    }
  }
  noAmmo(k) { const g = this.g; g.audio.sfx('miss'); if (performance.now() - this.ammoMsgT > 2500) { this.ammoMsgT = performance.now(); g.ui.toast(`Out of ${ITEMS[k] ? ITEMS[k].name + 's' : BLOCKS[+k.slice(2)].name}! Make more in Craft`, 'fail', g.itemIcon(k)); } }
  swing(wd) {
    { const f = this.g.camera.getWorldDirection(tv3); this.swat(this.g.player.pos, Math.atan2(f.x, f.z), wd.reach, 1.1); }
    const g = this.g, P = g.player; P.heldSwing = 1; P.throwT = 0.3; g.audio.sfx('swing');
    if (wd.wave) this.fireWave();
    const eye = tv.set(P.pos.x, P.pos.y + 1.2, P.pos.z); const dir = g.camera.getWorldDirection(tv2).setY(0).normalize();
    let best = null, bd = 1e9;
    if (g.monsters) for (const m of g.monsters.list) { if (!m.alive) continue; const to = tv3.copy(m.pos).sub(eye).setY(0); const d = to.length() - m.radius; if (d > wd.reach || Math.abs(m.pos.y + m.height * 0.5 - eye.y) > 2.2) continue; if (d > 0.6 && to.normalize().dot(dir) < 0.45) continue; if (d < bd) { bd = d; best = m; } }
    if (best) { best.hurt(wd.dmg, { from: P.pos, by: 'player', fire: wd.fire }); g.vfx.burst('fail', best.center(tv3), 8); if (wd.fire) g.vfx.burst('ember', best.center(tv3), 12, { speed: 1.4 }); if (wd.splash) g.vfx.burst('water', best.center(tv3), 14, { speed: 1.2 }); return true; }
    if (g.war.hitWedge(P.pos, Math.atan2(dir.x, dir.z), wd.reach, 1.0, wd.dmg, { knock: 6 })) { g.audio.sfx('hit'); return true; }
    for (const c of g.spawner.list) { if (!c.wild || c.busy || !c.root.visible) continue; const to = tv3.copy(c.pos).sub(eye).setY(0); const d = to.length() - c.radius; if (d > wd.reach || Math.abs(c.pos.y - P.pos.y) > 2.5) continue; if (d > 0.6 && to.normalize().dot(dir) < 0.45) continue; this.dizzy(c, 7, P.pos); return true; }
    if (g.animals) { const a = g.animals.inFront(eye, dir, wd.reach); if (a) { g.animals.bonk(a, P.pos); return true; } }
    // nothing alive in reach: whack the block you are looking at
    const bt = g.curBT; if (bt && Math.hypot(bt.x + 0.5 - eye.x, bt.y + 0.5 - eye.y, bt.z + 0.5 - eye.z) < wd.reach + 1.4) { if (wd.splash) g.vfx.burst('water', tv3.set(bt.x + 0.5, bt.y + 0.9, bt.z + 0.5), 10); return this.hitBlock(bt.x, bt.y, bt.z, wd.power || 0.6, { drop: true, fire: wd.fire }) !== null; }
    return false;
  }
  // Dragonfang: every swing sends a wave of fire flying forward
  fireWave() {
    const g = this.g; const a = this.aim(40); const from = this.muzzle(); const dir = a.point.clone().sub(from).normalize();
    this.spawn('fireball', from.addScaledVector(dir, 0.6), dir.multiplyScalar(26), { owner: 'player', dmg: 5, blast: 1.3 }); g.audio.sfx('fx_ember', 0.8);
    for (let i = 0; i < 14; i++) g.vfx.glow.add(from.x, from.y, from.z, dir.x * 8 + rand(-2, 2), dir.y * 8 + rand(-2, 2), dir.z * 8 + rand(-2, 2), rand(0.25, 0.45), rand(0.15, 0.3), 3, 1.4, 0.3, -1, 1.6);
  }
  // ---------------------------------------------------------------- weapons change the island
  // whatever a weapon hits gets knocked out of the world: soft blocks at once, stone and ore after a few hits.
  // Unbreakable blocks and the protected places (camp, gyms, homes, the World Tree's stairs) are never harmed.
  // returns null when the block can't be hurt, false while it is still cracking, true once it breaks
  hitBlock(x, y, z, power = 1, o = {}) {
    const g = this.g, w = g.world; const b = w.get(x, y, z); if (b === B.AIR || b === B.WATER) return null;
    const def = BLOCKS[b]; if (!def || NO_BLAST.has(b)) { g.vfx.burst('spark', tv.set(x + 0.5, y + 0.5, z + 0.5), 4); return null; }
    if (b === B.TNT) { this.prime(x, y, z, rand(0.3, 0.9)); return true; }
    if (isCrate(b)) { if (o.drop && g.breakBlock) { g.breakBlock({ x, y, z, b }); return true; } return null; }
    // (in the village, a gym or your own house it is only gone until tomorrow: war/blast.js)
    const rule = g.war.rule(x, y, z, b, g.war.zones(x, y, z, 1), o.war); if (!rule) { g.vfx.burst('spark', tv.set(x + 0.5, y + 0.5, z + 0.5), 4); return null; } const put = (yy, nb) => { if (rule === 2) g.war.hurt([[x, yy, z, nb]]); else w.setBlock(x, yy, z, nb); };
    if (o.fire && SCORCH.has(b) && def.hardness <= power * 2) { put(y, SCORCH.get(b)); g.updateMapPixel(x, z); const a = w.get(x, y + 1, z); if (IS_CROSS[a] && a !== B.TORCH) put(y + 1, B.AIR); return true; }
    const key = (x * D + z) * H + y; let d = this.blockDmg.get(key); if (!d) { d = { v: 0, t: 0 }; this.blockDmg.set(key, d); }
    d.v += power; d.t = 6;
    const need = def.kind === 'cross' ? 0.01 : def.hardness < 0 ? 4 : Math.max(0.25, def.hardness);
    if (d.v < need) { g.vfx.burst('block', tv.set(x, y, z), 3, { color: g.blockColor[b] }); g.audio.hitBlock && g.audio.hitBlock(def.sound); return false; }
    this.blockDmg.delete(key);
    if (o.drop && rule === 1 && g.breakBlock) { g.breakBlock({ x, y, z, b }); return true; }
    put(y, b === B.ICE && o.fire ? B.WATER : B.AIR); g.updateMapPixel(x, z);
    const above = w.get(x, y + 1, z); if (IS_CROSS[above]) put(y + 1, B.AIR);
    g.vfx.burst('block', tv.set(x, y, z), def.kind === 'cross' ? 4 : 10, { color: g.blockColor[b] }); if (o.fire) g.vfx.burst('ember', tv.set(x + 0.5, y + 0.5, z + 0.5), 6, { speed: 1 });
    g.audio.breakSound(def.sound);
    return true;
  }
  // the freeze ray turns whatever it hits to ice
  freezeBlock(x, y, z) {
    const g = this.g, w = g.world; const b = w.get(x, y, z); if (b === B.WATER) return this.freezeWater(x, y, z);
    const def = BLOCKS[b]; if (!def || def.hardness < 0 || b === B.ICE || b === B.AIR || NO_BLAST.has(b) || isCrate(b) || !this.safeCell(x, y, z)) return;
    if (def.kind === 'cross') { w.setBlock(x, y, z, B.AIR); return; }
    w.setBlock(x, y, z, B.ICE); g.updateMapPixel(x, z); g.vfx.burst('ice', tv.set(x + 0.5, y + 0.5, z + 0.5), 10); g.audio.sfx('freeze', 0.5);
  }
  // Zeus's thunderbolt: a lightning strike wherever you point, blasting monsters and blocks alike
  thunder(wd) {
    const g = this.g; const a = this.aim(wd.range); const at = a.point.clone(); const sky = at.clone().add(tv.set(rand(-2, 2), 26, rand(-2, 2)));
    this.zap(sky, at); this.zap(sky.clone().add(tv.set(rand(-1, 1), -8, rand(-1, 1))), at);
    g.player.heldSwing = 1; g.player.throwT = 0.3; g.audio.sfx('zap'); g.audio.sfx('boom', 0.7);
    if (g.lights) g.lights.flash(at.x, at.y + 2, at.z, 0xbfe0ff, 10, 26, 0.35); g.post && g.post.flash && g.post.flash(0.18);
    this.explode(at, 2.2, { dmg: wd.dmg, quiet: true, noDrops: true, fxScale: 0.7 }); if (g.pvp) g.pvp.blast(at, 2.2);
  }
  // dragon fire: a blazing breath that burns monsters, plants and wood, scorches grass and melts snow and ice
  breathFx(from, dir, power = 1) {
    const g = this.g;
    for (let i = 0; i < 6 + power * 3; i++) {
      const s = rand(10, 15) * (0.8 + power * 0.2); const k = Math.random(); const sp = 1.1 + power * 0.4;
      g.vfx.glow.add(from.x + dir.x * 0.3, from.y + dir.y * 0.3, from.z + dir.z * 0.3, dir.x * s + rand(-1, 1) * sp, dir.y * s + rand(-1, 1) * sp + 0.6, dir.z * s + rand(-1, 1) * sp, rand(0.4, 0.65), rand(0.2, 0.36) * (0.8 + power * 0.3), 3, 0.9 + k * 1.2, 0.15 + k * 0.2, -2.5, 1.6);
    }
  }
  breath(from, dir, dt, range = 9, power = 1, by = 'player', kind = 'ember', fx = null) {
    const g = this.g; const PW = DRAGON_POWERS[kind] || DRAGON_POWERS.ember; const [r1, g1, b1] = PW.rgb, [r2, g2, b2] = PW.rgb2;
    for (let i = 0; i < 6 + power * 3; i++) {
      const s = rand(10, 15) * (0.8 + power * 0.2); const k = Math.random(); const sp = 1.1 + power * 0.4;
      g.vfx.glow.add(from.x + dir.x * 0.3, from.y + dir.y * 0.3, from.z + dir.z * 0.3, dir.x * s + rand(-1, 1) * sp, dir.y * s + rand(-1, 1) * sp + 0.6, dir.z * s + rand(-1, 1) * sp, rand(0.4, 0.65), rand(0.2, 0.36) * (0.8 + power * 0.3), r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k, -2.5, 1.6);
    }
    if (Math.random() < 0.25) g.vfx.burst('smoke', tv.copy(from).addScaledVector(dir, rand(3, 7)), 1);
    if (g.lights) g.lights.setExtra('dragonfire', from.x + dir.x * 2.5, from.y + dir.y * 2.5, from.z + dir.z * 2.5, PW.light, 3.6, 11);
    this.breathTick = (this.breathTick || 0) - dt; if (this.breathTick > 0) return; this.breathTick = 0.12;
    const inCone = (p, r) => { const to = tv3.copy(p).sub(from); const d = to.length(); return d < range + r && to.dot(dir) / (d || 1) > 0.88 - Math.min(0.25, r * 0.08); };
    if (by === 'player' && g.pvp) g.pvp.cone(from, dir, range);
    const hit = Math.round((kind === 'gold' ? Math.ceil(power * 1.3) : power >= 2 ? Math.round(power) : 1) * (fx ? fx.mult : 1)); const daze = kind === 'balaur' ? 1.3 : 0; const cold = Math.max(kind === 'frost' ? 2.5 : kind === 'star' ? 2 : kind === 'gold' ? 0.6 : 0, fx ? fx.freeze : 0);
    if (g.monsters) for (const m of g.monsters.list) if (m.alive && inCone(m.center(tv2), m.radius)) {
      m.hurt(hit, { from: from, by, fire: kind === 'ember' || !!(fx && fx.burn), freeze: cold, soft: true }); if (daze && m.alive && !m.def.boss) m.stunT = Math.max(m.stunT || 0, daze);
      // a Storm Rune: the lightning jumps on to the next monster close by
      if (fx && fx.zap && Math.random() < 0.35) { const c0 = m.center(tv2).clone(); for (const o of g.monsters.list) if (o !== m && o.alive && !o.leaving && o.center(tv3).distanceTo(c0) < 8) { o.hurt(1, { from: c0, by, soft: true, freeze: 0.5 }); g.vfx.burst('sparkle', tv3, 6, { speed: 1 }); g.audio.sfx('fx_volt', 1.2); break; } }
    }
    for (const c of g.spawner.list) if (c.wild && !c.busy && c.root.visible && !(c.dizzyT > 1) && inCone(c.center(tv2), c.radius)) this.dizzy(c, 6, from);
    g.war.hitCone(from, dir, range, 0.88, hit * 1.6, { by, knock: 3, from }); if (g.animals) g.animals.scare(from, dir, range);
    // burn and melt whatever the flame touches: plants and wood go fast, stone takes a moment (only real fire burns things)
    if (kind !== 'ember') return;
    for (let k = 0; k < (power >= 2 ? 3 : 1); k++) {
      const j = k ? 0.09 : 0; const dx = dir.x + rand(-j, j), dy = dir.y + rand(-j, j), dz = dir.z + rand(-j, j); const L = Math.hypot(dx, dy, dz) || 1;
      const h = g.world.raycast(from.x, from.y, from.z, dx / L, dy / L, dz / L, range, false);
      if (h) { const b = h.b; const soft = FLAMMABLE.has(b) || SCORCH.has(b) || b === B.TNT; this.hitBlock(h.x, h.y, h.z, soft ? 0.35 * power + 0.2 : 0.3 * power, { fire: true }); }
    }
  }
  stopBreath() { if (this.g.lights) this.g.lights.clearExtra('dragonfire'); }
  // a hit on a wild Voxling never hurts it: it just gets dizzy (and easier to catch)
  dizzy(c, secs, from) {
    const g = this.g; if (!c.wild || c.busy || !c.alive) return;
    const first = !(c.dizzyT > 0); c.makeDizzy(secs, from);
    if (first && !g.riding && performance.now() - this.dizzyMsgT > 3000) { this.dizzyMsgT = performance.now(); g.ui.toast(`The wild ${c.sp.name} is dizzy! Quick, throw an orb!`, 'bonus'); }
    g.audio.sfx('boing', 1.4);
  }
  // ---------------------------------------------------------------- vehicle weapons: the helicopter's gun and rockets, the plane's bombs
  heliGun(v, dt, held) {
    const g = this.g; this.vCool -= dt; if (!held || this.vCool > 0) return;
    if (this.gunShots % 4 === 0 && !g.inv.take('energy_cell')) { this.vCool = 0.4; this.noAmmo('energy_cell'); return; }
    this.gunShots++; this.vCool = 0.1; this.barrel = -this.barrel;
    const from = tv.set(this.barrel * 0.55, 0.45, 1.25).applyMatrix4(v.root.matrixWorld).clone(); const a = this.aim(90);
    const dir = a.point.clone().sub(from).normalize(); dir.x += rand(-0.015, 0.015); dir.y += rand(-0.015, 0.015); dir.z += rand(-0.015, 0.015); dir.normalize();
    this.spawn('bolt', from, dir.multiplyScalar(60), { owner: 'player', dmg: 3, tracer: true }); g.audio.sfx('gun');
    if (g.lights && Math.random() < 0.5) g.lights.flash(from.x, from.y, from.z, 0xffc060, 2, 6, 0.06);
  }
  heliRocket(v) {
    const g = this.g; if (this.vRocketCool > performance.now()) return; if (!g.inv.take('rocket')) { this.noAmmo('rocket'); this.vRocketCool = performance.now() + 500; return; }
    this.vRocketCool = performance.now() + 450; this.barrel = -this.barrel;
    const from = tv.set(this.barrel * 0.95, 0.35, 0.6).applyMatrix4(v.root.matrixWorld).clone(); const a = this.aim(100);
    this.spawn('rocket', from, a.point.clone().sub(from).normalize().multiplyScalar(34), { owner: 'player', dmg: 14, radius: 2.8 }); g.audio.sfx('rocket'); g.shake = Math.max(g.shake || 0, 0.2);
  }
  dropBomb(v) {
    const g = this.g; if (this.vRocketCool > performance.now()) return; if (!g.inv.take('b:' + B.TNT)) { this.noAmmo('b:' + B.TNT); this.vRocketCool = performance.now() + 600; return; }
    this.vRocketCool = performance.now() + 550;
    const from = tv.set(0, -0.15, 0).applyMatrix4(v.root.matrixWorld).clone(); const vel = v.vel.clone().multiplyScalar(0.92); vel.y = Math.min(vel.y, 0) - 1;
    this.spawn('bomb', from, vel, { owner: 'player', dmg: 18 }); g.audio.sfx('whoosh');
    if (!this._bombTip) { this._bombTip = true; g.ui.hint('Bombs away! The red ring shows where they will land', 5000); }
  }
  // where a bomb dropped right now would land (the red ring under the plane)
  bombSight(v, dt) {
    const g = this.g, w = g.world; this.sightT -= dt; if (!v || v.type !== 'plane' || v.onGround) { this.sight.visible = false; return; }
    if (this.sightT > 0) return; this.sightT = 0.08;
    let x = v.pos.x, y = v.pos.y - 0.2, z = v.pos.z, vx = v.vel.x * 0.92, vy = Math.min(v.vel.y, 0) - 1, vz = v.vel.z * 0.92; let hit = false;
    for (let i = 0; i < 160; i++) { vy -= 22 * 0.04; x += vx * 0.04; y += vy * 0.04; z += vz * 0.04; const b = w.get(Math.floor(x), Math.floor(y), Math.floor(z)); if (IS_SOLID[b] || b === B.WATER || y < 0) { hit = true; break; } }
    this.sight.visible = hit; if (hit) { const f = w.floorBelow(x, y + 1, z, 3); this.sight.position.set(x, (f > 0 ? f : y) + 0.08, z); const k = 1 + Math.sin(performance.now() / 120) * 0.08; this.sight.scale.setScalar(k * 1.6); }
  }
  // ---------------------------------------------------------------- flame thrower
  flame(dt, wd, sel) {
    const g = this.g; this.flameAmmoT -= dt;
    if (this.flameAmmoT <= 0) { if (!g.inv.take(wd.ammo)) { this.stopFlame(); this.noAmmo(wd.ammo); this.cool = 0.5; return; } this.flameAmmoT = wd.every; if (sel) g.inv.wearOut(sel); }
    if (!this.flameOn) { this.flameOn = true; g.audio.flame(true); }
    const from = this.muzzle(); const a = this.aim(wd.range + 2); const dir = a.point.clone().sub(from).normalize();
    for (let i = 0; i < 7; i++) {
      const s = rand(9, 13); const sx = rand(-1, 1) * 1.3, sy = rand(-1, 1) * 1.3, sz = rand(-1, 1) * 1.3; const k = Math.random();
      g.vfx.glow.add(from.x + dir.x * 0.3, from.y + dir.y * 0.3, from.z + dir.z * 0.3, dir.x * s + sx, dir.y * s + sy + 0.6, dir.z * s + sz, rand(0.42, 0.62), rand(0.18, 0.34), 3, 0.9 + k * 1.2, 0.15 + k * 0.2, -2.5, 1.6);
    }
    if (Math.random() < 0.3) g.vfx.burst('smoke', tv.copy(from).addScaledVector(dir, rand(3, 6)), 1);
    g.player.heldSwing = Math.max(g.player.heldSwing, 0.15);
    if (g.lights) g.lights.setExtra('flame', from.x + dir.x * 2, from.y + dir.y * 2, from.z + dir.z * 2, 0xff8a30, 3.2, 9);
    this.flameTick -= dt;
    if (this.flameTick <= 0) {
      this.flameTick = 0.1;
      const inCone = (p, r) => { const to = tv3.copy(p).sub(from); const d = to.length(); return d < wd.range + r && to.dot(dir) / (d || 1) > 0.9 - Math.min(0.25, r * 0.08); };
      if (g.monsters) for (const m of g.monsters.list) if (m.alive && inCone(m.center(tv2), m.radius)) m.hurt(1, { from: g.player.pos, by: 'player', fire: true, soft: true });
      g.war.hitCone(from, dir, wd.range, 0.9, 1.4, { knock: 2, from: g.player.pos.clone() });
      for (const c of g.spawner.list) if (c.wild && !c.busy && c.root.visible && !(c.dizzyT > 1) && inCone(c.center(tv2), c.radius)) this.dizzy(c, 6, g.player.pos);
      if (g.animals) g.animals.scare(from, dir, wd.range); if (g.pvp) g.pvp.cone(from, dir, wd.range);
      // burn plants and leaves, melt snow and ice, light TNT
      const cam = g.camera.position; const h = g.world.raycast(cam.x, cam.y, cam.z, a.dir.x, a.dir.y, a.dir.z, wd.range + (g.player.camMode === 'first' ? 0 : g.player.camDistCur || 4), false);
      if (h && h.t > 0.5) {
        if (h.b === B.TNT) this.prime(h.x, h.y, h.z, rand(0.9, 1.6));
        else if (SCORCH.has(h.b) || (FLAMMABLE.has(h.b) && !isLeaves(h.b) && h.b !== B.SNOW && h.b !== B.ICE && !IS_CROSS[h.b])) this.hitBlock(h.x, h.y, h.z, 0.25, { fire: true });
        else if (FLAMMABLE.has(h.b)) {
          const key = h.x + ',' + h.y + ',' + h.z; if (this.burnCell !== key) { this.burnCell = key; this.burnT = 0; }
          this.burnT += 0.1;
          if (this.burnT > (isLeaves(h.b) ? 0.3 : 0.15)) {
            const nb = h.b === B.ICE ? B.WATER : B.AIR; if (h.b !== B.ICE && h.b !== B.SNOW && Math.random() < 0.3) g.war.light(h.x, h.y, h.z, 4); else g.war.breakOne(h.x, h.y, h.z, nb); this.burnCell = null;
            g.vfx.burst('ember', tv.set(h.x + 0.5, h.y + 0.5, h.z + 0.5), 10, { speed: 1.2 }); g.vfx.burst('smoke', tv, 3);
            const above = g.world.get(h.x, h.y + 1, h.z); if (IS_CROSS[above] && above !== B.TORCH) g.war.breakOne(h.x, h.y + 1, h.z);
          }
        }
      }
    }
  }
  stopFlame() { if (this.flameOn) { this.flameOn = false; this.g.audio.flame(false); } if (this.g.lights) this.g.lights.clearExtra('flame'); this.burnCell = null; }
  // ---------------------------------------------------------------- projectiles
  spawn(kind, from, vel, o = {}) {
    const g = this.g; let mesh;
    if (kind === 'rocket') { const inst = instantiate('proj_rocket', rocketBuilder, this.rocketMat); mesh = inst.root; mesh.scale.setScalar(1.15); }
    else if (kind === 'bomb') { const inst = instantiate('proj_bomb', bombBuilder, this.rocketMat); mesh = inst.root; mesh.scale.setScalar(1.3); }
    else if (kind === 'bolt') mesh = new THREE.Mesh(this.geo.bolt, o.tracer ? this.mat.tracer : this.mat.bolt);
    else if (kind === 'pebble') mesh = new THREE.Mesh(this.geo.pebble, this.mat.pebble);
    else if (kind === 'firework') mesh = new THREE.Mesh(this.geo.spark, this.mat.firework);
    else if (kind === 'batling') { const inst = instantiate('proj_batling', batBuilder(false), this.rocketMat); mesh = inst.root; mesh.scale.setScalar(0.55); o = { ...o, flap: inst.parts }; }
    else mesh = new THREE.Mesh(this.geo.ball, this.mat[kind] || this.mat.snowball);
    mesh.position.copy(from); g.scene.add(mesh);
    const grav = kind === 'pebble' ? 20 : kind === 'snowball' ? 16 : kind === 'firework' ? 4 : kind === 'bomb' ? 22 : 0;
    if (g.net && g.net.active && o.owner !== 'ghost') { const r2 = (v) => Math.round(v * 100) / 100; g.net.fx('proj', { kind, f: [r2(from.x), r2(from.y), r2(from.z)], v: [r2(vel.x), r2(vel.y), r2(vel.z)], tr: o.tracer ? 1 : 0, col: o.col }); }
    const p = Object.assign({ kind, pos: mesh.position, vel: vel.clone(), mesh, life: kind === 'firework' ? rand(1.0, 1.4) : kind === 'bomb' ? 12 : 3.5, grav, trailT: 0, spin: rand(-8, 8) }, o);
    this.proj.push(p); return p;
  }
  // the Count's little bats: they come after the nearest player, but not very cleverly
  batHome(p, dt) { const g = this.g; let T = null, bd = 30; if (g.state === 'play' && !(g.health.down > 0)) { const d = p.pos.distanceTo(g.player.pos); if (d < bd) { bd = d; T = g.player.pos; } } if (g.net && g.net.role) for (const r of g.net.remotes.values()) if (r.has) { const d = p.pos.distanceTo(r.pos); if (d < bd) { bd = d; T = r.pos; } } if (!T) return; const sp = 6.2; tv3.set(T.x - p.pos.x, T.y + 1 - p.pos.y, T.z - p.pos.z).normalize().multiplyScalar(sp); const k = 1 - Math.exp(-1.7 * dt); p.vel.lerp(tv3, k); p.vel.y += Math.sin(p.life * 9 + p.spin) * dt * 7; }
  // swat them out of the air (any sword will do)
  swat(P, yaw, reach, half) { let n = 0; for (let i = this.proj.length - 1; i >= 0; i--) { const p = this.proj[i]; if (p.kind !== 'batling') continue; const dx = p.pos.x - P.x, dz = p.pos.z - P.z, d = Math.hypot(dx, dz); if (d > reach + 0.5 || Math.abs(p.pos.y - P.y - 1) > 2.4) continue; let a = Math.atan2(dx, dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (d > 0.8 && Math.abs(a) > half + 0.25) continue; this.g.vfx.burst('smoke', p.pos, 7, { color: [0.4, 0.32, 0.5] }); this.g.audio.sfx('poof', 1.4); this.kill(i); n++; } return n; }
  firework() {
    const g = this.g; if (!g.inv.take('firework')) return; const P = g.player.pos;
    const from = tv.set(P.x + rand(-0.3, 0.3), P.y + 1.4, P.z + rand(-0.3, 0.3)).clone();
    this.spawn('firework', from, new THREE.Vector3(rand(-1.5, 1.5), rand(22, 27), rand(-1.5, 1.5)), { owner: 'none', col: [[3, 0.6, 1.4], [0.6, 2.6, 3], [3, 2.6, 0.6], [1, 3, 1], [2.4, 1, 3]][Math.floor(Math.random() * 5)] });
    g.audio.sfx('whoosh'); g.player.throwT = 0.4;
  }
  update(dt) {
    const g = this.g, w = g.world;
    this.dmgT -= dt; if (this.dmgT < 0) { this.dmgT = 1; for (const [k, d] of this.blockDmg) { d.t -= 1; if (d.t <= 0) this.blockDmg.delete(k); } }
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const p = this.proj[i]; p.life -= dt; let done = p.life <= 0; let hitPos = null;
      if (p.kind === 'firework' && (done || p.vel.y < 4)) { this.fireworkBurst(p.pos, p.col); this.kill(i); continue; }
      const sp = p.vel.length(); const steps = Math.max(1, Math.ceil(sp * dt / 0.35)); const sdt = dt / steps;
      for (let s = 0; s < steps && !done; s++) {
        if (p.kind === 'batling' && s === 0) this.batHome(p, dt);
        p.vel.y -= p.grav * sdt; p.pos.addScaledVector(p.vel, sdt);
        const x = Math.floor(p.pos.x), y = Math.floor(p.pos.y), z = Math.floor(p.pos.z); const b = w.get(x, y, z);
        if (p.kind === 'freeze' && b === B.WATER) { this.freezeWater(x, y, z); done = true; hitPos = p.pos; break; }
        if (p.kind === 'fireball' && b === B.WATER) { g.vfx.burst('smoke', p.pos, 4); done = true; break; }
        if (IS_SOLID[b] && p.kind !== 'firework') { done = true; hitPos = p.pos; if (p.owner === 'player') { if (p.kind === 'bolt') this.hitBlock(x, y, z, p.tracer ? 0.7 : 1.0); else if (p.kind === 'freeze') this.freezeBlock(x, y, z); else if (b === B.TNT) this.prime(x, y, z, rand(0.4, 1.0)); } break; }
        if (p.pos.y < 0 || p.pos.x < 0 || p.pos.z < 0 || p.pos.x > W || p.pos.z > D || p.pos.y > H + 60) { done = true; break; }
        if (p.owner === 'player') {
          if (g.monsters) for (const m of g.monsters.list) { if (!m.alive) continue; if (m.center(tv).distanceTo(p.pos) < m.radius + 0.35) { if (p.kind !== 'rocket' && p.kind !== 'sunball') m.hurt(p.dmg, { from: p.pos.clone().addScaledVector(p.vel, -0.05), by: p.by || 'player', freeze: p.freeze, fire: p.kind === 'fireball' }); done = true; hitPos = p.pos; break; } }
          if (!done && p.kind !== 'firework' && g.war.hitPoint(p.pos, 0.15, p.kind === 'rocket' || p.kind === 'sunball' || p.kind === 'bomb' ? 0.5 : p.dmg, { from: p.pos.clone().addScaledVector(p.vel, -0.05), knock: 6, by: p.by })) { g.audio.sfx('hit'); done = true; hitPos = p.pos; }
          if (!done && g.animals) { const a = g.animals.hitAt(p.pos, 0.4); if (a) { g.animals.bonk(a, p.pos); done = true; hitPos = p.pos; } }
          if (!done) for (const c of g.spawner.list) { if (!c.wild || c.busy || !c.root.visible) continue; if (c.center(tv).distanceTo(p.pos) < c.radius + 0.4) { this.dizzy(c, p.kind === 'freeze' ? 5 : 7, p.pos); if (p.kind === 'freeze') c.freezeFx = 2; done = true; hitPos = p.pos; break; } }
          if (!done && g.pvp && g.pvp.duel && p.kind !== 'rocket' && p.kind !== 'bomb' && g.pvp.shotAt(p.pos)) { done = true; hitPos = p.pos; }
        } else if (p.owner === 'monster') {
          const P = g.player.pos; if (tv.set(P.x, P.y + 0.9, P.z).distanceTo(p.pos) < 0.65 && !g.riding && !g.settings.peaceful) { g.health.damage(p.dmg, { from: p.pos.clone().addScaledVector(p.vel, -0.1), kind: p.kind }); if (p.kind === 'snowball') g.player.slowT = 1.6; done = true; hitPos = p.pos; }
          const R = g.riding; if (!done && R && !g.settings.peaceful && (R.hitTest ? R.hitTest(p.pos) : R.pos.distanceTo(p.pos) < 1.8)) { R.hurt && R.hurt(p.dmg * (R.isDragon ? 3 : 2), { from: p.pos, kind: p.kind }); g.audio.sfx('hit'); done = true; hitPos = p.pos; }
          const Dg = g.pets && g.pets.dragon; if (!done && Dg && Dg !== R && Dg.root.visible && !g.settings.peaceful && Dg.hitTest(p.pos)) { Dg.hurt(p.dmg * 3); done = true; hitPos = p.pos; }
          if (!done && g.net && g.net.isHost) for (const r of g.net.remotes.values()) { if (r.ride || !r.has) continue; if (tv.set(r.pos.x, r.pos.y + 0.9, r.pos.z).distanceTo(p.pos) < 0.65) { g.net.hurtRemote(r, p.dmg, p.pos.clone().addScaledVector(p.vel, -0.1), p.kind); done = true; hitPos = p.pos; break; } }
        }
      }
      if (!done) {
        p.trailT -= dt;
        if (p.kind === 'bomb') { p.mesh.lookAt(tv.copy(p.pos).add(p.vel)); if (p.trailT <= 0) { p.trailT = 0.05; g.vfx.glow.add(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, 0.3, 0.08, 3, 2.4, 0.6, 0, 0); } }
        else if (p.kind === 'rocket') { p.mesh.lookAt(tv.copy(p.pos).add(p.vel)); if (p.trailT <= 0) { p.trailT = 0.025; g.vfx.burst('smoke', tv.copy(p.pos).addScaledVector(p.vel, -0.03), 1, { color: [0.75, 0.72, 0.7] }); g.vfx.glow.add(p.pos.x, p.pos.y, p.pos.z, rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5), 0.25, 0.22, 3, 1.4, 0.3, 0, 2); } }
        else if (p.kind === 'bolt') { p.mesh.lookAt(tv.copy(p.pos).add(p.vel)); if (p.trailT <= 0) { p.trailT = 0.02; g.vfx.glow.add(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, 0.18, 0.12, 0.4, 2.6, 2.2, 0, 0); } }
        else if (p.kind === 'freeze') { if (p.trailT <= 0) { p.trailT = 0.02; g.vfx.burst('ice', p.pos, 1, { speed: 0.3 }); } }
        else if (p.kind === 'fireball') { if (p.trailT <= 0) { p.trailT = 0.03; g.vfx.burst('ember', p.pos, 1, { speed: 0.4 }); } }
        else if (p.kind === 'sunball') { if (p.trailT <= 0) { p.trailT = 0.016; g.vfx.glow.add(p.pos.x, p.pos.y, p.pos.z, rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6), rand(0.25, 0.45), rand(0.16, 0.26), 3, 2.3, 0.7, 0, 1.5); } p.mesh.scale.setScalar(1.5 + Math.sin(p.life * 30) * 0.25); }
        else if (p.kind === 'firework') { if (p.trailT <= 0) { p.trailT = 0.02; g.vfx.glow.add(p.pos.x, p.pos.y, p.pos.z, rand(-0.6, 0.6), rand(-2, -0.5), rand(-0.6, 0.6), rand(0.3, 0.6), 0.1, 3, 2.2, 1, 3, 1); } }
        else if (p.kind === 'batling') { p.mesh.rotation.set(0, Math.atan2(p.vel.x, p.vel.z), 0); const q = Math.sin(p.life * 26 + p.spin) * 0.85; if (p.flap) { p.flap.wingL.rotation.z = -q; p.flap.wingR.rotation.z = q; } }
        else { p.mesh.rotation.x += p.spin * dt; p.mesh.rotation.y += p.spin * dt * 0.7; }
        continue;
      }
      // impact
      const at = hitPos || p.pos;
      if (p.owner === 'ghost') { if (p.kind === 'rocket' || p.kind === 'bomb') g.vfx.burst('smoke', at, 4); }
      else if (p.kind === 'rocket') { this.explode(at.clone().addScaledVector(p.vel, -0.02), p.radius || 2.8, { dmg: p.dmg }); if (p.owner === 'player' && g.pvp) g.pvp.blast(at, p.radius || 2.8); }
      else if (p.kind === 'bomb') { this.explode(at.clone().addScaledVector(p.vel, -0.03), 3.3, { dmg: 18, tnt: true }); if (p.owner === 'player' && g.pvp) g.pvp.blast(at, 3.3); }
      else if (p.kind === 'bolt') { g.vfx.burst('spark', at, 10, { color: [0.4, 1, 0.9] }); }
      else if (p.kind === 'freeze') g.vfx.burst('ice', at, 14);
      else if (p.kind === 'fireball') { g.vfx.burst('ember', at, 14, { speed: 1.4 }); g.vfx.burst('smoke', at, 3); if (p.owner === 'player' && p.blast) this.explode(at.clone().addScaledVector(p.vel, -0.03), p.blast, { dmg: p.dmg, quiet: true, noDrops: true, fire: true, fxScale: 0.55, by: p.by }); }
      else if (p.kind === 'sunball') { this.sunBurst(at.clone().addScaledVector(p.vel, -0.02), p.radius || 2.8, p.dmg); if (p.owner === 'player' && g.pvp) g.pvp.blast(at, p.radius || 2.8); }
      else if (p.kind === 'snowball') g.vfx.burst('splash', at, 6);
      else if (p.kind === 'pebble') g.vfx.burst('rock', at, 5);
      this.kill(i);
    }
    // lit TNT: hiss, flash and boom
    for (let i = this.tnts.length - 1; i >= 0; i--) {
      const t = this.tnts[i]; t.t -= dt; const u = t.mat.userData.u;
      const rate = t.t < 1 ? 18 : 8; u.uFlashColor.value.setRGB(2, 2, 2); u.uFlash.value = Math.sin(t.t * rate) > 0.2 ? 1.1 : 0;
      t.root.scale.setScalar(1 + Math.max(0, 0.6 - t.t) * 0.25);
      if (Math.random() < 0.6) g.vfx.glow.add(t.pos.x + 0.04, t.pos.y + 1.15, t.pos.z - 0.04, rand(-0.8, 0.8), rand(0.5, 2), rand(-0.8, 0.8), rand(0.2, 0.4), rand(0.05, 0.09), 3, 2.2, 0.6, 3, 1);
      // fall if the ground is gone
      const below = w.get(Math.floor(t.pos.x), Math.floor(t.pos.y - 0.05), Math.floor(t.pos.z));
      if (!IS_SOLID[below]) { t.vy -= 22 * dt; t.pos.y += t.vy * dt; const f = w.floorBelow(t.pos.x, t.pos.y + 0.5, t.pos.z, 4); if (f >= 0 && t.pos.y < f) { t.pos.y = f; t.vy = 0; } } else t.vy = 0;
      if (t.t <= 0) { this.tnts.splice(i, 1); g.scene.remove(t.root); t.mat.dispose(); if (!t.ghost) this.explode(tv.set(t.pos.x, t.pos.y + 0.5, t.pos.z).clone(), 3.6, { dmg: 20, tnt: true }); }
    }
  }
  // a burst of sunlight: hurts monsters all around (mummies most of all), makes wild Voxlings dizzy, never breaks blocks
  sunBurst(at, r, dmg) {
    const g = this.g; g.audio.sfx('pop', 0.8); g.audio.sfx('fx_lumen', 0.7);
    for (let i = 0; i < 60; i++) { const u = rand(-1, 1), a = rand(0, Math.PI * 2), q = Math.sqrt(1 - u * u); const s = rand(2.5, 6); g.vfx.glow.add(at.x, at.y, at.z, Math.cos(a) * q * s, u * s, Math.sin(a) * q * s, rand(0.35, 0.7), rand(0.12, 0.22), 3, 2.4, 0.8, 1.5, 1.2); }
    g.vfx.burst('sparkle', at, 14); if (g.lights) g.lights.flash(at.x, at.y, at.z, 0xffd070, 7, 16, 0.4);
    const reach = r * 1.5;
    if (g.monsters) for (const m of g.monsters.list) { if (!m.alive) continue; const d = m.center(tv).distanceTo(at); if (d < reach + m.radius) m.hurt(Math.max(2, Math.round(dmg * (m.def.sand ? 2 : 1) * (1 - d / (reach + m.radius) * 0.5))), { from: at, by: 'player', knock: 6 }); }
    if (g.animals) g.animals.blast(at, reach * 0.7);
    for (const c of g.spawner.list) { if (!c.wild || c.busy || !c.root.visible) continue; if (c.center(tv).distanceTo(at) < reach) this.dizzy(c, 8, at); }
  }
  kill(i) { const p = this.proj[i]; this.g.scene.remove(p.mesh); this.proj.splice(i, 1); }
  // a firework that is just there, for a party (nobody has to light it)
  fireworkAt(x, y, z) { this.fireworkBurst(new THREE.Vector3(x, y, z), [[3, 0.6, 1.4], [0.6, 2.6, 3], [3, 2.6, 0.6], [1, 3, 1], [2.4, 1, 3]][Math.floor(Math.random() * 5)]); }
  fireworkBurst(pos, col) {
    const g = this.g; const n = 140; g.audio.sfx('pop');
    for (let i = 0; i < n; i++) { const u = rand(-1, 1), a = rand(0, Math.PI * 2), r = Math.sqrt(1 - u * u); const s = rand(5, 8); const c = Math.random() < 0.25 ? [3, 3, 3] : col; g.vfx.glow.add(pos.x, pos.y, pos.z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, rand(1.0, 1.7), rand(0.12, 0.2), c[0], c[1], c[2], 3.5, 1.4); }
    if (g.lights) g.lights.flash(pos.x, pos.y, pos.z, ((Math.min(255, col[0] * 80) | 0) << 16) | ((Math.min(255, col[1] * 80) | 0) << 8) | (Math.min(255, col[2] * 80) | 0), 6, 30, 0.8);
  }
  freezeWater(x, y, z) {
    const g = this.g, w = g.world; let n = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { if (dx * dx + dz * dz > 5) continue; for (let dy = 1; dy >= -1; dy--) { const yy = y + dy; if (w.get(x + dx, yy, z + dz) === B.WATER && w.get(x + dx, yy + 1, z + dz) !== B.WATER) { w.setBlock(x + dx, yy, z + dz, B.ICE); g.updateMapPixel(x + dx, z + dz); n++; break; } } }
    if (n) { g.vfx.burst('ice', tv.set(x + 0.5, y + 1, z + 0.5), 24); g.audio.sfx('freeze', 0.7); }
  }
  zap(a, b) {
    const g = this.g; const end = b || tv2.copy(a).add(tv3.set(rand(-1, 1), rand(0.5, 1.5), rand(-1, 1)));
    const n = 10; let px = a.x, py = a.y, pz = a.z;
    for (let i = 1; i <= n; i++) { const k = i / n; const x = a.x + (end.x - a.x) * k + (i < n ? rand(-0.25, 0.25) : 0), y = a.y + (end.y - a.y) * k + (i < n ? rand(-0.25, 0.25) : 0), z = a.z + (end.z - a.z) * k + (i < n ? rand(-0.25, 0.25) : 0); for (let s = 0; s < 3; s++) { const q = s / 3; g.vfx.glow.add(px + (x - px) * q, py + (y - py) * q, pz + (z - pz) * q, 0, 0, 0, 0.22, 0.09, 3, 2.8, 0.8, 0, 0); } px = x; py = y; pz = z; }
    g.audio.sfx('zap');
  }
  // ---------------------------------------------------------------- TNT and explosions
  prime(x, y, z, fuse = 3, ghost = false) {
    const g = this.g, w = g.world; if (!ghost && w.get(x, y, z) === B.TNT) { w.setBlock(x, y, z, B.AIR); g.updateMapPixel(x, z); }
    if (this.tnts.length > 24) return;
    if (!ghost && g.net && g.net.active) g.net.fx('tnt', { p: [x, y, z], fuse });
    const mat = makeCreatureMaterial(); const inst = instantiate('tnt_lit', tntBuilder, mat); inst.root.position.set(x + 0.5, y, z + 0.5); g.scene.add(inst.root);
    this.tnts.push({ root: inst.root, pos: inst.root.position, mat, t: fuse, vy: 0, ghost });
    g.audio.sfx('fuse');
  }
  safeCell(x, y, z) {
    if (this.g.drac && this.g.drac.guarded(x, y, z)) return false;
    const g = this.g, w = g.world; if (w.arenaAt(x, z, 1)) return false; const c = w.camp; if ((x - c.x) ** 2 + (z - c.z) ** 2 < 64) return false;
    const H0 = g.pets && g.pets.home; if (H0 && (x - H0.x) ** 2 + (z - H0.z) ** 2 < 16) return false;
    for (const r of g.rangers.list) if ((x - r.home.x) ** 2 + (z - r.home.z) ** 2 < 16) return false;
    const T = w.worldTree; if (T && (x + 0.5 - T.x) ** 2 + (z + 0.5 - T.z) ** 2 < 100 && y >= T.y - 2 && y <= T.top + 3) return false;
    const O = w.olympus; if (O && O.stair && (x + 0.5 - O.stair.x) ** 2 + (z + 0.5 - O.stair.z) ** 2 < 64) return false;
    const L = w.dragonLair; if (L && (x + 0.5 - L.x) ** 2 + (z + 0.5 - L.z) ** 2 < 7 && y >= L.y - 2) return false;
    if (g.homes && g.homes.protects(x, y, z)) return false;
    return true;
  }
  // o.war: one of the big guns (what it breaks is back tomorrow), o.fire: sets wood alight, o.foe: somebody is shooting at you
  explode(pos, r, o = {}) {
    const g = this.g, w = g.world, war = g.war; const R = Math.ceil(r); const cx = Math.floor(pos.x), cy = Math.floor(pos.y), cz = Math.floor(pos.z);
    const got = {}; const cols = new Set(), hurt = [], all = [], Z = war.zones(pos.x, pos.y, pos.z, r + 2);
    const gone = (x, y, z, b) => { const k = war.rule(x, y, z, b, Z, o.war); if (!k) return 0; if (k === 1) w.setBlock(x, y, z, B.AIR); else hurt.push([x, y, z, B.AIR]); return k; };
    for (let x = cx - R; x <= cx + R; x++) for (let y = Math.max(1, cy - R); y <= Math.min(H - 1, cy + R); y++) for (let z = cz - R; z <= cz + R; z++) {
      const d = Math.hypot(x + 0.5 - pos.x, y + 0.5 - pos.y, z + 0.5 - pos.z) + (hash3(x, y, z, 7) - 0.5) * 0.9; if (d > r) continue;
      const b = w.get(x, y, z); if (b === B.AIR || b === B.WATER || isCrate(b)) continue; const def = BLOCKS[b]; if (!def) continue;
      if (b === B.TNT) { this.prime(x, y, z, rand(0.25, 0.8)); continue; }
      const k = gone(x, y, z, b); if (!k) continue; all.push([x, y, z, b]); cols.add(x * D + z);
      if (!o.noDrops && k === 1 && Math.random() < 0.3) { let q = def.drop; if (q === 'self' || (q === null && def.kind !== 'cross')) q = 'b:' + b; else if (typeof q === 'number') q = 'b:' + q; else if (typeof q === 'string' && !ITEMS[q]) q = null; if (q) got[q] = (got[q] || 0) + 1; }
    }
    if (hurt.length) war.hurt(hurt.splice(0)); for (const [x, y, z] of all) { const a = w.get(x, y + 1, z); if (IS_CROSS[a]) gone(x, y + 1, z, a); } if (hurt.length) war.hurt(hurt);
    for (const c of cols) g.updateMapPixel(Math.floor(c / D), c % D);
    const P = g.player.pos; const pd = Math.hypot(P.x - pos.x, P.y + 0.9 - pos.y, P.z - pos.z);
    const keys = Object.keys(got); if (keys.length && pd < 40) { let n = 0; for (const k of keys) { g.inv.add(k, got[k]); n += got[k]; } g.ui.toast(`Boom! Collected ${n} block${n > 1 ? 's' : ''} from the blast`, 'bonus'); }
    // hurt monsters, make Voxlings dizzy, push everyone back (your own blasts never hurt you)
    const reach = r * 1.8, dmg = o.dmg || 10;
    if (g.monsters && !o.foe) for (const m of g.monsters.list) { if (!m.alive) continue; const d = m.center(tv).distanceTo(pos) - m.radius * 0.5; if (d < reach) m.hurt(Math.max(2, Math.round(dmg * (1 - Math.max(0, d) / reach * 0.7))), { from: pos, by: o.by || 'player', knock: 9, fire: !!o.tnt || !!o.fire }); }
    for (const t of [...war.targets]) { if (t.alive === false || (o.foe && !t.mine) || t === o.not) continue; const d = t.center(tv).distanceTo(pos) - (t.radius || 1); if (d < reach * 0.8) t.hurt(Math.max(2, dmg * (1 - Math.max(0, d) / reach * 0.75)), { from: pos, by: o.by || 'player', n: o.n, blast: r, side: o.side }); }
    if (g.people && !(o.quiet && r < 1.6)) g.people.blast(pos, reach * 0.9, dmg, { by: o.by, side: o.side }); if (g.rides && g.rides.blast && !o.quiet) g.rides.blast(pos, r);
    if (g.animals) g.animals.blast(pos, reach, o.war || o.tnt ? dmg : 0);
    for (const c of g.spawner.list) { if (!c.wild || c.busy || !c.root.visible) continue; if (c.center(tv).distanceTo(pos) < reach) this.dizzy(c, 8, pos); }
    if (pd < reach + 1 && !g.riding && !o.quiet) { const k = (1 - pd / (reach + 1)); const dir = tv.set(P.x - pos.x, 0, P.z - pos.z); const L = dir.length() || 1; g.player.vel.x += (dir.x / L) * 9 * k; g.player.vel.z += (dir.z / L) * 9 * k; g.player.vel.y = Math.max(g.player.vel.y, 7 * k); g.player.onGround = false; }
    if (o.foe && !g.settings.peaceful && pd < reach + (g.riding ? 1.5 : 0)) { const n = dmg * (1 - Math.min(1, pd / (reach + 1.5)) * 0.7); if (g.riding && g.riding.hurt) g.riding.hurt(n, { from: pos }); else if (!g.riding) g.health.damage(Math.max(1, Math.round(n / 7)), { from: pos.clone(), kind: 'hit' }); }
    if (g.pets) for (const p of g.pets.list) { const d = p.pos.distanceTo(pos); if (d < reach && p.root.visible && !p.isDragon) { p.vy = 6 * (1 - d / reach); p.happyT = 0; } }
    if (g.vehicles && !o.quiet) for (const v of [...g.vehicles.list]) { if (v === g.riding || v === o.not) continue; const d = v.pos.distanceTo(pos); if (d < reach) v.damage(Math.round(dmg * (1 - d / reach) * 0.8)); }
    const big = o.fxScale || (o.tnt ? 1.3 : 1);
    this.explodeFx(pos, big); war.after(pos, r, all, o);
    if (g.net && g.net.active) g.net.fx('boom', { p: [Math.round(pos.x * 100) / 100, Math.round(pos.y * 100) / 100, Math.round(pos.z * 100) / 100], big, r });
    if (o.tnt) g.quests && g.quests.add('boom', 1); return all.length;
  }
  explodeFx(pos, big = 1) { this.g.war.boom(pos, big); }
  // the hover kart bumping into things
  ram(v) {
    const g = this.g; const s = Math.abs(v.speed); if (s < 5) return;
    if (g.monsters) for (const m of g.monsters.list) { if (!m.alive || m.hitCd > 0) continue; if (m.pos.distanceTo(v.pos) < m.radius + 1.4) { m.hurt(Math.round(3 + s * 0.4), { from: v.pos, by: 'player', knock: 10 }); m.hitCd = 0.5; g.audio.sfx('hit'); } }
    for (const c of g.spawner.list) { if (!c.wild || c.busy || !c.root.visible || c.dizzyT > 2) continue; if (c.pos.distanceTo(v.pos) < c.radius + 1.3) this.dizzy(c, 6, v.pos); }
    if (g.animals) { const a = g.animals.hitAt(v.pos, 1.3); if (a) g.animals.bonk(a, v.pos); }
  }
}
