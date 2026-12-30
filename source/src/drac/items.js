// New things to find, eat and wear in Transylvania (only words here: the pictures are in armicons.js, what they do is in arms.js and main.js).
export const ARMS = ['longsword', 'war_hammer', 'flail', 'halberd', 'crossbow', 'longbow', 'shield'];
export const ARM_ITEMS = {
  longsword: { name: 'Longsword', desc: 'A knight\'s long sword. Every third swing in a row is a big spin that hits everything around you! Never breaks.', weapon: true },
  war_hammer: { name: 'War Hammer', desc: 'Slow, but what a bang! It slams the ground, throws monsters into the air and leaves them seeing stars. Never breaks.', weapon: true },
  flail: { name: 'Flail', desc: 'A spiky ball on a chain. Hold to whirl it round and round, let go to throw it. Never breaks.', weapon: true },
  halberd: { name: 'Halberd', desc: 'An axe on a very long pole. One wide sweep keeps everybody away from you. Never breaks.', weapon: true },
  crossbow: { name: 'Crossbow', desc: 'Its silver bolts fly straight through three monsters in a row. It reloads by itself. Never breaks.', weapon: true },
  longbow: { name: 'Longbow', desc: 'Hold to draw it, let go to shoot. The longer you draw, the further it flies, and a full draw sets the arrow on fire! Never breaks.', weapon: true },
  shield: { name: 'Bat Shield', desc: 'While you hold it, it stops everything that comes at you from the front. Click to bash! With a sword in your hand, right-click to raise it. Never breaks.', weapon: true },
  morning_star: { name: 'Luceafărul, the Morning Star', desc: 'The legendary sword of Transylvania, made of starlight. Every swing sends out a wave of light, and at night it glows like a lantern. Vampires can\'t stand it. Never breaks.', weapon: true },
};
export const DRAC_ITEMS = {
  garlic: { name: 'Garlic', desc: 'Vampires can\'t stand it! Click to throw it: every vampire close by goes dizzy. It grows wild in the woods, and there is plenty in the castle kitchen.', weapon: true },
  covrigi: { name: 'Covrigi', desc: 'A warm Romanian pretzel with salt and seeds, straight from the oven. Restores 3 hearts, and Hera loves the crumbs.' },
  papanasi: { name: 'Papanași', desc: 'A big fluffy doughnut with sour cream and blueberry jam, and a little one on top. Restores 7 hearts and makes you zoomy for a minute!' },
  egg_balaur: { name: 'Night Dragon Egg', desc: 'A black egg from the roof of the tallest tower. It is warm, and it is looking at you. It hatches into the Night Balaur! Put it down and tap it to help it hatch.', place: true },
  popcorn: { name: 'Popcorn', desc: 'A big bag of warm popcorn from Moonlight Park. Restores 2 hearts, and everybody gets some.' },
  ice_cream: { name: 'Ice Cream', desc: 'Three scoops: strawberry, chocolate and blueberry. Restores 4 hearts.' },
  sun_medal: { name: 'Golden Sunflower', desc: 'The highest honour of Sunflower Valley, for somebody who helped every single person in Transylvania.', treasure: 250 },
  kit_romhouse: { name: 'Transylvanian House Kit', desc: 'A painted blue house with a tall shingled roof, flower boxes, a warm stove and a carved gate. Your first house becomes your base!', place: true, kit: true },
  kit_church: { name: 'Wooden Church Kit', desc: 'A little wooden church from the mountains, with coloured windows and a spire that reaches for the clouds.', place: true, kit: true },
  kit_towers: { name: 'Castle Tower Kit', desc: 'A tall round tower with a spiral staircase, a secret room and a balcony. Jump off the balcony: your parachute opens by itself!', place: true, kit: true },
  kit_coaster: { name: 'Roller Coaster Kit', desc: 'Build your very own roller coaster on any island! Put down the station, then add the pieces you like: climbs, drops, loops and twists.', place: true, kit: true },
  wool: { name: 'Fluffy Wool', desc: 'Soft wool from the sheep of the high pastures. Good for balloons and cosy things.' },
  count_medal: { name: 'Hero of Transylvania', desc: 'A silver medal with a very small bat on it. Only for people who have danced with Count Dracula and won.', treasure: 200 },
};
