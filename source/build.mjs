import * as esbuild from 'esbuild';
import fs from 'fs';
import crypto from 'crypto';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none', define: { __GAME_VERSION__: JSON.stringify(JSON.parse(fs.readFileSync('package.json', 'utf8')).version) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// the style sheet goes into the page too, with the game's font inside it (Nunito, SIL Open Font Licence, see web/font/OFL.txt)
const font = (f) => `data:font/woff2;base64,${fs.readFileSync('web/font/' + f).toString('base64')}`;
const css = (await esbuild.transform(fs.readFileSync('web/style.css', 'utf8').replace('__FONT_LATIN__', font('nunito-latin.woff2')).replace('__FONT_ROMANIAN__', font('nunito-romanian.woff2')), { loader: 'css', minify: true, target: ['safari15', 'chrome100', 'firefox100'] })).code;
const html = fs.readFileSync('web/index.template.html', 'utf8').replace('/*__STYLE__*/', () => css).replace('/*__BUNDLE__*/', () => js);
// node build.mjs [folder]: 'dist' is what goes live; tests of work in progress can use another folder
const OUT = process.argv[2] || 'dist'; fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.rmSync(OUT + '/' + f, { recursive: true, force: true });
fs.writeFileSync(OUT + '/index.html', html);
const files = []; for (const f of fs.existsSync('web/static') ? fs.readdirSync('web/static').sort() : []) { fs.copyFileSync('web/static/' + f, OUT + '/' + f); files.push(f); }
// the service worker: its version changes whenever anything in the game changes
const hash = crypto.createHash('sha256').update(html); for (const f of files) hash.update(fs.readFileSync(OUT + '/' + f));
fs.writeFileSync(OUT + '/sw.js', fs.readFileSync('web/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(['./', ...files])));
console.log('built', (html.length / 1024).toFixed(0) + ' KB');
