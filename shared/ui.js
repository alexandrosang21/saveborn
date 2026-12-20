// The quest journal, used by the website and the Windows app. Call mount() once, then show(data).
const $ = (s, el = document) => el.querySelector(s);
export const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('qt_' + k)); localStorage.setItem('qt_' + k, JSON.stringify(v)); } catch { return null; } };

// Every quest is in one of these states. `help` is shown next to the quests, so nobody needs a legend.
export const STATE = {
  active: { label: 'In progress', help: 'You have started this one.' },
  ready: { label: 'Not started', help: 'Open to you, but you have not picked it up yet.' },
  locked: { label: 'Locked', help: 'Something else has to happen in your game first.' },
  failed: { label: 'Ended unfinished', help: 'The game closed this one before you finished it.' },
  done: { label: 'Done', help: 'You have finished this one.' },
};
const ORDER = Object.keys(STATE);
const SHAPE = { active: '<path class="f" d="M8 1.5 14.5 8 8 14.5z"/>', done: '<path class="c" d="m5.2 8.2 2 2 3.7-4.2"/>', failed: '<path class="x" d="m6 6 4 4m0-4-4 4"/>', locked: '<path class="x" d="M5.5 8h5"/>', ready: '' };
export const icon = st => `<svg class="ic ic-${st}" viewBox="0 0 16 16" aria-hidden="true"><path class="o" d="M8 1.5 14.5 8 8 14.5 1.5 8z"/>${SHAPE[st]}</svg>`;

let D, root, host;
let filter = 'all', search = '', selected, wanted, unfolded = false;
let showJobs = !!LS('rad'), hideLocked = !!LS('spoil'), onlyNow = !!LS('now');
let line; // the questline that is open under "What's left". null: closed by hand
const savedPlan = new Set(LS('pins') || []), demoPlan = new Set();
export const setPlan = ids => { savedPlan.clear(); for (const id of ids) savedPlan.add(id); LS('pins', [...savedPlan]); };
export const planned = () => [...savedPlan];
const plan = () => D.demo ? demoPlan : savedPlan; // looking around with the demo must not change the visitor's own plan
let wide; // is there room for the details beside the list?

// --- small helpers ---
const date = (t, o) => new Date(t).toLocaleDateString('en-GB', o); // the page is in English, so its dates are too
const day = t => date(t, { day: 'numeric', month: 'short', year: 'numeric' });
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : day(t); };
const counted = list => list.filter(q => !q.radiant && !q.branch);
const tally = list => { const l = counted(list), n = st => l.filter(q => q.st === st).length; return { done: n('done'), all: l.length, failed: n('failed') }; };
// How far along: whole percent (100 only when nothing is left) and the quests needed for the next step of five percent.
// Quests that the game closed for good don't count, or 100% could be out of reach.
export function progress({ done, all, failed = 0 }) {
  const can = all - failed, left = can - done, pct = can ? Math.floor(done / can * 100) : 0, next = left ? Math.min(100, (Math.floor(pct / 5) + 1) * 5) : 100;
  return { pct, left, next, need: Math.ceil(can * next / 100 - 1e-9) - done };
}
const quests = n => `${n} ${n === 1 ? 'quest' : 'quests'}`;
const inLine = col => D.quests.filter(q => q.col === col);
const bar = n => `<span class="bar" aria-hidden="true"><i style="width:${progress(n).pct}%"></i></span>`;
const title = q => hideLocked && q.st === 'locked' ? 'Hidden quest' : q.name;
const step = q => q.obj?.find(o => o.s === 'open')?.t;
const href = v => '#' + encodeURIComponent(v);
function view() {
  let v; try { v = decodeURIComponent(location.hash.slice(1)); } catch { v = ''; }
  return ['next', 'left', 'tree', 'all', 'plan', 'finished'].includes(v) || D.quests.some(q => q.col === v) ? v : 'next';
}
function walkthrough(q) {
  const page = encodeURIComponent(q.name.replace(/, part \d$/, '').replace(/ /g, '_')), from = q.by.toLowerCase();
  if (/^(skyrim|dawnguard|dragonborn|hearthfires)\.esm$|^cc/.test(from)) return `https://en.uesp.net/wiki/Skyrim:${page}`;
  if (from === 'bsheartland.esm') return `https://en.uesp.net/wiki/Beyond_Skyrim:Cyrodiil/${page}`;
  return `https://www.google.com/search?q=${encodeURIComponent(`skyrim "${q.col}" "${q.name}" quest walkthrough`)}`;
}

// --- one quest: a row in a list, and its details beside it (below it on small screens) ---
function row(q, mixed) {
  const small = [mixed && q.col !== q.name && q.col, q.radiant && 'repeatable'].filter(Boolean).join(', ');
  return `<button class="row is-${q.st}" data-quest="${E(q.id)}" aria-expanded="false">${icon(q.st)}<span class="row-name">${E(title(q))}${small ? `<small>${E(small)}</small>` : ''}</span><span class="row-state">${q.when ? `<span class="sr">Done on </span>${day(q.when)}` : STATE[q.st].label}</span></button>`;
}
function detail(q) {
  const hidden = hideLocked && q.st === 'locked', on = plan().has(q.id), when = q.when ? ` Finished on ${day(q.when)}.` : q.before ? ` Finished on or before ${day(D.histFrom)}, the date of the oldest save read.` : '';
  const parts = [`<p class="state is-${q.st}">${icon(q.st)}<b>${STATE[q.st].label}.</b> ${E(STATE[q.st].help)}${when}</p>`];
  if (q.hint && q.st !== 'done' && q.st !== 'active') parts.push(`<p><b>How to start:</b> ${E(q.hint)}</p>`);
  if (q.note) parts.push(`<p>${E(q.note)}</p>`);
  if (q.log?.length) parts.push(`<p>${E(q.log.at(-1))}</p>`);
  if (q.obj?.length) parts.push(`<ul class="steps">${q.obj.map(o => `<li class="step-${o.s}">${E(o.t)}${{ done: '<span class="sr">, done</span>', skip: ' <small>skipped</small>', fail: ' <small>failed</small>', open: ' <small>to do</small>' }[o.s] || ''}</li>`).join('')}</ul>`);
  const help = host.offline ? '' : `<a href="${E(walkthrough(q))}" target="_blank" rel="noreferrer">Look up a walkthrough (spoilers)</a>`;
  if (!hidden) parts.push(`<div class="detail-acts"><button class="btn" data-pin="${E(q.id)}" aria-pressed="${on}">${on ? 'Remove from my plan' : 'Add to my plan'}</button>${help}</div>`);
  return `<div class="detail"><div class="detail-in"><h3>${E(title(q))}</h3><p class="mut">${E(q.col)}</p>${parts.join('')}</div></div>`;
}
// groups: [[heading, help, quests]]. A list shows one quest's details at a time.
function list(groups, mixed) {
  const shown = groups.filter(g => g[2].length), n = shown.reduce((a, g) => a + g[2].length + (g[0] ? 1 : 0), 0);
  return `<div class="list" style="--n:${n}">${shown.map(([name, help, quests]) => (name ? `<div class="group"><h3>${E(name)} <span>${quests.length}</span></h3>${help ? `<p>${E(help)}</p>` : ''}</div>` : '') + quests.map(q => row(q, mixed)).join('')).join('')}</div>`;
}
function select(id, focus) {
  const box = $('.list', root); if (!box) return;
  $('.detail', box)?.remove(); for (const b of box.querySelectorAll('[aria-expanded=true]')) b.setAttribute('aria-expanded', 'false');
  selected = id; const b = [...box.querySelectorAll('[data-quest]')].find(x => x.dataset.quest === id); if (!b) { selected = undefined; return; }
  b.setAttribute('aria-expanded', 'true'); b.insertAdjacentHTML('afterend', detail(D.quests.find(q => q.id === id))); if (focus) b.focus();
}

// --- the six views ---
function suggestion(r, first) {
  const at = r.current && D.quests.find(q => q.col === r.col && q.name === r.current.name), to = at && ` href="${E(href(r.col))}" data-open="${E(at.id)}"`;
  const now = r.current && `<p class="here"><b>You are here:</b> <a${to}>${E(r.current.name)}</a></p><ul class="steps">${r.current.obj.map(t => `<li class="step-open">${E(t)}</li>`).join('')}</ul>`;
  return `<li class="rec${first ? ' rec-first' : ''}"><h3>${E(r.title)}</h3><p>${E(r.why)}</p>${now || (r.how ? `<p class="how">${E(r.how)}</p>` : '')}${r.missing.length ? `<p class="here"><b>Needs first:</b> ${E(r.missing.join(', '))}</p>` : ''}
    <p class="rec-go">${first ? `<a class="btn"${to || ` href="${E(href(r.col))}"`}>${at ? 'Show this quest' : 'Show the quests'}</a>` : ''}<span><a href="${E(href(r.col))}">${E(r.col)}</a>, ${r.done} of ${r.total} done</span></p></li>`;
}
function nextView() {
  const open = D.recs.filter(r => !r.missing.length), later = D.recs.filter(r => r.missing.length);
  const started = D.quests.filter(q => q.st === 'active').sort((a, b) => a.radiant - b.radiant || a.col.localeCompare(b.col));
  return `<h2>What to play next</h2><p class="lede">${D.list.nordic ? 'Picked from what your save has unlocked and the Nordic Souls quest requirements.' : 'Picked from what your save has unlocked.'}</p>
    ${open.length ? `<ol class="recs">${open.map((r, i) => suggestion(r, !i)).join('')}</ol>` : '<p class="empty">You have finished everything we would suggest. The full list is under <a href="#all">All quests</a>.</p>'}
    <section><h2>Already started</h2><p class="lede">${started.length ? 'Choose a quest to see which step you are on.' : 'You have no open quests in your journal.'}</p>${list([['', '', started]], true)}</section>
    ${later.length ? `<section><h2>Save these for later</h2><p class="lede">Good picks that need something else first.</p><ul class="recs">${later.map(r => suggestion(r)).join('')}</ul></section>` : ''}`;
}
// everything between this character and 100%, one questline at a time
const unfinished = list => counted(list).filter(q => q.st !== 'done' && q.st !== 'failed' && (!onlyNow || q.st !== 'locked'));
function leftView() {
  const n = tally(D.quests), all = counted(D.quests), many = st => all.filter(q => q.st === st).length, left = progress(n).left;
  const cols = lines().flatMap(g => g.cols).map(c => ({ ...c, list: unfinished(inLine(c.col)) })).filter(c => c.list.length), near = (a, b) => progress(a).left - progress(b).left || progress(b).pct - progress(a).pct;
  const groups = [['You have begun these', cols.filter(c => c.begun).sort(near)], ['Not begun yet', cols.filter(c => !c.begun)]].filter(g => g[1].length);
  if (line === undefined || (line && !cols.some(c => c.col === line))) line = groups[0]?.[1][0].col;
  const item = c => `<li><button class="left-line" data-line="${E(c.col)}" aria-expanded="${c.col === line}">${icon(c.begun ? 'active' : 'ready')}<span>${E(c.col)}</span><b>${onlyNow ? `${c.list.length} open now, ` : ''}${progress(c).left} left</b>${bar(c)}</button>${c.col === line ? list([['', '', c.list]]) : ''}</li>`;
  return `<h2>What’s left</h2><p class="lede">${left ? `<b>${quests(left)}</b> between you and 100%: ${many('active')} in progress, ${many('ready')} not started and ${many('locked')} locked.` : 'Nothing. You have finished every quest you can.'}${n.failed ? ` ${quests(n.failed)} that the game closed for good ${n.failed === 1 ? 'does' : 'do'} not count.` : ''}</p>
    <div class="checks"><label><input type="checkbox" data-c="now"${onlyNow ? ' checked' : ''}>Only what I can do now</label></div>
    ${groups.map(([name, l]) => `<section class="left"><h3>${name} <span>${l.length}</span></h3><ul>${l.map(item).join('')}</ul></section>`).join('') || (left ? '<p class="empty">Nothing you can do right now. Untick the box to see the locked quests.</p>' : '')}`;
}
function lines(v) {
  return D.sections.map(s => [s, [...new Set(D.quests.filter(q => q.section === s).map(q => q.col))].sort((a, b) => (b === 'Main Quest') - (a === 'Main Quest'))]).filter(([, cols]) => cols.length)
    .map(([s, cols]) => ({ section: s, cols: cols.map(col => ({ col, on: col === v, begun: inLine(col).some(q => q.st === 'active' || q.st === 'done'), ...tally(inLine(col)) })) }));
}
// every questline as a branch and every quest as a diamond that fills up
function treeView() {
  const groups = lines(), all = groups.flatMap(g => g.cols), full = all.filter(c => !progress(c).left), near = all.filter(c => c.done && progress(c).left).sort((a, b) => progress(a).left - progress(b).left || progress(b).pct - progress(a).pct).slice(0, 3);
  const gem = q => `<a class="gem is-${q.st}" href="${E(href(q.col))}" data-open="${E(q.id)}" data-name="${E(title(q))}, ${STATE[q.st].label.toLowerCase()}" tabindex="-1"></a>`;
  const branch = c => { const p = progress(c), st = !p.left ? 'done' : c.begun ? 'active' : 'ready';
    return `<li class="branch is-${st}"><a class="branch-name" href="${E(href(c.col))}">${icon(st)}<span>${E(c.col)}</span></a><div class="gems" aria-hidden="true">${counted(inLine(c.col)).map(gem).join('')}</div><p class="branch-sum"><b>${p.pct}%</b> <span>${c.done} of ${c.all}</span>${bar(c)}</p></li>`; };
  return `<h2>Quest tree</h2><p class="lede">Every diamond is a quest, and it fills up when you finish it. Choose one to open it.</p>
    <ul class="key">${['done', 'active', 'ready', 'locked', 'failed'].map(k => `<li>${icon(k)}${STATE[k].label}</li>`).join('')}</ul>
    ${near.length ? `<section class="near"><h3>Closest to 100%</h3><ul>${near.map(c => `<li><a href="${E(href(c.col))}">${E(c.col)}</a><span>${quests(progress(c).left)} left</span>${bar(c)}</li>`).join('')}</ul></section>` : ''}
    <p class="tree-full"><b>${full.length}</b> of <b>${all.length}</b> questlines complete</p>
    ${groups.map(g => { const n = tally(D.quests.filter(q => q.section === g.section)); return `<section class="limb"><h3>${E(g.section)} <span>${n.done} of ${n.all}, ${progress(n).pct}%</span></h3><ul>${g.cols.map(branch).join('')}</ul></section>`; }).join('')}`;
}
function questsView(v) {
  const groups = lines(v), all = v === 'all', quests = all ? D.quests : inLine(v), n = tally(quests);
  const side = `<nav class="lines" aria-label="Questlines"><a href="#all"${all ? ' aria-current="page"' : ''}>All quests<span>${tally(D.quests).done} of ${tally(D.quests).all}</span></a>${groups.map(g => `<h3>${E(g.section)}</h3>${g.cols.map(c => `<a href="${E(href(c.col))}"${c.on ? ' aria-current="page"' : ''} class="${c.all && c.done === c.all ? 'full' : ''}">${icon(c.all && c.done === c.all ? 'done' : c.begun ? 'active' : 'ready')}${E(c.col)}<span>${c.done} of ${c.all}</span></a>`).join('')}`).join('')}</nav>`;
  const pick = `<label class="lines-pick">Questline<select data-go><option value="all">All quests</option>${groups.map(g => `<optgroup label="${E(g.section)}">${g.cols.map(c => `<option${c.on ? ' selected' : ''} value="${E(c.col)}">${E(c.col)} (${c.done} of ${c.all})</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  const listed = quests.filter(q => showJobs || !q.radiant || q.st === 'active'), jobs = quests.some(q => q.radiant), now = !all && quests.find(q => q.st === 'active' && !q.radiant);
  const states = [['all', 'All', listed.length], ...ORDER.map(k => [k, STATE[k].label, listed.filter(q => q.st === k).length])].filter(([k, , c]) => c || filter === k);
  return `<div class="journal">${side}<div class="book">${pick}<h2>${all ? 'All quests' : E(v)}</h2><p class="lede">${n.done} of ${n.all} done, ${progress(n).pct}%.${now ? ` You are on <b>${E(now.name)}</b>.` : ''}</p>${bar(n)}
    <div class="tools"><input type="search" placeholder="Search by name" aria-label="Search quests" value="${E(search)}"><div class="seg" role="group" aria-label="Show">${states.map(([k, t, c]) => `<button data-f="${k}" aria-pressed="${filter === k}">${t}${k === 'all' ? '' : ` <span>${c}</span>`}</button>`).join('')}</div>
    </div><div id="found">${found(v)}</div><div class="checks">${jobs ? `<label><input type="checkbox" data-c="rad"${showJobs ? ' checked' : ''}>Show repeatable jobs</label>` : ''}<label><input type="checkbox" data-c="spoil"${hideLocked ? ' checked' : ''}>Hide names of locked quests</label></div></div></div>`;
}
function found(v) {
  const all = v === 'all', words = search.trim().toLowerCase(), story = !all && (all ? D.quests : inLine(v))[0]?.section !== 'Around Skyrim';
  const l = (all ? D.quests : inLine(v)).filter(q => (showJobs || !q.radiant || q.st === 'active') && (filter === 'all' || q.st === filter) && (!words || (title(q) + ' ' + q.col).toLowerCase().includes(words)));
  if (!l.length) return `<p class="empty">No quests match.${words || filter !== 'all' ? ' <button class="link" data-clear>Clear search and filter</button>' : ''}</p>`;
  // a questline reads in story order; long mixed lists are grouped by state instead
  if (story && filter === 'all') {
    // what is already finished at the start of a story folds away, so the quest you are on comes first
    const past = l.findIndex(q => q.st !== 'done'); if (words || unfolded || past < 3) return list([['', '', l]]);
    return `<button class="fold" data-unfold>${icon('done')}<span>${past} finished quests</span><span class="link">Show them</span></button>${list([['', '', l.slice(past)]])}`;
  }
  return list(ORDER.map(k => [STATE[k].label, { active: 'You have started these.', ready: 'Open to you, but not picked up yet.', locked: 'Something else has to happen in your game first.', failed: 'The game closed these before you finished them.', done: '' }[k], l.filter(q => q.st === k).sort((a, b) => (b.when || 0) - (a.when || 0))]), all);
}
function planView() {
  const l = D.quests.filter(q => plan().has(q.id)), open = l.filter(q => q.st !== 'done'), done = l.filter(q => q.st === 'done');
  return `<h2>My plan</h2><p class="lede">Quests you picked to do soon.</p>${l.length ? list([[done.length ? 'Still to do' : '', '', open], ['Done', '', done]], true)
    : '<p class="empty">Nothing here yet. Open any quest under <a href="#all">All quests</a> and choose “Add to my plan”.</p>'}`;
}
function finishedView() {
  const l = D.quests.filter(q => q.when).sort((a, b) => b.when - a.when), undated = counted(D.quests).filter(q => q.st === 'done' && !q.when).length, months = new Map();
  for (const q of l) { const m = date(q.when, { month: 'long', year: 'numeric' }); months.set(m, [...(months.get(m) || []), q]); }
  return `<h2>Finished quests</h2><p class="lede">When you finished each quest, worked out by comparing your saves.</p>${host.dates?.(D) || ''}
    ${[...months].map(([m, quests]) => `<section class="month"><h3>${E(m)}</h3><ol>${quests.map(q => `<li><time>${date(q.when, { day: 'numeric', month: 'short' })}</time><span><a href="${E(href(q.col))}" data-open="${E(q.id)}">${E(q.name)}</a></span><a href="${E(href(q.col))}">${E(q.col)}</a></li>`).join('')}</ol></section>`).join('')}
    ${undated ? `<p class="mut">${undated} more ${undated === 1 ? 'quest was' : 'quests were'} finished on or before ${D.histFrom ? day(D.histFrom) : 'your oldest save'}, so the exact day is not known.</p>` : ''}`;
}

// --- drawing ---
let filled = 0; // how full the big bar was, so it can grow from there
function head() {
  const c = D.character, n = tally(D.quests), p = progress(n), s = D.stats, pic = D.shot ? E(D.shot) : '';
  $('.who', root).innerHTML = `${pic ? `<img src="${pic}" alt="${D.demo ? 'Northern lights at night' : 'Screenshot from your newest save'}">` : ''}
    <div class="who-id"><h1>${E(c.name)}</h1><p>Level ${c.level} ${E(c.race)}${c.location ? (D.live ? ', in ' : ', last seen in ') + E(c.location) : ''}</p><p class="mut">${D.demo ? 'Demo character, made up to show how this works' : D.live ? 'Live from your game' : `Save ${c.saveNumber}, ${ago(D.savedAt)}`}</p></div>
    <div class="who-sum"><p><b class="pct">${p.pct}%</b> <span><b>${n.done}</b> of <b>${n.all}</b> quests done</span></p>
      <span class="bar big" role="progressbar" aria-label="Quests done" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.pct}"><i style="width:${filled}%"></i></span>
      <p>${p.left ? `<b>${p.need}</b> more ${p.need === 1 ? 'quest' : 'quests'} to reach ${p.next}%` : 'You have finished every quest you can.'}</p>${D.live ? '' : `<p class="mut">${s['Dungeons Cleared'] ?? 0} dungeons cleared, ${s['Locations Discovered'] ?? 0} places found</p>`}</div>`;
  if (filled !== p.pct) { const i = $('.big i', root); i.offsetWidth; i.style.width = (filled = p.pct) + '%'; }
}
function tabs(v) {
  const n = D.quests.filter(q => plan().has(q.id) && q.st !== 'done').length, on = ['next', 'left', 'tree', 'plan', 'finished'].includes(v) ? v : 'all';
  $('.tabs', root).innerHTML = [['next', 'What next'], ['left', 'What’s left'], ['tree', 'Quest tree'], ['all', 'All quests'], ['plan', 'My plan' + (n ? ` <span>${n}</span>` : '')], ['finished', 'Finished']].filter(([k]) => !host.without?.includes(k)).map(([k, t]) => `<a href="#${k}"${k === on ? ' aria-current="page"' : ''}>${t}</a>`).join('');
}
function draw() {
  const v = view(), active = document.activeElement, keep = ['f', 'pin', 'c', 'line'].map(k => active?.dataset?.[k] && `[data-${k}="${CSS.escape(active.dataset[k])}"]`).find(Boolean), scroll = $('.lines', root)?.scrollTop || 0;
  head(); tabs(v);
  const unknown = D.list.mismatch && !D.list.vanilla ? `<p class="note">You play with mods that this page does not know yet. Skyrim’s own quests are all here, but quests from those mods are missing.</p>` : D.list.club ? `<p class="note">You have Creation Club content that this page does not know yet, so a few of its quests may be missing.</p>` : '';
  $('main', root).innerHTML = unknown + (v === 'next' ? nextView() : v === 'left' ? leftView() : v === 'tree' ? treeView() : v === 'plan' ? planView() : v === 'finished' ? finishedView() : questsView(v));
  $('footer', root).innerHTML = host.foot(D);
  const side = $('.lines', root); if (side) side.scrollTop = scroll;
  open(); if (keep) $(keep, root)?.focus();
}
// keeps the chosen quest open, or opens the most useful one when there is room beside the list
function open() {
  const rows = [...root.querySelectorAll('[data-quest]')]; if (rows.some(b => b.dataset.quest === selected)) return select(selected);
  selected = undefined; if (wide.matches && rows.length) select((rows.find(b => b.matches('.is-active')) || rows.find(b => b.matches('.is-ready')) || rows[0]).dataset.quest);
}
export function mount(o) {
  host = o; root = o.root; wide = matchMedia('(min-width:1100px)');
  root.innerHTML = `<header class="who"></header><div class="deck"><nav class="tabs" aria-label="Views"></nav><div class="acts">${o.actions || ''}</div></div><p class="say" data-status role="status"></p><main tabindex="-1"></main><footer></footer><p class="gem-name" aria-hidden="true" hidden></p>`;
  // the name of the diamond under the mouse
  const label = $('.gem-name', root); root.addEventListener('pointerover', e => {
    const g = e.target.closest?.('.gem'); label.hidden = !g || e.pointerType === 'touch'; if (label.hidden) return;
    label.textContent = g.dataset.name; const r = g.getBoundingClientRect(), w = label.offsetWidth; label.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; label.style.top = r.top - label.offsetHeight - 4 + 'px';
  });
  addEventListener('scroll', () => { label.hidden = true; }, { passive: true });
  wide.addEventListener('change', () => { if (D) draw(); });
  addEventListener('hashchange', () => {
    if (!D || root.hidden) return; filter = 'all'; search = ''; selected = wanted; unfolded = D.quests.find(q => q.id === wanted)?.st === 'done'; wanted = undefined; draw();
    const t = $('.who', root).offsetHeight, box = host.scroller || document.scrollingElement; if (box.scrollTop > t) box.scrollTop = t; $('main', root).focus({ preventScroll: true });
    if (selected && !wide.matches) $('[aria-expanded=true]', root)?.scrollIntoView({ block: 'center' });
  });
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-quest],[data-f],[data-pin],[data-clear],[data-unfold],[data-open],[data-line]'); if (!b) return; const d = b.dataset;
    if (d.open) { wanted = d.open; $('.gem-name', root).hidden = true; return; } // the link itself changes the address
    if (d.quest) return select(selected === d.quest && !wide.matches ? undefined : d.quest, true);
    if (d.line) { line = line === d.line ? null : d.line; selected = undefined; draw(); const at = $('[data-line][aria-expanded=true]', root); if (at && at.getBoundingClientRect().top < 0) at.scrollIntoView(); return; }
    if (d.pin) { const p = plan(); if (!p.delete(d.pin)) p.add(d.pin); if (!D.demo) LS('pins', [...p]); }
    else if (d.f) filter = d.f; else if ('unfold' in d) unfolded = true; else { filter = 'all'; search = ''; }
    draw();
  });
  root.addEventListener('input', e => {
    const t = e.target; if (t.type === 'search') { search = t.value; $('#found', root).innerHTML = found(view()); return open(); }
    if (t.dataset.c === 'rad') LS('rad', showJobs = t.checked); else if (t.dataset.c === 'now') LS('now', onlyNow = t.checked); else if (t.dataset.c === 'spoil') LS('spoil', hideLocked = t.checked); else if ('go' in t.dataset) return void (location.hash = encodeURIComponent(t.value)); else return;
    draw();
  });
}
export function show(d) { D = d; draw(); }
