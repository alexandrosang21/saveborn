// Combines the newest save with the load order into the data the page shows.
const fs = require('fs'), path = require('path');
const { readSave, readHeader } = require('./save.js'), { Order } = require('./plugins.js'), C = require('./curate.js');
const HIST = path.join(require('./config.js').HOME, 'history.json');
let inst; const using = () => inst, use = i => { inst = i; db = undefined; };
// time order comes from the timestamp inside the filename, which survives copies and cloud sync
const saveFiles = () => { try { return fs.readdirSync(inst.saves); } catch { throw Error('No saves folder at ' + inst.saves); } };
const listSaves = () => saveFiles().filter(f => /\.ess$/i.test(f)).map(f => { const m = /_(\d{14})_/.exec(f), p = path.join(inst.saves, f); const t = m ? Date.UTC(+m[1].slice(0, 4), m[1].slice(4, 6) - 1, +m[1].slice(6, 8), +m[1].slice(8, 10), +m[1].slice(10, 12), +m[1].slice(12, 14)) : fs.statSync(p).mtimeMs; return { f, p, t, char: (f.match(/_([0-9A-F]{8})_/) || [])[1] }; }).sort((a, b) => b.t - a.t);
let db, order, lo, dbKey;
function loadDb() {
  const dir = inst.profileDir, key = dir + ['modlist.txt', 'loadorder.txt'].map(f => fs.statSync(path.join(dir, f)).mtimeMs).join();
  if (db && key === dbKey) return; dbKey = key; db = new Map(); order = new Order(inst);
  lo = fs.readFileSync(path.join(dir, 'loadorder.txt'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#');
  for (const p of lo) { const r = order.quests(p); if (r) for (const q of r.quests) db.set(q.owner.toLowerCase() + ':' + q.local, q); }
}
const real = q => !C.JUNK.test(q.edid) && (C.FORCE.has(q.edid) || (q.name && q.objectives.some(o => o.text)));
function status(m, s) {
  if (!s) return 'locked';
  const shown = m.objectives.filter(o => s.obj[o.i] > 0), open = shown.filter(o => s.obj[o.i] === 1), bad = shown.filter(o => s.obj[o.i] >= 4);
  if (s.fl & 0x40) return 'failed'; if (s.fl & 2) return 'done';
  if (C.FORCE.has(m.edid) || m.edid === 'PAGaiusQuest') return Object.values(s.stages).some(Boolean) ? 'active' : s.fl & 1 ? 'ready' : 'locked';
  if (open.length) return s.fl & 1 ? 'active' : 'failed';
  if (shown.length) return bad.length === shown.length ? 'failed' : !(s.fl & 1) || m.type === 6 ? 'done' : 'active';
  return s.fl & 1 ? 'ready' : 'locked';
}
function build() {
  loadDb(); const saves = listSaves(); if (!saves.length) throw Error('No saves found in ' + inst.saves);
  let save, used; for (const s of saves) try { save = readSave(s.p); used = s; break; } catch (e) { /* half-written file: try the next one */ }
  if (!save) throw Error('None of the saves in ' + inst.saves + ' could be read.');
  const inOrder = new Set(lo.map(p => p.toLowerCase())), plugins = [...save.full, ...save.light], absent = plugins.filter(p => !inOrder.has(p.toLowerCase())).length;
  const sv = new Map(save.quests.map(q => [q.key, q])), want = new Set();
  for (const [k, q] of sv) if (db.has(k)) { Object.values(q.text).forEach(x => want.add(x)); Object.keys(q.globals).forEach(x => want.add(x)); }
  const names = new Map(); for (const p of lo) order.names(p, want, names);
  const fill = (t, m, s) => { if (!t) return ''; const g = {}; if (s) for (const [k, v] of Object.entries(s.globals)) if (names.get(k)?.edid) g[names.get(k).edid.toLowerCase()] = v;
    const al = {}; for (const [n, i] of Object.entries(m.aliases)) al[n.toLowerCase()] = i;
    return t.replace(/<Global=([^>]+)>/gi, (_, n) => g[n.toLowerCase()] !== undefined ? Math.round(g[n.toLowerCase()]) : '?').replace(/<Alias(\.[^=>]+)?=([^>]+)>/gi, (_, a, n) => /Pronoun/i.test(a || '') ? 'them' : names.get(s?.text[al[n.toLowerCase()]])?.name || '(' + n.replace(/Alias\d*$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() + ')').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
  const hist = readHist(used.char), quests = [], byId = {};
  for (const [k, m] of db) { if (!real(m)) continue; const s = sv.get(k), [section, col] = C.place(m), st = status(m, s);
    const q = { id: k, edid: m.edid, name: C.RENAME[m.edid] || fill(m.name, m, s).replace(/^\(\((.*)\)\)$/, '$1'), section, col, st, radiant: C.RADIANT.test(m.edid), branch: C.BRANCH.test(m.edid) && st === 'locked', by: m.owner };
    if (st !== 'locked' && st !== 'ready' && s) { q.log = [...new Set(m.stages.filter(x => x.log && s.stages[x.i]).sort((a, b) => a.i - b.i).map(x => fill(x.log, m, s)))];
      if (C.FORCE.has(m.edid) || m.edid === 'PAGaiusQuest') { q.log = []; q.note = 'This one runs through chance meetings and has no journal entries. Keep travelling and you will meet them again.'; }
      q.obj = m.objectives.filter(o => s.obj[o.i] > 0 && o.text).map(o => ({ t: fill(o.text, m, s), s: s.obj[o.i] === 1 ? (st === 'done' ? 'skip' : 'open') : s.obj[o.i] >= 4 ? 'fail' : 'done' })); }
    if (inst.nordic && C.HINT[m.edid]) q.hint = C.HINT[m.edid]; if (st === 'done' && hist?.done[k]) { if (hist.done[k] > hist.from) q.when = hist.done[k]; else q.before = true; }
    quests.push(q); byId[m.edid] = q; }
  for (const [a, b] of C.ALT) { const A = byId[a], B = byId[b]; if (!A || !B) continue; const drop = (B.st === 'done' || B.st === 'active') && A.st !== 'done' ? A : B; quests.splice(quests.indexOf(drop), 1); }
  // story order inside questlines (editor ids are numbered), alphabetical elsewhere, repeatable jobs last
  const byName = /^(Side quests|Favours|Creation Club|Short quest|More to Say|Thane)/, ord = q => byName.test(q.col) ? q.name : q.edid;
  quests.sort((a, b) => a.radiant - b.radiant || ord(a).localeCompare(ord(b), 'en', { numeric: true, sensitivity: 'base' }));
  const recs = C.REC.map(r => { const g = r.goal.map(i => byId[i]).filter(Boolean); if (!g.length) return; if (r.any ? g.some(q => q.st === 'done') : g.every(q => q.st === 'done')) return;
    const missing = [...(r.need || []).filter(i => byId[i]?.st !== 'done').map(i => byId[i]?.name || i), ...(inst.nordic && r.lvl > save.header.level ? ['level ' + r.lvl] : [])];
    const inCol = quests.filter(q => q.col === r.col && !q.radiant); const cur = inCol.find(q => q.st === 'active' && (!r.now || r.now.test(q.edid)) && q.obj?.some(o => o.s === 'open'));
    // "how to start" is wrong once the thread is under way, so name the next quest instead
    const steps = r.now ? inCol.filter(q => r.now.test(q.edid)) : [], next = steps.some(q => q.st === 'done') && steps.find(q => q.st !== 'done' && q.st !== 'failed');
    return { col: r.col, title: r.title, why: r.why, how: cur ? '' : next ? `Next up: ${next.name}.` : r.how, missing, done: inCol.filter(q => q.st === 'done').length, total: inCol.filter(q => !q.branch).length, current: cur && { name: cur.name, obj: cur.obj.filter(o => o.s === 'open').slice(0, 2).map(o => o.t) } }; }).filter(Boolean);
  const h = save.header;
  return { key: used.f, savedAt: used.t, character: { name: h.name, level: h.level, race: h.race.replace(/Race.*/, ''), location: h.location, saves: saves.length, saveNumber: h.saveNumber }, stats: save.stats, sections: C.SECTIONS, quests, recs, histReady: !!hist?.complete, histFrom: hist?.from, list: { name: inst.name, nordic: inst.nordic, mismatch: absent > plugins.length * 0.1 ? absent : 0 } };
}
// --- completion dates: walks the old saves once, then only new ones ---
let H; const readHist = ch => { if (!H) try { H = JSON.parse(fs.readFileSync(HIST)); } catch { H = {}; } return H[ch]; };
async function scanHistory(log = () => {}) {
  loadDb(); const all = listSaves(), ch = all[0]?.char; if (!all.length) return; readHist(ch); const mine = all.filter(s => s.char === ch).reverse();
  const h = H[ch] ||= { done: {}, seen: [], from: mine[0].t, complete: false }; const seen = new Set(h.seen); let n = 0;
  for (const s of mine) { if (seen.has(s.f)) continue; try { const d = readSave(s.p); for (const q of d.quests) { const m = db.get(q.key); if (m && real(m) && status(m, q) === 'done' && !(h.done[q.key] < s.t)) h.done[q.key] = s.t; } } catch {} h.seen.push(s.f); if (++n % 50 === 0) log(n); await new Promise(r => setImmediate(r)); }
  h.complete = true; if (n) fs.mkdirSync(path.dirname(HIST), { recursive: true }), fs.writeFileSync(HIST, JSON.stringify(H)); return n;
}
function shot() { const b = fs.readFileSync(listSaves()[0].p), h = readHeader(b), n = h.shotW * h.shotH * 4, o = Buffer.alloc(54 + n); o.write('BM'); o.writeUInt32LE(54 + n, 2); o.writeUInt32LE(54, 10); o.writeUInt32LE(40, 14); o.writeInt32LE(h.shotW, 18); o.writeInt32LE(-h.shotH, 22); o.writeUInt16LE(1, 26); o.writeUInt16LE(32, 28); o.writeUInt32LE(n, 34);
  for (let i = 0; i < n; i += 4) { o[54 + i] = b[h.shotOff + i + 2]; o[55 + i] = b[h.shotOff + i + 1]; o[56 + i] = b[h.shotOff + i]; o[57 + i] = 255; } return o; }
module.exports = { use, using, build, scanHistory, shot, listSaves };
