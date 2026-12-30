// Houses and your base. Craft a house kit (Craft → Houses) from blocks you mined and crafted, aim at the
// ground and it builds itself in front of you. Your first house becomes your base: night monsters don't come near,
// weapons and explosions can't break what you built (you can still change it block by block), you wake up there if
// you get knocked out, and pets you send home go there. A kennel, a cat house, a dragon roost and a fenced pet garden
// give each pet its own place at the base.
import * as THREE from 'three';
import { B, IS_SOLID, ITEMS, isLeaves, isLog, BLOCKS } from './blocks.js';
import { W, D, H, SEA } from './world.js';
import { rand } from './util.js';
import { ROM_DESIGNS, ROM_KITS } from './drac/kits.js';

// w = width (across), d = depth (front to back), h = how tall it gets above the floor
export const KITS = {
  kit_cabin: { k: 'cabin', name: 'Cozy Cabin', house: true, w: 7, d: 7, h: 10 },
  kit_cottage: { k: 'cottage', name: 'Stone Cottage', house: true, w: 7, d: 7, h: 11 },
  kit_longhouse: { k: 'longhouse', name: 'Viking Longhouse', house: true, w: 7, d: 11, h: 10 },
  kit_kennel: { k: 'kennel', name: 'Dog Kennel', pet: 'hera', w: 3, d: 3, h: 6 },
  kit_cathouse: { k: 'cathouse', name: 'Cat House', pet: 'cats', w: 3, d: 3, h: 8 },
  kit_roost: { k: 'roost', name: 'Dragon Roost', pet: 'dragon', w: 7, d: 7, h: 11 },
  kit_garden: { k: 'garden', name: 'Pet Garden', pet: 'garden', w: 11, d: 11, h: 3 },
  // fun builds: a treehouse (it can be your base too), a lighthouse to climb, a bouncy castle and a swimming pool
  kit_treehouse: { k: 'treehouse', name: 'Treehouse', house: true, w: 9, d: 9, h: 15, path: 3, soil: true, done: 'Climb the stairs round the trunk!' },
  kit_lighthouse: { k: 'lighthouse', name: 'Lighthouse', fun: true, w: 7, d: 7, h: 19, done: 'Climb the spiral stairs up to the light!' },
  kit_bouncy: { k: 'bouncy', name: 'Bouncy Castle', fun: true, w: 7, d: 7, h: 6, done: 'Jump in and bounce sky high!' },
  kit_pool: { k: 'pool', name: 'Swimming Pool', fun: true, w: 11, d: 9, h: 4, dig: 2, done: 'Jump in for a swim, or try the bouncy diving board!' },
  // Dino Island: a snow-brick igloo (Granny Tundra teaches you how)
  kit_igloo: { k: 'igloo', name: 'Igloo', house: true, w: 9, d: 11, h: 6, done: 'Crawl in through the tunnel. Snug as a bug!' },
  // v1.14: your own castle, and a steel bunker deep underground (safe from the Mega Nuke!)
  kit_castle: { k: 'castle', name: 'Castle', house: true, w: 11, d: 11, h: 9, done: 'Climb the steps up to the battlements!' },
  kit_bunker: { k: 'bunker', name: 'Bunker', fun: true, w: 7, d: 11, h: 3, dig: 7, done: 'Go down the steps. Nothing can hurt you in a bunker, not even a Mega Nuke!' },
  // Transylvania: a painted house, a wooden church, a castle tower and your own roller coaster
  ...ROM_KITS,
};
const BY_K = Object.fromEntries(Object.entries(KITS).map(([item, v]) => [v.k, Object.assign({ item }, v)]));
const tv = new THREE.Vector3();
const FLOWERS = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_WHITE, B.FLOWER_PINK];

// a gable roof running front to back over a building `hw` blocks either side of the middle, starting at height y0
function gable(put, hw, d, y0, roof, fill, over = 1) {
  for (let k = 0; k <= hw + over; k++) {
    const y = y0 + k; const off = hw + over - k;
    for (let v = -over; v < d + over; v++) { put(-off, v, y, roof); if (off) put(off, v, y, roof); }
    if (off > 0 && fill) for (const v of [0, d - 1]) for (let u = -off + 1; u < off; u++) put(u, v, y, fill);
  }
}
// every design writes blocks with put(u, v, y, block): u across (0 = middle), v from the front wall (0) to the back,
// y up from the floor (0 = the floor itself)
const DESIGNS = {
  ...ROM_DESIGNS,
  cabin(put, hash) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.PLANKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; const corner = Math.abs(u) === hw && (v === 0 || v === d - 1); for (let y = 1; y <= 4; y++) put(u, v, y, corner ? B.OAK_LOG : y === 4 ? B.OAK_LOG : B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR);
    for (const u of [-2, 2]) put(u, 0, 2, B.GLASS); for (const s of [-1, 1]) { put(s * hw, 2, 2, B.GLASS); put(s * hw, 4, 2, B.GLASS); } put(-1, d - 1, 2, B.GLASS); put(1, d - 1, 2, B.GLASS);
    gable(put, hw, d, 5, B.DARK_PLANKS, B.PLANKS);
    put(-2, 4, 1, B.CLOTH_RED); put(-2, 5, 1, B.CLOTH_WHITE); put(2, 5, 1, B.BOOKSHELF); put(2, 5, 2, B.LANTERN); put(1, 5, 1, B.BOOKSHELF);
    put(0, 2, 0, B.CLOTH_YELLOW); put(0, 3, 0, B.CLOTH_YELLOW); put(2, 2, 1, B.PLANKS); put(2, 2, 2, B.LANTERN);
    for (const u of [-1, 1]) put(u, -1, 1, B.TORCH); for (let v = -3; v <= -1; v++) put(0, v, 0, B.GRAVEL);
    void hash;
  },
  cottage(put) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.STONE_BRICKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; for (let y = 1; y <= 4; y++) put(u, v, y, y === 1 ? B.COBBLE : B.STONE_BRICKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR);
    for (const u of [-2, 2]) put(u, 0, 2, B.GLASS); for (const s of [-1, 1]) put(s * hw, 3, 2, B.GLASS); put(-1, d - 1, 2, B.GLASS);
    gable(put, hw, d, 5, B.DARK_PLANKS, B.STONE_BRICKS);
    // a fireplace with a chimney poking through the roof
    put(2, 5, 1, B.BRICKS); put(1, 5, 1, B.BRICKS); put(2, 4, 1, B.BRICKS); put(2, 5, 2, B.LANTERN); for (let y = 3; y <= 11; y++) put(2, 5, y, B.BRICKS);
    put(-2, 4, 1, B.CLOTH_BLUE); put(-2, 5, 1, B.CLOTH_WHITE); put(-2, 2, 1, B.BOOKSHELF); put(-2, 2, 2, B.LANTERN);
    for (let v = 1; v <= 4; v++) put(0, v, 0, B.CLOTH_RED); for (let v = -3; v <= -1; v++) put(0, v, 0, B.COBBLE); for (const u of [-1, 1]) put(u, -1, 1, B.FLOWER_RED);
  },
  longhouse(put) {
    const hw = 3, d = 11;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, B.DARK_PLANKS);
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) { const edge = Math.abs(u) === hw || v === 0 || v === d - 1; if (!edge) continue; const corner = Math.abs(u) === hw && (v === 0 || v === d - 1); for (let y = 1; y <= 3; y++) put(u, v, y, corner ? B.PINE_LOG : y === 3 ? B.CARVED_WOOD : B.DARK_PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR); put(-1, 0, 1, B.CARVED_WOOD); put(1, 0, 1, B.CARVED_WOOD); put(-1, 0, 2, B.CARVED_WOOD); put(1, 0, 2, B.CARVED_WOOD);
    // round shields on the walls
    for (const v of [3, 7]) { put(-hw, v, 2, B.CLOTH_RED); put(hw, v, 2, B.CLOTH_BLUE); }
    gable(put, hw, d, 4, B.THATCH, B.DARK_PLANKS);
    put(0, -1, 9, B.CARVED_WOOD); put(0, -1, 10, B.CARVED_WOOD); put(0, d, 9, B.CARVED_WOOD); put(0, d, 10, B.CARVED_WOOD);
    // a fire pit in the middle and benches down the sides
    for (const [u, v] of [[-1, 5], [1, 5], [0, 4], [0, 6]]) put(u, v, 0, B.COBBLE); put(0, 5, 1, B.LANTERN);
    for (let v = 2; v <= 8; v++) { if (v === 5) continue; put(-2, v, 1, B.PLANKS); put(2, v, 1, B.PLANKS); }
    put(-2, 9, 1, B.CLOTH_RED); put(-2, 9, 2, B.AIR); put(2, 9, 1, B.CLOTH_BLUE);
    for (const u of [-1, 1]) put(u, -1, 1, B.TORCH);
  },
  kennel(put) {
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 0, B.PLANKS);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) { if (Math.abs(u) < 1 && v === 1) continue; for (let y = 1; y <= 2; y++) put(u, v, y, B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 1, 0, B.CLOTH_YELLOW);
    gable(put, 1, 3, 3, B.CLOTH_RED, B.PLANKS);
    put(1, -1, 1, B.FLOWER_YELLOW);
  },
  cathouse(put) {
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 0, B.PLANKS);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) { if (Math.abs(u) < 1 && v === 1) continue; for (let y = 1; y <= 2; y++) put(u, v, y, B.PLANKS); }
    put(0, 0, 1, B.AIR); put(0, 1, 0, B.CLOTH_PINK);
    for (let u = -1; u <= 1; u++) for (let v = 0; v < 3; v++) put(u, v, 3, (u + v) % 2 ? B.CLOTH_PINK : B.CLOTH_PURPLE);
    for (const u of [-1, 1]) for (const v of [0, 2]) { put(u, v, 4, B.OAK_LOG); put(u, v, 5, B.OAK_LOG); }
    gable(put, 1, 3, 6, B.CLOTH_PURPLE, null);
    // a scratching post to climb
    for (let y = 1; y <= 3; y++) put(2, 1, y, B.CANVAS); put(-2, -1, 1, B.FLOWER_PINK);
  },
  roost(put) {
    const hw = 3, d = 7;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) put(u, v, 0, Math.abs(u) === hw || v === 0 || v === d - 1 ? B.COBBLE : B.THATCH);
    for (const u of [-hw, hw]) for (const v of [0, d - 1]) for (let y = 1; y <= 5; y++) put(u, v, y, B.OAK_LOG);
    for (const u of [-hw, hw]) for (let v = 0; v < d; v++) put(u, v, 5, B.OAK_LOG);
    gable(put, hw, d, 6, B.THATCH, null);
    // a straw nest with soft golden cushions to sleep on
    for (let u = -2; u <= 2; u++) for (let v = 1; v <= 5; v++) { const r = Math.hypot(u, v - 3); if (r > 1.6 && r < 2.6) put(u, v, 1, B.THATCH); }
    for (const [u, v] of [[0, 3], [-1, 3], [1, 3], [0, 2], [0, 4]]) put(u, v, 0, B.CLOTH_YELLOW);
    put(-hw, -1, 1, B.TORCH); put(hw, -1, 1, B.TORCH);
  },
  // a dome of snow bricks with a crawl tunnel at the front, ice windows and a cosy inside
  igloo(put) {
    const R = 4.5, cv = 6;
    for (let u = -4; u <= 4; u++) for (let v = 1; v <= 11; v++) {
      if (Math.hypot(u, v - cv) > R) continue; put(u, v, 0, B.SNOW_BRICK);
      for (let y = 1; y <= 4; y++) { const r = Math.hypot(u, v - cv, y * 1.1); if (r > R) continue; put(u, v, y, r > R - 1.15 ? B.SNOW_BRICK : B.AIR); }
    }
    for (let v = 0; v <= 2; v++) for (const u of [-1, 0, 1]) { put(u, v, 0, B.SNOW_BRICK); for (let y = 1; y <= 3; y++) put(u, v, y, Math.abs(u) === 1 || y === 3 ? B.SNOW_BRICK : B.AIR); }
    put(0, 2, 1, B.AIR); put(0, 2, 2, B.AIR);
    for (const u of [-3, 3]) put(u, cv, 2, B.ICE); put(0, 10, 2, B.ICE);
    for (const [u, v] of [[-1, 5], [0, 5], [1, 5], [-1, 6], [0, 6], [1, 6], [-1, 7], [0, 7], [1, 7]]) put(u, v, 0, B.CLOTH_WHITE);
    put(-2, 7, 1, B.CLOTH_RED); put(-2, 8, 1, B.CLOTH_WHITE); put(2, 8, 1, B.BOOKSHELF); put(0, cv, 3, B.LANTERN);
    for (const u of [-2, 2]) put(u, -1, 1, B.LANTERN);
  },
  // a little stone castle: walls with battlements, four corner towers, a courtyard and a great hall with a flat roof
  castle(put) {
    const S = B.STONE_BRICKS, C = B.COBBLE;
    for (let u = -5; u <= 5; u++) for (let v = 0; v <= 10; v++) {
      const wall = Math.abs(u) === 5 || v === 0 || v === 10; put(u, v, 0, wall ? C : v >= 5 ? B.PLANKS : B.GRAVEL);
      if (wall) { for (let y = 1; y <= 5; y++) put(u, v, y, y === 1 ? C : S); if ((u + v + 20) % 2 === 0) put(u, v, 6, S); }
    }
    for (const su of [-1, 1]) for (const v0 of [0, 9]) for (const du of [4, 5]) for (const dv of [0, 1]) { const u = su * du, v = v0 + dv; for (let y = 1; y <= 7; y++) put(u, v, y, y === 1 ? C : S); if ((du + dv) % 2 === 0) put(u, v, 8, S); }
    for (const v of [1, 2, 3, 4, 5, 6, 7, 8]) for (const su of [-1, 1]) put(su * 4, v, 4, B.PLANKS);
    for (let u = -3; u <= 3; u++) { put(u, 1, 4, B.PLANKS); put(u, 9, 4, B.PLANKS); }
    for (const u of [-1, 0, 1]) for (let y = 1; y <= 3; y++) put(u, 0, y, B.AIR);
    for (let k = 0; k <= 3; k++) for (let y = 1; y <= k + 1; y++) put(-3, 1 + k, y, C);
    // the great hall
    for (let u = -3; u <= 3; u++) for (let v = 5; v <= 9; v++) { const edge = Math.abs(u) === 3 || v === 5 || v === 9; for (let y = 1; y <= 4; y++) put(u, v, y, edge ? S : B.AIR); put(u, v, 5, S); }
    for (let y = 1; y <= 2; y++) put(0, 5, y, B.AIR); for (const u of [-2, 2]) put(u, 5, 2, B.GLASS); put(-3, 7, 2, B.GLASS); put(3, 7, 2, B.GLASS);
    put(-2, 8, 1, B.CLOTH_RED); put(-2, 7, 1, B.CLOTH_WHITE); put(2, 8, 1, B.BOOKSHELF); put(1, 8, 1, B.PLANKS); put(1, 8, 2, B.LANTERN); put(0, 7, 4, B.LANTERN);
    for (const u of [-1, 1]) for (let y = 2; y <= 3; y++) put(u, 9, y, y === 3 ? B.CLOTH_BLUE : B.CLOTH_RED);
    for (let y = 6; y <= 10; y++) put(0, 7, y, B.OAK_LOG); for (let y = 9; y <= 10; y++) { put(1, 7, y, B.CLOTH_RED); put(2, 7, y, B.CLOTH_YELLOW); }
    for (const u of [-2, 2]) put(u, -1, 1, B.TORCH);
  },
  // a steel room deep underground: steps go down from a little hatch hut at the front
  bunker(put) {
    const S = B.BUNKER_STEEL;
    for (let u = -3; u <= 3; u++) for (let v = 4; v <= 10; v++) for (let y = -6; y <= -2; y++) { const inner = Math.abs(u) <= 2 && v >= 5 && v <= 9 && y >= -5 && y <= -3; put(u, v, y, inner ? B.AIR : S); }
    for (let k = 0; k <= 3; k++) { const top = -(k + 1); for (let y = -6; y <= 0; y++) { put(0, k, y, y <= top ? S : B.AIR); for (const su of [-1, 1]) put(su, k, y, S); } }
    put(0, 4, -5, S); put(0, 4, -4, B.AIR); put(0, 4, -3, B.AIR);
    for (let v = 0; v <= 3; v++) for (const su of [-1, 1]) for (let y = 1; y <= 2; y++) put(su, v, y, (v + y) % 2 ? S : B.CLOTH_YELLOW);
    for (let y = 1; y <= 2; y++) for (const u of [-1, 0, 1]) put(u, 4, y, S);
    for (let v = 0; v <= 4; v++) for (const u of [-1, 0, 1]) put(u, v, 3, S); put(0, 2, 3, B.LAMP_GOLD);
    for (const su of [-1, 1]) { put(su * 2, 8, -5, B.CLOTH_BLUE); put(su * 2, 9, -5, B.CLOTH_WHITE); put(su * 2, 8, -3, B.CLOTH_GREEN); put(su * 2, 9, -3, B.CLOTH_WHITE); }
    put(0, 8, -5, B.PLANKS); put(0, 8, -4, B.LANTERN); put(-2, 5, -5, B.BOOKSHELF); put(0, 7, -3, B.LANTERN);
    for (const su of [-1, 1]) put(su * 2, -1, 1, B.TORCH);
  },
  // a hut up in a big tree: walk under it, climb the steps that go round the trunk, and come out on the deck
  treehouse(put) {
    const trunk = (u, v) => Math.abs(u) <= 1 && v >= 3 && v <= 5;
    for (let u = -5; u <= 5; u++) for (let v = -1; v <= 9; v++) put(u, v, 0, B.GRASS);
    // the trunk (3×3, with roots at the bottom), right up through the hut into the leafy top
    for (let u = -1; u <= 1; u++) for (let v = 3; v <= 5; v++) for (let y = 1; y <= 13; y++) put(u, v, y, B.OAK_LOG);
    for (const [u, v] of [[-2, 4], [-2, 5], [0, 6], [-1, 6]]) put(u, v, 1, B.OAK_LOG);
    // stilts at the corners of the deck
    for (const u of [-5, 5]) for (const v of [-1, 9]) for (let y = 1; y <= 5; y++) put(u, v, y, B.OAK_LOG);
    // the floor of the hut and the deck all round it, with a hole where the steps come up
    for (let u = -5; u <= 5; u++) for (let v = -1; v <= 9; v++) if (!trunk(u, v)) put(u, v, 6, B.PLANKS);
    // the steps go round the trunk, one block higher each time (you hop up them like stairs)
    for (const [u, v, y] of [[1, 2, 1], [2, 2, 2], [2, 3, 3], [2, 4, 4], [2, 5, 5]]) put(u, v, y, B.DARK_PLANKS);
    put(2, 4, 6, B.AIR); put(2, 5, 6, B.AIR);
    // a railing round the deck (with a gap at the front you can jump down from)
    for (let u = -5; u <= 5; u++) for (let v = -1; v <= 9; v++) { const edge = Math.abs(u) === 5 || v === -1 || v === 9; if (edge && !(v === -1 && Math.abs(u) <= 1)) put(u, v, 7, (u + v) % 2 ? B.PLANKS : B.OAK_LOG); }
    // the hut: walls with windows, and a door out onto the front deck
    for (let u = -3; u <= 3; u++) for (let v = 1; v <= 7; v++) {
      const edge = Math.abs(u) === 3 || v === 1 || v === 7; if (!edge) continue; const corner = Math.abs(u) === 3 && (v === 1 || v === 7);
      for (let y = 7; y <= 9; y++) put(u, v, y, corner ? B.OAK_LOG : y === 8 && (v === 4 || (v === 7 && Math.abs(u) !== 1) || (v === 1 && Math.abs(u) === 1)) ? B.GLASS : B.PLANKS);
    }
    put(0, 1, 7, B.AIR); put(0, 1, 8, B.AIR);
    // a flat roof, then a big round crown of leaves on top
    for (let u = -3; u <= 3; u++) for (let v = 1; v <= 7; v++) if (!trunk(u, v)) put(u, v, 10, B.DARK_PLANKS);
    for (let u = -5; u <= 5; u++) for (let v = -1; v <= 9; v++) for (let y = 11; y <= 15; y++) {
      const r = Math.hypot(u / 5.2, (v - 4) / 5.2, (y - 12) / 3.2); if (r > 1 || (trunk(u, v) && y <= 13)) continue;
      if (r > 0.86 && ((u * 7 + v * 13 + y * 5) % 4 + 4) % 4 === 0) continue; put(u, v, y, B.OAK_LEAVES);
    }
    // inside (in the corner by the steps, so the way round to the door stays clear): a bed, a bookshelf, lanterns and a rug
    put(2, 3, 7, B.CLOTH_GREEN); put(2, 2, 7, B.CLOTH_WHITE); put(1, 2, 7, B.BOOKSHELF); put(1, 2, 8, B.LANTERN);
    for (const [u, v] of [[-2, 6], [0, 2], [2, 6]]) put(u, v, 9, B.LANTERN);
    for (const [u, v] of [[-2, 3], [-2, 4], [-2, 5], [0, 6], [1, 6], [-1, 6], [-1, 2], [0, 2]]) put(u, v, 6, B.CLOTH_RED);
    // a path to the steps, and lights at the bottom
    for (let v = -3; v <= 1; v++) put(0, v, 0, B.GRAVEL); put(-1, 2, 1, B.LANTERN); put(-2, -3, 1, B.TORCH); put(2, -3, 1, B.TORCH);
  },
  // a red and white striped tower: spiral steps go round a middle pillar all the way up to the gallery and its light
  lighthouse(put) {
    const ring = (u, v) => Math.hypot(u, v - 3);
    for (let u = -3; u <= 3; u++) for (let v = 0; v <= 6; v++) { const r = ring(u, v); if (r < 3.4) put(u, v, 0, r > 2.2 ? B.STONE_BRICKS : B.POLISHED_MARBLE); }
    const top = 14;
    for (let u = -3; u <= 3; u++) for (let v = 0; v <= 6; v++) {
      const r = ring(u, v); if (r <= 2.2 || r >= 3.4) continue;
      for (let y = 1; y < top; y++) put(u, v, y, y <= 2 ? B.STONE_BRICKS : Math.floor((y - 3) / 3) % 2 ? B.CLOTH_WHITE : B.CLOTH_RED);
    }
    // little windows on the way up, and the door at the front
    for (const [u, v, y] of [[3, 3, 5], [-3, 3, 8], [0, 6, 11], [3, 3, 11], [-3, 3, 4], [0, 6, 6]]) put(u, v, y, B.GLASS);
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR); put(-1, 0, 3, B.LANTERN); put(1, 0, 3, B.LANTERN);
    // the middle pillar, and steps that go round it one block higher each time
    for (let y = 1; y <= top + 1; y++) put(0, 3, y, B.STONE_BRICKS);
    const seq = [[0, 2], [1, 2], [1, 3], [1, 4], [0, 4], [-1, 4], [-1, 3], [-1, 2]];
    for (let k = 0; k < top - 1; k++) { const [u, v] = seq[k % 8]; put(u, v, k + 1, B.PLANKS); }
    // the gallery floor (with a hole where the steps come up) and a railing round the edge
    const last = [seq[(top - 2) % 8], seq[(top - 3) % 8]];
    for (let u = -3; u <= 3; u++) for (let v = 0; v <= 6; v++) {
      const r = ring(u, v); if (r >= 3.4) continue; if (last.some(([a, b]) => a === u && b === v)) continue; if (u === 0 && v === 3) continue;
      put(u, v, top, r > 2.2 ? B.STONE_BRICKS : B.PLANKS); if (r > 2.7) put(u, v, top + 1, (u + v) % 2 ? B.CLOTH_WHITE : B.CLOTH_RED);
    }
    // the light: a glowing gold lamp on the pillar under a red cap
    put(0, 3, top + 2, B.LAMP_GOLD); put(0, 3, top + 3, B.LAMP_GOLD);
    for (let u = -2; u <= 2; u++) for (let v = 1; v <= 5; v++) { const r = ring(u, v); if (r < 2.3) put(u, v, top + 4, B.CLOTH_RED); if (r < 1.3) put(u, v, top + 5, B.CLOTH_RED); }
    put(0, 3, top + 4, B.LAMP_GOLD);
    for (const [u, v] of [[-2, 3], [2, 3], [0, 1], [0, 5]]) { put(u, v, top + 2, B.OAK_LOG); put(u, v, top + 3, B.OAK_LOG); }
  },
  // a castle with cloth walls and turrets, and a floor of bounce pads
  bouncy(put) {
    const C = [B.CLOTH_RED, B.CLOTH_YELLOW, B.CLOTH_BLUE, B.CLOTH_GREEN, B.CLOTH_PINK, B.CLOTH_ORANGE];
    for (let u = -3; u <= 3; u++) for (let v = 0; v <= 6; v++) {
      const edge = Math.abs(u) === 3 || v === 0 || v === 6; const corner = Math.abs(u) === 3 && (v === 0 || v === 6);
      if (!edge) { put(u, v, 0, B.BOUNCE_PAD); continue; }
      put(u, v, 0, B.CLOTH_WHITE);
      const hgt = corner ? 5 : (u + v) % 2 ? 3 : 2; for (let y = 1; y <= hgt; y++) put(u, v, y, C[(Math.abs(u) + v + y) % C.length]);
      if (corner) put(u, v, 6, u < 0 ? B.LAMP_PINK : B.LAMP_CYAN);
    }
    // the way in at the front, with a soft step
    put(0, 0, 1, B.AIR); put(0, 0, 2, B.AIR); put(0, 0, 3, B.AIR); put(0, -1, 0, B.CLOTH_PINK);
    put(-1, 0, 3, B.CLOTH_YELLOW); put(1, 0, 3, B.CLOTH_YELLOW); put(0, 0, 4, B.STAR);
  },
  // a pool with a shallow end and a deep end, a deck with sun loungers and umbrellas, and a bouncy diving board
  pool(put) {
    for (let u = -5; u <= 5; u++) for (let v = 0; v <= 8; v++) {
      const water = Math.abs(u) <= 3 && v >= 1 && v <= 7;
      if (!water) { put(u, v, 0, B.POLISHED_MARBLE); for (const y of [-1, -2]) if (Math.abs(u) <= 4 && v >= 0 && v <= 8) put(u, v, y, B.LAPIS_TILE); continue; }
      const deep = v >= 3; put(u, v, 0, B.WATER);
      if (deep) { put(u, v, -1, B.WATER); put(u, v, -2, B.LAPIS_TILE); } else put(u, v, -1, B.LAPIS_TILE);
    }
    // sun loungers and umbrellas on the side decks
    for (const s of [-1, 1]) {
      for (const v of [2, 5]) { put(s * 5, v, 1, s < 0 ? B.CLOTH_CYAN : B.CLOTH_YELLOW); put(s * 5, v + 1, 1, s < 0 ? B.CLOTH_CYAN : B.CLOTH_YELLOW); }
      put(s * 5, 4, 1, B.OAK_LOG); put(s * 5, 4, 2, B.OAK_LOG); for (let v = 3; v <= 5; v++) put(s * 5, v, 3, s < 0 ? B.CLOTH_RED : B.CLOTH_BLUE); put(s * 4, 4, 3, B.CLOTH_WHITE); put(s * 6, 4, 3, B.CLOTH_WHITE);
    }
    // the diving board at the deep end: hop up the steps, walk out, and the bounce pad on the end flings you into the water
    put(-1, 8, 1, B.STONE_BRICKS); put(0, 8, 1, B.STONE_BRICKS); put(0, 8, 2, B.STONE_BRICKS); put(0, 7, 2, B.PLANKS); put(0, 6, 2, B.BOUNCE_PAD);
    // lamps at the corners
    for (const u of [-5, 5]) for (const v of [0, 8]) put(u, v, 1, B.LAMP_CYAN);
  },
  garden(put, hash) {
    const hw = 5, d = 11;
    for (let u = -hw; u <= hw; u++) for (let v = 0; v < d; v++) {
      const edge = Math.abs(u) === hw || v === 0 || v === d - 1; put(u, v, 0, B.GRASS);
      if (edge) { if (v === 0 && Math.abs(u) <= 1) continue; put(u, v, 1, (u + v) % 2 === 0 ? B.OAK_LOG : B.PLANKS); continue; }
      const h = hash(u, v); if (h < 0.1) put(u, v, 1, FLOWERS[Math.floor(h * 50) % FLOWERS.length]); else if (h < 0.16) put(u, v, 1, B.TALL_GRASS);
    }
    put(3, 7, 0, B.WATER); put(3, 8, 0, B.WATER); put(2, 7, 0, B.STONE_BRICKS); put(2, 8, 0, B.STONE_BRICKS); put(3, 7, 1, B.AIR); put(3, 8, 1, B.AIR);
    put(-3, 8, 1, B.BERRY_BUSH); put(-2, 8, 1, B.BERRY_BUSH);
  },
};
// where each pet likes to be inside its building (u, v, y, wander radius)
const SPOTS = { kennel: [0, 1, 1, 2.5], cathouse: [0, 1, 1, 2.5], roost: [0, 3, 1, 2], garden: [0, 5, 1, 3.6], cabin: [0, -3, 1, 4], cottage: [0, -3, 1, 4], longhouse: [0, -3, 1, 4], treehouse: [0, -3, 1, 4] };

export class Homes {
  constructor(g) { this.g = g; this.list = []; this.base = null; this.jobs = []; }
  load(o) {
    this.list = (o && Array.isArray(o.list) ? o.list : []).filter((s) => BY_K[s.k]).map((s) => this.frame(s));
    this.base = o && o.base ? o.base : null; this.attach();
  }
  toJSON() { return { base: this.base, list: this.list.map(({ k, ox, oz, fy, fx, fz, p, c, id }) => (p !== undefined || id ? { k, ox, oz, fy, fx, fz, p, c, id } : { k, ox, oz, fy, fx, fz })) }; }
  // turn a saved building into its world footprint
  frame(s) {
    const K = BY_K[s.k]; const rx = s.fz, rz = -s.fx; const hw = (K.w - 1) / 2; const over = s.k === 'garden' ? 0 : 1;
    const xs = [], zs = []; for (const u of [-hw - over, hw + over]) for (const v of [-over - (s.k === 'cabin' || s.k === 'cottage' ? 3 : K.path || 1), K.d - 1 + over]) { xs.push(s.ox + u * rx + v * s.fx); zs.push(s.oz + u * rz + v * s.fz); }
    return Object.assign({}, s, { rx, rz, box: { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: s.fy - (K.dig || 1), y1: s.fy + K.h + 1 } });
  }
  at(s, u, v) { return [s.ox + u * s.rx + v * s.fx, s.oz + u * s.rz + v * s.fz]; }
  has(k) { return this.list.some((s) => s.k === k); }
  // the pets' home becomes your base (and their own buildings, once built)
  attach() {
    const g = this.g; if (!g.pets || !this.base) return;
    g.pets.home = this.yard(); for (const p of g.pets.list) if (!p.with) p.goHomeNow();
  }
  yard() { const b = this.base; return { x: b.x, y: b.y, z: b.z }; }
  spotFor(id) {
    if (!this.base) return null;
    const want = id === 'hera' ? 'kennel' : id === 'dragon' ? 'roost' : id === 'maisie' || id === 'dora' ? 'cathouse' : null;
    const s = (want && this.list.find((q) => q.k === want)) || this.list.find((q) => q.k === 'garden'); const off = id === 'maisie' ? -0.6 : id === 'dora' ? 0.6 : 0;
    if (s) { const [u, v, y, r] = SPOTS[s.k]; const [x, z] = this.at(s, u + off, v); return { x: x + 0.5, y: s.fy + y, z: z + 0.5, r }; }
    const o = { hera: [0.2, 1.6], maisie: [-1.2, -0.4], dora: [1.2, 0.6], dragon: [-4, 3] }[id] || [0, 0]; const b = this.base; return { x: b.x + o[0], y: b.y, z: b.z + o[1], r: 4 };
  }
  protects(x, y, z) { for (const s of this.list) { const b = s.box; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0 && y <= b.y1) return true; } return false; }
  nearBase(x, z, r) { const b = this.base; return !!b && (x - b.x) ** 2 + (z - b.z) ** 2 < r * r; }
  respawnSpot() { if (!this.base) return null; const b = this.base; const f = this.g.world.floorBelow(b.x, b.y + 4, b.z, 12); return { x: b.x, y: (f > 0 ? f : b.y) + 0.1, z: b.z }; }
  // ---------------------------------------------------------------- building
  place(item, bt) {
    const g = this.g, w = g.world, K = KITS[item]; if (!K) return false;
    if (K.track && g.net && g.net.isGuest) { g.ui.toast('Only the island\'s owner can build a roller coaster here', 'fail'); return false; }
    if (this.jobs.length) { g.ui.toast('Hang on, still building the last one!', 'fail'); return false; }
    if (!bt || bt.ny !== 1) { g.ui.toast('Aim at the ground where you want to build it', 'fail'); return false; }
    if (K.pet && !this.base) { g.ui.toast('Build a house first: it becomes your base. Then build pet homes next to it!', 'fail'); return false; }
    // face the way you are looking, snapped to north / south / east / west
    const P = g.player.pos; let fx = bt.x + 0.5 - P.x, fz = bt.z + 0.5 - P.z; if (Math.abs(fx) > Math.abs(fz)) { fx = Math.sign(fx); fz = 0; } else { fz = Math.sign(fz) || 1; fx = 0; }
    // it builds in front of you: if you're standing where its front path would go, it slides further away
    const fy = bt.y; let s = null, b = null;
    for (let k = 0; k <= 8; k++) { s = this.frame({ k: K.k, ox: bt.x + fx * (1 + k), oz: bt.z + fz * (1 + k), fy, fx, fz }); b = s.box; if (!(P.x > b.x0 - 0.4 && P.x < b.x1 + 1.4 && P.z > b.z0 - 0.4 && P.z < b.z1 + 1.4)) break; }
    if (K.pet && !this.nearBase((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 40)) { g.ui.toast(`Build the ${K.name} near your base (it is ${Math.round(Math.hypot(this.base.x - P.x, this.base.z - P.z))} blocks away)`, 'fail'); return false; }
    if (b.x0 < 3 || b.z0 < 3 || b.x1 > W - 4 || b.z1 > D - 4 || b.y1 > H - 2) { g.ui.toast('Too close to the edge of the world', 'fail'); return false; }
    if (fy <= SEA) { g.ui.toast('Find some dry land to build on', 'fail'); return false; }
    // not inside gyms, camp, the World Tree or other special places, and not on top of something you already built
    const c = w.camp; let lo = 1e9, hi = -1e9, wet = 0, n = 0;
    // the real ground height (trees and plants don't count: they get cleared away when it builds)
    const ground = (x, z) => { for (let y = Math.min(H - 2, fy + 8); y >= Math.max(1, fy - 24); y--) { const q = w.get(x, y, z); if (q === B.WATER || (IS_SOLID[q] && !isLeaves(q) && !isLog(q))) return y; } return -1; };
    for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) {
      if (w.arenaAt(x, z, 0) || (x - c.x) ** 2 + (z - c.z) ** 2 < 100 || this.list.some((q) => x >= q.box.x0 && x <= q.box.x1 && z >= q.box.z0 && z <= q.box.z1)) { g.ui.toast('Something special is already here. Try another spot!', 'fail'); return false; }
      if (!g.combat.safeCell(x, fy + 1, z) && !(g.pets && g.pets.home && (x - g.pets.home.x) ** 2 + (z - g.pets.home.z) ** 2 < 16)) { g.ui.toast('You can\'t build here. Try another spot!', 'fail'); return false; }
      const top = ground(x, z); n++; if (w.get(x, Math.max(top, 0), z) === B.WATER || top < SEA) wet++; if (top >= 0) { lo = Math.min(lo, top); hi = Math.max(hi, top); }
    }
    if (wet > n * 0.3) { g.ui.toast('Too much water here. Find dry land!', 'fail'); return false; }
    if (hi - fy > 5 || fy - lo > 6) { g.ui.toast('This spot is too bumpy. Find somewhere flatter!', 'fail'); return false; }
    if (P.x > b.x0 - 0.4 && P.x < b.x1 + 1.4 && P.z > b.z0 - 0.4 && P.z < b.z1 + 1.4 && P.y < b.y1 + 1) { g.ui.toast('Step back so it has room to build!', 'fail'); return false; }
    if (!g.inv.take(item)) return false;
    // what to build: clear the space, lay a foundation down to the ground, then the building itself from the bottom up
    const plan = new Map(); const hash = (u, v) => ((Math.sin(u * 127.1 + v * 311.7 + fy * 74.7) * 43758.5453) % 1 + 1) % 1;
    DESIGNS[K.k]((u, v, y, blk) => { const [x, z] = this.at(s, u, v); plan.set(`${x},${fy + y},${z}`, [x, fy + y, z, blk]); }, hash);
    const clears = [], found = [], build = [];
    for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) {
      for (let y = fy + 1; y <= b.y1; y++) { const cur = w.get(x, y, z); if (cur !== B.AIR && !plan.has(`${x},${y},${z}`) && BLOCKS[cur].hardness >= 0) clears.push([x, y, z, B.AIR]); }
      if (plan.has(`${x},${fy},${z}`)) for (let y = fy - 1; y >= Math.max(1, fy - 8); y--) { const cur = w.get(x, y, z); if (IS_SOLID[cur] && cur !== B.WATER) break; found.push([x, y, z, K.k === 'garden' || K.soil ? B.DIRT : B.COBBLE]); }
    }
    for (const p of plan.values()) build.push(p);
    clears.sort((a, z) => z[1] - a[1]); found.sort((a, z) => a[1] - z[1]); build.sort((a, z) => a[1] - z[1]);
    const all = [...clears, ...found, ...build]; const per = Math.max(10, Math.ceil(all.length / 90));
    this.jobs.push({ s, K, item, all, i: 0, per, t: 0 }); g.audio.sfx('crate');
    g.ui.toast(`Building your ${K.name}…`, 'bonus', g.itemIcon(item));
    return true;
  }
  update(dt) {
    const g = this.g, w = g.world; const job = this.jobs[0]; if (!job) return;
    job.t += dt; const cols = new Set();
    for (let k = 0; k < job.per && job.i < job.all.length; k++, job.i++) {
      const [x, y, z, b] = job.all[job.i]; w.setBlock(x, y, z, b); cols.add(x * D + z);
      if (b !== B.AIR && Math.random() < 0.25) g.vfx.burst('sparkle', tv.set(x + 0.5, y + 0.5, z + 0.5), 1);
    }
    for (const c of cols) g.updateMapPixel(Math.floor(c / D), c % D);
    if (job.i % (job.per * 4) < job.per) g.audio.sfx('place');
    if (job.i >= job.all.length) { this.jobs.shift(); this.finish(job); }
  }
  finish(job) {
    const g = this.g; const { s, K } = job; this.list.push(s);
    const [cx, cz] = this.at(s, 0, Math.floor(K.d / 2)); g.vfx.burst('success', tv.set(cx + 0.5, s.fy + 2, cz + 0.5), 50, { speed: 1 }); g.audio.sfx('fanfare');
    if (K.house && !this.base) {
      const [yx, yz] = this.at(s, 0, -3); this.base = { x: yx + 0.5, y: s.fy + 1, z: yz + 0.5, k: s.k };
      g.ui.banner(`Your ${K.name} is ready!`, 'This is now your base: pets you send home wait here', 4200);
      setTimeout(() => g.ui.hint('Build a Dog Kennel, a Cat House, a Dragon Roost or a Pet Garden next to it and your pets move in! (Craft → Houses)', 10000), 4500);
      this.attach(); g.quests && g.quests.add('craft', 1);
    } else if (K.house) g.ui.banner(`Your ${K.name} is ready!`, K.done || 'Another house for your base', 3400);
    else if (K.track) { g.ui.banner(`${K.name} station built!`, K.done, 2600); if (g.coasterKit) g.coasterKit.opened(s); }
    else if (K.fun) {
      g.ui.banner(`${K.name} built!`, K.done || 'Have fun!', 3600); g.quests && g.quests.add('craft', 1);
      if (g.pets) for (const p of g.pets.list) if (p.with) p.happyT = 3;
    } else {
      const who = K.pet === 'hera' ? 'Hera has her own kennel!' : K.pet === 'cats' ? 'Maisie and Dora moved in!' : K.pet === 'dragon' ? (g.pets && g.pets.dragon ? `${g.pets.dragon.name} has a roost to sleep in!` : 'Ready for when you have a dragon!') : 'The pets can play in the garden';
      g.ui.banner(`${K.name} built!`, who, 3600);
      if (g.pets) for (const p of g.pets.list) if (!p.with) p.goHomeNow();
      if (K.pet === 'cats' && g.pets && !g.pets.catsWith) g.pets.metCats = true;
    }
    g.save && g.save();
  }
  // the Pets tab: what is at your base and how far away it is
  summaryHTML(P) {
    const g = this.g; const item = (k, label) => `<span style="margin-right:12px;color:${this.has(k) ? '#7dffb2' : '#9fb0cc'}">${this.has(k) ? '✓' : '·'} ${label}</span>`;
    if (!this.base) return `<div class="basebox"><b style="font-size:var(--s2)">🏠 Build your own base</b><div style="font-size:var(--s3);color:#d0dbf0;font-weight:700;margin-top:6px;line-height:1.5">Craft a house kit in <b>Craft → Houses</b> using blocks you mined and crafted (planks, stone, glass…). Pick it in your hotbar and ${g.touchUI && g.touchUI.on ? 'tap Build' : 'right-click the ground'}: it builds itself! Your first house becomes your base, and pets you send home go there.</div></div>`;
    const b = this.base; const dd = Math.round(Math.hypot(b.x - P.x, b.z - P.z)); const dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((Math.atan2(b.x - P.x, -(b.z - P.z)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
    return `<div class="basebox"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:var(--s2)">🏠 Your base${dd > 6 ? ` · ${dd} blocks ${dir}` : ' · you are here!'}</b>${dd > 12 ? '<button class="btn small primary" data-gobase="1">Go to my base</button>' : ''}</div>
      <div style="font-size:var(--s3);font-weight:800;margin-top:8px">${item('kennel', 'Dog Kennel (Hera)')}${item('cathouse', 'Cat House (Maisie &amp; Dora)')}${item('roost', 'Dragon Roost')}${item('garden', 'Pet Garden')}</div>
      <div style="font-size:var(--s3);color:#9fb0cc;font-weight:700;margin-top:6px">Night monsters stay away from your base, and weapons and explosions can't break your buildings. If you get knocked out you wake up here.</div></div>`;
  }
  goBase() {
    const g = this.g; const s = this.respawnSpot(); if (!s) return; if (g.riding) g.vehicles.dismount(true);
    g.post.flash(0.7); g.player.pos.set(s.x, s.y, s.z); g.player.vel.set(0, 0, 0); g.player.camInit = false; g.audio.sfx('shrine');
    if (g.pets) for (const p of g.pets.list) if (p.with) p.place(); g.respawnCompanion && g.respawnCompanion(); g.ui.toast('Home sweet home!', 'good');
  }
}
void rand; void ITEMS; void isLeaves;
