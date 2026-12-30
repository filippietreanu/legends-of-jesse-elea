// Special trainers: gym leaders and apprentices, the champion family, and Christmas Isle folk.
// All characters here are original to Voxlings.
import { clamp, mulberry32 } from './util.js';
import { GYM_ORDER } from './structures.js';
import { bead } from './creatures/fine.js';

export const leaderLevel = (badges) => Math.round(6 + badges * 2.2);

export const GYMS = {
  bloom: { gym: 'Verdant Gym', badge: 'Sprout Badge', leader: 'Saffi', title: 'Greenhouse Keeper', apprentice: 'Pim',
    roster: ['capling', 'propellid', 'capling', 'mossybara'], xroster: ['capling', 'twinklefir', 'propellid', 'mossybara'], droster: ['trikeet', 'longneckle', 'capling', 'stegobloom'],
    outfit: { skin: 0xf0c8a0, hair: 0x8a4a2a, hairStyle: 'long', style: 'sunhat', hat: 0xe8d08a, hatD: 0x5fae45, jacket: 0x4f9a4a, jacketD: 0x3a7a38, pants: 0x6a5034, scarf: 0xf6e8c0, cape: 0x3f8a3a, capeD: 0x2f6a2c, pin: 0x7dff8a, pack: false },
    lines: { greet: 'Welcome to the Verdant Gym! My garden grows strong — let us see if your team does too!', win: 'Your team blossomed beautifully. The Sprout Badge is yours!', after: 'Come back any time. The flowers have grown fond of you.' } },
  tide: { gym: 'Tidepool Gym', badge: 'Ripple Badge', leader: 'Delphine', title: 'Harbour Captain', apprentice: 'Rory',
    roster: ['splatypus', 'frostlop', 'splatypus', 'narwhisk'], xroster: ['splatypus', 'waddlefrost', 'frostlop', 'narwhisk'], droster: ['plesiodon', 'splatypus', 'longneckle', 'orcalot'],
    outfit: { skin: 0x8a5a3a, hair: 0x1a1414, hairStyle: 'bun', style: 'cap', hat: 0xf4f6fa, hatD: 0x2a4a8a, jacket: 0x2a4a8a, jacketD: 0x1e3666, pants: 0xf0f0f0, scarf: 0x6fd0ff, cape: 0x2f78d8, capeD: 0x1e58a8, pin: 0x9fe0ff, pack: false },
    lines: { greet: 'Ahoy, challenger! The tide waits for no one — show me your best!', win: 'You rode that wave perfectly. Take the Ripple Badge!', after: 'Smooth sailing out there, Ranger.' } },
  ember: { gym: 'Kiln Gym', badge: 'Cinder Badge', leader: 'Kindra', title: 'Kiln Master', apprentice: 'Bex',
    roster: ['cindermole', 'shardstag', 'coilmoth', 'cindermole'], xroster: ['cindermole', 'shardstag', 'jinglehoof', 'cindermole'], droster: ['cindermole', 'rexlet', 'cindermole', 'rexlet'],
    outfit: { skin: 0xf2c49a, hair: 0x2a1a14, hairStyle: 'short', style: 'headband', hat: 0xff5a2a, jacket: 0xd8542a, jacketD: 0xa83c1a, pants: 0x3a3030, scarf: 0xffc040, cape: 0xff7a3a, capeD: 0xc85020, apron: 0x6a4a34, pin: 0xffd24a, pack: false },
    lines: { greet: 'Feel that heat? My kiln has been burning all day. Let us battle!', win: 'Whew! You turned up the heat. The Cinder Badge is yours!', after: 'My kiln is cooling down… for now.' } },
  volt: { gym: 'Circuit Gym', badge: 'Circuit Badge', leader: 'Vonn', title: 'Tinkerer', apprentice: 'Ollie',
    roster: ['coilmoth', 'splatypus', 'propellid', 'coilmoth'], xroster: ['coilmoth', 'giftling', 'propellid', 'coilmoth'], droster: ['frillzap', 'coilmoth', 'sparkit', 'frillzap'],
    outfit: { skin: 0xd8a070, hair: 0xffe066, hairStyle: 'spiky', style: 'goggles', jacket: 0x2a2a34, jacketD: 0x1a1a22, pants: 0x4a4a54, scarf: 0xffd23a, cape: 0xffd23a, capeD: 0xd8a020, belt: 0x8a6a34, pin: 0xffee88, pack: false },
    lines: { greet: 'Bzzt! My latest invention needs a test run. You will do nicely!', win: 'Short-circuited! Brilliant battling. The Circuit Badge is yours!', after: 'Back to the workbench for me.' } },
  stone: { gym: 'Quarry Gym', badge: 'Bedrock Badge', leader: 'Hollis', title: 'Quarry Chief', apprentice: 'Tamsin',
    roster: ['shardstag', 'cindermole', 'capling', 'shardstag'], xroster: ['shardstag', 'cindermole', 'waddlefrost', 'shardstag'], droster: ['trikeet', 'ankylock', 'pterowing', 'ankylock'],
    outfit: { skin: 0xc8946a, hair: 0x4a3a2a, beard: 0x5a4632, style: 'helmet', hat: 0xffb02a, hatD: 0xd88a10, jacket: 0x8a7050, jacketD: 0x6a5438, pants: 0x4a5a6a, scarf: 0xb59a7a, cape: 0x8a6a4a, capeD: 0x6a4a2a, pin: 0xd8c0a0, pack: false },
    lines: { greet: 'Solid as bedrock, that is my team. Think you can crack it?', win: 'Well, I will be. You cracked it! The Bedrock Badge is yours.', after: 'Mind the loose gravel on your way out.' } },
  gale: { gym: 'Skyline Gym', badge: 'Kite Badge', leader: 'Kestrel', title: 'Sky Sailor', apprentice: 'Finn',
    roster: ['propellid', 'coilmoth', 'prismite', 'propellid'], xroster: ['propellid', 'jinglehoof', 'prismite', 'propellid'], droster: ['pterowing', 'raptorix', 'propellid', 'pterowing'],
    outfit: { skin: 0xf6d8c0, hair: 0xd8d0c0, hairStyle: 'short', style: 'beret', hat: 0x2fb8a8, hatD: 0x1f8a7a, jacket: 0xf4f8f8, jacketD: 0xd0dcdc, pants: 0x5a7a8a, scarf: 0x7fe0c8, cape: 0x7fe0c8, capeD: 0x4fb0a0, pin: 0xbffff0, pack: false },
    lines: { greet: 'The wind is perfect for a battle today. Ready to fly?', win: 'You caught the updraft! The Kite Badge is yours.', after: 'Watch the clouds — they always tell you where the wind is going.' } },
  frost: { gym: 'Rimefrost Gym', badge: 'Rime Badge', leader: 'Ingrid', title: 'Ice Sculptor', apprentice: 'Mabel',
    roster: ['frostlop', 'narwhisk', 'shardstag', 'frostlop'], xroster: ['frostlop', 'waddlefrost', 'jinglehoof', 'frostlop'], droster: ['sabrekit', 'mammoss', 'cavebruin', 'mammoss'],
    outfit: { skin: 0xfadcc8, hair: 0xf0f4ff, hairStyle: 'long', style: 'beanie', hat: 0xffffff, hatD: 0x8fd8ff, jacket: 0x8fc8f0, jacketD: 0x6aa8d8, pants: 0xe8eef8, scarf: 0xffffff, cape: 0xb8ecff, capeD: 0x8fd0f0, pin: 0xd8f8ff, pack: false },
    lines: { greet: 'Every battle is a sculpture. Let us carve something beautiful.', win: 'A masterpiece. The Rime Badge is yours!', after: 'Careful on the ice outside.' } },
  shade: { gym: 'Nightfall Gym', badge: 'Eclipse Badge', leader: 'Vesper', title: 'Night Watcher', apprentice: 'Cass',
    roster: ['hollowisp', 'prismite', 'coilmoth', 'hollowisp'], xroster: ['hollowisp', 'giftling', 'prismite', 'hollowisp'], droster: ['raptorix', 'hollowisp', 'sabrekit', 'raptorix'],
    outfit: { skin: 0xe8c0a8, hair: 0x2a1a3a, hairStyle: 'long', style: 'hood', hat: 0x4a2a7a, hatD: 0x6a4aa8, jacket: 0x3a2458, jacketD: 0x2a1a42, pants: 0x1e1a2a, scarf: 0xa07aff, cape: 0x5a3a9a, capeD: 0x3a2470, pin: 0xd8b8ff, pack: false },
    lines: { greet: 'I watch the island while it sleeps. Let us see how you fare in the dark.', win: 'The night bows to you. Take the Eclipse Badge.', after: 'The stars are especially bright tonight.' } },
};

export function leaderTeam(type, badges, xmas, dino) {
  const g = GYMS[type]; const roster = dino ? g.droster : xmas ? g.xroster : g.roster; const L = leaderLevel(badges);
  const n = badges < 2 ? 2 : badges < 5 ? 3 : 4; const lv = [L - 3, L - 2, L - 1, L + 1];
  const out = []; for (let i = 4 - n; i < 4; i++) out.push({ species: roster[i], level: clamp(lv[i], 3, 50), radiant: false });
  return out;
}
export function apprenticeTeam(type, badges, xmas, dino) {
  const g = GYMS[type]; const roster = dino ? g.droster : xmas ? g.xroster : g.roster; const L = leaderLevel(badges) - 3;
  return [{ species: roster[0], level: clamp(L - 1, 2, 50) }, { species: roster[1], level: clamp(L, 2, 50) }];
}
export function leaderReward(badges) { return { orb: 5, prism: badges >= 3 ? 2 : 1, tonic: 1 + (badges >= 4 ? 1 : 0), revive: 1, sunstone: badges >= 5 ? 1 : 0 }; }

// ---------------------------------------------------------------- the champion family
export const FAMILY = {
  tata: { name: 'Tata', title: 'Champion', scale: 1.1,
    outfit: { skin: 0xe2b48a, hair: 0x2a1e16, hairStyle: 'short', beard: 0x2a1e16, iris: 0x6a4a2a, style: 'none', jacket: 0x3a4a5a, jacketD: 0x2a3644, pants: 0x3a3226, boot: 0x2a2018, scarf: 0xffd24a, cape: 0x1e3a8a, capeD: 0xffd24a, belt: 0x5a3a22, pin: 0xffd24a, pack: false },
    lines: { greet: 'Hey, champ! Come and talk to me (E) for advice, my shop and Voxling training. Win all eight Gym Badges and Jesse, Elea and I will battle you!', ready: 'All eight badges! Jesse, Elea — this is the one. Let us show them our best!', win: 'What a battle! You are the new Champion of the island. We are proud of you!', after: 'Champion! Come and battle Jesse and Elea any time — they never get tired of it.' } },
  jesse: { name: 'Jesse', title: 'Trainer', scale: 0.74,
    outfit: { skin: 0xf6d2b4, hair: 0xf2d36a, hairStyle: 'messy', style: 'none', jacket: 0x2f80ed, jacketD: 0x1f5fbf, pants: 0x3a4a5e, scarf: 0xffffff, pin: 0x4ff0d8, pack: true },
    lines: { greet: 'Hi! I am Jesse. I have the coolest Voxlings on the whole island. Battle me!', win: 'Aww, you are really good! Here, take some of my orbs!', after: 'My dad is the Champion, you know. Get all the badges and you can battle him!' } },
  elea: { name: 'Elea', title: 'Trainer', scale: 0.6,
    outfit: { skin: 0xf6d2b4, hair: 0x24170f, hairStyle: 'long', style: 'none', jacket: 0xe86aa8, jacketD: 0xc04a88, pants: 0x8a5ac8, scarf: 0xffd6ea, clip: 0xffd24a, pin: 0xff9ad0, pack: false },
    lines: { greet: 'Hello! I am Elea! Do you want to see my Voxlings? They are so cute!', win: 'Yay, that was fun! You can have a present!', after: 'My Voxlings are having a nap now. Shhh!' } },
};
export function kidTeam(who, badges, xmas) {
  const L = clamp(5 + Math.round(badges * 1.8), 4, 40);
  if (who === 'jesse') return [{ species: 'coilmoth', level: L - 1 }, { species: xmas ? 'jinglehoof' : 'cindermole', level: L }, ...(badges >= 3 ? [{ species: 'splatypus', level: L + 1 }] : [])];
  return [{ species: xmas ? 'waddlefrost' : 'frostlop', level: L - 1 }, { species: 'mossybara', level: L }, ...(badges >= 3 ? [{ species: 'prismite', level: L + 1 }] : [])];
}
export function championQueue(xmas) {
  const C = leaderLevel(8) + 1;
  return [
    { species: 'coilmoth', level: C - 2, by: 'Jesse' }, { species: xmas ? 'jinglehoof' : 'cindermole', level: C - 1, by: 'Jesse' },
    { species: xmas ? 'waddlefrost' : 'frostlop', level: C - 1, by: 'Elea' }, { species: 'prismite', level: C, by: 'Elea' },
    { species: 'narwhisk', level: C, by: 'Tata' }, { species: 'hollowisp', level: C + 1, by: 'Tata' }, { species: 'shardstag', level: C + 3, by: 'Tata' },
  ];
}

// ---------------------------------------------------------------- Christmas Isle folk
export const XMAS_FOLK = {
  santa: { name: 'Santa', scale: 1.04,
    outfit: { skin: 0xf6d2b8, cheek: 0xff9a8a, hair: 0xffffff, beard: 0xffffff, mustache: 0xf4f4f4, style: 'santa', jacket: 0xc8202a, jacketD: 0xa81820, trim: 0xffffff, belt: 0x1a1a1a, pants: 0xc8202a, boot: 0x1a1a1a, scarf: 0xffffff, pin: 0xffd24a, pack: false },
    lines: { greet: 'Ho ho ho! Welcome to Christmas Isle! Come and see me every day — I always have a little something for good Rangers.', win: 'Ho ho! Splendid battling! Here is something extra from my sack.', after: 'My reindeer are resting up for the big night. Ho ho ho!', gift: 'Ho ho ho! Here is today\'s present. Merry Christmas!', given: 'I have already given you today\'s present — come back tomorrow!' } },
  elves: [
    { name: 'Tinsel', outfit: { hat: 0x2a9a4a, hatD: 0xc8202a, jacket: 0x2a9a4a, jacketD: 0x1e7a38, trim: 0xc8202a, pants: 0xd8202a, hair: 0xc8702a } },
    { name: 'Sprig', outfit: { hat: 0xc8202a, hatD: 0x2a9a4a, jacket: 0xc8202a, jacketD: 0xa81820, trim: 0xffffff, pants: 0x2a9a4a, hair: 0x2a1a14 } },
    { name: 'Nutmeg', outfit: { hat: 0x2a9a4a, hatD: 0xffd24a, jacket: 0x3a8a5a, jacketD: 0x2a6a44, trim: 0xffd24a, pants: 0xc8202a, hair: 0xf0d060 } },
  ],
  elfLines: { greet: 'We are building toys for the big night — but there is always time for a battle!', win: 'Jingle-jangle, you won! Take a toy from the workshop pile.', after: 'Back to work! These presents will not wrap themselves.' },
  goblin: { name: 'Frostnip', title: 'Snow Goblin', scale: 0.82,
    outfit: { skin: 0x9fd8ff, cheek: 0x7fb8e8, eye: 0x6a2aa8, hair: 0xf4faff, hairStyle: 'spiky', ears: 'pointy', style: 'none', jacket: 0x4a3a6a, jacketD: 0x3a2a5a, trim: 0x7fe0c8, pants: 0x2a2a3a, boot: 0x1a1a24, scarf: 0x7fe0c8, pin: 0x7fe0c8, pack: false },
    lines: { greet: 'Hee hee! A traveller on MY snowfield? Nobody passes without a battle!', win: 'Bah! Fine, fine — take my stash. But I will get you next snowfall!', after: 'Snowball ambush practice. Do not mind me… hee hee.' } },
};
const ELF_BASE = { skin: 0xf6d2b8, ears: 'pointy', style: 'elf', belt: 0x5a3a22, scarf: 0xffffff, pin: 0xffd24a, pack: false };
export const elfOutfit = (i) => Object.assign({}, ELF_BASE, XMAS_FOLK.elves[i].outfit);
export function folkTeam(kind, badges) {
  const L = clamp(leaderLevel(badges), 5, 40);
  if (kind === 'santa') return [{ species: 'giftling', level: L - 1 }, { species: 'waddlefrost', level: L }, { species: 'twinklefir', level: L }, { species: 'jinglehoof', level: L + 2 }];
  if (kind === 'goblin') return [{ species: 'waddlefrost', level: L }, { species: 'hollowisp', level: L + 1 }, { species: 'frostlop', level: L + 1 }, { species: 'jinglehoof', level: L + 3 }];
  return [{ species: 'giftling', level: clamp(L - 3, 3, 40) }, { species: 'waddlefrost', level: clamp(L - 2, 3, 40) }];
}
// ---------------------------------------------------------------- friends around the island (rematch once a day)
export const FRIENDS = {
  harry: { id: 500, name: 'Harry', scale: 0.8,
    outfit: { skin: 0xf2c8a0, hair: 0x6a4a2a, hairStyle: 'spiky', style: 'cap', hat: 0xd83a3a, hatD: 0xffffff, jacket: 0xd83a3a, jacketD: 0xa82828, pants: 0x2a4a8a, scarf: 0xffffff, pin: 0xffd24a, pack: true },
    roster: ['sparkit', 'cindermole', 'propellid', 'coilmoth'], reward: { orb: 5, swift_potion: 1, berry: 2 },
    lines: { greet: "Hey, I'm Harry! I'm the fastest trainer on the island. Race you to a battle!", win: "No way, you're super fast too! Here, take these.", after: "Come back tomorrow for a rematch! I'll be training all day." } },
  summer: { id: 501, name: 'Summer Rose', scale: 0.76,
    outfit: { skin: 0xf6d2b4, hair: 0xc8743a, hairStyle: 'long', style: 'sunhat', hat: 0xfff0c8, hatD: 0xff8ab8, jacket: 0xffd25a, jacketD: 0xf0a83a, pants: 0xff9ac8, scarf: 0xff8ab8, clip: 0xff6a9a, pin: 0xff8ab8, pack: false },
    roster: ['glimmerfly', 'capling', 'mossybara', 'prismite'], reward: { orb: 5, cure: 1, berry: 3 },
    lines: { greet: "Hi, I'm Summer Rose! My Voxlings love the blossom trees. Want to battle?", win: "You're amazing! Here, these are for your team.", after: 'Come back tomorrow, my Voxlings will want another battle!' } },
  josh: { id: 502, name: 'Josh', scale: 0.86,
    outfit: { skin: 0xe8b890, hair: 0x2a1a10, hairStyle: 'messy', style: 'goggles', hat: 0x3a3a42, hatD: 0x7ff6ff, jacket: 0xf08a2a, jacketD: 0xc06a1a, pants: 0x3a3a42, scarf: 0x5a5a62, pin: 0x7ff6ff, pack: true },
    roster: ['shardstag', 'mudsnout', 'frostlop', 'cindermole'], reward: { orb: 5, guard_potion: 1, iron: 2 },
    lines: { greet: "Yo! I'm Josh. I climbed this whole mountain with my Voxlings. Think you can beat us?", win: 'Solid battle! You earned these, climber.', after: 'I found glowing crystal caves inside the mountains. Bring a good pickaxe!' } },
  noah: { id: 503, name: 'Cousin Noah', label: 'Noah', scale: 0.8,
    outfit: { skin: 0xd8a070, hair: 0xd8a050, hairStyle: 'messy', style: 'bandana', hat: 0x2ab8b0, hatD: 0x1a8a88, jacket: 0x2ab8b0, jacketD: 0x1a8a88, pants: 0xe8d8a8, scarf: 0xffd24a, pin: 0xffffff, pack: false },
    roster: ['splatypus', 'narwhisk', 'propellid', 'mudsnout'], reward: { orb: 5, team_tonic: 1, berry: 2 },
    lines: { greet: "Hey {name}! It's me, your cousin Noah! Wanna battle my sea Voxlings, play hide and seek, or go on a treasure hunt?", win: "Whoa, what a splash, {name}! Here's some treasure I found on the beach.", after: "Good battle, {name}! Come and play hide and seek, or ask me for a treasure map!" } },
  smelly: { id: 504, name: 'Uncle Smelly Bum', scale: 1.04,
    outfit: { skin: 0xf0c098, cheek: 0xff9a8a, hair: 0x8a6a4a, hairStyle: 'messy', beard: 0x8a6a4a, mustache: 0x7a5a3a, style: 'sunhat', hat: 0x7a8a4a, hatD: 0x5a6a3a, jacket: 0x7a8a3a, jacketD: 0x5a6a2a, pants: 0x8a5a3a, boot: 0x3a2a1a, scarf: 0xd8c83a, belt: 0x4a3a2a, pin: 0x9ac83a, pack: false },
    roster: ['mudsnout', 'thornhog', 'capling', 'hollowisp'], reward: { orb: 6, star_snack: 1, berry: 2 },
    lines: { greet: "Oh, hello there! Don't mind the smell, I had extra beans for lunch! Fancy a battle?", win: 'Phew! You blew me away! Here, take these… and maybe hold your nose.', after: 'Tip from your uncle: Mudsnouts LOVE a bit of mud. And so do I!', toots: ['*Toot!* Oops… excuse me!', '*Parp!* That was a squeaky one!', "*Pfffft!* Don't worry, that's just my secret attack!", '*Toot toot!* Hee hee, sorry!'] } },
  // Uncle Ted and Auntie Harriet live at the camp (see family.js for Ted's Ring Dash and Harriet's baking)
  ted: { id: 505, name: 'Uncle Ted', label: 'Ted', scale: 1.05,
    outfit: { skin: 0xf0c098, cheek: 0xf4a088, hair: 0x5a4030, hairStyle: 'short', beard: 0x6a4a34, mustache: 0x5a3a26, style: 'cap', hat: 0x2a6ad8, hatD: 0xffffff, jacket: 0x2a6ad8, jacketD: 0x1a4aa8, pants: 0x2a2a3a, boot: 0xf4f4f4, scarf: 0xffffff, trim: 0xffffff, pin: 0xffd24a, pack: false },
    roster: ['propellid', 'sparkit', 'coilmoth', 'shardstag'], reward: { orb: 6, swift_potion: 1, energy_cell: 8 },
    lines: { greet: "Alright {name}! It's your Uncle Ted! Fancy a race through my rings? Or a battle, if you're feeling brave!", win: "What a battle, {name}! You're quicker than a rocket! Here you go.", after: "Good effort, {name}! Have a go at my Ring Dash: can you beat your best time?" } },
  harriet: { id: 506, name: 'Auntie Harriet', label: 'Harriet', scale: 0.98, noBattle: true,
    outfit: { skin: 0xf6d2b4, cheek: 0xff9a9a, hair: 0xb8743a, hairStyle: 'bun', style: 'none', jacket: 0xff8ab8, jacketD: 0xe0609a, pants: 0x7a5ad8, scarf: 0xfff0c8, apron: 0xffffff, pin: 0xff6a9a, clip: 0xffd24a, pack: false },
    roster: [], reward: {},
    lines: { greet: "Hello {name}, my darling! It's Auntie Harriet. Come and bake something yummy with me, or have a nice cup of tea!", win: 'Oh, well done!', after: 'The oven is always warm for you, {name}!' } },
};
export function friendTeam(key, badges) {
  const F = FRIENDS[key]; const L = clamp(6 + Math.round(badges * 2), 5, 44); const n = badges < 2 ? 2 : badges < 5 ? 3 : 4;
  return F.roster.slice(0, n).map((sp, i) => ({ species: sp, level: clamp(L - n + i + 1, 3, 50) }));
}
// ---------------------------------------------------------------- Lava Kingdom: Lord Magmaw and his Ember Knights
export const LAVA_FOLK = {
  magmaw: { name: 'Lord Magmaw', scale: 1,
    lines: { greet: 'So, a little hero climbs MY volcano? Ha! First you must defeat my three Ember Knights!', ready: 'You beat my knights?! Then face the molten might of LORD MAGMAW!', win: 'Impossible! My lava has gone all… lukewarm. Fine. You are the true Hero of the Lava Kingdom!', after: "I'm not grumpy, I'm just a bit hot-headed. Come back and visit, hero!" } },
  knights: [
    { name: 'Cinder', outfit: { skin: 0xe8b890, hair: 0x2a1a10, style: 'helmet', hat: 0x5a5a66, hatD: 0xff7a2a, jacket: 0x4a4a56, jacketD: 0x33333c, pants: 0x2a2a32, boot: 0x1a1a1e, cape: 0xd8401a, capeD: 0xffa030, belt: 0x2a2a32, pin: 0xffa030, scarf: 0xd8401a, pack: false }, roster: ['cinderbat', 'magmallow'] },
    { name: 'Flint', outfit: { skin: 0xc8946a, hair: 0x1a1a1a, style: 'helmet', hat: 0x6a6a74, hatD: 0xffc040, jacket: 0x55555f, jacketD: 0x3a3a44, pants: 0x2a2a32, boot: 0x1a1a1e, cape: 0xa82a12, capeD: 0xffc040, belt: 0x2a2a32, pin: 0xffc040, scarf: 0xa82a12, pack: false }, roster: ['obsidillo', 'cindermole'] },
    { name: 'Blaze', outfit: { skin: 0xf2c8a0, hair: 0x8a3a1a, hairStyle: 'long', style: 'helmet', hat: 0x5a4a5a, hatD: 0xff5a1a, jacket: 0x4a3e4a, jacketD: 0x352a35, pants: 0x2a2a32, boot: 0x1a1a1e, cape: 0xff6a1a, capeD: 0xffd040, belt: 0x2a2a32, pin: 0xffd040, scarf: 0xff6a1a, pack: false }, roster: ['scorchsnail', 'cinderbat', 'magmallow'] },
  ],
  knightLines: { greet: 'Halt! None shall reach Lord Magmaw without a battle!', win: 'You battle with real fire! Lord Magmaw will not be pleased.', after: 'Go on then. Lord Magmaw waits on his throne.' },
};
export function lavaTeam(kind, i, badges) {
  const L = clamp(leaderLevel(badges) + (kind === 'magmaw' ? 3 : 0), 8, 52);
  if (kind === 'magmaw') return [{ species: 'cinderbat', level: L - 2 }, { species: 'scorchsnail', level: L - 1 }, { species: 'obsidillo', level: L }, { species: 'magmallow', level: L + 2 }];
  return LAVA_FOLK.knights[i].roster.map((sp, k) => ({ species: sp, level: clamp(L - 3 + k, 5, 50) }));
}
// Lord Magmaw: a hulking rock golem with lava glowing through the cracks and a crown of obsidian shards
export function magmawBuilder(m) {
  const rock = [0x5a4e48, 0x4a403c, 0x6a5e56], lava = [0xff6a1a, 0xff9a2a, 0xffc040], ob = 0x231a2e, obL = 0x5a3a8a;
  const crack = (p) => p.paint((x, y, z) => { if (!p.surface(x, y, z)) return null; const c = Math.abs(Math.sin(x * 0.9 + y * 0.45) + Math.cos(z * 0.7 - y * 0.6)) < 0.11; return c ? [lava[(x + y + z + 30) % 3], 0.4] : rock[((x * 7 + y * 3 + z * 5) % 3 + 3) % 3]; });
  const legL = m.part('legL', { pivot: [-3, 9, 0] }), legR = m.part('legR', { pivot: [3, 9, 0] });
  legL.box(-6, 0, -2, -2, 8, 2, rock[0]); legR.box(1, 0, -2, 5, 8, 2, rock[0]); crack(legL); crack(legR);
  const torso = m.part('torso', { pivot: [0, 9, 0] });
  torso.ell(0, 16, 0, 7.2, 7.5, 4.8, rock[0]); crack(torso);
  for (let x = -3; x <= 2; x++) for (let y = 14; y <= 19; y++) { const d = Math.hypot(x + 0.5, y - 16.5); if (d < 2.8) { let z = 6; while (z > 0 && !torso.has(x, y, z)) z--; torso.set(x, y, z, d < 1.4 ? 0xffe080 : 0xff9a30, d < 1.4 ? 0.8 : 0.5); } }
  const head = m.part('head', { parent: 'torso', pivot: [0, 23, 0.5] });
  head.box(-3, 22, -2, 2, 27, 3, rock[2]); crack(head);
  head.box(-4, 26, -2, 3, 26, 4, rock[1]);
  for (const x of [-3, -2, 1, 2]) head.set(x, 25, 4, 0xfff2a0, 1).set(x, 24, 4, 0xffc040, 1);
  head.box(-2, 22, 4, 1, 22, 4, 0xff7a1a, 1); head.set(-3, 23, 4, rock[1]).set(2, 23, 4, rock[1]);
  for (const [x, z, h] of [[-3, 3, 3], [2, 3, 3], [-1, 3, 4], [0, 3, 4], [-3, -1, 3], [2, -1, 3], [-3, 1, 2], [2, 1, 2], [-1, -2, 3], [0, -2, 3]]) for (let k = 1; k <= h; k++) head.set(x, 27 + k, z, k === h ? (k > 3 ? 0xffc040 : obL) : ob, k === h ? 0.8 : 0.05);
  for (const s of [-1, 1]) {
    const arm = m.part(s < 0 ? 'armL' : 'armR', { parent: 'torso', pivot: [s * 8, 20, 0] });
    const X = (x) => (s < 0 ? x : -x - 1);
    for (let x = -11; x <= -8; x++) for (let y = 10; y <= 21; y++) for (let z = -2; z <= 1; z++) arm.set(X(x), y, z, rock[0]);
    for (let x = -12; x <= -7; x++) for (let y = 5; y <= 9; y++) for (let z = -3; z <= 2; z++) arm.set(X(x), y, z, rock[1]);
    crack(arm); for (const z of [-3, -1, 1]) arm.set(X(-12), 8, z, 0xffc040, 1);
    for (let x = -12; x <= -7; x++) for (let z = -2; z <= 1; z++) arm.set(X(x), 22, z, rock[2]);
  }
}
// ---------------------------------------------------------------- Runeheim: King Frostbeard, his Rune Wardens and the village folk
const VIKING = { boot: 0x3a2a1a, belt: 0x5a3a22, pack: false };
export const NORSE_FOLK = {
  frostbeard: { name: 'King Frostbeard',
    lines: { greet: 'HO HO! A tiny traveller in MY hall in the clouds? First you must beat my three Rune Wardens!', ready: 'All three Rune Wardens beaten? Ha! Then face the King of the Frost Giants!', win: 'Brrr-avo! What a battle! You are the true Hero of Runeheim. Take my Rune Medal!', after: 'Come back any time, hero. And mind the rainbow on the way down — it is a long way!' } },
  wardens: [
    { name: 'Astrid', outfit: Object.assign({}, VIKING, { skin: 0xf2d0b4, hair: 0xe8c070, hairStyle: 'braids', style: 'viking', hat: 0x9aa2ae, hatD: 0x6a727e, jacket: 0x3a6a9a, jacketD: 0x2a5078, pants: 0x5a4a3a, cape: 0xece6da, capeD: 0xc4baa8, scarf: 0xece6da, pin: 0x7ff6ff }), roster: ['pufflet', 'frostpup'] },
    { name: 'Leif', outfit: Object.assign({}, VIKING, { skin: 0xe8b890, hair: 0xb8642a, hairStyle: 'short', beard: 0xb8642a, style: 'viking', hat: 0x8a929e, hatD: 0xd8b040, jacket: 0x4f7a3a, jacketD: 0x3a5e2a, pants: 0x4a3a2a, cape: 0x8a6a4a, capeD: 0x6a4a2a, scarf: 0x8a6a4a, pin: 0xffd24a }), roster: ['trundle', 'runebug'] },
    { name: 'Solveig', outfit: Object.assign({}, VIKING, { skin: 0xf6d8c0, hair: 0xf2ead8, hairStyle: 'braids', style: 'none', jacket: 0x7a3a6a, jacketD: 0x5e2a52, pants: 0x3a3a4a, cape: 0x2a4a7a, capeD: 0xffd24a, scarf: 0xece6da, clip: 0x7ff6ff, pin: 0x7ff6ff }), roster: ['runebug', 'pufflet', 'frostpup'] },
  ],
  wardenLines: { greet: 'Halt, traveller! I am a Rune Warden of King Frostbeard. Nobody reaches his hall without beating us!', win: 'The runes have spoken — you are strong! Climb the World Tree and cross the rainbow to the King.', after: 'The way to King Frostbeard is up the World Tree and over the rainbow bridge.' },
  chief: { name: 'Chief Sigrun', scale: 1.04,
    outfit: Object.assign({}, VIKING, { skin: 0xf0c8a8, hair: 0xb8542a, hairStyle: 'braids', style: 'circlet', hat: 0xffd24a, jacket: 0x9a2a2a, jacketD: 0x7a1e1e, trim: 0xffd24a, pants: 0x4a3a2a, cape: 0xece6da, capeD: 0xc8c0b0, belt: 0xffd24a, scarf: 0xece6da, clip: 0xffd24a, pin: 0xffd24a }),
    lines: { greet: 'Welcome to Runeheim, traveller! Visit my hall every day — there is always a feast for friends.', gift: 'Eat up, friend! Here is today\'s feast from the village.', given: 'You have had today\'s feast already — come back tomorrow!', win: 'Ha! You battle like a true Viking. The village is proud of you!', after: 'The World Tree is as old as the island. They say a dragon sleeps in its crown.' } },
  kids: [
    { name: 'Ottar', scale: 0.72, outfit: Object.assign({}, VIKING, { skin: 0xf6d2b4, hair: 0xf0d070, hairStyle: 'messy', style: 'none', jacket: 0x4f8a3a, jacketD: 0x3a6a2a, pants: 0x5a4a3a, scarf: 0xe8d8b0, pin: 0x9ae86a }) },
    { name: 'Runa', scale: 0.66, outfit: Object.assign({}, VIKING, { skin: 0xf2c8a8, hair: 0x6a3a1e, hairStyle: 'braids', style: 'none', jacket: 0xc83a3a, jacketD: 0xa02a2a, pants: 0x3a4a6a, scarf: 0xffe0a0, clip: 0x7ff6ff, pin: 0xff9ad0 }) },
  ],
  kidLines: { greet: 'Do you want to see my Voxlings? They are the toughest in the whole village!', win: 'Wow! You battle like a real Viking! Here, take these.', after: 'Have you climbed the World Tree? You can see the whole island from the top!' },
};
// ---------------------------------------------------------------- the gods of Olympus (original designs, from public-domain Greek myth)
const GREEK = { skin: 0xf0c8a8, boot: 0xc89a5a, pants: 0xf2eee4, scarf: 0xffd24a, pin: 0xffd24a };
export const GODS = {
  hermes: { id: 720, name: 'Hermes', title: 'Hermes, Messenger of Olympus', gift: 'winged_sandals', scale: 1.0, roster: ['propellid', 'pufflet', 'sparkit', 'glimmerfly'],
    outfit: Object.assign({}, GREEK, { hair: 0xc88a3a, hairStyle: 'messy', style: 'winged', hat: 0xd8b060, hatD: 0xb08a3a, jacket: 0x3ab8a8, jacketD: 0x2a8a80, pants: 0xe8dcc0, cape: 0xff9a3a, capeD: 0xffd24a, pack: true }),
    lines: { greet: 'Hello, speedy one! I am Hermes, messenger of Olympus. Can your Voxlings keep up with mine?', win: 'Ha! Faster than the wind! Take my Winged Sandals: you will run and jump like me.', after: 'Have you tried the sandals? Run, jump, zoom!' } },
  athena: { id: 721, name: 'Athena', title: 'Athena, the Wise', gift: 'owl_charm', scale: 1.05, roster: ['prismite', 'runebug', 'shardstag', 'hollowisp'],
    outfit: Object.assign({}, GREEK, { skin: 0xf2d0b4, hair: 0x3a2a1e, hairStyle: 'braids', clip: 0xffd24a, style: 'greek', hat: 0xc8903a, hatD: 0xa8702a, plume: 0x2a5ad8, jacket: 0xd8dce8, jacketD: 0x9aa4bc, cape: 0x2a5ad8, capeD: 0xffd24a, belt: 0xc8903a }),
    lines: { greet: 'I am Athena. Wise trainers win with clever moves, not just strong ones. Show me your wisdom!', win: 'Wisely battled! This Owl Charm will help your Capture Orbs catch Voxlings.', after: 'Sneak up quietly, and the Owl Charm does the rest.' } },
  poseidon: { id: 722, name: 'Poseidon', title: 'Poseidon, King of the Seas', gift: 'trident', scale: 1.2, roster: ['splatypus', 'narwhisk', 'pufflet', 'frostlop'],
    outfit: Object.assign({}, GREEK, { skin: 0xd8b090, hair: 0x2a8a8a, beard: 0x2a8a8a, hairStyle: 'long', style: 'seacrown', hat: 0xffd24a, gem: 0x7ffff0, jacket: 0x1e7a98, jacketD: 0x16607a, pants: 0x1e5a78, cape: 0x3ac8c8, capeD: 0xffffff, belt: 0xffd24a }),
    lines: { greet: 'HO HO! I am Poseidon, king of the seas! Shall we make some waves?', win: 'You are as mighty as the ocean! My Trident is yours.', after: 'Swing that Trident about! It hits with the power of the sea.' } },
  zeus: { id: 723, name: 'Zeus', title: 'Zeus, King of Olympus', gift: 'thunderbolt', scale: 1.32, roster: ['coilmoth', 'sparkit', 'propellid', 'shardstag', 'prismite'],
    outfit: Object.assign({}, GREEK, { skin: 0xf0c8a8, hair: 0xf4f4f4, beard: 0xf4f4f4, hairStyle: 'long', style: 'laurel', hat: 0xffd24a, jacket: 0xf8f6f0, jacketD: 0xe8e2d4, trim: 0xffd24a, pants: 0xf0ece0, cape: 0x3a5ac8, capeD: 0xffd24a, pin: 0x9ad8ff }),
    lines: { locked: 'I am Zeus, king of Olympus! Beat Hermes, Athena and Poseidon first, then come back and face me.', ready: 'So, you have beaten the others! Now face the king of Olympus!', greet: 'So, you have beaten the others! Now face the king of Olympus!', win: 'By my beard! You are a true hero. Take my Thunderbolt, and this Laurel Crown!', after: 'Point the Thunderbolt anywhere and click. KA-BOOM!' } },
};
export function godTeam(key, badges) {
  const G = GODS[key]; const L = clamp(leaderLevel(badges) + (key === 'zeus' ? 6 : 2), 10, 56);
  return G.roster.map((sp, k) => ({ species: sp, level: clamp(L - G.roster.length + 1 + k, 8, 58) }));
}
export function norseTeam(kind, i, badges) {
  const L = clamp(leaderLevel(badges) + (kind === 'frostbeard' ? 3 : 0), 8, 52);
  if (kind === 'frostbeard') return [{ species: 'runebug', level: L - 2 }, { species: 'pufflet', level: L - 1 }, { species: 'trundle', level: L }, { species: 'glaciwhisk', level: L + 1 }, { species: 'frostpup', level: L + 2 }];
  if (kind === 'chief') return [{ species: 'trundle', level: L - 2 }, { species: 'pufflet', level: L - 1 }, { species: 'jinglehoof', level: L }];
  if (kind === 'kid') return [{ species: i ? 'pufflet' : 'frostpup', level: clamp(L - 5, 3, 40) }, { species: i ? 'trundle' : 'runebug', level: clamp(L - 4, 3, 40) }];
  return NORSE_FOLK.wardens[i].roster.map((sp, k) => ({ species: sp, level: clamp(L - 3 + k, 5, 50) }));
}
// King Frostbeard: a jolly frost giant with icy blue skin, a huge snowy beard hung with icicles, a fur cloak and a crown of ice
export function frostbeardBuilder(m) {
  const M = (x, s) => (s < 0 ? x : -x - 1);
  const skin = 0x9cc6de, skinD = 0x7aa6c4, beard = [0xf6fbff, 0xe2f2ff, 0xcce8fa], ice = 0x9ff0ff, tunic = 0x2a4a8a, tunicD = 0x1e3666, fur = [0x8a6a4a, 0x7a5a3a, 0xa0805a], gold = 0xffd24a, boot = 0x4a3426, trou = 0x46566e;
  const legL = m.part('legL', { pivot: [-3, 9, 0] }), legR = m.part('legR', { pivot: [3, 9, 0] });
  for (const [Lg, x0] of [[legL, -6], [legR, 1]]) { Lg.box(x0, 0, -2, x0 + 4, 9, 2, trou); Lg.box(x0, 0, -2, x0 + 4, 3, 3, boot); Lg.box(x0 - 1, 4, -3, x0 + 5, 5, 3, fur[2]); }
  const torso = m.part('torso', { pivot: [0, 9, 0] });
  torso.ell(0, 16, 0, 7.4, 7.6, 4.8, tunic);
  torso.paint((x, y, z) => { if (!torso.surface(x, y, z)) return null; if (y >= 21 || z <= -3) return fur[((x * 3 + y * 5 + z * 7) % 3 + 3) % 3]; if (y === 11 || y === 12) return Math.abs(x + 0.5) < 2 && z > 2 ? gold : 0x5a3a22; if (Math.abs(x + 0.5) < 1 && z > 2) return tunicD; return null; });
  torso.set(-1, 12, 5, 0xfff2a0, 0.5).set(0, 12, 5, 0xfff2a0, 0.5);
  const head = m.part('head', { parent: 'torso', pivot: [0, 23, 0.5] });
  head.box(-4, 23, -3, 3, 30, 3, skin);
  head.box(-5, 25, -4, 4, 31, -3, beard[1]); head.box(-4, 31, -3, 3, 31, 2, beard[0]); head.box(-5, 26, -3, -5, 30, 1, beard[1]); head.box(4, 26, -3, 4, 30, 1, beard[1]);
  for (const sd of [-1, 1]) { bead(head, sd, [2.15, 27.5, 3.75], [0.16, 0, 0.98], 1.12, { iris: 0x4a9ae8, white: 0xffffff, wide: 0.42 }); head.set(M(-4, sd), 28, 4, beard[0]).set(M(-3, sd), 28, 4, beard[0]).set(M(-2, sd), 29, 4, beard[0]); head.set(M(-4, sd), 26, 4, 0xb8d8f0); }
  head.box(-1, 25, 4, 0, 26, 5, skinD); head.set(-1, 24, 6, skinD).set(0, 24, 6, skinD);
  // the beard: a great snowy waterfall with icicles at the tips
  head.box(-4, 19, 3, 3, 24, 5, beard[1]); head.box(-5, 20, 2, 4, 25, 3, beard[2]); head.box(-3, 16, 4, 2, 19, 6, beard[0]); head.box(-2, 14, 5, 1, 16, 6, beard[1]);
  head.box(-4, 24, 6, -1, 24, 6, beard[0]); head.box(0, 24, 6, 3, 24, 6, beard[0]); head.set(-1, 23, 6, 0x5a3a4a).set(0, 23, 6, 0x5a3a4a);
  for (const [x, y0, n] of [[-3, 16, 2], [-1, 13, 2], [0, 13, 3], [2, 16, 2], [-4, 19, 2], [3, 19, 2]]) for (let k = 1; k <= n; k++) head.set(x, y0 - k, 5, k === n ? 0xe0fbff : ice, 0.35);
  // a crown of ice spikes
  for (const [x, z, h] of [[-4, 3, 3], [3, 3, 3], [-2, 3, 4], [1, 3, 4], [-1, 3, 5], [0, 3, 5], [-4, -2, 3], [3, -2, 3], [-1, -3, 4], [0, -3, 3], [-4, 0, 2], [3, 0, 2]]) for (let k = 1; k <= h; k++) head.set(x, 31 + k, z, k === h ? 0xe8fdff : ice, k === h ? 0.9 : 0.45);
  head.box(-4, 32, -3, 3, 32, 3, gold);
  for (const s of [-1, 1]) {
    const arm = m.part(s < 0 ? 'armL' : 'armR', { parent: 'torso', pivot: [s * 8, 20, 0] }); const X = (x) => (s < 0 ? x : -x - 1);
    for (let x = -11; x <= -8; x++) for (let y = 11; y <= 21; y++) for (let z = -2; z <= 1; z++) arm.set(X(x), y, z, y >= 18 ? fur[(x + y + z + 30) % 3] : tunic);
    for (let x = -12; x <= -7; x++) for (let z = -3; z <= 2; z++) arm.set(X(x), 10, z, fur[2]);
    for (let x = -11; x <= -8; x++) for (let y = 5; y <= 9; y++) for (let z = -2; z <= 1; z++) arm.set(X(x), y, z, y === 9 ? skinD : skin);
  }
}
// ---------------------------------------------------------------- Sunsand Egypt: the Queen, the village children, the explorer and the gods
// (original characters and designs; the gods come from public-domain Egyptian myth)
const KEMET = { skin: 0xc8946a, boot: 0xc89a5a, pants: 0xf4f0e6, belt: 0xffd24a, pack: false, collar: true, armband: 0xffd24a };
export const EGYPT_FOLK = {
  queen: { name: 'Queen Nefera', scale: 1.04,
    outfit: Object.assign({}, KEMET, { skin: 0xc89070, hair: 0x14101a, hairStyle: 'wig', style: 'diadem', hat: 0xffd24a, gem: 0x3ad8c8, jacket: 0xf6f2e8, jacketD: 0xe0d8c4, shirt: 0xf6f2e8, iris: 0x3a2a1a, cheek: 0xd8806a }),
    lines: { greet: 'Welcome to Sunsand, traveller! Come and see me every day. There is always a basket of treats for a friend of the village.', gift: 'Here is today\'s basket from the palace kitchens. Enjoy!', given: 'You have had today\'s basket already. Come back tomorrow!', win: 'What a battle! You fight like a true champion of the Nile.', after: 'They say the Pharaoh\'s Sun Staff still lies deep under the Great Pyramid, guarded by mummies…' } },
  kids: [
    { name: 'Tutu', scale: 0.72, outfit: Object.assign({}, KEMET, { skin: 0xc8946a, hair: 0x1a1414, hairStyle: 'short', style: 'none', jacket: 0xf4f0e6, jacketD: 0xe0d8c4, shirt: 0xf4f0e6, armband: null, collar: true }) },
    { name: 'Nefi', scale: 0.66, outfit: Object.assign({}, KEMET, { skin: 0xd8a47a, hair: 0x1a1414, hairStyle: 'wig', style: 'none', jacket: 0x3ad8c8, jacketD: 0x2ab8a8, shirt: 0xf4f0e6, armband: null, clip: 0xffd24a }) },
  ],
  kidLines: { greet: 'Want to see my Voxlings? We found them by the river!', win: 'Wow, you are good! Here, take these.', after: 'Have you met the Sphinx? It asks the trickiest riddles!' },
  explorer: { name: 'Professor Amira', scale: 1.0,
    outfit: { skin: 0xd8a47a, hair: 0x3a2418, hairStyle: 'bun', style: 'explorer', hat: 0xe8d8a8, hatD: 0xa88a5a, jacket: 0xc8a870, jacketD: 0x9a7a48, pants: 0x6a5a40, boot: 0x5a3a22, scarf: 0xd8402a, pin: 0xffd24a, pack: true, belt: 0x5a3a22 },
    lines: { greet: 'Hello! I\'m Professor Amira, explorer. Inside this pyramid five mummy guards protect a sealed door. Beat them all and the seal will crumble! Fancy a battle first?', win: 'Brilliant! You\'re ready for the pyramid. Mummies hate sunlight and swords!', after: 'The Hall of Guards is straight ahead. Beat all five mummies and the golden seal will open the way down.' } },
};
export const EGODS = {
  anubis: { id: 760, name: 'Anubis', title: 'Anubis, Guardian of Tombs', gift: 'ankh', scale: 1.12, roster: ['cobrette', 'hollowisp', 'scarabix', 'cobraja'],
    outfit: Object.assign({}, KEMET, { beast: 'jackal', skin: 0x8a5a3a, jacket: 0x8a5a3a, jacketD: 0x7a4a2e, shirt: 0x8a5a3a, pants: 0xf4f0e6 }),
    lines: { greet: 'I am Anubis, guardian of the old tombs. Only the brave may pass. Show me your courage!', win: 'Your heart is brave and true. Take my Ankh of Life: your hearts will heal all by themselves.', after: 'Keep the Ankh in your bag, little hero, and your hearts will never stay empty for long.' } },
  bastet: { id: 761, name: 'Bastet', title: 'Bastet, Protector of Homes', gift: 'cat_charm', scale: 1.05, roster: ['fennix', 'glimmerfly', 'fennaflare', 'sparkit'],
    outfit: Object.assign({}, KEMET, { beast: 'cat', skin: 0xb07a52, jacket: 0x1e8a7a, jacketD: 0x16685c, shirt: 0x1e8a7a, pants: 0x1e8a7a, trim: 0xffd24a }),
    lines: { greet: 'Purr… I am Bastet, and I look after every home and every cat on this island. Shall we play a game of battles?', win: 'Purr-fect! Take my Nine Lives Charm. Once a day it will catch you when you fall.', after: 'Cats always land on their feet. With my charm, so will you!' } },
  thoth: { id: 762, name: 'Thoth', title: 'Thoth, Keeper of Wisdom', gift: 'thoth_scroll', scale: 1.1, roster: ['ibisu', 'prismite', 'sunscarab', 'propellid'],
    outfit: Object.assign({}, KEMET, { beast: 'ibis', skin: 0xa8784e, jacket: 0xf4f0e6, jacketD: 0xe0d8c4, shirt: 0xf4f0e6, pants: 0x2a5ad8 }),
    lines: { greet: 'I am Thoth, who wrote down everything there is to know. Let us see what your Voxlings have learned!', win: 'Well done! Take my Scroll of Thoth: your Voxlings will learn much faster now.', after: 'Every battle is a lesson. With my scroll, your Voxlings learn half as much again!' } },
  ra: { id: 763, name: 'Ra', title: 'Ra, Lord of the Sun', gift: 'sun_disc', scale: 1.34, roster: ['ibisu', 'cobraja', 'crocolossus', 'sunscarab', 'fennaflare'],
    outfit: Object.assign({}, KEMET, { beast: 'falcon', skin: 0xc08a5a, jacket: 0xf8f4ea, jacketD: 0xe8e0cc, shirt: 0xf8f4ea, pants: 0xf4f0e6, trim: 0xffd24a, cape: 0xd8401a, capeD: 0xffd24a }),
    lines: { locked: 'I am Ra, Lord of the Sun! Beat Anubis, Bastet and Thoth first, then come and face me.', ready: 'So, you have beaten the others! Now face the light of the sun itself!', greet: 'So, you have beaten the others! Now face the light of the sun itself!', win: 'Dazzling! You are the true Hero of Sunsand. Take my Sun Disc, and wear this Pharaoh\'s Crown with pride!', after: 'Hold up the Sun Disc at night and I will bring the morning for you.' } },
};
export function egodTeam(key, badges) {
  const G = EGODS[key]; const L = clamp(leaderLevel(badges) + (key === 'ra' ? 6 : 2), 10, 56);
  return G.roster.map((sp, k) => ({ species: sp, level: clamp(L - G.roster.length + 1 + k, 8, 58) }));
}
export function egyptTeam(kind, i, badges) {
  const L = clamp(leaderLevel(badges), 6, 50);
  if (kind === 'queen') return [{ species: 'hippuddle', level: L - 2 }, { species: 'ibisu', level: L - 1 }, { species: 'snappadile', level: L }];
  if (kind === 'explorer') return [{ species: 'scarabix', level: clamp(L - 3, 4, 40) }, { species: 'fennix', level: clamp(L - 2, 4, 40) }, { species: 'cobrette', level: clamp(L - 1, 4, 40) }];
  return [{ species: i ? 'scarabix' : 'snappadile', level: clamp(L - 5, 3, 40) }, { species: i ? 'ibisu' : 'fennix', level: clamp(L - 4, 3, 40) }];
}
// the Coral Bay Beach Club on Sunsand's coast
export const BEACH_FOLK = {
  captain: { id: 780, name: 'Captain Marina', scale: 1.02,
    outfit: { skin: 0xe8b48c, hair: 0x9a4a24, hairStyle: 'long', style: 'captain', hat: 0xf8f8fa, hatD: 0x1c1c26, jacket: 0x1e2e5a, jacketD: 0x16224a, shirt: 0xf4f4f6, pants: 0xf4f4f6, boot: 0x3a2a1c, scarf: 0xd8402a, pin: 0xffd24a, trim: 0xffd24a, pack: false, iris: 0x2a7ab8, cheek: 0xf0a090 },
    lines: {
      greet: 'Ahoy there! Welcome to the Coral Bay Beach Club! Borrow a speed boat or a jet ski from the dock, cast a line off the end, and keep an eye out for dolphins!',
      win: 'Shiver me timbers, you sail a fine battle! Take these, little captain.',
      after: 'Fair winds! Come back and fish with me any time. The big ones bite at night.',
      rod: 'You haven\'t got a fishing rod? Here, take my spare one! Aim at the water and click to cast. When the float dips under, click again quick!',
      challenge: 'Here\'s my daily challenge: catch 3 fish today and come back for a prize!',
      prize: 'Three fish! What a catch! Here\'s your prize, captain.',
      done: 'You already won today\'s fishing challenge. Come back tomorrow for a new one!',
    } },
};
export function beachTeam(badges) {
  const L = clamp(leaderLevel(badges) + 1, 7, 52);
  return [{ species: 'finnick', level: L - 3 }, { species: 'puffbub', level: L - 2 }, { species: 'jellybell', level: L - 1 }, { species: 'rayglide', level: L }];
}
export const QUEEN_GIFTS = [[['dates', 3], ['berry', 3]], [['dates', 2], ['health_potion', 1], ['orb', 2]], [['golden_scarab', 1], ['dates', 2]], [['dates', 2], ['tonic', 1], ['lapis', 1]], [['dates', 2], ['prism', 1], ['berry', 2]]];
export const queenGiftFor = (day, seed) => QUEEN_GIFTS[Math.abs((day * 3 + (seed | 0)) % QUEEN_GIFTS.length)];
export const SANTA_GIFTS = [[['orb', 4], ['berry', 3]], [['prism', 1], ['tonic', 1]], [['orb', 3], ['revive', 1]], [['lure', 1], ['berry', 4]], [['prism', 1], ['orb', 2], ['sunstone', 1]]];
export { GYM_ORDER };
export const giftFor = (day, seed) => SANTA_GIFTS[Math.abs((day * 7 + (seed | 0)) % SANTA_GIFTS.length)];
export const FEASTS = [[['honey_cake', 2], ['berry', 3]], [['honey_cake', 1], ['health_potion', 1], ['orb', 2]], [['golden_apple', 1], ['berry', 2]], [['honey_cake', 2], ['tonic', 1]], [['honey_cake', 1], ['prism', 1], ['berry', 2]]];
export const feastFor = (day, seed) => FEASTS[Math.abs((day * 5 + (seed | 0)) % FEASTS.length)];
export const rngFor = (s) => mulberry32(s >>> 0);

// ---------------------------------------------------------------- Dino Island
export const DINO_FOLK = {
  digby: { id: 790, name: 'Dr. Digby', scale: 1.0,
    outfit: { skin: 0xe8b48c, hair: 0xd8d4c8, hairStyle: 'short', beard: 0xd8d4c8, iris: 0x4a6a8a, style: 'explorer', hat: 0xd8c08a, hatD: 0x8a6a3a, jacket: 0xb8a070, jacketD: 0x8a7448, pants: 0x6a5a40, boot: 0x5a3a22, scarf: 0x3a8a5a, pin: 0xffb43a, pack: true, belt: 0x5a3a22 },
    lines: {
      greet: 'Hello there! I\'m Dr. Digby, and I dig up dinosaur bones. The stripy Fossil Rocks in the red cliffs are full of them. Fancy a battle with my dinos first?',
      win: 'Jumping jurassics, what a battle! Here, take these for your adventure.',
      after: 'Mine the stripy Fossil Rocks in the red cliffs and bring the fossils to me!',
    } },
  granny: { id: 791, name: 'Granny Tundra', scale: 0.92,
    outfit: { skin: 0xf0c8a8, hair: 0xeeeef4, hairStyle: 'bun', iris: 0x5a7aa8, style: 'beanie', hat: 0xd83a3a, hatD: 0xffffff, jacket: 0x3a6ab8, jacketD: 0x2a4a88, pants: 0x6a5a4a, boot: 0x6a4a2a, scarf: 0xffd24a, pin: 0x9ad8ff, pack: false },
    lines: {
      greet: 'Brrr, hello dearie! Welcome to the igloo village. I\'ve looked after the mammoths up here for years and years. Shall we have a little battle to warm up?',
      win: 'Oh my, you have a real way with Voxlings! Take these, they\'ll keep you cosy.',
      after: 'Come and see me every day for a mug of hot cocoa!',
    } },
};
export function dinoTeam(kind, badges) {
  const L = clamp(leaderLevel(badges), 6, 50);
  if (kind === 'digby') return [{ species: 'trikeet', level: L - 2 }, { species: 'pterowing', level: L - 1 }, { species: 'ankylock', level: L }];
  return [{ species: 'mammoss', level: L - 2 }, { species: 'sabrekit', level: L - 1 }, { species: 'cavebruin', level: L }];
}
