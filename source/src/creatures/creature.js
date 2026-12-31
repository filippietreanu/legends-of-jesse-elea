import * as THREE from 'three';
import { onDeck } from '../fun/aboard.js';
import { instantiate, makeCreatureMaterial, ModelBuilder, meshPart } from './voxmodel.js';
import { SPECIES_BY_ID, statsFor } from './species.js';
import { B } from '../blocks.js';
import { SEA } from '../world.js';
import { rand, clamp, angleDiff, damp, lerp } from '../util.js';
import { Nav, Escort, escortSpot, followers } from '../nav.js';

const tmp = new THREE.Vector3();
let _hat = null;
function hatGeometry() {
  if (_hat) return _hat; const mb = new ModelBuilder(); const p = mb.part('hat');
  p.box(-3, 0, -3, 2, 0, 2, 0xf4f4f4); p.box(-2, 1, -2, 1, 2, 1, 0xd8202a); p.box(-2, 3, -2, 0, 3, 0, 0xd8202a); p.box(-2, 4, -3, -1, 4, -2, 0xc81820); p.box(-2, 5, -4, -1, 5, -3, 0xffffff); p.set(-2, 4, -4, 0xffffff);
  _hat = meshPart(p, mb.scale); return _hat;
}
export class Creature {
  constructor(game, speciesId, o = {}) {
    this.g = game; this.sp = SPECIES_BY_ID[speciesId]; this.level = o.level || 5; this.radiant = !!o.radiant; this.wild = o.wild !== false; this.mon = o.mon || null;
    this.mat = makeCreatureMaterial(); if (this.radiant) this.mat.userData.u.uRadiant.value = 1;
    const inst = instantiate(this.sp.id, this.sp.build, this.mat);
    this.root = inst.root; this.body = inst.body; this.parts = inst.parts; this.boxes = inst.boxes; this.mesh = inst.mesh;
    this.size = this.sp.size; this.root.scale.setScalar(this.size);
    this.height = inst.height * this.size; this.radius = Math.max(0.35, inst.radius * this.size * 0.8);
    this.pos = this.root.position; this.heading = rand(0, Math.PI * 2); this.speed = 0; this.vy = 0;
    this.state = 'idle'; this.timer = rand(1, 4); this.t = rand(0, 100); this.walkPhase = 0; this.moveAmt = 0;
    this.awareness = 0; this.noticed = false; this.calm = 0; this.busy = false; this.blink = 0; this.blinkT = rand(1, 5); this.dizzyT = 0; this.knockV = null; this.freezeFx = 0;
    this.lookYaw = 0; this.lookPitch = 0; this.targetHeading = this.heading; this.hopT = 0; this.burrowT = 0; this.alertT = 0; this.happyT = 0;
    const st = statsFor(this.sp, this.level); this.maxHp = st.hp; this.hp = o.hp !== undefined ? o.hp : st.hp;
    this.alive = true; this.fadeIn = 0;
    if (o.pos) this.pos.copy(o.pos);
    this.root.rotation.y = this.heading;
    this.flying = this.sp.habitat === 'air'; this.swimmer = this.sp.habitat === 'water'; this.amphib = this.sp.habitat === 'amphibious';
    if (game.world && game.world.xmas && !this.sp.noHat) this.addHat();
    game.scene.add(this.root);
  }
  addHat() {
    const key = this.parts.head ? 'head' : 'body'; const target = this.parts[key]; if (!target) return;
    const bb = this.boxes[key];
    const hm = new THREE.Mesh(hatGeometry(), this.mat); hm.castShadow = true;
    const w = bb.max.x - bb.min.x; const sc = Math.max(0.7, Math.min(1.3, w / 0.55));
    hm.scale.setScalar(sc); hm.position.set((bb.min.x + bb.max.x) / 2, bb.max.y - 0.03, (bb.min.z + bb.max.z) / 2 - 0.03); hm.rotation.z = 0.12;
    target.add(hm);
  }
  get name() { return this.sp.name; }
  center(out = tmp) { return out.set(this.pos.x, this.pos.y + this.height * 0.5, this.pos.z); }
  setShadow(v) { if (this.mesh.castShadow !== v) { this.mesh.castShadow = v; this.root.traverse((o) => { if (o.isMesh) o.castShadow = v; }); } }
  dispose() { this.alive = false; this.g.scene.remove(this.root); this.mat.dispose(); }
  setVisible(v) { this.root.visible = v; }
  notice(reason) {
    if (this.noticed || !this.wild) return; this.noticed = true; this.awareness = 1; this.alertT = 1.4;
    this.g.audio?.cry(this.sp, 0.7);
    if (this.calm > 0) { this.state = 'stare'; this.timer = 3; return; }
    const t = this.sp.temperament;
    if (t === 'shy') { this.state = 'flee'; this.timer = rand(5, 8); if (this.sp.burrow && Math.random() < 0.6) this.startBurrow(); }
    else if (t === 'curious') { this.state = 'approach'; this.timer = 8; }
    else if (t === 'bold') { this.state = 'approach'; this.timer = 12; }
    else { this.state = 'stare'; this.timer = rand(2, 4); }
  }
  startBurrow() { this.burrowT = 2.2; this.g.vfx?.burst('dirt', this.pos, 18); this.g.audio?.sfx('dig'); }
  // hit by a sword, laser, flames or a blast: never hurt, just dizzy for a while (and much easier to catch)
  makeDizzy(secs, from) {
    this.dizzyT = Math.max(this.dizzyT || 0, secs); this.state = 'idle'; this.timer = secs; this.noticed = false; this.awareness = 0; this.speed = 0; this.burrowT = 0; this.calm = Math.max(this.calm, 2);
    if (from && !this.flying && !this.swimmer) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, L = Math.hypot(dx, dz) || 1; this.knockV = [dx / L * 4, dz / L * 4]; this.vy = 4; }
    const u = this.mat.userData.u; u.uFlashColor.value.setRGB(2, 2, 2); u.uFlash.value = 1;
  }
  feed() { this.calm = 40; this.happyT = 2.5; this.noticed = false; this.awareness = 0; this.state = 'stare'; this.timer = 3; this.g.vfx?.burst('hearts', tmp.set(this.pos.x, this.pos.y + this.height + 0.3, this.pos.z), 6); }
  update(dt) {
    this.t += dt; const g = this.g, w = g.world, P = g.player.pos;
    this.fadeIn = Math.min(1, this.fadeIn + dt * 2);
    if (this.alertT > 0) this.alertT -= dt; if (this.happyT > 0) this.happyT -= dt; if (this.calm > 0) this.calm -= dt;
    if (this.state === 'follow' && !this.busy) { const big = Math.min(1.4, this.radius || 0.45), Q = onDeck(this, dt, g, { side: -1, out: 1.5 + big * 0.9, back: -0.2, r: Math.min(0.6, big), tall: Math.min(1.5, this.height), max: 6 }); if (Q) { this.heading = this.targetHeading = Q.head; this.speed = Q.v; this.vy = 0; if (this.flying) this.pos.y += Math.min(1.1, this.sp.hover || 0.6) + Math.sin(this.t * 0.9) * 0.15; this.root.rotation.y = this.heading; this.off = true; this.distToPlayer = 2; this.animate(dt, Math.atan2(P.x - this.pos.x, P.z - this.pos.z), 2); return; } if (this.off) { this.off = false; this.teleportNear(P); } } // on a ship or in a train
    let targetSpeed = 0;
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, dist = Math.hypot(dx, dz);
    this.distToPlayer = dist;
    const toPlayer = Math.atan2(dx, dz);
    if (this.dizzyT > 0 && !this.busy) {
      // dizzy: wobble on the spot while little stars circle its head
      this.dizzyT -= dt; this.noticed = false; this.awareness = 0;
      if (this.knockV) { const nx = this.pos.x + this.knockV[0] * dt, nz = this.pos.z + this.knockV[1] * dt; const fl = g.world.floorBelow(nx, this.pos.y + 1.1, nz, 4); if (fl >= 0 && fl - this.pos.y < 1.05 && g.world.get(Math.floor(nx), fl - 1, Math.floor(nz)) !== B.LAVA) { this.pos.x = nx; this.pos.z = nz; } this.knockV[0] *= Math.exp(-5 * dt); this.knockV[1] *= Math.exp(-5 * dt); if (Math.abs(this.knockV[0]) + Math.abs(this.knockV[1]) < 0.2) this.knockV = null; }
      this.targetHeading = this.heading + dt * 1.5; this.speed = 0;
      if (Math.random() < dt * 9) { const a = this.t * 6 + Math.random() * 6.28; g.vfx?.glow.add(this.pos.x + Math.cos(a) * (this.radius * 0.8 + 0.15), this.pos.y + this.height + 0.15, this.pos.z + Math.sin(a) * (this.radius * 0.8 + 0.15), -Math.sin(a) * 1.4, 0.1, Math.cos(a) * 1.4, 0.45, 0.12, 3, 2.6, 0.5, 0, 0.5); }
      if (this.freezeFx > 0) { this.freezeFx -= dt; if (Math.random() < dt * 10) g.vfx?.burst('ice', this.center(tmp), 1, { speed: 0.3 }); }
      if (this.dizzyT <= 0) { this.state = this.sp.temperament === 'shy' ? 'flee' : 'idle'; this.timer = 3; }
    } else if (!this.busy) {
      if (this.wild) this.updateAwareness(dt, dist, toPlayer);
      this.timer -= dt; const war = this.wild && g.army && g.army.scares(this.pos); if (war && this.state !== 'scared') { this.state = 'scared'; this.timer = 1; } // two armies are coming: off home, quickly
      switch (this.state) {
        case 'scared': targetSpeed = this.sp.speed * 2.4 + 2.5; this.targetHeading = g.army.away(this.pos) + Math.sin(this.t * 0.9) * 0.35; this.noticed = false; this.awareness = 0; if (!war && this.timer < 0) { this.state = 'idle'; this.timer = 2; } break;
        case 'idle': if (this.timer < 0) { if (Math.random() < 0.65) { this.state = 'wander'; this.timer = rand(2, 6); this.targetHeading = this.heading + rand(-1.6, 1.6); } else this.timer = rand(1.5, 4); } break;
        case 'wander': targetSpeed = this.sp.speed; if (this.timer < 0) { this.state = 'idle'; this.timer = rand(1.5, 5); } break;
        case 'flee': targetSpeed = this.sp.speed * 2.6 + 1.5; this.targetHeading = toPlayer + Math.PI + Math.sin(this.t * 0.7) * 0.5; if (this.timer < 0 || dist > 34) { this.state = 'idle'; this.timer = 2; this.noticed = false; this.awareness = 0.3; } break;
        case 'approach': this.targetHeading = toPlayer; targetSpeed = dist > 3.6 ? this.sp.speed * 1.6 : 0; if (dist <= 3.6) { if (this.sp.temperament === 'bold' && this.wild && g.state === 'play' && !g.riding && !(g.health && g.health.down > 0) && g.team.some((m) => m.hp > 0) && this.reaches(P) && !(g.busyWith && g.busyWith(P)) && (g.playTime || 0) > (g.daredT || 0) - (this.sp.legendary ? 130 : 0)) { g.daredT = (g.playTime || 0) + 150; /* one dare every few minutes is fun, one after the other is not (and whoever runs away gets a head start) */ g.battle.start(this); break; } this.state = 'stare'; this.timer = rand(3, 6); } if (this.timer < 0) { this.state = 'idle'; this.timer = 2; } break;
        case 'stare': this.targetHeading = toPlayer; if (this.timer < 0) { this.state = 'idle'; this.timer = 2; if (this.noticed && this.sp.temperament === 'calm') this.noticed = false; } break;
        case 'follow': {
          // walk on your left, a little behind and at the edge of the view; step aside when it's in the way
          const pl = g.player; const b = pl.bodyYaw ?? pl.yaw + Math.PI; const size = Math.min(1.3, this.radius || 0.45);
          if (!this.esc) { this.nav = new Nav({ up: 1, down: 4, swim: true }); this.esc = new Escort({ side: -1, dist: 2.0 + size * 0.8, size, ang: 120 }); }
          if (dist > 22) { this.teleportNear(P); this.esc.reset(); this.nav.reset(); }
          const sp = this.esc.update(g, this, dt); this.following = !!sp;
          if (sp) { const sd = Math.hypot(sp.x - this.pos.x, sp.z - this.pos.z); const n = (this.flying ? null : this.nav.steer(w, this.pos, sp, dt)) || sp; this.targetHeading = Math.atan2(n.x - this.pos.x, n.z - this.pos.z); targetSpeed = Math.min(8.8, sd * 2.4 + 0.8 + (sd > 3 ? 1.5 : 0)) * this.esc.hurry; if (Math.abs(angleDiff(this.heading, this.targetHeading)) > 1.2) this.heading += angleDiff(this.heading, this.targetHeading) * Math.min(1, dt * 7); }
          else { this.targetHeading = b; targetSpeed = 0; }
          break;
        }
        case 'hold': break;
      }
    }
    if (this.burrowT > 0) { this.burrowT -= dt; if (this.burrowT < 1.1 && this.burrowT + dt >= 1.1) { const a = this.heading; const nx = this.pos.x + Math.sin(a) * 10, nz = this.pos.z + Math.cos(a) * 10; const gy = w.groundAt(nx, nz); if (w.get(Math.floor(nx), gy + 1, Math.floor(nz)) !== B.WATER) { this.pos.x = nx; this.pos.z = nz; this.pos.y = gy + 1; } g.vfx?.burst('dirt', this.pos, 14); } }
    // steering
    this.heading += angleDiff(this.heading, this.targetHeading) * Math.min(1, dt * (this.state === 'flee' || this.state === 'scared' ? 6 : 3.5));
    this.speed = damp(this.speed, targetSpeed, 6, dt);
    this.move(dt);
    this.root.rotation.y = this.heading;
    // never let a creature fill the screen when the third-person camera passes through it
    if (g.state !== 'battle') { const cam = g.camera.position; const cd = Math.hypot(cam.x - this.pos.x, cam.y - (this.pos.y + this.height * 0.5), cam.z - this.pos.z); this.mesh.visible = cd > Math.max(0.9, this.radius + 0.55); } else this.mesh.visible = true;
    this.animate(dt, toPlayer, dist);
  }
  teleportNear(P) { if (P === this.g.player.pos) { const s = escortSpot(this.g, P, { side: -1, dist: 2.4, size: Math.min(1.3, this.radius || 0.45), others: followers(this.g, this) }); if (s) { this.pos.set(s.x, s.y + (this.flying ? this.sp.hover : 0), s.z); this.g.vfx?.burst('sparkle', this.pos, 10); return; } } const a = rand(0, Math.PI * 2); const x = P.x + Math.sin(a) * 2.5, z = P.z + Math.cos(a) * 2.5; this.pos.set(x, this.g.world.floorBelow(x, P.y + 2, z, 8) || P.y, z); if (this.flying) this.pos.y += this.sp.hover; this.g.vfx?.burst('sparkle', this.pos, 10); }
  updateAwareness(dt, dist, toPlayer) {
    const pl = this.g.player; let range = this.sp.temperament === 'shy' ? 12 : 9.5;
    if (pl.crouch) range *= 0.45; else if (pl.sprinting) range *= 1.5;
    if (this.g.sky.isNight) range *= 0.8; if (this.calm > 0) range *= 0.3; if (this.g.pets && this.g.pets.calmNear(this.pos)) range *= 0.6;
    const facing = Math.cos(angleDiff(this.heading, toPlayer));
    const above = Math.abs(this.pos.y - pl.pos.y) > (this.flying ? 11 : 7); // (up on a tower, or down in a cave: it has no idea you are there)
    if (!above && dist < range && (facing > -0.15 || dist < 3.2)) this.awareness += dt * (1.15 * (1 - dist / range) + 0.3) * (pl.crouch ? 0.55 : 1);
    else this.awareness -= dt * 0.35;
    this.awareness = clamp(this.awareness, 0, 1);
    if (this.awareness >= 1 && !this.noticed) this.notice();
    if (this.noticed && dist > range * 2.4 && this.state !== 'flee') { this.noticed = false; this.awareness = 0.4; }
  }
  // can it get at you: more or less on your level, with nothing solid in between? A challenge never comes through the wall of a house or the floor of a castle
  reaches(P) {
    if (Math.abs(this.pos.y - P.y) > (this.flying ? 6 : 2.8)) return false;
    const oy = this.pos.y + Math.max(0.5, Math.min(1.6, this.height * 0.6)), dx = P.x - this.pos.x, dy = P.y + 1.2 - oy, dz = P.z - this.pos.z, L = Math.hypot(dx, dy, dz) || 1;
    return this.g.world.rayClear(this.pos.x, oy, this.pos.z, dx / L, dy / L, dz / L, L, true) > L - 0.4;
  }
  move(dt) {
    const w = this.g.world, sp = this.speed; const p = this.pos;
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    if (this.flying) {
      let nx = p.x + fx * sp * dt, nz = p.z + fz * sp * dt;
      const gy = w.groundAt(nx, nz) + 1; const hover = this.sp.hover + Math.sin(this.t * 0.9) * 0.35;
      const minY = Math.max(gy, SEA + 1) + hover;
      if (w.isSolid(Math.floor(nx), Math.floor(p.y), Math.floor(nz))) { this.targetHeading += 2; nx = p.x; nz = p.z; }
      p.x = nx; p.z = nz; p.y = damp(p.y, minY, 1.8, dt);
    } else if (this.swimmer) {
      const nx = p.x + fx * sp * dt, nz = p.z + fz * sp * dt;
      if (w.get(Math.floor(nx), SEA, Math.floor(nz)) === B.WATER && w.get(Math.floor(nx + fx), SEA, Math.floor(nz + fz)) === B.WATER) { p.x = nx; p.z = nz; }
      else { this.targetHeading = this.heading + Math.PI * rand(0.6, 1.4); this.speed *= 0.3; }
      p.y = damp(p.y, SEA + 0.72 + Math.sin(this.t * 1.3) * 0.08, 3, dt);
    } else {
      let nx = p.x + fx * sp * dt, nz = p.z + fz * sp * dt;
      const fl = w.floorBelow(nx, p.y + 1.15, nz, 5);
      let blocked = fl < 0 || fl - p.y > 1.05;
      const wat = w.get(Math.floor(nx), Math.floor(p.y + 0.3), Math.floor(nz)) === B.WATER || (fl >= 0 && w.get(Math.floor(nx), fl, Math.floor(nz)) === B.WATER);
      if (wat && !this.amphib && this.state !== 'follow') blocked = true;
      if (!blocked && !this.sp.lavaWalker && fl > 0 && w.get(Math.floor(nx), fl - 1, Math.floor(nz)) === B.LAVA) blocked = true; // nobody but lava Voxlings walks on lava
      if (Math.abs(sp) > 0.01 && blocked) {
        if (this.state !== 'follow' && !(this.turnCd > 0)) { this.targetHeading = this.heading + rand(1.4, 2.6) * (Math.random() < 0.5 ? -1 : 1); this.turnCd = 0.8; }
        if (this.state === 'follow' && this.following && this.distToPlayer > 6) { this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 1.5) { this.stuckT = 0; this.teleportNear(this.g.player.pos); } }
        this.speed *= 0.5; nx = p.x; nz = p.z;
      }
      if (this.turnCd > 0) this.turnCd -= dt;
      p.x = nx; p.z = nz;
      const floor = w.floorBelow(p.x, p.y + 1.15, p.z, 30);
      const inWater = w.get(Math.floor(p.x), Math.floor(p.y + 0.4), Math.floor(p.z)) === B.WATER;
      if (inWater && (this.amphib || this.state === 'follow')) { p.y = damp(p.y, Math.max(floor, SEA + 0.35), 4, dt); this.vy = 0; }
      else if (floor > p.y) { p.y = Math.min(floor, p.y + dt * 9); this.vy = 0; }
      else { this.vy -= 28 * dt; p.y += this.vy * dt; if (p.y <= floor) { p.y = floor; this.vy = 0; } }
      if (floor < 0) p.y = Math.max(p.y, 1);
    }
    p.x = clamp(p.x, 1, this.g.world.data ? 383 : 383); p.z = clamp(p.z, 1, 383);
  }
  // little things a creature does when nothing is going on: sniff, stretch, shake, look round, hop for joy, doze off at night
  pickAct() {
    const night = this.g.sky.isNight, nocturnal = this.sp.time === 'night' || this.sp.night; if (night && !nocturnal && !this.flying && !this.swimmer && Math.random() < 0.55) return ['nap', rand(8, 16)];
    const r = Math.random(); return r < 0.24 ? ['sniff', rand(1.6, 2.8)] : r < 0.42 ? ['stretch', 1.9] : r < 0.58 ? ['shake', 0.8] : r < 0.8 ? ['look', rand(2, 3.5)] : r < 0.92 ? ['hop', 1.1] : ['nap', rand(5, 9)];
  }
  animate(dt, toPlayer, dist) {
    const turn = clamp(angleDiff(this.lastYaw ?? this.heading, this.heading) / Math.max(dt, 0.001), -4, 4); this.lastYaw = this.heading; this.turnK = damp(this.turnK || 0, turn, 6, dt); const gain = (this.speed - (this.lastSpeed ?? this.speed)) / Math.max(dt, 0.001); this.lastSpeed = this.speed; this.leanK = damp(this.leanK || 0, clamp(gain * 0.03, -0.22, 0.22), 5, dt);
    // idle acts, only while standing about calmly
    const calm = !this.busy && Math.abs(this.speed) < 0.15 && !this.noticed && this.dizzyT <= 0 && this.alertT <= 0 && this.state !== 'flee' && dist < 40; if (!calm) { this.act = null; this.actT = rand(3, 9); } else { this.actT = (this.actT ?? rand(2, 8)) - dt; if (this.actT <= 0) { if (this.act) { this.act = null; this.actT = rand(4, 11); } else { [this.act, this.actT] = this.pickAct(); this.actLen = this.actT; } } } const ak = this.act ? Math.min(1, (this.actLen - this.actT) * 3, this.actT * 3) : 0;
    const mv = clamp(Math.abs(this.speed) / Math.max(1, this.sp.speed * 1.5), 0, 1.4); this.moveAmt = damp(this.moveAmt, mv, 8, dt);
    this.walkPhase += dt * (5 + Math.abs(this.speed) * 2.2) * Math.min(1, this.moveAmt + 0.05);
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 0.14; this.blinkT = rand(2, 6); } if (this.blink > 0) this.blink -= dt;
    const t = this.t, m = this.moveAmt;
    const look = this.wild ? (this.noticed || this.state === 'stare') && dist < 20 : dist < 8;
    const ly = look ? clamp(angleDiff(this.heading, toPlayer), -0.9, 0.9) : Math.sin(t * 0.4) * 0.35 * (1 - m);
    this.lookYaw = damp(this.lookYaw, ly, 5, dt);
    let bodyY = 0, bodyRX = 0;
    let sq = 0, rz = 0; const step = Math.abs(Math.sin(this.walkPhase)); if (this.sp.hop) { bodyY = step * 0.28 * m; sq = (0.35 - step) * 0.26 * m; } else if (!this.flying && !this.swimmer) { bodyY = step * 0.045 * m * Math.min(1.6, this.height); sq = (0.5 - step) * 0.05 * m; }
    bodyRX = -this.leanK + (this.flying ? m * 0.12 : 0); rz = -this.turnK * 0.055 * (0.35 + m) * (this.flying ? 2 : 1);
    if (this.act === 'hop') { const h = Math.abs(Math.sin((this.actLen - this.actT) * 8.5)); bodyY += h * 0.22 * ak; sq += (0.3 - h) * 0.2 * ak; } else if (this.act === 'shake') rz += Math.sin(t * 38) * 0.09 * ak; else if (this.act === 'stretch') { bodyRX += 0.22 * ak; sq += 0.05 * ak; } else if (this.act === 'nap') { sq += (0.16 + Math.sin(t * 1.5) * 0.03) * ak; } else if (this.act === 'sniff') bodyRX += 0.08 * ak;
    // a landing squashes it for a moment, a jump stretches it
    if (this.lastVy < -5 && this.vy === 0) this.squash = Math.min(0.32, -this.lastVy * 0.022); this.lastVy = this.vy; this.squash = damp(this.squash || 0, 0, 9, dt); sq += this.squash - clamp(this.vy * 0.012, -0.05, 0.12);
    if (this.burrowT > 0) { const k = this.burrowT > 1.1 ? (2.2 - this.burrowT) / 1.1 : this.burrowT / 1.1; bodyY = -k * this.height * 1.2; }
    if (this.happyT > 0) bodyY += Math.abs(Math.sin(t * 9)) * 0.2;
    if (this.alertT > 1.1) bodyY += (this.alertT - 1.1) * 1.2;
    if (this.dizzyT > 0) { bodyRX = Math.sin(t * 7) * 0.12; rz = Math.sin(t * 5) * 0.16; }
    this.body.rotation.z = rz; this.body.position.y = bodyY / this.size; this.body.rotation.x = bodyRX; this.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    for (const name in this.parts) {
      const h = this.parts[name]; const a = h.userData.anim; if (!a) continue;
      switch (a.type) {
        case 'leg': h.rotation.x = Math.sin(this.walkPhase + (a.phase || 0)) * (a.amp || 0.6) * m; break;
        case 'wing': h.rotation.z = a.side * (Math.sin(t * a.speed + (a.phase || 0)) * a.amp + 0.12); break;
        case 'tail': h.rotation.y = Math.sin(t * a.speed * (this.happyT > 0 ? 2.2 : 1)) * a.amp * (0.45 + m + (this.happyT > 0 ? 0.8 : 0)) - this.turnK * 0.08; break;
        case 'tailV': h.rotation.x = Math.sin(t * a.speed) * a.amp * (0.5 + m); break;
        case 'spin': h.rotation.y += dt * a.speed; break;
        case 'orbit': h.rotation.y = t * a.speed + a.phase; h.position.y = h.userData.base.y + Math.sin(t * 1.3 + a.phase) * 0.08; break;
        case 'ear': h.rotation.z = Math.sin(t * 2.1 + h.position.x * 9) * a.amp * 0.5; h.rotation.x = Math.sin(t * 1.4) * a.amp * 0.3 + m * 0.2; break;
        case 'blink': h.scale.set(1.22, this.blink > 0 || (this.act === 'nap' && ak > 0.5) ? 0.12 : this.happyT > 0 ? 0.55 : this.alertT > 0 ? 1.5 : 1.22, 1.12); break;
        case 'head': h.rotation.y = this.lookYaw + (this.act === 'look' ? Math.sin((this.actLen - this.actT) * 2.4) * 0.75 * ak : this.act === 'sniff' ? Math.sin(t * 3) * 0.2 * ak : 0); h.rotation.z = damp(h.rotation.z, look && this.state === 'stare' ? Math.sin(t * 0.8) * 0.16 : 0, 4, dt); h.rotation.x = this.act === 'sniff' ? 0.42 * ak + Math.sin(t * 13) * 0.04 * ak : this.act === 'nap' ? 0.5 * ak : this.act === 'stretch' ? -0.35 * ak : look ? -0.1 : Math.sin(t * 0.7) * 0.06 + (this.state === 'idle' && Math.sin(t * 0.23) > 0.85 ? 0.35 : 0); break;
        case 'breathe': h.scale.set(1 + Math.sin(t * 2.2) * 0.015, 1 + Math.sin(t * 2.2) * 0.025, 1); break;
        case 'hover': h.position.y = h.userData.base.y + Math.sin(t * 2.2) * 0.08 / this.size; h.rotation.z = Math.sin(t * 1.1) * 0.06; h.rotation.x = m * 0.18; break;
        case 'swim': h.rotation.z = Math.sin(t * 1.2) * 0.08; h.rotation.x = Math.sin(t * 0.9) * 0.05; break;
        case 'wobble': h.rotation.z = Math.sin(t * 5) * 0.07 * (0.25 + m); h.rotation.x = Math.cos(t * 4) * 0.04 * (0.25 + m); break;
        case 'sway': h.rotation.z = Math.sin(t * 1.7) * 0.1; break;
        case 'dangle': h.rotation.x = Math.sin(t * 5 + a.phase) * 0.35; break;
        case 'fin': h.rotation.z = a.side * Math.sin(t * 3) * 0.4; break;
        case 'lid': h.rotation.x = -Math.max(0, Math.sin(t * 1.4)) * 0.45 - (this.alertT > 0 ? 0.5 : 0); break;
      }
    }
    const fu = this.mat.userData.u; if (fu.uFlash.value > 0) fu.uFlash.value = Math.max(0, fu.uFlash.value - dt * 3);
  }
}
