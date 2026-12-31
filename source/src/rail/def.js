// What a vehicle needs to know about the engine of the Island Express (rail.js moves it).
import { buildEngine } from './cars.js';
import { LOOK } from './line.js';

export const TRAIN_DEF = {
  make: (mat, k = 0) => { const e = buildEngine(mat, LOOK[k ? 'xmas' : 'classic']); e.root.userData.eng = e; return { root: e.root, parts: { body: e.root }, mesh: e.root.children[0] }; },
  seat: [0.55, 1.35, -3.7], camAt: [0, 4.3, -2.6], cam: 11.5, half: [1.5, 5], scale: 1, upd: (v, dt, c) => { if (v.rail) v.rail.control(dt, c); }, use: (v, dt, T) => { if (v.rail) v.rail.use(dt, T); }, own: true, quiet: true, stand: true, follow: false, room: 2, near: 0, hitR: 5, hitTest: () => false, net: () => [0], pose: () => 0,
};
