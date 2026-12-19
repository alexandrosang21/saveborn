// Turns a save plus a list of known quests into the data the page shows. Runs in Node and in the browser.
import * as C from './rules.js';
// Skyrim puts the character id and a UTC timestamp in the file name, which survives copies and cloud sync
export function fileInfo(name, modified) {
  const m = /_(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)_/.exec(name);
  return { f: name, t: m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) : modified, char: (name.match(/_([0-9A-F]{8})_/) || [])[1] };
}
export const real = q => !C.JUNK.test(q.edid) && (C.FORCE.has(q.edid) || (q.name && q.objectives.some(o => o.text)));
const quiet = m => C.FORCE.has(m.edid) || m.edid in C.QUIET; // quests that (almost) never use the journal
export function status(m, s) {
  if (!s) return 'locked';
  const shown = m.objectives.filter(o => s.obj[o.i] > 0), open = shown.filter(o => s.obj[o.i] === 1), bad = shown.filter(o => s.obj[o.i] >= 4);
  if (s.fl & 0x40) return 'failed'; if (s.fl & 2) return 'done';
  if (quiet(m)) return Object.values(s.stages).some(Boolean) ? 'active' : s.fl & 1 ? 'ready' : 'locked';
  if (open.length) return s.fl & 1 ? 'active' : 'failed';
  if (shown.length) return bad.length === shown.length ? 'failed' : !(s.fl & 1) || m.type === 6 ? 'done' : 'active';
  return s.fl & 1 ? 'ready' : 'locked';
}
// --- completion dates: the earliest save in which a quest was done ---
export function remember(h, save, db, file) {
  h ||= { done: {}, seen: [], from: file.t };
  for (const q of save.quests) { const m = db.get(q.key); if (m && real(m) && status(m, q) === 'done' && !(h.done[q.key] < file.t)) h.done[q.key] = file.t; }
  h.from = Math.min(h.from, file.t); if (!h.seen.includes(file.f)) h.seen.push(file.f); return h;
}
export function applyDates(data, h) {
  for (const q of data.quests) { delete q.when; delete q.before; if (q.st === 'done' && h?.done[q.id]) { if (h.done[q.id] > h.from) q.when = h.done[q.id]; else q.before = true; } }
  data.histFrom = h?.from; return data;
}
// db: Map of 'plugin:localId' -> quest. name(key) and global(key): display name of a form, editor id of a global.
// list: { name, nordic }
export function pageData({ db, save, file, name, global, list, hist, saves }) {
  const plugins = new Set([...save.full, ...save.light].map(p => p.toLowerCase())), owners = new Set([...db.values()].filter(real).map(q => q.owner.toLowerCase()));
  const absent = [...owners].filter(o => !plugins.has(o)).length, mismatch = absent > owners.size * 0.1 ? absent : 0, nordic = list.nordic && !mismatch, vanilla = ![...plugins].some(p => !C.OFFICIAL.test(p)),
    club = !nordic && [...plugins].some(p => p.startsWith('cc') && C.OFFICIAL.test(p) && !owners.has(p) && !C.NO_QUESTS.test(p)); // Creation Club packs the quest list has nothing from
  const sv = new Map(save.quests.map(q => [q.key, q])), quests = [], byId = {};
  const fill = (t, m, s) => { if (!t) return ''; const g = {}, al = {}; for (const [k, v] of Object.entries(s?.globals || {})) { const id = global(k); if (id) g[id.toLowerCase()] = v; }
    for (const [n, i] of Object.entries(m.aliases)) al[n.toLowerCase()] = i;
    return t.replace(/<Global=([^>]+)>/gi, (_, n) => g[n.toLowerCase()] !== undefined ? Math.round(g[n.toLowerCase()]) : '?')
      .replace(/<Alias(\.[^=>]+)?=([^>]+)>/gi, (_, a, n) => /Pronoun/i.test(a || '') ? 'them' : name(s?.text[al[n.toLowerCase()]]) || '(' + n.replace(/Alias\d*$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() + ')')
      .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
  for (const [k, m] of db) { if (!real(m) || !plugins.has(m.owner.toLowerCase())) continue; const s = sv.get(k), [section, col] = C.place(m), st = status(m, s);
    const q = { id: k, edid: m.edid, name: C.RENAME[m.edid] || fill(m.name, m, s).replace(/^\(\((.*)\)\)$/, '$1'), section, col, st, radiant: C.RADIANT.test(m.edid), branch: C.BRANCH.test(m.edid) && st === 'locked', by: m.owner };
    if (st !== 'locked' && st !== 'ready' && s) { q.log = [...new Set((m.stages || []).filter(x => x.log && s.stages[x.i]).sort((a, b) => a.i - b.i).map(x => fill(x.log, m, s)))];
      if (quiet(m)) { q.log = []; q.note = C.QUIET[m.edid] || 'This one runs through chance meetings and has no journal entries. Keep travelling and you will meet them again.'; }
      q.obj = m.objectives.filter(o => s.obj[o.i] > 0 && o.text).map(o => ({ t: fill(o.text, m, s), s: s.obj[o.i] === 1 ? (st === 'done' ? 'skip' : 'open') : s.obj[o.i] >= 4 ? 'fail' : 'done' })); }
    if (nordic && C.HINT[m.edid]) q.hint = C.HINT[m.edid];
    quests.push(q); byId[m.edid] = q; }
  for (const [a, b] of C.ALT) { const A = byId[a], B = byId[b]; if (!A || !B) continue; const drop = (B.st === 'done' || B.st === 'active') && A.st !== 'done' ? A : B; quests.splice(quests.indexOf(drop), 1); }
  // story order inside questlines (editor ids are numbered), alphabetical elsewhere, repeatable jobs last
  const byName = /^(Side quests|Favours|Creation Club|Short quest|More to Say|Thane)/, ord = q => byName.test(q.col) ? q.name : q.edid;
  quests.sort((a, b) => a.radiant - b.radiant || ord(a).localeCompare(ord(b), 'en', { numeric: true, sensitivity: 'base' }));
  const recs = C.REC.map(r => { const g = r.goal.map(i => byId[i]).filter(Boolean); if (!g.length) return; if (r.any ? g.some(q => q.st === 'done') : g.every(q => q.st === 'done')) return;
    const missing = [...((!nordic && r.plainNeed) || r.need || []).filter(i => byId[i]?.st !== 'done').map(i => byId[i]?.name || i), ...(nordic && r.lvl > save.header.level ? ['level ' + r.lvl] : [])];
    const inCol = quests.filter(q => q.col === r.col && !q.radiant); const cur = inCol.find(q => q.st === 'active' && (!r.now || r.now.test(q.edid)) && q.obj?.some(o => o.s === 'open'));
    // "how to start" is wrong once the thread is under way, so name the next quest instead
    const steps = r.now ? inCol.filter(q => r.now.test(q.edid)) : [], next = steps.some(q => q.st === 'done') && steps.find(q => q.st !== 'done' && q.st !== 'failed');
    return { col: r.col, title: r.title, why: nordic ? r.why : r.plain || r.why, how: cur ? '' : next ? `Next up: ${next.name}.` : r.how, missing, done: inCol.filter(q => q.st === 'done').length, total: inCol.filter(q => !q.branch).length, current: cur && { name: cur.name, obj: cur.obj.filter(o => o.s === 'open').slice(0, 2).map(o => o.t) } }; }).filter(Boolean);
  const h = save.header;
  return applyDates({ key: file.f, savedAt: file.t, character: { name: h.name, level: h.level, race: h.race.replace(/Race.*/, ''), location: h.location, saves, saveNumber: h.saveNumber }, stats: save.stats, sections: C.SECTIONS, quests, recs, list: { name: list.name, nordic, mismatch, vanilla, club } }, hist);
}
