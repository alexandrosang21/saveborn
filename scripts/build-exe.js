// Packs the app and Node itself into dist-exe/Saveborn.exe (Node single executable application).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildSync } from 'esbuild';
import { inject } from 'postject';
const root = path.join(import.meta.dirname, '..'), dist = path.join(root, 'dist-exe'), at = f => path.join(dist, f);
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist);
// import.meta.url is only used when running from source
buildSync({ entryPoints: [path.join(root, 'desktop/server.js')], bundle: true, format: 'cjs', logOverride: { 'empty-import-meta': 'silent' }, platform: 'node', target: 'node22', outfile: at('app.js') });
fs.writeFileSync(at('sea.json'), JSON.stringify({ main: at('app.js'), output: at('app.blob'), disableExperimentalSEAWarning: true, assets: Object.fromEntries(['desktop/index.html', 'desktop/page.js', 'shared/ui.js', 'shared/ui.css', 'shared/fonts/jost.woff2', 'public/favicon.svg'].map(f => [f, path.join(root, f)])) }));
execFileSync(process.execPath, ['--experimental-sea-config', at('sea.json')], { stdio: 'inherit' });
const exe = at(process.platform === 'win32' ? 'Saveborn.exe' : 'Saveborn'); fs.copyFileSync(process.execPath, exe);
inject(exe, 'NODE_SEA_BLOB', fs.readFileSync(at('app.blob')), { sentinelFuse: 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2' })
  .then(() => { for (const f of ['app.js', 'app.blob', 'sea.json']) fs.rmSync(at(f)); console.log('Built ' + exe); }, e => { console.error(e); process.exit(1); });
