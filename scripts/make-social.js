// Draws the picture that Discord, Reddit and others show when someone shares a page, and the phone icon.
// Run `npm run social` on a PC with Chrome or Edge. Set CHROME to its path if it is not found.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { icon } from '../shared/ui.js';

const CARDS = {
  'skyrim-quests': ['Skyrim quest list', 'Guilds, Daedric quests, side quests, Dawnguard, Dragonborn and Creation Club.', [['done', 'Dragon Rising'], ['done', 'Proving Honor'], ['active', 'The Break of Dawn'], ['ready', 'Innocence Lost'], ['locked', 'Alduin’s Bane']]],
  'nordic-souls': ['Nordic Souls quest list', 'The modlist’s quests, with level requirements and where to start.', [['done', 'Wyrmstooth'], ['done', 'Sirenroot'], ['active', 'VIGILANT'], ['ready', 'The Forgotten City'], ['locked', 'UNSLAAD']]],
  guides: ['Skyrim quest guides', 'Where every questline starts, and what to play next.', [['done', 'Main quest'], ['done', 'The Companions'], ['active', 'Thieves Guild'], ['ready', 'Dawnguard'], ['ready', 'Dragonborn']]],
  'skyrim-quest-order': ['Skyrim quest order', 'Where every questline starts, and an order that works for a first character.', [['done', 'Main quest'], ['done', 'The Companions'], ['active', 'Thieves Guild'], ['ready', 'Dawnguard'], ['ready', 'Dragonborn']]],
  'skyrim-daedric-quests': ['All 15 Daedric quests', 'Levels, where each one starts, and the choices that cost you the reward.', [['done', 'The Black Star'], ['done', 'The Break of Dawn'], ['active', 'The Cursed Tribe'], ['ready', 'Waking Nightmare'], ['locked', 'Boethiah’s Calling']]],
  'skyrim-quest-mods': ['Skyrim quest mods worth playing', 'New lands, long stories and short ones, and how to start them.', [['ready', 'Beyond Skyrim: Bruma'], ['ready', 'VIGILANT'], ['ready', 'The Forgotten City'], ['ready', 'Wyrmstooth'], ['ready', 'Sirenroot']]],
};

const root = path.resolve(import.meta.dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'saveborn-')), url = f => pathToFileURL(path.join(root, f)).href;
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(f => fs.existsSync(f));
if (!chrome) throw Error('Chrome or Edge was not found. Set CHROME to its path.');
function draw(name, html, w, h) {
  const page = path.join(tmp, `${name}.html`), png = path.join(tmp, `${name}.png`); fs.writeFileSync(page, html);
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'profile')}`, `--window-size=${w},${h + 200}`, '--virtual-time-budget=3000', `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore' });
  return sharp(png).extract({ left: 0, top: 0, width: w, height: h });
}
const card = ([title, text, rows]) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="${url('shared/ui.css')}"><style>
  body { position: relative; width: 1200px; height: 630px; overflow: hidden; }
  .sky { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 0; opacity: .75; mask: linear-gradient(#000 10%, transparent 72%); }
  .logo { position: absolute; left: 56px; top: 40px; font-size: 40px; font-weight: 600; letter-spacing: -.01em; }
  .words { position: absolute; left: 56px; bottom: 64px; width: 620px; }
  h1 { font-size: 92px; line-height: 1.02; letter-spacing: -.03em; } .words p { margin-top: 24px; font-size: 31px; line-height: 1.35; }
  ul { position: absolute; left: 760px; right: 56px; bottom: 72px; border-top: 1px solid var(--line); }
  li { display: flex; align-items: center; gap: 18px; padding: 17px 0; border-bottom: 1px solid var(--line); font-size: 29px; } li .ic { width: 28px; height: 28px; flex: none; }
</style><img class="sky" src="${url('src/assets/sky.webp')}"><p class="logo">Saveborn</p><div class="words"><h1>${title}</h1><p>${text}</p></div><ul>${rows.map(([st, name]) => `<li>${icon(st)}<span>${name}</span></li>`).join('')}</ul>`;

fs.mkdirSync(path.join(root, 'public/social'), { recursive: true });
try {
  for (const [name, c] of Object.entries(CARDS)) await draw(name, card(c), 1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(root, `public/social/${name}.jpg`));
  for (const [size, name] of [[180, 'apple-touch-icon'], [192, 'icon-192'], [512, 'icon-512']]) await sharp(path.join(root, 'public/favicon.svg'), { density: 1200 }).resize(size, size).png().toFile(path.join(root, `public/${name}.png`));
} finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
