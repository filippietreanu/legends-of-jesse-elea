// The Mega Nuke (v1.14). Craft one, aim far away and use it: a missile roars up into the sky with a siren wailing,
// and ten seconds later the biggest boom there is blows a giant crater in the island under a mushroom cloud.
// Anyone caught near the blast is blown away (back to their base), unless they are hiding in a bunker.
// The crater is saved as a tiny record and carved again every time the island loads (see crater.js).
import * as THREE from 'three';
import { carveCrater } from './crater.js';
import { inBunker } from './towns.js';
import { rand, clamp } from './util.js';

export const NUKE_R = 20;        // crater radius
export const NUKE_HURT = 42;     // anyone closer than this (and not in a bunker) is blown away
const FLIGHT = 10;               // seconds from launch to boom
const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
const C_FIRE = new THREE.Color(0xfff2a0), C_HOT = new THREE.Color(0xff8a2a), C_RED = new THREE.Color(0xd8401a), C_SMOKE = new THREE.Color(0x8a7a6e), C_DARK = new THREE.Color(0x5a4e48), C_DUST = new THREE.Color(0xb8a088);

function missileMesh() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xf4f4f8 }), red = new THREE.MeshLambertMaterial({ color: 0xe8303a }), dark = new THREE.MeshLambertMaterial({ color: 0x3a3a44 }), yel = new THREE.MeshLambertMaterial({ color: 0xffd24a });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.4, 10), white); g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 10), yel); band.position.y = 0.5; g.add(band);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 10), red); nose.position.y = 1.6; g.add(nose);
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.55), dark); const a = (k / 4) * Math.PI * 2; f.position.set(Math.cos(a) * 0.4, -0.95, Math.sin(a) * 0.4); f.rotation.y = -a; g.add(f); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.1, 8), new THREE.MeshBasicMaterial({ color: 0xffb43a, transparent: true, opacity: 0.9 })); flame.rotation.x = Math.PI; flame.position.y = -1.7; g.add(flame); g.userData.flame = flame;
  g.scale.setScalar(1.3); return g;
}

export class MegaNuke {
  constructor(g) { this.g = g; this.flights = []; this.clouds = []; this.geo = new THREE.IcosahedronGeometry(1, 1); }
  // where you are aiming (at least 30 blocks away, on the ground)
  target() {
    const g = this.g, w = g.world, P = g.player.pos, cam = g.camera; const dir = cam.getWorldDirection(tv).normalize();
    const h = w.raycast(cam.position.x, cam.position.y, cam.position.z, dir.x, dir.y, dir.z, 170);
    let x, z; if (h) { x = h.x + 0.5; z = h.z + 0.5; } else { const L = Math.hypot(dir.x, dir.z) || 1; x = P.x + (dir.x / L) * 80; z = P.z + (dir.z / L) * 80; }
    const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1; if (d < 30) { x = P.x + (dx / d) * 30; z = P.z + (dz / d) * 30; }
    const { W, D } = w.K; x = clamp(x, 16, W - 16); z = clamp(z, 16, D - 16);
    return { x, z, y: w.groundAt(x, z) + 1 };
  }
  // things that must never be blasted: your houses and the area round your base
  keepBoxes() {
    const g = this.g, out = []; const H = this.g.world.K.H;
    if (g.homes) { for (const s of g.homes.list) { const b = s.box; out.push([b.x0 - 1, b.y0 - 8, b.z0 - 1, b.x1 + 1, b.y1 + 2, b.z1 + 1]); } const B0 = g.homes.base; if (B0) out.push([Math.floor(B0.x) - 14, 0, Math.floor(B0.z) - 14, Math.floor(B0.x) + 14, H, Math.floor(B0.z) + 14]); }
    if (g.pets && g.pets.home) { const p = g.pets.home; out.push([Math.floor(p.x) - 4, 0, Math.floor(p.z) - 4, Math.floor(p.x) + 4, H, Math.floor(p.z) + 4]); }
    return out;
  }
  launch() {
    const g = this.g; if (this.flights.length) { g.ui.toast('One Mega Nuke at a time!', 'fail'); return false; }
    if (g.world.extras && g.world.extras.craters.length >= 12) { g.ui.toast('This island has enough craters already!', 'fail'); return false; }
    if (!g.inv.take('mega_nuke')) return false;
    const T = this.target(); const P = g.player.pos; const yaw = g.player.yaw;
    const from = [P.x - Math.sin(yaw) * 1.5, P.y + 0.4, P.z - Math.cos(yaw) * 1.5];
    const c = { x: Math.round(T.x * 10) / 10, y: T.y, z: Math.round(T.z * 10) / 10, R: NUKE_R, seed: (Math.random() * 2e9) | 0, keep: this.keepBoxes() };
    this.start(c, from);
    if (g.net && g.net.active) g.net.fx('nuke', { c, f: from.map((v) => Math.round(v * 10) / 10) });
    const d = Math.round(Math.hypot(T.x - P.x, T.z - P.z));
    g.ui.banner('Mega Nuke launched!', d < NUKE_HURT + 6 ? 'It\'s landing close by! Get to a bunker or run far away!' : `It will land ${d} blocks away. Watch!`, 3600);
    g.quests && g.quests.add('boom', 1); g.save && g.save();
    return true;
  }
  start(c, from) {
    const g = this.g; const m = missileMesh(); m.position.set(from[0], from[1], from[2]); g.scene.add(m);
    const S = new THREE.Vector3(from[0], from[1], from[2]), E = new THREE.Vector3(c.x, c.y, c.z);
    const top = Math.max(S.y, E.y) + 60 + S.distanceTo(E) * 0.25; const C = new THREE.Vector3((S.x + E.x) / 2, top, (S.z + E.z) / 2);
    // first it climbs straight up from where you stand, then it curves over towards the target
    const C0 = new THREE.Vector3(S.x, S.y + 28, S.z);
    this.flights.push({ c, m, S, C0, C, E, t: 0, beep: 0 }); g.audio.sfx('rocket'); g.audio.sfx('siren');
  }
  pos(F, k, out) {
    // a cubic curve: from the launch spot, up, over and down onto the target
    const a = 1 - k; return out.set(0, 0, 0).addScaledVector(F.S, a * a * a).addScaledVector(F.C0, 3 * a * a * k).addScaledVector(F.C, 3 * a * k * k).addScaledVector(F.E, k * k * k);
  }
  update(dt) {
    const g = this.g;
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const F = this.flights[i]; F.t += dt; const k = Math.min(1, F.t / FLIGHT); const e = k < 0.5 ? 2 * k * k * 0.7 + k * 0.3 : k; // slow start, then fast
      const p = this.pos(F, clamp(e, 0, 1), tv); const q = this.pos(F, clamp(e + 0.01, 0, 1), tv2);
      F.m.position.copy(p); F.m.lookAt(q); F.m.rotateX(Math.PI / 2); F.m.userData.flame.scale.setScalar(0.8 + Math.random() * 0.5);
      if (Math.random() < 0.9) g.vfx.burst('smoke', p, 1); if (Math.random() < 0.4) g.vfx.burst('ember', p, 1);
      const left = Math.max(0, Math.ceil(FLIGHT - F.t)); const P = g.player.pos; const near = Math.hypot(P.x - F.c.x, P.z - F.c.z) < NUKE_HURT + 6; const safe = this.safe();
      g.ui.gameChip(`☢️ Mega Nuke · impact in <b class="t${left <= 3 ? ' low' : ''}">${left}</b> · ${safe ? 'you are safe in the bunker!' : near ? 'GET TO A BUNKER!' : 'watch from far away'}`);
      F.beep -= dt; if (F.beep <= 0) { F.beep = 1; if (left <= 5) g.audio.sfx('siren', 0.7); }
      if (F.t >= FLIGHT) { g.scene.remove(F.m); this.flights.splice(i, 1); g.ui.gameChip(null); this.impact(F.c); }
    }
    for (let i = this.clouds.length - 1; i >= 0; i--) if (!this.stepCloud(this.clouds[i], dt)) this.clouds.splice(i, 1);
  }
  safe() { const g = this.g, P = g.player.pos; if (inBunker(g.world, P.x, P.y, P.z)) return true; if (g.homes) for (const s of g.homes.list) { if (s.k !== 'bunker') continue; const b = s.box; if (P.x >= b.x0 && P.x <= b.x1 + 1 && P.z >= b.z0 && P.z <= b.z1 + 1 && P.y < s.fy - 1) return true; } return false; }
  // ---------------------------------------------------------------- the blast
  impact(c) {
    const g = this.g, w = g.world; const { D } = w.K; const at = new THREE.Vector3(c.x, c.y + 1, c.z); const P = g.player.pos; const pd = Math.hypot(P.x - c.x, P.z - c.z);
    // carve the crater into the island (your own changes inside it are replaced by the crater)
    const cols = new Set();
    carveCrater(w, c, null, (x, y, z, b, i) => { w.data[i] = b; if (w.edits.has(i)) w.edits.delete(i); cols.add(x * D + z); });
    let x0 = 1e9, z0 = 1e9, x1 = -1, z1 = -1; for (const col of cols) { const x = Math.floor(col / D), z = col % D; w.recomputeColumn(x, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); g.updateMapPixel && g.updateMapPixel(x, z); } if (g.terrain && x1 >= 0) g.terrain.changed(x0, z0, x1, z1);
    if (w.extras) { w.extras.craters.push(c); }
    // the flash, the fireball, the shockwave and the mushroom cloud
    g.post && g.post.flash && g.post.flash(1); g.audio.sfx('nuke', clamp(1.6 - pd / 160, 0.4, 1.4)); g.shake = Math.max(g.shake || 0, clamp(2.4 - pd / 70, 0.5, 2.2));
    if (g.lights) g.lights.flash(c.x, c.y + 12, c.z, 0xffd890, 30, 220, 2.5);
    this.clouds.push(this.makeCloud(c));
    for (let k = 0; k < 40; k++) g.vfx.burst('rock', tv.set(c.x + rand(-8, 8), c.y + rand(0, 4), c.z + rand(-8, 8)), 2, { color: [0.35, 0.3, 0.26], speed: 3 });
    // everyone nearby is blown away, unless they are in a bunker
    const reach = NUKE_HURT;
    for (const cr of [...g.spawner.list]) { if (cr === g.companion || !cr.wild || cr.busy) continue; if (Math.hypot(cr.pos.x - c.x, cr.pos.z - c.z) < reach) { g.vfx.burst('smoke', cr.center(tv), 6); g.spawner.remove(cr); } }
    if (g.monsters) for (const m of g.monsters.list) if (m.alive && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < reach) m.hurt(999, { from: at, by: 'player' });
    if (g.animals) g.animals.blast(at, reach * 0.6);
    if (g.vehicles) for (const v of [...g.vehicles.list]) if (v !== g.riding && Math.hypot(v.pos.x - c.x, v.pos.z - c.z) < c.R * 1.3) v.damage(25);
    if (pd < reach && g.state === 'play') {
      if (this.safe()) { g.ui.banner('KABOOOOM!', 'The bunker kept you safe. Go and see the crater!', 4200); g.audio.sfx('fanfare'); }
      else { if (g.riding) g.vehicles.dismount(true); g.health.knockOut(); setTimeout(() => g.ui.banner('KABOOM! You were blown away!', 'Next time, hide in a bunker', 3200), 200); }
    } else if (pd < reach * 2.2) { const L = pd || 1; g.player.vel.x += ((P.x - c.x) / L) * 8; g.player.vel.z += ((P.z - c.z) / L) * 8; g.player.vel.y = Math.max(g.player.vel.y, 4); g.ui.banner('KABOOOOM!', 'What a crater!', 3200); }
    else g.ui.toast('KABOOM! A Mega Nuke went off far away', 'bonus');
    if (g.pets) for (const p of g.pets.list) if (p.with && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < reach && !this.safe()) p.goHomeNow && p.goHomeNow();
    g.save && g.save();
  }
  // ---------------------------------------------------------------- the mushroom cloud: a few hundred puffs that rise, billow and fade
  makeCloud(c) {
    const g = this.g; const N = 260; const mat = new THREE.MeshLambertMaterial({ transparent: true, opacity: 1, depthWrite: false, emissive: 0xff7a2a, emissiveIntensity: 1 });
    const mesh = new THREE.InstancedMesh(this.geo, mat, N); mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const puffs = [];
    for (let i = 0; i < N; i++) {
      const kind = i < 70 ? 'stem' : i < 200 ? 'cap' : 'base'; const a = rand(0, Math.PI * 2);
      puffs.push({ kind, a, r: Math.random(), h: Math.random(), s: rand(0.7, 1.3), spin: rand(-0.3, 0.3), born: kind === 'stem' ? rand(0, 1.8) : kind === 'cap' ? rand(0.2, 2.2) : rand(0, 0.6) });
      mesh.setColorAt(i, C_FIRE);
    }
    g.scene.add(mesh);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 1, fog: false })); ball.position.set(c.x, c.y + 2, c.z); g.scene.add(ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, c.y + 0.6, c.z); g.scene.add(ring);
    return { c, mesh, puffs, ball, ring, t: 0, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), sc: new THREE.Vector3(), col: new THREE.Color() };
  }
  stepCloud(K, dt) {
    const g = this.g; K.t += dt; const t = K.t, c = K.c; const life = 34;
    // the fireball and the ground shockwave
    if (K.ball) { const k = t / 2.2; K.ball.scale.setScalar(4 + Math.min(1, t / 0.5) * 14); K.ball.material.opacity = Math.max(0, 1 - k); K.ball.material.color.lerpColors(C_FIRE, C_HOT, Math.min(1, k)); if (k >= 1) { g.scene.remove(K.ball); K.ball.geometry.dispose(); K.ball.material.dispose(); K.ball = null; } }
    if (K.ring) { const k = t / 3; K.ring.scale.setScalar(2 + k * 90); K.ring.material.opacity = Math.max(0, 0.8 * (1 - k)); if (k >= 1) { g.scene.remove(K.ring); K.ring.geometry.dispose(); K.ring.material.dispose(); K.ring = null; } }
    const rise = Math.min(1, t / 9) ** 0.6; const capY = 18 + rise * 44; const capR = 5 + rise * 15; const fade = t > life - 8 ? Math.max(0, (life - t) / 8) : 1;
    const heat = Math.max(0, 1 - t / 7);
    K.mesh.material.opacity = fade; K.mesh.material.emissiveIntensity = heat * 0.9;
    for (let i = 0; i < K.puffs.length; i++) {
      const p = K.puffs[i]; const age = t - p.born; let x = c.x, y = c.y, z = c.z, s = 0;
      if (age > 0) {
        const grow = Math.min(1, age / 1.6); const a = p.a + t * p.spin * 0.2;
        if (p.kind === 'stem') { const yy = p.h * capY * Math.min(1, age / 3); const rr = (2.2 + (1 - p.h) * 3.2 + p.r * 1.6) * (0.6 + rise * 0.5); x += Math.cos(a) * rr * p.r; z += Math.sin(a) * rr * p.r; y += yy; s = (2.4 + (1 - p.h) * 1.6) * p.s * grow; }
        else if (p.kind === 'cap') { const tor = p.h < 0.7; const th = p.r * Math.PI * 2; const minor = capR * 0.42; const R0 = tor ? capR * 0.78 : capR * 0.35 * p.r; x += Math.cos(a) * (R0 + (tor ? Math.cos(th) * minor : 0)); z += Math.sin(a) * (R0 + (tor ? Math.cos(th) * minor : 0)); y += capY + (tor ? Math.sin(th) * minor * 0.8 : minor * 0.7 + p.h * 3); s = (3.8 + capR * 0.2) * p.s * grow; }
        else { const rr = Math.min(1, age / 6) * (14 + p.r * 36); x += Math.cos(a) * rr; z += Math.sin(a) * rr; y += 1.5 + p.h * 3 * (1 - Math.min(1, age / 8) * 0.5); s = (2.6 + p.r * 2) * p.s * grow * (1 - Math.min(1, age / 26) * 0.6); }
        s *= 0.4 + fade * 0.6;
      }
      K.sc.setScalar(Math.max(0.001, s)); K.q.setFromAxisAngle(tv2.set(0, 1, 0), p.a + t * 0.05); K.m4.compose(tv.set(x, y, z), K.q, K.sc); K.mesh.setMatrixAt(i, K.m4);
      // colour: white-hot, then orange, then smoke (the cap glows orange underneath for a while)
      const hot = p.kind === 'cap' ? heat * (0.6 + (1 - p.h) * 0.5) : p.kind === 'stem' ? heat * (1.1 - p.h * 0.6) : heat * 0.4;
      if (hot > 0.66) K.col.lerpColors(C_HOT, C_FIRE, (hot - 0.66) / 0.34); else if (hot > 0.33) K.col.lerpColors(C_RED, C_HOT, (hot - 0.33) / 0.33); else K.col.lerpColors(p.kind === 'base' ? C_DUST : p.h > 0.5 ? C_SMOKE : C_DARK, C_RED, hot / 0.33);
      K.mesh.setColorAt(i, K.col);
    }
    K.mesh.instanceMatrix.needsUpdate = true; if (K.mesh.instanceColor) K.mesh.instanceColor.needsUpdate = true;
    if (t > 0.4 && t < 5 && Math.random() < 0.6) g.vfx.burst('ember', tv.set(c.x + rand(-6, 6), c.y + rand(2, capY), c.z + rand(-6, 6)), 2, { speed: 2 });
    if (t >= life) { g.scene.remove(K.mesh); K.mesh.material.dispose(); K.mesh.dispose && K.mesh.dispose(); return false; }
    return true;
  }
  // a friend launched one
  netStart(d) { if (!d || !d.c) return; this.start(d.c, d.f || [d.c.x, d.c.y + 40, d.c.z]); this.g.ui.toast('A friend launched a Mega Nuke!', 'bonus'); }
  clear() {
    const g = this.g; for (const F of this.flights) g.scene.remove(F.m); this.flights = [];
    for (const K of this.clouds) { g.scene.remove(K.mesh); if (K.ball) g.scene.remove(K.ball); if (K.ring) g.scene.remove(K.ring); } this.clouds = []; g.ui.gameChip(null);
  }
}
