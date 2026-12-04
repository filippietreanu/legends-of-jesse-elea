import * as THREE from 'three';
import { B, IS_SOLID } from './blocks.js';
import { rand, clamp, wait, easeInOut, anim } from './util.js';
import { SPECIES_BY_ID, makeMon, monStats } from './creatures/species.js';

function berryMesh() { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshLambertMaterial({ color: 0xff3a6a, emissive: 0x801030, flatShading: true })); const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), new THREE.MeshLambertMaterial({ color: 0x3f8f3a })); l.position.y = 0.12; g.add(m, l); g.userData = { core: m }; return g; }
function orbMesh(kind) {
  if (kind === 'berry') return berryMesh();
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 2), new THREE.MeshPhongMaterial({ color: kind === 'prism' ? 0x7a3ad8 : 0x15a0a8, emissive: kind === 'prism' ? 0x5a1aa8 : 0x0a6a70, emissiveIntensity: 0.9, shininess: 120, specular: 0xffffff, flatShading: true }));
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: kind === 'prism' ? new THREE.Color(2.2, 1.4, 3) : new THREE.Color(1.2, 3, 2.8) }));
  const ringMat = new THREE.MeshPhongMaterial({ color: 0xffc94a, emissive: 0x7a5010, shininess: 90, specular: 0xffffff });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 24), ringMat); const r2 = r1.clone(); r2.rotation.y = Math.PI / 2; const r3 = r1.clone(); r3.rotation.x = Math.PI / 2;
  g.add(shell, core, r1, r2, r3); g.userData = { shell, core, rings: [r1, r2, r3] };
  shell.castShadow = true;
  return g;
}

export class Capture {
  constructor(game) { this.g = game; this.orbs = []; this.busy = false; }
  throwOrb(kind, from, dir, opts = {}) {
    const m = orbMesh(kind); m.position.copy(from); this.g.scene.add(m);
    const v = opts.vel ? opts.vel.clone() : dir.clone().multiplyScalar(opts.speed || 21); if (!opts.vel) v.y += opts.lift ?? 3.2;
    const o = { kind, mesh: m, vel: v, life: 12, state: 'fly', bounces: 0, target: opts.target || null, battle: !!opts.battle, spin: new THREE.Vector3(rand(4, 9), rand(4, 9), 0) };
    this.orbs.push(o); this.g.audio?.sfx('throw');
    return o;
  }
  update(dt) {
    const w = this.g.world;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]; const m = o.mesh; o.life -= dt;
      m.userData.core.scale.setScalar(1 + Math.sin(performance.now() * 0.01) * 0.15);
      if (o.state === 'fly') {
        o.vel.y -= 21 * dt; const p = m.position; const np = p.clone().addScaledVector(o.vel, dt);
        m.rotation.x += o.spin.x * dt; m.rotation.y += o.spin.y * dt;
        if (Math.random() < 0.8 && o.kind !== 'berry') this.g.vfx.trail('sparkle', p, { color: o.kind === 'prism' ? [1, 0.6, 1.2] : [0.4, 1.2, 1.1] });
        // creature hit
        let hitC = null;
        for (const c of this.g.spawner.list) {
          if (o.battle) { if (c !== o.target) continue; } else if (!c.wild || c.busy || !c.root.visible) continue;
          const cc = c.center(new THREE.Vector3()); const r = c.radius + 0.25 + (o.battle ? 0.4 : 0);
          if (cc.distanceTo(np) < Math.max(r, c.height * 0.55)) { hitC = c; break; }
        }
        if (hitC) { this.orbs.splice(i, 1); if (o.kind === 'berry') { this.g.scene.remove(m); hitC.feed(); this.g.audio?.sfx('pickup'); this.g.ui.toast(`${hitC.name} loves the Glowberry!`, 'good'); } else this.capture(o, hitC); continue; }
        const b = w.getF(np.x, np.y, np.z);
        if (IS_SOLID[b]) {
          const bx = w.getF(np.x, p.y, p.z), by = w.getF(p.x, np.y, p.z), bz = w.getF(p.x, p.y, np.z);
          if (IS_SOLID[by]) o.vel.y *= -0.38; if (IS_SOLID[bx]) o.vel.x *= -0.4; if (IS_SOLID[bz]) o.vel.z *= -0.4;
          if (!IS_SOLID[bx] && !IS_SOLID[by] && !IS_SOLID[bz]) o.vel.multiplyScalar(-0.3);
          o.vel.x *= 0.6; o.vel.z *= 0.6; o.bounces++; this.g.audio?.sfx('bounce');
          if (o.vel.length() < 1.2 || o.bounces > 5) { if (o.resolveHook) { o.resolveHook(false); o.resolveHook = null; } if (o.kind === 'berry') { const near = this.g.spawner.list.find((c) => c.wild && !c.busy && c.pos.distanceTo(m.position) < 3); if (near) { near.feed(); this.g.ui.toast(`${near.name} found the Glowberry!`, 'good'); } this.g.vfx.burst('hearts', m.position, 3); this.removeOrb(i); continue; } o.state = 'rest'; o.life = 14; }
        } else p.copy(np);
        if (o.life < 0 || p.y < 0) { if (o.resolveHook) { o.resolveHook(false); o.resolveHook = null; } this.removeOrb(i); }
      } else if (o.state === 'rest') {
        m.position.y += Math.sin(performance.now() * 0.004) * 0.002;
        const P = this.g.player.pos; if (m.position.distanceTo(new THREE.Vector3(P.x, P.y + 0.6, P.z)) < 1.6 || o.life < 0) {
          if (o.life >= 0) { this.g.inv.add(o.kind, 1); this.g.ui.toast(`Picked up ${o.kind === 'prism' ? 'Prism Orb' : 'Capture Orb'}`, 'pickup'); this.g.audio?.sfx('pickup'); }
          this.removeOrb(i);
        }
      }
    }
  }
  removeOrb(i) { const o = this.orbs[i]; this.g.scene.remove(o.mesh); this.orbs.splice(i, 1); }
  chance(c, kind, stealth) {
    const sp = c.sp; const team = this.g.team; const avg = team.length ? team.reduce((s, m) => s + m.level, 0) / team.length : 5;
    const hpF = 1 - 0.65 * (c.hp / c.maxHp);
    let p = sp.catchRate * (0.35 + hpF * 1.25) * (kind === 'prism' ? 1.9 : 1) * (stealth ? 1.45 : 1) * (c.calm > 0 ? 1.4 : 1) * (c.dizzyT > 0 ? 1.5 : 1) * (this.g.pets && this.g.pets.calmNear(c.pos) ? 1.12 : 1);
    p *= clamp(1 - (c.level - avg) * 0.035, 0.45, 1.15);
    if (this.g.inv && this.g.inv.count('owl_charm') > 0) p *= 1.3;
    if (sp.legendary && c.hp / c.maxHp > 0.5) p *= 0.5;
    return clamp(p, 0.02, 0.97);
  }
  async capture(o, c) {
    const g = this.g; const m = o.mesh; const stealth = !c.noticed && c.awareness < 0.6 && !o.battle;
    const p = this.chance(c, o.kind, stealth);
    c.busy = true;
    if (stealth) g.ui.toast('Sneak bonus!', 'bonus');
    g.audio?.sfx('absorb');
    const start = c.root.scale.x; const cpos = c.pos.clone(); const orbPos = c.center(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0));
    m.position.copy(orbPos); m.rotation.set(0, 0, 0);
    const u = c.mat.userData.u; u.uFlashColor.value.set(o.kind === 'prism' ? 1.4 : 0.6, o.kind === 'prism' ? 0.8 : 1.6, o.kind === 'prism' ? 1.8 : 1.5);
    const low = orbPos.clone(); low.y -= c.height * 0.4;
    await anim(0.75, (t) => {
      u.uFlash.value = Math.min(2.5, t * 4); const k = easeInOut(t);
      c.root.scale.setScalar(start * (1 - k * 0.97)); c.pos.lerpVectors(cpos, low.clone().lerp(orbPos, k), k);
      g.vfx.burst('capture', orbPos, 2);
    });
    c.setVisible(false); u.uFlash.value = 0;
    g.vfx.burst('success', orbPos, 14, { speed: 0.4 });
    // drop to ground
    const ground = g.world.floorBelow(orbPos.x, orbPos.y, orbPos.z, 14);
    const fy = c.swimmer || ground < 0 ? orbPos.y - 0.4 : Math.min(orbPos.y, ground + 0.17);
    const y0 = orbPos.y;
    await anim(0.45, (k) => { const b = k < 0.7 ? k / 0.7 : 1; const bounce = k >= 0.7 ? Math.sin(((k - 0.7) / 0.3) * Math.PI) * 0.18 : 0; m.position.y = y0 + (fy - y0) * (b * b) + bounce + Math.sin(b * Math.PI) * 0.35; });
    m.position.y = fy; g.audio?.sfx('bounce');
    // shakes
    const shakes = 3; let success = true; const per = Math.pow(p, 1 / shakes);
    await wait(320);
    for (let s = 0; s < shakes; s++) {
      if (Math.random() > per) { success = false; break; }
      g.audio?.sfx('wobble');
      await anim(0.36, (t) => { m.rotation.z = Math.sin(t * Math.PI * 2) * 0.45; m.userData.core.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.6); });
      m.rotation.z = 0; await wait(380);
    }
    if (o.resolveHook) o.resolveHook(success);
    if (success) {
      g.audio?.sfx('captured');
      g.vfx.burst('success', m.position, 60, { speed: 1 });
      g.vfx.burst('sparkle', m.position, 20);
      g.post?.flash(0.35);
      const mon = makeMon(c.sp.id, c.level, { radiant: c.radiant }); mon.hp = Math.max(1, Math.round(monStats(mon).hp * Math.max(0.35, c.hp / c.maxHp)));
      g.onCaptured(mon, c);
      g.spawner.remove(c);
      await wait(450);
      const from = m.position.clone();
      await anim(0.35, (t) => { const P = g.player.pos; m.position.lerpVectors(from, new THREE.Vector3(P.x, P.y + 1.2, P.z), t); m.scale.setScalar(1 - t); });
      g.scene.remove(m);
      return true;
    } else {
      g.audio?.sfx('breakfree');
      g.vfx.burst('fail', m.position, 30); g.post?.flash(0.2);
      g.scene.remove(m);
      c.setVisible(true); c.pos.copy(cpos);
      await anim(0.3, (t) => c.root.scale.setScalar(start * (0.2 + 0.8 * t + Math.sin(t * Math.PI) * 0.15)));
      c.root.scale.setScalar(start); if (!o.battle) c.busy = false;
      g.ui.toast(`${c.name} broke free!`, 'fail');
      if (!o.battle) {
        c.noticed = false; c.notice();
        if (c.sp.temperament === 'bold' || (c.sp.temperament === 'curious' && Math.random() < 0.4)) g.battle?.start(c);
      }
      return false;
    }
  }
}
