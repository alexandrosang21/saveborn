// Website side of the page: reads dropped saves in the browser. Nothing is ever sent anywhere; public/_headers enforces it.
import { deflateSync, inflateSync, unzlibSync } from 'fflate';
import { readSave } from '../../shared/save.js';
import { applyDates, fileInfo, pageData, remember } from '../../shared/track.js';
import { demoData } from '../../shared/demo.js';
import { fingerprint, listOf, pack, unpack } from '../../shared/link.js';
import { E, LS, mount, setPlan, show } from '../../shared/ui.js';
import { openDb } from './db.js';
import dbUrl from '../../data/nordic-souls.json?url';
import demoView from '../assets/demo-header.webp?url';
const $ = s => document.querySelector(s), tick = () => new Promise(r => setTimeout(r)), app = $('#app'), funding = app.dataset.funding;
const FOLLOWING = 'Following your saves folder. New saves show up here by themselves.';
const LANDING = ['#home', '#how', '#reads', '#private']; // addresses that belong to the landing page, also when a save is loaded
let mine = LS('last'), D = mine, busy = false, folder, lastKey, timer;

mount({
  root: app,
  actions: `<button class="btn btn-main" data-do="open" data-label></button><button class="btn" data-do="follow" hidden></button><button class="btn on-pc" data-do="phone">Take it to your phone</button><button class="btn" data-do="leave" hidden></button>`,
  dates: d => d.demo || d.linked ? '' : '<p class="lede">Dates missing? Add your older saves, and each quest gets the date of the first save where it was done. <button class="link" data-do="older">Add older saves</button></p>',
  foot: d => `<span>${d.demo ? 'The demo character is made up.' : d.linked ? 'This came from your PC. Scan a new code there after you play.' : 'Your save stays in this browser.'}</span><span>Saveborn is still being tested, so a quest may show the wrong state.</span><a href="#home">About Saveborn</a>${d.demo ? '' : '<button data-do="forget">Forget my data</button>'}<a href="https://github.com/alexandrosang21/saveborn/issues/new/choose" target="_blank" rel="noreferrer">Send feedback</a><a href="https://github.com/alexandrosang21/saveborn" target="_blank" rel="noreferrer">GitHub</a>${funding ? `<a href="${E(funding)}" target="_blank" rel="noreferrer">Buy me a coffee</a>` : ''}`,
});
const say = (t, err) => { for (const n of document.querySelectorAll('[data-status]')) { n.textContent = t; n.classList.toggle('err', !!err); } };
const working = on => { busy = on; document.body.classList.toggle('busy', on); };
const onLanding = () => !D || LANDING.includes(location.hash);
function render(move) {
  const landing = onLanding(), shown = !app.hidden;
  const swap = () => {
    $('#landing').hidden = !landing; app.hidden = landing; if (!landing) show(D);
    const set = (what, hidden, text) => { for (const b of document.querySelectorAll(`[data-do=${what}]`)) { b.hidden = hidden; if (text) b.textContent = text; } };
    set('follow', !window.showDirectoryPicker || !!timer, folder ? 'Keep following my saves folder' : 'Follow my saves folder');
    $('.acts [data-do=phone]').hidden = !!(D?.demo || D?.linked);
    set('leave', !D || D === mine, D?.demo ? 'Leave the demo' : 'Back to my own'); set('resume', !mine, mine && `Continue as ${mine.character.name}`); $('[data-label]').textContent = D?.demo ? 'Open your own save' : D?.linked ? 'Open a save' : 'Open a newer save';
    if (shown === landing) scrollTo(0, 0); if (landing && D && location.hash !== '#home') $(location.hash)?.scrollIntoView();
  };
  // the snow-to-journal move, only when the journal opens
  if (move && !shown && !landing && document.startViewTransition && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap); else swap();
}
// gives the browser's Back button a landing page to return to
const toJournal = () => { if (!location.hash) history.replaceState(0, '', '#home'); if (LANDING.includes(location.hash)) history.pushState(0, '', '#next'); };
addEventListener('hashchange', () => { if (location.hash.startsWith('#p=')) return void linked(); if (onLanding() || app.hidden) render(true); }); // inside the journal, shared/ui.js follows the address itself

let dbP; const database = () => dbP ||= fetch(dbUrl).then(r => { if (!r.ok) throw Error(); return r.json(); }).then(openDb)
  .catch(() => { dbP = undefined; throw Error('The quest list could not be loaded. Check your connection and try again.'); });

// the save's own screenshot, shrunk so it fits in localStorage
function shot(b, h) {
  try {
    const c = new OffscreenCanvas(h.shotW, h.shotH), x = c.getContext('2d'), im = x.createImageData(h.shotW, h.shotH); im.data.set(b.subarray(h.shotOff, h.bodyOff)); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0);
    const s = document.createElement('canvas'); s.width = Math.min(640, h.shotW); s.height = Math.round(s.width * h.shotH / h.shotW); s.getContext('2d').drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/jpeg', 0.8);
  } catch { return ''; }
}

// Reads saves oldest first, remembers when each quest was first seen done, and shows the newest one
async function read(files) {
  if (busy || !files.length) return false; const saves = files.filter(f => /\.ess$/i.test(f.name));
  if (!saves.length) { say(files.some(f => /\.skse$/i.test(f.name)) ? 'That is the .skse file. Choose the file with the same name that ends in .ess.' : 'That is not a Skyrim save. Choose a file that ends in .ess.', true); return false; }
  working(true); say(saves.length > 1 ? `Reading ${saves.length} saves…` : 'Reading your save…');
  try {
    const db = await database(), hist = LS('hist') || {}, list = saves.map(f => ({ ...fileInfo(f.name, f.lastModified), file: f })).sort((a, b) => a.t - b.t); let best, error, n = 0, bad = 0;
    for (const s of list) {
      try { const b = new Uint8Array(await s.file.arrayBuffer()), save = readSave(b, unzlibSync); s.char ||= save.header.name; hist[s.char] = remember(hist[s.char], save, db.map, s); best = { s, save, b }; } catch (e) { error = e; bad++; }
      if (++n % 10 === 0) say(`Read ${n} of ${list.length} saves…`); await tick();
    }
    if (!best) throw error instanceof RangeError ? Error('The save is damaged or not completely written.') : error;
    LS('hist', hist); const { s, save, b } = best, before = mine?.char === s.char && mine.savedAt < s.t && new Set(mine.quests.filter(q => q.st === 'done').map(q => q.id));
    if (mine && mine.char === s.char && mine.savedAt > s.t) applyDates(mine, hist[mine.char]); // only older saves were added
    else mine = { ...pageData({ db: db.map, save, file: s, name: db.name, global: db.global, list: { name: db.list, nordic: true }, hist: hist[s.char], saves: list.length }), char: s.char, shot: shot(b, save.header) };
    D = mine; LS('last', mine); toJournal(); render(true); const fresh = before ? mine.quests.filter(q => q.st === 'done' && !before.has(q.id) && !q.radiant) : [];
    say(bad ? `${bad} of ${list.length} saves could not be read and were skipped.` : fresh.length ? `Welcome back. You finished ${fresh.length} more ${fresh.length === 1 ? 'quest' : 'quests'} since last time: ${fresh.slice(0, 3).map(q => q.name).join(', ')}${fresh.length > 3 ? ` and ${fresh.length - 3} more` : ''}.` : list.length > 1 ? `Read ${list.length} saves.` : ''); return true;
  } catch (e) { say(e.message, true); return false; } finally { working(false); }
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
  if (!s || s.f === lastKey) return; if (mine?.key === s.f) { lastKey = s.f; return say(FOLLOWING); }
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
  const c = mine?.char, seen = new Set(LS('hist')?.[c]?.seen), l = (await folderSaves()).filter(s => (s.char || c) === c && !seen.has(s.f));
  if (!l.length) return say('All your older saves have been read.'); read(await Promise.all(l.map(s => s.h.getFile())));
}

async function demo() {
  if (busy) return; working(true); say('Opening the demo…');
  try { D = { ...demoData(await database()), shot: demoView }; toJournal(); say(''); render(true); } catch (e) { say(e.message, true); } finally { working(false); }
}
// --- from the PC to the phone: a QR code with the quest progress in the part of the address that browsers never send ---
async function phone() {
  if (busy || !D || D.demo) return; working(true); const box = $('#phone');
  try {
    const [db, { drawCode }] = await Promise.all([database(), import('../../shared/qr.js')]), link = `${location.origin}/#p=${pack({ data: D, db: db.map, pins: LS('pins') || [], deflate: b => deflateSync(b, { level: 9 }) })}`;
    drawCode($('#code'), link); box.dataset.link = link; $('[data-do=link]').textContent = 'Copy a link instead'; box.showModal();
  } catch (e) { say(e.message || 'The code could not be made. Check your connection and try again.', true); } finally { working(false); }
}
async function link(b) { try { await navigator.clipboard.writeText($('#phone').dataset.link); b.textContent = 'Link copied'; } catch { b.textContent = 'Your browser did not allow copying'; } }
async function linked() { // this page was opened with such a code
  const code = location.hash.slice(3); history.replaceState(0, '', '#home'); working(true); say('Opening your quests…');
  try {
    let db = await database(); const from = listOf(code);
    // a page that stayed open or an older mod may use an earlier quest list. Those are kept in public/lists
    if (/^[0-9a-f]{4}$/.test(from) && from !== fingerprint(db.map)) { const r = await fetch(`/lists/${from}.json`).catch(() => {}); if (r?.ok) db = openDb(await r.json()); }
    const { data, pins } = unpack({ code, db: db.map, name: db.name, global: db.global, list: db.list, inflate: b => inflateSync(b) }), own = mine && !mine.linked;
    D = data; if (!own) { mine = data; LS('last', mine); setPlan(pins); } toJournal(); render(true); say(own ? 'These quests came with a link. Your own are still here and have not changed.' : '');
  } catch (e) { say(e.message, true); } finally { working(false); }
}
function leave() { D = mine; say(''); if (D) render(); else { history.pushState(0, '', '#home'); render(); } }
function resume() { D = mine; toJournal(); render(true); }
const pick = () => { const i = $('#file'); i.value = ''; i.click(); };
async function copy(b) { try { await navigator.clipboard.writeText($('#path').textContent); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 2000); } catch { getSelection().selectAllChildren($('#path')); } }
function forget() { clearInterval(timer); for (const k of Object.keys(localStorage)) if (k.startsWith('qt_')) localStorage.removeItem(k); indexedDB.deleteDatabase('quest-tracker'); location.replace(location.pathname); }
const actions = { phone, link, close: () => $('#phone').close(), open: pick, follow, older, copy, forget, demo, leave, resume };
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](b); });
$('#file').addEventListener('change', e => read([...e.target.files]));
let depth = 0; const over = on => document.body.classList.toggle('over', on), hasFiles = e => e.dataTransfer?.types.includes('Files');
document.addEventListener('dragenter', e => { if (hasFiles(e)) { depth++; over(true); } });
document.addEventListener('dragleave', e => { if (hasFiles(e) && --depth <= 0) { depth = 0; over(false); } });
document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); depth = 0; over(false); read([...e.dataTransfer.files]); });

render(); if (location.hash.startsWith('#p=')) linked();
if (window.showDirectoryPicker) idb('readonly', s => s.get('folder')).then(async h => { if (!h) return; folder = h; if ((await h.queryPermission({ mode: 'read' })) === 'granted') start(); else render(); }).catch(() => {});
