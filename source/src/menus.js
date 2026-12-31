import { armsList } from './war/stash.js';
import { PLACES } from './drac/plan.js';
import { SPECIES, SPECIES_BY_ID, monStats, xpToNext, MOVES, TYPES, ABILITIES, evoOf, preEvoOf } from './creatures/species.js';
import { BLOCKS, ITEMS, B, isCrate, STAINED, LAMPS, CLOTH, RUNES, RUNE_COLOR, DURABILITY, REPAIR } from './blocks.js';
import { itemIcon, petIcon } from './textures.js';
import { MODES, MODE_NAME } from './pets.js';
import { DRAGON_COLORS, FOODS, DRAGON_POWERS, DRAGON_UPS, DRAGON_RUNES, STAGES as DSTAGES } from './dragon.js';
import { PERS, TRICKS, BOND_NAME, bondPart, levelOf } from './bond.js';
import { ODD } from './petlife.js';
const FOOD_LIST = Object.keys(FOODS);
import { mapDot, typeDot, typeTag } from './ui.js';
import { icon, iconImage, dress } from './icons.js';
import { USABLE } from './touch.js';
import { GYMS, GYM_ORDER } from './npcs.js';

const $ = (id) => document.getElementById(id);
const LOGS = [B.OAK_LOG, B.BIRCH_LOG, B.CHERRY_LOG, B.PINE_LOG, B.CHARRED_LOG, B.ELDER_LOG, B.PALM_LOG, B.JUNGLE_LOG, B.BEECH_LOG, B.GNARLED_LOG].map((b) => 'b:' + b); // (every kind of wood makes planks: each island has its own trees)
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
  { cat: 'Vehicles', out: ['jet', 1], need: [['iron', 10], ['copper', 6], ['b:' + B.GLASS, 2], ['ember_core', 1]], label: 'Sky Jet' },
  { cat: 'Vehicles', out: ['balloon', 1], need: [['fiber', 12], ['b:' + B.PLANKS, 6], [FLOWERS, 4], ['coal', 2]], label: 'Hot-Air Balloon' },
  { cat: 'Vehicles', out: ['catapult', 1], need: [['b:' + B.PLANKS, 12], ['stick', 6], ['iron', 2]], label: 'Catapult' },
  { cat: 'Vehicles', out: ['motorbike', 1], need: [['iron', 5], ['copper', 3], ['coal', 2]], label: 'Motorbike' },
  { cat: 'Vehicles', out: ['stunt_car', 1], need: [['iron', 9], ['copper', 4], ['coal', 4]], label: 'Stunt Car' },
  { cat: 'Vehicles', out: ['glider', 1], need: [['fiber', 8], ['stick', 6], ['copper', 1]], label: 'Hang Glider' },
  { cat: 'Vehicles', out: ['cannon', 1], need: [['iron', 8], ['b:' + B.PLANKS, 6], ['copper', 2]], label: 'Castle Cannon' },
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
  { cat: 'Houses', out: ['kit_longhouse', 1], need: [[['b:' + B.PLANKS, 'b:' + B.DARK_PLANKS], 30], [LOGS, 6], [['b:' + B.THATCH, ...LEAVES, 'fiber'], 12]], label: 'Viking Longhouse' },
  { cat: 'Houses', out: ['kit_kennel', 1], need: [['b:' + B.PLANKS, 10], [['b:' + B.CLOTH_RED, 'b:' + B.BRICKS, 'b:' + B.CLAY], 2]], label: 'Dog Kennel (for Hera)' },
  { cat: 'Houses', out: ['kit_cathouse', 1], need: [['b:' + B.PLANKS, 8], [FLOWERS, 3], ['fiber', 2]], label: 'Cat House (Maisie & Dora)' },
  { cat: 'Houses', out: ['kit_roost', 1], need: [[LOGS, 6], ['b:' + B.PLANKS, 12], [['b:' + B.THATCH, ...LEAVES, 'fiber'], 10]], label: 'Dragon Roost' },
  { cat: 'Houses', out: ['kit_castle', 1], need: [[['b:' + B.STONE_BRICKS, 'b:' + B.COBBLE], 40], ['b:' + B.PLANKS, 12], ['b:' + B.GLASS, 4], [['b:' + B.CLOTH_RED, 'b:' + B.CLOTH_BLUE, 'fiber'], 2]], label: 'Castle' },
  { cat: 'Houses', out: ['kit_bunker', 1], need: [['iron', 8], [['b:' + B.COBBLE, 'b:' + B.STONE_BRICKS], 12], ['b:' + B.TORCH, 2]], label: 'Bunker' },
  { cat: 'Houses', out: ['kit_igloo', 1], need: [['b:' + B.SNOW_BRICK, 24], ['b:' + B.ICE, 2], [['fiber', 'b:' + B.CLOTH_WHITE], 4]], label: 'Igloo' },
  { cat: 'Houses', out: ['kit_romhouse', 1], need: [['b:' + B.PLANKS, 24], [LOGS, 6], [['b:' + B.CLAY, 'b:' + B.COBBLE, 'b:' + B.STONE_BRICKS], 12], ['b:' + B.GLASS, 6], [FLOWERS, 3]], label: 'Transylvanian House' },
  { cat: 'Houses', out: ['kit_towers', 1], need: [[['b:' + B.STONE_BRICKS, 'b:' + B.COBBLE], 50], ['b:' + B.PLANKS, 12], ['b:' + B.GLASS, 4], ['b:' + B.TORCH, 2]], label: 'Castle Tower' },
  { cat: 'Houses', out: ['kit_garden', 1], need: [['b:' + B.PLANKS, 14], [FLOWERS, 4]], label: 'Pet Garden (fence)' },
  // ---- fun builds, toys, treats and more blocks
  { cat: 'Fun Builds', out: ['kit_bridge', 1], need: [['b:' + B.PLANKS, 20], [LOGS, 2], ['fiber', 4]], label: 'Bridge Kit' },
  { cat: 'Fun Builds', out: ['kit_coaster', 1], need: [['iron', 10], ['b:' + B.PLANKS, 16], ['copper', 4]], label: 'Roller Coaster' },
  { cat: 'Fun Builds', out: ['kit_church', 1], need: [[LOGS, 8], ['b:' + B.PLANKS, 30], ['b:' + B.GLASS, 6], [FLOWERS, 3]], label: 'Wooden Church' },
  { cat: 'Fun Builds', out: ['kit_treehouse', 1], need: [[LOGS, 10], ['b:' + B.PLANKS, 30], [LEAVES, 8], ['b:' + B.GLASS, 2]], label: 'Treehouse' },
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
  { cat: 'Building', out: ['b:' + B.DARK_PLANKS, 4], need: [[LOGS, 1], ['coal', 1]], label: 'Dark Planks ×4' },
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
  // ---- the village and the castle of Transylvania, block by block, on any island
  { cat: 'Village & Castle', out: ['b:' + B.ROOF_RED, 4], need: [['b:' + B.CLAY, 2]], label: `${BLOCKS[B.ROOF_RED].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.ROOF_DARK, 4], need: [['b:' + B.CLAY, 2], ['coal', 1]], label: `${BLOCKS[B.ROOF_DARK].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.ROOF_WOOD, 4], need: [['b:' + B.PLANKS, 2]], label: `${BLOCKS[B.ROOF_WOOD].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.ROOF_STRAW, 4], need: [[['wheat', 'fiber'], 3]], label: `${BLOCKS[B.ROOF_STRAW].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PLASTER_WHITE, 4], need: [['b:' + B.SAND, 2], ['b:' + B.CLAY, 1]], label: `${BLOCKS[B.PLASTER_WHITE].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PLASTER_BLUE, 4], need: [['b:' + B.PLASTER_WHITE, 4], [DYE.blue, 1]], label: `${BLOCKS[B.PLASTER_BLUE].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PLASTER_YELLOW, 4], need: [['b:' + B.PLASTER_WHITE, 4], [DYE.yellow, 1]], label: `${BLOCKS[B.PLASTER_YELLOW].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PLASTER_GREEN, 4], need: [['b:' + B.PLASTER_WHITE, 4], [DYE.green, 1]], label: `${BLOCKS[B.PLASTER_GREEN].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PLASTER_PINK, 4], need: [['b:' + B.PLASTER_WHITE, 4], [DYE.pink, 1]], label: `${BLOCKS[B.PLASTER_PINK].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.FOLK_BAND, 4], need: [['b:' + B.PLASTER_WHITE, 4], [DYE.red, 1]], label: `${BLOCKS[B.FOLK_BAND].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.TIMBER_WALL, 4], need: [['b:' + B.PLASTER_WHITE, 2], ['b:' + B.DARK_PLANKS, 2]], label: `${BLOCKS[B.TIMBER_WALL].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CARVED_OAK, 2], need: [[LOGS, 1]], label: `${BLOCKS[B.CARVED_OAK].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.COSY_WINDOW, 2], need: [['b:' + B.GLASS, 1], ['b:' + B.PLANKS, 1]], label: `${BLOCKS[B.COSY_WINDOW].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.FLOWER_BOX, 2], need: [['b:' + B.PLANKS, 1], [FLOWERS, 2]], label: `${BLOCKS[B.FLOWER_BOX].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.FENCE_WOOD, 4], need: [['b:' + B.PLANKS, 2]], label: `${BLOCKS[B.FENCE_WOOD].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.HAY, 2], need: [[['wheat', 'fiber'], 4]], label: `${BLOCKS[B.HAY].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.CASTLE_STONE, 4], need: [['b:' + B.COBBLE, 4], ['b:' + B.SAND, 1]], label: `${BLOCKS[B.CASTLE_STONE].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CASTLE_DARK, 4], need: [['b:' + B.COBBLE, 4], ['coal', 1]], label: `${BLOCKS[B.CASTLE_DARK].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CASTLE_WINDOW, 2], need: [['b:' + B.GLASS, 1], ['b:' + B.COBBLE, 2]], label: `${BLOCKS[B.CASTLE_WINDOW].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.STAINED_ROSE, 2], need: [['b:' + B.GLASS, 2], [DYE.red, 1], [DYE.yellow, 1]], label: `${BLOCKS[B.STAINED_ROSE].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.STAINED_MOON, 2], need: [['b:' + B.GLASS, 2], [DYE.blue, 1], [DYE.yellow, 1]], label: `${BLOCKS[B.STAINED_MOON].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.FENCE_STONE, 4], need: [['b:' + B.COBBLE, 2]], label: `${BLOCKS[B.FENCE_STONE].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.IRON_BARS, 4], need: [['iron', 1]], label: `${BLOCKS[B.IRON_BARS].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.FENCE_IRON, 4], need: [['iron', 1], ['coal', 1]], label: `${BLOCKS[B.FENCE_IRON].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CHAIN, 4], need: [['iron', 1]], label: `${BLOCKS[B.CHAIN].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CANDLES, 2], need: [['fiber', 1], ['coal', 1]], label: `${BLOCKS[B.CANDLES].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.BANNER_RED, 2], need: [['fiber', 2], [DYE.red, 1]], label: `${BLOCKS[B.BANNER_RED].name} ×2` },
  { cat: 'Village & Castle', out: ['b:' + B.CARPET_RED, 4], need: [['fiber', 2], [DYE.red, 1]], label: `${BLOCKS[B.CARPET_RED].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.CHECKER, 4], need: [['b:' + B.MARBLE, 2], ['coal', 1]], label: `${BLOCKS[B.CHECKER].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.STREET, 4], need: [['b:' + B.COBBLE, 4]], label: `${BLOCKS[B.STREET].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.PAVING, 4], need: [['b:' + B.SAND, 2], ['b:' + B.COBBLE, 2]], label: `${BLOCKS[B.PAVING].name} ×4` },
  { cat: 'Village & Castle', out: ['b:' + B.JACK_LANTERN, 1], need: [['pumpkin', 1], ['b:' + B.TORCH, 1]], label: `${BLOCKS[B.JACK_LANTERN].name} ×1` },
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
  ['Build', ['Houses', 'Fun Builds', 'Toys', 'Building', 'Village & Castle', 'Stone & Metal', 'Colours']],
];
const CAT_ORDER = CAT_GROUPS.flatMap(([, c]) => c);
const CAT_ICON = { Basics: 'log', Tools: 'pick', Weapons: 'swords', Armour: 'shield', Repair: 'wrench', 'Ammo & Boom': 'boom', Vehicles: 'heli', Capture: 'orb', 'Voxling Potions': 'potion', 'Health & Pets': 'heart', 'Food & Farm': 'pizza', Houses: 'home', 'Fun Builds': 'tent', Toys: 'teddy', Building: 'bricks', 'Village & Castle': 'castle', 'Stone & Metal': 'rock', Colours: 'palette' };
const ORDERED = RECIPES.map((r, i) => [r, i]).sort((a, b) => (CAT_ORDER.indexOf(a[0].cat) - CAT_ORDER.indexOf(b[0].cat)) || a[1] - b[1]);
const dirName = (dx, dz) => { const a = Math.atan2(dx, -dz); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
const TABS = [['team', 'paw', 'Voxlings'], ['items', 'bag', 'Bag'], ['craft', 'hammer', 'Craft'], ['map', 'map', 'Map'], ['journal', 'book', 'Journal'], ['pets', 'dog', 'Pets']];
const STAT_ICON = { hp: 'heart', atk: 'swords', def: 'shield', spd: 'wing' }; const MODE_PIC = { follow: 'paw', attack: 'swords', stay: 'hand', home: 'home' };
const MODE_SAYS = { follow: 'walks with you', attack: 'fights night monsters', stay: 'waits right there', home: 'waits at home' };
const hpc = (f) => (f < 0.25 ? 'hp low' : f < 0.5 ? 'hp mid' : 'hp'); const hexc = (r) => '#' + (RUNE_COLOR[r] || 0xffffff).toString(16).padStart(6, '0'); const pct = (f) => Math.max(0, Math.min(100, f * 100)).toFixed(1);
// one window for everything you carry: Voxlings, Bag, Craft, Map, Journal and Pets. Tap a picture on the left, and what you can do with it shows on the right.
export class Menus {
  constructor(g) { this.g = g; this.jsel = null; this.tab = 'items'; this.sel = {}; this.jtab = 'vox'; }
  close() { this.g.ui.show('hub', false); this.g.ui.show('dim', false); }
  pick(g, grp, n) { if (!Array.isArray(grp)) return grp; for (const k of grp) if (this.g.inv.count(k) >= n) return k; return grp[0]; }
  can(r) { if (r.repair && (this.g.inv.count(r.repair) <= 0 || this.g.inv.dura(r.repair) >= 1)) return false; return r.need.every(([k, n]) => this.g.inv.count(this.pick(this.g, k, n)) >= n); }
  open(tab) { if (tab === 'quests' || tab === 'badges' || tab === 'arms') { this.jtab = tab; tab = 'journal'; } if (tab) this.tab = tab; this.render(true); this.g.ui.show('hub'); this.g.ui.show('dim'); }
  render(fresh) {
    const g = this.g, el = $('hub'); if (!TABS.some(([k]) => k === this.tab)) this.tab = 'items'; const keep = fresh || this._t !== this.tab ? null : [...el.querySelectorAll('.page, .page > div, .recipes, .crafts')].map((e) => e.scrollTop); this._t = this.tab;
    if (g.quests) g.quests.ensure(); const hurt = g.team.some((m) => m.hp <= 0) ? '<i class="dot" style="background:#ff5a6a"></i>' : '', done = g.quests && g.quests.list.some((q) => q.done) ? '<i class="dot"></i>' : '';
    const T = { team: () => this.teamTab(), items: () => this.itemsTab(), craft: () => this.craftTab(), map: () => this.mapTab(), journal: () => this.journalTab(), pets: () => this.petsTab() };
    el.innerHTML = `<div class="tabs">${TABS.map(([k, i, l]) => `<button class="tab ${k === this.tab ? 'on' : ''}" data-tab="${k}">${icon(i)}<span>${l}</span>${k === 'team' ? hurt : k === 'journal' ? done : ''}</button>`).join('')}<span class="grow"></span><button class="x" data-x="1" aria-label="Close">${icon('cross')}</button></div>${dress(T[this.tab]())}`;
    if (keep) [...el.querySelectorAll('.page, .page > div, .recipes, .crafts')].forEach((e, i) => { if (keep[i]) e.scrollTop = keep[i]; }); this.wire(el); if (this.tab === 'map') this.drawMap();
  }
  // ---------- Voxlings ----------
  teamTab() {
    const g = this.g, inv = g.inv; let s = this.sel.team; const all = [...g.team, ...g.sanctuary]; if (!all.some((m) => m.uid === s)) s = this.sel.team = all[0] && all[0].uid; const m = all.find((x) => x.uid === s), i = g.team.indexOf(m);
    const cell = (o, k) => { const st = monStats(o), f = o.hp / st.hp; return `<button class="cell ${o.uid === s ? 'sel' : ''} ${o.hp <= 0 ? 'down' : ''}" data-mon="${o.uid}">${k === 0 ? `<i class="mark">${icon('crown')}</i>` : o.hp <= 0 ? `<i class="mark">${icon('plaster')}</i>` : ''}<img src="${g.ui.portraits.get(o.species, o.radiant)}" alt=""><span>${SPECIES_BY_ID[o.species].name}</span><div class="${hpc(f)}"><div style="width:${pct(f)}%"></div></div><span class="lv">Lv ${o.level}</span></button>`; };
    const left = `<h3>Your team <span class="lv" style="color:var(--muted)">${g.team.length}/6</span></h3><div class="cells big">${g.team.map(cell).join('')}</div>${g.sanctuary.length ? `<h3>Resting at the sanctuary</h3><div class="cells">${g.sanctuary.map((o) => cell(o, -1)).join('')}</div>` : '<p class="note">When your team is full, new Voxlings rest at the sanctuary, and you can swap them here.</p>'}`;
    let right = '<div class="empty">Catch a Voxling first!</div>'; if (m) {
      const sp = SPECIES_BY_ID[m.species], st = monStats(m), has = (k) => inv.count(k) > 0, f = m.hp / st.hp, ab = ABILITIES[sp.ability], out = g.companionOut && g.companion && g.companion.mon === m; const b = (a, ic, l, cls = '', off = false, img = '') => `<button class="btn ${cls}" data-do="${a}" ${off ? 'disabled' : ''}>${img ? `<img src="${itemIcon(img)}" alt="">` : icon(ic)}${l}</button>`; const A = [];
      if (i > 0 && m.hp > 0) A.push(b('lead', 'crown', 'Lead the team', 'primary')); if (i < 0) A.push(b('take', 'paw', 'Bring along', 'primary', g.team.length >= 6)); if (i >= 0 && m.hp > 0) A.push(b('walk', out ? 'orb' : 'paw', out ? 'Into its orb' : 'Walk with me'));
      if (i >= 0 && m.hp > 0 && m.hp < st.hp) A.push(b('heal', 'heart', 'Heal', 'primary', !(has('berry') || has('tonic')))); if (i >= 0 && m.hp <= 0) A.push(b('restore', 'plaster', 'Make it better', 'primary', !(has('restore_potion') || has('revive') || has('golden_revive')))); if (i >= 0 && has('star_snack') && m.level < 60) A.push(b('snack', 'star', '+1 level', '', false, 'star_snack')); if (i >= 0 && has('evo_crystal') && sp.evo) A.push(b('evo', 'gem', 'Evolve!', 'gold', false, 'evo_crystal')); if (i >= 0 && g.team.length > 1) A.push(b('store', 'moon', 'To the sanctuary'));
      right = `<div class="big1"><img src="${g.ui.portraits.get(m.species, m.radiant)}" alt=""><div style="flex:1;min-width:0"><div class="t">${m.radiant ? icon('spark') : ''}${sp.name}</div><div style="margin:5px 0">${sp.types.map(typeTag).join(' ')}</div><div style="font-weight:900">Level ${m.level}${sp.evo ? ` <small style="color:var(--muted)">grows into a new form at ${sp.evo.level}</small>` : ''}</div><div class="xp"><div style="width:${pct(m.xp / xpToNext(m.level))}%"></div></div></div></div>
        <div class="statbar" style="margin-top:12px">${icon('heart')}<div class="t"><div style="width:${pct(f)}%;background:${f < 0.25 ? '#ff5a6a' : f < 0.5 ? '#ffd24a' : '#5be37d'}"></div></div><span style="white-space:nowrap">${m.hp}/${st.hp}</span></div><div class="acts">${A.join('')}</div>${i >= 0 && m.hp <= 0 && !(has('restore_potion') || has('revive') || has('golden_revive')) ? `<p class="note">It needs a Restore Potion. <button class="btn small" data-makecare="1">${icon('potion')}Make one</button></p>` : ''}
        ${['atk', 'def', 'spd'].map((k) => `<div class="statbar">${icon(STAT_ICON[k])}<div class="t"><div style="width:${pct(st[k] / 160)}%"></div></div><span>${st[k]}</span></div>`).join('')}<h3>Moves</h3><div class="lines">${m.moves.map((id) => `<div>${typeDot(MOVES[id].type)}<span>${MOVES[id].name}</span></div>`).join('')}${ab ? `<div>${icon('spark')}<span><b>${ab.name}</b> ${ab.desc}</span></div>` : ''}</div>`;
    }
    return `<div class="page two"><div>${left}</div><div class="detail">${right}</div></div>`;
  }
  doMon(a) {
    const g = this.g, inv = g.inv, all = [...g.team, ...g.sanctuary], m = all.find((x) => x.uid === this.sel.team); if (!m) return; const i = g.team.indexOf(m), st = monStats(m), click = () => g.audio.sfx('click');
    if (a === 'lead') { g.team.splice(i, 1); g.team.unshift(m); click(); g.buddy = m.uid; if (g.companionOut) g.respawnCompanion(); }
    else if (a === 'take') { if (g.team.length >= 6) { g.ui.toast('Your team is full: six walk with you', 'fail'); return; } g.sanctuary.splice(g.sanctuary.indexOf(m), 1); g.team.push(m); click(); }
    else if (a === 'store') { g.team.splice(i, 1); g.sanctuary.push(m); click(); if (g.companion && g.companion.mon === m) { g.buddy = null; g.respawnCompanion(); } }
    else if (a === 'walk') { click(); const out = g.companionOut && g.companion && g.companion.mon === m; if (out) { g.companionOut = false; g.removeCompanion(); } else { g.companionOut = true; g.buddy = m.uid; g.respawnCompanion(); } }
    else if (a === 'heal') { const k = inv.count('berry') && m.hp >= st.hp * 0.5 ? 'berry' : inv.count('tonic') ? 'tonic' : 'berry'; if (!inv.take(k)) return; m.hp = k === 'tonic' ? st.hp : Math.min(st.hp, m.hp + Math.ceil(st.hp * 0.5)); g.audio.sfx('heal'); if (g.companion && g.companion.mon === m) g.companion.hp = m.hp; }
    else if (a === 'restore') { if (inv.take('restore_potion')) { m.hp = st.hp; g.audio.sfx('heal'); g.ui.toast(`${SPECIES_BY_ID[m.species].name} is all better!`, 'good', itemIcon('restore_potion')); } else g.useOn(inv.count('golden_revive') ? 'golden_revive' : 'revive', m); if (!g.companion && g.companionOut) g.respawnCompanion(); g.save(); }
    else if (a === 'snack') g.useOn('star_snack', m); else if (a === 'evo') { if (g.useOn('evo_crystal', m)) { g.closeMenus(); return; } } this.render();
  }
  // ---------- Bag ----------
  itemsTab() {
    const g = this.g, inv = g.inv; const keys = Object.keys(inv.items).filter((k) => inv.count(k) > 0).sort((a, b) => inv.name(a).localeCompare(inv.name(b))); const kind = (k) => (k.startsWith('b:') ? 'blocks' : !ITEMS[k] ? 'other' : ITEMS[k].weapon || ITEMS[k].wear || /^pick_|^armor|suit|_rod$/.test(k) || DURABILITY[k] ? 'gear' : ITEMS[k].vehicle || ITEMS[k].kit || ITEMS[k].place ? 'build' : 'things');
    const G = [['things', 'Useful things'], ['gear', 'Tools, weapons and armour'], ['build', 'Kits and vehicles'], ['blocks', 'Blocks'], ['other', 'Other']]; let s = this.sel.items; if (!keys.includes(s)) s = this.sel.items = keys.includes(inv.selected()) ? inv.selected() : keys[0];
    const left = G.map(([k, l]) => { const L = keys.filter((x) => kind(x) === k); return L.length ? `<h3>${l}</h3><div class="cells items">${L.map((x) => `<button class="cell ${x === s ? 'sel' : ''}" data-item="${x}" title="${inv.name(x)}"><img src="${itemIcon(x)}" alt="${inv.name(x)}">${inv.count(x) > 1 ? `<span class="n">${inv.count(x)}</span>` : ''}</button>`).join('')}</div>` : ''; }).join('');
    const it = s && !s.startsWith('b:') ? ITEMS[s] : null; const use = s && it && USABLE.has(s); const right = s ? `<div class="big1"><img src="${itemIcon(s)}" alt="" style="image-rendering:pixelated;padding:14px"><div><div class="t">${inv.name(s)}</div><div style="color:var(--muted)">You have ${inv.count(s)}</div></div></div><p style="font-size:var(--s3);color:#dbe5fa">${it ? it.desc : 'A block to build with.'}</p><div class="acts">${use ? `<button class="btn primary" data-use="${s}">${icon('hand')}Use it now</button>` : ''}</div><h3>Put it in your hotbar</h3><div class="hotrow">${inv.slots.map((k, i) => `<button data-slot="${i}" class="${k === s ? 'sel' : ''}" aria-label="Slot ${i + 1}"><i>${i + 1}</i>${k && inv.count(k) > 0 ? `<img src="${itemIcon(k)}" alt="">` : ''}</button>`).join('')}</div><p class="note">Tap a slot. ${g.input && g.input.touch ? '' : 'The numbers 1 to 9 pick it up again while you play.'}</p>` : '<div class="empty">Your bag is empty.</div>';
    return `<div class="page two"><div>${left || '<div class="empty">Nothing in here yet. Go and explore!</div>'}</div><div class="detail">${right}</div></div>`;
  }
  // ---------- Craft ----------
  craftTab() {
    const g = this.g, inv = g.inv; let cat = ''; let cf = this.craftCat || 'Ready'; if (cf !== 'All' && cf !== 'Ready' && !CAT_ORDER.includes(cf)) cf = this.craftCat = 'All'; const has = (c) => RECIPES.some((r) => r.cat === c && (!r.repair || inv.count(r.repair) > 0)); const ready = (c) => RECIPES.some((r) => r.cat === c && this.can(r));
    const chip = (c, ic, l, dot) => `<button class="cchip ${c === cf ? 'on' : ''}" data-ccat="${c}">${icon(ic)}<span>${l}</span>${dot ? '<i class="dot"></i>' : ''}</button>`; const nReady = RECIPES.filter((r) => this.can(r)).length;
    const side = `<div class="crafts">${chip('Ready', 'check', `Can make now (${nReady})`)}${chip('All', 'star', 'Everything')}${CAT_GROUPS.map(([gl, cs]) => `<span class="cglabel">${gl}</span>${cs.filter(has).map((c) => chip(c, CAT_ICON[c] || 'dot', c, ready(c))).join('')}`).join('')}</div>`;
    const list = ORDERED.filter(([r]) => (cf === 'All' || (cf === 'Ready' ? this.can(r) : r.cat === cf)) && (!r.repair || inv.count(r.repair) > 0));
    const card = (r, i) => { const ok = this.can(r), du = r.repair ? Math.round(inv.dura(r.repair) * 100) : 0; const need = r.need.map(([k, n]) => { const kk = this.pick(g, k, n), have = Array.isArray(k) ? Math.max(...k.map((x) => inv.count(x))) : inv.count(k); return `<span class="ing ${have >= n ? 'got' : 'miss'}" title="${inv.name(kk)}${Array.isArray(k) ? ' (or similar)' : ''}"><img src="${itemIcon(kk)}" alt="${inv.name(kk)}">${have >= n ? `<b>${n}</b>${icon('check')}` : `<b>${have}/${n}</b>`}</span>`; }).join('');
      return `<div class="rcard ${ok ? 'ok' : 'no'}"><div class="rtop"><img class="rout" src="${itemIcon(r.out[0])}" alt=""><span class="rname">${r.label}${r.repair ? ` <b style="color:${du > 50 ? '#9af5b4' : du > 20 ? '#ffd24a' : '#ff9a9a'}">${du}%</b>` : ''}</span><button class="btn small ${ok ? 'primary' : ''}" data-craft="${i}" ${ok ? '' : 'disabled'}>${icon(r.repair ? 'wrench' : 'hammer')}${r.repair ? 'Fix' : 'Make'}</button></div><div class="rneed">${need}</div></div>`; };
    const none = cf === 'Ready' ? 'Nothing yet! Pick a group on the left: the numbers show what you have and how many you need.' : 'You have nothing to repair yet.';
    return `<div class="page" style="padding:0;overflow:hidden"><div class="craft">${side}<div class="recipes"><div class="rgrid">${list.map(([r, i]) => { const head = cf === 'All' && r.cat !== cat ? `<div class="rcat">${icon(CAT_ICON[(cat = r.cat)] || 'dot')}${cat}</div>` : ''; return head + card(r, i); }).join('') || `<div class="empty" style="grid-column:1/-1">${none}</div>`}</div></div></div></div>`;
  }
  // ---------- Journal: Voxlings, quests, badges ----------
  journalTab() {
    const g = this.g, J = g.journal, me = g.dracS && g.dracS.me && g.dracS.me.war, A = me || g.world.war ? armsList(me) : null; if (!A && this.jtab === 'arms') this.jtab = 'vox'; const nq = g.quests ? g.quests.list.filter((q) => q.done).length : 0; const subs = `<div class="stabs">${[['vox', 'paw', `Voxlings ${J.caught.size}/${SPECIES.length}`], ['quests', 'scroll', `Today's quests ${nq}/3`], ['badges', 'medal', `Badges ${g.badges.size}/${g.world.gyms.length}`], ...(A ? [['arms', 'swords', `Old weapons ${A.filter((a) => a.got).length}/${A.length}`]] : [])].map(([k, i, l]) => `<button data-jt="${k}" class="${this.jtab === k ? 'on' : ''}">${icon(i)}${l}</button>`).join('')}</div>`;
    if (this.jtab === 'quests') return `<div class="page">${subs}${this.quests()}</div>`; if (this.jtab === 'badges') return `<div class="page">${subs}${this.badges()}</div>`; if (this.jtab === 'arms') return `<div class="page">${subs}${this.arms(A)}</div>`;
    const sel = this.jsel || [...J.seen][0] || SPECIES[0].id, sp = SPECIES_BY_ID[sel], seen = J.seen.has(sel), caught = J.caught.has(sel);
    const spawns = SPAWNS(g.world, sp); const habitats = [...new Set(spawns.map((s) => g.world.biomeName(s[0])))].join(', ') || (sp.rexOnly ? 'Rex Valley on Dino Island, once Dr. Digby has his fossils' : ONLY(sp) || (sp.legendary && sp.fish ? 'The deep sea at night: hook it with a fishing rod' : 'Not on this island'));
    const time = { day: 'By day', night: 'Only at night', dusk: 'At dusk and at night', any: 'Any time' }[sp.time]; const facts = [['Lives in', habitats], ['Comes out', time], ['It is', sp.temperament[0].toUpperCase() + sp.temperament.slice(1)]]; if (sp.fish) facts.push(['Tip', 'Easiest to catch with a fishing rod 🎣']); if (ABILITIES[sp.ability]) facts.push(['Ability', `<b>${ABILITIES[sp.ability].name}</b> ${ABILITIES[sp.ability].desc}`]); if (evoOf(sp)) facts.push(['Grows into', `${J.seen.has(evoOf(sp).id) ? evoOf(sp).name : '???'} at level ${sp.evo.level}`]); if (preEvoOf(sp)) facts.push(['Grew from', preEvoOf(sp).name]);
    const right = `<div class="big1"><img src="${g.ui.portraits.get(sel)}" alt="" style="${seen ? '' : 'filter:brightness(0) invert(1) opacity(.2)'}"><div><div class="t">${seen ? sp.name : '???'}</div><div style="color:var(--muted)">No. ${sp.index}${sp.legendary && seen ? ' · <b style="color:var(--gold)">Legendary</b>' : ''}</div><div style="margin-top:6px">${seen ? sp.types.map(typeTag).join(' ') : ''}</div></div></div>
      <p>${seen ? sp.desc : 'You haven\'t met this one yet. Try new places, and look again at night.'}</p>${seen ? `<div class="facts">${facts.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>` : ''}${caught ? `<div style="margin-top:12px">${['hp', 'atk', 'def', 'spd'].map((k) => `<div class="statbar">${icon(STAT_ICON[k])}<div class="t"><div style="width:${Math.min(100, sp.base[k])}%"></div></div><span>${sp.base[k]}</span></div>`).join('')}</div>` : seen ? `<p style="color:var(--gold)">${icon('orb')} Seen, but not caught yet!</p>` : ''}`;
    return `<div class="page two"><div>${subs}<div class="cells">${SPECIES.map((s) => `<button class="cell ${J.seen.has(s.id) ? '' : 'unseen'} ${s.id === sel ? 'sel' : ''}" data-sp="${s.id}">${J.caught.has(s.id) ? '<i class="mark"><span class="caught"></span></i>' : ''}<img src="${g.ui.portraits.get(s.id)}" alt="" loading="lazy"><span>${J.seen.has(s.id) ? s.name : '???'}</span></button>`).join('')}</div></div><div class="detail">${right}</div></div>`;
  }
  quests() {
    const g = this.g; if (!g.quests) return ''; return g.quests.list.map((q) => { const d = g.quests.def(q.id); return `<div class="quest ${q.done ? 'done' : ''}">${icon(q.done ? 'check' : 'scroll', 'mid')}<div class="q">${g.quests.text(q)}<div class="hp"><div style="width:${pct(q.have / q.need)}%"></div></div></div><b>${Math.floor(Math.min(q.have, q.need))}/${q.need}</b><div class="pr">${d.reward.map(([k, n]) => `<img src="${itemIcon(k === 'rune' ? 'rune_treasure' : k)}" title="${k === 'rune' ? 'A surprise rune' : g.inv.name(k)}" alt="">${n > 1 ? `<small>×${n}</small>` : ''}`).join('')}</div></div>`; }).join('') + `<p class="note">New quests every morning. Finish all three for a bonus prize.${g.quests.bonus ? ' <b style="color:var(--green)">You got today\'s bonus!</b>' : ''}</p>`;
  }
  // the twelve old weapons of Transylvania: a riddle for each one that is still out there
  arms(L) { return `<div class="arms">${L.map((a) => `<div class="arm ${a.got ? 'got' : ''}"><img src="${itemIcon(a.k)}" alt=""><div><b>${a.got ? a.name : '???'}</b><span>${a.got ? ITEMS[a.k].desc : a.hint}</span></div>${a.got ? icon('check', 'mid') : ''}</div>`).join('')}</div><p class="note">They lie hidden all over Transylvania. Each one stands in a thin beam of light that you can see from far away.</p>`; }
  badges() {
    const g = this.g, P = g.player.pos; const far = (A) => `${Math.round(Math.hypot(A.cx - P.x, A.cz - P.z))} blocks ${dirName(A.cx - P.x, A.cz - P.z)}`; const slots = GYM_ORDER.map((t) => { const A = g.world.gyms.find((q) => q.type === t); if (!A) return ''; const Gm = GYMS[t], got = g.badges.has(t); return `<div class="bslot ${got ? 'got' : 'no'}"><img src="${itemIcon('badge_' + t)}" alt=""><div class="t">${Gm.badge}</div><div class="s">${Gm.leader}</div><div class="s">${got ? '✓ Yours!' : far(A)}</div></div>`; }).join('');
    const A = g.world.grand; return `<div class="bslots">${slots}${A ? `<div class="bslot ${g.champion ? 'got' : 'no'}"><img src="${itemIcon('crown')}" alt=""><div class="t">${g.champion ? 'Champion!' : 'Grand Arena'}</div><div class="s">${g.champion ? 'You beat Tata, Jesse and Elea' : `Champion Tata · ${far(A)}`}</div></div>` : ''}</div><p class="note">Leaders get stronger with every badge you win, so take the gyms in any order.</p>`;
  }
  // ---------- Pets ----------
  petsTab() {
    const g = this.g, inv = g.inv, P = g.player.pos; if (!g.pets) return '<div class="page"><div class="empty">Your pets are on their way…</div></div>'; const pets = g.pets, d = pets.dragon, roost = pets.roost || []; const ids = ['hera', 'maisie', 'dora', ...(d ? ['dragon'] : []), ...roost.map((o, i) => 'roost' + i), ...(d ? [] : ['egg'])]; let s = this.sel.pets; if (!ids.includes(s)) s = this.sel.pets = 'hera'; const get = (id) => pets.list.find((p) => p.id === id);
    const pic = (id) => (id === 'dragon' ? petIcon('dragon', d.color) : id.startsWith('roost') ? petIcon('dragon', roost[+id.slice(5)].color) : petIcon(id)); const nm = (id) => (id === 'dragon' ? d.name : id.startsWith('roost') ? roost[+id.slice(5)].name || 'Dragon' : id[0].toUpperCase() + id.slice(1));
    const cell = (id) => { if (id === 'egg') return `<button class="cell ${s === id ? 'sel' : ''}" data-petsel="egg"><span class="ph" style="width:66px;height:66px;display:grid;place-items:center">${icon('egg', 'big')}</span><span>A dragon?</span></button>`; const p = get(id), f = p ? p.hp / p.maxHp : 1; return `<button class="cell ${s === id ? 'sel' : ''} ${p && p.injured ? 'down' : ''}" data-petsel="${id}"><i class="mark">${icon(p ? (p.injured ? 'plaster' : p.with ? (p.ownMode ? MODE_PIC[p.mode] : 'paw') : 'home') : 'moon')}</i><img src="${pic(id)}" alt=""><span>${esc(nm(id))}</span>${p ? `<div class="${hpc(f)}"><div style="width:${pct(f)}%"></div></div>` : ''}</button>`; };
    const row = `<div class="petrow">${ids.map(cell).join('')}</div>`; const away = pets.list.filter((p) => p.ownMode && !p.with).length, withYou = pets.list.filter((p) => p.with).length; const foot = `<div class="petfoot"><div class="acts"><button class="btn small" data-pick="1">${icon('friends')}Choose who comes</button><button class="btn small" data-allhome="1" ${withYou ? '' : 'disabled'}>${icon('home')}Everyone home</button><button class="btn small" data-allback="1" ${away ? '' : 'disabled'}>${icon('paw')}Everyone come back</button></div>${g.homes ? g.homes.summaryHTML(P) : ''}</div>`;
    return `<div class="page two"><div class="plist">${row}${foot}</div><div class="detail">${s === 'egg' ? this.eggInfo() : s.startsWith('roost') ? this.roostInfo(roost[+s.slice(5)], +s.slice(5)) : this.petInfo(get(s))}</div></div>`;
  }
  petInfo(p) {
    const g = this.g, inv = g.inv, f = p.hp / p.maxHp, rest = inv.count('restore_potion'), cat = !p.isDog && !p.isDragon; const M = p.modes || MODES, modes = p.ownMode ? `<div class="modes${M.length === 3 ? ' three' : ''}">${M.map((m) => `<button data-pmode="${p.id}:${m}" class="${(p.with ? p.mode : 'home') === m ? 'on' : ''}">${icon(MODE_PIC[m])}<span>${MODE_NAME[m]}</span></button>`).join('')}</div>` : '';
    const hurt = p.injured ? `<div class="hurtrow">${icon('plaster')}<b>${esc(p.name)} is hurt</b><button class="btn small ${rest ? 'primary' : ''}" data-restore="${p.id}" ${rest ? '' : 'disabled'}><img src="${itemIcon('restore_potion')}" alt="">Give a Restore Potion (${rest})</button></div>` : ''; const who = this.petWho(p);
    const head = `<div class="big1"><img src="${p.isDragon ? petIcon('dragon', p.color) : petIcon(p.id)}" alt=""><div style="flex:1;min-width:0"><div class="t">${esc(p.name)}</div><div style="color:var(--muted)">${who}</div><div class="statbar">${icon('heart')}<div class="t"><div style="width:${pct(f)}%;background:${f < 0.3 ? '#ff5a6a' : '#5be37d'}"></div></div><span style="white-space:nowrap">${Math.ceil(p.hp)}/${p.maxHp}</span></div></div></div>${modes}<p class="note" style="margin-top:6px">${p.ownMode ? `${esc(p.name)} ${MODE_SAYS[p.with ? p.mode : 'home']}.` : ''}</p>${hurt}`;
    return head + (this.petExtra ? this.petExtra(p) : '') + (p.isDragon ? this.dragonInfo(p) : p.isDog ? this.heraInfo(p) : cat ? this.catInfo(p) : '');
  }
  petWho(p) { return p.isDragon ? `${DRAGON_COLORS[p.color].name} ${p.stageName}` : p.isDog ? 'The family dog' : 'Island cat'; }
  // who they are, how close you two are, and what they can do
  hearts(b) { const l = levelOf(b), k = bondPart(b); return `<div class="bond">${[0, 1, 2, 3, 4].map((i) => `<span class="h">${icon('heartempty')}<i style="height:${i < l ? 100 : i === l ? Math.round(k * 100) : 0}%">${icon('heart')}</i></span>`).join('')}<b>${BOND_NAME[l - 1]}</b></div>`; }
  petExtra(p) {
    const row = (i, t, d, o = {}) => `<div class="${o.off ? 'off' : ''}">${icon(i)}<span><b>${t}</b>${d}</span>${o.k ? `<span class="k">${o.k}</span>` : ''}</div>`; const g = this.g, touch = g.touchUI && g.touchUI.on;
    if (p.isDragon) {
      const P = PERS[p.pers], T = TRICKS[p.color], l = p.level, need = (n) => icon('lock') + `${n}${icon('heart')}`; const tricks = T.map((q, i) => row(q.icon, q.name, q.desc, l < i + 2 ? { off: true, k: need(i + 2) } : { k: touch ? '' : `<kbd>${i + 1}</kbd>` })).join('') + row('sonic', 'Faster than sound', touch ? 'Keep the stick pushed right up while you fly.' : 'Keep Shift down while you fly.', l < 5 ? { off: true, k: need(5) } : {}) + row('whistle', 'Comes when you whistle', 'From anywhere. And if you ever fall, it catches you.', l < 5 ? { off: true, k: need(5) } : { k: touch ? '' : '<kbd>Z</kbd>' });
      const food = p.fav ? row('food', `Mad about ${ITEMS[P.food].name}`, 'That is its favourite. It brings you closer than anything else.') : row('food', 'Favourite food: ?', 'Hold something tasty in your hand and watch what it does.', { off: true });
      return `${this.hearts(p.bond)}<p class="note" style="margin-top:2px">Stroke it, feed it from your hand, play, fly and win together. It never forgets.</p><div class="tlist">${row(P.icon, P.name, P.line)}${food}</div><h3>Flying tricks</h3><div class="tlist" style="margin-top:0">${tricks}</div>`;
    }
    if (p.isDog) return `<div class="tlist">${row('paw', 'Loyal, brave and a bit silly', 'She growls when monsters are near, long before you see them.')}${row('treasure', 'A nose for treasure', 'When she puts it to the ground and runs ahead, follow her!')}${row('ball', 'Mad about her ball', 'Make one in Craft → Toys & Treats, and hold it in your hand.')}</div>`;
    if (p.id === 'dora') return `<div class="tlist">${row('sun', 'Lazy and cuddly', 'Sleeps in the sun, and nowhere near the rain.')}${row('lion', 'A lion at heart', 'Get into real trouble next to her and see for yourself.')}</div>`;
    const own = (g.pets && g.pets.odd) || {}, n = ODD.filter((q) => own[q.k]).length; return `<div class="tlist">${row('cat', 'Curious and naughty', 'Climbs everything. Never leave a fish where she can smell it.')}</div><h3>Odd presents from Maisie · ${n} of ${ODD.length}</h3><div class="odds">${ODD.map((q) => `<div class="${own[q.k] ? '' : 'no'}" title="${own[q.k] ? esc(q.name) : '?'}">${icon('odd_' + q.k)}</div>`).join('')}</div>`;
  }
  runeBtns(own, attr, full) { const inv = this.g.inv; return own.length ? `<div class="acts" style="margin:8px 0 0">${own.map((r) => `<button class="btn small" ${attr}="${r}" title="${ITEMS[r].name}" ${full ? 'disabled' : ''}><img src="${itemIcon(r)}" alt="">${ITEMS[r].name.replace(' Rune', '')} ×${inv.count(r)}</button>`).join('')}</div>` : '<p class="note">No runes in your bag. Hera digs them up, night monsters drop them, and quests give them as prizes.</p>'; }
  runeSlots(L, n, attr) { return `<div class="rslots">${Array.from({ length: n }, (_, i) => { const r = L[i]; return r ? `<button class="rslot full" ${attr}="${r}" title="${ITEMS[r].name}: tap to take it out" style="border-color:${hexc(r)}"><img src="${itemIcon(r)}" alt=""></button>` : `<div class="rslot">${icon('plus')}</div>`; }).join('')}</div>`; }
  heraInfo(h) { const inv = this.g.inv; return `<h3>Magic collar</h3>${this.runeSlots(h.runes, 3, 'data-unsock')}${h.runes.length ? `<div class="lines" style="margin-top:8px">${h.runes.map((r) => `<div><img src="${itemIcon(r)}" alt="" style="width:22px"><span>${ITEMS[r].desc.replace(/^In Hera's collar: /, '')}</span></div>`).join('')}</div>` : ''}${this.runeBtns(RUNES.filter((r) => inv.count(r) > 0 && !h.runes.includes(r)), 'data-sock', h.runes.length >= 3)}`; }
  catInfo() { const g = this.g, inv = g.inv, n = inv.count('cat_potion'), H = g.pets.home, P = g.player.pos, w = g.pets.catsWith; const where = H ? `${Math.round(Math.hypot(H.x - P.x, H.z - P.z))} blocks ${dirName(H.x - P.x, H.z - P.z)}` : ''; const along = g.pets.cats.some((c) => c.with); return `<div class="acts"><button class="btn ${n ? 'primary' : ''}" data-callcats="1" ${n && !w ? '' : 'disabled'}><img src="${itemIcon('cat_potion')}" alt="">Call both cats (${n})</button>${w ? `<button class="btn" data-sendcats="1">${icon('home')}Send them home</button>` : ''}</div><p class="note">${w ? 'They are fighting for you right now.' : `${along ? '' : `They live ${where} of here. `}A Cat Summon Potion brings both of them for three minutes and makes them fight for you, also in the middle of a battle.`}</p>`; }
  dragonInfo(d) {
    const g = this.g, inv = g.inv, next = d.nextXp, touch = g.touchUI && g.touchUI.on; const food = FOOD_LIST.filter((k) => inv.count(k)); const say = d.stage === 0 ? 'A baby! Feed it and take it along, and it grows into a dragon you can fly.' : d.stage === 1 ? 'A young dragon. Soon it is big enough to ride!' : `Walk up to ${esc(d.name)} and ${touch ? 'tap Ride' : 'press E'} to fly.`;
    return `<p style="font-size:var(--s3)">${say}</p><div class="statbar">${icon('star')}<div class="t"><div style="width:${pct(next ? d.xp / next : 1)}%;background:#ffb04a"></div></div><span style="white-space:nowrap">${next ? `${Math.floor(d.xp)}/${next}` : 'Grown'}</span></div><div class="lines"><div>${d.power.icon}<span>${d.power.desc}</span></div></div>
      <h3>Feed ${esc(d.name)}</h3><div class="acts" style="margin:0">${food.map((k) => `<button class="btn small" data-feed="${k}" title="${ITEMS[k].name}"><img src="${itemIcon(k)}" alt="${ITEMS[k].name}">×${inv.count(k)}</button>`).join('') || '<span class="note" style="margin:0">Nothing tasty in your bag. Dragons eat berries, fish, bread, cake, pizza and more.</span>'}${d.stage < 2 && inv.count('evo_crystal') ? `<button class="btn small gold" data-dragonevo="1"><img src="${itemIcon('evo_crystal')}" alt="">Grow now!</button>` : ''}</div>
      <h3>Make it stronger</h3><div class="ups">${Object.entries(DRAGON_UPS).map(([k, U]) => { const lv = d.up[k], need = lv < 2 ? U.cost[lv] : null, ok = need && need.every(([it, n]) => inv.count(it) >= n); return `<div class="up1"><b>${U.icon} ${U.name}</b> ${'★'.repeat(lv + 1)}${'☆'.repeat(2 - lv)}<div style="color:var(--muted)">${U.desc}</div>${need ? `<button class="btn small${ok ? ' primary' : ''}" data-dup="${k}" ${ok ? '' : 'disabled'}>${need.map(([it, n]) => `<img src="${itemIcon(it)}" alt="${ITEMS[it].name}">×${n}`).join(' ')}</button>` : `<div style="color:var(--green);margin-top:6px">Top level!</div>`}</div>`; }).join('')}</div>
      <h3>Dragon runes</h3>${this.runeSlots(d.runes, 2, 'data-undrune')}${d.runes.length ? `<div class="lines" style="margin-top:8px">${d.runes.map((r) => `<div><img src="${itemIcon(r)}" alt="" style="width:22px"><span>${DRAGON_RUNES[r]}</span></div>`).join('')}</div>` : ''}${this.runeBtns(RUNES.filter((r) => inv.count(r) > 0 && !d.runes.includes(r)), 'data-drune', d.runes.length >= 2)}`;
  }
  roostInfo(o, i) { const C = DRAGON_COLORS[o.color] || DRAGON_COLORS.ember, W0 = DRAGON_POWERS[o.color] || DRAGON_POWERS.ember, st = DSTAGES[Math.max(0, Math.min(2, o.stage | 0))]; return `<div class="big1"><img src="${petIcon('dragon', o.color)}" alt=""><div><div class="t">${esc(o.name || 'Dragon')}</div><div style="color:var(--muted)">${C.name} ${st.name}</div></div></div><div class="lines" style="margin-top:12px"><div>${W0.icon}<span>${W0.desc}</span></div></div><p class="note">Resting in the roost. One dragon flies with you at a time.</p><div class="acts"><button class="btn primary" data-swapdragon="${i}">${icon('swap')}Fly with ${esc(o.name || 'this one')}</button></div>`; }
  eggInfo() { const g = this.g; return `<div class="big1"><span class="ph" style="display:grid;place-items:center">${icon('egg', 'big')}</span><div><div class="t">A dragon of your own</div></div></div><p>${g.eggTaken || Object.keys(g.dragonEggs || {}).length ? 'You have a dragon egg! Put it down on the ground and tap it until it hatches.' : 'Every island has a castle, and on the roof of each castle a dragon egg waits in a nest. Every egg hatches into a different kind.'}</p>`; }
  // ---------- Map ----------
  mapTab() {
    const w = this.g.world; const c = (col, sh = 'hex') => `<svg class="ic" viewBox="0 0 24 24"><path stroke="#10182c" stroke-width="2" fill="${col}" d="${sh === 'hex' ? 'M12 3l8 4.500v9L12 21l-8-4.500v-9z' : sh === 'dot' ? 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z' : sh === 'dia' ? 'M12 4l8 8-8 8-8-8z' : sh === 'sq' ? 'M5 5h14v14H5z' : 'M12 2l7 18-7-5-7 5z'}"/></svg>`;
    const L = [[c('#ffffff', 'you'), 'You'], [c('#ff8a3a', 'dot'), 'Camp'], [c('#46e6cc'), 'Gym'], [c('#ffcf4a'), 'Grand Arena ★'], [c('#7dffb2', 'dot'), 'Friends to meet'], [c('#ff5f6d', 'dia'), 'Rangers'], [c('#ffcf4a', 'sq'), 'Supply crate'], [c('#d8d8e8'), 'C castle · K fort · V village · U bunker'], [icon('portal'), 'Dragon portals in the sky'], [c('#46e6cc', 'sq'), 'Your vehicles'], [c('#ffb0d8', 'dot'), 'Maisie and Dora']]; if (w.fortress) L.push([c('#ff5a1a'), 'M Magmaw\'s Fortress']); if (w.pyramid) L.push([c('#ffd24a'), 'P pyramid · S Sphinx · R temple · Q village']); if (w.beach) L.push([c('#5ac8ff'), 'B Beach Club']); if (w.village) L.push([c('#ff5f6d'), 'Santa']); for (const q of this.g.spots || []) L.splice(3, 0, [icon(q.icon), q.name]); if (w.dracula) L.splice(3, 0, [c('#ffd23a', 'dot'), '! Somebody needs your help'], [c('#c48aff', 'dia'), 'Places to see']); if (this.moreLegend) L.push(...this.moreLegend(c));
    return `<div class="page"><div class="mapwrap"><canvas id="bigmap" width="768" height="768"></canvas><div class="legend">${L.map(([i, l]) => `<div>${i} ${l}</div>`).join('')}</div></div></div>`;
  }
  drawMap() {
    const g = this.g, LB = [], name = (t, x, z, o) => LB.push({ t, x, z, s: 9, r: 7, p: 0, ...o });
    const c = $('bigmap').getContext('2d'); c.save(); c.scale(2, 2); c.imageSmoothingEnabled = false; c.drawImage(g.mapCanvas, 0, 0);
    if (g.world.railLine) { c.save(); c.lineJoin = 'round'; c.lineWidth = 4.4; c.strokeStyle = '#4a2f1c'; c.stroke(g.world.railLine); c.lineWidth = 2.4; c.setLineDash([3.5, 3.5]); c.strokeStyle = '#ffe9bf'; c.stroke(g.world.railLine); c.restore(); }
    if (g.world.trackLine) { c.save(); c.lineJoin = 'round'; for (const [w, col] of [[6.4, '#20222c'], [3.8, '#eef0f6']]) { c.lineWidth = w; c.strokeStyle = col; c.stroke(g.world.trackLine); } c.restore(); }
    { const w = g.world; for (const [q, n] of [[w.flats, 'Fossil Flats'], [w.port, 'Sky Harbour'], [w.harbour && w.harbour.light, 'Pirate Harbour']]) if (q) name(n, q.x, q.z, { s: 10, r: 14, p: 2 }); for (const Q of g.games || []) for (const q of (Q.dots && Q.dots()) || []) { const o = q.p || q; mapDot(c, q, o.x, o.z, 1.3); } }
    const P = g.player.pos; c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(g.world.camp.x, g.world.camp.z, 4, 0, 6.3); c.fill();
    for (const cr of g.world.crates) if (Math.hypot(cr.x - P.x, cr.z - P.z) < 90 && isCrate(g.world.get(cr.x, cr.y, cr.z))) { c.fillStyle = '#ffcf4a'; c.fillRect(cr.x - 2, cr.z - 2, 4, 4); }
    for (const r of g.rangers.list) { if (r.kind !== 'friend') continue; c.fillStyle = r.d.noBattle ? '#ffb0d8' : r.canBattle ? '#7dffb2' : '#8a93a6'; c.strokeStyle = '#000'; c.lineWidth = 1.2; c.beginPath(); c.arc(r.pos.x, r.pos.z, 4, 0, 6.3); c.fill(); c.stroke(); name(r.label || r.short.split(' ')[0], r.pos.x, r.pos.z); }
    for (const r of g.rangers.list) { if (r.kind !== 'folk') continue; const w = g.folk && g.folk.wants(r.d.key); c.fillStyle = w ? '#ffd23a' : '#7dffb2'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(r.pos.x, r.pos.z, w ? 3.4 : 2.4, 0, 6.3); c.fill(); c.stroke(); if (w) { c.fillStyle = '#000'; c.font = '900 6px "Nunito Game", sans-serif'; c.textAlign = 'center'; c.fillText('!', r.pos.x, r.pos.z + 2.1); } }
    if (g.world.dracula) for (const [nm, x, z, dy = -8] of PLACES) { if (nm === 'Your camp') continue; c.save(); c.translate(x, z); c.rotate(Math.PI / 4); c.fillStyle = '#c48aff'; c.strokeStyle = '#000'; c.lineWidth = 1.2; c.fillRect(-3.4, -3.4, 6.8, 6.8); c.strokeRect(-3.4, -3.4, 6.8, 6.8); c.restore(); name(nm, x, z, { s: 9.5, r: 8, p: 1, dy }); }
    if (g.treasureHunt && g.treasureHunt.theme === g.world.theme && g.noah) g.noah.drawX(c, g.treasureHunt.x + 0.5, g.treasureHunt.z + 0.5, 5);
    { const q = g.family && g.family.nextRing(); if (q) g.family.drawMark(c, q.x, q.z, 5); }
    for (const r of g.rangers.list) { if (r.kind !== 'ranger') continue; c.save(); c.translate(r.pos.x, r.pos.z); c.rotate(Math.PI / 4); c.fillStyle = r.defeated ? '#8a93a6' : '#ff5f6d'; c.strokeStyle = '#000'; c.lineWidth = 1; c.fillRect(-3, -3, 6, 6); c.strokeRect(-3, -3, 6, 6); c.restore(); }
    for (const A of g.world.arenas) { const col = A.type ? TYPES[A.type].color : A.theme === 'grand' ? '#ffcf4a' : A.theme === 'village' ? '#ff5f6d' : A.theme === 'fortress' ? '#ff5a1a' : A.theme === 'lair' ? '#ff7a3a' : A.theme === 'olympus' ? '#ffe28a' : A.theme === 'pyramid' ? '#ffd24a' : A.theme === 'sphinx' ? '#e8c890' : A.theme === 'temple' ? '#ffb040' : A.theme === 'village_e' ? '#3ad8c8' : A.theme === 'beach' ? '#5ac8ff' : A.theme === 'rexvalley' ? '#5a8a3a' : A.theme === 'digsite' ? '#ffb43a' : A.theme === 'igloos' ? '#e8f4ff' : A.theme === 'site_castle' ? '#d8d8e8' : A.theme === 'site_fort' ? '#c8904a' : A.theme === 'site_hamlet' ? '#7dffb2' : A.theme === 'site_bunker' ? '#ffd24a' : '#8fe8ff'; const got = A.type && g.badges.has(A.type);
      c.save(); c.translate(A.cx, A.cz); c.fillStyle = got ? '#8a93a6' : col; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } c.closePath(); c.fill(); c.stroke();
      const lab = { grand: '★', fortress: 'M', lair: 'D', olympus: 'Z', skyhall: 'F', pyramid: 'P', sphinx: 'S', temple: 'R', village_e: 'Q', beach: 'B', rexvalley: 'T', digsite: 'F', igloos: 'G', site_castle: 'C', site_fort: 'K', site_hamlet: 'V', site_bunker: 'U' }[A.theme]; if (lab) { c.fillStyle = '#000'; c.font = '900 9px "Nunito Game", sans-serif'; c.textAlign = 'center'; c.fillText(lab, 0, 3.5); } c.restore(); }
    if (g.homes && g.homes.base) { const b = g.homes.base; c.save(); c.translate(b.x, b.z); c.fillStyle = '#ffd24a'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(0, -6); c.lineTo(6, 0); c.lineTo(4, 0); c.lineTo(4, 5); c.lineTo(-4, 5); c.lineTo(-4, 0); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    if (g.pets && g.pets.home) { const H = g.pets.home; c.fillStyle = '#ffb0d8'; c.strokeStyle = '#000'; c.lineWidth = 1.2; c.beginPath(); c.arc(H.x, H.z + 1, 3.2, 0, 6.3); c.fill(); c.stroke(); for (const [ox, oz] of [[-3, -3], [-1, -4.5], [1, -4.5], [3, -3]]) { c.beginPath(); c.arc(H.x + ox, H.z + oz, 1.3, 0, 6.3); c.fill(); } }
    if (g.net && g.net.active) for (const r of g.net.remotes.values()) { c.fillStyle = '#' + [0x2a9d8f, 0xe8403a, 0x3a6ad8, 0xf0b020, 0x9a4ad8, 0xff7ab0, 0x40b850, 0xff8a30][r.color % 8].toString(16).padStart(6, '0'); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(r.pos.x, r.pos.z, 4.5, 0, 6.3); c.fill(); c.stroke(); name(r.name, r.pos.x, r.pos.z, { p: 2 }); }
    if (g.vehicles) for (const v of g.vehicles.list) { if (v.secret || (v.club === 'war' && v.type === 'cannon')) continue; /* (some things you have to find for yourself) */ c.fillStyle = '#4ff0d8'; c.strokeStyle = '#000'; c.lineWidth = 1; c.fillRect(v.pos.x - 2.5, v.pos.z - 2.5, 5, 5); c.strokeRect(v.pos.x - 2.5, v.pos.z - 2.5, 5, 5); }
    if (g.portals && g.portals.usable) { const pl = g.portals.plan; for (const [col, lw] of [['#000', 4.2], ['#c48aff', 2.2]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(pl.cx, pl.cz, 7, 0, 6.3); c.stroke(); } }
    for (const q of g.spots || []) { const i = iconImage(q.icon); if (!i) continue; const put = () => { c.imageSmoothingEnabled = true; c.drawImage(i, q.x - 7, q.z - 7, 14, 14); }; if (i.complete) put(); else i.onload = () => { if (this.tab === 'map') this.drawMap(); }; name(q.name, q.x, q.z, { s: 9.5, r: 9, p: 1 }); }
    if (g.world.volcano) { const V = g.world.volcano; c.fillStyle = '#ff7a2a'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(V.x, V.z - 8); c.lineTo(V.x + 7, V.z + 5); c.lineTo(V.x - 7, V.z + 5); c.closePath(); c.fill(); c.stroke(); }
    // the names come last: each one takes the first free spot around its mark, so that none lies on top of another
    { const used = []; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(10,14,30,.85)'; c.fillStyle = '#fff'; for (const L of LB.sort((a, b) => b.p - a.p)) { c.font = `900 ${L.s}px "Nunito Game", sans-serif`; const w = c.measureText(L.t).width / 2 + 1.5, h = L.s * 0.8, S = [[0, -L.r], [0, L.r + h], [w + L.r - 1, h / 2], [-w - L.r + 1, h / 2], [w * 0.6, -L.r], [-w * 0.6, -L.r], [w * 0.6, L.r + h], [-w * 0.6, L.r + h], [0, -L.r - h - 2], [0, L.r + h * 2 + 2]]; if (L.dy > 0) S.unshift([0, L.dy]); let best = null, least = 1e9; for (const [ox, oy] of S) { const x = Math.max(w + 3, Math.min(381 - w, L.x + ox)), y = L.z + oy, R = [x - w, y - h, x + w, y + 1.5]; let o = 0; for (const u of used) { const a = Math.min(R[2], u[2]) - Math.max(R[0], u[0]), b = Math.min(R[3], u[3]) - Math.max(R[1], u[1]); if (a > 0 && b > 0) o += a * b; } if (o < least - 0.01) { least = o; best = [x, y, R]; if (!o) break; } } used.push(best[2]); c.strokeText(L.t, best[0], best[1]); c.fillText(L.t, best[0], best[1]); } }
    c.save(); c.translate(P.x, P.z); c.rotate(-g.player.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore(); c.restore();
  }
  // ---------- every button in the window ----------
  wire(el) {
    const g = this.g, inv = g.inv, on = (a, fn) => el.querySelectorAll(`[data-${a}]`).forEach((b) => { b.onclick = () => fn(b.getAttribute('data-' + a), b); }), click = () => g.audio.sfx('click'), again = () => this.render();
    el.querySelector('[data-x]').onclick = () => g.closeMenus(); on('tab', (t) => { click(); this.tab = t; this.render(true); }); on('jt', (t) => { click(); this.jtab = t; this.render(true); }); on('mon', (u) => { click(); this.sel.team = u; again(); }); on('do', (a) => this.doMon(a)); on('sp', (id) => { this.jsel = id; click(); again(); }); on('makecare', () => { click(); this.craftCat = 'Voxling Potions'; this.tab = 'craft'; this.render(true); });
    on('item', (k) => { this.sel.items = k; click(); again(); }); on('use', (k) => { g.closeMenus(); g.useItemPublic(k); }); on('slot', (i) => { const k = this.sel.items; if (!k) return; const at = inv.slots.indexOf(k); if (at >= 0) inv.slots[at] = inv.slots[+i]; inv.slots[+i] = k; click(); again(); });
    on('ccat', (c) => { this.craftCat = c; click(); this.render(true); }); on('craft', (i) => this.craft(RECIPES[+i])); on('petsel', (id) => { this.sel.pets = id; click(); again(); });
    on('pick', () => { click(); this.close(); g.openCompanions && g.openCompanions(); }); on('pmode', (v) => { const [id, m] = v.split(':'), p = g.pets.list.find((x) => x.id === id); if (p) g.pets.setMode(p, m); again(); }); on('gobase', () => { g.closeMenus(); g.homes && g.homes.goBase(); }); on('sendcats', () => { g.pets.catsLeave(); click(); again(); }); on('allback', () => { g.pets.allBack(); click(); again(); });
    on('allhome', () => { const n = g.pets.allHome(); click(); if (n) g.ui.toast('Everyone is heading home. Have fun on your own adventure!', 'good'); again(); }); on('callcats', () => { g.closeMenus(); g.useItemPublic('cat_potion'); }); on('restore', (id) => { const p = g.pets.list.find((x) => x.id === id); if (p && g.restorePet) g.restorePet(p); again(); });
    on('sock', (k) => { const h = g.pets.hera; if (h.runes.includes(k) || h.runes.length >= 3 || !inv.take(k)) return; h.setRunes([...h.runes, k]); g.audio.sfx('shrine'); g.ui.toast(`${ITEMS[k].name} added to Hera's collar!`, 'good', itemIcon(k)); g.vfx.burst('success', h.center(new g.THREE.Vector3()), 30, { speed: 0.5 }); h.happyT = 2; g.save(); again(); }); on('unsock', (k) => { const h = g.pets.hera; h.setRunes(h.runes.filter((r) => r !== k)); inv.add(k, 1); click(); g.save(); again(); });
    const d = g.pets && g.pets.dragon; on('feed', (k) => { if (d) d.feed(k); g.save && g.save(); again(); }); on('dup', (k) => { if (d) d.upgrade(k); again(); }); on('drune', (k) => { if (!d || d.runes.includes(k) || d.runes.length >= 2 || !inv.take(k)) return; d.setRunes([...d.runes, k]); g.audio.sfx('shrine'); g.ui.toast(`${d.name} shimmers with the ${ITEMS[k].name}!`, 'good', itemIcon(k)); g.save(); again(); }); on('undrune', (k) => { if (!d) return; d.setRunes(d.runes.filter((r) => r !== k)); inv.add(k, 1); click(); g.save(); again(); });
    on('swapdragon', (i) => { click(); g.pets.swapDragon(+i); this.sel.pets = 'dragon'; again(); }); on('dragonevo', () => { if (d && inv.take('evo_crystal')) { d.evolveNow(); g.ui.toast(`${d.name} is glowing… close this window and watch it grow!`, 'good'); g.audio.sfx('shrine'); } again(); }); if (this.moreWire) this.moreWire(on, again);
  }
  craft(r) {
    const g = this.g, inv = g.inv; if (!r || !this.can(r)) return; r.need.forEach(([k, n]) => inv.take(this.pick(g, k, n), n)); if (r.repair) { inv.repair(r.repair); g.audio.sfx('levelup'); g.ui.toast(`Your ${ITEMS[r.repair].name} is as good as new!`, 'good', itemIcon(r.repair)); g.save && g.save(); this.render(); return; }
    inv.add(r.out[0], r.out[1]); if (!r.out[0].startsWith('b:') && !inv.slots.includes(r.out[0])) { const e = inv.slots.findIndex((x, i) => i >= 3 && (!x || inv.count(x) <= 0)); if (e >= 0) inv.slots[e] = r.out[0]; } g.audio.sfx('crate'); g.ui.toast(`You made: ${r.label}`, 'good', itemIcon(r.out[0])); g.quests && g.quests.add('craft', 1); if (g.armor) g.armor.crafted(r.out[0]); this.render();
  }
}
const esc = (t) => String(t || '').replace(/[<>&"]/g, '');
// where a kind lives on this island, and the note for kinds that only live on one
const SPAWNS = (w, sp) => (w.lava ? sp.lspawn : w.xmas ? sp.xspawn : w.norse ? sp.nspawn || sp.spawn : w.egypt ? sp.espawn : w.dino ? sp.dspawn : w.dracula ? sp.vspawn : sp.spawn) || [];
const ONLY = (sp) => (sp.xmasOnly ? 'Only on Christmas Isle' : sp.lavaOnly ? 'Only in the Lava Kingdom' : sp.norseOnly ? 'Only in Runeheim' : sp.egyptOnly ? 'Only on Sunsand Egypt' : sp.dinoOnly ? 'Only on Dino Island' : sp.draculaOnly ? 'Only in Transylvania' : sp.railOnly ? 'Only in the coal of the Island Express' : '');
