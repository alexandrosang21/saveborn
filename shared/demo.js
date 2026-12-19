// A made-up character, so people without a save at hand can look around. Runs at build time and in the browser.
import { pageData, remember } from './track.js';

const DAY = 864e5;
const PLUGINS = /^(skyrim|update|dawnguard|hearthfires|dragonborn|ccbgssse001-fish|ccbgssse025-advdsgs)\.esm$/i;

// editor id -> how many days ago it was finished
const DONE = {
  MQ101: 46, MQ102: 46, MQ103: 44, MS13: 44, MQ104: 43, MQ105: 40, C00: 39, C01: 38, C03: 36, MS07: 35, C04: 33, C05: 31, C06: 30,
  MQ105Ustengrav: 28, MQ106: 27, MG01: 26, MG02: 25, MQ201: 22, MG03: 21, MG04: 20, DA10: 19, MQ202: 17, MQ203: 15, TG00: 12, TG01: 11,
  DA14: 10, MG05: 8, TG02: 6, TG02B: 6, DA01: 4, MS14: 2,
};
// editor id -> [finished steps, the step to do now]
const ACTIVE = { MQ204: [[10], 20], MG07: [[], 10], TG03: [[10], 20], DLC1VQ01: [[], 30], DA03: [[20], 25], MS09: [[10], 20] };
const READY = ['DA04', 'DA08', 'DA09', 'MS05', 'MS06Start', 'MS10', 'MS12', 'DB01', 'DLC2MQ01', 'CW01A'];
const ENDED = ['MS03'];

function questState(q) {
  const text = q.objectives.filter(o => o.text && !/<|\(Optional\)/.test(o.text)), set = (ids, v) => Object.fromEntries(ids.map(i => [i, v]));
  if (DONE[q.edid] !== undefined) return { fl: 2, obj: set(text.map(o => o.i), 3) };
  if (ACTIVE[q.edid]) return { fl: 1, obj: { ...set(ACTIVE[q.edid][0], 3), [ACTIVE[q.edid][1]]: 1 } };
  if (ENDED.includes(q.edid)) return { fl: 0x40, obj: set(text.slice(0, 1).map(o => o.i), 1) };
  if (READY.includes(q.edid)) return { fl: 1, obj: {} };
}

export function demoData({ map, name, global, list }, now = Date.now()) {
  const db = new Map([...map].filter(([, q]) => PLUGINS.test(q.owner))), file = { f: 'demo', t: now - 3 * 36e5 };
  const quests = [...db].flatMap(([key, q]) => { const s = questState(q); return s ? [{ key, stages: {}, text: {}, globals: {}, ...s }] : []; });
  const save = {
    header: { name: 'Brynja', level: 32, race: 'NordRace', location: 'Whiterun', saveNumber: 214 },
    full: [...new Set([...db.values()].map(q => q.owner))], light: [], quests, stats: { 'Dungeons Cleared': 38, 'Locations Discovered': 172 },
  };
  let hist = { done: {}, seen: ['demo'], from: now - 47 * DAY };
  hist = remember(hist, save, db, { f: 'demo', t: file.t });
  for (const [key, q] of db) if (DONE[q.edid] !== undefined) hist.done[key] = now - DONE[q.edid] * DAY;
  return { ...pageData({ db, save, file, name, global, list: { name: list, nordic: false }, hist, saves: 1 }), demo: true };
}
