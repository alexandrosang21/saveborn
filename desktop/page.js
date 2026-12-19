// Desktop side of the page: choosing the modlist, and reloading when a new save appears.
import { E, mount, show } from '/ui.js';
const $ = s => document.querySelector(s), api = async (u, o) => (await fetch(u, o)).json();
let D, setting = false;
mount({
  root: $('#app'), actions: '<button class="btn" data-setup>Change modlist</button>',
  dates: d => d.scanning ? '<p class="note">Reading your older saves for dates. The first time takes about half a minute.</p>' : '',
  foot: d => `<span>Saveborn ${E(d.version)}</span><span>Modlist: ${E(d.list.name)}</span><a href="https://github.com/alexandrosang21/saveborn" target="_blank" rel="noreferrer">GitHub</a>${d.funding ? `<a href="${E(d.funding)}" target="_blank" rel="noreferrer">Buy me a coffee</a>` : ''}`,
});
const reveal = app => { $('#msg').hidden = app; $('#app').hidden = !app; };
async function setup(err) {
  setting = true; reveal(false); $('#msg').textContent = 'Looking for your modlists…'; let f = []; try { f = (await api('/api/setup')).found || []; } catch { /* show the form anyway */ }
  $('#msg').innerHTML = `<div class="setup"><h1>Choose your modlist</h1><p class="mut">Saveborn only reads your files. It never changes your game, mods or saves.</p>${err ? `<p class="err" role="alert">${E(err)}</p>` : ''}${f.map(x => `<button class="pick" data-root="${E(x.root)}">${E(x.name)} <small>${E(x.root)}</small></button>`).join('')}<p>${f.length ? 'Not in the list? ' : 'No modlist was found automatically. '}Paste the folder that has ModOrganizer.ini in it:</p><form><input name="root" aria-label="Modlist folder" placeholder="C:\\Modlists\\NordicSouls"><button class="btn btn-main">Use this folder</button></form>${D ? '<p><button class="btn" data-back>Back to my quests</button></p>' : ''}</div>`;
}
async function choose(root) {
  $('#msg').textContent = 'Reading your modlist and newest save…'; let r;
  try { r = await api('/api/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ root }) }); } catch (e) { r = { error: e.message }; }
  if (r.error) return setup(r.error); D = undefined; setting = false; load();
}
document.addEventListener('submit', e => { e.preventDefault(); choose(e.target.root.value); });
document.addEventListener('click', e => { const b = e.target.closest('[data-root],[data-setup],[data-back]'); if (!b) return; if (b.dataset.root) choose(b.dataset.root); else if ('setup' in b.dataset) setup(); else { setting = false; reveal(true); } });
async function load() { try { const r = await api('/api/data'); if (setting) return; if (r.setup) return setup(); if (r.error) throw Error(r.error); D = r; reveal(true); show(D); } catch (e) { if (!D) setup(e.message); } }
load(); setInterval(async () => { if (setting) return; try { const k = await api('/api/key'); if (!D || k.key !== D.key || k.scanning !== D.scanning) load(); } catch { /* the app was closed */ } }, 5000);
