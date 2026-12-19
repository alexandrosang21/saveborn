// Finds the Mod Organizer 2 modlist and the saves folder, and remembers the choice.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
// the folder keeps the app's earlier name, so nobody loses their settings and quest dates
const HOME = process.env.QT_HOME || path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share'), 'QuestTracker');
const FILE = path.join(HOME, 'config.json');
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
const write = c => { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(c, null, 2)); };

// ModOrganizer.ini is a Qt settings file: values may be wrapped in @ByteArray(...) with \\ and \xNN escapes
function value(raw) {
  const m = /^@ByteArray\((.*)\)$/.exec(raw.trim()), s = (m ? m[1] : raw.trim()).replace(/^"(.*)"$/, '$1'), out = [];
  for (let i = 0; i < s.length; i++) {
    const hex = s[i] === '\\' && /^x([0-9a-f]{1,2})/i.exec(s.slice(i + 1));
    if (hex) { const n = parseInt(hex[1], 16); out.push(...(m ? [n] : Buffer.from(String.fromCharCode(n)))); i += hex[0].length; }
    else { if (s[i] === '\\' && i + 1 < s.length) i++; const c = String.fromCodePoint(s.codePointAt(i)); out.push(...Buffer.from(c)); i += c.length - 1; }
  }
  return Buffer.from(out).toString('utf8');
}
function parseIni(text) {
  const o = {}; let sec = '';
  for (const l of text.split(/\r?\n/)) { const s = /^\[(.+)\]$/.exec(l); if (s) { sec = s[1]; continue; } const i = l.indexOf('='); if (i > 0) o[sec + '/' + l.slice(0, i)] = value(l.slice(i + 1)); }
  return o;
}
let docs;
function documents() { // follows OneDrive and other moved Documents folders
  if (docs) return docs; docs = path.join(os.homedir(), 'Documents');
  if (process.platform === 'win32') try {
    const r = execFileSync('reg', ['query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders', '/v', 'Personal'], { encoding: 'utf8', windowsHide: true });
    const m = /REG_(?:EXPAND_)?SZ\s+(.+)/.exec(r); if (m) docs = m[1].trim().replace(/%([^%]+)%/g, (a, n) => process.env[n] || a);
  } catch { /* keep the default */ }
  return docs;
}
// Everything the tracker needs to know about one modlist. Throws a readable error when the folder is not usable.
function instance(root) {
  root = path.resolve(root);
  let ini; try { ini = parseIni(fs.readFileSync(path.join(root, 'ModOrganizer.ini'), 'utf8')); } catch { throw Error(`There is no ModOrganizer.ini in ${root}. Choose the folder that has it.`); }
  if (!/^Skyrim Special Edition/i.test(ini['General/gameName'] || '')) throw Error(`${root} is not a Skyrim Special Edition modlist.`);
  const base = ini['Settings/base_directory'] || root, dir = (k, d) => path.resolve(root, (ini['Settings/' + k] || path.join(base, d)).replace(/%BASE_DIR%/g, () => base));
  const profile = ini['General/selected_profile'] || 'Default', profileDir = path.join(dir('profiles_directory', 'profiles'), profile);
  for (const f of ['modlist.txt', 'loadorder.txt']) if (!fs.existsSync(path.join(profileDir, f))) throw Error(`The Mod Organizer profile "${profile}" has no ${f}. Open Mod Organizer once, then try again.`);
  let local = false; try { local = /^true$/i.test(parseIni(fs.readFileSync(path.join(profileDir, 'settings.ini'), 'utf8'))['General/LocalSaves'] || ''); } catch { /* no profile settings */ }
  const game = ini['General/gamePath'] || path.join(root, 'Game Root');
  const name = path.basename(root), saves = process.env.NS_SAVES || (local ? path.join(profileDir, 'saves')
    : path.join(documents(), 'My Games', /GOG/i.test(ini['General/game_edition'] || '') ? 'Skyrim Special Edition GOG' : 'Skyrim Special Edition', 'Saves'));
  return { root, name, profile, profileDir, data: path.join(game, 'Data'), mods: dir('mod_directory', 'mods'), overwrite: dir('overwrite_directory', 'overwrite'), saves, nordic: /nordic[ _-]?souls/i.test(name + '|' + profile) };
}
// Looks two folders deep on each drive and in the home folder, plus Mod Organizer's own instance folder.
function discover() {
  const hits = new Set(), skip = /^(windows|\$.*|system volume information|programdata|recovery|node_modules|appdata|\..*)$/i;
  const look = (d, depth) => {
    let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    if (l.some(e => e.isFile() && e.name.toLowerCase() === 'modorganizer.ini')) return void hits.add(path.resolve(d));
    if (depth) for (const e of l) if (e.isDirectory() && !skip.test(e.name)) look(path.join(d, e.name), depth - 1);
  };
  if (process.platform === 'win32') for (let c = 67; c <= 90; c++) look(String.fromCharCode(c) + ':\\', 2);
  look(os.homedir(), 2); if (process.env.LOCALAPPDATA) look(path.join(process.env.LOCALAPPDATA, 'ModOrganizer'), 1);
  return [...hits].flatMap(r => { try { const i = instance(r); return [{ root: r, name: i.name, profile: i.profile, nordic: i.nordic }]; } catch { return []; } }).sort((a, b) => b.nordic - a.nordic || a.name.localeCompare(b.name));
}
// The modlist to use now, or null when the user has to choose one.
function current() {
  const root = process.env.NS_ROOT || read().root; if (root) return instance(root);
  const f = discover(); if (f.length !== 1) return null; choose(f[0].root); return instance(f[0].root);
}
function choose(root) { const i = instance(root); write({ ...read(), root: i.root }); return i; }
export { HOME, parseIni, instance, discover, current, choose };
