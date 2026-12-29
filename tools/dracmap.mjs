// A map of Transylvania seen from above: node tools/dracmap.mjs [seed] → tools/out/dracmap.ppm (heights only, while planning)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), out = path.join(here, 'out'); const require = createRequire(path.join(root, 'source', 'package.json')); const esbuild = require('esbuild');
const f = path.join(out, 'drac_land.mjs'); await esbuild.build({ stdin: { contents: `export * from './src/drac/land.js'; export * from './src/drac/plan.js';`, resolveDir: path.join(root, 'source') }, bundle: true, format: 'esm', platform: 'node', outfile: f, logLevel: 'error' }); const M = await import(pathToFileURL(f).href + '?' + Date.now());
const t0 = Date.now(), T = M.heights(Number(process.argv[2] || 12345)); console.log('ms', Date.now() - t0); const W = 384, D = 384, S = 3, px = Buffer.alloc(W * S * D * S * 3); const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), H = (x, z) => T.h[Math.max(0, Math.min(W - 1, x)) * D + Math.max(0, Math.min(D - 1, z))];
let top = 0, low = 99; for (const v of T.h) { top = Math.max(top, v); low = Math.min(low, v); } console.log('heights', low.toFixed(1), top.toFixed(1));
for (let X = 0; X < W * S; X++) for (let Z = 0; Z < D * S; Z++) {
  const x = Math.floor(X / S), z = Math.floor(Z / S), i = x * D + z, h = Math.floor(T.h[i]); let c; const lake = Math.hypot((x - M.LAKE.x) / M.LAKE.rx, (z - M.LAKE.z) / M.LAKE.rz) < 1.12 && h < M.LAKE.y;
  if (lake) c = mix([90, 170, 210], [40, 100, 170], (M.LAKE.y - h) / 9); else if (h < 30) c = mix([80, 160, 205], [22, 62, 122], Math.min(1, (30 - h) / 14)); else if (T.coast[i] < 0.05 && h < 33) c = [226, 208, 150]; else if (T.road[i] <= 0) c = [196, 178, 140]; else if (h > 74) c = [240, 245, 252]; else if (T.rock[i] > 0.55) c = mix([128, 124, 118], [170, 168, 166], (h - 40) / 40); else c = mix([112, 170, 78], [70, 118, 72], Math.min(1, Math.max(0, (h - 38) / 26)));
  const sh = (Math.floor(H(x - 1, z)) - h) * -0.09 + (Math.floor(H(x, z - 1)) - h) * -0.09; const k = Math.max(0.45, Math.min(1.45, 1 + (h >= 30 && !lake ? sh : 0))); const o = (Z * W * S + X) * 3; for (let j = 0; j < 3; j++) px[o + j] = Math.max(0, Math.min(255, c[j] * k));
}
fs.writeFileSync(path.join(out, 'dracmap.ppm'), Buffer.concat([Buffer.from(`P6\n${W * S} ${D * S}\n255\n`), px]));
// what the train and roads meet
const prof = (P, name) => console.log(name, P.map((p) => `${p[2]}/${Math.round(H(Math.round(p[0]), Math.round(p[1])))}`).join(' ')); prof(M.TRAIN, 'train rail/ground');
