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
