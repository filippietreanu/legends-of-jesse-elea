// The racing car and the motocross bike: what they can do. The driving itself is in war/wheels.js.
import * as THREE from 'three';
import { bikeModel, spinWheels, wheels } from '../war/wheels.js';
import { racerModel, TEAMS } from './cars.js';
import { humanBuilder } from '../player.js';
import { instantiate, makeCreatureMaterial } from '../creatures/voxmodel.js';
import { Shape } from '../drac/kit.js';
import { clamp, damp, shade } from '../util.js';

export const RACER = { clean: true, down: 80, len: 1.5, top: 44, fast: 57, acc: 15, brake: 42, steer: 1.9, slide: 0.045, grip: 36, grav: 22, flip: 2, hop: 0 }, CROSSER = { bike: true, len: 0.62, top: 24, fast: 31, acc: 15, brake: 30, steer: 2.6, slide: 0.05, grip: 30, grav: 17, flip: 6.2, hop: 0 };
const drive = (K) => (v, dt, c) => {
  const R = v.race; if (c) { c.boost = (c.boost || c.up) && (!R || R.turbo > 0.01); if (R) { R.ctl = { fwd: c.fwd, turn: c.turn, boost: c.boost }; R.help(v, c, dt); } c.jump = false; }
  wheels(v, dt, c, K); if (c && v.g.riding === v) v.g.player.flyFov = damp(v.g.player.flyFov || 0, clamp((Math.abs(v.speed) - K.top * 0.45) / (K.fast * 0.55), 0, 1) * (v.g.settings.steady ? 6 : 19), 3, dt);
};
const net = (v) => [v.speed, 0], pose = (M, x, dt) => { if (M.root.userData.w) spinWheels(M.root.userData.w, (x[0] || 0) * dt, 0); };
export const RACERS = {
  racer: { make: racerModel, seat: [0, 0.42, -0.16], camUp: 1.35, cam: 6.4, half: [0.95, 2.3], scale: 1, upd: drive(RACER), follow: true, room: 2, near: 4, hitR: 1.8, net, pose, K: RACER },
  crosser: { make: bikeModel, seat: [0, 0.96, -0.22], camUp: 1.6, cam: 6.2, half: [0.4, 1.0], scale: 1, upd: drive(CROSSER), follow: true, straddle: true, room: 0, near: 3.6, hitR: 1.2, net, pose, K: CROSSER },
};
export const RACE_HELP = { racer: 'W drive · S brake · A/D steer · Shift or Space: TURBO', crosser: 'W drive · S brake · A/D steer · Shift or Space: TURBO · in the air W/S turns you over' }, RACE_TOUCH = { racer: 'Stick up to drive, left and right to steer, down to brake · hold the round button: TURBO', crosser: 'Stick up to drive, left and right to steer · hold the round button: TURBO' };

// somebody on a motocross bike: a racing suit, a helmet with a peak, goggles
const suit = (k) => { const [C, C2, C3] = TEAMS[k % TEAMS.length]; return humanBuilder({ pack: false, style: 'none', capped: true, hair: 0x2a2018, skin: 0xf0c8a4, jacket: C, jacketD: shade(C, 0.78), pants: C2, boot: 0x1d1e24, shirt: C2, scarf: C3, extra: (m) => { const h = m.byName.head; h.box(-5, 17, -5, 4, 24, 3, C); h.box(-4, 25, -4, 3, 25, 2, C); h.box(-5, 23, 4, 4, 24, 6, C2); h.box(-4, 16, 3, 3, 17, 5, C2); h.box(-5, 20, -5, 4, 20, 2, C3); h.box(-4, 19, 4, 3, 21, 4, 0x151820); h.box(-3, 20, 5, 2, 20, 5, 0x58c8ff, 0.2); } }); };
let mat = null; export function rider(k) { mat = mat || makeCreatureMaterial(); const i = instantiate('moto_rider_' + (k % TEAMS.length), suit(k), mat), p = i.parts, g = new THREE.Group(); g.add(i.root); i.root.position.set(0, 0.46, -0.2); p.legL.rotation.set(-1.0, 0, -0.3); p.legR.rotation.set(-1.0, 0, 0.3); p.armL.rotation.set(-1.2, 0, -0.12); p.armR.rotation.set(-1.2, 0, 0.12); p.torso.rotation.x = 0.16; if (p.lids) p.lids.scale.y = 0.001; return g; }
void Shape;
