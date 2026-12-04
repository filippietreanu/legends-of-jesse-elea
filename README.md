# Legends of Jesse & Elea

**Play it here: https://filippietreanu.github.io/legends-of-jesse-elea/**

An original voxel creature-catching adventure that runs in the browser on phones, tablets and computers.

- Explore a new island every adventure. Choose **Wild Isles**, the holiday **Christmas Isle** or the volcanic **Lava Kingdom**.
- Catch Voxlings, train your team, mine and craft tools and orbs.
- Win all **8 Gym Badges**, then battle **Champion Tata** with **Jesse** and **Elea** at the Grand Arena near camp.
- On Christmas Isle you'll find Santa's workshop, elves, a reindeer herd, penguins and Frostnip the snow goblin.
- In the **Lava Kingdom**, storm Lord Magmaw's fortress at the foot of the volcano: beat his three Ember Knights, then Magmaw himself, to become Hero of the Lava Kingdom and meet a legendary firebird.
- **48 Voxlings** to collect. They **evolve** into bigger forms, each has its own special ability, and they learn new attacks as they level up.
- **Potions** to find: glowing lost potions lie around the island, and every gym has a Supply Shrine with free Capture Orbs once a day.
- **More to mine and build:** copper, iron, rubies, verdite, hidden amethyst caves, marble and granite. Craft stone bricks, pillars, stained glass, lamps, cloth in ten colours and Bounce Pads.
- **Friends** to battle every day: Harry, Summer Rose, Josh, Noah and Uncle Smelly Bum. **Hera** the dog follows you around and sometimes digs up treasure.
- **Hera's magic collar:** she digs up runes (fire, frost, storm, heal, swift, treasure, light, shield, calm). Put up to three on her collar, and switch her between Follow, Attack and Stay. On Attack she fights night monsters and helps in battles.
- **Maisie and Dora**, two friendly brown cats, live near camp. Drink a **Cat Summon Potion** and they come running to help you beat strong Voxlings.
- **Tata** at the Grand Arena gives advice, runs a shop (buy with coins), buys your spare blocks and gems, swaps items and trains your Voxlings.
- **Night monsters** (Gloomlets, Grumblestones, Snow Grumps and Cinder Imps) come out after dark. Craft swords, a Laser Blaster, a Freeze Ray, a Flame Thrower and a Rocket Launcher. Weapons never hurt Voxlings: a hit only makes them dizzy, which makes them easier to catch. Monsters can be switched off in Settings.
- **Hearts and Health Potions**, **TNT**, **fireworks**, **daily quests** and **coins**.
- **Vehicles:** a Hover Kart that floats over land, water and lava, a Helicopter with a gun and rockets, and a Sky Plane that drops bombs.
- **Play together:** open the pause menu and choose **Play together** to get a link (or a 5-letter code) for up to three friends. They open it and appear next to you on your island: you see each other, build and blow things up together, fight night monsters together and send quick messages. Everyone keeps their own Voxlings, bag, pets and coins. It connects the devices directly (PeerJS's free service only introduces them), so both games need to be open at the same time.

## Controls

**Phone / tablet:** play in landscape.
- Left thumb moves; push the stick to the edge to sprint.
- Right thumb looks around.
- The big button throws, uses, places, swings or fires the item you're holding. Mine, Jump and Sneak have their own buttons (Up, Down and Rocket in the helicopter, Bomb in the plane).
- Tap Hera's face in the corner to switch her between Follow, Attack and Stay.
- Tap a hotbar slot to select it. Tap the ⚔ / ✋ chips to battle or talk.

Tip: use **Add to Home Screen** to play full-screen.

**Computer:**
- WASD to move, the mouse to look.
- Space to jump, Shift to sprint, C to sneak.
- Right-click throws or places, and holding the left button mines.
- F battles, E talks, rides a vehicle or lights TNT, G packs up a vehicle, H switches Hera between Follow, Attack and Stay.
- Left-click swings a sword or fires; in the helicopter left-click fires the gun and right-click fires rockets; in the plane click drops a bomb.
- Tab opens the bag, J the journal and M the map. T sends a quick message when playing together.
- V switches the camera and F3 shows the frame rate.

## Building from source

```
cd source
npm install
npm run build
```

The build writes `dist/index.html`, a single self-contained file, along with the icons and manifest. The game uses three.js, PeerJS and esbuild.
