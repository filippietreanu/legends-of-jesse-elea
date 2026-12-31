// Vehicles to craft and ride: a Hover Kart (floats over land, water and even lava), a Helicopter, a Sky Plane,
// and on the water a Speed Boat and a Jet Ski.
// Place one with right-click, press E to hop in or out, and G to pack it back into your bag.
import { ELEPHANT } from './war/elephant.js';
import { BOMBARD } from './war/bombard.js';
import * as THREE from 'three';
import { instantiate, makeCreatureMaterial } from './creatures/voxmodel.js';
import { B, IS_SOLID, ITEMS, isLeaves, DURABILITY } from './blocks.js';
import { input, down, hit } from './input.js';
import { angleDiff, clamp, damp, rand } from './util.js';
import { W, D, H, SEA } from './world.js';
import { FLIERS, FLY_HELP, FLY_HELP_TOUCH } from './drac/fliers.js';
import { CANNON } from './war/cannon.js';
import { TANK } from './war/tank.js';
import { FIGHTER } from './air/fighter.js';
import { SHIP_DEF } from './ships/ship.js';
import { TRAIN_DEF } from './rail/def.js';
import { WHEELS } from './war/wheels.js';
import { RACERS, RACE_HELP, RACE_TOUCH } from './race/ride.js';
import { GLIDER } from './war/glider.js';
import { CATAPULT_DEF } from './war/catapult.js';

const tv = new THREE.Vector3(), tv2 = new THREE.Vector3();
function kart(m) {
  const b = m.part('body', { pivot: [0, 4, 0] });
  b.box(-8, 3, -12, 7, 5, 11, 0xe8403a); b.box(-7, 6, -11, 6, 6, 10, 0xe8403a);
  b.paint((x, y, z) => (y === 6 && (x === -1 || x === 0) ? 0xffffff : (y === 3 ? 0xa82a24 : null)));
  b.box(-8, 3, 12, 7, 5, 13, 0x2a2a30); b.box(-6, 5, 12, 5, 5, 13, 0xffd24a, 0.6);
  b.box(-5, 7, -8, 4, 8, -1, 0x2a2a34); b.box(-5, 9, -9, 4, 14, -8, 0x2a2a34); b.box(-4, 13, -9, 3, 13, -9, 0x4ff0d8, 0.5);
  b.box(-1, 7, 4, 0, 9, 5, 0x3a3a40); b.box(-3, 10, 4, 2, 10, 5, 0x22222a); b.box(-3, 9, 4, -3, 11, 5, 0x22222a); b.box(2, 9, 4, 2, 11, 5, 0x22222a);
  for (const [x, z] of [[-9, -10], [6, -10], [-9, 6], [6, 6]]) { b.box(x, 1, z, x + 2, 3, z + 4, 0x3a3a42); b.box(x, 0, z, x + 2, 0, z + 4, 0x6affe8, 0.95); }
  b.box(-6, 4, -14, -3, 7, -13, 0x3a3a42); b.box(2, 4, -14, 5, 7, -13, 0x3a3a42); b.box(-5, 5, -15, -4, 6, -15, 0xff9a30, 1); b.box(3, 5, -15, 4, 6, -15, 0xff9a30, 1);
  b.box(-8, 6, -12, -7, 9, -12, 0xe8403a); b.box(6, 6, -12, 7, 9, -12, 0xe8403a); b.box(-8, 10, -12, 7, 10, -11, 0xe8403a);
}
function heli(m) {
  const b = m.part('body', { pivot: [0, 8, 0] });
  b.ell(0, 9.5, 2, 6.5, 6.5, 9.5, 0xffc83a);
  b.paint((x, y, z) => (z >= 4 && y >= 10 ? [0x9ad8ff, 0.12] : y <= 4 ? 0xe0a020 : null));
  b.carve((x, y, z) => y >= 9 && y <= 14 && x >= -4 && x <= 3 && z >= -3 && z <= 4 && !(x === -4 || x === 3 || z === -3));
  b.box(-4, 8, -3, 3, 8, 4, 0x3a3a44); b.box(-3, 9, -6, 2, 12, -4, 0x3a3a44);
  b.box(-1, 9, -22, 0, 12, -7, 0xffc83a); b.box(-1, 13, -23, 0, 18, -20, 0xffc83a); b.box(-1, 10, -21, 0, 10, -19, 0xe03a3a);
  b.box(-6, 0, -5, -5, 0, 9, 0x3a3a42); b.box(4, 0, -5, 5, 0, 9, 0x3a3a42); for (const z of [-2, 6]) { b.box(-5, 1, z, -5, 3, z, 0x3a3a42); b.box(4, 1, z, 4, 3, z, 0x3a3a42); }
  b.box(-1, 16, -1, 0, 17, 0, 0x2a2a30); b.set(-7, 9, 8, 0xff3a3a, 0.9).set(6, 9, 8, 0x3aff6a, 0.9);
  const r = m.part('rotor', { parent: 'body', pivot: [-0.5, 18, -0.5] }); r.box(-23, 18, -1, 22, 18, 0, 0x2a2a30); r.box(-1, 18, -23, 0, 18, 22, 0x2a2a30); r.box(-2, 18, -2, 1, 19, 1, 0x4a4a52);
  const t = m.part('trotor', { parent: 'body', pivot: [1, 15.5, -21.5] }); t.box(1, 12, -22, 1, 19, -21, 0x2a2a30); t.box(1, 15, -25, 1, 16, -18, 0x2a2a30);
}
function plane(m) {
  const b = m.part('body', { pivot: [0, 6, 0] });
  b.box(-3, 3, -20, 2, 9, 16, 0xf4f4f6); b.paint((x, y, z) => (y === 6 ? 0x2a6ad8 : y === 3 ? 0xd8d8de : null));
  b.box(-2, 4, 17, 1, 8, 18, 0xe8302a); b.box(-1, 5, 19, 0, 7, 19, 0x2a2a30);
  b.box(-36, 6, -2, 35, 7, 6, 0xf4f4f6); b.paint((x, y, z) => (Math.abs(x + 0.5) > 31 && y >= 6 && y <= 7 && z >= -2 && z <= 6 ? 0xe8302a : null));
  b.set(-36, 7, 2, 0xff3a3a, 0.9).set(35, 7, 2, 0x3aff6a, 0.9);
  b.box(-12, 8, -20, 11, 8, -16, 0xf4f4f6); b.box(-1, 9, -21, 0, 16, -17, 0xe8302a);
  b.carve((x, y, z) => y >= 8 && y <= 9 && x >= -2 && x <= 1 && z >= 1 && z <= 8);
  b.box(-2, 7, 1, 1, 7, 8, 0x3a3a44); b.box(-3, 10, 7, 2, 12, 9, 0x9ad8ff, 0.12);
  for (const [x, z] of [[-6, 8], [5, 8]]) { b.box(x, 0, z, x, 2, z + 1, 0x2a2a30); b.box(x, 3, z, x, 5, z, 0x8a8a90); }
  b.box(-1, 1, -17, 0, 2, -16, 0x2a2a30);
  const p = m.part('prop', { parent: 'body', pivot: [-0.5, 6.5, 20.5] }); p.box(-1, -1, 20, 0, 14, 20, 0x3a3a40); p.box(-8, 6, 20, 7, 7, 20, 0x3a3a40); p.box(-1, 6, 21, 0, 7, 21, 0xe8302a);
}
// a speed boat: white hull with a red waterline stripe and navy bottom, a windscreen, two seats up front, a bench at the
// back, chrome rails and a big outboard motor with a spinning propeller
function speedboat(m) {
  const b = m.part('body', { pivot: [0, 3, 0] });
  const white = 0xf6f6fa, navy = 0x23325e, red = 0xe8303a, teak = 0xb07a48, teakD = 0x9a6638, blue = 0x2a6ad8;
  const hw = (z) => (z <= 6 ? 7 : Math.max(0.6, 7 - (z - 6) * 0.5));
  for (let z = -20; z <= 19; z++) {
    const w0 = hw(z);
    for (let y = 0; y <= 6; y++) {
      if (z > 6 && y < Math.floor((z - 6) * 0.35)) continue;
      const w = w0 * (0.5 + 0.5 * Math.min(1, y / 4));
      for (let x = -Math.ceil(w); x < Math.ceil(w); x++) { if (Math.abs(x + 0.5) > w + 0.15) continue; b.set(x, y, z, y <= 1 ? navy : y === 2 ? red : y === 4 && z < 14 ? blue : white); }
    }
  }
  // the open cockpit with a teak floor, and a covered foredeck
  b.carve((x, y, z) => y >= 3 && z >= -17 && z <= 5 && Math.abs(x + 0.5) <= 5.6);
  for (let z = -17; z <= 5; z++) for (let x = -6; x <= 5; x++) if (Math.abs(x + 0.5) <= 5.6) b.set(x, 2, z, (x + z) % 3 === 0 ? teakD : teak);
  for (let z = 7; z <= 18; z++) for (let x = -7; x <= 6; x++) if (b.has(x, 6, z) && !b.has(x, 7, z)) b.set(x, 6, z, x === -1 || x === 0 ? 0xe8e8ee : white);
  // windscreen and the wheel
  for (let x = -6; x <= 5; x++) for (let y = 7; y <= 9; y++) { const edge = x === -6 || x === 5 || y === 9; b.set(x, y, 5 - (y - 7 > 1 ? 1 : 0), edge ? 0x3a3a44 : 0x9ad8ff, edge ? 0 : 0.12); }
  b.box(-4, 4, 3, -2, 5, 4, 0x2a2a30); b.set(-3, 6, 3, 0x2a2a30).set(-4, 7, 3, 0x2a2a30).set(-2, 7, 3, 0x2a2a30).set(-3, 8, 3, 0x2a2a30);
  // seats: two up front and a bench across the back, white with blue piping
  for (const x0 of [-5, 1]) { b.box(x0, 3, -2, x0 + 3, 4, 1, 0xffffff); b.box(x0, 5, -3, x0 + 3, 7, -2, 0xffffff); b.box(x0, 4, -3, x0 + 3, 4, 1, blue); }
  b.box(-5, 3, -16, 4, 4, -13, 0xffffff); b.box(-5, 5, -17, 4, 6, -16, 0xffffff); b.box(-5, 4, -16, 4, 4, -16, blue);
  // chrome rails along the sides and bow lights (red on the left, green on the right)
  for (let z = -16; z <= 15; z++) { const w = hw(z); b.set(-Math.ceil(w), 7, z, 0xd8dce4, 0.15); b.set(Math.ceil(w) - 1, 7, z, 0xd8dce4, 0.15); }
  b.carve((x, y, z) => y === 7 && z >= -12 && z <= 2 && Math.abs(x + 0.5) > 6);
  b.set(-2, 7, 16, 0xff3a3a, 0.9).set(1, 7, 16, 0x3aff6a, 0.9);
  // the outboard motor, with a stripe on the cowl
  b.box(-2, 3, -23, 1, 10, -21, 0x2e2e36); b.box(-2, 8, -24, 1, 10, -23, 0x3a3a44); b.box(-2, 9, -24, 1, 9, -21, 0xffd24a, 0.2); b.box(-1, -1, -23, 0, 2, -22, 0x2e2e36);
  const p = m.part('prop', { parent: 'body', pivot: [-0.5, -0.5, -23.5] }); p.box(-1, -2, -24, 0, 1, -24, 0xb8bcc8); p.box(-3, -1, -24, 2, 0, -24, 0xb8bcc8);
}
// a jet ski: a sunny yellow body with a teal stripe, a black saddle, handlebars and a little windscreen
function jetski(m) {
  const b = m.part('body', { pivot: [0, 3, 0] });
  const yel = 0xffd024, teal = 0x18b8c8, dark = 0x26262e;
  for (let z = -14; z <= 13; z++) {
    const w = z <= 4 ? 4.5 : Math.max(0.6, 4.5 - (z - 4) * 0.45);
    for (let y = 0; y <= 5; y++) { if (z > 6 && y < Math.floor((z - 6) * 0.4)) continue; const ww = w * (0.55 + 0.45 * Math.min(1, y / 3)); for (let x = -5; x <= 4; x++) if (Math.abs(x + 0.5) <= ww + 0.1) b.set(x, y, z, y <= 1 ? dark : y === 2 ? teal : yel); }
  }
  b.box(-2, 6, -9, 1, 7, 2, dark); b.box(-2, 8, -8, 1, 8, 0, dark); b.paint((x, y, z) => (y === 8 && (x === -1 || x === 0) ? 0x4a4a54 : null));
  for (let z = 3; z <= 9; z++) { const top = 6 + Math.max(0, Math.min(3, 9 - z)); for (let y = 6; y <= top; y++) for (let x = -3; x <= 2; x++) b.set(x, y, z, y === top ? teal : yel); }
  b.box(-1, 7, 5, 0, 10, 6, dark); b.box(-5, 11, 5, 4, 11, 5, dark); b.box(-6, 11, 5, -6, 11, 5, 0xff5a3a); b.box(5, 11, 5, 5, 11, 5, 0xff5a3a);
  b.box(-2, 10, 8, 1, 11, 8, 0x9ad8ff, 0.12);
  b.box(-3, 4, -14, 2, 5, -11, dark); b.box(-1, 1, -15, 0, 2, -15, 0x4a4a54); b.set(-3, 5, 12, 0xff3a3a, 0.8).set(2, 5, 12, 0x3aff6a, 0.8);
}
export const VDEF = {
  kart: { build: kart, seat: [0, 0.62, -0.33], cam: 6.2, half: [0.6, 0.7], scale: 1 },
  heli: { build: heli, seat: [0, 0.62, 0.02], cam: 9.5, half: [0.95, 1.55], scale: 1.7 },
  plane: { build: plane, seat: [0, 0.6, 0.32], cam: 11.5, half: [0.6, 2.0], scale: 1.4 },
  boat: { build: speedboat, seat: [-0.2, 0.42, -0.04], cam: 8.6, half: [0.62, 1.72], scale: 1.25, draft: 0.24, water: true },
  jetski: { build: jetski, seat: [-0.04, 0.66, -0.25], cam: 6.6, half: [0.34, 1.0], scale: 1.05, draft: 0.14, water: true },
};
Object.assign(VDEF, FLIERS, { cannon: CANNON, tank: TANK, fighter: FIGHTER, ship: SHIP_DEF, train: TRAIN_DEF, glider: GLIDER, catapult: CATAPULT_DEF, elephant: ELEPHANT, bombard: BOMBARD }, WHEELS, RACERS); // the jet and the balloon, the big guns, everything on wheels
// a vehicle's model: most are built from little blocks, some are made in another way. k: which colours
export function vehicleModel(type, mat, k = 0) { const d = VDEF[type]; return d.make ? d.make(mat, k) : instantiate('veh_' + type, d.build, mat); }
const HELP = { boat: 'W/S drive · A/D steer · Shift full speed · Space honks the horn', jetski: 'W/S zoom · A/D steer · Shift boost · Space jumps the waves', kart: 'W/S drive · A/D steer · Space hop · Shift boost', heli: 'W/A/S/D fly · Space up · C down · hold left-click: gun · right-click: rockets', plane: 'W faster · S slower · steer with the mouse · click to drop a bomb (uses TNT)', dragon: 'W/A/S/D fly · steer with the mouse · Space up · C down · Shift fast · hold click: fire breath · right-click: fireball · F: grab with the claws · E: climb off', horse: 'W/A/S/D to trot · Shift to gallop · Space to jump · E to hop off', chariot: 'W/A/S/D to drive · Shift to race · E to hop out', camel: 'W/A/S/D to plod along · Shift to run · Space to hop · E to hop off' };
const HELP_TOUCH = { boat: 'Stick to drive and steer · Horn to honk', jetski: 'Stick to zoom and steer · Jump to hop the waves', kart: 'Stick to drive and steer · Jump to hop', heli: 'Stick to fly · Up / Down · Fire = gun · Rocket = rockets', plane: 'Push the stick up to speed up · look around to steer · Bomb to drop TNT', dragon: 'Stick to fly · look around to steer · Up / Down · hold Flame to breathe fire · Fireball to shoot · Claw: grab somebody', horse: 'Stick to trot · push it all the way to gallop · Jump to leap · ✋ to hop off', chariot: 'Stick to drive · push it all the way to race · ✋ to hop out' };
Object.assign(HELP, FLY_HELP, { train: 'W: steam! · S: brake (and backwards) · Space or click: the whistle · stop exactly at the mark of the next station · E: let go', ship: 'W: sails down · S: sails up · A/D steer · look at what you want to hit · click: broadside · right-click: harpoon · with sky sails: Space up, C down · E: let go of the wheel', fighter: 'It flies where you look · W faster · S slower · Shift: afterburner · click: gun · right-click: missile (wait for the beep) · Space: roll', cannon: 'Look at what you want to hit · click: FIRE! · hold right-click: zoom in · 1 2 3: which ball · Space: fire YOURSELF!', elephant: 'W/S walk · A/D turn · Shift charge! · click: swing the trunk · right-click: stamp, everybody falls over · Space: trumpet, they run away', bombard: 'Look at what you want to hit · click: light the fuse · hold right-click: zoom in · it takes a while to load', catapult: 'Look where you want to go (higher is further) · click: let go! · 1 2 3: aim yourself, the mountain, or home', glider: 'Run off the edge (W)! · steer with the mouse or A/D · look down to go faster, up to float · birds circle where warm air carries you up', motorbike: 'W/S drive · A/D steer · Shift full speed · Space hop · in the air let go, then press W or S to somersault!', stunt_car: 'W/S drive · A/D steer · Shift full speed · in the air let go, then press W or S to somersault!', tank: 'W/S drive · A/D turn · look around to aim · click: big gun · hold right-click: machine gun · Space: rockets' }); Object.assign(HELP_TOUCH, FLY_HELP_TOUCH, { train: 'Stick up: steam! · Stick down: brake (and backwards) · Whistle · stop exactly at the mark of the next station', cannon: 'Look at what you want to hit · Fire! · Zoom to see far · the three buttons choose the ball · Fly: fire YOURSELF!', elephant: 'Stick to walk and turn · push it all the way to charge! · Trunk: throw them in the air · Stamp: everybody falls over · Trumpet: they run away', bombard: 'Look at what you want to hit · Fire! lights the fuse · Zoom to see far · it takes a while to load', catapult: 'Look where you want to go (higher is further) · Fire! to let go · the three buttons: aim yourself, the mountain, or home', glider: 'Push the stick up to run off the edge! · look around to steer · look down to go faster, up to float · birds circle where warm air carries you up', motorbike: 'Stick to drive and steer · push it all the way for full speed · Jump to hop · in the air let go, then push up or down to somersault!', stunt_car: 'Stick to drive and steer · push it all the way for full speed · in the air let go, then push up or down to somersault!', tank: 'Stick to drive and turn · look around to aim · Fire = big gun · Gun = machine gun · Rocket = rockets' });
Object.assign(HELP, RACE_HELP); Object.assign(HELP_TOUCH, RACE_TOUCH);
// fuel: a full tank is 100; every Fire Fuel in your bag tops it up by 10 (they are used up automatically)
export const FUEL_USE = { kart: 0.9, heli: 1.3, plane: 1.1, boat: 0.8, jetski: 0.75, jet: 1.1, balloon: 0.6, tank: 0.7, fighter: 1.0, ship: 0, train: 0, motorbike: 0.8, stunt_car: 0.9, glider: 0, elephant: 0, bombard: 0, racer: 0, crosser: 0 };

export class Vehicle {
  constructor(g, type, x, y, z, h, k = 0) {
    this.g = g; this.type = type; this.def = VDEF[type]; this.mat = makeCreatureMaterial(); this.k = k; this.barrel = 0;
    const inst = vehicleModel(type, this.mat, k); this.root = inst.root; this.parts = inst.parts; this.mesh = inst.mesh;
    this.root.rotation.order = 'YXZ'; this.root.scale.setScalar(this.def.scale || 1); this.pos = this.root.position; this.pos.set(x, y, z); this.h = h; this.pitch = 0; this.roll = 0;
    this.vel = new THREE.Vector3(); this.speed = 0; this.vy = 0; this.thr = 0; this.spin = 0; this.onGround = true; this.bob = rand(0, 6); this.rider = false;
    this.maxHp = DURABILITY[type] || 50; this.hp = this.maxHp; this.fuel = 100; this.smokeT = 0; this.warned = 0;
    g.scene.add(this.root); this.root.rotation.set(0, h, 0);
  }
  get empty() { return this.fuel <= 0.01; }
  // crashes, monster fireballs and explosions wear a vehicle down; at zero it is wrecked
  damage(n) {
    if (this.hp <= 0 || n <= 0) return; const g = this.g; this.hp = Math.max(0, this.hp - n); const u = this.mat.userData.u; u.uFlashColor.value.setRGB(2, 0.6, 0.4); u.uFlash.value = 1;
    if (this.hp <= 0) { g.vehicles.wreck(this); return; }
    const f = this.hp / this.maxHp; if (this.rider && f < 0.3 && this.warned < 2) { this.warned = 2; g.ui.toast(`Your ${this.name} is badly damaged! Pack it up (G) and fix it in Craft → Repair`, 'fail', g.itemIcon(this.type)); } else if (this.rider && f < 0.6 && this.warned < 1) { this.warned = 1; g.ui.toast(`Your ${this.name} is getting damaged`, 'fail'); }
  }
  hurt(n) { this.damage(n); }
  burn(dt, k) {
    // use fuel, topping the tank up from the Fire Fuel in your bag
    const g = this.g; if (this.rental) { this.fuel = 100; return; } if (k > 0) this.fuel = Math.max(0, this.fuel - FUEL_USE[this.type] * k * dt);
    if (this.fuel < 60 && g.inv.count('fuel') > 0) { g.inv.take('fuel'); this.fuel = Math.min(100, this.fuel + 10); if (!g._fuelTip) { g._fuelTip = true; g.ui.toast(`Your ${this.name} runs on Fire Fuel from your bag. Craft more from coal!`, 'bonus', g.itemIcon('fuel')); } }
    if (this.empty && this.rider && performance.now() - (this._emptyT || 0) > 6000) { this._emptyT = performance.now(); g.ui.toast(`Your ${this.name} is out of fuel! Craft Fire Fuel from coal (Craft → Ammo & Boom).`, 'fail', g.itemIcon('fuel')); }
  }
  get name() { return ITEMS[this.type].name; }
  seatWorld(out) { const s = this.def.seat, on = this.def.seatOn; this.root.updateMatrixWorld(); return out.set(s[0], s[1], s[2]).applyMatrix4(on ? this.parts[on].matrixWorld : this.root.matrixWorld); }
  topAt(x, z) { return this.g.world.groundAt(x, z) + 1; }
  solidAt(x, y, z) { return IS_SOLID[this.g.world.get(Math.floor(x), Math.floor(y), Math.floor(z))] && !isLeaves(this.g.world.get(Math.floor(x), Math.floor(y), Math.floor(z))); }
  floorAt(x, y, z, down = 8) {
    const w = this.g.world; const f = w.floorBelow(x, y, z, down);
    if (w.get(Math.floor(x), SEA, Math.floor(z)) === B.WATER && f <= SEA + 1) return SEA + 0.9;
    return f;
  }
  update(dt, c) {
    const w = this.g.world; this.bob += dt;
    if (this.def.upd) this.def.upd(this, dt, c);
    else if (this.type === 'kart') this.updKart(dt, c);
    else if (this.type === 'heli') this.updHeli(dt, c);
    else if (this.def.water) this.updBoat(dt, c);
    else this.updPlane(dt, c);
    this.pos.x = clamp(this.pos.x, 2, W - 2); this.pos.z = clamp(this.pos.z, 2, D - 2); if (this.pos.y > H + 50) { this.pos.y = H + 50; this.vy = Math.min(0, this.vy); }
    if (this.pos.y < 1) this.pos.y = Math.max(1, w.groundAt(this.pos.x, this.pos.z) + 1);
    { const q = 1 - this.barrel; this.rr = this.roll + (this.barrel > 0 ? q * q * (3 - 2 * q) * Math.PI * 2 * (this.barDir || 1) : 0); } this.root.rotation.set(-this.pitch, this.h, this.rr);
    if (this.parts.rotor) { this.parts.rotor.rotation.y += this.spin * dt; this.parts.trotor.rotation.x += this.spin * 1.6 * dt; }
    if (this.parts.prop) this.parts.prop.rotation.z += this.spin * dt;
    // smoke when damaged, sparks when nearly wrecked
    const f = this.hp / this.maxHp; if (f < 0.45) { this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = 0.05 + f * 0.4; this.g.vfx.burst('smoke', tv.set(this.pos.x + rand(-0.3, 0.3), this.pos.y + 1.1, this.pos.z + rand(-0.3, 0.3)), 1, { color: f < 0.2 ? [0.2, 0.2, 0.22] : [0.5, 0.5, 0.52] }); if (f < 0.2 && Math.random() < 0.5) this.g.vfx.burst('ember', tv, 1, { speed: 0.6 }); } }
    const fu = this.mat.userData.u; if (fu.uSoot) fu.uSoot.value = f < 0.72 ? Math.min(0.6, (0.72 - f) * 0.95) : 0; /* (it gets black where it has been hit) */ if (fu.uFlash.value > 0) fu.uFlash.value = Math.max(0, fu.uFlash.value - dt * 3);
  }
  updKart(dt, c) {
    if (c) this.burn(dt, Math.min(1, Math.abs(this.speed) / 15) * 0.8 + 0.2); const out = this.empty;
    const fwd = c && !out ? c.fwd : 0, turn = c ? c.turn : 0; const top = c && c.boost ? 22 : 15;
    this.speed = damp(this.speed, fwd * top * (fwd < 0 ? 0.55 : 1), fwd ? 2.0 : 1.4, dt);
    const grip = Math.min(1, Math.abs(this.speed) / 4); this.h -= turn * dt * (1.2 + grip * 1.3) * (this.speed < -0.5 ? -1 : 1) * (Math.abs(this.speed) > 0.3 || !c ? 1 : 0.6);
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    const nx = this.pos.x + fx * this.speed * dt, nz = this.pos.z + fz * this.speed * dt;
    const hover = 0.48 + Math.sin(this.bob * 3) * 0.04;
    const lookX = nx + fx * Math.sign(this.speed) * 0.9, lookZ = nz + fz * Math.sign(this.speed) * 0.9;
    const f = this.floorAt(lookX, this.pos.y + 1.4, lookZ, 8);
    if (f < 0 || f - (this.pos.y - hover) > 1.3 || this.solidAt(lookX, this.pos.y + 0.6, lookZ)) { if (Math.abs(this.speed) > 6) { this.g.audio.sfx('bump'); this.g.shake = Math.max(this.g.shake || 0, 0.2); this.damage((Math.abs(this.speed) - 6) * 0.7); } this.speed *= -0.3; }
    else { this.pos.x = nx; this.pos.z = nz; }
    const fh = this.floorAt(this.pos.x, this.pos.y + 1.4, this.pos.z, 12); const want = (fh > 0 ? fh : this.pos.y) + hover;
    if (c && c.jump && this.onGround) { this.vy = 7.5; this.onGround = false; this.g.audio.sfx('boing', 1.2); }
    this.vy -= 24 * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= want) { if (this.vy < -9) this.g.audio.sfx('land'); this.pos.y = Math.max(this.pos.y, damp(this.pos.y, want, 14, dt)); if (this.pos.y > want - 0.02) this.pos.y = want; this.vy = Math.max(0, this.vy * 0); this.onGround = true; } else this.onGround = this.pos.y - want < 0.25;
    this.pitch = damp(this.pitch, -clamp((this.speed - (this.lastSpeed || 0)) * 0.08, -0.12, 0.12), 6, dt); this.roll = damp(this.roll, turn * clamp(this.speed / 15, -1, 1) * 0.18, 6, dt); this.lastSpeed = this.speed;
    this.vel.set(fx * this.speed, this.vy, fz * this.speed); this.spin = this.speed;
    if (c && Math.abs(this.speed) > 3 && Math.random() < 0.25) { const w = this.g.world; const under = w.get(Math.floor(this.pos.x), Math.floor(this.pos.y - hover - 0.5), Math.floor(this.pos.z)); this.g.vfx.burst(under === B.WATER || this.pos.y - hover < SEA + 1.2 ? 'splash' : 'dust', tv.set(this.pos.x - fx * 1.2, this.pos.y - hover + 0.1, this.pos.z - fz * 1.2), 1); }
    if (c) this.g.combat.ram(this);
  }
  // the top of the water under a point (sea, river or lake at any height), or -1 if there is none
  waterTop(x, z, y0) {
    const w = this.g.world, xi = Math.floor(x), zi = Math.floor(z);
    for (let y = Math.floor(y0) + 1; y >= Math.floor(y0) - 3; y--) { const b = w.get(xi, y, zi); if (b === B.WATER) return y + 0.9; if (IS_SOLID[b]) return -1; }
    return -1;
  }
  // speed boats and jet skis float and plane on any water; on sand they only crawl, so you can push them back in
  updBoat(dt, c) {
    const g = this.g, w = g.world, d = this.def, jet = this.type === 'jetski';
    if (c) this.burn(dt, Math.min(1, Math.abs(this.speed) / 18) * 0.85 + 0.12); const out = this.empty;
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    const surf = this.waterTop(this.pos.x, this.pos.z, this.pos.y + d.draft + 0.4); const afloat = surf > 0;
    const fwd = c && !out ? c.fwd : 0, turn = c ? c.turn : 0, boost = !!(c && c.boost);
    const top = afloat ? (jet ? (boost ? 27 : 19) : (boost ? 25 : 17)) : 2;
    this.speed = damp(this.speed, fwd * top * (fwd < 0 ? 0.4 : 1), fwd ? (afloat ? 1.5 : 3) : (afloat ? 0.6 : 5), dt);
    if (!afloat && Math.abs(this.speed) > top) this.speed = Math.sign(this.speed) * top;
    const grip = Math.min(1, Math.abs(this.speed) / 5);
    this.h -= turn * dt * (jet ? 1.7 + grip * 1.3 : 1.0 + grip * 0.9) * (this.speed < -0.3 ? -1 : 1) * (Math.abs(this.speed) > 0.5 || !c ? 1 : 0.6);
    // move, unless land, rocks or the dock are in the way (flat sand at the water's edge is fine: you can beach it)
    const L = d.half[1], nx = this.pos.x + fx * this.speed * dt, nz = this.pos.z + fz * this.speed * dt;
    const sg = this.speed >= 0 ? 1 : -1, ax = nx + fx * sg * L, az = nz + fz * sg * L, hull = this.pos.y + 0.35;
    let blocked = this.solidAt(ax, hull, az) || this.solidAt(ax, hull + 0.9, az);
    if (!blocked) { const s2 = this.waterTop(ax, az, this.pos.y + 1); const f2 = w.floorBelow(ax, this.pos.y + 1.2, az, 3); if (s2 < 0 && f2 > 0 && f2 > (afloat ? surf : this.pos.y) + 0.35) blocked = true; }
    if (blocked) { const sp = Math.abs(this.speed); if (sp > 8) { g.audio.sfx('bump'); g.shake = Math.max(g.shake || 0, 0.25); this.damage((sp - 8) * 0.5); g.vfx.burst('splash', tv.set(ax, this.pos.y + 0.5, az), 8); } this.speed *= -0.25; }
    else { this.pos.x = nx; this.pos.z = nz; }
    // float on the swell, or sit on the sand when beached
    const s = this.waterTop(this.pos.x, this.pos.z, this.pos.y + d.draft + 0.4);
    const ground = w.floorBelow(this.pos.x, this.pos.y + 0.8, this.pos.z, 4);
    const want = s > 0 ? s - d.draft + Math.sin(this.bob * 2.1) * 0.035 : ground > 0 ? ground : this.pos.y - 1;
    if (c && c.jump && jet && this.onGround && s > 0) { this.vy = 6.2; this.onGround = false; g.audio.sfx('boing', 1.4); g.vfx.burst('splash', tv.set(this.pos.x, s, this.pos.z), 6); }
    if (c && c.jump && !jet && (this._hornT == null || this.bob - this._hornT > 0.75)) { this._hornT = this.bob; g.audio.sfx('horn'); }
    this.vy -= 22 * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= want) {
      if (this.vy < -5 && s > 0) { g.audio.sfx('splash', 1); g.vfx.burst('splash', tv.set(this.pos.x, s, this.pos.z), 12); }
      this.pos.y = s > 0 ? Math.max(want - 0.3, damp(this.pos.y, want, 10, dt)) : want; this.vy = 0; this.onGround = true;
    } else this.onGround = this.pos.y - want < 0.15;
    // nose up when planing, lean into the turns, rock on the waves
    const sf = clamp(Math.abs(this.speed) / 20, 0, 1), wave = s > 0 ? Math.sin(this.bob * 1.9) * 0.025 * (1 + sf) : 0;
    this.pitch = damp(this.pitch, (this.onGround ? sf * (jet ? 0.06 : 0.1) : 0.12) + wave, 4, dt);
    this.roll = damp(this.roll, turn * sf * (jet ? 0.32 : 0.16) + (s > 0 ? Math.sin(this.bob * 1.4 + 1) * 0.03 : 0), 4, dt);
    this.vel.set(fx * this.speed, this.vy, fz * this.speed); this.spin = this.speed * 3;
    // spray from the bow and a foamy wake behind
    if (s > 0 && Math.abs(this.speed) > 2.5) {
      if (Math.random() < 0.12 + sf * 0.3) g.vfx.burst('splash', tv.set(this.pos.x - fx * L * 0.95 + rand(-0.25, 0.25), s + 0.02, this.pos.z - fz * L * 0.95 + rand(-0.25, 0.25)), 1);
      if (Math.random() < sf * 0.32) { const sd = Math.random() < 0.5 ? -1 : 1; g.vfx.burst('splash', tv.set(this.pos.x + fx * L * 0.55 - fz * sd * d.half[0] * 1.1, s + 0.08, this.pos.z + fz * L * 0.55 + fx * sd * d.half[0] * 1.1), 1); }
    }
    if (c) g.combat.ram(this);
  }
  updHeli(dt, c) {
    const fx = Math.sin(this.h), fz = Math.cos(this.h), rx = -Math.cos(this.h), rz = Math.sin(this.h);
    if (c) this.burn(dt, 0.5 + Math.min(1, this.speed / 15) * 0.5); const power = c && !this.empty ? 1 : 0; this.spin = damp(this.spin, power ? 26 : 0, power ? 1.5 : 0.5, dt);
    const lift = this.spin / 26;
    if (c) { this.h += angleDiff(this.h, c.yaw) * Math.min(1, dt * 3); }
    const wantX = c ? (fx * c.fwd * 15 + rx * c.strafe * 10) * lift : 0, wantZ = c ? (fz * c.fwd * 15 + rz * c.strafe * 10) * lift : 0;
    this.vel.x = damp(this.vel.x, wantX, 1.6, dt); this.vel.z = damp(this.vel.z, wantZ, 1.6, dt);
    const vyWant = c ? ((c.up ? 7 : 0) - (c.down ? 6 : 0)) * lift : -3;
    this.vy = damp(this.vy, lift < 0.6 && c ? -1 : vyWant, 2.5, dt);
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt, ny = this.pos.y + this.vy * dt;
    const hw = this.def.half[0], hl = this.def.half[1];
    const blocked = (x, y, z) => this.solidAt(x, y + 0.9, z) || this.solidAt(x + fx * hl, y + 0.9, z + fz * hl) || this.solidAt(x - fx * hl, y + 0.9, z - fz * hl) || this.solidAt(x, y + 2.2, z);
    if (!blocked(nx, this.pos.y, this.pos.z)) this.pos.x = nx; else { if (Math.abs(this.vel.x) > 7) { this.damage(Math.abs(this.vel.x) * 0.4); this.g.audio.sfx('bump'); } this.vel.x *= -0.2; }
    if (!blocked(this.pos.x, this.pos.y, nz)) this.pos.z = nz; else { if (Math.abs(this.vel.z) > 7) { this.damage(Math.abs(this.vel.z) * 0.4); this.g.audio.sfx('bump'); } this.vel.z *= -0.2; }
    const f = Math.max(this.floorAt(this.pos.x, this.pos.y + 0.9, this.pos.z, 30), this.floorAt(this.pos.x + rx * hw, this.pos.y + 0.9, this.pos.z + rz * hw, 30), this.floorAt(this.pos.x - rx * hw, this.pos.y + 0.9, this.pos.z - rz * hw, 30));
    if (!this.solidAt(this.pos.x, ny + 2.6, this.pos.z)) this.pos.y = ny; else this.vy = Math.min(0, this.vy);
    if (f > 0 && this.pos.y <= f) { if (this.vy < -5) this.damage((-this.vy - 5) * 2); this.pos.y = f; if (this.vy < 0) this.vy = 0; this.onGround = true; } else this.onGround = false;
    const lx = this.vel.x * fx + this.vel.z * fz, ls = this.vel.x * rx + this.vel.z * rz;
    this.pitch = damp(this.pitch, this.onGround ? 0 : -lx * 0.022, 4, dt); this.roll = damp(this.roll, this.onGround ? 0 : ls * 0.03, 4, dt);
    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (c && this.pos.y - f < 6 && lift > 0.5 && Math.random() < 0.6) { const a = rand(0, 6.28), r = rand(1, 3); this.g.vfx.burst(this.pos.y - f < 3 && this.g.world.get(Math.floor(this.pos.x), SEA, Math.floor(this.pos.z)) === B.WATER ? 'splash' : 'dust', tv.set(this.pos.x + Math.cos(a) * r, f + 0.1, this.pos.z + Math.sin(a) * r), 1); }
  }
  updPlane(dt, c) {
    if (c) this.burn(dt, 0.25 + this.thr * 0.75); if (this.empty) this.thr = damp(this.thr, 0, 0.8, dt);
    else if (c) { this.thr = clamp(this.thr + c.fwd * dt * 0.8, 0, 1); }
    else this.thr = damp(this.thr, 0, 0.6, dt);
    this.spin = damp(this.spin, 8 + this.thr * 40, 2, dt) * (c || this.speed > 1 ? 1 : 0.98);
    const boost = c && c.boost ? 1.3 : 1;
    this.speed = damp(this.speed, this.thr * 34 * boost, this.onGround && !c ? 1.5 : 1.1, dt);
    let wantPitch = c ? clamp(c.pitch, -0.75, 0.75) : (this.onGround ? 0 : -0.15);
    if (c) { const yr = clamp(angleDiff(this.h, c.yaw) * 2.2, -1.6, 1.6) * (this.onGround ? clamp(this.speed / 6, 0, 1) : 1); this.h += yr * dt; this.roll = damp(this.roll, this.onGround ? 0 : -yr * 0.5, 4, dt); }
    else this.roll = damp(this.roll, 0, 2, dt);
    if (this.onGround && this.speed < 13) wantPitch = Math.min(wantPitch, 0);
    if (c && this.onGround && this.speed >= 15) wantPitch = Math.max(wantPitch, 0.2); // fast enough: lift off by itself
    this.pitch = damp(this.pitch, wantPitch, 2.2, dt);
    const cp = Math.cos(this.pitch); const dir = tv.set(Math.sin(this.h) * cp, Math.sin(this.pitch), Math.cos(this.h) * cp);
    let nx = this.pos.x + dir.x * this.speed * dt, ny = this.pos.y + dir.y * this.speed * dt, nz = this.pos.z + dir.z * this.speed * dt;
    if (!this.onGround && this.speed < 14) ny -= (14 - this.speed) * 0.45 * dt;
    // bump into hills and trees: bounce back and pull up instead of crashing
    if (this.solidAt(nx + dir.x * 1.6, ny + 0.6, nz + dir.z * 1.6) || this.solidAt(nx, ny + 0.6, nz)) { if (this.speed > 8) { this.g.audio.sfx('bump'); this.g.shake = Math.max(this.g.shake || 0, 0.35); this.damage((this.speed - 8) * 0.6); } this.speed *= 0.3; this.pitch = Math.max(this.pitch, 0.2); nx = this.pos.x; nz = this.pos.z; ny = this.pos.y + 0.2; }
    const f = this.floorAt(nx, ny + 0.8, nz, 30);
    if (f > 0 && ny <= f) { ny = f; this.onGround = true; if (this.pitch < 0) this.pitch = 0; } else this.onGround = f > 0 && ny - f < 0.05;
    if (nx < 6 || nx > W - 6 || nz < 6 || nz > D - 6) { this.h += Math.PI * dt * 0.8; }
    this.pos.set(nx, ny, nz); this.vel.copy(dir).multiplyScalar(this.speed);
    if (c && this.onGround && this.speed > 4 && Math.random() < 0.4) this.g.vfx.burst('dust', tv2.set(this.pos.x - dir.x * 2, this.pos.y + 0.1, this.pos.z - dir.z * 2), 1);
    if (c && !this.onGround && this.speed > 20 && Math.random() < 0.4) { for (const s of [-1, 1]) this.g.vfx.glow.add(this.pos.x + Math.cos(this.h) * 2.5 * s, this.pos.y + 0.5, this.pos.z - Math.sin(this.h) * 2.5 * s, 0, 0, 0, 0.5, 0.06, 1.2, 1.3, 1.4, 0, 0); }
  }
  dispose() { this.g.scene.remove(this.root); this.mat.dispose(); }
}

export class Vehicles {
  constructor(g) { this.g = g; this.list = []; this.rideDist = 0; this.idleLook = 0; }
  near(P, r = 3.4) {
    let best = null, bd = 0;
    for (const v of this.list) {
      if (v.def && v.def.own) continue; /* (ships look after themselves) */ let dx = v.pos.x - P.x, dz = v.pos.z - P.z;
      // boats are long: measure to the nearest point along the hull, not just the middle
      if (v.def && v.def.water) { const fx = Math.sin(v.h), fz = Math.cos(v.h), L = v.def.half[1] * 0.8; const k = clamp(-(dx * fx + dz * fz), -L, L); dx += fx * k; dz += fz * k; }
      const d = Math.hypot(dx, dz) + Math.max(0, Math.abs(v.pos.y - P.y) - 1.5) - (v.def && v.def.near ? Math.max(0, v.def.near - 3.4) : 0) - r; if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  place(type, bt) {
    const g = this.g, w = g.world; if (VDEF[type] && VDEF[type].water) return this.launch(type, bt);
    if (!bt) { g.ui.toast('Aim at the ground to put it down', 'fail'); return false; }
    const x = bt.x + bt.nx + 0.5, z = bt.z + bt.nz + 0.5; let y = bt.y + bt.ny; const f = w.floorBelow(x, y + 0.5, z, 6); if (f > 0) y = f;
    // only the space the vehicle needs: small bumps underneath are fine, it rides over them
    const room = VDEF[type].room ?? (type === 'plane' ? 2 : type === 'heli' ? 1 : 0);
    for (let dx = -room; dx <= room; dx++) for (let dz = -room; dz <= room; dz++) for (const dy of dx || dz ? [1, 2] : [0, 1]) { const b = w.get(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz); if (IS_SOLID[b] && !isLeaves(b)) { g.ui.toast(`Not enough room for the ${ITEMS[type].name} here. Find a more open spot!`, 'fail'); return false; } }
    if (Math.hypot(x - g.player.pos.x, z - g.player.pos.z) < 1.2) { g.ui.toast('Step back a little first', 'fail'); return false; }
    if (!g.inv.take(type)) return false;
    const v = new Vehicle(g, type, x, y + (type === 'kart' ? 0.5 : 0), z, g.player.yaw + Math.PI, type === 'tank' ? 0 : type === 'fighter' ? ((g.fun && g.fun.air) || {}).paint | 0 : type === 'racer' || type === 'crosser' ? ((g.fun && g.fun[type === 'racer' ? 'f1' : 'moto']) || {}).paint | 0 : Math.floor(Math.random() * 5)); this.list.push(v);
    v.hp = Math.max(1, v.maxHp - (g.inv.wear[type] || 0)); g.inv.wear[type] = 0; if (g.inv.tank && g.inv.tank[type] != null) { v.fuel = g.inv.tank[type]; delete g.inv.tank[type]; }
    g.vfx.burst('success', tv.set(x, y + 0.8, z), 30, { speed: 0.6 }); g.audio.sfx('place'); g.audio.sfx('crate');
    g.ui.toast(`${ITEMS[type].name} ready! Press ${g.touchUI && g.touchUI.on ? '✋' : 'E'} to hop in`, 'bonus', g.itemIcon(type));
    if (!g._vehTip) { g._vehTip = true; g.ui.hint(`Walk up to it and press ${g.touchUI && g.touchUI.on ? 'the ✋ button' : 'E'} to ride · G packs it back into your bag`, 8000); }
    return true;
  }
  mount(v) {
    if (this.g.armor && this.g.armor.flying) this.g.armor.land(true);
    const g = this.g, P = g.player; if (g.riding) return; if (v.onMount && !v.onMount()) return;
    if (v.type === 'dragon' && !v.canRide) { g.ui.toast(`${v.name} can't carry you right now`, 'fail'); return; }
    g.riding = v; v.rider = true; P.vel.set(0, 0, 0); P.camDistSave = P.camDist; P.camDist = v.def.cam; P.camInit = false;
    P.yaw = (v.tu ?? v.h) + Math.PI; P.pitch = -0.15; this.idleLook = 0; g.mountHint = g.playTime + 4; if (v.type === 'dragon') { v.swoop = null; if (v.life && v.life.k) v.life.end(); }
    g.removeCompanion && g.removeCompanion();
    if (v.type === 'dragon') { g.audio.sfx('roar', 1); g.audio.sfx('flap', 0.8); } else if (v.isAnimal) { v.cry(1.1); } else { if (v.type !== 'balloon' && !v.def.quiet) g.audio.engine(v.type, true); g.audio.sfx('door'); } if (v.type === 'jet') v.smoke = true;
    if (v.hp != null && v.hp < v.maxHp * 0.3 && v.type !== 'dragon') g.ui.toast(`This ${v.name} is badly damaged. Fix it in Craft → Repair`, 'fail');
    g.ui.hint((g.touchUI && g.touchUI.on ? HELP_TOUCH : HELP)[v.type] || (g.touchUI && g.touchUI.on ? 'Stick to trot · Hop to jump · ✋ to hop off' : 'W/A/S/D to trot · Space to hop · Shift to run · E to hop off'), 7000);
    document.body.classList.add('riding'); g.touchUI && g.touchUI.ridingMode(v.type);
    if (v.type === 'dragon' && g.portals && g.portals.usable && !g._portalTip) { g._portalTip = true; setTimeout(() => { if (g.riding === v) g.ui.hint('See the glowing rings high in the sky near camp? They are dragon portals: fly through one to zoom to another island!', 9000); }, 8000); }
  }
  dismount(force) {
    const g = this.g, v = g.riding, P = g.player; if (!v) return; if (v.isRide) { g.rides.off(true); return; }
    g.riding = null; v.rider = false; P.camDist = P.camDistSave || 4.6; P.camInit = false; P.flyFov = P.flyDist = P.camBank = 0; P.camPivot = null; const fell = v.type === 'dragon' && !v.onGround && v.alt > 6, leap = !v.isAnimal && v.type !== 'dragon' && !v.onGround && !(v.def && v.def.water) && !force && v.pos.y - Math.max(v.floorAt(v.pos.x, v.pos.y + 0.5, v.pos.z, 40), SEA) > 4; if (g.lights) g.lights.clearExtra('balloon');
    // step out to the left side, onto solid ground if possible
    const rx = -Math.cos(v.h), rz = Math.sin(v.h); let placed = false;
    const boat = v.def && v.def.water; const dirs = [[rx, rz], [-rx, -rz], [-Math.sin(v.h), -Math.cos(v.h)], [Math.sin(v.h), Math.cos(v.h)]];
    if (boat) {
      // step onto a dock or the beach if there is one close by, otherwise hop into the water next to the boat
      for (const dist of [1.4, 2.2, 3.0, 3.8]) { for (const [sx, sz] of dirs) { const x = v.pos.x + sx * dist, z = v.pos.z + sz * dist; const f = g.world.floorBelow(x, v.pos.y + 2.6, z, 4); if (f > 0 && f >= v.pos.y - 0.1 && !P.colliding(x, f + 0.02, z) && !P.colliding(x, f + 0.6, z)) { P.pos.set(x, f + 0.02, z); placed = true; break; } } if (placed) break; }
      if (!placed) for (const [sx, sz] of dirs) { const x = v.pos.x + sx * 1.7, z = v.pos.z + sz * 1.7; if (!P.colliding(x, v.pos.y + 0.1, z)) { P.pos.set(x, v.pos.y + 0.1, z); placed = true; break; } }
    } else for (const [sx, sz] of dirs) {
      for (const dist of [1.6, 2.4, 3.2]) { const x = v.pos.x + sx * dist, z = v.pos.z + sz * dist; const f = g.world.floorBelow(x, v.pos.y + 1.5, z, v.onGround ? 4 : 60); const y = f > 0 ? f : v.pos.y; if (!P.colliding(x, y + 0.02, z) && !P.colliding(x, y + 0.6, z)) { P.pos.set(x, (v.onGround ? y : v.pos.y) + 0.02, z); placed = true; break; } }
      if (placed) break;
    }
    if (!placed) P.pos.set(v.pos.x, v.pos.y + 2.2, v.pos.z);
    P.vel.set(0, 0, 0); if (fell) P.vel.set(v.vel.x * 0.5, 2, v.vel.z * 0.5); if (leap) { const k = Math.min(1, 17 / Math.max(1, Math.hypot(v.vel.x, v.vel.z))) * 0.8; P.vel.set(v.vel.x * k, 5.5, v.vel.z * k); P.onGround = false; g.audio.sfx('whoosh', 1.2); if (g.chute) g.chute.thrown(); } P.model.rotation.set(0, P.model.rotation.y, 0); P.bodyYaw = v.h; if (P.parts) { P.parts.legL.rotation.z = 0; P.parts.legR.rotation.z = 0; P.parts.legL.rotation.y = 0; P.parts.legR.rotation.y = 0; }
    if (v.type === 'dragon') { v.stopBreath(); v.air = !v.onGround; v.speed = 0; } else if (v.isAnimal) { v.speed = 0; v.happyT = 2; v.parkT = 90; } else { g.audio.engine(v.type, false); g.audio.sfx('door'); }
    if (g.pets) for (const p of g.pets.list) if (p.with && p !== v) p.place();
    if (g.companionOut && !g.companion) g.respawnCompanion && g.respawnCompanion();
    document.body.classList.remove('riding'); g.touchUI && g.touchUI.ridingMode(null);
  }
  packUp(v) {
    const g = this.g; if (v.rental && (v.club === 'sky' || v.club === 'war')) { g.ui.toast(v.club === 'war' ? v.keepMsg || `This ${v.name} stays where it is. Build your own in Craft → Vehicles!` : `This ${v.name} is here for everybody to borrow. Build your own in Craft → Vehicles!`, 'fail', g.itemIcon(v.type)); return; } if (v.rental) { g.ui.toast(`This ${v.name} belongs to the Beach Club, so it stays here. Craft your own in Craft → Vehicles!`, 'fail', g.itemIcon(v.type)); return; }
    if (g.riding === v) this.dismount(); const i = this.list.indexOf(v); if (i < 0) return;
    this.list.splice(i, 1); g.vfx.burst('sparkle', tv.set(v.pos.x, v.pos.y + 0.8, v.pos.z), 24); v.dispose(); g.inv.add(v.type, 1); g.inv.wear[v.type] = Math.round(v.maxHp - v.hp); g.inv.tank = g.inv.tank || {}; g.inv.tank[v.type] = Math.round(v.fuel); g.audio.sfx('pickup');
    g.ui.toast(`${ITEMS[v.type].name} packed into your bag`, 'good', g.itemIcon(v.type)); g.inv.assign(v.type);
  }
  // boats go in the water: find open water near where you are aiming (the sea, a river or a lake)
  launch(type, bt) {
    const g = this.g, w = g.world, P = g.player.pos; const d = VDEF[type];
    const dir = g.player.viewDir ? g.player.viewDir(tv2) : tv2.set(-Math.sin(g.player.yaw), 0, -Math.cos(g.player.yaw));
    let ax, az;
    if (bt) { ax = bt.x + bt.nx + 0.5; az = bt.z + bt.nz + 0.5; } else { ax = P.x + dir.x * 4; az = P.z + dir.z * 4; }
    const top = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z); for (let y = Math.floor(P.y) + 3; y >= Math.floor(P.y) - 8; y--) { const b = w.get(xi, y, zi); if (b === B.WATER) return w.get(xi, y + 1, zi) === B.AIR ? y : -1; if (IS_SOLID[b]) return -1; } return -1; };
    const open = (x, z, y) => { for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (top(x + dx, z + dz) !== y) return false; return true; };
    let best = null, bd = 1e9;
    for (let r = 0; r <= 5 && !(best && r > 2); r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; const x = Math.floor(ax) + dx + 0.5, z = Math.floor(az) + dz + 0.5; const y = top(x, z); if (y < 0 || !open(x, z, y)) continue;
      const dd = Math.hypot(x - ax, z - az) + Math.abs(y - P.y) * 0.3; if (Math.hypot(x - P.x, z - P.z) < 1.4) continue; if (dd < bd) { bd = dd; best = { x, y, z }; }
    }
    if (!best) { g.ui.toast(`The ${ITEMS[type].name} needs water! Aim at the sea, a river or a lake nearby.`, 'fail', g.itemIcon(type)); return false; }
    if (!g.inv.take(type)) return false;
    const v = new Vehicle(g, type, best.x, best.y + 0.9 - d.draft, best.z, g.player.yaw + Math.PI); this.list.push(v);
    v.hp = Math.max(1, v.maxHp - (g.inv.wear[type] || 0)); g.inv.wear[type] = 0; if (g.inv.tank && g.inv.tank[type] != null) { v.fuel = g.inv.tank[type]; delete g.inv.tank[type]; }
    g.vfx.burst('splash', tv.set(best.x, best.y + 0.9, best.z), 14); g.audio.sfx('splash', 1.1); g.audio.sfx('place');
    g.ui.toast(`${ITEMS[type].name} in the water! Press ${g.touchUI && g.touchUI.on ? '✋' : 'E'} to hop in`, 'bonus', g.itemIcon(type));
    return true;
  }
  // riding: read the controls, fly/drive, and keep Jesse in the seat
  control(dt) {
    const g = this.g, v = g.riding, P = g.player; if (!v) return;
    const sens = 0.0022 * input.sens; const mx = input.dx, my = input.dy;
    P.yaw -= mx * sens; P.pitch = clamp(P.pitch - my * sens * (input.invertY ? -1 : 1), -1.3, 1.2);
    const kf = (down('KeyW') || down('ArrowUp') ? 1 : 0) - (down('KeyS') || down('ArrowDown') ? 1 : 0); const kt = (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0);
    const fwd = kf || input.joyY, side = kt || input.joyX;
    const c = { fwd: clamp(fwd, -1, 1), turn: clamp(side, -1, 1), strafe: clamp(side, -1, 1), jump: hit('Space'), up: down('Space'), down: down('KeyC') || down('ControlLeft') || (v.type === 'heli' && down('ShiftLeft')), boost: (v.type !== 'heli' && down('ShiftLeft')) || input.joySprint || (v.type === 'plane' && down('Space')), yaw: P.yaw + Math.PI, pitch: P.pitch + 0.15 };
    // a dragon turns with the stick (or A and D) while it flies, looks where it is going, and holds its height while you aim its fire
    if (v.type === 'dragon') { c.look = P.pitch + 0.13; c.aim = v.breathing || v.fireCool > 0.2; if (!v.onGround && fwd > 0.2 && side) { P.yaw -= side * dt * (1.75 - 0.6 * v.sup); c.yaw = P.yaw + Math.PI; c.strafe *= 0.25; } }
    if (v.type === 'plane' || v.type === 'jet') { if (side) { P.yaw -= side * dt * (v.type === 'jet' ? 1.9 : 1.4); c.yaw = P.yaw + Math.PI; } }
    if (v.type === 'fighter') { if (side) { P.yaw -= side * dt * 2.05; c.yaw = P.yaw + Math.PI; } if (input.touch) { const jy = input.joyY * (input.invertY ? -1 : 1), air = !v.onGround; if (air) { if (Math.abs(jy) > 0.12) P.pitch = damp(P.pitch, jy * 0.95 - 0.15, 2.8, dt); else if (Math.abs(my) < 0.5) P.pitch = damp(P.pitch, -0.15, side ? 1.1 : 0.5, dt); c.pitch = P.pitch + 0.15; c.fwd = 0.2; } c.boost = down('KeyC'); } } /* (on a phone the stick flies it: up is up) */
    if (v.type === 'glider' && side) { P.yaw -= side * dt * 1.25; c.yaw = P.yaw + Math.PI; }
    if (v.type === 'kart' || (v.def && v.def.follow)) { if (Math.abs(mx) + Math.abs(my) > 0.5) this.idleLook = 0; else this.idleLook += dt; if (this.idleLook > 0.7 && Math.abs(v.speed) > 1) P.yaw += angleDiff(P.yaw, (v.air && v.dir ? Math.atan2(v.dir.x, v.dir.z) : v.h) + Math.PI + (v.speed < -2 && v.type === 'kart' ? Math.PI : 0)) * Math.min(1, dt * (v.def.follow ? 3.2 : 2.5)); }
    const before = tv2.copy(v.pos), h0 = v.h;
    v.update(dt, c); if (v.ship) P.yaw += angleDiff(h0, v.h); /* (at the wheel you turn with the ship, wherever you look) */
    this.rideDist += Math.hypot(v.pos.x - before.x, v.pos.z - before.z);
    if (this.rideDist > 10) { g.quests && g.quests.add('ride', Math.floor(this.rideDist)); this.rideDist -= Math.floor(this.rideDist); }
    if (v.type !== 'dragon' && !v.isAnimal && !v.def.quiet) g.audio.engineUpdate(v.empty ? 0.05 : v.type === 'jet' || v.type === 'fighter' ? v.thr * 0.45 + v.speed / 75 + (v.boosting ? 0.35 : 0) : v.type === 'plane' ? v.thr * 0.7 + v.speed / 60 : v.type === 'heli' ? v.spin / 26 + v.speed / 40 : v.type === 'racer' ? (Math.abs(v.speed) % 11.5) / 11.5 * 0.55 + Math.abs(v.speed) / 62 + 0.1 : Math.abs(v.speed) / 18); /* (a racing car changes gears) */
    if (g.riding !== v) return;
    // seat Jesse
    const seat = v.seatWorld(tv); P.pos.set(seat.x, seat.y - 0.5, seat.z); P.vel.copy(v.vel); P.onGround = false; P.sprinting = false; P.crouch = false; P.inWater = false; P.headInWater = false;
    P.camPivot = v.def && v.def.camAt ? (this.pivot = this.pivot || new THREE.Vector3()).fromArray(v.camAt || v.def.camAt).applyMatrix4(v.root.matrixWorld) : v.def && v.def.camUp ? (this.pivot = this.pivot || new THREE.Vector3()).set(v.pos.x, v.pos.y + v.def.camUp, v.pos.z) : null;
    const m = P.model; m.position.copy(P.pos); m.rotation.order = 'YXZ'; m.rotation.set(-v.pitch, v.tu ?? v.h, v.rr ?? v.roll); P.bodyYaw = v.tu ?? v.h; if (v.type === 'dragon') { const s = clamp((v.speed - 14) / 60, 0, 1); P.flyFov = s * (this.g.settings.steady ? 8 : 30); P.flyDist = s * 4.5 + (v.brl ? 0.8 : 0); P.camBank = v.bank; }
    const pp = P.parts; const vd = v.def || {};
    if (vd.pose2) vd.pose2(v, m, pp, dt);
    else if (vd.straddle) { pp.legL.rotation.set(-1.0, 0, -0.3); pp.legR.rotation.set(-1.0, 0, 0.3); pp.armL.rotation.x = -1.2; pp.armR.rotation.x = -1.2; pp.armL.rotation.z = -0.12; pp.armR.rotation.z = 0.12; }
    else if (vd.stand) { pp.legL.rotation.set(0, 0, 0); pp.legR.rotation.set(0, 0, 0); pp.armL.rotation.x = -0.9; pp.armR.rotation.x = -0.9; } // standing up in a chariot, holding the reins
    else if (vd.legsDown) { pp.legL.rotation.set(-0.55, 0, -0.32); pp.legR.rotation.set(-0.55, 0, 0.32); pp.armL.rotation.x = -0.75; pp.armR.rotation.x = -0.75; } // astride a horse
    else { pp.legL.rotation.x = -1.45; pp.legR.rotation.x = -1.45; pp.armL.rotation.x = -1.0; pp.armR.rotation.x = -1.0; }
    pp.torso.rotation.x = 0; pp.torso.position.y = pp.torso.userData.base.y;
    pp.head.rotation.y = clamp(angleDiff(v.tu ?? v.h, P.yaw + Math.PI), -1, 1); pp.head.rotation.x = clamp(-P.pitch * 0.6, -0.5, 0.5);
    m.visible = P.camMode === 'third';
    if (hit('KeyE')) { this.dismount(); return; }
    if (hit('KeyG') && v.type !== 'dragon' && !v.isAnimal) { this.packUp(v); }
  }
  update(dt) {
    const g = this.g;
    for (const v of this.list) if (v !== g.riding && !v.held && !v.falls) v.update(dt, null);
  }
  hudInfo() {
    const v = this.g.riding; if (!v || v.isAnimal || v.isRide || v.type === 'train') return null; const f = this.g.world.groundAt(v.pos.x, v.pos.z); const inv = this.g.inv;
    return { type: v.type, name: v.name, speed: Math.round(Math.hypot(v.vel.x, v.vel.z) * (v.type === 'racer' ? 7.2 : v.type === 'fighter' ? 21 : 3.6)), alt: Math.max(0, Math.round(v.pos.y - Math.max(f + 1, SEA + 1))), thr: v.thr, cells: inv.count('energy_cell'), rockets: inv.count('rocket'), tnt: inv.count('b:115'), hp: v.hp / v.maxHp, fuel: v.type === 'dragon' ? v.fire : v.fuel / 100, fuelItems: inv.count('fuel'), color: v.color, pod: v.pod, am: v.am, txt: v.txt, sail: v.ship ? v.ship.sail : 0, up: v.ship ? Math.round(v.ship.alt) : 0 };
  }
  // a friend has hit what you are riding. In a peaceful game nothing happens; otherwise it smokes, and in the end you float down on your parachute.
  // Nothing is lost: a dragon only needs a moment to catch its breath, and everything else goes back into your bag to be mended
  net(id, d) {
    if (d.k !== 'v') return false; const g = this.g, r = g.net && g.net.remotes.get(id), who = r ? r.name : 'Your friend'; if (!g.net || d.to !== g.net.myId) return true; if (d.down) { g.audio.sfx('levelup'); g.ui.banner(`You shot down ${who}!`, 'Look, a parachute!', 2600); g.addCoins(10); if (g.rail) void g.rail; return true; } const v = g.riding; if (!v || v.isRide || v.rail || v.ship || v.tf || v.race || g.settings.peaceful || v.safeT > 0) return true; const n = clamp(+d.n || 0, 0, 90), t = performance.now(); g.audio.sfx('armor', 0.8); g.shake = Math.max(g.shake || 0, 0.35); if (!(this.palT > t)) { this.palT = t + 6000; g.ui.toast(`${who} is shooting at you!`, 'fail'); }
    if (v.isDragon) { const k = Math.ceil(n * 0.3); if (v.hp - k > 0) { v.hurt(k); return true; } v.hp = Math.max(1, Math.round(v.maxHp * 0.4)); v.safeT = 12; g.audio.sfx('whimper'); g.vfx.burst('smoke', v.center ? v.center(new THREE.Vector3()) : v.pos, 16); } else if (v.isAnimal) return true; else { if (v.hp - n > 0) { v.damage(n); return true; } v.pal = true; }
    const p = v.pos.clone(); if (v.isDragon || v.isAnimal) this.dismount(true); else v.damage(999); const P = g.player; P.pos.set(p.x, p.y + 2, p.z); P.vel.set(0, 13, 0); P.onGround = false; P.tumbleT = 0.8; if (g.chute) g.chute.thrown(); g.ui.banner(`${who} has shot you down!`, v.isDragon ? 'Your dragon catches its breath and comes back to you' : 'Mend it in Craft → Repair, and take your revenge', 3400); g.war.tell({ k: 'v', to: id, down: 1 }); return true;
  }
  // wrecked: it bursts apart and you tumble out (you keep a bit of scrap)
  wreck(v) {
    if (v.def.living) { v.def.tired(v); return; } /* (an elephant only needs a rest) */ const g = this.g; const at = v.pos.clone(); at.y += 0.8; if (g.riding === v) this.dismount(true); const i = this.list.indexOf(v); if (i >= 0) this.list.splice(i, 1);
    g.combat.explodeFx(at, 0.9); g.vfx.burst('rock', at, 16, { color: [0.4, 0.4, 0.45], speed: 1.6 }); if (!(g.wrecks && g.wrecks.add(v))) v.dispose(); /* (the black wreck stays for a while) */
    if (v.rental && v.club === 'war') { if (v.onWreck) v.onWreck(v); return; }
    if (v.rental && v.club === 'sky') { g.ui.banner(`The ${v.name} needs a rest!`, 'It will be back in its place, good as new, in a moment.', 3000); if (g.skyPark) g.skyPark.wrecked(v); return; }
    if (v.rental) { g.ui.banner(`The ${v.name} sprang a leak!`, 'Don\'t worry: the Beach Club will have it fixed and back at the dock soon.', 3200); if (g.beachClub) g.beachClub.wrecked(v); return; }
    if (v.pal) { g.inv.add(v.type, 1); g.inv.wear[v.type] = v.maxHp - 1; g.inv.tank = g.inv.tank || {}; g.inv.tank[v.type] = Math.round(v.fuel); g.save && g.save(); return; }
    if (v.type === 'tank') { g.inv.add('tank', 1); g.inv.wear.tank = v.maxHp - 1; g.inv.tank = g.inv.tank || {}; g.inv.tank.tank = Math.round(v.fuel); g.ui.banner('Your tank is a wreck!', 'You drag what is left of it into your bag. Mend it in Craft → Repair, and it will roll again.', 4200); g.save && g.save(); return; }
    const scrap = v.type === 'kart' ? [['iron', 1], ['copper', 1]] : [['iron', 2], ['copper', 1]]; for (const [k, n] of scrap) g.inv.add(k, n);
    g.ui.banner(`Your ${v.name} was wrecked!`, 'You saved some scrap: iron and copper. Craft a new one in Bag → Vehicles.', 3600); g.save && g.save();
  }
  toJSON() { return this.list.filter((v) => !v.rental).map((v) => ({ t: v.type, x: +v.pos.x.toFixed(2), y: +v.pos.y.toFixed(2), z: +v.pos.z.toFixed(2), h: +v.h.toFixed(3), hp: Math.round(v.hp), f: Math.round(v.fuel), k: v.k || undefined })); }
  load(arr) { this.clear(); for (const o of arr || []) if (VDEF[o.t]) { const v = new Vehicle(this.g, o.t, o.x, o.y, o.z, o.h || 0, o.k || 0); if (o.hp != null) v.hp = clamp(o.hp, 1, v.maxHp); if (o.f != null) v.fuel = clamp(o.f, 0, 100); this.list.push(v); } }
  clear() { if (this.g.riding) this.dismount(true); for (const v of this.list) v.dispose(); this.list = []; }
}
