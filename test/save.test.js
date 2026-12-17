const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), os = require('os');
const { readSave } = require('../src/save.js');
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
  const f = path.join(os.tmpdir(), `qt-${process.pid}.ess`); fs.writeFileSync(f, save());
  try {
    const s = readSave(f); assert.equal(s.header.name, 'Tester'); assert.equal(s.header.level, 9); assert.deepEqual([s.full, s.light], [['Skyrim.esm'], ['Small.esl']]);
    assert.ok(s.endOk); assert.equal(s.stats['Dungeons Cleared'], 7); assert.equal(s.quests.length, 2);
    const [a, b] = s.quests; assert.equal(a.key, 'skyrim.esm:' + 0x1234); assert.equal(a.fl, 3); assert.deepEqual(a.stages, { 200: 1 }); assert.deepEqual(a.obj, { 10: 3 }); assert.equal(b.fl, 1); assert.deepEqual(b.obj, { 10: 1 });
  } finally { fs.unlinkSync(f); }
});
