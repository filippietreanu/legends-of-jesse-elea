// Toys you craft in Bag → Crafting → Toys & Treats:
//  - a Bubble Wand that blows a stream of shiny bubbles (your pets love chasing them),
//  - Confetti Poppers for a burst of rainbow confetti,
//  - a Squeaky Ball: throw it and Hera runs off to fetch it back to you.
import * as THREE from 'three';
import { B, IS_SOLID } from './blocks.js';
import { rand, randInt } from './util.js';
import { itemIcon } from './textures.js';

const tv = new THREE.Vector3();
export const TOYS = new Set(['bubble_wand', 'confetti', 'ball']);
const FETCH_LINES = ['Hera brings the ball back and drops it at your feet. Good girl!', 'Hera zooms back with the ball, tail wagging like mad!', 'Squeak squeak! Hera brings the ball back. Again! Again!', 'Hera trots back proudly with the ball. What a clever dog!'];

export class Toys {
  constructor(g) { this.g = g; this.ball = null; this.wandT = 0; this.plays = 0; this.fetches = 0; }
  use(k) {
    if (k === 'bubble_wand') this.bubbles();
    else if (k === 'confetti') this.confetti();
    else if (k === 'ball') this.throwBall();
  }
  // which way you are looking, flat along the ground
  dir() { const d = this.g.camera.getWorldDirection(new THREE.Vector3()); d.y = 0; if (d.lengthSq() < 1e-4) d.set(0, 0, 1); return d.normalize(); }
  bubbles() {
    const g = this.g; if (this.wandT > 0) return; this.wandT = 0.4;
    const P = g.player.pos, d = this.dir(); const x = P.x + d.x * 0.8, y = P.y + 1.45, z = P.z + d.z * 0.8;
    for (let i = 0; i < 16; i++) { const s = rand(0.8, 3.4); g.vfx.bubble(x + rand(-0.2, 0.2), y + rand(-0.2, 0.2), z + rand(-0.2, 0.2), d.x * s + rand(-0.7, 0.7), rand(0.2, 1.2), d.z * s + rand(-0.7, 0.7)); }
    g.audio.sfx('bubbles'); g.player.heldSwing = 1;
    // pets (and your buddy) love chasing bubbles
    let n = 0; if (g.pets) for (const p of g.pets.list) if (p.with && p.root.visible && p.pos.distanceTo(P) < 12) { p.happyT = 2.5; n++; }
    this.plays++; if (n && this.plays % 5 === 1) { const p = g.pets.list.find((q) => q.with && q.root.visible); g.ui.toast(p && p.isDog ? 'Hera snaps at the bubbles! Pop, pop, pop!' : p ? `${p.name} chases the bubbles round and round!` : 'Shiny bubbles!', 'good'); }
  }
  confetti() {
    const g = this.g; if (!g.inv.take('confetti')) return;
    const P = g.player.pos, d = this.dir(); g.vfx.burst('confetti', tv.set(P.x + d.x * 0.7, P.y + 1.6, P.z + d.z * 0.7), 90, { dir: [d.x, d.z] });
    g.audio.sfx('pop'); g.player.heldSwing = 1;
    if (g.pets) for (const p of g.pets.list) if (p.with && p.root.visible && p.pos.distanceTo(P) < 12) p.happyT = 3;
    // everyone nearby joins in the party
    const R = g.rangers; if (R) for (const r of R.list) if (r.dist !== undefined && r.dist < 10) r.waveT = 2.2;
    g.ui.toast(['Pop! Hooray!', 'Confetti everywhere! Party time!', 'Ta-daaa!'][randInt(0, 2)], 'good', itemIcon('confetti'));
  }
  // ---------------------------------------------------------------- the squeaky ball and Hera playing fetch
  throwBall() {
    const g = this.g, H = g.pets && g.pets.hera;
    if (this.ball) { g.ui.toast(this.ball.state === 'carry' ? 'Hera is bringing the ball back!' : 'Hera is still fetching the ball!', ''); return; }
    if (!H || !H.with || !H.root.visible) { g.ui.toast('Hera isn\'t here to play fetch! Bring her with you from the Bag → Pets tab.', 'fail'); return; }
    if (H.injured) { g.ui.toast('Hera is hurt. Give her a Restore Potion first, then she can play fetch!', 'fail', itemIcon('restore_potion')); return; }
    const cam = g.camera.getWorldDirection(new THREE.Vector3()); const from = g.handFrom ? g.handFrom() : g.player.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const vel = cam.clone().multiplyScalar(13); vel.y = Math.max(vel.y + 4, 3);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshLambertMaterial({ color: 0xff3a5a, emissive: 0x401018 }));
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 18), new THREE.MeshLambertMaterial({ color: 0xffd24a, emissive: 0x403010 })); mesh.add(band);
    mesh.position.copy(from); g.scene.add(mesh);
    this.ball = { pos: mesh.position, vel, mesh, state: 'fly', t: 0, still: 0, dog: H };
    g.audio.sfx('throw'); g.player.heldSwing = 1; H.happyT = 1.5; g.audio.sfx('bark', 1.15);
  }
  solid(x, y, z) { const q = this.g.world.get(Math.floor(x), Math.floor(y), Math.floor(z)); return IS_SOLID[q] && q !== B.WATER; }
  // Hera picks the ball up in her mouth
  grab(dog) { const b = this.ball; if (!b || b.state === 'carry') return; b.state = 'carry'; b.dog = dog; this.g.audio.sfx('bark', 1.2); this.g.audio.sfx('pickup', 1.3); dog.happyT = 2; }
  // …and drops it at your feet
  drop(dog) {
    const g = this.g, b = this.ball; if (!b) return; this.remove();
    dog.happyT = 3.2; g.vfx.burst('hearts', tv.set(dog.pos.x, dog.pos.y + dog.height + 0.3, dog.pos.z), 10); g.audio.sfx('bark', 1.1);
    this.fetches++; g.ui.toast(FETCH_LINES[randInt(0, FETCH_LINES.length - 1)], 'good'); g.quests && g.quests.add('fetch', 1);
    // every few fetches she finds something on the way back
    if (this.fetches % 4 === 0) { const k = Math.random() < 0.6 ? 'berry' : 'stick'; g.inv.add(k, 1); g.ui.toast(`Hera brought you a ${k === 'berry' ? 'Glowberry' : 'Stick'} too!`, 'bonus', itemIcon(k)); }
  }
  remove() { const b = this.ball; if (!b) return; this.ball = null; this.g.scene.remove(b.mesh); b.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  update(dt) {
    if (this.wandT > 0) this.wandT -= dt;
    const g = this.g, b = this.ball; if (!b) return; b.t += dt;
    const H = b.dog;
    if (!H || !H.with || H.injured || !g.pets) { this.remove(); return; }
    if (b.state === 'carry') { const s = Math.sin(H.yaw), c = Math.cos(H.yaw); b.mesh.position.set(H.pos.x + s * 0.62, H.pos.y + H.height * 0.62, H.pos.z + c * 0.62); b.mesh.rotation.set(0, H.yaw, 0); if (b.t > 40) this.drop(H); return; }
    // flying, bouncing and rolling
    const v = b.vel, p = b.pos, r = 0.17; const wet = g.world.get(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) === B.WATER;
    v.y -= (wet ? -6 : 20) * dt; if (wet) { v.multiplyScalar(Math.exp(-2.5 * dt)); }
    const nx = p.x + v.x * dt, nz = p.z + v.z * dt, ny = p.y + v.y * dt;
    if (this.solid(nx, p.y, p.z)) v.x *= -0.45; else p.x = nx;
    if (this.solid(p.x, p.y, nz)) v.z *= -0.45; else p.z = nz;
    if (v.y < 0 && this.solid(p.x, ny - r, p.z)) {
      p.y = Math.floor(ny - r) + 1 + r; if (v.y < -3) { v.y *= -0.5; g.audio.sfx('boing', 1.6); } else v.y = 0;
      v.x *= Math.exp(-3 * dt) * 0.92; v.z *= Math.exp(-3 * dt) * 0.92;
    } else if (v.y > 0 && this.solid(p.x, ny + r, p.z)) v.y = 0; else p.y = ny;
    b.mesh.rotation.x += v.z * dt * 4; b.mesh.rotation.z -= v.x * dt * 4;
    if (Math.hypot(v.x, v.z) < 0.4 && Math.abs(v.y) < 0.5) b.still += dt; else b.still = 0;
    if (b.still > 0.2) b.state = 'rest';
    // stuck somewhere Hera can't get to: it rolls back to you
    if (b.t > 16 || p.y < 1) { this.remove(); g.ui.toast('The ball got stuck somewhere… you fetched it yourself!', ''); }
  }
  clear() { this.remove(); this.wandT = 0; }
}
