import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { demoData } from '../shared/demo.js';
import { openDb } from '../src/web/db.js';
const db = openDb(JSON.parse(fs.readFileSync(new URL('../data/nordic-souls.json', import.meta.url))));
const demo = demoData(db, Date.UTC(2026, 0, 31, 12));
test('the demo character has quests in every state, and only from the game itself', () => {
  assert.deepEqual([...new Set(demo.quests.map(q => q.st))].sort(), ['active', 'done', 'failed', 'locked', 'ready']);
  assert.ok(demo.demo && demo.list.vanilla && !demo.list.nordic);
});
test('every quest the demo has started shows the step it is on, with real names', () => {
  const active = demo.quests.filter(q => q.st === 'active'); assert.equal(active.length, 6);
  for (const q of active) { const step = q.obj.find(o => o.s === 'open')?.t; assert.ok(step, q.name); assert.doesNotMatch(step, /[(?<]/, q.name); }
});
test('the landing page finds what it shows in the demo', () => {
  for (const col of ['Main Quest', 'The Companions', 'College of Winterhold', 'Thieves Guild']) assert.ok(demo.quests.some(q => q.col === col && q.st === 'done'), col);
  assert.ok(demo.recs.filter(r => !r.missing.length).length >= 3); assert.ok(demo.quests.filter(q => q.st === 'done').every(q => q.when));
});
test('Solstheim needs The Way of the Voice in the normal game, not the later quest that Nordic Souls asks for', () => {
  assert.deepEqual(demo.recs.find(r => r.col === 'Dragonborn').missing, []); assert.equal(demo.quests.find(q => q.name === 'The Throat of the World').st, 'active');
});
test('progress never shows 100% too early, and ignores quests that can no longer be done', async () => {
  const { progress } = await import('../shared/ui.js');
  assert.deepEqual(progress({ done: 31, all: 317, failed: 1 }), { pct: 9, left: 285, next: 10, need: 1 });
  assert.equal(progress({ done: 299, all: 300 }).pct, 99); assert.deepEqual(progress({ done: 299, all: 300, failed: 1 }), { pct: 100, left: 0, next: 100, need: 0 });
  assert.deepEqual(progress({ done: 0, all: 6 }), { pct: 0, left: 6, next: 5, need: 1 }); assert.equal(progress({ done: 0, all: 0 }).left, 0);
});
test('the Skyrim quest list has only the game itself, without tips that are only true for Nordic Souls', async () => {
  const { questList } = await import('../src/web/tree.js'), flat = l => l.flatMap(k => k.lines.map(x => x.name)), game = questList(db, true), all = questList(db);
  for (const col of ['Main Quest', 'Dawnguard', 'Dragonborn', 'Creation Club']) assert.ok(flat(game).includes(col), col);
  for (const col of ['VIGILANT', 'Inigo', 'Short quest mods', 'More to Say']) assert.ok(flat(all).includes(col) && !flat(game).includes(col), col);
  assert.deepEqual(game.map(k => k.kind), ['Guilds & stories', 'Official', 'Around Skyrim']); assert.ok(flat(game).includes('Saints & Seducers'));
  assert.ok(game.every(k => k.lines.every(l => l.quests.every(q => !q.hint))));
});
test('every guide has a page and a share image, and the quest names in the Daedric guide are right', async () => {
  const { GUIDES } = await import('../src/web/guides.js'), at = f => new URL(`../${f}`, import.meta.url);
  for (const g of GUIDES) { assert.ok(fs.existsSync(at(`src/pages${g.path}.astro`)), g.path); assert.ok(fs.existsSync(at(`public/social/${g.path.split('/').pop()}.jpg`)), g.path); }
  const page = fs.readFileSync(at('src/pages/guides/skyrim-daedric-quests.astro'), 'utf8').replaceAll('’', "'"), names = demo.quests.filter(q => q.col === 'Daedric Quests').map(q => q.name);
  assert.equal(names.length, 15); for (const n of names) assert.ok(page.includes(`['${n}'`) , n);
});

test("Heart's Toll shows as not started, in progress and done, and only with the mod installed", async () => {
  const { pageData } = await import('../shared/track.js'), key = "heart's toll - quest mod.esp:407";
  const page = (fl, stages, obj, light = ["Heart's Toll - Quest Mod.esp"]) => pageData({ db: db.map, save: { header: { name: 'T', level: 10, race: 'NordRace', location: '', saveNumber: 1 }, stats: {}, full: ['Skyrim.esm'], light, quests: [{ key, fl, stages, obj, text: {}, globals: {} }] }, file: { f: 'a.ess', t: 1 }, name: db.name, global: db.global, list: { name: 'L', nordic: true }, saves: 1 }).quests.find(q => q.id === key);
  assert.equal(page(273, {}, {}).st, 'ready'); const now = page(273, { 5: 1, 10: 0 }, {}); assert.equal(now.st, 'active'); assert.match(now.note, /Tia/);
  assert.deepEqual(page(273, { 5: 1, 45: 1 }, { 45: 1 }).obj, [{ t: 'Speak to Varro', s: 'open' }]); assert.equal(page(275, { 55: 1 }, { 45: 3 }).st, 'done'); assert.equal(page(273, {}, {}, []), undefined);
});
