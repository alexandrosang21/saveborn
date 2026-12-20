// Writes data/nordic-souls.json, the quest list built into the website, from the modlist installed on this PC.
// Run it on a PC with Nordic Souls after the modlist updates: npm run data
// Quest mods that a newer version added can come from a folder with their .esp files: npm run data -- <folder>
import fs from 'node:fs';
import path from 'node:path';
import * as B from '../desktop/modlist.js';
import { current } from '../desktop/config.js';
import { fingerprint } from '../shared/link.js';
import { real } from '../shared/track.js';
import { openDb } from '../src/web/db.js';
const inst = current(); if (!inst?.nordic) throw Error('No Nordic Souls modlist found. Set NS_ROOT to its folder.');
B.use(inst); const { db, order, lo } = B.loadDb(), extra = process.argv[2], all = new Map(), quests = []; if (extra) for (const f of fs.readdirSync(extra).filter(f => /\.es[pml]$/i.test(f))) {
  order.files.set(f.toLowerCase(), { path: path.join(extra, f), mod: extra, name: f }); lo.push(f);
  for (const q of order.quests(f).quests) db.set(q.owner.toLowerCase() + ':' + q.local, q);
}
for (const p of lo) order.names(p, { has: () => true }, all);
const tags = (t, kind) => [...t.matchAll(new RegExp(`<${kind}(?:\\.[^=>]+)?=([^>]+)>`, 'gi'))].map(m => m[1].toLowerCase()), used = new Set(), owners = new Set();
for (const q of db.values()) {
  if (!real(q)) continue; const text = [q.name, ...q.objectives.map(o => o.text)].join('\n'), al = new Set(tags(text, 'Alias')); tags(text, 'Global').forEach(g => used.add(g)); owners.add(q.owner.toLowerCase());
  // the journal text (stage logs) is the game's and mod authors' writing, so it stays out of the website
  quests.push({ owner: q.owner, local: q.local, edid: q.edid, name: q.name, type: q.type, objectives: q.objectives.map(({ i, text }) => ({ i, text })), aliases: Object.fromEntries(Object.entries(q.aliases).filter(([n]) => al.has(n.toLowerCase()))) });
}
// Objectives name people, places and items the save picks at run time, so those names are needed too
const names = {}, globals = {}, items = ['MISC', 'ARMO', 'BOOK', 'ALCH', 'INGR', 'WEAP', 'ACTI', 'KEYM'];
for (const [k, v] of all) {
  const at = k.lastIndexOf(':'), o = k.slice(0, at), id = (+k.slice(at + 1)).toString(36);
  if (v.name && (['NPC_', 'LCTN'].includes(v.type) || (items.includes(v.type) && owners.has(o)))) (names[o] ||= {})[id] = v.name;
  else if (v.type === 'GLOB' && used.has(v.edid?.toLowerCase())) globals[k] = v.edid;
}
// the modlist names its version in a separator, like "-NORDIC SOULS v3.0.1_separator". The website shows it
const version = /^.NORDIC SOULS v([\d.]+)_separator/im.exec(fs.readFileSync(path.join(inst.profileDir, 'modlist.txt'), 'utf8'))?.[1]; if (!version) throw Error('No version found in modlist.txt.');
const out = { list: 'Nordic Souls', version, built: new Date().toISOString().slice(0, 10), quests, names, globals };
// phone codes made with the list so far must keep working, so the website keeps a copy of it
const file = new URL('../data/nordic-souls.json', import.meta.url), old = fs.readFileSync(file, 'utf8'), was = fingerprint(openDb(JSON.parse(old)).map), lists = new URL('../public/lists/', import.meta.url);
if (was !== fingerprint(openDb(out).map)) { fs.mkdirSync(lists, { recursive: true }); fs.writeFileSync(new URL(`${was}.json`, lists), old); }
fs.writeFileSync(file, JSON.stringify(out));
console.log(`Nordic Souls ${version}: ${quests.length} quests from ${owners.size} plugins, ${Object.values(names).reduce((a, n) => a + Object.keys(n).length, 0)} names`);
