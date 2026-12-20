// Turns what the Skyrim mod reads from the running game (mod/src/main.cpp) into the data the journal shows.
// The game knows the quests of every mod that is installed, so this does not need a quest list.
import { pageData } from './track.js';
const OTHER = 'Your other quest mods';
// known: Map of the website's quest list, to tell which modlist this is and which mods have a place of their own
export function liveData(game, known, now = Date.now()) {
  const db = new Map(), names = new Map(), quests = [];
  for (const [owner, local, edid, name, type, fl, steps, aliases, filled, globals, stages] of game.quests) {
    const key = `${owner.toLowerCase()}:${local}`, text = {};
    for (const [i, t] of Object.entries(filled)) { text[i] = `${key}/${i}`; names.set(text[i], t); }
    db.set(key, { owner, local, edid, name, type, objectives: steps.map(([i, , text]) => ({ i, text })), aliases });
    quests.push({ key, fl, obj: Object.fromEntries(steps.map(([i, s]) => [i, s])), stages: Object.fromEntries(stages.map(i => [i, 1])), text, globals });
  }
  const mods = new Set([...known.values()].map(m => m.owner.toLowerCase())), have = new Set(game.plugins.map(p => p.toLowerCase())), nordic = [...mods].filter(o => have.has(o)).length >= mods.size * 0.9;
  const data = pageData({ db, save: { header: { name: game.name, level: game.level, race: game.race, location: game.place, saveNumber: 0 }, stats: {}, full: game.plugins, light: [], quests }, file: { f: 'live', t: now }, name: k => names.get(k), global: k => k, list: { name: nordic ? 'Nordic Souls' : '', nordic }, saves: 0 });
  for (const q of data.quests) if (!mods.has(q.by.toLowerCase()) && q.section === 'Around Skyrim') { q.section = OTHER; q.col = q.by.replace(/\.es[pml]$/i, ''); }
  data.sections = [...data.sections, OTHER]; data.list.club = false; data.live = true; return data;
}
