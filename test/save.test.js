import test from 'node:test';
import assert from 'node:assert';
import { readSave } from '../shared/save.js';
import { applyDates, fileInfo, pageData, remember } from '../shared/track.js';
const u8 = n => Buffer.from([n]), u16 = n => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }, u32 = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; };
const ws = s => Buffer.concat([u16(Buffer.byteLength(s)), Buffer.from(s)]), cat = (...a) => Buffer.concat(a);
const literal = b => { const n = b.length - 15, ext = []; let r = n; while (r >= 255) { ext.push(255); r -= 255; } ext.push(r); return cat(u8(0xf0), Buffer.from(ext), b); }; // LZ4 block with literals only
function save() { // a made-up save with one finished quest and one running quest
  const quest = (ref, state, stage, obj) => { const d = cat(u16(state), u8(1 << 2), u16(stage), u8(1), u8(1 << 2), u32(10), u32(obj)); return cat(Buffer.from([0x40 | ref >> 16, ref >> 8 & 255, ref & 255]), u32(0xa0000002), u8(8), u8(1), u8(d.length), u8(0), d); };
  const forms = cat(quest(0x1234, 3, 200, 3), quest(0x5678, 1, 10, 1)), plugins = cat(u8(1), ws('Skyrim.esm'), u16(1), ws('Small.esl'));
  const stats = cat(u32(1), ws('Dungeons Cleared'), u8(1), u32(7)), g1 = cat(u32(0), u32(stats.length), stats), ids = cat(u32(0));
  const head = cat(u8(78), u32(plugins.length), plugins), g1Off = head.length + 100, cf = g1Off + g1.length, g3 = cf + forms.length;
  const body = cat(head, ...[g3, 0, g1Off, cf, cf, g3, 1, 0, 0, 2].map(u32), Buffer.alloc(60), g1, forms, ids), packed = literal(body);
  return cat(Buffer.from('TESV_SAVEGAME'), u32(0), u32(12), u32(42), ws('Tester'), u32(9), ws('Whiterun'), ws('1.2.3'), ws('NordRace'), u16(0), Buffer.alloc(16), u32(1), u32(1), u16(2), Buffer.alloc(4), u32(body.length), u32(packed.length), packed);
}
test('reads header, plugins, stats and quest states', () => {
  const s = readSave(save()); assert.equal(s.header.name, 'Tester'); assert.equal(s.header.level, 9); assert.deepEqual([s.full, s.light], [['Skyrim.esm'], ['Small.esl']]);
  assert.ok(s.endOk); assert.equal(s.stats['Dungeons Cleared'], 7); assert.equal(s.quests.length, 2);
  const [a, b] = s.quests; assert.equal(a.key, 'skyrim.esm:' + 0x1234); assert.equal(a.fl, 3); assert.deepEqual(a.stages, { 200: 1 }); assert.deepEqual(a.obj, { 10: 3 }); assert.equal(b.fl, 1); assert.deepEqual(b.obj, { 10: 1 });
});
test('explains files it cannot read', () => {
  assert.throws(() => readSave(Buffer.alloc(500)), /not a Skyrim save/); assert.throws(() => readSave(save().subarray(0, -20)), /not completely written/);
  const old = save(); old.writeUInt32LE(9, 17); assert.throws(() => readSave(old), /2011/);
});
const meta = (local, edid, name) => ({ owner: 'Skyrim.esm', local, edid, name, type: 8, objectives: [{ i: 10, text: 'Do it' }], aliases: {} });
const db = new Map([meta(0x1234, 'TestA', 'First'), meta(0x5678, 'TestB', 'Second'), { ...meta(1, 'TestC', 'Other mod'), owner: 'Absent.esp' }].map(q => [q.owner.toLowerCase() + ':' + q.local, q]));
const page = hist => pageData({ db, save: readSave(save()), file: fileInfo('Save1_0000ABCD_0_x_Tamriel_000100_20260102030405_9_1.ess'), name: () => '', global: () => '', list: { name: 'L', nordic: true }, hist, saves: 1 });
test('works out quest progress and leaves out mods the save does not have', () => {
  const d = page(); assert.deepEqual(d.quests.map(q => [q.name, q.st]), [['First', 'done'], ['Second', 'active']]); assert.equal(d.list.mismatch, 1); assert.equal(d.list.nordic, false);
  assert.equal(d.savedAt, Date.UTC(2026, 0, 2, 3, 4, 5));
});
test('dates come from the earliest save, whatever order saves are added in', () => {
  const s = readSave(save()), none = { ...s, quests: [] }; let h = remember(undefined, s, db, { f: 'b', t: 200 }); let d = page(h);
  assert.ok(d.quests[0].before); assert.equal(d.quests[0].when, undefined);
  h = remember(h, s, db, { f: 'c', t: 300 }); h = remember(h, none, db, { f: 'a', t: 100 }); applyDates(d, h); assert.equal(d.quests[0].when, 200); assert.equal(d.quests[0].before, undefined); assert.equal(d.histFrom, 100);
});
test('tells an unmodded game from a modded one', () => {
  const s = readSave(save()), kind = (full, light) => pageData({ db, save: { ...s, full, light }, file: fileInfo('a.ess', 1), name: () => '', global: () => '', list: { name: 'L', nordic: true }, saves: 1 }).list.vanilla;
  assert.equal(kind(['Skyrim.esm', 'Update.esm', 'Dawnguard.esm', 'HearthFires.esm', 'Dragonborn.esm', 'ccBGSSSE001-Fish.esm'], ['ccBGSSSE037-Curios.esl', '_ResourcePack.esl']), true);
  assert.equal(kind(['Skyrim.esm'], ['Small.esl']), false);
});
test('says when Creation Club content is not in the quest list', () => {
  const s = readSave(save()), club = (full, light = [], nordic = true) => pageData({ db, save: { ...s, full, light }, file: fileInfo('a.ess', 1), name: () => '', global: () => '', list: { name: 'L', nordic }, saves: 1 }).list.club;
  assert.equal(club(['Skyrim.esm']), false); assert.equal(club(['Skyrim.esm'], ['ccBGSSSE037-Curios.esl', 'ccQDRSSE001-SurvivalMode.esl', '_ResourcePack.esl']), false); // these have no quests
  assert.equal(club(['Skyrim.esm', 'ccNEWSSE001-Something.esm']), true); assert.equal(club(['Skyrim.esm', 'Absent.esp', 'ccNEWSSE001-Something.esm']), false); // the whole modlist is here, so nothing is missing
});
test('suggestions only name Nordic Souls mods when the save is Nordic Souls', async () => {
  const { REC } = await import('../shared/rules.js'), mods = /UNSLAAD|VIGILANT|Extended Cut/, official = new Set(['Main Quest', 'Dawnguard', 'College of Winterhold', 'Dragonborn', 'Thieves Guild', 'The Companions', 'Daedric Quests', 'Dark Brotherhood']);
  for (const r of REC.filter(r => official.has(r.col))) assert.doesNotMatch(r.plain || r.why, mods, r.title);
});
