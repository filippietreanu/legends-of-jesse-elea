import { ARM_ITEMS, DRAC_ITEMS } from './drac/items.js';
import { ARM2_ITEMS } from './war/moreitems.js';
// Block registry. kind: cube | cross | liquid | none
export const B = {
  AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WATER: 5, OAK_LOG: 6, OAK_LEAVES: 7, CHERRY_LEAVES: 8,
  AUTUMN_LEAVES: 9, PINE_LEAVES: 10, BIRCH_LOG: 11, SNOW: 12, SNOW_GRASS: 13, ICE: 14, GRAVEL: 15,
  COBBLE: 16, PLANKS: 17, BRICKS: 18, COBALT_ORE: 19, SUN_ORE: 20, CRYSTAL: 21, LANTERN: 22, CACTUS: 23,
  SANDSTONE: 24, MOSSY_COBBLE: 25, TALL_GRASS: 26, FLOWER_RED: 27, FLOWER_YELLOW: 28, FLOWER_BLUE: 29,
  FLOWER_WHITE: 30, BERRY_BUSH: 31, BUSH_EMPTY: 32, DEAD_BUSH: 33, GLASS: 34, CHERRY_LOG: 35, PINE_LOG: 36,
  CRATE: 37, GLOWSHROOM: 38, CANVAS: 39, BEDROCK: 40, BIRCH_LEAVES: 41, FERN: 42, FLOWER_PINK: 43, CLAY: 44,
  COAL_ORE: 45, TORCH: 46, POINSETTIA: 47, GIFT: 48, CANDY_CANE: 49, LIGHTS: 50, STAR: 51, SNOWMAN_HEAD: 52, SNOWY_PINE: 53,
  CREST_BLOOM: 54, CREST_TIDE: 55, CREST_EMBER: 56, CREST_VOLT: 57, CREST_STONE: 58, CREST_GALE: 59, CREST_FROST: 60, CREST_SHADE: 61,
  ARENA_TILE: 62, ARENA_LINE: 63, GOLD_BLOCK: 64, DARK_BRICK: 65,
  COPPER_ORE: 66, IRON_ORE: 67, RUBY_ORE: 68, VERDITE_ORE: 69, AMETHYST: 70, AMETHYST_CLUSTER: 71, GRANITE: 72, MARBLE: 73, BASALT: 74,
  STONE_BRICKS: 75, MOSSY_BRICKS: 76, POLISHED_GRANITE: 77, POLISHED_MARBLE: 78, MARBLE_PILLAR: 79,
  COPPER_BLOCK: 80, IRON_BLOCK: 81, RUBY_BLOCK: 82, VERDITE_BLOCK: 83,
  STAINED_RED: 84, STAINED_BLUE: 85, STAINED_GREEN: 86, STAINED_YELLOW: 87, STAINED_PURPLE: 88,
  LAMP_CYAN: 89, LAMP_PINK: 90, LAMP_GREEN: 91, LAMP_GOLD: 92, BOOKSHELF: 93, BOUNCE_PAD: 94, POTION_FLASK: 95, ORB_SHRINE: 96,
  CLOTH_WHITE: 97, CLOTH_RED: 98, CLOTH_ORANGE: 99, CLOTH_YELLOW: 100, CLOTH_GREEN: 101, CLOTH_CYAN: 102, CLOTH_BLUE: 103, CLOTH_PURPLE: 104, CLOTH_PINK: 105, CLOTH_BLACK: 106,
  LAVA: 107, OBSIDIAN: 108, ASH: 109, MAGMA_ROCK: 110, MAGMA_BRICK: 111, FIRE_FLOWER: 112, CHARRED_LOG: 113, EMBER_LEAVES: 114,
  TNT: 115,
  RUNESTONE: 116, GLACIER: 117, RB_RED: 118, RB_ORANGE: 119, RB_YELLOW: 120, RB_GREEN: 121, RB_BLUE: 122, RB_VIOLET: 123,
  THATCH: 124, DARK_PLANKS: 125, CARVED_WOOD: 126, HEATHER: 127, FROSTBLOOM: 128, ELDER_LOG: 129, ELDER_LEAVES: 130, GOLDEN_APPLE: 131, ICE_BRICK: 132, CLOUD: 133,
  FARMLAND: 134, WHEAT_1: 135, WHEAT_2: 136, WHEAT_3: 137, CARROT_1: 138, CARROT_2: 139, CARROT_3: 140, PUMPKIN_1: 141, PUMPKIN_2: 142, PUMPKIN_3: 143, SAPLING: 144, MARBLE_COLUMN: 145, GOLD_TRIM: 146,
  SANDSTONE_BRICK: 147, HIEROGLYPH: 148, LAPIS_TILE: 149, PALM_LOG: 150, PALM_LEAVES: 151, PAPYRUS: 152, MUD_BRICK: 153, TREASURE: 154, OBELISK: 155, PYRAMID_STONE: 156, TOMB_SEAL: 157, LOTUS: 158, TOMB_GLYPH: 159,
  SEASHELL: 160, DOCK_PLANK: 161,
  JUNGLE_LOG: 162, JUNGLE_LEAVES: 163, VINES: 164, MUD: 165, FOSSIL_ORE: 166, AMBER_ORE: 167, GIANT_FERN: 168, BONE_BLOCK: 169, FERN_LEAVES: 170, SNOW_BRICK: 171, BUNKER_STEEL: 172, HORSETAIL: 173, DINO_EGG: 174,
  LIMESTONE: 175, ROOF_RED: 176, ROOF_DARK: 177, ROOF_WOOD: 178, PLASTER_WHITE: 179, PLASTER_BLUE: 180, PLASTER_YELLOW: 181, PLASTER_GREEN: 182, PLASTER_PINK: 183, FOLK_BAND: 184, TIMBER_WALL: 185, CARVED_OAK: 186,
  CASTLE_STONE: 187, CASTLE_DARK: 188, CASTLE_WINDOW: 189, COSY_WINDOW: 190, STAINED_ROSE: 191, STAINED_MOON: 192, IRON_BARS: 193, FENCE_WOOD: 194, FENCE_IRON: 195, HAY: 196, SUNFLOWER_STALK: 197, SUNFLOWER: 198, GARLIC: 199, CANDLES: 200, CHAIN: 201, COBWEB: 202,
  BANNER_RED: 203, IVY: 204, CARPET_RED: 205, BEECH_LOG: 206, STREET: 207, PAVING: 208, RUNWAY: 209, RUNWAY_LINE: 210, BLACK_ROSE: 211, EDELWEISS: 212, JACK_LANTERN: 213, FLOWER_BOX: 214, CHECKER: 215, FENCE_STONE: 216, ROOF_STRAW: 217, GNARLED_LOG: 218,
};

const defs = [];
function def(id, o) {
  defs[id] = Object.assign({
    id, name: 'Block', kind: 'cube', opaque: true, solid: true, cutout: false, tint: null, emissive: 0,
    hardness: 1, drop: null, sound: 'stone', sway: 0, tex: null, placeable: true, ao: true,
  }, o);
}
def(B.AIR, { name: 'Air', kind: 'none', opaque: false, solid: false, ao: false, placeable: false });
def(B.GRASS, { name: 'Grass', tex: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, tint: 'grass', hardness: 0.5, drop: B.DIRT, sound: 'grass' });
def(B.DIRT, { name: 'Dirt', tex: { all: 'dirt' }, hardness: 0.45, sound: 'grass' });
def(B.STONE, { name: 'Stone', tex: { all: 'stone' }, hardness: 1.3, drop: B.COBBLE });
def(B.SAND, { name: 'Sand', tex: { all: 'sand' }, hardness: 0.45, sound: 'sand' });
def(B.WATER, { name: 'Water', kind: 'liquid', opaque: false, solid: false, ao: false, tex: { all: 'water' }, placeable: false, hardness: -1 });
def(B.OAK_LOG, { name: 'Oak Log', tex: { top: 'oak_log_top', side: 'oak_log', bottom: 'oak_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.OAK_LEAVES, { name: 'Oak Leaves', opaque: false, cutout: true, tex: { all: 'leaves' }, tint: 'foliage', hardness: 0.2, sound: 'leaves', sway: 0.35, drop: 'leafdrop' });
def(B.CHERRY_LEAVES, { name: 'Blossom Leaves', opaque: false, cutout: true, tex: { all: 'cherry_leaves' }, hardness: 0.2, sound: 'leaves', sway: 0.35, drop: 'leafdrop' });
def(B.AUTUMN_LEAVES, { name: 'Amber Leaves', opaque: false, cutout: true, tex: { all: 'leaves' }, tint: 'autumn', hardness: 0.2, sound: 'leaves', sway: 0.35, drop: 'leafdrop' });
def(B.PINE_LEAVES, { name: 'Pine Needles', opaque: false, cutout: true, tex: { all: 'pine_leaves' }, tint: 'pine', hardness: 0.2, sound: 'leaves', sway: 0.2, drop: 'leafdrop' });
def(B.BIRCH_LOG, { name: 'Birch Log', tex: { top: 'birch_log_top', side: 'birch_log', bottom: 'birch_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.SNOW, { name: 'Snow', tex: { all: 'snow' }, hardness: 0.3, sound: 'snow' });
def(B.SNOW_GRASS, { name: 'Snowy Grass', tex: { top: 'snow', side: 'snow_side', bottom: 'dirt' }, hardness: 0.5, drop: B.DIRT, sound: 'snow' });
def(B.ICE, { name: 'Ice', tex: { all: 'ice' }, hardness: 0.5, sound: 'glass' });
def(B.GRAVEL, { name: 'Gravel', tex: { all: 'gravel' }, hardness: 0.5, sound: 'sand' });
def(B.COBBLE, { name: 'Cobblestone', tex: { all: 'cobble' }, hardness: 1.4 });
def(B.PLANKS, { name: 'Planks', tex: { all: 'planks' }, hardness: 0.8, sound: 'wood' });
def(B.BRICKS, { name: 'Bricks', tex: { all: 'bricks' }, hardness: 1.4 });
def(B.COBALT_ORE, { name: 'Cobalt Ore', tex: { all: 'cobalt_ore' }, emissive: 0.55, hardness: 1.7, drop: 'cobalt' });
def(B.SUN_ORE, { name: 'Sunstone Ore', tex: { all: 'sun_ore' }, emissive: 0.7, hardness: 1.9, drop: 'sunstone', needTier: 2 });
def(B.CRYSTAL, { name: 'Glow Crystal', tex: { all: 'crystal' }, emissive: 0.85, hardness: 1.0, drop: 'crystal', sound: 'glass', needTier: 2 });
def(B.LANTERN, { name: 'Lantern', tex: { top: 'lantern_top', side: 'lantern', bottom: 'lantern_top' }, emissive: 1.0, hardness: 0.3, sound: 'glass' });
def(B.CACTUS, { name: 'Cactus', tex: { top: 'cactus_top', side: 'cactus', bottom: 'cactus_top' }, hardness: 0.4, sound: 'leaves' });
def(B.SANDSTONE, { name: 'Sandstone', tex: { top: 'sandstone_top', side: 'sandstone', bottom: 'sandstone_top' }, hardness: 1.0 });
def(B.MOSSY_COBBLE, { name: 'Mossy Cobble', tex: { all: 'mossy_cobble' }, hardness: 1.4 });
const plant = (name, tex, o = {}) => Object.assign({ name, kind: 'cross', opaque: false, solid: false, cutout: true, ao: false, tex: { all: tex }, hardness: 0.02, sound: 'grass', sway: 1, drop: null }, o);
def(B.TALL_GRASS, plant('Tall Grass', 'tall_grass', { tint: 'grass', placeable: false, drop: 'grassdrop' }));
def(B.FERN, plant('Fern', 'fern', { tint: 'grass', placeable: false, drop: 'grassdrop' }));
def(B.FLOWER_RED, plant('Poppy', 'flower_red', { drop: 'self' }));
def(B.FLOWER_YELLOW, plant('Buttercup', 'flower_yellow', { drop: 'self' }));
def(B.FLOWER_BLUE, plant('Bluebell', 'flower_blue', { drop: 'self' }));
def(B.FLOWER_WHITE, plant('Daisy', 'flower_white', { drop: 'self' }));
def(B.FLOWER_PINK, plant('Pink Tulip', 'flower_pink', { drop: 'self' }));
def(B.BERRY_BUSH, plant('Berry Bush', 'berry_bush', { sway: 0.4, hardness: 0.25, drop: 'berrybush', placeable: false }));
def(B.BUSH_EMPTY, plant('Bush', 'bush_empty', { sway: 0.4, hardness: 0.25, placeable: false }));
def(B.DEAD_BUSH, plant('Dry Shrub', 'dead_bush', { sway: 0.3, placeable: false }));
def(B.GLOWSHROOM, plant('Glowshroom', 'glowshroom', { sway: 0.1, emissive: 0.8, drop: 'self' }));
def(B.GLASS, { name: 'Glass', opaque: false, cutout: true, tex: { all: 'glass' }, hardness: 0.3, sound: 'glass', ao: false });
def(B.CHERRY_LOG, { name: 'Blossom Log', tex: { top: 'cherry_log_top', side: 'cherry_log', bottom: 'cherry_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.PINE_LOG, { name: 'Pine Log', tex: { top: 'oak_log_top', side: 'pine_log', bottom: 'oak_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.CRATE, { name: 'Supply Crate', tex: { top: 'crate_top', side: 'crate', bottom: 'planks' }, emissive: 0.6, hardness: 0.6, sound: 'wood', placeable: false, drop: 'crate' });
def(B.CANVAS, { name: 'Canvas', tex: { all: 'canvas' }, hardness: 0.3, sound: 'leaves' });
def(B.BEDROCK, { name: 'Bedrock', tex: { all: 'bedrock' }, hardness: -1, placeable: false });
def(B.BIRCH_LEAVES, { name: 'Birch Leaves', opaque: false, cutout: true, tex: { all: 'leaves' }, tint: 'birch', hardness: 0.2, sound: 'leaves', sway: 0.35, drop: 'leafdrop' });
def(B.CLAY, { name: 'Terracotta', tex: { all: 'clay' }, hardness: 1.0 });
def(B.COAL_ORE, { name: 'Coal Ore', tex: { all: 'coal_ore' }, hardness: 1.4, drop: 'coal' });
def(B.TORCH, plant('Torch', 'torch', { sway: 0, emissive: 1.0, drop: 'self', placeable: true, hardness: 0.02, sound: 'wood' }));
def(B.POINSETTIA, plant('Poinsettia', 'flower_poinsettia', { drop: 'self' }));
def(B.GIFT, { name: 'Gift Box', tex: { top: 'gift_top', side: 'gift', bottom: 'gift_top' }, emissive: 0.6, hardness: 0.6, sound: 'wood', placeable: false, drop: 'crate' });
def(B.CANDY_CANE, { name: 'Candy Cane Block', tex: { top: 'candy_top', side: 'candy', bottom: 'candy_top' }, hardness: 0.8, sound: 'glass' });
def(B.LIGHTS, { name: 'Festive Lights', opaque: false, cutout: true, tex: { all: 'lights' }, emissive: 1.0, hardness: 0.2, sound: 'leaves', sway: 0.25, drop: 'self' });
def(B.STAR, { name: 'Star Block', tex: { all: 'star' }, emissive: 1.0, hardness: 0.5, sound: 'glass' });
def(B.SNOWMAN_HEAD, { name: 'Snowman Head', tex: { all: 'snow', front: 'snowman_face' }, hardness: 0.3, sound: 'snow' });
def(B.SNOWY_PINE, { name: 'Snowy Needles', opaque: false, cutout: true, tex: { all: 'snowy_pine' }, hardness: 0.2, sound: 'leaves', sway: 0.15, drop: 'leafdrop' });
// gym & arena blocks (unbreakable so the arenas stay intact)
export const CREST_TYPES = ['bloom', 'tide', 'ember', 'volt', 'stone', 'gale', 'frost', 'shade'];
const CREST_NAMES = { bloom: 'Bloom', tide: 'Tide', ember: 'Ember', volt: 'Volt', stone: 'Stone', gale: 'Gale', frost: 'Frost', shade: 'Shade' };
CREST_TYPES.forEach((t, k) => def(B.CREST_BLOOM + k, { name: CREST_NAMES[t] + ' Crest', tex: { all: 'crest_' + t }, emissive: 0.55, hardness: -1, placeable: false, sound: 'glass' }));
def(B.ARENA_TILE, { name: 'Arena Tile', tex: { all: 'arena_tile' }, hardness: -1, placeable: false });
def(B.ARENA_LINE, { name: 'Arena Line', tex: { all: 'arena_line' }, hardness: -1, placeable: false });
def(B.GOLD_BLOCK, { name: 'Gold Trim', tex: { all: 'gold_block' }, emissive: 0.35, hardness: -1, placeable: false, sound: 'glass' });
def(B.DARK_BRICK, { name: 'Dusk Brick', tex: { all: 'dark_brick' }, hardness: 1.6 });
// ---- more to mine: ores, gem geodes and new kinds of stone (needTier = pickaxe tier needed to collect)
def(B.COPPER_ORE, { name: 'Copper Ore', tex: { all: 'copper_ore' }, hardness: 1.5, drop: 'copper' });
def(B.IRON_ORE, { name: 'Iron Ore', tex: { all: 'iron_ore' }, hardness: 1.8, drop: 'iron', needTier: 2 });
def(B.RUBY_ORE, { name: 'Ruby Ore', tex: { all: 'ruby_ore' }, emissive: 0.35, hardness: 2.2, drop: 'ruby', needTier: 3 });
def(B.VERDITE_ORE, { name: 'Verdite Ore', tex: { all: 'verdite_ore' }, emissive: 0.35, hardness: 2.2, drop: 'verdite', needTier: 3 });
def(B.AMETHYST, { name: 'Amethyst', tex: { all: 'amethyst' }, emissive: 0.4, hardness: 1.2, drop: 'amethyst', sound: 'glass', needTier: 2 });
def(B.AMETHYST_CLUSTER, plant('Amethyst Cluster', 'amethyst_cluster', { sway: 0, emissive: 0.9, drop: 'amethyst', sound: 'glass', hardness: 0.3, placeable: false }));
def(B.GRANITE, { name: 'Granite', tex: { all: 'granite' }, hardness: 1.5 });
def(B.MARBLE, { name: 'Marble', tex: { all: 'marble' }, hardness: 1.5 });
def(B.BASALT, { name: 'Basalt', tex: { top: 'basalt_top', side: 'basalt', bottom: 'basalt_top' }, hardness: 1.7 });
// ---- crafted building blocks
def(B.STONE_BRICKS, { name: 'Stone Bricks', tex: { all: 'stone_bricks' }, hardness: 1.5 });
def(B.MOSSY_BRICKS, { name: 'Mossy Bricks', tex: { all: 'mossy_bricks' }, hardness: 1.5 });
def(B.POLISHED_GRANITE, { name: 'Polished Granite', tex: { all: 'polished_granite' }, hardness: 1.5 });
def(B.POLISHED_MARBLE, { name: 'Polished Marble', tex: { all: 'polished_marble' }, hardness: 1.5 });
def(B.MARBLE_PILLAR, { name: 'Marble Pillar', tex: { top: 'marble_pillar_top', side: 'marble_pillar', bottom: 'marble_pillar_top' }, hardness: 1.5 });
def(B.COPPER_BLOCK, { name: 'Copper Block', tex: { all: 'copper_block' }, hardness: 1.8, sound: 'glass' });
def(B.IRON_BLOCK, { name: 'Iron Block', tex: { all: 'iron_block' }, hardness: 2.0, sound: 'glass' });
def(B.RUBY_BLOCK, { name: 'Ruby Block', tex: { all: 'ruby_block' }, emissive: 0.3, hardness: 1.8, sound: 'glass' });
def(B.VERDITE_BLOCK, { name: 'Verdite Block', tex: { all: 'verdite_block' }, emissive: 0.3, hardness: 1.8, sound: 'glass' });
export const STAINED = { red: B.STAINED_RED, blue: B.STAINED_BLUE, green: B.STAINED_GREEN, yellow: B.STAINED_YELLOW, purple: B.STAINED_PURPLE };
for (const [c, id] of Object.entries(STAINED)) def(id, { name: c[0].toUpperCase() + c.slice(1) + ' Stained Glass', tex: { all: 'stained_' + c }, emissive: 0.3, hardness: 0.3, sound: 'glass' });
export const LAMPS = { cyan: B.LAMP_CYAN, pink: B.LAMP_PINK, green: B.LAMP_GREEN, gold: B.LAMP_GOLD };
for (const [c, id] of Object.entries(LAMPS)) def(id, { name: c[0].toUpperCase() + c.slice(1) + ' Lamp', tex: { all: 'lamp_' + c }, emissive: 1.0, hardness: 0.3, sound: 'glass' });
def(B.BOOKSHELF, { name: 'Bookshelf', tex: { top: 'planks', side: 'bookshelf', bottom: 'planks' }, hardness: 0.8, sound: 'wood' });
def(B.BOUNCE_PAD, { name: 'Bounce Pad', tex: { top: 'bounce_top', side: 'bounce_side', bottom: 'iron_block' }, emissive: 0.25, hardness: 0.6, sound: 'wood', bounce: 19.5 });
def(B.POTION_FLASK, plant('Lost Potion', 'potion_flask', { sway: 0, emissive: 0.9, drop: 'potion', sound: 'glass', hardness: 0.02, placeable: false }));
def(B.ORB_SHRINE, { name: 'Supply Shrine', tex: { top: 'shrine_top', side: 'shrine', bottom: 'stone_bricks' }, emissive: 0.5, hardness: -1, placeable: false, sound: 'glass' });
export const CLOTH = { white: [B.CLOTH_WHITE, 0xf2f2ee], red: [B.CLOTH_RED, 0xd83a3a], orange: [B.CLOTH_ORANGE, 0xf08a2a], yellow: [B.CLOTH_YELLOW, 0xf6d23a], green: [B.CLOTH_GREEN, 0x5ab84a], cyan: [B.CLOTH_CYAN, 0x3ac8d0], blue: [B.CLOTH_BLUE, 0x3a5ad8], purple: [B.CLOTH_PURPLE, 0x8a4ad0], pink: [B.CLOTH_PINK, 0xf08ab8], black: [B.CLOTH_BLACK, 0x2a2a32] };
for (const [c, [id]] of Object.entries(CLOTH)) def(id, { name: c[0].toUpperCase() + c.slice(1) + ' Cloth', tex: { all: 'cloth_' + c }, hardness: 0.4, sound: 'snow' });
// ---- Lava Kingdom (lava is solid but far too hot to stand on: you bounce right off)
def(B.LAVA, { name: 'Lava', tex: { all: 'lava' }, opaque: false, emissive: 0.75, hardness: -1, placeable: false, ao: false, liquidTop: 0.14, hot: true });
def(B.OBSIDIAN, { name: 'Obsidian', tex: { all: 'obsidian' }, hardness: 2.6, sound: 'glass', needTier: 3 });
def(B.ASH, { name: 'Ash', tex: { all: 'ash' }, hardness: 0.4, sound: 'sand' });
def(B.MAGMA_ROCK, { name: 'Magma Rock', tex: { all: 'magma_rock' }, emissive: 0.6, hardness: 1.6 });
def(B.MAGMA_BRICK, { name: 'Magma Bricks', tex: { all: 'magma_brick' }, emissive: 0.4, hardness: 1.8 });
def(B.FIRE_FLOWER, plant('Fire Lily', 'fire_flower', { drop: 'self', emissive: 0.85, sway: 0.5 }));
def(B.CHARRED_LOG, { name: 'Charred Log', tex: { top: 'charred_log_top', side: 'charred_log', bottom: 'charred_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.EMBER_LEAVES, { name: 'Ember Leaves', opaque: false, cutout: true, tex: { all: 'ember_leaves' }, emissive: 0.5, hardness: 0.2, sound: 'leaves', sway: 0.3, drop: 'leafdrop' });
// ---- boom! a bundle of dynamite sticks: light the fuse with E (or hit it with fire, lasers or another blast)
def(B.TNT, { name: 'TNT', tex: { top: 'tnt_top', side: 'tnt_side', bottom: 'tnt_bottom' }, hardness: 0.25, sound: 'wood' });
// ---- Runeheim, the Viking isle: rune stones, glaciers, longhouses, the World Tree and a rainbow bridge to the clouds
def(B.RUNESTONE, { name: 'Rune Stone', tex: { top: 'runestone_top', side: 'runestone', bottom: 'runestone_top' }, emissive: 0.9, hardness: -1, placeable: false });
def(B.GLACIER, { name: 'Glacier Ice', tex: { all: 'glacier' }, hardness: 0.9, sound: 'glass' });
export const RAINBOW = [B.RB_RED, B.RB_ORANGE, B.RB_YELLOW, B.RB_GREEN, B.RB_BLUE, B.RB_VIOLET];
['red', 'orange', 'yellow', 'green', 'blue', 'violet'].forEach((c, k) => def(RAINBOW[k], { name: 'Rainbow Bridge', tex: { all: 'rainbow_' + c }, emissive: 0.5, hardness: -1, placeable: false, sound: 'glass' }));
def(B.THATCH, { name: 'Thatch', tex: { all: 'thatch' }, hardness: 0.4, sound: 'grass' });
def(B.DARK_PLANKS, { name: 'Dark Planks', tex: { all: 'dark_planks' }, hardness: 0.8, sound: 'wood' });
def(B.CARVED_WOOD, { name: 'Carved Wood', tex: { top: 'dark_planks', side: 'carved_wood', bottom: 'dark_planks' }, hardness: 0.9, sound: 'wood' });
def(B.HEATHER, plant('Heather', 'heather', { drop: 'self', sway: 0.6 }));
def(B.FROSTBLOOM, plant('Frostbloom', 'frostbloom', { drop: 'self', emissive: 0.75, sway: 0.4 }));
def(B.ELDER_LOG, { name: 'World Tree Bark', tex: { top: 'elder_log_top', side: 'elder_log', bottom: 'elder_log_top' }, emissive: 0.35, hardness: -1, placeable: false, sound: 'wood' });
def(B.ELDER_LEAVES, { name: 'World Tree Leaves', opaque: false, cutout: true, tex: { all: 'elder_leaves' }, hardness: -1, placeable: false, sound: 'leaves', sway: 0.22 });
def(B.GOLDEN_APPLE, plant('Golden Apple', 'golden_apple', { sway: 0.15, emissive: 0.85, drop: 'golden_apple', hardness: 0.05, placeable: false, sound: 'leaves' }));
def(B.ICE_BRICK, { name: 'Ice Bricks', tex: { all: 'ice_brick' }, hardness: 1.2, sound: 'glass' });
def(B.CLOUD, { name: 'Cloud', tex: { all: 'cloud' }, hardness: 0.3, sound: 'snow' });
// farming: tilled soil and crops that grow in three stages, and saplings that grow into trees
def(B.FARMLAND, { name: 'Farmland', tex: { top: 'farmland', side: 'dirt', bottom: 'dirt' }, hardness: 0.5, drop: B.DIRT, sound: 'grass', placeable: false });
for (const [k, n] of [['WHEAT', 'Wheat'], ['CARROT', 'Carrots'], ['PUMPKIN', 'Pumpkin']]) for (let i = 1; i <= 3; i++) def(B[`${k}_${i}`], plant(i === 3 ? `Ripe ${n}` : `Growing ${n}`, `${k.toLowerCase()}_${i}`, { drop: 'crop', placeable: false, sway: 0.45, hardness: 0.02 }));
def(B.SAPLING, plant('Sapling', 'sapling', { drop: 'sapling', placeable: false, sway: 0.4 }));
// Olympus: white marble columns with golden trim
def(B.MARBLE_COLUMN, { name: 'Temple Column', tex: { top: 'polished_marble', side: 'marble_column', bottom: 'polished_marble' }, hardness: -1, placeable: false, sound: 'stone' });
def(B.GOLD_TRIM, { name: 'Golden Trim', tex: { all: 'gold_trim' }, emissive: 0.35, hardness: -1, placeable: false, sound: 'stone' });
// Egypt: pyramid blocks, carved walls, lapis, palm trees, papyrus, mud bricks, treasure chests and obelisks
def(B.SANDSTONE_BRICK, { name: 'Sandstone Bricks', tex: { all: 'sandstone_brick' }, hardness: 1.2 });
def(B.HIEROGLYPH, { name: 'Carved Sandstone', tex: { top: 'sandstone_top', side: 'hieroglyph', bottom: 'sandstone_top' }, hardness: 1.2 });
def(B.LAPIS_TILE, { name: 'Lapis Tiles', tex: { all: 'lapis_tile' }, hardness: 1.2, sound: 'glass' });
def(B.PALM_LOG, { name: 'Palm Trunk', tex: { top: 'palm_log_top', side: 'palm_log', bottom: 'palm_log_top' }, hardness: 0.8, sound: 'wood' });
def(B.PALM_LEAVES, { name: 'Palm Fronds', opaque: false, cutout: true, tex: { all: 'palm_leaves' }, hardness: 0.2, sound: 'leaves', sway: 0.35, drop: 'leafdrop' });
def(B.PAPYRUS, plant('Papyrus', 'papyrus', { drop: 'self', sway: 0.8 }));
def(B.MUD_BRICK, { name: 'Mud Bricks', tex: { all: 'mud_brick' }, hardness: 0.9 });
def(B.TREASURE, { name: 'Golden Chest', tex: { top: 'chest_gold_top', side: 'chest_gold', bottom: 'chest_gold_top' }, emissive: 0.5, hardness: 0.6, sound: 'wood', placeable: false, drop: 'crate' });
def(B.OBELISK, { name: 'Obelisk Stone', tex: { top: 'sandstone_top', side: 'obelisk', bottom: 'sandstone_top' }, hardness: -1, placeable: false });
def(B.PYRAMID_STONE, { name: 'Pyramid Stone', tex: { all: 'pyramid_stone' }, hardness: -1, placeable: false });
def(B.TOMB_SEAL, { name: 'Tomb Seal', tex: { all: 'tomb_seal' }, emissive: 0.45, hardness: -1, placeable: false });
def(B.LOTUS, plant('Lotus Flower', 'lotus', { drop: 'self' }));
def(B.TOMB_GLYPH, { name: 'Ancient Carvings', tex: { top: 'pyramid_stone', side: 'hieroglyph', bottom: 'pyramid_stone' }, hardness: -1, placeable: false });
// the beach: seashells to pick up and the weathered planks of the dock
def(B.SEASHELL, plant('Seashell', 'seashell', { drop: 'seashell', sway: 0, sound: 'glass', placeable: false }));
def(B.DOCK_PLANK, { name: 'Dock Planks', tex: { all: 'dock_plank' }, hardness: 0.8, sound: 'wood' });
// v1.14: Dino Island (jungle wood, vines, swamp mud, fossils, amber, bones, igloo snow bricks, dino eggs) and bunkers
def(B.JUNGLE_LOG, { name: 'Jungle Log', tex: { top: 'jungle_log_top', side: 'jungle_log', bottom: 'jungle_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.JUNGLE_LEAVES, { name: 'Jungle Leaves', opaque: false, cutout: true, tex: { all: 'jungle_leaves' }, tint: 'foliage', hardness: 0.2, sound: 'leaves', sway: 0.3, drop: 'leafdrop' });
def(B.VINES, plant('Vines', 'vines', { tint: 'foliage', placeable: false, drop: 'grassdrop', sway: 0.45 }));
def(B.MUD, { name: 'Mud', tex: { all: 'mud' }, hardness: 0.45, sound: 'grass' });
def(B.FOSSIL_ORE, { name: 'Fossil Rock', tex: { all: 'fossil_ore' }, hardness: 1.4, drop: 'fossil' });
def(B.AMBER_ORE, { name: 'Amber Rock', tex: { all: 'amber_ore' }, emissive: 0.4, hardness: 1.3, drop: 'amber' });
def(B.GIANT_FERN, plant('Giant Fern', 'giant_fern', { tint: 'grass', placeable: false, drop: 'grassdrop', sway: 0.7 }));
def(B.BONE_BLOCK, { name: 'Bone Block', tex: { top: 'bone_top', side: 'bone_side', bottom: 'bone_top' }, hardness: 1.0 });
def(B.FERN_LEAVES, { name: 'Fern Fronds', opaque: false, cutout: true, tex: { all: 'fern_leaves' }, tint: 'foliage', hardness: 0.2, sound: 'leaves', sway: 0.4, drop: 'leafdrop' });
def(B.SNOW_BRICK, { name: 'Snow Bricks', tex: { all: 'snow_brick' }, hardness: 0.6, sound: 'snow' });
def(B.BUNKER_STEEL, { name: 'Bunker Steel', tex: { all: 'bunker_steel' }, hardness: 2.6, needTier: 2 });
def(B.HORSETAIL, plant('Horsetail', 'horsetail', { drop: 'self', sway: 0.6 }));
def(B.DINO_EGG, plant('Dino Egg', 'dino_egg', { drop: 'dino_egg', sway: 0, sound: 'glass', placeable: false, hardness: 0.15 }));

// v1.19: Transylvania. Some of these are not plain cubes: roofs slope by themselves, fences and bars join up with what stands next to
// them, banners and ivy hang on the wall behind them, and a carpet lies flat (see mesher.js)
def(B.LIMESTONE, { name: 'Limestone', tex: { all: 'limestone' }, hardness: 1.2 });
const roof = (name, tex, o = {}) => Object.assign({ name, kind: 'roof', opaque: false, ao: false, tex: { all: tex, bottom: 'dark_planks' }, hardness: 0.9 }, o);
def(B.ROOF_RED, roof('Roof Tiles', 'roof_red'));
def(B.ROOF_DARK, roof('Slate Roof', 'roof_dark'));
def(B.ROOF_WOOD, roof('Wooden Shingles', 'roof_wood', { sound: 'wood', hardness: 0.7 }));
def(B.ROOF_STRAW, roof('Straw Roof', 'thatch', { sound: 'grass', hardness: 0.4 }));
for (const [k, n] of [['WHITE', 'White'], ['BLUE', 'Blue'], ['YELLOW', 'Yellow'], ['GREEN', 'Green'], ['PINK', 'Pink']]) def(B['PLASTER_' + k], { name: n + ' Painted Wall', tex: { all: 'plaster_' + k.toLowerCase() }, hardness: 0.8 });
def(B.FOLK_BAND, { name: 'Folk Pattern Wall', tex: { side: 'folk_band', top: 'plaster_white', bottom: 'plaster_white' }, hardness: 0.8 });
def(B.TIMBER_WALL, { name: 'Timber Wall', tex: { side: 'timber_wall', top: 'dark_planks', bottom: 'dark_planks' }, hardness: 0.8, sound: 'wood' });
def(B.CARVED_OAK, { name: 'Carved Oak', tex: { side: 'carved_oak', top: 'dark_planks', bottom: 'dark_planks' }, hardness: 0.9, sound: 'wood' });
def(B.CASTLE_STONE, { name: 'Castle Stone', tex: { all: 'castle_stone' }, hardness: 1.6 });
def(B.CASTLE_DARK, { name: 'Dark Castle Stone', tex: { all: 'castle_dark' }, hardness: 1.7 });
def(B.CASTLE_WINDOW, { name: 'Castle Window', tex: { side: 'castle_window', top: 'castle_stone', bottom: 'castle_stone' }, night: 1, hardness: 0.5, sound: 'glass' });
def(B.COSY_WINDOW, { name: 'Cosy Window', tex: { side: 'cosy_window', top: 'plaster_white', bottom: 'plaster_white' }, night: 2, hardness: 0.4, sound: 'glass' });
def(B.STAINED_ROSE, { name: 'Rose Window', opaque: false, cutout: true, tex: { all: 'stained_rose' }, emissive: 0.12, hardness: 0.3, sound: 'glass', ao: false, shine: 'rainbow' });
def(B.STAINED_MOON, { name: 'Moon Window', opaque: false, cutout: true, tex: { all: 'stained_moon' }, emissive: 0.12, hardness: 0.3, sound: 'glass', ao: false, shine: 'moon' });
def(B.IRON_BARS, { name: 'Iron Bars', kind: 'pane', opaque: false, cutout: true, ao: false, tex: { all: 'iron_bars' }, hardness: 1.6 });
def(B.FENCE_WOOD, { name: 'Wooden Fence', kind: 'fence', opaque: false, ao: false, tex: { all: 'planks' }, hardness: 0.6, sound: 'wood' });
def(B.FENCE_IRON, { name: 'Iron Fence', kind: 'pane', opaque: false, cutout: true, ao: false, tex: { all: 'iron_fence' }, hardness: 1.2 });
def(B.FENCE_STONE, { name: 'Stone Railing', kind: 'fence', opaque: false, ao: false, tex: { all: 'castle_stone' }, wide: true, hardness: 1.2 });
def(B.HAY, { name: 'Hay', tex: { side: 'hay', top: 'hay_top', bottom: 'hay_top' }, hardness: 0.4, sound: 'grass' });
def(B.SUNFLOWER_STALK, plant('Sunflower Stalk', 'sunflower_stalk', { sway: 0.3, drop: null, placeable: false }));
def(B.SUNFLOWER, plant('Sunflower', 'sunflower', { sway: 0.6, drop: 'self', placeable: true }));
def(B.GARLIC, plant('Wild Garlic', 'garlic', { sway: 0.4, drop: 'garlic', placeable: false }));
def(B.CANDLES, plant('Candles', 'candles', { sway: 0, emissive: 1, drop: 'self', hardness: 0.1 }));
def(B.CHAIN, plant('Iron Chain', 'chain', { sway: 0, drop: 'self', hardness: 0.6, sound: 'stone', straight: true }));
def(B.COBWEB, plant('Cobweb', 'cobweb', { sway: 0.12, drop: 'self', hardness: 0.05, sound: 'leaves' }));
def(B.BANNER_RED, { name: 'Castle Banner', kind: 'hang', opaque: false, solid: false, cutout: true, ao: false, tex: { all: 'banner_red' }, hardness: 0.1, sound: 'leaves', sway: 0.25 });
def(B.IVY, { name: 'Ivy', kind: 'hang', opaque: false, solid: false, cutout: true, ao: false, tex: { all: 'ivy' }, tint: 'foliage', hardness: 0.1, sound: 'leaves', sway: 0.2 });
def(B.CARPET_RED, { name: 'Red Carpet', kind: 'flat', opaque: false, solid: false, ao: false, tex: { all: 'carpet_red' }, hardness: 0.1, sound: 'leaves' });
def(B.BEECH_LOG, { name: 'Beech Log', tex: { top: 'birch_log_top', side: 'beech_log', bottom: 'birch_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.GNARLED_LOG, { name: 'Gnarled Log', tex: { top: 'charred_log_top', side: 'gnarled_log', bottom: 'charred_log_top' }, hardness: 0.9, sound: 'wood' });
def(B.STREET, { name: 'Village Street', tex: { all: 'street' }, hardness: 1.1 });
def(B.PAVING, { name: 'Park Paving', tex: { all: 'paving' }, hardness: 1.1 });
def(B.RUNWAY, { name: 'Runway', tex: { all: 'runway' }, hardness: 1.2 });
def(B.RUNWAY_LINE, { name: 'Runway Stripe', tex: { top: 'runway_line', side: 'runway', bottom: 'runway' }, hardness: 1.2 });
def(B.BLACK_ROSE, plant('Black Rose', 'black_rose', { drop: 'self' }));
def(B.EDELWEISS, plant('Edelweiss', 'edelweiss', { drop: 'self', sway: 0.4 }));
def(B.JACK_LANTERN, { name: 'Pumpkin Lantern', tex: { side: 'jack', top: 'jack_top', bottom: 'jack_top' }, emissive: 0.9, hardness: 0.4, sound: 'wood' });
def(B.FLOWER_BOX, { name: 'Flower Box', kind: 'hang', opaque: false, solid: false, cutout: true, ao: false, tex: { all: 'geraniums', side: 'dark_planks' }, sill: true, hardness: 0.1, sound: 'grass' });
def(B.CHECKER, { name: 'Checkered Floor', tex: { all: 'checker' }, hardness: 1.2 });

export const BLOCKS = defs;
export const NUM_BLOCKS = defs.length;
// fast lookup tables
export const IS_OPAQUE = new Uint8Array(256);
export const IS_SOLID = new Uint8Array(256);
export const IS_CUBE = new Uint8Array(256);
export const IS_AO = new Uint8Array(256);
export const IS_CROSS = new Uint8Array(256);
for (const d of defs) {
  if (!d) continue;
  IS_OPAQUE[d.id] = d.kind === 'cube' && d.opaque ? 1 : 0;
  IS_SOLID[d.id] = d.solid ? 1 : 0;
  IS_CUBE[d.id] = d.kind === 'cube' ? 1 : 0;
  IS_AO[d.id] = d.kind === 'cube' && d.ao ? 1 : 0;
  IS_CROSS[d.id] = d.kind === 'cross' ? 1 : 0;
}
export const isLeaves = (b) => b === B.OAK_LEAVES || b === B.CHERRY_LEAVES || b === B.AUTUMN_LEAVES || b === B.PINE_LEAVES || b === B.BIRCH_LEAVES || b === B.LIGHTS || b === B.SNOWY_PINE || b === B.EMBER_LEAVES || b === B.ELDER_LEAVES || b === B.PALM_LEAVES || b === B.JUNGLE_LEAVES || b === B.FERN_LEAVES;
export const isCrate = (b) => b === B.CRATE || b === B.GIFT || b === B.TREASURE;
export const isLog = (b) => b === B.OAK_LOG || b === B.BIRCH_LOG || b === B.CHERRY_LOG || b === B.PINE_LOG || b === B.CHARRED_LOG || b === B.ELDER_LOG || b === B.PALM_LOG || b === B.JUNGLE_LOG || b === B.BEECH_LOG || b === B.GNARLED_LOG;
export const isRainbow = (b) => b >= B.RB_RED && b <= B.RB_VIOLET;
// Items that are not blocks
export const ITEMS = {
  orb: { name: 'Capture Orb', desc: 'Throw at a wild Voxling to capture it.' },
  prism: { name: 'Prism Orb', desc: 'A brilliant orb. Much better capture odds.' },
  berry: { name: 'Glowberry', desc: 'Heals a Voxling 50%. Throw one to calm a wild Voxling.' },
  cobalt: { name: 'Cobalt Shard', desc: 'Mined from cobalt ore. Used to craft orbs.' },
  sunstone: { name: 'Sunstone', desc: 'A warm, glowing gem. Used for Prism Orbs and lanterns.' },
  crystal: { name: 'Crystal Shard', desc: 'Hums softly. Used for Prism Orbs.' },
  coal: { name: 'Coal', desc: 'Mined from coal ore. Used for torches.' },
  stick: { name: 'Stick', desc: 'Crafted from planks. Handles for tools.' },
  pick_wood: { name: 'Wooden Pickaxe', desc: 'Mines stone and ore faster.', tool: 1.8, tier: 1 },
  pick_stone: { name: 'Stone Pickaxe', desc: 'Mines faster. Can collect sunstone and crystal.', tool: 2.7, tier: 2 },
  pick_cobalt: { name: 'Cobalt Pickaxe', desc: 'A sturdy blue pickaxe. Mines very fast.', tool: 3.8, tier: 3 },
  pick_sun: { name: 'Sunstone Pickaxe', desc: 'Blazing fast. The best pickaxe on the island.', tool: 5.5, tier: 4 },
  tonic: { name: 'Glow Tonic', desc: 'Fully restores one Voxling.' },
  revive: { name: 'Revive Seed', desc: 'Wakes a tired Voxling with half its HP.' },
  lure: { name: 'Sweet Lure', desc: 'Its scent draws wild Voxlings to you.' },
  copper: { name: 'Copper Nugget', desc: 'Mined from copper ore. Used for orbs, lamps and bounce pads.' },
  iron: { name: 'Iron Nugget', desc: 'Mined from iron ore with a Stone Pickaxe. Makes strong tools and Guard Potions.' },
  ruby: { name: 'Ruby', desc: 'A rare red gem found deep underground. Needs an Iron or Cobalt Pickaxe.' },
  verdite: { name: 'Verdite', desc: 'A rare green gem that hums with life. Needs an Iron or Cobalt Pickaxe.' },
  amethyst: { name: 'Amethyst Shard', desc: 'Found in hidden crystal caves called geodes. Used for Evolution Crystals.' },
  fiber: { name: 'Plant Fiber', desc: 'Gathered from tall grass and ferns. Woven into cloth.' },
  pick_iron: { name: 'Iron Pickaxe', desc: 'Mines fast and can collect rubies and verdite.', tool: 3.2, tier: 3 },
  pick_ruby: { name: 'Ruby Pickaxe', desc: 'The fastest pickaxe ever made. Mines almost anything in a blink.', tool: 7.5, tier: 5 },
  cure: { name: 'Cure Drop', desc: 'Cures burns, chills and being held fast, and undoes lowered stats.' },
  power_potion: { name: 'Power Potion', desc: 'Sharply raises Attack for the rest of a battle.' },
  guard_potion: { name: 'Guard Potion', desc: 'Sharply raises Defense for the rest of a battle.' },
  swift_potion: { name: 'Swift Potion', desc: 'Sharply raises Speed for the rest of a battle.' },
  golden_revive: { name: 'Golden Revive', desc: 'Wakes a tired Voxling with full HP.' },
  team_tonic: { name: 'Team Tonic', desc: 'Fully heals your whole team at once.' },
  star_snack: { name: 'Star Snack', desc: 'A sparkly treat. Raises a Voxling by one level!' },
  evo_crystal: { name: 'Evolution Crystal', desc: 'Lets a Voxling evolve right now, if it is able to evolve.' },
  hero_medal: { name: 'Hero Medal', desc: 'Proof that you beat Lord Magmaw and his Ember Knights. Hero of the Lava Kingdom!' },
  crown: { name: 'Champion Crown', desc: 'Proof that you beat Tata, Jesse and Elea. The island\'s Champion!' },
  rune_medal: { name: 'Rune Medal', desc: 'Proof that you beat King Frostbeard and his Rune Wardens. Hero of Runeheim!' },
  golden_apple: { name: 'Golden Apple', desc: 'A magic apple from the World Tree. Heals all of your hearts and your whole team.' },
  honey_cake: { name: 'Honey Cake', desc: 'A sticky Runeheim treat from Chief Sigrun\'s feast. Restores 3 hearts.' },
  // ---- dragons
  dragon_egg: { name: 'Dragon Egg', desc: 'A warm, speckled egg from the top of the World Tree. Put it down (right-click the ground) and tap it to help it hatch!', place: true },
  dragonfang: { name: 'Dragonfang', desc: 'The wild dragons\' legendary sword. Hits really hard, burns monsters and sends out a wave of fire. Repair it with Dragon Scales.', weapon: true },
  dragon_scale: { name: 'Dragon Scale', desc: 'A shiny scale from a wild dragon. Repairs Dragonfang.' },
  restore_potion: { name: 'Restore Potion', desc: 'Makes a hurt Voxling, Hera, the cats or your dragon all better again.' },
  // ---- gifts from the gods of Olympus (they never break)
  thunderbolt: { name: 'Thunderbolt', desc: 'Zeus\'s gift. Click to call down lightning wherever you point. Never breaks.', weapon: true },
  trident: { name: 'Trident', desc: 'Poseidon\'s gift. A mighty three-pronged spear that hits with a splash of sea magic. Never breaks.', weapon: true },
  owl_charm: { name: 'Owl Charm', desc: 'Athena\'s gift. While it is in your bag, Capture Orbs catch Voxlings more easily.' },
  armor_copper: { name: 'Copper Armour', desc: 'A copper helmet, chest plate, bracers and boots. Monster hits hurt less. Use it to put it on or take it off.' },
  armor_iron: { name: 'Iron Armour', desc: 'Strong iron armour. Monster hits hurt much less.' },
  armor_ruby: { name: 'Ruby Armour', desc: 'Gleaming ruby armour with gold trim. Very strong.' },
  armor_dragon: { name: 'Dragon Scale Armour', desc: 'Armour made from wild dragon scales. The strongest of all.' },
  sky_suit: { name: 'Sky Suit', desc: 'A steel suit with rocket boots. Double-tap Jump (or press X) to fly! Runs on suit power, which recharges on the ground.' },
  winged_sandals: { name: 'Winged Sandals', desc: 'Hermes\'s gift. While they are in your bag you run faster and jump higher.' },
  laurel: { name: 'Laurel Crown', desc: 'Proof that you beat the gods of Olympus. Hero of Olympus!' },
  // ---- farming
  wheat_seeds: { name: 'Wheat Seeds', desc: 'Plant them on grass or dirt (right-click). Found in tall grass.', seed: 'wheat' },
  carrot: { name: 'Carrot', desc: 'Crunchy! Plant it on grass or dirt to grow more, eat it for a heart, or feed pigs, rabbits and horses.', seed: 'carrot' },
  pumpkin_seeds: { name: 'Pumpkin Seeds', desc: 'Plant them on grass or dirt to grow pumpkins.', seed: 'pumpkin' },
  sapling: { name: 'Sapling', desc: 'A baby tree. Plant it on grass or dirt and it grows into a real tree!', seed: 'tree' },
  wheat: { name: 'Wheat', desc: 'Bake it into bread, or feed it to cows and sheep.' },
  pumpkin: { name: 'Pumpkin', desc: 'A big orange pumpkin. Bake it into Pumpkin Pie!' },
  bread: { name: 'Bread', desc: 'Freshly baked. Restores 3 hearts.' },
  pumpkin_pie: { name: 'Pumpkin Pie', desc: 'Restores 5 hearts and your pets love it too.' },
  // ---- farm animals
  egg: { name: 'Egg', desc: 'A fresh egg from a chicken. Used in cakes and pies.' },
  milk: { name: 'Milk', desc: 'Fresh milk from a cow. Used in cakes and Restore Potions.' },
  berry_cake: { name: 'Berry Cake', desc: 'A yummy cake made with eggs, milk and Glowberries. Restores 6 hearts and feeds your pets.' },
  // ---- house kits: craft one, then point at the ground and it builds itself
  kit_cabin: { name: 'Cozy Cabin Kit', desc: 'A wooden cabin with windows, a bed and a lantern. Your first house becomes your base!', place: true, kit: true },
  kit_cottage: { name: 'Stone Cottage Kit', desc: 'A strong stone cottage with a fireplace. Your first house becomes your base!', place: true, kit: true },
  kit_longhouse: { name: 'Viking Longhouse Kit', desc: 'A big Runeheim-style hall with a thatched roof. Your first house becomes your base!', place: true, kit: true },
  kit_kennel: { name: 'Dog Kennel Kit', desc: 'A cosy kennel for Hera. Build it near your base and she\'ll sleep there when you send her home.', place: true, kit: true },
  kit_cathouse: { name: 'Cat House Kit', desc: 'A two-floor cat house with cushions for Maisie and Dora. They move in when it\'s near your base.', place: true, kit: true },
  kit_roost: { name: 'Dragon Roost Kit', desc: 'A big open roost with a straw nest for your dragon. Build it near your base.', place: true, kit: true },
  kit_garden: { name: 'Pet Garden Kit', desc: 'A fenced garden with flowers and a water bowl. Pets and farm animals at your base play inside.', place: true, kit: true },
  kit_treehouse: { name: 'Treehouse Kit', desc: 'A cosy hut high up in a big tree, with stairs round the trunk and a deck to look out from. Your first house becomes your base!', place: true, kit: true },
  kit_lighthouse: { name: 'Lighthouse Kit', desc: 'A tall red and white lighthouse with spiral stairs inside and a glowing light at the top. Climb up and look out over the whole island!', place: true, kit: true },
  kit_bouncy: { name: 'Bouncy Castle Kit', desc: 'A colourful castle with a floor made of bounce pads. Jump in and bounce sky high!', place: true, kit: true },
  kit_bridge: { name: 'Bridge Kit', desc: 'Aim across a river or a gap and it builds a wooden bridge with railings, up to 34 blocks long.', place: true, bridge: true },
  kit_pool: { name: 'Swimming Pool Kit', desc: 'A blue pool with a shallow end, a deep end, sun loungers and a bouncy diving board. Splash!', place: true, kit: true },
  // ---- magic runes for Hera's collar (Pets tab in the Bag)
  rune_fire: { name: 'Fire Rune', desc: 'In Hera\'s collar: her bites set monsters on fire, and she can burn foes in battle.', rune: true },
  rune_frost: { name: 'Frost Rune', desc: 'In Hera\'s collar: her bites freeze monsters for a moment, and can chill foes in battle.', rune: true },
  rune_storm: { name: 'Storm Rune', desc: 'In Hera\'s collar: her bites zap with lightning that jumps to a second monster.', rune: true },
  rune_heal: { name: 'Heal Rune', desc: 'In Hera\'s collar: Hera slowly heals you, herself and your Voxlings.', rune: true },
  rune_swift: { name: 'Swift Rune', desc: 'In Hera\'s collar: Hera zooms around, and you run faster while she is close.', rune: true },
  rune_treasure: { name: 'Treasure Rune', desc: 'In Hera\'s collar: Hera digs twice as often and finds better treasure.', rune: true },
  rune_light: { name: 'Light Rune', desc: 'In Hera\'s collar: Hera glows like a lantern after dark.', rune: true },
  rune_shield: { name: 'Shield Rune', desc: 'In Hera\'s collar: a magic shield blocks half of the hits that would hurt you.', rune: true },
  rune_calm: { name: 'Calm Rune', desc: 'In Hera\'s collar: wild Voxlings near Hera stay calm, so they are easier to sneak up on and catch.', rune: true },
  // ---- health for Jesse (and the pets)
  health_potion: { name: 'Health Potion', desc: 'Restores 4 hearts for you and half of your pets\' health.' },
  big_health_potion: { name: 'Mega Health Potion', desc: 'Restores all of your hearts and your pets\' health.' },
  cat_potion: { name: 'Cat Summon Potion', desc: 'Calls Maisie and Dora, the island cats! Drink it in a battle and they help you fight strong Voxlings. Outside a battle they stay with you for a few minutes.' },
  // ---- weapons (they never hurt Voxlings: a hit only makes a wild one dizzy, which makes it easier to catch)
  sword_wood: { name: 'Wooden Sword', desc: 'Click to swing. Bonks night monsters.', weapon: true },
  sword_stone: { name: 'Stone Sword', desc: 'A sturdier sword. Click to swing.', weapon: true },
  sword_iron: { name: 'Iron Sword', desc: 'A strong, shiny sword. Click to swing.', weapon: true },
  sword_ruby: { name: 'Ruby Sword', desc: 'The strongest sword of all. Click to swing.', weapon: true },
  sword_lava: { name: 'Lava Blade', desc: 'A glowing hot blade that sets monsters on fire.', weapon: true },
  blaster: { name: 'Laser Blaster', desc: 'Click (or hold) to fire laser bolts. Uses Energy Cells.', weapon: true },
  freeze_ray: { name: 'Freeze Ray', desc: 'Freezes monsters solid and turns water into ice you can walk on. Uses Energy Cells.', weapon: true },
  flamethrower: { name: 'Flame Thrower', desc: 'Hold to blast fire. Burns monsters, leaves and grass, and lights TNT. Uses Fire Fuel.', weapon: true },
  rocket_launcher: { name: 'Rocket Launcher', desc: 'Fires rockets that explode. Uses Rockets.', weapon: true },
  energy_cell: { name: 'Energy Cell', desc: 'Ammo for the Laser Blaster and the Freeze Ray.' },
  fuel: { name: 'Fire Fuel', desc: 'Ammo for the Flame Thrower.' },
  rocket: { name: 'Rocket', desc: 'Ammo for the Rocket Launcher.' },
  firework: { name: 'Firework', desc: 'Right-click to launch a firework into the sky!' },
  // ---- vehicles: place one with right-click, press E to ride it and G to pack it up again
  kart: { name: 'Hover Kart', desc: 'A speedy kart that hovers over land, water and even lava. Place it, then press E to ride.', vehicle: true },
  heli: { name: 'Helicopter', desc: 'Fly anywhere! Space to go up, C to go down. Place it, then press E to ride.', vehicle: true },
  plane: { name: 'Sky Plane', desc: 'Super fast! W to speed up, steer by looking around. Place it, then press E to ride.', vehicle: true },
  // ---- Sunsand Egypt: treasure, the Sun Staff and the gifts of the gods (the gifts never break)
  sun_staff: { name: 'Sun Staff', desc: 'The Pharaoh\'s legendary staff from the burial chamber. Click to blast a ball of sunlight that bursts over a wide area. Mummies hate it! While you hold it at night it glows like a lantern. Never breaks.', weapon: true },
  golden_scarab: { name: 'Golden Scarab', desc: 'A lucky golden beetle charm from the old tombs. Tata pays 25 coins for each one in his shop.', treasure: 25 },
  gold_bar: { name: 'Gold Bar', desc: 'A heavy, shiny bar of pure gold. Tata pays 40 coins for it.', treasure: 40 },
  lapis: { name: 'Lapis Gem', desc: 'A deep blue gem with golden flecks, loved by the pharaohs. Tata pays 15 coins for it.', treasure: 15 },
  golden_mask: { name: 'Golden Mask', desc: 'The Pharaoh\'s golden mask, the greatest treasure of the pyramid. Tata pays 300 coins for it, but it looks great in your bag!', treasure: 300 },
  dates: { name: 'Sweet Dates', desc: 'Sticky sweet dates from the palm trees. Restores 2 hearts. Camels love them!' },
  ankh: { name: 'Ankh of Life', desc: 'Anubis\'s gift. While it is in your bag your hearts slowly fill up again by themselves.' },
  cat_charm: { name: 'Nine Lives Charm', desc: 'Bastet\'s gift. Once a day, when you would be knocked out, it saves you and fills all your hearts.' },
  thoth_scroll: { name: 'Scroll of Thoth', desc: 'Thoth\'s gift. While it is in your bag your Voxlings learn faster and earn half as much XP again.' },
  sun_disc: { name: 'Sun Disc of Ra', desc: 'Ra\'s gift. Use it at night and the sun rises straight away! Never breaks.' },
  pharaoh_crown: { name: 'Pharaoh\'s Crown', desc: 'Proof that you beat the gods of Egypt. Hero of Sunsand!' },
  // ---- what night monsters leave behind
  gloom_shard: { name: 'Gloom Shard', desc: 'Dropped by night monsters. Crafts into Energy Cells.' },
  ember_core: { name: 'Ember Core', desc: 'A warm core dropped by Cinder Imps. Crafts into Fire Fuel and the Lava Blade.' },
  frost_core: { name: 'Frost Core', desc: 'An icy core dropped by Snow Grumps. Crafts into the Freeze Ray.' },
  // ---- boats and fishing
  boat: { name: 'Speed Boat', desc: 'A zippy speed boat for the sea, rivers and lakes. Aim at the water to put it in, then press E to ride. Space honks the horn!', vehicle: true },
  jetski: { name: 'Jet Ski', desc: 'A splashy jet ski that zooms over the waves. Aim at the water to put it in, then press E to ride. Space jumps over the waves!', vehicle: true },
  fishing_rod: { name: 'Fishing Rod', desc: 'Aim at water and click (or tap Cast) to cast. When the float dips under, click again quickly to reel in! You might even hook a water Voxling.' },
  fish: { name: 'Silverfin', desc: 'A fresh, wriggly fish. Eat it for 1 heart, or grill it (Craft → Food & Farm) for 3 hearts.' },
  salmon: { name: 'Rosy Salmon', desc: 'A big pink fish from cool rivers and fjords. Eat it for 1 heart, or grill it for 3 hearts.' },
  tropical_fish: { name: 'Rainbow Fish', desc: 'A fish with every colour of the rainbow, from warm seas. Tata pays well for it!' },
  pufferfish: { name: 'Puffer Fish', desc: 'It puffs up into a spiky ball when it is surprised. Better not eat it! Tata collects them.' },
  golden_fish: { name: 'Golden Fish', desc: 'A rare fish that shines like real gold. Tata pays 60 coins for one!' },
  cooked_fish: { name: 'Grilled Fish', desc: 'Hot and tasty. Restores 3 hearts, and your pets get a nibble too.' },
  old_boot: { name: 'Soggy Boot', desc: 'Someone lost a boot in the water. It is full of seaweed! Tata will take it off your hands.' },
  starfish: { name: 'Starfish', desc: 'A pink five-armed starfish from the sea. Tata collects them for his aquarium and pays 8 coins each.' },
  pearl: { name: 'Pearl', desc: 'A shiny round pearl from a sleepy oyster. Super rare! Tata pays 50 coins for one.' },
  message_bottle: { name: 'Message in a Bottle', desc: 'A bottle with a rolled-up note inside. Use it to read the message!' },
  seashell: { name: 'Seashell', desc: 'A pretty shell from the beach. Hold it to your ear and you can hear the sea! Tata buys shells.' },
  treasure_map: { name: 'Noah\'s Treasure Map', desc: 'Cousin Noah drew this map. Use it to see which way the treasure is, follow the red X on your map, then dig the chest up!' },
  bubble_wand: { name: 'Bubble Wand', desc: 'Blow a stream of shiny bubbles! Your pets love chasing them. It never runs out.', toy: true },
  confetti: { name: 'Confetti Popper', desc: 'Pop it for a burst of rainbow confetti. Perfect for parties and big wins!', toy: true },
  ball: { name: 'Squeaky Ball', desc: 'Throw it and Hera runs to fetch it back to you. Good girl! It never runs out.', toy: true },
  smoothie: { name: 'Berry Smoothie', desc: 'Glowberries whizzed up with milk. Restores 4 hearts and makes you zoom a bit faster for a minute.' },
  pizza: { name: 'Pizza', desc: 'A hot cheesy pizza. Restores 5 hearts, and your pets get a slice too.' },
  ice_pop: { name: 'Ice Pop', desc: 'A frozen berry ice pop on a stick. Restores 2 hearts. Brrr, brain freeze!' },
  cupcake: { name: 'Cupcake', desc: 'One of Auntie Harriet\'s cupcakes, with pink icing and a cherry on top. Restores 3 hearts, and your pets each get a lick of icing.' },
  // ---- v1.14: the Mega Nuke and new building kits
  egg_ember: { name: 'Fire Dragon Egg', desc: 'A warm red dragon egg from the top of a castle. It hatches into a Fire dragon! Put it down and tap it to help it hatch.', place: true },
  egg_frost: { name: 'Ice Dragon Egg', desc: 'A cool blue dragon egg from the top of a castle. It hatches into an Ice dragon whose breath freezes monsters! Put it down and tap it to help it hatch.', place: true },
  egg_forest: { name: 'Forest Dragon Egg', desc: 'A green dragon egg from the top of a castle. It hatches into a Forest dragon that heals you when it is close by! Put it down and tap it to help it hatch.', place: true },
  egg_gold: { name: 'Lightning Dragon Egg', desc: 'A golden dragon egg from the top of a castle. It hatches into a Lightning dragon with crackling breath! Put it down and tap it to help it hatch.', place: true },
  egg_star: { name: 'Stardust Dragon Egg', desc: 'A purple dragon egg from the top of a castle. It hatches into a Stardust dragon whose sparkly breath sends monsters to sleep! Put it down and tap it to help it hatch.', place: true },
  mega_nuke: { name: 'Mega Nuke', desc: 'The biggest boom there is! Aim far away and use it: a missile flies up, and ten seconds later it blasts a giant crater under a mushroom cloud. Anyone close by gets blown away, unless they hide in a bunker!' },
  kit_bunker: { name: 'Bunker Kit', desc: 'A steel bunker deep underground, with bunk beds, supplies and lamps. Nothing can hurt you down there, not even a Mega Nuke!', place: true, kit: true },
  kit_castle: { name: 'Castle Kit', desc: 'Your very own little castle with four towers, battlements to walk along, a great hall and a flag on top. It can be your base!', place: true, kit: true },
  // ---- Dino Island
  fossil: { name: 'Fossil', desc: 'A piece of dinosaur bone that turned to stone millions of years ago. Bring fossils to Dr. Digby at the dig site!' },
  amber: { name: 'Amber', desc: 'Golden tree sap from long, long ago, as hard as glass. It glows when you hold it up to the light. Dr. Digby swaps 3 pieces for a Dino Egg, and Tata pays 12 coins each.' },
  dino_egg: { name: 'Dino Egg', desc: 'A big speckled egg from a dino nest, and it feels warm! Use it and it will hatch into a baby dino Voxling.' },
  hot_cocoa: { name: 'Hot Cocoa', desc: 'Granny Tundra\'s famous hot cocoa with marshmallows on top. Restores 3 hearts and warms up your whole team.' },
  kit_igloo: { name: 'Igloo Kit', desc: 'A snug snow-brick igloo with a crawl tunnel, a fur rug, a bed and a lantern. Your first house becomes your base!', place: true, kit: true },
  sushi: { name: 'Sushi Roll', desc: 'Fish and wheat rolled up in a leaf. Restores 4 hearts, and your pets love the fishy smell.' },
  ...ARM_ITEMS, ...DRAC_ITEMS, // ---- v1.19: from Transylvania
  ...ARM2_ITEMS, // ---- v1.20: twelve old weapons
  // ---- v1.19: more ways into the sky
  jet: { name: 'Sky Jet', desc: 'The fastest thing with wings, with coloured smoke behind it! Push forward to take off, steer by looking around, and jump out whenever you like: your parachute opens by itself.', vehicle: true },
  cannon: { name: 'Castle Cannon', desc: 'A big iron cannon for your own castle, on any island. Put it down, press E to stand behind it, look at something far away and FIRE! You can even fire yourself out of it.', vehicle: true },
  bat_cape: { name: 'Vampire Cape', desc: 'Mama Liliac\'s cape. Keep it in your bag, jump off something high and hold Jump: you glide through the air like a bat!' },
  catapult: { name: 'Catapult', desc: 'Climb in, look where you want to go, and it throws you right across the island: to the top of the highest mountain, or home to your camp.', vehicle: true },
  glider: { name: 'Hang Glider', desc: 'Carry it up a mountain, run, and jump! It glides for miles, and where birds circle warm air lifts you up again. It needs no fuel.', vehicle: true },
  motorbike: { name: 'Motorbike', desc: 'Very fast and it can jump. In the air you can turn head over heels: land on your wheels for coins!', vehicle: true },
  ship: { name: 'Ship', desc: 'Your ship in Pirate Harbour.', vehicle: true, secret: true },
  train: { name: 'Island Express', desc: 'The steam train that goes round the island.', vehicle: true, secret: true },
  golden_whistle: { name: 'Golden Whistle', desc: 'The conductor gave it to you. Blow it on the Wild Isles or on Christmas Isle, and the Island Express fetches you, wherever you are. Never breaks.', secret: true },
  fighter: { name: 'Fighter Jet', desc: 'Your own jet from Sky Harbour. It flies where you look. A gun, four missiles that find their own way, and an afterburner!', vehicle: true, secret: true },
  racer: { name: 'Racing Car', desc: 'It belongs to the racing team of the Lava Kingdom.', vehicle: true, secret: true }, crosser: { name: 'Motocross Bike', desc: 'It belongs to the motocross club of Sunsand Egypt.', vehicle: true, secret: true },
  stunt_car: { name: 'Stunt Car', desc: 'A car with giant tyres and a roll cage, made for one thing: enormous jumps.', vehicle: true },
  elephant: { name: 'War Elephant', desc: 'Your own elephant with a little castle on its back. Charge with Shift, swing the trunk, stamp and trumpet! It never gets hurt: when it is tired it sits down for a moment. (How it fits in your bag? It holds its breath.)', vehicle: true },
  bombard: { name: 'Giant Cannon', desc: 'The bronze cannon of the Sultan. It throws balls of stone as big as a barrel.', vehicle: true },
  tank: { name: 'Old Tank', desc: 'The secret tank from the woods of Transylvania: a big gun, a machine gun and rockets, and walls can\'t stop it. It runs on Fire Fuel. If it gets wrecked, mend it in Craft → Repair.', vehicle: true },
  balloon: { name: 'Hot-Air Balloon', desc: 'Light the burner and float up over the island. Space to rise, C to sink. Jump out whenever you like!', vehicle: true },
};
export const RUNES = ['rune_fire', 'rune_frost', 'rune_storm', 'rune_heal', 'rune_swift', 'rune_treasure', 'rune_light', 'rune_shield', 'rune_calm'];
export const RUNE_COLOR = { rune_fire: 0xff6a2a, rune_frost: 0x7fe6ff, rune_storm: 0xffe04a, rune_heal: 0x6aff8a, rune_swift: 0x4ff0d8, rune_treasure: 0xffc83a, rune_light: 0xfff6d0, rune_shield: 0x8a7aff, rune_calm: 0xff8ad8 };
export const VEHICLES = ['kart', 'heli', 'plane', 'boat', 'jetski', 'jet', 'balloon', 'cannon', 'tank', 'fighter', 'glider', 'motorbike', 'stunt_car', 'catapult', 'elephant'];
export const FISH = ['fish', 'salmon', 'tropical_fish', 'pufferfish', 'golden_fish'];
// Minecraft-style durability: how many uses a weapon or tool has before it breaks (gifts from the gods never break)
export const DURABILITY = { elephant: 260, bombard: 400, cannon: 140, tank: 260, fighter: 170, ship: 400, train: 9999, catapult: 90, glider: 40, motorbike: 60, stunt_car: 80, racer: 9999, crosser: 9999, jet: 60, balloon: 50, boat: 70, jetski: 50, fishing_rod: 160, armor_copper: 160, armor_iron: 280, armor_ruby: 420, armor_dragon: 650, sky_suit: 480, dragonfang: 900, kart: 40, heli: 60, plane: 50, pick_wood: 60, pick_stone: 130, pick_cobalt: 220, pick_iron: 250, pick_sun: 420, pick_ruby: 1500, sword_wood: 60, sword_stone: 130, sword_iron: 250, sword_ruby: 1500, sword_lava: 600, blaster: 400, freeze_ray: 300, flamethrower: 400, rocket_launcher: 80 };
// what it takes to fix one up again (Craft → Repair)
export const REPAIR = { cannon: [['iron', 3]], tank: [['iron', 4], ['copper', 2]], fighter: [['iron', 4], ['copper', 2]], catapult: [['b:' + B.PLANKS, 4]], glider: [['fiber', 3]], motorbike: [['iron', 1], ['copper', 1]], stunt_car: [['iron', 2], ['copper', 1]], jet: [['iron', 2], ['copper', 2]], balloon: [['fiber', 3], ['b:' + B.PLANKS, 1]], boat: [['b:' + B.PLANKS, 3], ['iron', 1]], jetski: [['iron', 2], ['copper', 1]], fishing_rod: [['stick', 1], ['fiber', 2]], armor_copper: [['copper', 3]], armor_iron: [['iron', 3]], armor_ruby: [['ruby', 2]], armor_dragon: [['dragon_scale', 1], ['iron', 1]], sky_suit: [['iron', 3], ['energy_cell', 1]], dragonfang: [['dragon_scale', 1]], kart: [['iron', 1], ['copper', 1]], heli: [['iron', 2], ['copper', 1]], plane: [['iron', 2], ['b:17', 2]], pick_wood: [['b:17', 2]], pick_stone: [['b:16', 2]], pick_cobalt: [['cobalt', 2]], pick_iron: [['iron', 2]], pick_sun: [['sunstone', 2]], pick_ruby: [['ruby', 1], ['iron', 1]],
  sword_wood: [['b:17', 1]], sword_stone: [['b:16', 1]], sword_iron: [['iron', 1]], sword_ruby: [['ruby', 1]], sword_lava: [[['ember_core', 'b:110', 'sunstone'], 1], ['iron', 1]],
  blaster: [['iron', 1], ['copper', 1]], freeze_ray: [['iron', 1], [['frost_core', 'b:14', 'crystal'], 1]], flamethrower: [['iron', 1], ['copper', 1]], rocket_launcher: [['iron', 2]] };
export const TOOL_OF = (k) => (k && ITEMS[k] && ITEMS[k].tool ? ITEMS[k] : null);
export const TREASURES = ['golden_scarab', 'gold_bar', 'lapis', 'golden_mask'];
export const POTIONS = ['cure', 'power_potion', 'guard_potion', 'swift_potion', 'golden_revive', 'team_tonic', 'tonic', 'revive', 'star_snack', 'health_potion', 'big_health_potion', 'cat_potion', 'golden_apple', 'honey_cake'];
