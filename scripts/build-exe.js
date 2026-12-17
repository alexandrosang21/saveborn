// Packs the app and Node itself into dist/QuestTracker.exe (Node single executable application).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), at = f => path.join(dist, f);
fs.rmSync(dist, { recursive: true, force: true }); fs.mkdirSync(dist);
require('esbuild').buildSync({ entryPoints: [path.join(root, 'src/server.js')], bundle: true, platform: 'node', target: 'node22', outfile: at('app.js') });
fs.writeFileSync(at('sea.json'), JSON.stringify({ main: at('app.js'), output: at('app.blob'), disableExperimentalSEAWarning: true, assets: { 'index.html': path.join(root, 'src/index.html') } }));
execFileSync(process.execPath, ['--experimental-sea-config', at('sea.json')], { stdio: 'inherit' });
const exe = at(process.platform === 'win32' ? 'QuestTracker.exe' : 'QuestTracker'); fs.copyFileSync(process.execPath, exe);
require('postject').inject(exe, 'NODE_SEA_BLOB', fs.readFileSync(at('app.blob')), { sentinelFuse: 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2' })
  .then(() => { for (const f of ['app.js', 'app.blob', 'sea.json']) fs.rmSync(at(f)); console.log('Built ' + exe); }, e => { console.error(e); process.exit(1); });
