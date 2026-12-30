// Is an island the same again after you have built and dug on it and come back, and is it the same for a friend who joins then?
// usage: node tools/again.mjs [themes] [seeds]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), out = path.join(here, 'out'), require = createRequire(path.join(root, 'source', 'package.json')), esbuild = require('esbuild'); fs.mkdirSync(out, { recursive: true });
const themes = (process.argv[2] || 'classic,xmas,lava,norse,egypt,dino,dracula').split(','), seeds = (process.argv[3] || '12345,77').split(',').map(Number), f = path.join(out, 'again.bundle.mjs');
await esbuild.build({ stdin: { contents: "export * from './src/world.js'; export * from './src/blocks.js';", resolveDir: path.join(root, 'source') }, bundle: true, format: 'esm', platform: 'node', outfile: f, logLevel: 'error', define: { __GAME_VERSION__: '"test"' } }); const M = await import(pathToFileURL(f).href + '?' + Date.now());
const H = 96, D = 384, W = 384; let bad = 0; const mk = async (s, t) => { const w = new M.World(s, t); await w.generate(() => {}); return w; }, copy = (v) => JSON.parse(JSON.stringify(v)); let r = 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
for (const t of themes) for (const s of seeds) for (const built of [false, true]) {
  // built: somebody had already built here before the newest places came to the island
  const a = await mk(s, t); r = s + 7; const first = []; if (built) for (let k = 0; k < 60; k++) { const x = 20 + Math.floor(rnd() * (W - 40)), z = 20 + Math.floor(rnd() * (D - 40)), g = a.groundAt(x, z); if (g < 30 || g > 85) continue; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) for (let y = 1; y < 5; y++) first.push(((x + i) * D + z + j) * H + g + y, y === 4 || !i || !j ? M.B.PLANKS : M.B.AIR); }
  a.setupExtras(null, first.length ? first : null); if (first.length) a.applyEdits(first); const plain = a.data.slice();
  // now somebody plays: holes, walls, picked flowers
  for (let k = 0; k < 700; k++) { const x = 20 + Math.floor(rnd() * (W - 40)), z = 20 + Math.floor(rnd() * (D - 40)), g = a.groundAt(x, z); if (g < 3 || g > 88) continue; const q = k % 3; if (q === 0) for (let y = g; y > g - 3; y--) a.setBlock(x, y, z, M.B.AIR); else if (q === 1) for (let y = g + 1; y < g + 4; y++) a.setBlock(x, y, z, M.B.PLANKS); else if (a.get(x, g + 1, z) !== M.B.AIR) a.setBlock(x, g + 1, z, M.B.AIR); }
  const ed = a.serializeEdits(), b = await mk(s, t); b.setupExtras(copy(a.extras), copy(ed)); b.applyEdits(ed); let n = 0, m = 0, at = null; for (let i = 0; i < a.data.length; i++) { if (a.data[i] !== b.data[i]) { n++; if (!at) { const y = i % H, c = (i - y) / H; at = [Math.floor(c / D), y, c % D]; } } if (a.data[i] !== plain[i]) m++; }
  if (n) bad++; console.log(n ? 'DIFF' : 'ok  ', t, s, built ? 'an old island with houses' : 'a new island', `${m} blocks changed by hand`, n ? `${n} blocks differ, first at ${at}` : '', JSON.stringify(a.extras).length + ' bytes of notes');
}
console.log(bad ? `${bad} DIFFERENT` : 'ALL THE SAME'); process.exit(bad ? 1 : 0);
