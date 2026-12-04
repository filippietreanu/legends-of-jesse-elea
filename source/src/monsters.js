// Night monsters: grumpy (but not too scary) critters that come out after dark. Fight them with swords, blasters
// and Hera; they poof into sparkles when beaten and leave useful bits behind. They melt away at sunrise.
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { B, IS_SOLID, ITEMS, RUNES } from './blocks.js';
import { BIOME, SEA, W, D } from './world.js';
import { angleDiff, clamp, rand, randInt } from './util.js';

const tv = new THREE.Vector3();
let NID = 1;
const TYPES = ['gloomlet', 'grumblestone', 'snowgrump', 'cinderimp'];
function gloomlet(m) {
  const body = m.part('body', { pivot: [0, 4, 0] });
  body.ell(0, 5, 0, 4.6, 4.3, 4.4, 0x3d2c62);
  body.paint((x, y, z) => (y < 2 ? 0x2a1f46 : y > 7 && ((x * 3 + z) & 3) === 0 ? 0x4e3a80 : null));
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -3 : 1; body.box(x0, 5, 4, x0 + 1, 6, 4, 0xfff6d8); body.set(s < 0 ? x0 + 1 : x0, 5, 4, 0xffcf2a, 0.9);
    body.set(s < 0 ? x0 : x0 + 1, 7, 4, 0x1a1030).set(s < 0 ? x0 + 1 : x0, 7, 4, 0x1a1030).set(s < 0 ? x0 - 1 : x0 + 2, 8, 3, 0x1a1030);
  }
  body.box(-1, 3, 4, 0, 3, 4, 0x1a1030); body.set(-2, 4, 4, 0x1a1030).set(1, 4, 4, 0x1a1030);
  for (const [x, z] of [[-3, -1], [2, -1]]) body.box(x, 0, z, x + 1, 1, z + 2, 0x2a1f46);
  const tuft = m.part('tuft', { parent: 'body', pivot: [0, 9, 0] });
  tuft.set(-1, 9, 0, 0x4e3a80).set(-1, 10, -1, 0x4e3a80).set(0, 11, -1, 0xb08aff, 0.9);
}
function grumblestone(m) {
  const body = m.part('body', { pivot: [0, 6, 0] });
  body.box(-5, 6, -3, 4, 16, 2, 0x8a8a8c);
  body.paint((x, y, z) => { const h = ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 7; return y >= 15 ? (h < 5 ? 0x5d8a3a : 0x6f9445) : h === 0 ? 0x6d6d70 : h === 1 ? 0x9d9da0 : null; });
  body.box(-4, 13, 3, 3, 13, 3, 0x5a5a5e); body.box(-3, 12, 3, -2, 12, 3, 0xff8a2a, 0.95); body.box(1, 12, 3, 2, 12, 3, 0xff8a2a, 0.95);
  body.box(-2, 9, 3, 1, 9, 3, 0x3a3a3e); body.set(-3, 10, 3, 0x3a3a3e).set(2, 10, 3, 0x3a3a3e);
  for (const s of [-1, 1]) {
    const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 6, 15, 0] });
    const x0 = s < 0 ? -8 : 5; a.box(x0, 7, -2, x0 + 2, 15, 1, 0x7a7a7e); a.box(x0, 6, -2, x0 + 2, 7, 1, 0x6d6d70); a.box(x0, 15, -2, x0 + 2, 15, 1, 0x5d8a3a);
    const l = m.part(s < 0 ? 'legL' : 'legR', { pivot: [s * 2.5, 6, 0] });
    const lx = s < 0 ? -4 : 1; l.box(lx, 0, -2, lx + 2, 5, 1, 0x6d6d70);
  }
}
function snowgrump(m) {
  const body = m.part('body', { pivot: [0, 5, 0] });
  body.ell(0, 5, 0, 5, 5, 5, 0xf2f6ff); body.ell(0, 12.5, 0, 3.8, 3.6, 3.8, 0xf6f9ff);
  body.paint((x, y, z) => (y >= 9 && y <= 9 ? 0x2a6ad8 : null)); body.box(2, 6, 4, 2, 9, 4, 0x2a6ad8);
  for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; body.set(x, 13, 4, 0x22222a).set(s < 0 ? x - 1 : x + 1, 14, 3, 0x22222a); }
  body.box(-1, 12, 4, 0, 12, 6, 0xff8a2a); body.box(-2, 10, 3, 1, 10, 3, 0x22222a);
  for (const y of [3, 5, 7]) body.set(-1, y, 5, 0x22222a);
  body.box(-3, 16, -3, 2, 16, 2, 0x3a7aff); body.box(-2, 17, -2, 1, 17, 1, 0x3a7aff); body.box(-1, 18, -1, 0, 18, 0, 0xffffff);
  for (const s of [-1, 1]) {
    const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 4, 10, 0] }); const X = (x) => (s < 0 ? x : -x - 1);
    for (const [x, y] of [[-5, 10], [-6, 11], [-7, 12], [-8, 13], [-7, 14], [-9, 13]]) a.set(X(x), y, 0, 0x6b4a2e);
  }
}
function cinderimp(m) {
  const body = m.part('body', { pivot: [0, 5, 0] });
  body.ell(0, 5.5, 0, 3.6, 4.4, 3.4, 0xff7a1a, 0.55);
  body.paint((x, y, z) => (y < 4 ? [0xffb02a, 0.7] : y > 7 && ((x + z) & 1) ? [0xff5a14, 0.5] : null));
  for (const s of [-1, 1]) { const x = s < 0 ? -2 : 1; body.set(x, 6, 3, 0x2a1008).set(x, 7, 3, 0x2a1008); }
  body.box(-1, 4, 3, 0, 4, 3, 0x2a1008); body.set(-2, 5, 3, 0x2a1008).set(1, 5, 3, 0x2a1008);
  const fl = m.part('flame', { parent: 'body', pivot: [0, 9, 0] });
  for (const [x, y, z, c] of [[-1, 10, 0, 0xffd040], [0, 10, 0, 0xffd040], [-1, 11, 0, 0xffe880], [0, 11, -1, 0xffd040], [-1, 12, -1, 0xfff2b0], [-2, 10, -1, 0xff9a2a], [1, 10, -1, 0xff9a2a], [-2, 11, -2, 0xffc040], [1, 11, -2, 0xffc040]]) fl.set(x, y, z, c, 0.95);
  for (const s of [-1, 1]) { const a = m.part(s < 0 ? 'armL' : 'armR', { parent: 'body', pivot: [s * 3.5, 6, 0] }); const x = s < 0 ? -5 : 4; a.set(x, 5, 0, 0xff9a2a, 0.6).set(s < 0 ? x - 1 : x + 1, 4, 0, 0xffd040, 0.8); }
}
export const MONSTERS = {
  gloomlet: { name: 'Gloomlet', build: gloomlet, hp: 6, touch: 2, speed: 4.4, hop: true, size: 0.85, drops: [['gloom_shard', 0.6, 1], ['energy_cell', 0.3, 4], ['coal', 0.25, 1], ['health_potion', 0.07, 1]], rune: 0.03 },
  grumblestone: { name: 'Grumblestone', build: grumblestone, hp: 18, touch: 3, speed: 2.1, size: 0.95, throws: 'pebble', range: [5, 13], rate: 2.8, drops: [['iron', 0.45, 2], ['copper', 0.5, 2], ['coal', 0.4, 2], ['gloom_shard', 0.4, 1], ['health_potion', 0.1, 1]], rune: 0.07 },
  snowgrump: { name: 'Snow Grump', build: snowgrump, hp: 12, touch: 2, speed: 2.7, size: 0.85, throws: 'snowball', range: [5, 12], rate: 2.1, drops: [['frost_core', 0.6, 1], ['gloom_shard', 0.4, 1], ['energy_cell', 0.3, 4], ['health_potion', 0.08, 1]], rune: 0.05 },
  cinderimp: { name: 'Cinder Imp', build: cinderimp, hp: 10, touch: 2, speed: 3.6, size: 0.85, fly: 1.5, throws: 'fireball', range: [5, 12], rate: 2.4, drops: [['ember_core', 0.6, 1], ['fuel', 0.4, 6], ['gloom_shard', 0.3, 1], ['health_potion', 0.08, 1]], rune: 0.05 },
};

export class Monster {
  constructor(g, type, pos) {
    this.g = g; this.type = type; this.def = MONSTERS[type]; const d = this.def;
    this.mat = makeCreatureMaterial(); const inst = instantiate('mon_' + type, d.build, this.mat);
    this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh; this.root.scale.setScalar(d.size); this.height = inst.height * d.size; this.radius = Math.max(0.35, inst.radius * d.size * 0.85);
    this.pos = this.root.position; this.pos.copy(pos); this.yaw = rand(0, 6.28); this.vy = 0; this.speed = 0; this.t = rand(0, 10);
    this.hp = d.hp; this.alive = true; this.atkT = rand(1, 2.5); this.burnT = 0; this.burnTick = 0; this.freezeT = 0; this.knock = null; this.hopT = 0; this.fade = 0; this.leaving = 0; this.hitCd = 0; this.throwT = 0; this.stuckT = 0;
    this.mat.userData.u.uFade.value = 1; this.root.scale.setScalar(0.01); this.nid = NID++; this.proxy = false; this.netPos = null;
    g.scene.add(this.root);
  }
  get name() { return this.def.name; }
  center(v) { return v.set(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z); }
  hurt(n, o = {}) {
    if (!this.alive || this.leaving) return; const g = this.g;
    if (this.proxy) { const u = this.mat.userData.u; u.uFlashColor.value.setRGB(o.freeze ? 1.2 : 2.2, o.freeze ? 2 : 1.2, o.freeze ? 2.6 : 1.2); u.uFlash.value = 1.4; if (!o.soft) g.audio.sfx('grump', 1 + rand(-0.1, 0.1)); g.net.send({ t: 'mh', id: this.nid, n, f: o.from ? [o.from.x, o.from.y, o.from.z] : null, fire: !!o.fire, frz: o.freeze || 0, k: o.knock || 0, soft: !!o.soft }); return; }
    this.hp -= n; if (o.by === 'remote') { this.lastBy = o.who; } else if (o.by) this.lastBy = null;
    const u = this.mat.userData.u; u.uFlashColor.value.setRGB(o.freeze ? 1.2 : 2.2, o.freeze ? 2 : 1.2, o.freeze ? 2.6 : 1.2); u.uFlash.value = 1.4;
    if (!o.soft) g.audio.sfx('grump', 1 + rand(-0.1, 0.1));
    if (o.from && !o.soft) { const dx = this.pos.x - o.from.x, dz = this.pos.z - o.from.z, L = Math.hypot(dx, dz) || 1; const k = o.knock || 5; this.knock = [dx / L * k, dz / L * k]; if (!this.def.fly) this.vy = Math.max(this.vy, k * 0.55); }
    if (o.fire) this.burnT = Math.max(this.burnT, 3);
    if (o.freeze) { this.freezeT = Math.max(this.freezeT, o.freeze); g.vfx.burst('ice', this.center(tv), 12); }
    if (this.hp <= 0) this.die(o.by);
  }
  die(by) {
    const g = this.g; this.alive = false; this.leaving = 0.35; g.audio.sfx('poof');
    if (g.net && g.net.isHost) { g.net.send({ t: 'mx', id: this.nid, die: 1 }); if (by === 'remote' || (by === 'burn' && this.lastBy != null)) { g.net.sendTo(this.lastBy, { t: 'kill', type: this.type }); by = 'remote'; } }
    const c = this.center(tv); g.vfx.burst('smoke', c, 10, { color: [0.5, 0.42, 0.62] }); g.vfx.burst('success', c, 26, { speed: 0.7 });
    if (by === 'player' || by === 'pet') {
      const P = g.player.pos; if (Math.hypot(P.x - this.pos.x, P.z - this.pos.z) < 60) {
        for (const [k, p, n] of this.def.drops) if (Math.random() < p) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); }
        if (Math.random() < this.def.rune) { const r = RUNES[Math.floor(Math.random() * RUNES.length)]; g.inv.add(r, 1); g.ui.toast(`The ${this.name} dropped a ${ITEMS[r].name}!`, 'bonus', g.itemIcon(r)); g.audio.sfx('shrine'); }
      }
      g.quests && g.quests.add('monster', 1); g.addCoins && g.addCoins(this.type === 'gloomlet' ? 2 : 5);
    }
  }
  update(dt) {
    if (this.proxy) return this.updateProxy(dt);
    const g = this.g, w = g.world, d = this.def; this.t += dt; if (this.hitCd > 0) this.hitCd -= dt;
    // chase whoever is closest: you, or a friend on your island
    let P = g.player.pos, remote = null; const localOk = !g.riding && !(g.health && g.health.down > 0) && g.state === 'play';
    if (g.net && g.net.isHost) { const n = g.net.nearest(this.pos, localOk ? Math.hypot(P.x - this.pos.x, P.z - this.pos.z) : 1e9); if (n) { remote = n.r; P = n.r.pos; } }
    if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, d.size * (this.leaving / 0.35))); return this.leaving <= 0; }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 1.5); this.root.scale.setScalar(d.size * (0.2 + 0.8 * this.fade)); }
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(this.freezeT > 0 ? 0.55 : 0, u.uFlash.value - dt * 3);
    if (this.freezeT > 0) { this.freezeT -= dt; u.uFlashColor.value.setRGB(1.0, 1.8, 2.4); u.uFlash.value = Math.max(u.uFlash.value, 0.55); if (Math.random() < dt * 6) g.vfx.burst('ice', this.center(tv), 1, { speed: 0.3 }); this.gravity(dt); return false; }
    if (this.burnT > 0) { this.burnT -= dt; this.burnTick -= dt; if (Math.random() < dt * 14) g.vfx.burst('ember', this.center(tv), 1, { speed: 0.6 }); if (this.burnTick <= 0) { this.burnTick = 0.6; this.hurt(1, { soft: true, by: this.lastBy != null ? 'remote' : 'player', who: this.lastBy }); if (!this.alive) return false; } }
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, dist = Math.hypot(dx, dz); const dy = P.y - this.pos.y;
    if (this.atkT > 0) this.atkT -= dt;
    let want = 0; const toP = Math.atan2(dx, dz);
    const chasing = dist < 34 && (remote ? true : localOk);
    if (chasing) {
      this.yaw += angleDiff(this.yaw, toP) * Math.min(1, dt * 5);
      if (d.throws) {
        if (dist > d.range[1]) want = d.speed; else if (dist < d.range[0]) want = -d.speed * 0.6; else want = 0;
        if (this.atkT <= 0 && dist < d.range[1] + 2 && Math.abs(dy) < 8) { this.atkT = d.rate * rand(0.85, 1.2); this.throwAt(P, remote); }
        if (dist < 1.6 + this.radius && this.hitCd <= 0 && Math.abs(dy) < 1.6) { this.hitCd = 1.2; if (remote) g.net.hurtRemote(remote, d.touch, this.pos, 'hit'); else g.health.damage(d.touch, { from: this.pos, kind: 'hit' }); }
      } else {
        want = dist > 1 ? d.speed : 0;
        if (dist < 0.9 + this.radius && this.atkT <= 0 && Math.abs(dy) < 1.4) { this.atkT = 1.3; if (remote) g.net.hurtRemote(remote, d.touch, this.pos, 'hit'); else g.health.damage(d.touch, { from: this.pos, kind: 'hit' }); this.knock = [-dx / (dist || 1) * 5, -dz / (dist || 1) * 5]; this.vy = 5; }
      }
    } else { this.wanderT = (this.wanderT || 0) - dt; if (this.wanderT < 0) { this.wanderT = rand(2, 5); this.wanderYaw = rand(0, 6.28); } this.yaw += angleDiff(this.yaw, this.wanderYaw || 0) * Math.min(1, dt * 2); want = d.speed * 0.35; }
    this.speed += (want - this.speed) * Math.min(1, dt * 5);
    // move (hoppers only move while in the air)
    let vx = Math.sin(this.yaw) * this.speed, vz = Math.cos(this.yaw) * this.speed;
    if (d.hop) { const onG = this.onGround; if (onG && Math.abs(this.speed) > 0.5) { this.vy = 6.5; this.onGround = false; g.audio.sfx('squish', rand(0.9, 1.2), this.pos); } if (onG) { vx = 0; vz = 0; } }
    if (this.knock) { vx += this.knock[0]; vz += this.knock[1]; this.knock[0] *= Math.exp(-6 * dt); this.knock[1] *= Math.exp(-6 * dt); if (Math.abs(this.knock[0]) + Math.abs(this.knock[1]) < 0.2) this.knock = null; }
    const nx = clamp(this.pos.x + vx * dt, 1, W - 1), nz = clamp(this.pos.z + vz * dt, 1, D - 1);
    if (d.fly) {
      const gy = Math.max(w.groundAt(nx, nz) + 1, SEA + 1); const ty = Math.max(gy + d.fly + Math.sin(this.t * 2) * 0.25, P.y + 0.6);
      if (!IS_SOLID[w.get(Math.floor(nx), Math.floor(this.pos.y + 0.3), Math.floor(nz))]) { this.pos.x = nx; this.pos.z = nz; }
      this.pos.y += (Math.min(ty, gy + 4) - this.pos.y) * Math.min(1, dt * 2);
    } else {
      const fl = w.floorBelow(nx, this.pos.y + 1.1, nz, 5); const top = fl > 0 ? w.get(Math.floor(nx), fl - 1, Math.floor(nz)) : B.AIR;
      const ok = fl >= 0 && fl - this.pos.y <= 1.05 && top !== B.LAVA && !(top === B.WATER) && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fl + 0.5), Math.floor(nz))] && !IS_SOLID[w.get(Math.floor(nx), Math.floor(fl + 1.5), Math.floor(nz))] && !(w.get(Math.floor(nx), SEA, Math.floor(nz)) === B.WATER && fl <= SEA + 1);
      if (ok) { this.pos.x = nx; this.pos.z = nz; this.stuckT = 0; if (fl > this.pos.y + 0.1 && this.onGround) this.vy = Math.max(this.vy, 6.5); }
      else if (Math.abs(this.speed) > 0.3) { this.stuckT += dt; if (this.onGround && this.stuckT > 0.3) { this.vy = 7; this.stuckT = 0; this.wanderYaw = this.yaw + rand(1, 2) * (Math.random() < 0.5 ? -1 : 1); } }
      this.gravity(dt);
    }
    this.root.rotation.y = this.yaw;
    this.animate(dt);
    return false;
  }
  gravity(dt) {
    if (this.def.fly) return; const w = this.g.world;
    const fl = w.floorBelow(this.pos.x, this.pos.y + 0.6, this.pos.z, 20);
    this.vy -= 24 * dt; this.pos.y += this.vy * dt; this.onGround = false;
    if (fl >= 0 && this.pos.y <= fl) { this.pos.y = fl; this.vy = 0; this.onGround = true; }
    if (this.pos.y < 0) this.alive = false;
  }
  throwAt(P, remote) {
    const g = this.g, d = this.def; const from = this.center(tv).clone(); from.y += this.height * 0.3;
    const aim = remote ? new THREE.Vector3(P.x, P.y + 1.1, P.z) : new THREE.Vector3(P.x + g.player.vel.x * 0.3, P.y + 1.1, P.z + g.player.vel.z * 0.3);
    let vel;
    if (d.throws === 'fireball') vel = aim.sub(from).normalize().multiplyScalar(11);
    else { const sp = d.throws === 'pebble' ? 15 : 14; const grav = d.throws === 'pebble' ? 20 : 16; const dx = aim.x - from.x, dy = aim.y - from.y, dz = aim.z - from.z; const flat = Math.hypot(dx, dz); const t = clamp(flat / sp, 0.25, 1.4); vel = new THREE.Vector3(dx / t, dy / t + 0.5 * grav * t, dz / t); }
    g.combat.spawn(d.throws, from, vel, { owner: 'monster', dmg: d.throws === 'snowball' ? 1 : 2 }); this.throwT = 0.4;
    g.audio.sfx(d.throws === 'fireball' ? 'fx_ember' : 'throw', 0.8);
  }
  animate(dt) {
    const p = this.parts, t = this.t; const mv = clamp(Math.abs(this.speed) / 3, 0, 1);
    if (this.throwT > 0) this.throwT -= dt;
    if (p.legL) { p.legL.rotation.x = Math.sin(t * 6) * 0.6 * mv; p.legR.rotation.x = -Math.sin(t * 6) * 0.6 * mv; }
    if (p.armL) { const th = this.throwT > 0 ? -2.2 * (this.throwT / 0.4) : 0; p.armL.rotation.x = -Math.sin(t * 6) * 0.4 * mv + (this.type === 'snowgrump' ? Math.sin(t * 3) * 0.2 : 0); p.armR.rotation.x = Math.sin(t * 6) * 0.4 * mv + th; if (this.type === 'cinderimp') { p.armL.rotation.z = Math.sin(t * 8) * 0.3; p.armR.rotation.z = -Math.sin(t * 8) * 0.3; } }
    if (p.flame) { p.flame.scale.y = 1 + Math.sin(t * 13) * 0.18; p.flame.rotation.y = Math.sin(t * 5) * 0.3; }
    if (p.tuft) p.tuft.rotation.z = Math.sin(t * 4) * 0.4;
    if (this.def.hop) { const k = this.onGround ? 1 : 0; p.body.scale.set(1 + k * 0.08, 1 - k * 0.1, 1 + k * 0.08); }
    if (this.def.fly) p.body.rotation.x = Math.sin(t * 2.2) * 0.08;
  }
  updateProxy(dt) {
    const g = this.g, d = this.def; this.t += dt;
    if (this.leaving) { this.leaving -= dt; this.root.scale.setScalar(Math.max(0.01, d.size * (this.leaving / 0.35))); return this.leaving <= 0; }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt * 1.5); this.root.scale.setScalar(d.size * (0.2 + 0.8 * this.fade)); }
    const u = this.mat.userData.u; if (u.uFlash.value > 0) u.uFlash.value = Math.max(this.freezeT > 0 ? 0.55 : 0, u.uFlash.value - dt * 3);
    if (this.netPos) { const k = 1 - Math.exp(-10 * dt); const old = this.pos.clone(); this.pos.lerp(this.netPos, k); this.speed = Math.hypot(this.pos.x - old.x, this.pos.z - old.z) / Math.max(dt, 1e-3); this.onGround = Math.abs(this.netPos.y - this.pos.y) < 0.05; }
    this.yaw += angleDiff(this.yaw, this.netYaw || 0) * Math.min(1, dt * 10); this.root.rotation.y = this.yaw;
    if (this.burnT > 0 && Math.random() < dt * 14) g.vfx.burst('ember', this.center(tv), 1, { speed: 0.6 });
    if (this.freezeT > 0) { u.uFlashColor.value.setRGB(1.0, 1.8, 2.4); u.uFlash.value = Math.max(u.uFlash.value, 0.55); }
    this.animate(dt); return false;
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}

export class Monsters {
  constructor(g) { this.g = g; this.list = []; this.spawnT = 5; this.dawnMsg = false; }
  get max() { return this.g.touchCapable && this.g.settings.quality !== 'ultra' ? 3 : 5; }
  enabled() { return this.g.settings.monsters !== false; }
  nearest(P, r, from) { let best = null, bd = r; for (const m of this.list) { if (!m.alive) continue; const d = Math.hypot(m.pos.x - P.x, m.pos.z - P.z); if (d < bd && Math.abs(m.pos.y - P.y) < 6) { bd = d; best = m; } } return best; }
  pickType(x, z) {
    const w = this.g.world; const b = w.biomeAt(x, z);
    if (w.lava) return Math.random() < 0.6 ? 'cinderimp' : Math.random() < 0.5 ? 'gloomlet' : 'grumblestone';
    if (w.xmas) return Math.random() < 0.65 ? 'snowgrump' : 'gloomlet';
    const rocky = b === BIOME.MOUNTAIN || b === BIOME.SNOWPEAK || b === BIOME.DESERT || b === BIOME.TUNDRA;
    return Math.random() < (rocky ? 0.55 : 0.25) ? 'grumblestone' : 'gloomlet';
  }
  trySpawn() {
    const g = this.g, w = g.world; let P = g.player.pos;
    if (g.net && g.net.isHost && g.net.remotes.size && Math.random() < g.net.remotes.size / (g.net.remotes.size + 1)) { const rs = [...g.net.remotes.values()].filter((r) => !r.ride && r.has); if (rs.length) P = rs[Math.floor(Math.random() * rs.length)].pos; }
    const a = rand(0, Math.PI * 2), d = rand(20, 34); const x = Math.floor(P.x + Math.cos(a) * d), z = Math.floor(P.z + Math.sin(a) * d);
    if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || w.arenaAt(x, z, 8)) return;
    const c = w.camp; if (Math.hypot(x - c.x, z - c.z) < 28) return;
    const H0 = g.pets && g.pets.home; if (H0 && Math.hypot(x - H0.x, z - H0.z) < 12) return;
    for (const r of g.rangers.list) if (Math.hypot(x - r.home.x, z - r.home.z) < 10) return;
    const gy = w.groundAt(x, z); if (gy <= SEA) return; const top = w.get(x, gy, z);
    if (top === B.WATER || top === B.LAVA || IS_SOLID[w.get(x, gy + 1, z)] || IS_SOLID[w.get(x, gy + 2, z)]) return;
    if (Math.abs(gy - P.y) > 18) return;
    const type = this.pickType(x, z); const m = new Monster(g, type, new THREE.Vector3(x + 0.5, gy + 1 + (MONSTERS[type].fly || 0), z + 0.5));
    this.list.push(m); g.vfx.burst('smoke', m.center(tv), 6, { color: [0.4, 0.32, 0.55] });
  }
  update(dt) {
    const g = this.g;
    if (this.net) { for (let i = this.list.length - 1; i >= 0; i--) { const m = this.list[i]; if (m.update(dt)) { m.dispose(); this.list.splice(i, 1); } } return; }
    const night = g.sky.isNight && this.enabled() && g.state === 'play';
    if (night && g.started && !g.riding) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = rand(4, 8); if (this.list.filter((m) => m.alive).length < this.max) this.trySpawn(); } this.dawnMsg = false; }
    if (!g.sky.isNight || !this.enabled()) {
      // sunrise (or monsters switched off): they fade away
      for (const m of this.list) if (m.alive && Math.random() < dt * 0.8) { m.alive = false; m.leaving = 0.35; g.vfx.burst('smoke', m.center(tv), 8, { color: [0.55, 0.5, 0.6] }); }
      if (this.list.length && !this.dawnMsg && this.enabled()) { this.dawnMsg = true; g.ui.toast('The sun is up! The night monsters fade away…', 'good'); }
    }
    const P = g.player.pos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i]; let gone = m.update(dt);
      if (m.alive && Math.hypot(m.pos.x - P.x, m.pos.z - P.z) > 72 && !(g.net && g.net.isHost && g.net.nearest(m.pos, 72))) gone = true;
      if (gone && m.alive && g.net && g.net.isHost) g.net.send({ t: 'mx', id: m.nid, die: 0 });
      if (!m.alive && !m.leaving) gone = true;
      if (gone) { m.dispose(); this.list.splice(i, 1); }
    }
  }
  clearNear(pos, r) { for (const m of this.list) if (m.alive && m.pos.distanceTo(pos) < r) { m.alive = false; m.leaving = 0.35; this.g.vfx.burst('smoke', m.center(tv), 6); } }
  clear() { for (const m of this.list) m.dispose(); this.list = []; }
  // ---- playing together: the host runs the monsters and tells everyone else where they are
  netList() { const r2 = (v) => Math.round(v * 100) / 100; return this.list.filter((m) => m.alive).map((m) => [m.nid, TYPES.indexOf(m.type), r2(m.pos.x), r2(m.pos.y), r2(m.pos.z), r2(m.yaw), m.hp, (m.burnT > 0 ? 1 : 0) | (m.freezeT > 0 ? 2 : 0), m.def.hp]); }
  applyNet(l) {
    const g = this.g; const seen = new Set();
    for (const [nid, ti, x, y, z, yaw, hp, fl] of l) {
      seen.add(nid); let m = this.list.find((q) => q.nid === nid);
      if (!m) { m = new Monster(g, TYPES[ti] || 'gloomlet', new THREE.Vector3(x, y, z)); m.nid = nid; m.proxy = true; this.list.push(m); }
      if (!m.alive) continue; m.netPos = (m.netPos || new THREE.Vector3()).set(x, y, z); m.netYaw = yaw; m.hp = hp; m.burnT = fl & 1 ? 1 : 0; m.freezeT = fl & 2 ? 1 : 0;
    }
    for (const m of this.list) if (m.alive && !seen.has(m.nid)) { m.alive = false; m.leaving = 0.35; }
  }
  netGone(nid, die) { const m = this.list.find((q) => q.nid === nid); if (!m || !m.alive) return; m.alive = false; m.leaving = 0.35; const c = m.center(tv); if (die) { this.g.audio.sfx('poof'); this.g.vfx.burst('smoke', c, 10, { color: [0.5, 0.42, 0.62] }); this.g.vfx.burst('success', c, 26, { speed: 0.7 }); } else this.g.vfx.burst('smoke', c, 6); }
  // you beat a monster on a friend's island: the prize is yours
  netKill(type) {
    const g = this.g, def = MONSTERS[type]; if (!def) return;
    for (const [k, p, n] of def.drops) if (Math.random() < p) { g.inv.add(k, n); g.ui.toast(`+${n} ${ITEMS[k].name}`, 'bonus', g.itemIcon(k)); }
    if (Math.random() < def.rune) { const r = RUNES[Math.floor(Math.random() * RUNES.length)]; g.inv.add(r, 1); g.ui.toast(`The ${def.name} dropped a ${ITEMS[r].name}!`, 'bonus', g.itemIcon(r)); g.audio.sfx('shrine'); }
    g.quests && g.quests.add('monster', 1); g.addCoins && g.addCoins(type === 'gloomlet' ? 2 : 5);
  }
}
