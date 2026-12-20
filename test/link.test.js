import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { demoData } from '../shared/demo.js';
import { fingerprint, listOf, pack, unpack } from '../shared/link.js';
import { openDb } from '../src/web/db.js';
const db = openDb(JSON.parse(fs.readFileSync(new URL('../data/nordic-souls.json', import.meta.url))));
const demo = demoData(db, Date.UTC(2026, 0, 31, 12)), given = { db: db.map, name: db.name, global: db.global, list: db.list, inflate: inflateRawSync };
const send = (data, more) => pack({ data, db: db.map, deflate: deflateRawSync, ...more });
const facts = (d, dates = true) => d.quests.map(q => [q.id, q.name, q.st, q.st === 'active' && q.obj, dates && q.when && new Date(q.when).toDateString()]);
test('the phone shows the same quests, steps, dates and suggestions as the PC', () => {
  const pins = [demo.quests[3].id, demo.quests[40].id], code = send(demo, { pins }), phone = unpack({ code, ...given });
  assert.deepEqual(facts(phone.data), facts(demo)); assert.deepEqual(phone.data.recs, demo.recs); assert.deepEqual(phone.data.list, demo.list); assert.deepEqual(phone.pins.sort(), pins.sort());
  for (const k of ['name', 'level', 'race', 'location', 'saveNumber']) assert.equal(phone.data.character[k], demo.character[k]); assert.ok(phone.data.linked); assert.match(code, /^[\w-]+$/);
});
test('names that the save filled in travel along', () => {
  const key = [...db.map].find(([, m]) => demo.quests.some(q => q.id === m.owner.toLowerCase() + ':' + m.local) && m.objectives.some(o => /<Alias=/.test(o.text)))[0], m = db.map.get(key), data = structuredClone(demo), q = data.quests.find(x => x.id === key);
  const t = m.objectives.find(o => /<Alias=/.test(o.text)).text.replace(/<[^>]+>/g, 'Ysolda "Æ" (x)').replace(/\s+/g, ' ').trim(); q.st = 'active'; q.obj = [{ t, s: 'open' }];
  assert.deepEqual(unpack({ code: send(data), ...given }).data.quests.find(x => x.id === key).obj, [{ t, s: 'open' }]);
});
test('a code that gets too long loses its dates first, never a quest', () => {
  const full = send(demo).length, phone = unpack({ code: send(demo, { max: full - 1 }), ...given }).data;
  assert.deepEqual(facts(phone, false), facts(demo, false)); assert.ok(!phone.quests.some(q => q.when));
});
test('explains codes it cannot open', () => {
  const code = send(demo), other = new Map([...db.map].slice(1)); assert.equal(listOf(code), fingerprint(db.map)); assert.notEqual(listOf(code), fingerprint(other)); assert.equal(listOf('%'), '');
  assert.throws(() => unpack({ code: '', ...given }), /not complete/); assert.throws(() => unpack({ code: '%%%', ...given }), /not complete/); assert.throws(() => unpack({ code: code.slice(0, 40), ...given }), /damaged/);
  assert.throws(() => unpack({ code, ...given, db: other }), /another version/); assert.throws(() => unpack({ code: 'x'.repeat(9000), ...given }), /not complete/);
});
