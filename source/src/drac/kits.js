// Things from Transylvania that you can build on any island: a painted house with a shingled roof and a carved gate, a little wooden church with a
// spire, a castle tower with a spiral staircase and a balcony to jump from, and the station of your own roller coaster (its track: coasterkit.js).
import { B, IS_CROSS } from '../blocks.js';
import { hash2 } from '../util.js';
import { Mason } from './build.js';

// the island's builder, but working on paper: u across, v from the front to the back, y up from the floor
class Paper extends Mason {
  constructor() { super({ crates: [] }); this.m = new Map(); }
  put(x, y, z, b) { this.m.set(x + ',' + y + ',' + z, b); } get(x, y, z) { return this.m.get(x + ',' + y + ',' + z) ?? B.AIR; }
  soft(x, y, z, b) { const c = this.get(x, y, z); if (c === B.AIR || IS_CROSS[c]) this.put(x, y, z, b); }
  out(put) { for (const [k, b] of this.m) { const [x, y, z] = k.split(',').map(Number); put(x, z, y, b); } }
}
export const ROM_KITS = {
  kit_romhouse: { k: 'romhouse', name: 'Transylvanian House', house: true, w: 11, d: 12, h: 13, path: 4, done: 'Bun venit acasă! Welcome home' },
  kit_church: { k: 'romchurch', name: 'Wooden Church', fun: true, w: 9, d: 14, h: 28, path: 3, done: 'Look how high the spire goes!' },
  kit_towers: { k: 'romtower', name: 'Castle Tower', house: true, w: 11, d: 11, h: 33, path: 4, done: 'Climb the stairs to the balcony… and jump! Your parachute opens by itself' },
  kit_coaster: { k: 'coaster', name: 'Roller Coaster', fun: true, track: true, w: 17, d: 7, h: 7, path: 2, done: 'Now build your track!' },
};
export const ROM_DESIGNS = {
  romhouse(put) {
    const M = new Paper(), W = 5; M.fill(-W, 0, 2, W, 0, 11, B.PLANKS); M.fill(-W, 0, 0, W, 0, 1, B.DARK_PLANKS);
    M.walls(-W, 1, 2, W, 4, 11, (x, y) => (y === 1 ? B.COBBLE : y === 4 ? B.FOLK_BAND : B.PLASTER_BLUE)); M.fill(-4, 5, 3, 4, 5, 10, B.PLANKS); M.hip(-W, 0, W, 11, 5, B.ROOF_WOOD, 1, 1); M.fill(0, 1, 2, 0, 2, 2, B.AIR);
    for (const x of [-3, 3]) { M.put(x, 2, 2, B.COSY_WINDOW); M.put(x, 1, 1, B.FLOWER_BOX); M.put(x, 2, 11, B.COSY_WINDOW); } for (const s of [-1, 1]) for (const z of [5, 8]) { M.put(s * W, 2, z, B.COSY_WINDOW); M.put(s * (W + 1), 1, z, B.FLOWER_BOX); } M.put(0, 3, 11, B.STAINED_ROSE); M.put(0, 2, 11, B.STAINED_BLUE);
    for (const x of [-W, -2, 2, W]) { M.put(x, 1, 0, B.DARK_PLANKS); M.put(x, 2, 0, B.CARVED_OAK); M.put(x, 3, 0, B.DARK_PLANKS); M.put(x, 4, 0, B.DARK_PLANKS); } for (const x of [-4, -3, 3, 4]) M.put(x, 1, 0, B.FENCE_WOOD); M.fill(-W, 4, 0, W, 4, 0, B.CARVED_OAK);
    M.fill(-4, 1, 10, -4, 10, 10, B.BRICKS); M.put(-4, 2, 10, B.MAGMA_ROCK); M.put(-3, 1, 10, B.BRICKS); M.put(4, 1, 10, B.CLOTH_WHITE); M.put(4, 1, 9, B.CLOTH_RED); M.put(4, 1, 8, B.CLOTH_RED); M.put(4, 1, 4, B.BOOKSHELF); M.put(4, 2, 4, B.BOOKSHELF); M.put(4, 1, 5, B.BOOKSHELF); M.put(-3, 1, 5, B.FENCE_WOOD); M.put(-3, 2, 5, B.CARPET_RED); M.put(-4, 1, 5, B.CARVED_OAK); M.put(-2, 1, 5, B.CARVED_OAK); for (let x = -1; x <= 1; x++) for (let z = 5; z <= 8; z++) M.put(x, 1, z, B.CARPET_RED); M.put(0, 4, 7, B.LANTERN); M.put(0, 4, 1, B.LANTERN); M.put(-4, 1, 3, B.FLOWER_BOX);
    for (let z = -4; z < 0; z++) M.put(0, 0, z, B.STREET); for (const x of [-2, 2]) M.fill(x, 1, -3, x, 3, -3, B.CARVED_OAK); M.fill(-2, 4, -3, 2, 4, -3, B.CARVED_OAK); M.fill(-3, 5, -3, 3, 5, -3, B.ROOF_WOOD); M.put(-1, 3, -3, B.DARK_PLANKS); M.put(1, 3, -3, B.DARK_PLANKS); for (const [x, b] of [[-3, B.FLOWER_RED], [-4, B.SUNFLOWER], [3, B.FLOWER_YELLOW], [4, B.SUNFLOWER]]) { M.put(x, 0, -1, B.GRASS); M.put(x, 1, -1, b === B.SUNFLOWER ? B.SUNFLOWER_STALK : b); if (b === B.SUNFLOWER) M.put(x, 2, -1, B.SUNFLOWER); } M.out(put);
  },
  romchurch(put) {
    const M = new Paper(), W = 3; M.fill(-W, 0, 0, W, 0, 13, B.PLANKS); M.walls(-W, 1, 0, W, 5, 13, (x, y) => (y === 1 ? B.COBBLE : y === 5 ? B.CARVED_OAK : B.DARK_PLANKS)); for (const x of [-W, W]) for (const z of [0, 13]) M.fill(x, 1, z, x, 5, z, B.OAK_LOG); M.gable(-W, 0, W, 13, 6, 'z', B.ROOF_WOOD, B.DARK_PLANKS, 1, 0);
    M.fill(-1, 6, 1, 1, 14, 3, (x, y, z) => (x === 0 && z === 2 ? B.AIR : y > 11 ? ((x === 0 || z === 2) ? B.AIR : B.CARVED_OAK) : B.DARK_PLANKS)); M.fill(-1, 11, 1, 1, 11, 3, B.DARK_PLANKS); M.put(0, 13, 2, B.GOLD_TRIM); M.put(0, 14, 2, B.CHAIN); M.hip(-1, 1, 1, 3, 15, B.ROOF_WOOD, 1, 1, 1); M.hip(-1, 1, 1, 3, 16, B.ROOF_WOOD, 0, 4); M.put(0, 24, 2, B.FENCE_WOOD); M.put(0, 25, 2, B.GOLD_TRIM);
    M.fill(0, 1, 0, 0, 3, 0, B.AIR); const G = [B.STAINED_BLUE, B.STAINED_RED, B.STAINED_YELLOW, B.STAINED_GREEN]; [4, 7, 10].forEach((z, i) => { for (const s of [-1, 1]) { M.put(s * W, 2, z, G[(i + (s > 0 ? 1 : 0)) & 3]); M.put(s * W, 3, z, G[(i + (s > 0 ? 3 : 2)) & 3]); } }); M.put(0, 3, 13, B.STAINED_ROSE); M.fill(0, 1, 1, 0, 1, 11, B.CARPET_RED); for (const z of [4, 6, 8]) for (const x of [-2, 2]) M.put(x, 1, z, B.DARK_PLANKS); M.fill(-1, 1, 12, 1, 1, 12, B.CARVED_OAK); M.put(-1, 2, 12, B.CANDLES); M.put(1, 2, 12, B.CANDLES); M.put(0, 5, 8, B.LANTERN); for (let z = -3; z < 0; z++) M.put(0, 0, z, B.STREET); for (const x of [-2, 2]) { M.put(x, 0, -1, B.GRASS); M.put(x, 1, -1, B.FLOWER_WHITE); } M.out(put);
  },
  romtower(put) {
    const M = new Paper(), cx = 0, cz = 5, S = (x, y, z) => (hash2(x * 3 + y * 17, z * 5 - y * 11, 5) < 0.12 ? B.MOSSY_BRICKS : y % 6 === 0 ? B.CASTLE_DARK : B.CASTLE_STONE); M.disc(cx, cz, 4, 0, B.CASTLE_DARK); M.round(cx, cz, 4, 1, 15, S); for (let y = 1; y <= 15; y++) M.disc(cx, cz, 3, y, B.AIR);
    M.spiral(cx, cz, 1, 15, B.CASTLE_STONE, B.CASTLE_DARK); M.fill(0, 1, 1, 0, 3, 1, B.AIR); M.put(0, 4, 1, B.CASTLE_DARK); for (const [x, z] of [[-1, 0], [1, 0]]) { M.put(x, 3, z, B.TORCH); } for (const [x, y, z] of [[-4, 5, 5], [4, 8, 5], [0, 11, 9], [-4, 13, 5]]) M.put(x, y, z, B.CASTLE_WINDOW); for (const [x, y, z] of [[3, 4, 5], [-3, 9, 5], [0, 13, 2]]) M.put(x, y, z, B.LANTERN);
    M.corbel(cx, cz, 5, 16, B.CASTLE_DARK); M.disc(cx, cz, 4, 16, B.PLANKS); for (const [a, c] of [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]) if (M.get(cx + a, 15, cz + c) === B.CASTLE_STONE || M.get(cx + a, 14, cz + c) === B.CASTLE_STONE || M.get(cx + a, 13, cz + c) === B.CASTLE_STONE) M.put(cx + a, 16, cz + c, B.AIR); M.put(cx, 16, cz, B.CASTLE_DARK);
    M.round(cx, cz, 5, 17, 20, (x, y, z) => (y === 20 ? B.CASTLE_DARK : S(x, y, z))); M.spire(cx, cz, 5, 21, B.ROOF_DARK, 2); M.put(cx, 33, cz, B.GOLD_TRIM); for (const [x, z, b] of [[-5, 5, B.STAINED_RED], [5, 5, B.STAINED_BLUE], [0, 10, B.STAINED_ROSE]]) { M.put(x, 18, z, b); M.put(x, 19, z, b); } M.fill(0, 17, 0, 0, 19, 0, B.AIR); M.put(3, 17, 7, B.BOOKSHELF); M.put(3, 18, 7, B.CANDLES); M.put(-3, 17, 7, B.CLOTH_RED); M.put(-3, 17, 8, B.CLOTH_WHITE); M.put(2, 17, 8, B.CASTLE_DARK); M.put(0, 20, 8, B.LANTERN); M.put(-3, 17, 2, B.FENCE_IRON); M.put(-3, 18, 2, B.CANDLES);
    for (let x = -1; x <= 1; x++) for (let z = -2; z <= -1; z++) { M.put(x, 16, z, B.CASTLE_DARK); } M.put(0, 16, 0, B.CASTLE_DARK); for (const x of [-1, 1]) { M.put(x, 15, -1, B.CASTLE_DARK); for (const z of [-2, -1]) M.put(x, 17, z, B.FENCE_IRON); } /* the balcony: open at the front */ for (const x of [-1, 1]) M.fill(x, 12, 0, x, 14, 0, B.CLOTH_RED); for (let z = -3; z < 1; z++) M.put(0, 0, z, B.STREET); M.out(put);
  },
  // the station: platform and roof on this side, the track behind it (it runs from left to right)
  coaster(put) {
    const M = new Paper(); for (let x = -8; x <= 8; x++) { for (let z = 0; z <= 2; z++) { M.put(x, 0, z, B.PAVING); if (z) M.put(x, 1, z, z === 2 ? B.CASTLE_STONE : B.PLANKS); } for (let z = 3; z <= 5; z++) M.put(x, 0, z, B.GRAVEL); M.put(x, 0, 6, B.PAVING); M.put(x, 1, 6, B.FENCE_WOOD); } for (const x of [-7, -2, 2, 7]) { M.fill(x, 2, 0, x, 1, 0, B.CARVED_OAK); M.fill(x, 1, 0, x, 4, 0, B.CARVED_OAK); M.fill(x, 1, 6, x, 4, 6, B.CARVED_OAK); } for (let x = -8; x <= 8; x++) if (Math.abs(x) > 2 && Math.abs(x) !== 7) M.put(x, 1, 0, B.FENCE_WOOD);
    for (let x = -8; x <= 8; x++) for (let z = -1; z <= 7; z++) M.put(x, 5, z, (x & 1) ? B.CLOTH_YELLOW : B.CLOTH_BLUE); for (let x = -8; x <= 8; x++) for (let z = 1; z <= 5; z++) M.put(x, 6, z, (x & 1) ? B.CLOTH_YELLOW : B.CLOTH_BLUE); for (let x = -8; x <= 8; x++) for (let z = 1; z <= 5; z++) M.put(x, 5, z, B.AIR); for (const x of [-5, 0, 5]) { M.put(x, 5, 1, B.LANTERN); } M.out(put);
  },
};
