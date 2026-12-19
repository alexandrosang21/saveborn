// What the quest tree on the landing page and the Nordic Souls list show. Runs at build time only.
// Guilds, add-ons and the rest come from the demo character. The branches for mods list what the Nordic Souls data knows.
import { OFFICIAL } from '../../shared/rules.js';
import { pageData } from '../../shared/track.js';

const ORDER = ['Guilds & stories', 'Official', 'Around Skyrim', 'Followers', 'New lands', 'Big quest mods'];
const MODS = ORDER.slice(3); // the demo character plays without mods
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// the few rows that stand for a whole questline: what is finished, where you are, and what comes next
function rows(quests) {
  const done = quests.filter(q => q.st === 'done'), now = quests.find(q => q.st === 'active'), rest = quests.filter(q => q.st !== 'done' && q !== now);
  if (done.length === quests.length) return [...done.slice(-3).map(q => ({ st: 'done', text: q.name })), ...(done.length > 3 ? [{ more: `${done.length - 3} more finished` }] : [])];
  const next = rest.slice(0, now ? 2 : 3);
  return [
    ...(done.length ? [{ st: 'done', text: `${done.length} finished` }] : []),
    ...(now ? [{ st: 'active', text: now.name, step: now.obj?.find(o => o.s === 'open')?.t }] : []),
    ...next.map(q => ({ st: q.st, text: q.name })), ...(rest.length > next.length ? [{ more: `${rest.length - next.length} more` }] : []),
  ];
}

// what the page would show for a brand new character with all of Nordic Souls, or with only the game itself
function everything(db, vanilla) {
  const save = { header: { name: '', level: 1, race: '', location: '', saveNumber: 1 }, full: [...new Set([...db.map.values()].map(q => q.owner))].filter(o => !vanilla || OFFICIAL.test(o)), light: [], quests: [], stats: {} };
  return pageData({ db: db.map, save, file: { f: '', t: 0 }, name: db.name, global: db.global, list: { name: db.list, nordic: !vanilla }, hist: { done: {}, seen: [] }, saves: 1 });
}

export function treeData(db, demo) {
  const all = everything(db);
  return ORDER.map(kind => {
    const mod = MODS.includes(kind), lines = new Map();
    for (const q of (mod ? all : demo).quests) if (q.section === kind && !q.radiant && !q.branch) lines.set(q.col, [...(lines.get(q.col) || []), mod ? { ...q, st: 'ready' } : q]);
    const list = [...lines].map(([name, quests]) => {
      const done = quests.filter(q => q.st === 'done').length;
      return { name, rows: rows(quests), count: mod ? many(quests.length, 'quest') : `${done} of ${quests.length}`, size: quests.length, st: done === quests.length ? 'done' : done || quests.some(q => q.st === 'active') ? 'active' : 'ready' };
    }).sort((a, b) => (b.name === 'Main Quest') - (a.name === 'Main Quest'));
    return { kind, lines: list, count: many(list.reduce((n, l) => n + l.size, 0), 'quest'), st: list.some(l => l.st !== 'ready') ? 'active' : 'ready' };
  }).filter(k => k.lines.length);
}

// Every quest by kind and questline, for the list pages: all of Nordic Souls, or only the game itself
export function questList(db, vanilla) {
  const { quests } = everything(db, vanilla);
  const section = q => vanilla && MODS.includes(q.section) ? 'Official' : q.section; // Saints & Seducers sits with the mods in Nordic Souls, but it is Creation Club
  return ORDER.map(kind => {
    const lines = new Map(); for (const q of quests) if (section(q) === kind && !q.radiant && !q.branch) lines.set(q.col, [...(lines.get(q.col) || []), { name: q.name, hint: q.hint }]);
    return { kind, lines: [...lines].map(([name, list]) => ({ name, quests: list })).sort((a, b) => (b.name === 'Main Quest') - (a.name === 'Main Quest')) };
  }).filter(k => k.lines.length);
}
