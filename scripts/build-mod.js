// Puts the Skyrim mod together in dist-mod/, ready for a mod manager: npm run build:mod -- <path to Saveborn.dll>
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';
const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'dist-mod'), view = path.join(out, 'PrismaUI/views/Saveborn'), skse = path.join(out, 'SKSE/Plugins'), dll = process.argv[2];
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(view, { recursive: true }); fs.mkdirSync(skse, { recursive: true });
// one plain script, because pages opened from a file can't load modules. Prisma UI's browser is as old as Safari 16.4
buildSync({ entryPoints: ['app.js', 'app.css'].map(f => path.join(root, 'mod/view', f)), outdir: view, bundle: true, minify: true, format: 'iife', target: 'safari16.4', loader: { '.woff2': 'file' }, assetNames: '[name]' });
fs.copyFileSync(path.join(root, 'mod/view/index.html'), path.join(view, 'index.html')); fs.copyFileSync(path.join(root, 'mod/Saveborn.ini'), path.join(skse, 'Saveborn.ini'));
if (dll) fs.copyFileSync(dll, path.join(skse, 'Saveborn.dll')); else console.log('No Saveborn.dll given, so this is only the page.');
console.log('Built ' + out);
