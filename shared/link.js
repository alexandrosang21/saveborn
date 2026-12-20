// Packs the progress of one character into a short text that fits in a QR code, and opens it again on the phone.
// Only quest states travel, never the save: the phone works out the rest with the same quest list and pageData().
// `deflate` and `inflate` are raw deflate (fflate on the website).
import { pageData, real } from './track.js';
const VERSION = 1, DAY = 864e5, ST = ['locked', 'ready', 'active', 'failed', 'done'], STEP = ['open', 'done', 'fail', 'skip'], STEP_IN_SAVE = [1, 3, 4, 3];
const utf8 = new TextEncoder(), text = new TextDecoder();
const civil = t => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / DAY); // the day on this person's calendar
const noon = d => { const u = new Date(d * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12).getTime(); };
const steps = m => m.objectives.filter(o => o.text), tagged = t => /<[^>]+>/.test(t || '');
// the order of the quests in the code. Both sides need the same quest list, so a fingerprint of it goes along
function order(db) {
  const quests = [...db].filter(([, m]) => real(m)), owners = [...new Set(quests.map(([, m]) => m.owner.toLowerCase()))].sort(); let h = 0x811c9dc5;
  for (const [k, m] of quests) for (const c of k + steps(m).length) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return { quests, owners, tag: h & 0xffff };
}
export const fingerprint = db => order(db).tag.toString(16).padStart(4, '0');
export const listOf = code => { try { return [...atob(code.slice(0, 4).replace(/-/g, '+').replace(/_/g, '/'))].slice(1).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(''); } catch { return ''; } }; // the fingerprint in a code
class Writer {
  b = [];
  n(v) { v = Math.max(0, Math.round(v) || 0); while (v > 127) { this.b.push(v % 128 | 128); v = Math.floor(v / 128); } this.b.push(v); }
  s(t) { const a = utf8.encode(String(t ?? '').slice(0, 80)); this.n(a.length); this.b.push(...a); }
}
class Reader {
  constructor(b) { this.b = b; this.p = 0; }
  u() { if (this.p >= this.b.length) throw Error(); return this.b[this.p++]; }
  n() { let v = 0, m = 1, c; do { c = this.u(); v += (c & 127) * m; m *= 128; } while (c > 127 && m < 2 ** 50); return v; }
  s() { const n = this.n(); if (this.p + n > this.b.length) throw Error(); this.p += n; return text.decode(this.b.subarray(this.p - n, this.p)); }
}
// "Talk to <Alias=Friend>" cut at its tags: the names that the save filled in are all that has to travel
const pieces = t => t.replace(/\s+/g, ' ').trim().split(/<[^>]+>/), exact = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The steps of a running quest, as [place in the quest's own list, state, names filled in]
function stepsOf(q, m) {
  const all = steps(m), out = []; let at = 0;
  for (const o of q.obj || []) {
    let names; const i = all.findIndex((x, i) => i >= at && (names = new RegExp('^' + pieces(x.text).map(exact).join('(.*?)') + '$').exec(o.t)));
    if (i < 0) continue; at = i + 1; out.push([i, STEP.indexOf(o.s), names.slice(1)]);
  }
  return out;
}
// data: what pageData() returned. pins: ids of the quests in "My plan". Longer than `max`: the dates go first, then finished steps.
export function pack({ data, db, pins = [], deflate, max = 1400 }) {
  const { quests, owners, tag } = order(db), at = new Map(data.quests.map(q => [q.id, q])), have = new Set(data.quests.map(q => q.by.toLowerCase())), c = data.character, L = data.list;
  const make = (dates, past) => {
    const w = new Writer(), from = civil(data.histFrom || data.savedAt);
    for (const t of [c.name, c.race, c.location]) w.s(t); for (const n of [c.level, c.saveNumber, data.savedAt / 6e4, data.stats['Dungeons Cleared'], data.stats['Locations Discovered'], from]) w.n(n);
    w.n(L.nordic | L.vanilla << 1 | L.club << 2 | dates << 3 | !!L.mismatch << 4);
    for (let i = 0; i < owners.length; i += 8) w.b.push(owners.slice(i, i + 8).reduce((a, o, j) => a | have.has(o) << j, 0));
    const mine = quests.filter(([, m]) => have.has(m.owner.toLowerCase())), st = mine.map(([k]) => Math.max(0, ST.indexOf(at.get(k)?.st)));
    for (let i = 0; i < st.length; i += 3) w.b.push(st[i] + 5 * (st[i + 1] || 0) + 25 * (st[i + 2] || 0));
    mine.forEach(([k, m], i) => {
      const q = at.get(k); if (!q) return; if (st[i] === 4 && dates) w.n(q.when ? civil(q.when) - from + 1 : 0); if (st[i] !== 2) return;
      const list = stepsOf(q, m).filter(s => past || !s[1]); w.n(list.length); for (const [n, s, names] of list) { w.n(n * 4 + s); names.forEach(t => w.s(t)); }
      if (tagged(m.name)) w.s(q.name);
    });
    const plan = mine.flatMap(([k], i) => pins.includes(k) ? [i] : []).slice(0, 200); w.n(plan.length); plan.forEach(i => w.n(i));
    const z = deflate(Uint8Array.from(w.b)); return btoa(String.fromCharCode(VERSION, tag >> 8, tag & 255, ...z)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const tries = [[!!data.histFrom, true], [false, true], [false, false]]; let out; for (const [d, p] of tries) if ((out = make(d, p)).length <= max) break; return out;
}
export function unpack({ code, db, name, global, list, inflate }) {
  const { quests, owners, tag } = order(db); let b;
  try { if (code.length > 8000) throw Error(); b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (b.length < 4) throw Error(); } catch { throw Error('That code is not complete. Scan it again.'); }
  if (b[0] !== VERSION || (b[1] << 8 | b[2]) !== tag) throw Error('That code was made with another version of this page. Reload Saveborn on your PC, or update the mod, and scan the new code.');
  try {
    const r = new Reader(inflate(b.subarray(3))), [who, race, location] = [r.s(), r.s(), r.s()], [level, saveNumber, saved, dungeons, places, from, flags] = Array.from({ length: 7 }, () => r.n());
    const have = new Set(); for (let i = 0; i < owners.length; i += 8) { const v = r.u(); owners.slice(i, i + 8).forEach((o, j) => v >> j & 1 && have.add(o)); }
    const mine = quests.filter(([, m]) => have.has(m.owner.toLowerCase())), st = []; for (let i = 0; i < mine.length; i += 3) { const v = r.u(); st.push(v % 5, Math.floor(v / 5) % 5, Math.floor(v / 25) % 5); }
    const hist = { done: {}, seen: [], from: noon(from) - DAY / 2 }, words = new Map(), names = new Map(), sv = [], dates = flags >> 3 & 1;
    mine.forEach(([key, m], i) => {
      const q = { key, fl: [0, 1, 1, 0x40, 2][st[i]], stages: {}, obj: {}, text: {}, globals: {} }, all = steps(m); if (!st[i]) return; sv.push(q);
      if (st[i] === 4 && dates) { const d = r.n(); hist.done[key] = d ? noon(from + d - 1) : hist.from; } if (st[i] !== 2) return;
      const n = r.n(); for (let k = 0; k < n; k++) { const v = r.n(), o = all[v >> 2]; if (!o) throw Error(); q.obj[o.i] = STEP_IN_SAVE[v & 3]; if (tagged(o.text)) words.set(key + '/' + all.filter(x => q.obj[x.i] > 0).length, pieces(o.text).reduce((a, p) => a + r.s() + p)); }
      if (!n) q.stages[0] = 1; if (tagged(m.name)) names.set(key, r.s());
    });
    const pins = Array.from({ length: Math.min(r.n(), 200) }, () => mine[r.n()]?.[0]).filter(Boolean);
    const save = { header: { name: who, level, race, location, saveNumber }, full: [...have, ...(flags >> 1 & 1 ? [] : ['other mod.esp'])], light: [], quests: sv, stats: { 'Dungeons Cleared': dungeons, 'Locations Discovered': places } };
    const data = pageData({ db, save, file: { f: `link-${saved}`, t: saved * 6e4 }, name, global, list: { name: list, nordic: !!(flags & 1) }, hist: dates ? hist : undefined, saves: 1 });
    data.list.club = !!(flags >> 2 & 1); if (!(flags >> 4 & 1)) data.list.mismatch = 0; data.linked = true;
    for (const q of data.quests) { if (names.has(q.id)) q.name = names.get(q.id); const now = data.recs.find(x => x.col === q.col && x.current?.name === q.name)?.current;
      q.obj?.forEach((o, i) => { const t = words.get(q.id + '/' + (i + 1)); if (t === undefined) return; if (now) now.obj = now.obj.map(x => x === o.t ? t : x); o.t = t; }); }
    return { data, pins };
  } catch { throw Error('That code is damaged. Scan it again.'); }
}
