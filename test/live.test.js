import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { liveData } from '../shared/live.js';
import { openDb } from '../src/web/db.js';
const web = openDb(JSON.parse(fs.readFileSync(new URL('../data/nordic-souls.json', import.meta.url)))).map;
const quest = (owner, local, name, fl, steps, more = [{}, {}, {}, []]) => [owner, local, 'Q' + local, name, 8, fl, steps, ...more];
const game = (quests, plugins = ['Skyrim.esm', 'New Mod.esp']) => ({ name: 'T', level: 5, race: 'Nord', place: '', plugins, quests });
test('the game shows quests of mods the website has never heard of, under the name of the mod', () => {
  const d = liveData(game([quest('New Mod.esp', 1, 'Lost', 1, [[10, 1, 'Meet <Alias=Friend> (<Global=Found>/3)']], [{ Friend: 4 }, { 4: 'Jóhild' }, { Found: 2 }, []]), quest('Skyrim.esm', 9, 'Old', 2, [[10, 3, 'Done']])]), web);
  const q = d.quests.find(q => q.name === 'Lost'); assert.equal(q.st, 'active'); assert.deepEqual(q.obj, [{ t: 'Meet Jóhild (2/3)', s: 'open' }]); assert.equal(q.col, 'New Mod'); assert.ok(d.sections.includes(q.section));
  assert.equal(d.quests.find(q => q.name === 'Old').st, 'done'); assert.ok(d.live && !d.list.nordic && !d.list.mismatch);
});
test('quests that were never touched are locked, and waiting ones can be started', () => {
  const st = liveData(game([quest('New Mod.esp', 1, 'A', 0, [[10, 0, 'x']]), quest('New Mod.esp', 2, 'B', 17, [[10, 0, 'x']]), quest('New Mod.esp', 3, 'C', 0x40, [[10, 5, 'x']])]), web).quests.map(q => q.st);
  assert.deepEqual(st.sort(), ['failed', 'locked', 'ready']);
});
