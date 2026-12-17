// Combines the newest save with the Mod Organizer load order into the data the page shows.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { HOME } from './config.js';
import { Order } from './plugins.js';
import { readSave, readHeader } from '../shared/save.js';
import { fileInfo, pageData, remember } from '../shared/track.js';
const HIST = path.join(HOME, 'history.json'), inflate = b => zlib.inflateSync(b), read = p => readSave(fs.readFileSync(p), inflate);
let inst, db, order, lo, dbKey;
export const using = () => inst, use = i => { inst = i; db = undefined; };
const saveFiles = () => { try { return fs.readdirSync(inst.saves); } catch { throw Error('No saves folder at ' + inst.saves); } };
export const listSaves = () => saveFiles().filter(f => /\.ess$/i.test(f)).map(f => { const p = path.join(inst.saves, f), i = fileInfo(f); return { ...i, p, t: i.t ?? fs.statSync(p).mtimeMs }; }).sort((a, b) => b.t - a.t);
export function loadDb() {
  const dir = inst.profileDir, key = dir + ['modlist.txt', 'loadorder.txt'].map(f => fs.statSync(path.join(dir, f)).mtimeMs).join();
  if (db && key === dbKey) return { db, order, lo }; dbKey = key; db = new Map(); order = new Order(inst);
  lo = fs.readFileSync(path.join(dir, 'loadorder.txt'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#');
  for (const p of lo) { const r = order.quests(p); if (r) for (const q of r.quests) db.set(q.owner.toLowerCase() + ':' + q.local, q); }
  return { db, order, lo };
}
export function build() {
  loadDb(); const saves = listSaves(); if (!saves.length) throw Error('No saves found in ' + inst.saves);
  let save, file; for (const s of saves) try { save = read(s.p); file = s; break; } catch { /* half-written file: try the next one */ }
  if (!save) throw Error('None of the saves in ' + inst.saves + ' could be read.');
  const want = new Set(); for (const q of save.quests) if (db.has(q.key)) { Object.values(q.text).forEach(x => want.add(x)); Object.keys(q.globals).forEach(x => want.add(x)); }
  const names = new Map(); for (const p of lo) order.names(p, want, names);
  const data = pageData({ db, save, file, name: k => names.get(k)?.name, global: k => names.get(k)?.edid, list: { name: inst.name, nordic: inst.nordic }, hist: history()[file.char], saves: saves.length });
  return { ...data, shot: '/shot.bmp?' + encodeURIComponent(file.f) };
}
// --- completion dates: walks the old saves once, then only new ones ---
let H; const history = () => { if (!H) try { H = JSON.parse(fs.readFileSync(HIST)); } catch { H = {}; } return H; };
export async function scanHistory(log = () => {}) {
  loadDb(); const all = listSaves(), ch = all[0]?.char; if (!all.length) return; let h = history()[ch], n = 0; const seen = new Set(h?.seen);
  for (const s of all.filter(s => s.char === ch).reverse()) { if (seen.has(s.f)) continue; try { h = remember(h, read(s.p), db, s); } catch { /* unreadable save: skip it */ } if (++n % 50 === 0) log(n); await new Promise(r => setImmediate(r)); }
  if (n && h) { H[ch] = h; fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(HIST, JSON.stringify(H)); } return n;
}
export function shot() { const b = fs.readFileSync(listSaves()[0].p), h = readHeader(b), n = h.shotW * h.shotH * 4, o = Buffer.alloc(54 + n); o.write('BM'); o.writeUInt32LE(54 + n, 2); o.writeUInt32LE(54, 10); o.writeUInt32LE(40, 14); o.writeInt32LE(h.shotW, 18); o.writeInt32LE(-h.shotH, 22); o.writeUInt16LE(1, 26); o.writeUInt16LE(32, 28); o.writeUInt32LE(n, 34);
  for (let i = 0; i < n; i += 4) { o[54 + i] = b[h.shotOff + i + 2]; o[55 + i] = b[h.shotOff + i + 1]; o[56 + i] = b[h.shotOff + i]; o[57 + i] = 255; } return o; }
