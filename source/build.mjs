import * as esbuild from 'esbuild';
import fs from 'fs';
const r = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('web/index.template.html', 'utf8').replace('/*__BUNDLE__*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
for (const f of fs.existsSync('web/static') ? fs.readdirSync('web/static') : []) fs.copyFileSync('web/static/' + f, 'dist/' + f);
console.log('built', (html.length / 1024).toFixed(0) + ' KB');
