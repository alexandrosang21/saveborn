// Website side of the page: reads dropped saves in the browser. Nothing is ever sent anywhere; public/_headers enforces it.
import { unzlibSync } from 'fflate';
import { readSave } from '../../shared/save.js';
import { applyDates, fileInfo, pageData, remember } from '../../shared/track.js';
import { E, LS, mount, show } from '../../shared/ui.js';
import dbUrl from '../../data/nordic-souls.json?url';
const $ = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r)), funding = $('#app').dataset.funding;
const FOLLOWING = 'Following your saves folder. New saves show up here by themselves.';
let D = LS('last'), busy = false, folder, lastKey, timer;

mount({ foot: () => `<footer class="mut sm"><span>Your save stays in this browser</span><button data-do="forget">Forget my data</button><a href="https://github.com/alexandrosang21/quest-tracker" target="_blank" rel="noreferrer">GitHub</a>${funding ? `<a href="${E(funding)}" target="_blank" rel="noreferrer">Buy me a coffee</a>` : ''}</footer>` });
const say = (t, err) => { for (const n of document.querySelectorAll('[data-status]')) { n.textContent = t; n.classList.toggle('err', !!err); } };
function render() {
  $('#landing').hidden = !!D; $('#app').hidden = $('#bar').hidden = !D; if (D) show(D);
  for (const b of document.querySelectorAll('[data-do=follow]')) { b.hidden = !window.showDirectoryPicker || !!timer; b.textContent = folder ? 'Keep following my saves folder' : 'Follow my saves folder'; }
  for (const b of document.querySelectorAll('[data-do=older]')) b.textContent = timer ? 'Read all my older saves for dates' : 'Add older saves for dates';
}

let dbP; const database = () => dbP ||= fetch(dbUrl).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(j => ({
  map: new Map(j.quests.map(q => [q.owner.toLowerCase() + ':' + q.local, q])), list: j.list,
  name: k => { if (!k) return; const at = k.lastIndexOf(':'); return j.names[k.slice(0, at)]?.[(+k.slice(at + 1)).toString(36)]; }, global: k => j.globals[k],
})).catch(() => { dbP = undefined; throw Error('The quest list could not be loaded. Check your connection and try again.'); });

// the save's own screenshot, shrunk so it fits in localStorage
function shot(b, h) {
  try {
    const c = new OffscreenCanvas(h.shotW, h.shotH), x = c.getContext('2d'), im = x.createImageData(h.shotW, h.shotH); im.data.set(b.subarray(h.shotOff, h.bodyOff)); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0);
    const s = document.createElement('canvas'); s.width = 300; s.height = Math.round(300 * h.shotH / h.shotW); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/jpeg', 0.8);
  } catch { return ''; }
}

// Reads saves oldest first, remembers when each quest was first seen done, and shows the newest one
async function read(files) {
  if (busy || !files.length) return false; const saves = files.filter(f => /\.ess$/i.test(f.name));
  if (!saves.length) { say(files.some(f => /\.skse$/i.test(f.name)) ? 'That is the .skse file. Choose the file with the same name that ends in .ess.' : 'That is not a Skyrim save. Choose a file that ends in .ess.', true); return false; }
  busy = true; say(saves.length > 1 ? `Reading ${saves.length} saves…` : 'Reading your save…');
  try {
    const db = await database(), hist = LS('hist') || {}, list = saves.map(f => ({ ...fileInfo(f.name, f.lastModified), file: f })).sort((a, b) => a.t - b.t); let best, error, n = 0, bad = 0;
    for (const s of list) {
      try { const b = new Uint8Array(await s.file.arrayBuffer()), save = readSave(b, unzlibSync); s.char ||= save.header.name; hist[s.char] = remember(hist[s.char], save, db.map, s); best = { s, save, b }; } catch (e) { error = e; bad++; }
      if (++n % 10 === 0) say(`Read ${n} of ${list.length} saves…`); await tick();
    }
    if (!best) throw error instanceof RangeError ? Error('The save is damaged or not completely written.') : error;
    LS('hist', hist); const { s, save, b } = best;
    if (D && D.char === s.char && D.savedAt > s.t) applyDates(D, hist[D.char]); // only older saves were added
    else D = { ...pageData({ db: db.map, save, file: s, name: db.name, global: db.global, list: { name: db.list, nordic: true }, hist: hist[s.char], saves: list.length }), char: s.char, shot: shot(b, save.header) };
    LS('last', D); render(); say(bad ? `${bad} of ${list.length} saves could not be read and were skipped.` : list.length > 1 ? `Read ${list.length} saves.` : ''); return true;
  } catch (e) { say(e.message, true); return false; } finally { busy = false; }
}

// --- following the saves folder (Chrome and Edge): the browser keeps the permission, we keep the folder ---
const idb = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('quest-tracker', 1); o.onupgradeneeded = () => o.result.createObjectStore('kv'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const t = o.result.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => { ok(r.result); o.result.close(); }; t.onerror = () => no(t.error); };
});
async function folderSaves() {
  const l = []; for await (const [name, h] of folder.entries()) if (h.kind === 'file' && /\.ess$/i.test(name)) l.push({ ...fileInfo(name), h });
  for (const s of l) s.t ??= (await s.h.getFile()).lastModified; return l.sort((a, b) => b.t - a.t);
}
async function check() {
  if (busy) return; let s; try { [s] = await folderSaves(); } catch { stop(); say('The saves folder can no longer be read. Follow it again to keep updating.', true); return; }
  if (!s || s.f === lastKey) return; if (D?.key === s.f) { lastKey = s.f; return say(FOLLOWING); }
  let f; try { f = await s.h.getFile(); } catch { return; } // a save that is still being written is tried again next time
  if (await read([f])) { lastKey = s.f; say(FOLLOWING); }
}
function stop() { clearInterval(timer); timer = undefined; render(); }
function start() { clearInterval(timer); lastKey = undefined; timer = setInterval(check, 5000); render(); check(); }
async function follow() {
  if (folder) { if ((await folder.requestPermission({ mode: 'read' })) === 'granted') start(); return; }
  let h; try { h = await window.showDirectoryPicker({ id: 'skyrim-saves', startIn: 'documents', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') say('The browser could not open that folder. Drop your save here instead.', true); return; }
  folder = h; if (!(await folderSaves()).length) { folder = undefined; return say('There are no saves in that folder. Choose the one called Saves.', true); }
  idb('readwrite', s => s.put(h, 'folder')).catch(() => {}); start();
}
async function older() {
  if (!timer) { pick(); return say('You can select many saves at once with Ctrl+A.'); }
  const c = D?.char, seen = new Set(LS('hist')?.[c]?.seen), l = (await folderSaves()).filter(s => (s.char || c) === c && !seen.has(s.f));
  if (!l.length) return say('All your older saves have been read.'); read(await Promise.all(l.map(s => s.h.getFile())));
}

const pick = () => { const i = $('#file'); i.value = ''; i.click(); };
async function copy(b) { try { await navigator.clipboard.writeText($('#path').textContent); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 2000); } catch { getSelection().selectAllChildren($('#path')); } }
function forget() { clearInterval(timer); for (const k of Object.keys(localStorage)) if (k.startsWith('qt_')) localStorage.removeItem(k); indexedDB.deleteDatabase('quest-tracker'); location.replace(location.pathname); }
const actions = { open: pick, follow, older, copy, forget };
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](b); });
$('#file').addEventListener('change', e => read([...e.target.files]));
let depth = 0; const over = on => document.body.classList.toggle('over', on), hasFiles = e => e.dataTransfer?.types.includes('Files');
document.addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; over(true); } });
document.addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; over(false); } });
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; over(false); read([...e.dataTransfer.files]); });

render();
if (window.showDirectoryPicker) idb('readonly', s => s.get('folder')).then(async h => { if (!h) return; folder = h; if ((await h.queryPermission({ mode: 'read' })) === 'granted') start(); else render(); }).catch(() => {});
