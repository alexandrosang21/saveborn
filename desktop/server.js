// Local only: listens on 127.0.0.1 and never writes to the game, mods or saves.
import http from 'node:http';
import fs from 'node:fs';
import { exec } from 'node:child_process';
import * as B from './modlist.js';
import * as Cfg from './config.js';
import pkg from '../package.json' with { type: 'json' };
const { version, funding } = pkg;
const PORT = +process.env.PORT || 4317, url = `http://localhost:${PORT}`; let cache, scanning = false;
// the page's files sit inside the .exe, or in this repo when run from source
const sea = process.getBuiltinModule('node:sea'), FILES = { '/': ['desktop/index.html', 'text/html'], '/page.js': ['desktop/page.js', 'text/javascript'], '/ui.js': ['shared/ui.js', 'text/javascript'], '/ui.css': ['shared/ui.css', 'text/css'], '/fonts/jost.woff2': ['shared/fonts/jost.woff2', 'font/woff2'], '/favicon.svg': ['public/favicon.svg', 'image/svg+xml'] };
const asset = f => sea?.isSea() ? Buffer.from(sea.getAsset(f)) : fs.readFileSync(new URL('../' + f, import.meta.url));
const key = () => B.listSaves()[0]?.f;
function data() { const k = key(); if (!cache || cache.key !== k) { try { cache = B.build(); } catch (e) { if (!cache) throw e; } scan(); } return cache; }
async function scan() { if (scanning) return; scanning = true; try { if (await B.scanHistory(n => console.log(`  ...${n} saves read`))) cache = B.build(); } catch (e) { console.error('History scan:', e.message); } scanning = false; }
function ready() { if (B.using()) return true; const i = Cfg.current(); if (i) B.use(i); return !!i; }
const body = q => new Promise((ok, no) => { let s = ''; q.on('data', d => { s += d; if (s.length > 1e4) { no(Error('Request too large')); q.destroy(); } }).on('end', () => ok(s)).on('error', no); });
// Other websites must not be able to read the save or change settings through the visitor's browser
const hosts = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
const allowed = q => hosts.has(q.headers.host) && (!q.headers.origin || hosts.has(q.headers.origin.replace(/^http:\/\//, '')));
const server = http.createServer(async (q, r) => {
  const send = (c, t, b) => { r.writeHead(c, { 'Content-Type': t, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' }); r.end(b); }, json = (o, c = 200) => send(c, 'application/json', JSON.stringify(o));
  if (!allowed(q)) return send(403, 'text/plain', 'Forbidden');
  const u = q.url.split('?')[0];
  try {
    if (Object.hasOwn(FILES, u)) return send(200, FILES[u][1] + (FILES[u][1].startsWith('text/') ? '; charset=utf-8' : ''), asset(FILES[u][0]));
    if (u === '/api/setup' && q.method === 'GET') return json({ found: Cfg.discover(), root: B.using()?.root });
    if (u === '/api/setup' && q.method === 'POST') {
      if (!/^application\/json/.test(q.headers['content-type'] || '')) return send(415, 'text/plain', 'JSON only');
      if (scanning) return json({ error: 'Still reading your older saves. Try again in a moment.' });
      const { root } = JSON.parse(await body(q)); if (typeof root !== 'string' || !root.trim()) return json({ error: 'Enter a folder first.' });
      B.use(Cfg.choose(root.trim().replace(/^"|"$/g, ''))); cache = undefined; return json({ ok: true });
    }
    if (u === '/api/data') { if (!ready()) return json({ setup: true }); return json({ ...data(), scanning, version, funding }); }
    if (u === '/api/key') return json(B.using() ? { key: key(), scanning } : {});
    if (u === '/shot.bmp') return send(200, 'image/bmp', B.shot());
    send(404, 'text/plain', 'Not found');
  } catch (e) { console.error(e.message); json({ error: e.message }, u === '/api/setup' ? 200 : 500); }
});
function open() { if (process.env.NO_OPEN) return; exec(process.platform === 'win32' ? `start "" ${url}` : `xdg-open ${url}`); }
server.on('error', e => { if (e.code === 'EADDRINUSE') { console.log('Already running at ' + url); open(); } else throw e; })
  .listen(PORT, '127.0.0.1', () => { console.log(`Saveborn ${version}: ${url}\nKeep this window open while you use it. Close it to stop.`); open(); });
