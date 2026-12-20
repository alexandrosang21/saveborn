// The journal inside Skyrim. The plugin calls saveborn(json) each time the player opens it.
import { deflateSync } from 'fflate';
import list from '../../data/nordic-souls.json';
import { liveData } from '../../shared/live.js';
import { pack } from '../../shared/link.js';
import { drawCode } from '../../shared/qr.js';
import { mount, planned, setPlan, show } from '../../shared/ui.js';
import { openDb } from '../../src/web/db.js';
const $ = s => document.querySelector(s), web = openDb(list); let D, planRead = false;
mount({
  root: $('#app'), scroller: $('#app'), offline: true, without: ['finished'],
  actions: '<button class="btn" data-do="phone">Take it to your phone</button><button class="btn btn-main" data-do="close">Close</button>',
  foot: () => '<span>Saveborn only reads your quests. It never changes your game.</span><span>saveborn.com</span>',
});
const close = () => window.sbClose?.('');
const acts = {
  close, done: () => $('#phone').close(),
  phone() {
    const other = new Set(D.quests.filter(q => !web.map.has(q.id)).map(q => q.by)).size;
    drawCode($('#code'), 'https://saveborn.com/#p=' + pack({ data: D, db: web.map, pins: planned(), deflate: b => deflateSync(b, { level: 9 }) }));
    $('#phone-note').textContent = other ? `${other} of your mods ${other === 1 ? 'is' : 'are'} not on the website yet, so ${other === 1 ? 'its quests stay' : 'their quests stay'} in the game.` : ''; $('#phone').showModal();
  },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) acts[b.dataset.do](); if (e.target.closest('[data-pin]')) window.sbKeep?.(JSON.stringify(planned())); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#phone').open) close(); });
window.saveborn = json => {
  const game = JSON.parse(json); if (!planRead) { planRead = true; try { setPlan(JSON.parse(game.plan || '[]')); } catch { /* an unreadable plan starts empty */ } }
  if ($('#phone').open) $('#phone').close(); D = liveData(game, web.map); show(D);
};
