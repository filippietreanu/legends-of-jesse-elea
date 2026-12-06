import { SPECIES, SPECIES_BY_ID, monStats, xpToNext, MOVES, TYPES, ABILITIES, evoOf, preEvoOf } from './creatures/species.js';
import { BLOCKS, ITEMS, B, isCrate, STAINED, LAMPS, CLOTH, RUNES, RUNE_COLOR, DURABILITY, REPAIR } from './blocks.js';
import { itemIcon, petIcon } from './textures.js';
import { MODES, MODE_NAME } from './pets.js';
import { DRAGON_COLORS, FOODS, DRAGON_POWERS, DRAGON_UPS, DRAGON_RUNES, STAGES as DSTAGES } from './dragon.js';
const FOOD_LIST = ['berry', 'honey_cake', 'ember_core', 'golden_apple', 'star_snack'];
import { typeDot, typeTag } from './ui.js';
import { BIOME_NAMES } from './world.js';
import { GYMS, GYM_ORDER } from './npcs.js';

const $ = (id) => document.getElementById(id);
const LOGS = ['b:' + B.OAK_LOG, 'b:' + B.BIRCH_LOG, 'b:' + B.CHERRY_LOG, 'b:' + B.PINE_LOG];
const FLOWERS = ['b:' + B.FLOWER_RED, 'b:' + B.FLOWER_YELLOW, 'b:' + B.FLOWER_BLUE, 'b:' + B.FLOWER_WHITE, 'b:' + B.FLOWER_PINK, 'b:' + B.POINSETTIA];
const NEEDLES = ['b:' + B.PINE_LEAVES, 'b:' + B.SNOWY_PINE];
const LEAVES = ['b:' + B.OAK_LEAVES, 'b:' + B.BIRCH_LEAVES, 'b:' + B.AUTUMN_LEAVES, 'b:' + B.CHERRY_LEAVES, 'b:' + B.PINE_LEAVES, 'b:' + B.SNOWY_PINE];
// what each colour of dye is made from
const DYE = { white: 'b:' + B.FLOWER_WHITE, red: ['b:' + B.FLOWER_RED, 'b:' + B.POINSETTIA, 'ruby'], orange: 'b:' + B.CLAY, yellow: ['b:' + B.FLOWER_YELLOW, 'sunstone'], green: [...LEAVES, 'verdite'], cyan: ['b:' + B.GLOWSHROOM, 'cobalt'], blue: ['b:' + B.FLOWER_BLUE, 'cobalt'], purple: ['amethyst', 'crystal'], pink: ['b:' + B.FLOWER_PINK, 'berry'], black: 'coal' };
const RECIPES = [
  { cat: 'Basics', out: ['b:' + B.PLANKS, 4], need: [[LOGS, 1]], label: 'Planks ×4' },
  { cat: 'Basics', out: ['stick', 4], need: [['b:' + B.PLANKS, 2]], label: 'Sticks ×4' },
  { cat: 'Basics', out: ['b:' + B.TORCH, 4], need: [['stick', 1], ['coal', 1]], label: 'Torch ×4' },
  { cat: 'Tools', out: ['pick_wood', 1], need: [['b:' + B.PLANKS, 3], ['stick', 2]], label: 'Wooden Pickaxe' },
  { cat: 'Tools', out: ['fishing_rod', 1], need: [['stick', 3], ['fiber', 2], ['iron', 1]], label: 'Fishing Rod' },
  { cat: 'Tools', out: ['pick_stone', 1], need: [['b:' + B.COBBLE, 3], ['stick', 2]], label: 'Stone Pickaxe' },
  { cat: 'Tools', out: ['pick_cobalt', 1], need: [['cobalt', 3], ['stick', 2]], label: 'Cobalt Pickaxe' },
  { cat: 'Tools', out: ['pick_sun', 1], need: [['sunstone', 3], ['stick', 2]], label: 'Sunstone Pickaxe' },
  { cat: 'Capture', out: ['orb', 2], need: [['cobalt', 1]], label: 'Capture Orb ×2' },
  { cat: 'Capture', out: ['orb', 5], need: [['cobalt', 2], ['coal', 1]], label: 'Capture Orb ×5' },
  { cat: 'Capture', out: ['prism', 1], need: [['cobalt', 2], ['sunstone', 1]], label: 'Prism Orb' },
  { cat: 'Capture', out: ['prism', 1], need: [['cobalt', 1], ['crystal', 2]], label: 'Prism Orb' },
  { cat: 'Capture', out: ['lure', 1], need: [['berry', 2], [FLOWERS, 2]], label: 'Sweet Lure' },
  { cat: 'Care', out: ['tonic', 1], need: [['berry', 3], ['b:' + B.GLASS, 1]], label: 'Glow Tonic' },
  { cat: 'Care', out: ['revive', 1], need: [['berry', 2], ['crystal', 1]], label: 'Revive Seed' },
  { cat: 'Building', out: ['b:' + B.GLASS, 2], need: [['b:' + B.SAND, 3]], label: 'Glass ×2' },
  { cat: 'Building', out: ['b:' + B.BRICKS, 2], need: [['b:' + B.COBBLE, 2], ['b:' + B.CLAY, 1]], label: 'Bricks ×2' },
  { cat: 'Building', out: ['b:' + B.LANTERN, 2], need: [['sunstone', 1], ['b:' + B.PLANKS, 2]], label: 'Lantern ×2' },
  { cat: 'Building', out: ['b:' + B.CRYSTAL, 1], need: [['crystal', 3]], label: 'Glow Crystal' },
  { cat: 'Building', out: ['b:' + B.LIGHTS, 4], need: [[NEEDLES, 4], ['sunstone', 1]], label: 'Festive Lights ×4' },
  { cat: 'Building', out: ['b:' + B.CANDY_CANE, 2], need: [['b:' + B.SNOW, 2], [FLOWERS, 1]], label: 'Candy Cane ×2' },
  { cat: 'Building', out: ['b:' + B.STAR, 1], need: [['sunstone', 2]], label: 'Star Block' },
  // ---- new: metals, gems, potions and lots more to build with
  { cat: 'Tools', out: ['pick_iron', 1], need: [['iron', 3], ['stick', 2]], label: 'Iron Pickaxe' },
  { cat: 'Tools', out: ['pick_ruby', 1], need: [['ruby', 3], ['iron', 2], ['stick', 2]], label: 'Ruby Pickaxe' },
  { cat: 'Capture', out: ['orb', 3], need: [['copper', 2]], label: 'Capture Orb ×3' },
  { cat: 'Capture', out: ['orb', 6], need: [['iron', 1], ['copper', 2]], label: 'Capture Orb ×6' },
  { cat: 'Capture', out: ['prism', 2], need: [['ruby', 1], ['cobalt', 1]], label: 'Prism Orb ×2' },
  { cat: 'Potions', out: ['cure', 1], need: [['berry', 2], ['verdite', 1]], label: 'Cure Drop' },
  { cat: 'Potions', out: ['cure', 1], need: [['berry', 2], [FLOWERS, 3]], label: 'Cure Drop' },
  { cat: 'Potions', out: ['power_potion', 1], need: [['berry', 2], ['ruby', 1]], label: 'Power Potion' },
  { cat: 'Potions', out: ['power_potion', 1], need: [['berry', 2], ['copper', 3]], label: 'Power Potion' },
  { cat: 'Potions', out: ['guard_potion', 1], need: [['berry', 2], ['iron', 2]], label: 'Guard Potion' },
  { cat: 'Potions', out: ['swift_potion', 1], need: [['berry', 2], ['sunstone', 1]], label: 'Swift Potion' },
  { cat: 'Potions', out: ['team_tonic', 1], need: [['tonic', 2], ['crystal', 1]], label: 'Team Tonic' },
  { cat: 'Potions', out: ['golden_revive', 1], need: [['revive', 1], ['sunstone', 1]], label: 'Golden Revive' },
  { cat: 'Potions', out: ['star_snack', 1], need: [['berry', 3], ['sunstone', 1], ['amethyst', 1]], label: 'Star Snack (+1 level)' },
  { cat: 'Potions', out: ['evo_crystal', 1], need: [['amethyst', 3], ['ruby', 1], ['verdite', 1]], label: 'Evolution Crystal' },
  { cat: 'Stone & Metal', out: ['b:' + B.STONE_BRICKS, 4], need: [['b:' + B.COBBLE, 4]], label: 'Stone Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.MOSSY_BRICKS, 4], need: [['b:' + B.STONE_BRICKS, 4], [LEAVES, 1]], label: 'Mossy Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.POLISHED_GRANITE, 4], need: [['b:' + B.GRANITE, 4]], label: 'Polished Granite ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.POLISHED_MARBLE, 4], need: [['b:' + B.MARBLE, 4]], label: 'Polished Marble ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.MARBLE_PILLAR, 2], need: [['b:' + B.MARBLE, 2]], label: 'Marble Pillar ×2' },
  { cat: 'Stone & Metal', out: ['b:' + B.COPPER_BLOCK, 1], need: [['copper', 4]], label: 'Copper Block' },
  { cat: 'Stone & Metal', out: ['b:' + B.IRON_BLOCK, 1], need: [['iron', 4]], label: 'Iron Block' },
  { cat: 'Stone & Metal', out: ['b:' + B.RUBY_BLOCK, 1], need: [['ruby', 4]], label: 'Ruby Block' },
  { cat: 'Stone & Metal', out: ['b:' + B.VERDITE_BLOCK, 1], need: [['verdite', 4]], label: 'Verdite Block' },
  { cat: 'Fun', out: ['b:' + B.BOUNCE_PAD, 2], need: [['copper', 2], ['verdite', 1], ['b:' + B.PLANKS, 2]], label: 'Bounce Pad ×2' },
  { cat: 'Fun', out: ['b:' + B.BOUNCE_PAD, 1], need: [['copper', 3], ['berry', 2], ['b:' + B.PLANKS, 2]], label: 'Bounce Pad' },
  { cat: 'Fun', out: ['b:' + B.BOOKSHELF, 1], need: [['b:' + B.PLANKS, 4], ['fiber', 2]], label: 'Bookshelf' },
  // ---- weapons (they only ever hurt night monsters: wild Voxlings just get dizzy)
  { cat: 'Weapons', out: ['sword_wood', 1], need: [['b:' + B.PLANKS, 2], ['stick', 1]], label: 'Wooden Sword' },
  { cat: 'Weapons', out: ['sword_stone', 1], need: [['b:' + B.COBBLE, 2], ['stick', 1]], label: 'Stone Sword' },
  { cat: 'Weapons', out: ['sword_iron', 1], need: [['iron', 2], ['stick', 1]], label: 'Iron Sword' },
  { cat: 'Weapons', out: ['sword_ruby', 1], need: [['ruby', 2], ['iron', 1], ['stick', 1]], label: 'Ruby Sword' },
  { cat: 'Weapons', out: ['sword_lava', 1], need: [[['ember_core', 'b:' + B.MAGMA_ROCK, 'sunstone'], 2], ['iron', 2], ['stick', 1]], label: 'Lava Blade' },
  { cat: 'Weapons', out: ['blaster', 1], need: [['iron', 3], ['cobalt', 2], ['copper', 2]], label: 'Laser Blaster' },
  { cat: 'Weapons', out: ['freeze_ray', 1], need: [['iron', 2], ['cobalt', 2], [['frost_core', 'b:' + B.ICE, 'crystal'], 2]], label: 'Freeze Ray' },
  { cat: 'Weapons', out: ['flamethrower', 1], need: [['iron', 3], ['copper', 2], [['ember_core', 'coal'], 3]], label: 'Flame Thrower' },
  { cat: 'Weapons', out: ['rocket_launcher', 1], need: [['iron', 4], ['copper', 2], ['b:' + B.TNT, 1]], label: 'Rocket Launcher' },
  { cat: 'Ammo & Boom', out: ['b:' + B.TNT, 2], need: [['coal', 2], [['b:' + B.SAND, 'b:' + B.GRAVEL, 'b:' + B.ASH, 'b:' + B.SNOW], 4], ['fiber', 1]], label: 'TNT ×2' },
  { cat: 'Ammo & Boom', out: ['mega_nuke', 1], need: [['b:' + B.TNT, 10], ['iron', 5], [['sunstone', 'ruby', 'ember_core'], 2]], label: 'Mega Nuke ☢️' },
  { cat: 'Ammo & Boom', out: ['rocket', 3], need: [['b:' + B.TNT, 1], ['copper', 2]], label: 'Rocket ×3' },
  { cat: 'Ammo & Boom', out: ['energy_cell', 12], need: [['copper', 1], ['cobalt', 1]], label: 'Energy Cell ×12' },
  { cat: 'Ammo & Boom', out: ['energy_cell', 8], need: [['gloom_shard', 1]], label: 'Energy Cell ×8' },
  { cat: 'Ammo & Boom', out: ['fuel', 12], need: [['coal', 2]], label: 'Fire Fuel ×12' },
  { cat: 'Ammo & Boom', out: ['fuel', 16], need: [['ember_core', 1]], label: 'Fire Fuel ×16' },
  { cat: 'Ammo & Boom', out: ['firework', 3], need: [['coal', 1], [FLOWERS, 1], ['stick', 1]], label: 'Firework ×3' },
  { cat: 'Vehicles', out: ['kart', 1], need: [['iron', 4], ['copper', 4], ['b:' + B.PLANKS, 4], ['cobalt', 1]], label: 'Hover Kart' },
  { cat: 'Vehicles', out: ['heli', 1], need: [['iron', 8], ['copper', 4], ['b:' + B.GLASS, 2], ['cobalt', 2]], label: 'Helicopter' },
  { cat: 'Vehicles', out: ['plane', 1], need: [['iron', 6], ['b:' + B.PLANKS, 6], ['copper', 4], ['sunstone', 1]], label: 'Sky Plane' },
  { cat: 'Vehicles', out: ['boat', 1], need: [['b:' + B.PLANKS, 10], ['iron', 4], ['copper', 3]], label: 'Speed Boat' },
  { cat: 'Vehicles', out: ['jetski', 1], need: [['iron', 5], ['copper', 3], ['cobalt', 1]], label: 'Jet Ski' },
  { cat: 'Health & Pets', out: ['health_potion', 1], need: [['berry', 2], [FLOWERS, 1]], label: 'Health Potion' },
  { cat: 'Health & Pets', out: ['health_potion', 1], need: [['berry', 3]], label: 'Health Potion' },
  { cat: 'Health & Pets', out: ['big_health_potion', 1], need: [['health_potion', 2], [['crystal', 'sunstone'], 1]], label: 'Mega Health Potion' },
  { cat: 'Health & Pets', out: ['cat_potion', 1], need: [['berry', 2], [['amethyst', 'crystal', 'sunstone'], 1], [FLOWERS, 2]], label: 'Cat Summon Potion' },
  { cat: 'Health & Pets', out: ['restore_potion', 1], need: [['berry', 3], [['crystal', 'amethyst', 'sunstone'], 1]], label: 'Restore Potion' },
  { cat: 'Health & Pets', out: ['restore_potion', 1], need: [['berry', 2], ['milk', 1]], label: 'Restore Potion' },
  { cat: 'Health & Pets', out: ['berry_cake', 1], need: [['egg', 2], ['milk', 1], ['berry', 2]], label: 'Berry Cake' },
  { cat: 'Food & Farm', out: ['bread', 1], need: [['wheat', 3]], label: 'Bread' },
  { cat: 'Food & Farm', out: ['cooked_fish', 2], need: [[['fish', 'salmon'], 2], ['coal', 1]], label: 'Grilled Fish ×2' },
  { cat: 'Food & Farm', out: ['pumpkin_pie', 1], need: [['pumpkin', 1], ['egg', 1], [['wheat', 'berry'], 1]], label: 'Pumpkin Pie' },
  { cat: 'Food & Farm', out: ['pumpkin_seeds', 4], need: [['pumpkin', 1]], label: 'Pumpkin Seeds ×4' },
  { cat: 'Food & Farm', out: ['wheat_seeds', 3], need: [['wheat', 1]], label: 'Wheat Seeds ×3' },
  { cat: 'Armour', out: ['armor_copper', 1], need: [['copper', 8]], label: 'Copper Armour' },
  { cat: 'Armour', out: ['armor_iron', 1], need: [['iron', 8], ['copper', 2]], label: 'Iron Armour' },
  { cat: 'Armour', out: ['armor_ruby', 1], need: [['ruby', 5], ['iron', 4]], label: 'Ruby Armour' },
  { cat: 'Armour', out: ['armor_dragon', 1], need: [['dragon_scale', 4], ['iron', 4], ['ember_core', 1]], label: 'Dragon Scale Armour' },
  { cat: 'Armour', out: ['sky_suit', 1], need: [['iron', 10], ['copper', 4], ['energy_cell', 4], ['sunstone', 2]], label: 'Sky Suit (fly!)' },
  { cat: 'Houses', out: ['kit_cabin', 1], need: [['b:' + B.PLANKS, 30], [LOGS, 4], ['b:' + B.GLASS, 4], ['b:' + B.TORCH, 2]], label: 'Cozy Cabin' },
  { cat: 'Houses', out: ['kit_cottage', 1], need: [['b:' + B.COBBLE, 20], ['b:' + B.STONE_BRICKS, 12], ['b:' + B.PLANKS, 10], ['b:' + B.GLASS, 4]], label: 'Stone Cottage' },
  { cat: 'Houses', out: ['kit_longhouse', 1], need: [[['b:' + B.PLANKS, 'b:' + B.DARK_PLANKS], 30], [[...LOGS, 'b:' + B.ELDER_LOG], 6], [['b:' + B.THATCH, ...LEAVES, 'fiber'], 12]], label: 'Viking Longhouse' },
  { cat: 'Houses', out: ['kit_kennel', 1], need: [['b:' + B.PLANKS, 10], [['b:' + B.CLOTH_RED, 'b:' + B.BRICKS, 'b:' + B.CLAY], 2]], label: 'Dog Kennel (for Hera)' },
  { cat: 'Houses', out: ['kit_cathouse', 1], need: [['b:' + B.PLANKS, 8], [FLOWERS, 3], ['fiber', 2]], label: 'Cat House (Maisie & Dora)' },
  { cat: 'Houses', out: ['kit_roost', 1], need: [[[...LOGS, 'b:' + B.ELDER_LOG], 6], ['b:' + B.PLANKS, 12], [['b:' + B.THATCH, ...LEAVES, 'fiber'], 10]], label: 'Dragon Roost' },
  { cat: 'Houses', out: ['kit_castle', 1], need: [[['b:' + B.STONE_BRICKS, 'b:' + B.COBBLE], 40], ['b:' + B.PLANKS, 12], ['b:' + B.GLASS, 4], [['b:' + B.CLOTH_RED, 'b:' + B.CLOTH_BLUE, 'fiber'], 2]], label: 'Castle' },
  { cat: 'Houses', out: ['kit_bunker', 1], need: [['iron', 8], [['b:' + B.COBBLE, 'b:' + B.STONE_BRICKS], 12], ['b:' + B.TORCH, 2]], label: 'Bunker' },
  { cat: 'Houses', out: ['kit_igloo', 1], need: [['b:' + B.SNOW_BRICK, 24], ['b:' + B.ICE, 2], [['fiber', 'b:' + B.CLOTH_WHITE], 4]], label: 'Igloo' },
  { cat: 'Houses', out: ['kit_garden', 1], need: [['b:' + B.PLANKS, 14], [FLOWERS, 4]], label: 'Pet Garden (fence)' },
  // ---- fun builds, toys, treats and more blocks
  { cat: 'Fun Builds', out: ['kit_bridge', 1], need: [['b:' + B.PLANKS, 20], [LOGS, 2], ['fiber', 4]], label: 'Bridge Kit' },
  { cat: 'Fun Builds', out: ['kit_treehouse', 1], need: [[[...LOGS, 'b:' + B.ELDER_LOG], 10], ['b:' + B.PLANKS, 30], [LEAVES, 8], ['b:' + B.GLASS, 2]], label: 'Treehouse' },
  { cat: 'Fun Builds', out: ['kit_lighthouse', 1], need: [[['b:' + B.STONE_BRICKS, 'b:' + B.COBBLE], 20], ['fiber', 12], [['b:' + B.LANTERN, 'sunstone'], 2], ['b:' + B.GLASS, 4]], label: 'Lighthouse' },
  { cat: 'Fun Builds', out: ['kit_bouncy', 1], need: [['copper', 4], ['fiber', 16], [FLOWERS, 4]], label: 'Bouncy Castle' },
  { cat: 'Fun Builds', out: ['kit_pool', 1], need: [[['b:' + B.STONE_BRICKS, 'b:' + B.COBBLE], 20], [['b:' + B.SAND, 'b:' + B.GLASS], 10], [['cobalt', 'lapis', 'b:' + B.FLOWER_BLUE], 2]], label: 'Swimming Pool' },
  { cat: 'Toys', out: ['bubble_wand', 1], need: [['stick', 1], [['b:' + B.GLASS, 'crystal'], 1], ['berry', 1]], label: 'Bubble Wand' },
  { cat: 'Toys', out: ['confetti', 4], need: [['fiber', 2], [FLOWERS, 2]], label: 'Confetti Popper ×4' },
  { cat: 'Toys', out: ['ball', 1], need: [['fiber', 3], [['b:' + B.CLOTH_RED, 'berry', 'ruby'], 1]], label: 'Squeaky Ball (for Hera)' },
  { cat: 'Food & Farm', out: ['smoothie', 1], need: [['berry', 3], ['milk', 1]], label: 'Berry Smoothie' },
  { cat: 'Food & Farm', out: ['pizza', 1], need: [['wheat', 2], ['milk', 1], [['carrot', 'pumpkin', 'fish', 'berry'], 1]], label: 'Pizza' },
  { cat: 'Food & Farm', out: ['ice_pop', 2], need: [['berry', 2], [['b:' + B.SNOW, 'b:' + B.ICE, 'b:' + B.ICE_BRICK, 'frost_core', 'crystal'], 1], ['stick', 1]], label: 'Ice Pop ×2' },
  { cat: 'Food & Farm', out: ['sushi', 2], need: [[['fish', 'salmon'], 1], ['wheat', 1], [LEAVES, 1]], label: 'Sushi Roll ×2' },
  { cat: 'Food & Farm', out: ['cupcake', 2], need: [['egg', 1], ['wheat', 1], ['berry', 2]], label: 'Cupcake ×2' },
  { cat: 'Building', out: ['b:' + B.DARK_PLANKS, 4], need: [[[...LOGS, 'b:' + B.ELDER_LOG], 1], ['coal', 1]], label: 'Dark Planks ×4' },
  { cat: 'Building', out: ['b:' + B.CARVED_WOOD, 2], need: [['b:' + B.DARK_PLANKS, 2]], label: 'Carved Wood ×2' },
  { cat: 'Building', out: ['b:' + B.THATCH, 4], need: [[['wheat', 'fiber'], 3]], label: 'Thatch ×4' },
  { cat: 'Building', out: ['b:' + B.CLOUD, 4], need: [['fiber', 2], [['b:' + B.SNOW, 'b:' + B.FLOWER_WHITE, 'b:' + B.CLOTH_WHITE], 2]], label: 'Cloud ×4' },
  { cat: 'Building', out: ['b:' + B.MUD_BRICK, 4], need: [['b:' + B.DIRT, 4], [['wheat', 'fiber'], 1]], label: 'Mud Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.SANDSTONE_BRICK, 4], need: [[['b:' + B.SANDSTONE, 'b:' + B.SAND], 4]], label: 'Sandstone Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.LAPIS_TILE, 4], need: [['b:' + B.STONE_BRICKS, 4], [['lapis', 'cobalt'], 1]], label: 'Lapis Tiles ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.SNOW_BRICK, 4], need: [[['b:' + B.SNOW, 'b:' + B.ICE], 4]], label: 'Snow Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.BONE_BLOCK, 2], need: [['fossil', 1]], label: 'Bone Block ×2' },
  { cat: 'Stone & Metal', out: ['b:' + B.ICE_BRICK, 4], need: [[['b:' + B.ICE, 'b:' + B.SNOW, 'b:' + B.GLACIER], 4]], label: 'Ice Bricks ×4' },
  { cat: 'Stone & Metal', out: ['b:' + B.MAGMA_BRICK, 2], need: [['b:' + B.BRICKS, 2], [['ember_core', 'b:' + B.MAGMA_ROCK, 'sunstone'], 1]], label: 'Magma Bricks ×2' },
  ...Object.entries(LAMPS).map(([c, id]) => ({ cat: 'Lights', out: ['b:' + id, 2], need: [['b:' + B.GLASS, 2], [{ cyan: 'cobalt', pink: 'berry', green: 'verdite', gold: 'sunstone' }[c], 1], ['copper', 1]], label: `${BLOCKS[id].name} ×2` })),
  ...Object.entries(STAINED).map(([c, id]) => ({ cat: 'Windows', out: ['b:' + id, 4], need: [['b:' + B.GLASS, 4], [DYE[c], 1]], label: `${BLOCKS[id].name} ×4` })),
  ...Object.entries(CLOTH).map(([c, [id]]) => ({ cat: 'Cloth', out: ['b:' + id, 2], need: c === 'white' ? [['fiber', 3]] : [['fiber', 3], [DYE[c], 1]], label: `${BLOCKS[id].name} ×2` })),
];
for (const [k, need] of Object.entries(REPAIR)) RECIPES.push({ cat: 'Repair', repair: k, out: [k, 0], need, label: 'Repair ' + ITEMS[k].name });
// fewer, clearer groups in the crafting tab, each with an icon, in three rows: gear, potions & food, and building
const CAT_MERGE = { Care: 'Voxling Potions', Potions: 'Voxling Potions', Fun: 'Building', Lights: 'Colours', Windows: 'Colours', Cloth: 'Colours' };
for (const r of RECIPES) r.cat = r.out[0] === 'restore_potion' ? 'Voxling Potions' : CAT_MERGE[r.cat] || r.cat;
const CAT_GROUPS = [
  ['Gear', ['Basics', 'Tools', 'Weapons', 'Armour', 'Repair', 'Ammo & Boom', 'Vehicles']],
  ['Potions & food', ['Capture', 'Voxling Potions', 'Health & Pets', 'Food & Farm']],
  ['Build', ['Houses', 'Fun Builds', 'Toys', 'Building', 'Stone & Metal', 'Colours']],
];
const CAT_ORDER = CAT_GROUPS.flatMap(([, c]) => c);
const CAT_ICON = { Basics: '🪵', Tools: '⛏️', Weapons: '⚔️', Armour: '🛡️', Repair: '🔧', 'Ammo & Boom': '💥', Vehicles: '🚁', Capture: '🔴', 'Voxling Potions': '🧪', 'Health & Pets': '❤️', 'Food & Farm': '🍕', Houses: '🏠', 'Fun Builds': '🎪', Toys: '🧸', Building: '🧱', 'Stone & Metal': '🪨', Colours: '🎨' };
const ORDERED = RECIPES.map((r, i) => [r, i]).sort((a, b) => (CAT_ORDER.indexOf(a[0].cat) - CAT_ORDER.indexOf(b[0].cat)) || a[1] - b[1]);
const dirName = (dx, dz) => { const a = Math.atan2(dx, -dz); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
export class Menus {
  constructor(g) { this.g = g; this.jsel = null; this.preview = null; }
  close() { this.g.ui.show('bag', false); this.g.ui.show('journal', false); this.g.ui.show('map-panel', false); this.g.ui.show('dim', false); }
  pick(g, grp, n) { if (!Array.isArray(grp)) return grp; for (const k of grp) if (this.g.inv.count(k) >= n) return k; return grp[0]; }
  can(r) { if (r.repair && (this.g.inv.count(r.repair) <= 0 || this.g.inv.dura(r.repair) >= 1)) return false; return r.need.every(([k, n]) => this.g.inv.count(this.pick(this.g, k, n)) >= n); }
  bag(tab) {
    const g = this.g, inv = g.inv, el = $('bag'); this.tab = tab || this.tab || 'team';
    const qd = g.quests ? (g.quests.ensure(), g.quests.list.filter((q) => q.done).length) : 0;
    const tabs = `<div class="bag-tabs">${[['team', `🐾 Voxlings (${g.team.length}/6)`], ['items', '🎒 Items'], ['craft', '🔨 Crafting'], ['pets', '🐶 Pets'], ['quests', `📜 Quests (${qd}/3)`], ['badges', `🏅 Badges (${g.badges.size}/${g.world.gyms.length})`]].map(([k, l]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    let body = '';
    if (this.tab === 'team') {
      const has = (k) => inv.count(k) > 0;
      const teamHTML = g.team.map((m, i) => { const sp = SPECIES_BY_ID[m.species]; const st = monStats(m); const f = m.hp / st.hp;
        return `<div class="mon ${i === 0 ? 'lead' : ''}" style="width:auto;pointer-events:auto"><div class="pic"><img src="${g.ui.portraits.get(m.species, m.radiant)}"></div><div class="info"><div class="nm">${m.radiant ? '<span style="color:#ffd46a">✦</span>' : ''}${sp.name} ${sp.types.map(typeDot).join('')}<span class="lv">Lv ${m.level}</span></div><div class="${f < 0.25 ? 'hp low' : f < 0.5 ? 'hp mid' : 'hp'}"><div style="width:${f * 100}%"></div></div><div style="font-size:11px;color:#9fb0cc;font-weight:800;margin-top:4px">${m.hp <= 0 ? '<span style="color:#ff8a8a">🩹 Hurt: needs a Restore Potion</span> · ' : ''}HP ${m.hp}/${st.hp} · ATK ${st.atk} · DEF ${st.def} · SPD ${st.spd}</div><div style="font-size:11px;color:#c8d4ec;font-weight:700;margin-top:2px">${m.moves.map((id) => MOVES[id].name).join(' · ')}</div><div style="font-size:11px;color:#ffd98a;font-weight:800;margin-top:2px">✦ ${ABILITIES[sp.ability] ? ABILITIES[sp.ability].name : ''}${sp.evo ? ` <span style="color:#9fb0cc">· evolves at Lv ${sp.evo.level}</span>` : ''}</div></div>
          <div style="display:flex;flex-direction:column;gap:4px">${i > 0 ? `<button class="btn small" data-lead="${i}">👑 Lead</button>` : '<span style="font-size:11px;color:#4ff0d8;font-weight:900;text-align:center">👑 LEAD</span>'}${m.hp > 0 && m.hp < st.hp && (has('berry') || has('tonic')) ? `<button class="btn small" data-heal="${i}">❤ Heal</button>` : ''}${m.hp <= 0 && has('restore_potion') ? `<button class="btn small primary" data-restorev="${i}">🩹 Restore</button>` : ''}${m.hp <= 0 && (has('revive') || has('golden_revive')) ? `<button class="btn small gold" data-rev="${i}">✨ Revive</button>` : ''}${has('star_snack') && m.level < 60 ? `<button class="btn small" data-snack="${i}" title="Star Snack: +1 level">⭐ +1 Lv</button>` : ''}${has('evo_crystal') && sp.evo ? `<button class="btn small gold" data-evo="${i}" title="Use an Evolution Crystal">💎 Evolve!</button>` : ''}${g.team.length > 1 ? `<button class="btn small" data-store="${i}">Store</button>` : ''}</div></div>`; }).join('');
      const sanct = g.sanctuary.map((m, i) => `<div class="jcell" data-take="${i}" title="Move to team"><img src="${g.ui.portraits.get(m.species, m.radiant)}"><div>${SPECIES_BY_ID[m.species].name}</div><div style="color:#9fb0cc">Lv ${m.level}</div></div>`).join('');
      // the care kit: what you have to look after your team, and where to make more
      const care = [['berry', 'heals a bit'], ['tonic', 'heals a lot'], ['restore_potion', 'fixes a hurt Voxling'], ['revive', 'wakes a fainted one'], ['star_snack', '+1 level'], ['evo_crystal', 'evolves now']];
      const kit = `<div class="carekit"><b>🧪 Care kit</b>${care.map(([k, what]) => `<span class="ck ${has(k) ? '' : 'none'}" title="${ITEMS[k].name}: ${what}"><img src="${itemIcon(k)}">×${inv.count(k)}<small>${what}</small></span>`).join('')}<button class="btn small primary" data-makecare="1">🔨 Make potions</button></div>
        <div class="carehelp">Use the buttons next to each Voxling: <b>❤ Heal</b>, <b>🩹 Restore</b> a hurt one, <b>⭐ +1 Lv</b> with a Star Snack, <b>💎 Evolve</b> with an Evolution Crystal, <b>👑 Lead</b> to pick who fights first.</div>`;
      body = kit + `<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:26px"><div><div style="display:flex;flex-direction:column;gap:8px">${teamHTML}</div><div style="margin-top:12px;color:#9fb0cc;font-weight:700;font-size:13px">Your lead Voxling follows you and fights first. Press F near a wild Voxling or a Ranger to battle.</div></div>
        <div><h3 style="margin-top:0">Sanctuary (${g.sanctuary.length})</h3>${sanct ? `<div class="grid">${sanct}</div>` : '<div style="color:#9fb0cc;font-weight:700">Captured Voxlings go here when your team is full. Click one to bring it along.</div>'}</div></div>`;
    } else if (this.tab === 'items') {
      const keys = Object.keys(inv.items).filter((k) => inv.count(k) > 0).sort((a, b) => (a.startsWith('b:') - b.startsWith('b:')) || a.localeCompare(b));
      body = `<h3 style="margin-top:0">Click an item to put it in your hotbar (selected slot 4-9)</h3><div class="items">${keys.map((k) => `<div class="item ${inv.slots.includes(k) ? 'hot' : ''}" data-item="${k}" title="${inv.name(k)}${!k.startsWith('b:') && ITEMS[k] ? ' — ' + ITEMS[k].desc : ''}"><img src="${itemIcon(k)}"><span class="n">${inv.count(k)}</span></div>`).join('')}</div>
        <div style="margin-top:14px;color:#9fb0cc;font-weight:700;font-size:13px">Hold a pickaxe to mine faster. Right-click (or tap Use) with a potion, tonic or lure to use it. Battle potions go in the battle Items menu. Star Snacks and Evolution Crystals can also be used from the Team tab.</div>`;
    } else if (this.tab === 'badges') {
      const P = g.player.pos; const dirName = (dx, dz) => { const a = Math.atan2(dx, -dz); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
      const slots = GYM_ORDER.map((t) => { const A = g.world.gyms.find((q) => q.type === t); if (!A) return ''; const Gm = GYMS[t]; const got = g.badges.has(t); const d = Math.round(Math.hypot(A.cx - P.x, A.cz - P.z));
        return `<div class="bslot ${got ? 'got' : 'no'}"><img src="${itemIcon('badge_' + t)}"><div class="t">${Gm.badge}</div><div class="s">${Gm.gym} · ${Gm.leader}</div><div class="s">${got ? '✓ Earned' : `${d} blocks ${dirName(A.cx - P.x, A.cz - P.z)}`}</div></div>`; }).join('');
      const A = g.world.grand; const champ = A ? `<div class="bslot ${g.champion ? 'got' : 'no'}" style="grid-column:1/-1;display:flex;align-items:center;gap:14px;text-align:left"><img src="${itemIcon('crown')}" style="width:58px;height:58px"><div><div class="t">${g.champion ? 'Champion of the island!' : 'Grand Arena — Champion Tata'}</div><div class="s">${g.champion ? 'You beat Tata, Jesse and Elea.' : `Earn all ${g.world.gyms.length} badges, then challenge Tata with Jesse and Elea at the Grand Arena (${Math.round(Math.hypot(A.cx - P.x, A.cz - P.z))} blocks ${dirName(A.cx - P.x, A.cz - P.z)}). Jesse and Elea will battle you any time!`}</div></div></div>` : '';
      body = `<div class="bslots">${slots}${champ}</div><div style="margin-top:12px;color:#9fb0cc;font-weight:700;font-size:13px">Gym leaders get stronger with every badge you earn, so you can take the gyms in any order. Gyms show as hexagons on your map (M).</div>`;
    } else if (this.tab === 'pets') {
      body = this.petsTab();
    } else if (this.tab === 'quests') {
      body = this.questsTab();
    } else {
      let cat = ''; let cf = this.craftCat || 'All'; if (cf !== 'All' && cf !== 'Ready' && !CAT_ORDER.includes(cf)) cf = this.craftCat = 'All';
      const has = (c) => RECIPES.some((r) => r.cat === c && (!r.repair || inv.count(r.repair) > 0));
      const ready = (c) => RECIPES.some((r) => r.cat === c && this.can(r));
      const nReady = RECIPES.filter((r) => this.can(r)).length;
      const chip = (c, label) => `<button class="cchip ${c === cf ? 'on' : ''}" data-ccat="${c}">${label}${c !== 'All' && c !== 'Ready' && ready(c) ? ' <span class="dot"></span>' : ''}</button>`;
      const chips = `<div class="cgroups"><div class="crow">${chip('All', '✨ Everything')}${chip('Ready', `✅ I can make now (${nReady})`)}</div>${CAT_GROUPS.map(([gl, cs]) => `<div class="crow"><span class="cglabel">${gl}</span>${cs.filter(has).map((c) => chip(c, `${CAT_ICON[c] || ''} ${c}`)).join('')}</div>`).join('')}</div>`;
      const repairs = ORDERED.filter(([r]) => r.repair && inv.count(r.repair) > 0);
      const list = ORDERED.filter(([r]) => (cf === 'All' || (cf === 'Ready' ? this.can(r) : r.cat === cf)) && (!r.repair || inv.count(r.repair) > 0));
      // each recipe is a little card: what it makes and the Craft button on top, then what it needs (what you have / how many)
      const card = (r, i) => {
        const ok = this.can(r); const du = r.repair ? Math.round(inv.dura(r.repair) * 100) : 0;
        const need = r.need.map(([k, n]) => { const kk = this.pick(g, k, n); const have = Array.isArray(k) ? Math.max(...k.map((x) => inv.count(x))) : inv.count(k); return `<span class="ing ${have >= n ? 'got' : 'miss'}" title="${inv.name(kk)}${Array.isArray(k) ? ' (or similar)' : ''}"><img src="${itemIcon(kk)}" alt=""><b>${Math.min(have, 999)}/${n}</b></span>`; }).join('');
        return `<div class="rcard ${ok ? 'ok' : 'no'}"><div class="rtop"><img class="rout" src="${itemIcon(r.out[0])}" alt=""><span class="rname">${r.label}${r.repair ? ` <b style="color:${du > 50 ? '#7dffb2' : du > 20 ? '#ffd24a' : '#ff8a8a'}">${du}%</b>` : ''}</span><button class="btn small ${ok ? 'primary' : ''}" data-craft="${i}" ${ok ? '' : 'disabled'}>${r.repair ? 'Repair' : 'Craft'}</button></div><div class="rneed">${need}</div></div>`;
      };
      body = chips + `<div class="rgrid">${list.map(([r, i]) => { const head = cf !== 'Ready' && r.cat !== cat ? `<div class="rcat">${CAT_ICON[(cat = r.cat)] || ''} ${cat.toUpperCase()}</div>` : ''; return head + card(r, i); }).join('')}${cf === 'Repair' && !repairs.length ? '<div style="color:#9fb0cc;font-weight:700">You have no weapons, armour or pickaxes to repair yet.</div>' : ''}${cf === 'Ready' && !list.length ? '<div style="color:#d0dbf0;font-weight:800;grid-column:1/-1">Nothing yet! Pick a group above to see what each thing needs: the numbers show what you have and how many you need.</div>' : ''}</div>
        <div style="margin-top:12px;color:#9fb0cc;font-weight:700;font-size:13px">Punch trees for logs · mine stone for cobblestone · copper, coal and cobalt hide in rock faces · iron, sunstone and amethyst need a Stone Pickaxe · rubies and verdite lie deep down and need an Iron or Cobalt Pickaxe · tall grass gives plant fiber for cloth.</div>`;
    }
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Bag</h2>${tabs}${body}<div class="menu" style="margin-top:18px"><button class="btn primary" id="bag-close">Close (Tab)</button></div>`;
    el.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.bag(b.dataset.tab); });
    el.querySelectorAll('[data-craft]').forEach((b) => b.onclick = () => { const r = RECIPES[+b.dataset.craft]; if (!this.can(r)) return; r.need.forEach(([k, n]) => inv.take(this.pick(g, k, n), n));
      if (r.repair) { inv.repair(r.repair); g.audio.sfx('levelup'); g.ui.toast(`${ITEMS[r.repair].name} repaired — good as new!`, 'good', itemIcon(r.repair)); g.save && g.save(); this.bag(); return; } inv.add(r.out[0], r.out[1]); if (!r.out[0].startsWith('b:') && !inv.slots.includes(r.out[0])) { const e = inv.slots.findIndex((x, idx) => idx >= 3 && (!x || inv.count(x) <= 0)); if (e >= 0) inv.slots[e] = r.out[0]; } g.audio.sfx('crate'); g.ui.toast(`Crafted ${r.label}`, 'good', itemIcon(r.out[0])); g.quests && g.quests.add('craft', 1); if (g.armor) g.armor.crafted(r.out[0]); this.bag(); });
    el.querySelectorAll('[data-ccat]').forEach((b) => b.onclick = () => { this.craftCat = b.dataset.ccat; g.audio.sfx('click'); this.bag(); });
    el.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); g.ui.closePanels(); g.openCompanions && g.openCompanions(); });
    el.querySelectorAll('[data-pmode]').forEach((b) => b.onclick = () => { const [id, m] = b.dataset.pmode.split(':'); const p = g.pets.list.find((x) => x.id === id); if (p) g.pets.setMode(p, m); this.bag(); });
    el.querySelectorAll('[data-sock]').forEach((b) => b.onclick = () => { const h = g.pets.hera; const k = b.dataset.sock; if (h.runes.includes(k)) { g.ui.toast('Hera is already wearing that rune', 'fail'); return; } if (h.runes.length >= 3) { g.ui.toast('Hera\'s collar is full! Tap a rune in the collar to take it out first', 'fail'); return; } if (!inv.take(k)) return; h.setRunes([...h.runes, k]); g.audio.sfx('shrine'); g.ui.toast(`${ITEMS[k].name} added to Hera's collar!`, 'bonus', itemIcon(k)); g.vfx.burst('success', h.center(new g.THREE.Vector3()), 30, { speed: 0.5 }); h.happyT = 2; g.save(); this.bag(); });
    el.querySelectorAll('[data-unsock]').forEach((b) => b.onclick = () => { const h = g.pets.hera; const k = b.dataset.unsock; h.setRunes(h.runes.filter((r) => r !== k)); inv.add(k, 1); g.audio.sfx('click'); g.save(); this.bag(); });
    el.querySelectorAll('[data-callcats]').forEach((b) => b.onclick = () => { if (g.useItemPublic) { g.closeMenus(); g.useItemPublic('cat_potion'); } });
    el.querySelectorAll('[data-restorev]').forEach((b) => b.onclick = () => { const m = g.team[+b.dataset.restorev]; if (m && m.hp <= 0 && inv.take('restore_potion')) { m.hp = monStats(m).hp; g.audio.sfx('heal'); g.ui.toast(`${SPECIES_BY_ID[m.species].name} is all better!`, 'good', itemIcon('restore_potion')); if (!g.companion && g.companionOut) g.respawnCompanion(); g.save(); } this.bag(); });
    el.querySelectorAll('[data-gobase]').forEach((b) => b.onclick = () => { g.closeMenus(); g.homes && g.homes.goBase(); });
    el.querySelectorAll('[data-sendcats]').forEach((b) => b.onclick = () => { g.pets.catsLeave(); g.audio.sfx('click'); this.bag(); });
    el.querySelectorAll('[data-allhome]').forEach((b) => b.onclick = () => { const n = g.pets.allHome(); g.audio.sfx('click'); if (n) g.ui.toast('Everyone is heading home. Have fun on your own adventure!', 'good'); this.bag(); });
    el.querySelectorAll('[data-allback]').forEach((b) => b.onclick = () => { g.pets.allBack(); g.audio.sfx('click'); this.bag(); });
    el.querySelectorAll('[data-restore]').forEach((b) => b.onclick = () => { const p = g.pets.list.find((x) => x.id === b.dataset.restore); if (p && g.restorePet) g.restorePet(p); this.bag(); });
    el.querySelectorAll('[data-feed]').forEach((b) => b.onclick = () => { const d = g.pets.dragon; if (d) d.feed(b.dataset.feed); g.save && g.save(); this.bag(); });
    el.querySelectorAll('[data-dup]').forEach((b) => b.onclick = () => { const d = g.pets.dragon; if (d) d.upgrade(b.dataset.dup); this.bag(); });
    el.querySelectorAll('[data-drune]').forEach((b) => b.onclick = () => {
      const d = g.pets.dragon; const k = b.dataset.drune; if (!d) return;
      if (d.runes.includes(k)) { g.ui.toast(`${d.name} is already wearing that rune`, 'fail'); return; }
      if (d.runes.length >= 2) { g.ui.toast('Both rune slots are full. Tap a rune to take it out first.', 'fail'); return; }
      if (!inv.take(k)) return; d.setRunes([...d.runes, k]); g.audio.sfx('shrine'); g.ui.toast(`${d.name} shimmers with the ${ITEMS[k].name}!`, 'bonus', itemIcon(k)); g.save(); this.bag();
    });
    el.querySelectorAll('[data-undrune]').forEach((b) => b.onclick = () => { const d = g.pets.dragon; const k = b.dataset.undrune; if (!d) return; d.setRunes(d.runes.filter((r) => r !== k)); inv.add(k, 1); g.audio.sfx('click'); g.save(); this.bag(); });
    el.querySelectorAll('[data-swapdragon]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); g.pets.swapDragon(+b.dataset.swapdragon); this.bag(); });
    el.querySelectorAll('[data-dragonevo]').forEach((b) => b.onclick = () => { const d = g.pets.dragon; if (d && inv.take('evo_crystal')) { d.evolveNow(); g.ui.toast(`${d.name} is glowing… close your bag to watch it grow!`, 'bonus'); g.audio.sfx('shrine'); } this.bag(); });
    el.querySelectorAll('[data-item]').forEach((b) => b.onclick = () => { const k = b.dataset.item; if (inv.slots.includes(k)) return; const i = inv.sel >= 3 ? inv.sel : inv.slots.findIndex((x, idx) => idx >= 3 && (!x || inv.count(x) <= 0)); inv.slots[i >= 3 ? i : 8] = k; g.audio.sfx('click'); this.bag(); });
    el.querySelectorAll('[data-makecare]').forEach((b) => b.onclick = () => { g.audio.sfx('click'); this.craftCat = 'Voxling Potions'; this.bag('craft'); });
    el.querySelectorAll('[data-lead]').forEach((b) => b.onclick = () => { const i = +b.dataset.lead; const [m] = g.team.splice(i, 1); g.team.unshift(m); g.audio.sfx('click'); if (g.companionOut) g.respawnCompanion(); this.bag(); });
    el.querySelectorAll('[data-store]').forEach((b) => b.onclick = () => { const i = +b.dataset.store; const [m] = g.team.splice(i, 1); g.sanctuary.push(m); g.audio.sfx('click'); if (i === 0 && g.companionOut) g.respawnCompanion(); this.bag(); });
    el.querySelectorAll('[data-take]').forEach((b) => b.onclick = () => { if (g.team.length >= 6) { g.ui.toast('Team is full (6)', 'fail'); return; } const [m] = g.sanctuary.splice(+b.dataset.take, 1); g.team.push(m); g.audio.sfx('click'); this.bag(); });
    el.querySelectorAll('[data-heal]').forEach((b) => b.onclick = () => { const m = g.team[+b.dataset.heal]; const st = monStats(m); const k = inv.count('berry') && m.hp >= st.hp * 0.5 ? 'berry' : inv.count('tonic') ? 'tonic' : 'berry'; if (!inv.take(k)) return; m.hp = k === 'tonic' ? st.hp : Math.min(st.hp, m.hp + Math.ceil(st.hp * 0.5)); g.audio.sfx('heal'); if (g.companion && g.companion.mon === m) g.companion.hp = m.hp; this.bag(); });
    el.querySelectorAll('[data-rev]').forEach((b) => b.onclick = () => { const m = g.team[+b.dataset.rev]; g.useOn(inv.count('golden_revive') ? 'golden_revive' : 'revive', m); this.bag(); });
    el.querySelectorAll('[data-snack]').forEach((b) => b.onclick = () => { g.useOn('star_snack', g.team[+b.dataset.snack]); this.bag(); });
    el.querySelectorAll('[data-evo]').forEach((b) => b.onclick = () => { const m = g.team[+b.dataset.evo]; if (g.useOn('evo_crystal', m)) { g.closeMenus(); } });
    $('bag-close').onclick = () => g.closeMenus(); el.querySelector('[data-x]').onclick = () => g.closeMenus();
    g.ui.show('bag'); g.ui.show('dim');
  }
  petsTab() {
    const g = this.g, inv = g.inv, P = g.player.pos; if (!g.pets) return '<div>Your pets are on their way…</div>';
    const h = g.pets.hera; const hpBar = (p, w = 160) => { const f = p.hp / p.maxHp; return `<div class="${f < 0.25 ? 'hp low' : f < 0.5 ? 'hp mid' : 'hp'}" style="width:${w}px"><div style="width:${f * 100}%"></div></div>`; };
    const modeBtns = (p) => `<div class="seg" style="margin-top:8px">${MODES.map((m) => `<button data-pmode="${p.id}:${m}" class="${(p.with ? p.mode : 'home') === m ? 'on' : ''}">${m === 'home' ? '🏠 ' : ''}${MODE_NAME[m]}</button>`).join('')}</div>`;
    const rest = inv.count('restore_potion'); const hurtRow = (p) => (p.injured ? `<div class="hurtrow">🩹 <b>${p.name} is hurt</b> and can't ${p.isDragon ? 'fly, fight or help' : 'fight, dig or help'} until ${p.isDragon ? 'it gets' : 'she gets'} a Restore Potion. <button class="btn small ${rest ? 'primary' : ''}" data-restore="${p.id}" ${rest ? '' : 'disabled'}><img src="${itemIcon('restore_potion')}" style="width:18px;height:18px;vertical-align:-4px"> Give one (×${rest})</button></div>` : '');
    const slots = [0, 1, 2].map((i) => { const r = h.runes[i]; return r ? `<button class="rslot full" data-unsock="${r}" title="${ITEMS[r].name}: tap to take it out" style="border-color:#${RUNE_COLOR[r].toString(16).padStart(6, '0')}"><img src="${itemIcon(r)}"></button>` : '<div class="rslot"><span>empty</span></div>'; }).join('');
    const owned = RUNES.filter((r) => inv.count(r) > 0);
    const runeList = owned.length ? `<div class="items" style="margin-top:6px">${owned.map((r) => `<div class="item" data-sock="${r}" title="${ITEMS[r].name} — ${ITEMS[r].desc}"><img src="${itemIcon(r)}"><span class="n">${inv.count(r)}</span></div>`).join('')}</div>` : '<div style="color:#9fb0cc;font-weight:700;font-size:13px;margin-top:6px">No runes in your bag yet. Hera sometimes digs them up, night monsters drop them, and quests give them as prizes.</div>';
    const worn = h.runes.map((r) => `<div style="font-size:12.5px;font-weight:700;color:#d0dbf0;margin-top:4px"><b style="color:#${RUNE_COLOR[r].toString(16).padStart(6, '0')}">${ITEMS[r].name}:</b> ${ITEMS[r].desc.replace(/^In Hera's collar: /, '')}</div>`).join('');
    const Hm = g.pets.home; const cd = Hm ? Math.round(Math.hypot(Hm.x - P.x, Hm.z - P.z)) : 0; const where = Hm ? `${cd} blocks ${dirName(Hm.x - P.x, Hm.z - P.z)} of here` : '';
    const cats = g.pets.cats; const catPots = inv.count('cat_potion'); const touch = g.touchUI && g.touchUI.on;
    const withYou = g.pets.list.filter((p) => p.with).length, away = g.pets.list.filter((p) => p.ownMode && !p.with).length;
    const top = `<div class="solo"><div><b>Play solo?</b> Send your pets home and they wait for you there${g.homes && g.homes.base ? ' at your base' : ''} (${where}). Call them back any time.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small primary" data-pick="1">👥 Choose who comes</button><button class="btn small" data-allhome="1" ${withYou ? '' : 'disabled'}>🏠 Everyone home</button><button class="btn small primary" data-allback="1" ${away ? '' : 'disabled'}>🐾 Everyone come back</button></div></div>`;
    const heraCard = `<div class="petcard"><div style="display:flex;gap:14px;align-items:center"><img src="${petIcon('hera')}" style="width:84px;height:84px"><div><div style="font-size:22px;font-weight:900">Hera <span style="color:#ff8ab0">♥</span></div><div style="font-size:12.5px;color:#9fb0cc;font-weight:800">The family dog · HP ${h.hp}/${h.maxHp}${!h.with ? ' · <span style="color:#ffd24a">at home</span>' : ''}</div>${hpBar(h)}${modeBtns(h)}</div></div>${hurtRow(h)}
        <div style="font-size:12.5px;color:#c8d4ec;font-weight:700;margin-top:10px">Follow: walks with you and digs up treasure. Attack: fights night monsters and jumps into your battles to help. Stay: waits where she is. Home: goes home${g.homes && g.homes.has('kennel') ? ' to her kennel' : ''} so you can play solo. ${touch ? 'Tip: tap her picture in the corner to switch.' : 'Tip: press H to switch.'}</div>
        <h3 style="margin:14px 0 6px">Magic collar</h3><div class="rslots">${slots}</div>${worn}
        <h3 style="margin:14px 0 4px">Runes in your bag <span style="font-size:12px;color:#9fb0cc">(tap one to put it on Hera)</span></h3>${runeList}</div>`;
    const catCard = `<div class="petcard"><div style="display:flex;gap:10px;align-items:center"><img src="${petIcon('maisie')}" style="width:70px;height:70px"><img src="${petIcon('dora')}" style="width:70px;height:70px"><div><div style="font-size:20px;font-weight:900">Maisie &amp; Dora</div><div style="font-size:12.5px;color:#9fb0cc;font-weight:800">Two friendly island cats${g.homes && g.homes.has('cathouse') ? ' · they live in your cat house' : ''}</div></div></div>
        <div style="font-size:13px;color:#d0dbf0;font-weight:700;margin-top:10px;line-height:1.5">${g.pets.catsWith ? '<b style="color:#7dffb2">They are with you right now!</b> They fight night monsters and help in battles.' : `They live ${where} (look for the paw on your map).`}<br>Drink a <b>Cat Summon Potion</b> in a battle (Items) and they come running to help you beat strong Voxlings. Drink one out here and they stay with you for 3 minutes.</div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap"><img src="${itemIcon('cat_potion')}" style="width:34px;height:34px"><b>×${catPots}</b><button class="btn small ${catPots ? 'primary' : ''}" data-callcats="1" ${catPots && !g.pets.catsWith ? '' : 'disabled'}>Call them now</button>${g.pets.catsWith ? '<button class="btn small" data-sendcats="1">🏠 Send them home</button>' : ''}</div>
        ${cats.filter((c) => c.injured).map((c) => hurtRow(c)).join('')}
        <div style="font-size:12px;color:#9fb0cc;font-weight:700;margin-top:8px">Brew Cat Summon Potions in Crafting → Health &amp; Pets. ${cats.map((c) => `${c.name}: HP ${c.hp}/${c.maxHp}`).join(' · ')}</div></div>`;
    const hexc = (r) => '#' + (RUNE_COLOR[r] || 0xffffff).toString(16).padStart(6, '0');
    const dragonRunes = (d) => {
      const slots = [0, 1].map((i) => { const r = d.runes[i]; return r ? `<button class="rslot full" data-undrune="${r}" title="${ITEMS[r].name}: tap to take it out" style="border-color:${hexc(r)}"><img src="${itemIcon(r)}"></button>` : '<div class="rslot">empty</div>'; }).join('');
      const worn = d.runes.map((r) => `<div style="font-size:12.5px;font-weight:700;color:#d0dbf0;margin-top:4px"><b style="color:${hexc(r)}">${ITEMS[r].name}:</b> ${DRAGON_RUNES[r]}</div>`).join('');
      const owned = RUNES.filter((r) => inv.count(r) > 0 && !d.runes.includes(r));
      const list = owned.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${owned.map((r) => `<button class="btn small" data-drune="${r}" title="${ITEMS[r].name}: ${DRAGON_RUNES[r]}" ${d.runes.length >= 2 ? 'disabled' : ''}><img src="${itemIcon(r)}" style="width:20px;height:20px;vertical-align:-5px"> ${ITEMS[r].name.replace(' Rune', '')} ×${inv.count(r)}</button>`).join('')}</div>` : '<div style="font-size:12px;color:#9fb0cc;font-weight:700;margin-top:4px">No runes in your bag. Hera digs them up, night monsters drop them, and Ptero Raiders and wild dragons sometimes do too.</div>';
      return `<div style="display:flex;gap:8px;align-items:center">${slots}</div>${worn}${list}`;
    };
    const d = g.pets.dragon; let dragonCard;
    if (d) {
      const next = d.nextXp; const grow = next ? Math.min(1, d.xp / next) : 1; const food = FOOD_LIST.map((k) => `<button class="btn small" data-feed="${k}" ${inv.count(k) ? '' : 'disabled'} title="${ITEMS[k].name}: +${FOODS[k]} growth"><img src="${itemIcon(k)}" style="width:20px;height:20px;vertical-align:-5px"> ×${inv.count(k)}</button>`).join('');
      dragonCard = `<div class="petcard" style="grid-column:1/-1"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img src="${petIcon('dragon', d.color)}" style="width:84px;height:84px"><div style="flex:1;min-width:240px"><div style="font-size:22px;font-weight:900">${d.name} <span style="color:#ffb070">${d.power.icon}</span></div><div style="font-size:12.5px;color:#9fb0cc;font-weight:800">${DRAGON_COLORS[d.color].name} ${d.stageName} · ${d.power.name} power · HP ${d.hp}/${d.maxHp}${!d.with ? ' · <span style="color:#ffd24a">at home</span>' : ''}</div>${hpBar(d)}
          <div style="font-size:12px;font-weight:800;color:#ffd0a0;margin-top:6px">${next ? `Growing: ${Math.floor(d.xp)} / ${next}` : 'All grown up!'}</div><div class="hp" style="width:220px;height:7px"><div style="width:${grow * 100}%;background:linear-gradient(90deg,#ff9a3a,#ffd24a)"></div></div>${modeBtns(d)}</div></div>${hurtRow(d)}
        <div style="font-size:12.5px;color:#c8d4ec;font-weight:700;margin-top:10px;line-height:1.5">${d.stage === 0 ? 'A baby dragon! It puffs little fireballs at night monsters and helps in battles. Feed it treats and take it on adventures (it grows from beating monsters and winning battles too) and it grows into a young dragon, then a big dragon you can fly on.' : d.stage === 1 ? 'A young dragon! It can flutter about and shoot bigger fireballs. Keep feeding it and battling together, and soon it will be big enough to ride.' : `A grown dragon! Walk up to ${d.name} and press ${touch ? '✋' : 'E'} to climb on and fly. Hold ${touch ? 'Fire' : 'click'} to breathe fire and ${touch ? 'tap Fireball' : 'right-click'} to shoot fireballs. Its fire runs out and comes back after a moment. See the glowing rings high in the sky near camp? They are dragon portals: fly ${d.name} through one to zoom to another island, and back through it to come home!`} ${touch ? `Tap its picture in the corner` : 'Press R'} to switch Follow / Attack / Stay / Home.</div>
        <div style="font-size:13px;color:#ffd0a0;font-weight:800;margin-top:8px">${d.power.icon} ${d.power.name} power: ${d.power.desc}</div>
        <h3 style="margin:12px 0 6px">Upgrades <span style="font-size:12px;color:#9fb0cc">(spend gems to make ${d.name} even better)</span></h3><div style="display:flex;gap:8px;flex-wrap:wrap">${Object.entries(DRAGON_UPS).map(([k, U]) => { const lv = d.up[k]; const need = lv < 2 ? U.cost[lv] : null; const ok = need && need.every(([it, n]) => inv.count(it) >= n); return `<div style="background:#16203a;border-radius:12px;padding:8px 10px;min-width:170px"><div style="font-weight:900">${U.icon} ${U.name} <span style="color:#ffd24a">${'★'.repeat(lv + 1)}${'☆'.repeat(2 - lv)}</span></div><div style="font-size:11.5px;color:#9fb0cc;font-weight:700">${U.desc}</div>${need ? `<button class="btn small${ok ? ' primary' : ''}" data-dup="${k}" style="margin-top:6px" ${ok ? '' : 'disabled'}>Upgrade: ${need.map(([it, n]) => `<img src="${itemIcon(it)}" style="width:18px;height:18px;vertical-align:-4px">×${n}`).join(' ')}</button>` : '<div style="font-size:12px;color:#7dffb2;font-weight:800;margin-top:6px">Top level!</div>'}</div>`; }).join('')}</div>
        <h3 style="margin:12px 0 6px">Dragon runes <span style="font-size:12px;color:#9fb0cc">(two slots: each rune changes ${d.name}'s colours and gives it a new power)</span></h3>${dragonRunes(d)}
        <h3 style="margin:12px 0 6px">Feed ${d.name} <span style="font-size:12px;color:#9fb0cc">(treats help it grow)</span></h3><div style="display:flex;gap:6px;flex-wrap:wrap">${food}${d.stage < 2 && inv.count('evo_crystal') ? `<button class="btn small primary" data-dragonevo="1"><img src="${itemIcon('evo_crystal')}" style="width:20px;height:20px;vertical-align:-5px"> Grow now!</button>` : ''}</div></div>`;
    } else dragonCard = `<div class="petcard" style="grid-column:1/-1;opacity:.85"><div style="display:flex;gap:14px;align-items:center"><div style="width:70px;height:70px;border-radius:50%;background:#1a2440;display:grid;place-items:center;font-size:34px">🥚</div><div><div style="font-size:20px;font-weight:900">A dragon of your own?</div><div style="font-size:13px;color:#c8d4ec;font-weight:700;margin-top:4px;line-height:1.5">${g.eggTaken || Object.keys(g.dragonEggs || {}).length ? 'You have a dragon egg! Put it down somewhere (select it, then right-click the ground) and tap it until it hatches.' : 'Every island has a castle, and on the roof of each castle a dragon egg waits in a nest. Each island\'s egg hatches into a different kind of dragon with its own power!'}</div></div></div></div>`;
    const roost = g.pets.roost || [];
    if (roost.length) dragonCard += `<div class="petcard" style="grid-column:1/-1"><h3 style="margin:0 0 8px">🐉 Resting in the roost <span style="font-size:12px;color:#9fb0cc">(one dragon comes with you at a time)</span></h3><div style="display:flex;gap:8px;flex-wrap:wrap">${roost.map((o, i) => { const C = DRAGON_COLORS[o.color] || DRAGON_COLORS.ember; const PW = DRAGON_POWERS[o.color] || DRAGON_POWERS.ember; const st = DSTAGES[Math.max(0, Math.min(2, o.stage | 0))]; return `<div style="display:flex;gap:8px;align-items:center;background:#16203a;border-radius:12px;padding:6px 10px"><img src="${petIcon('dragon', o.color)}" style="width:44px;height:44px"><div><div style="font-weight:900">${String(o.name || 'Dragon').replace(/[<>&]/g, '')} ${PW.icon}</div><div style="font-size:11.5px;color:#9fb0cc;font-weight:800">${C.name} ${st.name}</div></div><button class="btn small primary" data-swapdragon="${i}">Take out</button></div>`; }).join('')}</div></div>`;
    const base = g.homes ? g.homes.summaryHTML(P) : '';
    return `${top}<div class="petgrid">${heraCard}${catCard}${dragonCard}</div>${base}`;
  }
  questsTab() {
    const g = this.g; if (!g.quests) return ''; g.quests.ensure();
    const rows = g.quests.list.map((q) => { const d = g.quests.def(q.id); const f = q.have / q.need; return `<div class="qrow ${q.done ? 'done' : ''}"><div class="qt">${q.done ? '✓ ' : ''}${g.quests.text(q)}</div><div class="hp" style="width:220px"><div style="width:${f * 100}%"></div></div><div class="qn">${q.id === 'ride' ? Math.min(q.have, q.need) : q.have} / ${q.need}</div><div class="qr">${d.reward.map(([k, n]) => `<img src="${itemIcon(k === 'rune' ? 'rune_treasure' : k)}" title="${k === 'rune' ? 'A random rune' : g.inv.name(k)}"><span>×${n}</span>`).join('')}</div></div>`; }).join('');
    return `<h3 style="margin-top:0">Today's quests · Day ${g.dayCount}</h3><div class="qlist">${rows}</div><div style="margin-top:14px;color:#9fb0cc;font-weight:700;font-size:13px">New quests every morning. Finish all three for a bonus prize: a rune, a Star Snack and Prism Orbs!${g.quests.bonus ? ' <b style="color:#7dffb2">Bonus collected today ✓</b>' : ''}</div>`;
  }
  journal() {
    const g = this.g, el = $('journal'), J = g.journal;
    const sel = this.jsel || [...J.seen][0] || SPECIES[0].id;
    const sp = SPECIES_BY_ID[sel]; const seen = J.seen.has(sel), caught = J.caught.has(sel);
    const habitats = [...new Set((g.world.lava ? sp.lspawn || [] : g.world.xmas ? sp.xspawn || [] : g.world.norse ? (sp.nspawn || sp.spawn) : g.world.egypt ? sp.espawn || [] : g.world.dino ? sp.dspawn || [] : sp.spawn).map((s) => g.world.biomeName(s[0])))].join(', ') || (sp.rexOnly ? 'Rex Valley on Dino Island, once Dr. Digby has his fossils' : sp.xmasOnly ? 'Christmas Isle only' : sp.lavaOnly ? 'Lava Kingdom only' : sp.norseOnly ? 'Runeheim only' : sp.egyptOnly ? 'Sunsand Egypt only' : sp.dinoOnly ? 'Dino Island only' : sp.legendary && sp.fish ? 'Deep sea, at night: hooked with a fishing rod' : '—');
    const fishTip = sp.fish ? '<br>Tip: <span style="color:#9ae0ff">easiest to catch with a fishing rod 🎣</span>' : '';
    const timeName = { day: 'Daytime', night: 'Night only', dusk: 'Dusk & night', any: 'Any time' }[sp.time];
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Field Journal <span style="font-size:15px;color:#9fb0cc;font-weight:800;margin-left:10px">Seen ${J.seen.size} · Caught ${J.caught.size} / ${SPECIES.length}</span></h2>
      <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:24px">
        <div class="grid">${SPECIES.map((s) => `<div class="jcell ${J.seen.has(s.id) ? '' : 'unseen'} ${s.id === sel ? 'sel' : ''}" data-sp="${s.id}"><span class="num">#${String(s.index).padStart(2, '0')}</span>${J.caught.has(s.id) ? '<span class="caught"></span>' : ''}<img src="${g.ui.portraits.get(s.id)}"><div>${J.seen.has(s.id) ? s.name : '???'}</div></div>`).join('')}</div>
        <div class="glass" style="padding:18px;text-align:center;background:rgba(255,255,255,0.03)">
          <img src="${g.ui.portraits.get(sel)}" style="width:190px;height:190px;${seen ? '' : 'filter:brightness(0) opacity(.4)'}">
          <div style="font-size:26px;font-weight:900">${seen ? sp.name : '???'} <span style="font-size:14px;color:#9fb0cc">#${String(sp.index).padStart(2, '0')}</span></div>
          <div style="margin:8px 0">${seen ? sp.types.map(typeTag).join(' ') : ''}</div>
          <div style="font-size:13.5px;line-height:1.5;color:#d0dbf0;font-weight:600;margin:10px 0">${seen ? sp.desc : 'Not yet discovered. Explore new biomes, and try visiting at different times of day.'}</div>
          ${seen ? `<div style="text-align:left;font-size:12.5px;font-weight:800;color:#9fb0cc;margin-top:12px">Habitat: <span style="color:#eef4ff">${habitats}</span><br>Active: <span style="color:#eef4ff">${timeName}</span><br>Temperament: <span style="color:#eef4ff;text-transform:capitalize">${sp.temperament}</span>${sp.legendary ? '<br><span style="color:#ffd46a">★ Legendary</span>' : ''}${fishTip}${ABILITIES[sp.ability] ? `<br>Ability: <span style="color:#ffd98a">✦ ${ABILITIES[sp.ability].name}</span> <span style="color:#c8d4ec;font-weight:700">— ${ABILITIES[sp.ability].desc}</span>` : ''}${evoOf(sp) ? `<br>Evolves into <span style="color:#7dffb2">${J.seen.has(evoOf(sp).id) ? evoOf(sp).name : '???'}</span> at Lv ${sp.evo.level}` : ''}${preEvoOf(sp) ? `<br>Evolves from <span style="color:#7dffb2">${preEvoOf(sp).name}</span>` : ''}</div>` : ''}
          ${caught ? `<div style="margin-top:12px;text-align:left">${['hp', 'atk', 'def', 'spd'].map((k) => `<div class="statbar"><span>${k.toUpperCase()}</span><div class="t"><div style="width:${Math.min(100, sp.base[k])}%"></div></div><span>${sp.base[k]}</span></div>`).join('')}</div>` : ''}
          ${seen && !caught ? '<div style="margin-top:12px;color:#ffcf4a;font-weight:800;font-size:13px">Seen but not caught</div>' : ''}
        </div></div>
      <div class="menu" style="margin-top:18px"><button class="btn primary" id="j-close">Close (J)</button></div>`;
    el.querySelectorAll('[data-sp]').forEach((d) => d.onclick = () => { this.jsel = d.dataset.sp; g.audio.sfx('click'); this.journal(); });
    $('j-close').onclick = () => g.closeMenus(); el.querySelector('[data-x]').onclick = () => g.closeMenus();
    g.ui.show('journal'); g.ui.show('dim');
  }
  map() {
    const g = this.g, el = $('map-panel');
    el.innerHTML = `<button class="pclose" data-x="1" aria-label="Close">✕</button><h2>Island Map</h2><canvas id="bigmap" width="384" height="384"></canvas><div style="margin-top:10px;font-weight:800;color:#9fb0cc;font-size:13px"><span style="color:#fff">▲</span> You · <span style="color:#ff8a3a">●</span> Camp · <span style="color:#ffcf4a">■</span> Supply crate (nearby) · <span style="color:#ff5f6d">◆</span> Ranger · <span style="color:#7dffb2">●</span> Friend · <span style="color:#4ff0d8">⬢</span> Gym · <span style="color:#ffcf4a">⬢</span> Grand Arena · <span style="color:#d8d8e8">⬢</span> C castle · K fort · V village · U bunker · <span style="color:#c48aff">◯</span> Dragon portals (high in the sky) · <span style="color:#ffb0d8">🐾</span> Maisie &amp; Dora · <span style="color:#4ff0d8">■</span> Vehicle${g.world.village ? ' · <span style="color:#ff5f6d">⬢</span> Santa' : ''}${g.world.goblin ? ' · <span style="color:#8fe8ff">⬢</span> Frostnip' : ''}${g.world.fortress ? ' · <span style="color:#ff5a1a">⬢</span> Magmaw\'s Fortress · <span style="color:#ff7a2a">▲</span> Volcano' : ''}${g.world.pyramid ? ' · <b style="color:#ffd24a">P</b> Pyramid · <b style="color:#e8c890">S</b> Sphinx · <b style="color:#ffb040">R</b> Temple · <b style="color:#3ad8c8">Q</b> Village' : ''}${g.world.beach ? ' · <b style="color:#5ac8ff">B</b> Beach Club' : ''}</div><div class="menu" style="margin-top:14px"><button class="btn primary" id="m-close">Close (M)</button></div>`;
    const c = $('bigmap').getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(g.mapCanvas, 0, 0);
    const P = g.player.pos; c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(g.world.camp.x, g.world.camp.z, 4, 0, 6.3); c.fill();
    for (const cr of g.world.crates) if (Math.hypot(cr.x - P.x, cr.z - P.z) < 90 && isCrate(g.world.get(cr.x, cr.y, cr.z))) { c.fillStyle = '#ffcf4a'; c.fillRect(cr.x - 2, cr.z - 2, 4, 4); }
    for (const r of g.rangers.list) { if (r.kind !== 'friend') continue; c.fillStyle = r.d.noBattle ? '#ffb0d8' : r.canBattle ? '#7dffb2' : '#8a93a6'; c.strokeStyle = '#000'; c.lineWidth = 1.2; c.beginPath(); c.arc(r.pos.x, r.pos.z, 4, 0, 6.3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(r.label || r.short.split(' ')[0], r.pos.x, r.pos.z - 7); }
    if (g.treasureHunt && g.treasureHunt.theme === g.world.theme && g.noah) g.noah.drawX(c, g.treasureHunt.x + 0.5, g.treasureHunt.z + 0.5, 5);
    { const q = g.family && g.family.nextRing(); if (q) g.family.drawMark(c, q.x, q.z, 5); }
    for (const r of g.rangers.list) { if (r.kind !== 'ranger') continue; c.save(); c.translate(r.pos.x, r.pos.z); c.rotate(Math.PI / 4); c.fillStyle = r.defeated ? '#8a93a6' : '#ff5f6d'; c.strokeStyle = '#000'; c.lineWidth = 1; c.fillRect(-3, -3, 6, 6); c.strokeRect(-3, -3, 6, 6); c.restore(); }
    for (const A of g.world.arenas) { const col = A.type ? TYPES[A.type].color : A.theme === 'grand' ? '#ffcf4a' : A.theme === 'village' ? '#ff5f6d' : A.theme === 'fortress' ? '#ff5a1a' : A.theme === 'lair' ? '#ff7a3a' : A.theme === 'olympus' ? '#ffe28a' : A.theme === 'pyramid' ? '#ffd24a' : A.theme === 'sphinx' ? '#e8c890' : A.theme === 'temple' ? '#ffb040' : A.theme === 'village_e' ? '#3ad8c8' : A.theme === 'beach' ? '#5ac8ff' : A.theme === 'rexvalley' ? '#5a8a3a' : A.theme === 'digsite' ? '#ffb43a' : A.theme === 'igloos' ? '#e8f4ff' : A.theme === 'site_castle' ? '#d8d8e8' : A.theme === 'site_fort' ? '#c8904a' : A.theme === 'site_hamlet' ? '#7dffb2' : A.theme === 'site_bunker' ? '#ffd24a' : '#8fe8ff'; const got = A.type && g.badges.has(A.type);
      c.save(); c.translate(A.cx, A.cz); c.fillStyle = got ? '#8a93a6' : col; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } c.closePath(); c.fill(); c.stroke();
      const lab = { grand: '★', fortress: 'M', lair: 'D', olympus: 'Z', skyhall: 'F', pyramid: 'P', sphinx: 'S', temple: 'R', village_e: 'Q', beach: 'B', rexvalley: 'T', digsite: 'F', igloos: 'G', site_castle: 'C', site_fort: 'K', site_hamlet: 'V', site_bunker: 'U' }[A.theme]; if (lab) { c.fillStyle = '#000'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(lab, 0, 3.5); } c.restore(); }
    if (g.homes && g.homes.base) { const b = g.homes.base; c.save(); c.translate(b.x, b.z); c.fillStyle = '#ffd24a'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(0, -6); c.lineTo(6, 0); c.lineTo(4, 0); c.lineTo(4, 5); c.lineTo(-4, 5); c.lineTo(-4, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (g.pets && g.pets.home) { const H = g.pets.home; c.fillStyle = '#ffb0d8'; c.strokeStyle = '#000'; c.lineWidth = 1.2; c.beginPath(); c.arc(H.x, H.z + 1, 3.2, 0, 6.3); c.fill(); c.stroke(); for (const [ox, oz] of [[-3, -3], [-1, -4.5], [1, -4.5], [3, -3]]) { c.beginPath(); c.arc(H.x + ox, H.z + oz, 1.3, 0, 6.3); c.fill(); } }
    if (g.net && g.net.active) for (const r of g.net.remotes.values()) { c.fillStyle = '#' + [0x2a9d8f, 0xe8403a, 0x3a6ad8, 0xf0b020, 0x9a4ad8, 0xff7ab0, 0x40b850, 0xff8a30][r.color % 8].toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(r.pos.x, r.pos.z, 4.5, 0, 6.3); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText(r.name, r.pos.x, r.pos.z - 7); }
    if (g.vehicles) for (const v of g.vehicles.list) { c.fillStyle = '#4ff0d8'; c.strokeStyle = '#000'; c.lineWidth = 1; c.fillRect(v.pos.x - 2.5, v.pos.z - 2.5, 5, 5); c.strokeRect(v.pos.x - 2.5, v.pos.z - 2.5, 5, 5); }
    if (g.portals && g.portals.usable) { const pl = g.portals.plan; for (const [col, lw] of [['#000', 4.2], ['#c48aff', 2.2]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(pl.cx, pl.cz, 7, 0, 6.3); c.stroke(); } }
    if (g.world.volcano) { const V = g.world.volcano; c.fillStyle = '#ff7a2a'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(V.x, V.z - 8); c.lineTo(V.x + 7, V.z + 5); c.lineTo(V.x - 7, V.z + 5); c.closePath(); c.fill(); c.stroke(); }
    c.save(); c.translate(P.x, P.z); c.rotate(-g.player.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
    $('m-close').onclick = () => g.closeMenus(); el.querySelector('[data-x]').onclick = () => g.closeMenus();
    g.ui.show('map-panel'); g.ui.show('dim');
  }
}
