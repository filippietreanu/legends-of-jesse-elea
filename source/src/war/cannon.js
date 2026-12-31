// The big cannon. It is a "vehicle" that stays where it is: climb behind it, point at something, and let it roar. You simply look at what you
// want to hit; it works out by itself how high the barrel has to be. And if you like, you can climb in and fire yourself across the island.
import * as THREE from 'three';
import { Shape } from '../drac/kit.js';
import { angleDiff, clamp, damp, rand } from '../util.js';
import { SHOTS, lob } from './guns.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
const IRON = 0x2c2f38, IRON2 = 0x3d424e, BRASS = 0xc8963c, WOOD = 0x6e4526, WOOD2 = 0x54331b, BAND = 0x4a505e;
const PIV = [0, 0.92, 0.12], LONG = 1.86;
// ---- what it looks like: a bronze-ringed iron barrel on a stepped oak carriage with four wheels
export function cannonModel(mat) {
  const root = new THREE.Group(), body = new THREE.Group(), barrel = new THREE.Group(); root.add(body); body.add(barrel); barrel.position.set(...PIV); const S = new Shape();
  for (const s of [-1, 1]) { const x0 = s > 0 ? 0.3 : -0.48, x1 = x0 + 0.18; [[-1.15, -0.7, 0.62], [-0.7, -0.2, 0.8], [-0.2, 0.72, 1.0]].forEach(([a, b, h]) => S.box(x0, 0.26, a, x1, h, b, WOOD)); S.box(x0 - 0.012, 0.3, -1.05, x1 + 0.012, 0.38, 0.68, BAND); S.box(x0 - 0.014, 0.86, -0.02, x1 + 0.014, 1.03, 0.3, BAND); for (const z of [-0.95, -0.45, 0.55]) S.ball(s > 0 ? x1 + 0.01 : x0 - 0.01, 0.5, z, 0.045, BRASS, 0, 1, 6); }
  S.box(-0.32, 0.3, -1.05, 0.32, 0.46, -0.82, WOOD2); S.box(-0.32, 0.3, 0.42, 0.32, 0.5, 0.68, WOOD2); S.beam([0, 0.56, -1.0], [0, 0.66, -0.3], 0.24, 0.12, WOOD2);
  const W = new Shape(); for (const z of [-0.85, 0.5]) { S.beam([-0.62, 0.26, z], [0.62, 0.26, z], 0.13, 0.13, BAND); } root.userData.wheels = []; for (const s of [-1, 1]) for (const z of [-0.85, 0.5]) { const g = new THREE.Group(), T = new Shape(); T.ring([0, 0, 0], 0.235, 0.05, 0.13, BAND, { axis: 'x', n: 16 }); for (const e of [-0.05, 0.05]) { T.disc([e, 0, 0], 0.22, e > 0 ? WOOD : WOOD2, { axis: 'x', n: 14, flip: e < 0 }); } T.ball(0, 0, 0, 0.09, BRASS, 0, 1, 8); for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI; for (const e of [-0.062, 0.062]) T.beam([e, Math.cos(a) * 0.2, Math.sin(a) * 0.2], [e, -Math.cos(a) * 0.2, -Math.sin(a) * 0.2], 0.012, 0.035, WOOD2); } g.add(T.mesh(mat)); g.position.set(s * 0.6, 0.26, z); body.add(g); root.userData.wheels.push(g); } void W;
  body.add(S.mesh(mat));
  const B = new Shape(), L = [], R = []; for (const [z, r] of [[-1.02, 0.12], [-0.98, 0.26], [-0.9, 0.335], [-0.5, 0.33], [0.1, 0.29], [0.7, 0.255], [1.3, 0.225], [1.56, 0.22], [1.66, 0.29], [1.8, 0.29], [1.86, 0.25]]) { L.push([0, 0, z]); R.push(r); } B.tube(L, (k) => R[Math.round(k * (L.length - 1))], IRON, { sides: 16 }); B.disc([0, 0, 1.862], 0.25, IRON2, { axis: 'z', n: 16 }); B.disc([0, 0, 1.868], 0.15, 0x08080a, { axis: 'z', n: 14 }); B.ball(0, 0, -1.12, 0.12, BRASS, 0, 1, 10); B.disc([0, 0, -1.0], 0.2, IRON2, { axis: 'z', n: 14, flip: true });
  for (const [z, r] of [[-0.86, 0.345], [-0.44, 0.34], [0.24, 0.295], [0.98, 0.255], [1.5, 0.24]]) B.ring([0, 0, z], r + 0.012, 0.055, 0.075, BRASS, { axis: 'z', n: 16 }); B.beam([-0.5, 0, 0], [0.5, 0, 0], 0.13, 0.13, IRON2); B.box(-0.03, 0.31, -0.78, 0.03, 0.37, -0.62, BRASS);
  // a golden bat on top of the barrel
  const bat = [[0, -0.12], [0.04, -0.03], [0.1, -0.07], [0.2, 0.02], [0.24, 0.13], [0.12, 0.08], [0.05, 0.12], [0.03, 0.06], [-0.03, 0.06], [-0.05, 0.12], [-0.12, 0.08], [-0.24, 0.13], [-0.2, 0.02], [-0.1, -0.07], [-0.04, -0.03]]; for (let i = 0; i < bat.length; i++) { const a = bat[i], b = bat[(i + 1) % bat.length], y = (x) => Math.sqrt(Math.max(0, 0.338 * 0.338 - x * x)); B.tri([0, y(0), -0.12], [b[0], y(b[0]), -0.12 + b[1]], [a[0], y(a[0]), -0.12 + a[1]], 0xe8b94a, 0.12); }
  for (const z of [-0.3, 0.15]) for (const s of [-1, 1]) B.tube([[s * 0.07, 0.31, z - 0.09], [s * 0.09, 0.4, z], [s * 0.07, 0.31, z + 0.09]], 0.018, BRASS, { sides: 5 }); barrel.add(B.mesh(mat, { brown: 6 })); const mesh = barrel.children[0]; return { root, parts: { barrel, body }, mesh };
}
// a heap of cannonballs and two barrels of powder, to stand next to it
export function ballPile(mat) { const S = new Shape(), r = 0.17; for (const [n, y] of [[3, 0], [2, 1], [1, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.ball((i - (n - 1) / 2) * r * 2, r + y * r * 1.42, (j - (n - 1) / 2) * r * 2, r, IRON, 0, 1, 8); for (const [x, z] of [[0.9, -0.2], [1.15, 0.4]]) { S.tube([[x, 0, z], [x, 0.18, z], [x, 0.36, z], [x, 0.54, z], [x, 0.72, z]], (k) => 0.24 + Math.sin(k * Math.PI) * 0.06, WOOD, { sides: 12 }); S.disc([x, 0.72, z], 0.23, WOOD2, { n: 12 }); for (const y of [0.12, 0.6]) S.ring([x, y, z], 0.272, 0.02, 0.05, BAND, { n: 14 }); } S.beam([0.9, 0.73, -0.2], [0.9, 0.79, -0.2], 0.05, 0.05, 0xd8453a); const m = S.mesh(mat); return m; }

// ---------------------------------------------------------------- how it works
export const AMMO = [{ k: 'ball', name: 'Cannonball', icon: 'cball' }, { k: 'fireball', name: 'Fire ball', icon: 'fire' }, { k: 'swarm', name: 'Bat swarm', icon: 'cluster' }];
const SPEED = 56;
function updCannon(v, dt, c) {
  const g = v.g, P = g.player, B = v.parts; v.kick = damp(v.kick || 0, 0, 4.5, dt); if (v.cool > 0) v.cool -= dt; v.onGround = true; v.speed = 0; v.vel.set(0, 0, 0); v.pitch = v.roll = 0; v.spin = 0; v.fuel = 100;
  if (c) {
    if (v.base === undefined) v.base = v.h; const arc = v.arc || 9; let off = angleDiff(v.base, c.yaw); if (Math.abs(off) > arc) { off = clamp(off, -arc, arc); P.yaw = v.base + off + Math.PI; } v.h += angleDiff(v.h, v.base + off) * Math.min(1, dt * 7);
    const kind = AMMO[v.am || 0].k === 'swarm' ? 'ball' : AMMO[v.am || 0].k, G = SHOTS[kind].grav, A = g.guns.aim(270, { near: 6.5, not: v }); v.root.updateMatrixWorld(); const piv = v.root.localToWorld(tv.set(...PIV)).clone(), dx = A.point.x - piv.x, dz = A.point.z - piv.z, d = Math.hypot(dx, dz); let el = A.hit ? lob(d, A.point.y - piv.y, SPEED, G) : clamp(P.pitch + 0.2, -0.2, 1.1); el = clamp(el, -0.36, 1.2); v.el = damp(v.el || 0, el, 10, dt); const ye = A.hit && d > 3 && Math.abs(angleDiff(v.h, Math.atan2(dx, dz))) < 0.25 ? Math.atan2(dx, dz) : v.h; v.yw = ye;
    v.dir = (v.dir || new THREE.Vector3()).set(Math.sin(ye) * Math.cos(v.el), Math.sin(v.el), Math.cos(ye) * Math.cos(v.el)); v.muz = (v.muz || new THREE.Vector3()).copy(piv).addScaledVector(v.dir, LONG + 0.2); if (P.camMode === 'third' || true) g.guns.arc(v.muz, tv2.copy(v.dir).multiplyScalar(SPEED), G, SHOTS[kind].r);
    if (v.fuse > 0) { v.fuse -= dt; const q = v.parts.barrel.localToWorld(tv.set(0, 0.42, -0.7)); g.vfx.burst('spark', q, 3, { speed: 0.4 }); if (v.fuse <= 0) shoot(v); }
  }
  B.barrel.rotation.x = -(v.el || 0); B.barrel.position.z = PIV[2] - v.kick * 0.5; B.body.position.z = -v.kick * 0.42; B.body.rotation.x = -v.kick * 0.05; for (const w of v.root.userData.wheels || []) w.rotation.x = -v.kick * 1.6;
}
function shoot(v) {
  const g = v.g, kind = AMMO[v.am || 0].k; v.kick = 1; v.cool = v.cool0 = 1.35; const D = v.dir, M = v.muz; if (kind === 'swarm') { const s = g.guns.fire('ball', M, tv2.copy(D).multiplyScalar(SPEED), { r: 2.6, dmg: 24 }); s.split = 0.42; } else g.guns.fire(kind, M, tv2.copy(D).multiplyScalar(SPEED)); boom(v); v.shots = (v.shots || 0) + 1; if (g.quests) g.quests.add('cannon', 1);
}
function boom(v) { const g = v.g; g.guns.muzzle(v.muz, v.dir, 1.5); g.audio.sfx('cannon'); g.shake = Math.max(g.shake || 0, 0.75); if (g.buzz) g.buzz(70); for (let i = 0; i < 6; i++) g.war.blobs.add(v.pos.x + rand(-0.8, 0.8), v.pos.y + 0.2, v.pos.z + rand(-0.8, 0.8), rand(-2, 2), 0.4, rand(-2, 2), rand(0.7, 1.3), 0.2, rand(0.5, 0.9), 0, [0.6, 0.55, 0.48], { drag: 3 }); }
// T: what you press. a: fire, bh: zoom (held), c: climb in
export function useCannon(v, dt, T) {
  const g = v.g, P = g.player; if (T.a && !(v.cool > 0) && !(v.fuse > 0) && v.dir) { v.fuse = 0.17; g.audio.sfx('fizz'); } const z = T.bh ? 1 : 0; P.flyFov = damp(P.flyFov || 0, z ? -44 : 0, 9, dt); P.flyDist = damp(P.flyDist || 0, z ? -4.2 : 0, 9, dt); g.ui.breakbar(v.cool > 0 ? 1 - v.cool / v.cool0 : 0); if (T.c && !(v.cool > 0) && v.dir) launch(v);
}
// three, two, one: you are the cannonball
function launch(v) {
  const g = v.g, P = g.player, D = v.dir.clone(), M = v.muz.clone(); v.kick = 1; v.cool = v.cool0 = 1.6; const up = Math.max(0.34, D.y), f = Math.sqrt(1 - up * up) / (Math.hypot(D.x, D.z) || 1); boom(v); g.vehicles.dismount(true); P.pos.set(M.x + D.x * 0.5, M.y + 0.3, M.z + D.z * 0.5); P.vel.set(D.x * f * 47, up * 47, D.z * f * 47); P.onGround = false; P.shotT = 6; P.camInit = false; g.audio.sfx('whee', 1.4); g.audio.sfx('whoosh', 1.2); if (g.chute) g.chute.thrown(); g.ui.trickName('You are the cannonball!'); if (g.quests) g.quests.add('trick', 1); g.flown = { x: M.x, z: M.z };
}
export const CANNON = { make: cannonModel, seat: [0.98, 0.5, -1.2], camAt: [0, 1.75, -0.3], cam: 5.6, half: [0.7, 1.3], scale: 1, upd: updCannon, use: useCannon, ammo: AMMO, stand: true, still: true, quiet: true, room: 0, near: 3.6, hitR: 1.2, net: (v) => [v.el || 0, v.kick || 0], pose: (M, x) => { M.parts.barrel.rotation.x = -x[0]; M.parts.barrel.position.z = PIV[2] - x[1] * 0.5; } };
