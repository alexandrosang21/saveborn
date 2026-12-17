import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qt-')); process.env.QT_HOME = path.join(tmp, 'home'); delete process.env.NS_SAVES; delete process.env.NS_ROOT;
const C = await import('../desktop/config.js');
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
function list(name, { game = 'Skyrim Special Edition', extra = '', files = ['modlist.txt', 'loadorder.txt'], settings = '' } = {}) {
  const root = path.join(tmp, name), prof = path.join(root, 'profiles', 'Main'); fs.mkdirSync(prof, { recursive: true });
  fs.writeFileSync(path.join(root, 'ModOrganizer.ini'), `[General]\ngameName=${game}\nselected_profile=@ByteArray(Main)\n${extra}`);
  for (const f of files) fs.writeFileSync(path.join(prof, f), ''); if (settings) fs.writeFileSync(path.join(prof, 'settings.ini'), settings); return root;
}
test('ini values: byte arrays, escaped backslashes and non-English letters', () => {
  const i = C.parseIni('[General]\ngamePath=@ByteArray(C:\\\\Games\\\\Game Root)\nselected_profile=@ByteArray(\\xce\\x91 list)\n');
  assert.equal(i['General/gamePath'], 'C:\\Games\\Game Root'); assert.equal(i['General/selected_profile'], 'Α list');
});
test('reads a modlist and recognises Nordic Souls', () => {
  const i = C.instance(list('Nordic Souls')); assert.equal(i.profile, 'Main'); assert.ok(i.nordic); assert.ok(!C.instance(list('Other')).nordic);
});
test('uses the profile folder when the profile keeps its own saves', () => {
  const r = list('Local', { settings: '[General]\nLocalSaves=true\n' }); assert.equal(C.instance(r).saves, path.join(r, 'profiles', 'Main', 'saves'));
});
test('honours a moved mods folder', () => {
  const r = list('Moved', { extra: '[Settings]\nbase_directory=big\nprofiles_directory=profiles\nmod_directory=%BASE_DIR%/m\n' }); assert.equal(C.instance(r).mods, path.join(r, 'big', 'm'));
});
test('explains unusable folders', () => {
  assert.throws(() => C.instance(tmp), /no ModOrganizer\.ini/); assert.throws(() => C.instance(list('Fallout', { game: 'Fallout 4' })), /not a Skyrim/);
  assert.throws(() => C.instance(list('Fresh', { files: ['modlist.txt'] })), /no loadorder\.txt/);
});
test('remembers the chosen modlist', () => { const r = list('Pick'); C.choose(r); assert.equal(C.current().root, path.resolve(r)); });
