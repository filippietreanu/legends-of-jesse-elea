// The three coasters of Moonlight Park and the railway round the island, piece by piece (see tracks.js for what the pieces mean).
// y is the height of the rails. The park's ground is at 36, so people walk at 37; platforms are one block higher.
import { Track } from './tracks.js';
import { TRAIN, STOPS } from './plan.js';
const W = -Math.PI / 2, E = Math.PI / 2, S = 0, N = Math.PI; // which way a track sets off

export const COASTERS = {
  // for little ones: gentle hills, never upside down
  bear: { name: 'The Little Bear', at: [313, 38.4, 274], yaw: W, cars: 5, v0: 3.4, chain: 3.4, min: 4.6, drag: 0.004, slow: 4.5, stop: 6, lean: 0.6, look: 'wood', pieces: [
    { k: 'flat', len: 12, tag: 'station' }, { k: 'ramp', dy: 12.5, a: 34, r1: 6, r2: 5, tag: 'chain' }, { k: 'turn', a: -180, r: 6, bank: 14 }, { k: 'ramp', dy: -10.6, a: 42, r1: 5, r2: 8 }, { k: 'hill', h: 4.6, len: 17 }, { k: 'turn', a: 180, r: 6, dy: 1.2, bank: 30 }, { k: 'hill', h: 3.4, len: 15 }, { k: 'hill', h: 2.7, len: 13 }, { k: 'to', dy: 1.4, len: 6 }, { k: 'turn', a: -180, r: 5, dy: -0.6, bank: 28 }, { k: 'to', dy: -3.9, len: 10 }, { k: 'hill', h: 2.3, len: 13 }, { k: 'hill', h: 1.7, len: 11 }, { k: 'flat', len: 4 }, { k: 'turn', a: -180, r: 17, bank: 24, tag: 'brake' }, { k: 'home', tag: 'brake' }] },
  // fast steel: a tall lift, a steep drop, two loops and a corkscrew
  zmeu: { name: 'Zmeul the Dragon', at: [294.5, 38.4, 217], yaw: N, cars: 6, v0: 4, chain: 4.6, min: 6, drag: 0.0012, slow: 6, stop: 12, look: 'steel', pieces: [
    { k: 'flat', len: 12, tag: 'station' }, { k: 'ramp', dy: 36, a: 52, r1: 7, r2: 6, tag: 'chain' }, { k: 'turn', a: -180, r: 6, bank: 16 }, { k: 'ramp', dy: -36.2, a: 76, r1: 5, r2: 13, tag: 'drop' }, { k: 'loop', r: 8.2, shift: 3.6 }, { k: 'turn', a: 180, r: 8, dy: 15, bank: 64 }, { k: 'cork', r: 3.4, len: 33 }, { k: 'turn', a: 180, r: 5, dy: -1, bank: 60 }, { k: 'ramp', dy: -14, a: 58, r1: 6, r2: 10 }, { k: 'loop', r: 6.4, shift: 3.2 }, { k: 'flat', len: 18 }, { k: 'turn', a: -90, r: 8, dy: 0.2, bank: 50, tag: 'brake' }, { k: 'flat', len: 8.5, tag: 'brake' }, { k: 'home', tag: 'brake', k1: 0.5, k2: 0.5 }] },
  // the night ride: a launch out of the park, once round Dracula's castle, down into the gorge and under the old stone bridge
  bat: { name: 'Night of the Bats', at: [238, 38.4, 197], yaw: N, cars: 5, v0: 4.5, boost: 27, push: 22, min: 9, drag: 0.0010, slow: 6, stop: 13, lean: 0.85, look: 'bat', pieces: [
    { k: 'flat', len: 12, tag: 'station' }, { k: 'flat', len: 15, tag: 'boost' }, { k: 'ramp', dy: 25, a: 48, r1: 9, r2: 10 }, { k: 'path', lead: 10, pts: [[231, 65, 124], [214, 65.5, 117], [198, 65, 113]] }, { k: 'roll', len: 15 }, { k: 'path', lead: 12, pts: [[168, 66, 104], [156, 69, 90], [140, 71, 77], [118, 70, 73], [96, 68, 79], [85, 65, 95], [84, 60, 113], [91, 52, 130], [106, 42, 142], [126, 36.4, 148], [148, 35.6, 147], [168, 35.6, 144], [188, 35.8, 140], [206, 38, 139], [221, 45, 143], [231, 52, 154], [231, 52, 168], [226, 47, 181], [225.6, 41, 192], [226, 39.6, 199]] }, { k: 'turn', a: 180, r: 6, dy: -1.2, bank: 40, tag: 'brake' }, { k: 'home', tag: 'brake' }] },
};
export const trackOf = (k) => { const o = COASTERS[k]; return o._t || (o._t = new Track(o)); };
// the fast train: about 20 blocks a second between stations, and it slows down properly for each of them
let rail = null; export function railTrack() {
  if (rail) return rail; rail = new Track({ at: [TRAIN[0][0], TRAIN[0][2] + 0.45, TRAIN[0][1]], yaw: E, v0: 14, min: 14, drag: 0, lean: 0.25, pieces: [{ k: 'path', pts: [...TRAIN.slice(1), TRAIN[0]].map((p) => [p[0], p[2] + 0.45, p[1]]), lead: 20 }] });
  rail.stops = STOPS.map((q) => { const p = TRAIN[q.i]; return { name: q.name, s: rail.nearest(p[0], p[1])[0], x: p[0], z: p[1], y: p[2] }; }); const L = rail.len; rail.retime((s) => { let d = 1e9; for (const q of rail.stops) { let e = Math.abs(s - q.s); e = Math.min(e, L - e); d = Math.min(d, e); } return Math.min(21, Math.sqrt(2 * 4.2 * d) + 0.7); }); return rail;
}
