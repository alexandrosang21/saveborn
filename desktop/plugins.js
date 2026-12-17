// Reads quest records (names, stages, objectives) out of the load order's plugins. Read-only.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
function lz4Frame(src, size) {
  const out = Buffer.allocUnsafe(size); let p = 4, o = 0; const flg = src[p]; p += 2; if (flg & 8) p += 8; if (flg & 1) p += 4; p++;
  for (;;) {
    const bs = src.readUInt32LE(p); p += 4; if (!bs) break; const n = bs & 0x7fffffff, e = p + n;
    if (bs >>> 31) { src.copy(out, o, p, e); o += n; }
    else { let i = p; while (i < e) { const t = src[i++]; let l = t >> 4, b; if (l === 15) do { b = src[i++]; l += b; } while (b === 255);
      src.copy(out, o, i, i + l); i += l; o += l; if (i >= e) break; const off = src[i] | src[i + 1] << 8; i += 2; let m = t & 15; if (m === 15) do { b = src[i++]; m += b; } while (b === 255); m += 4; let s = o - off; while (m--) out[o++] = out[s++]; } }
    p = e; if (flg & 16) p += 4;
  }
  return out.subarray(0, o);
}
// Extracts files matching `want` (lowercase path -> bool) from a v104/v105 BSA
function bsaFiles(file, want) {
  const fd = fs.openSync(file, 'r'), rd = (o, n) => { const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, o); return b; }, res = {};
  try {
    const h = rd(0, 36); if (h.toString('latin1', 0, 4) !== 'BSA\0') return res;
    const ver = h.readUInt32LE(4), fl = h.readUInt32LE(12), nd = h.readUInt32LE(16), nf = h.readUInt32LE(20), dl = h.readUInt32LE(24), fnl = h.readUInt32LE(28);
    const rs = ver === 105 ? 24 : 16, dirs = rd(36, nd * rs), blk = rd(36 + nd * rs, dl + nd + nf * 16), names = rd(36 + nd * rs + dl + nd + nf * 16, fnl).toString('latin1').split('\0');
    let p = 0, k = 0;
    for (let i = 0; i < nd; i++) { const c = dirs.readUInt32LE(i * rs + 8), L = blk[p], dn = blk.toString('latin1', p + 1, p + L); p += 1 + L;
      for (let j = 0; j < c; j++, p += 16, k++) { const full = (dn + '\\' + names[k]).toLowerCase(); if (!want(full)) continue;
        let sz = blk.readUInt32LE(p + 8), off = blk.readUInt32LE(p + 12); const comp = !!(fl & 4) !== !!(sz & 0x40000000); sz &= 0x3fffffff;
        let d = rd(off, sz); if (fl & 0x100) d = d.subarray(1 + d[0]);
        if (comp) { const ul = d.readUInt32LE(0); d = ver === 105 ? lz4Frame(d.subarray(4), ul) : zlib.inflateSync(d.subarray(4)); }
        res[full] = d; } }
  } finally { fs.closeSync(fd); }
  return res;
}
const dec = new TextDecoder('utf-8', { fatal: true }), dec1252 = new TextDecoder('windows-1252');
const text = b => { try { return dec.decode(b); } catch { return dec1252.decode(b); } };
const z = b => { const i = b.indexOf(0); return text(i < 0 ? b : b.subarray(0, i)); };
function strings(b, prefixed) {
  const n = b.readUInt32LE(0), base = 8 + n * 8, m = new Map();
  for (let i = 0; i < n; i++) { let o = base + b.readUInt32LE(12 + i * 8); if (prefixed) o += 4; m.set(b.readUInt32LE(8 + i * 8), z(b.subarray(o))); }
  return m;
}
class Order {
  constructor(inst) {
    this.files = new Map(); this.bsas = new Map(); this.looseStr = new Map(); this.prio = 0;
    const mods = fs.readFileSync(path.join(inst.profileDir, 'modlist.txt'), 'utf8').split(/\r?\n/).filter(l => l[0] === '+').map(l => l.slice(1));
    const dirs = [inst.data, ...mods.reverse().map(m => path.join(inst.mods, m)), inst.overwrite];
    for (const d of dirs) { let l; try { l = fs.readdirSync(d); } catch { continue; } const mod = path.basename(d);
      for (const f of l) { const lo = f.toLowerCase();
        if (/\.(esp|esm|esl)$/.test(lo)) this.files.set(lo, { path: path.join(d, f), mod, name: f });
        else if (lo.endsWith('.bsa')) this.bsas.set(lo, path.join(d, f));
        else if (lo === 'strings') for (const s of fs.readdirSync(path.join(d, f))) this.looseStr.set(s.toLowerCase(), path.join(d, f, s)); } }
  }
  table(plugin) {
    const base = plugin.toLowerCase().replace(/\.\w+$/, ''), out = {};
    const need = ['strings', 'dlstrings'].map(e => `${base}_english.${e}`);
    const cand = [...this.bsas.keys()].filter(k => k.startsWith(base)).concat('skyrim - interface.bsa');
    for (const n of need) { const ext = n.split('.').pop(); let b = this.looseStr.has(n) && fs.readFileSync(this.looseStr.get(n));
      if (!b) for (const c of cand) { const f = this.bsas.get(c); if (!f) continue; const r = bsaFiles(f, x => x === 'strings\\' + n); if (r['strings\\' + n]) { b = r['strings\\' + n]; break; } }
      out[ext] = b ? strings(b, ext === 'dlstrings') : new Map(); }
    return out;
  }
  // QUST records of one plugin: [{owner, local, ...}]
  quests(plugin) {
    const info = this.files.get(plugin.toLowerCase()); if (!info) return null;
    const b = fs.readFileSync(info.path), hl = b.readUInt32LE(4), masters = [], res = []; const tflags = b.readUInt32LE(8); let author = '', desc = '';
    for (let p = 24; p < 24 + hl;) { const t = b.toString('latin1', p, p + 4), n = b.readUInt16LE(p + 4), d = b.subarray(p + 6, p + 6 + n); if (t === 'MAST') masters.push(z(d)); if (t === 'CNAM') author = z(d); if (t === 'SNAM') desc = z(d); p += 6 + n; }
    const loc = !!(tflags & 0x80); let tab; const light = !!(tflags & 0x200) || plugin.toLowerCase().endsWith('.esl');
    const S = (d, k) => { if (!loc) return z(d); if (d.length < 4) return ''; tab ||= this.table(plugin); const i = d.readUInt32LE(0); return i ? tab[k].get(i) ?? '' : ''; };
    for (let p = 24 + hl; p + 24 <= b.length;) {
      const gs = b.readUInt32LE(p + 4); if (b.toString('latin1', p, p + 4) !== 'GRUP') break;
      if (b.toString('latin1', p + 8, p + 12) === 'QUST') for (let q = p + 24, e = p + gs; q < e;) {
        const sig = b.toString('latin1', q, q + 4), sz = b.readUInt32LE(q + 4); if (sig === 'GRUP') { q += sz; continue; }
        const fl = b.readUInt32LE(q + 8), fid = b.readUInt32LE(q + 12); let d = b.subarray(q + 24, q + 24 + sz); if (fl & 0x40000) d = zlib.inflateSync(d.subarray(4));
        const mi = fid >>> 24, owner = mi < masters.length ? masters[mi] : info.name;
        const r = { owner, local: mi >= masters.length && light ? fid & 0xfff : fid & 0xffffff, edid: '', name: '', type: 0, qflags: 0, stages: [], objectives: [], by: info.name };
        r.aliases = {}; let st = null, ob = null, aid = 0, big = 0, alias = false;
        for (let x = 0; x + 6 <= d.length;) { const t = d.toString('latin1', x, x + 4); let n = d.readUInt16LE(x + 4); if (big) { n = big; big = 0; } const v = d.subarray(x + 6, x + 6 + n); x += 6 + n;
          if (t === 'XXXX') big = v.readUInt32LE(0);
          else if (t === 'EDID') r.edid = z(v); else if (t === 'FULL' && !alias) r.name = S(v, 'strings');
          else if (t === 'DNAM') { r.qflags = v.readUInt16LE(0); r.type = v.length >= 12 ? v.readUInt32LE(8) : 0; }
          else if (t === 'INDX') r.stages.push(st = { i: v.readUInt16LE(0), log: '', end: 0 });
          else if (t === 'QSDT' && st) st.end |= v[0] & 3; else if (t === 'CNAM' && st && !ob) st.log ||= S(v, 'dlstrings');
          else if (t === 'QOBJ') r.objectives.push(ob = { i: v.readInt16LE(0), text: '' }); else if (t === 'NNAM' && ob && !alias) ob.text ||= S(v, 'strings');
          else if (t === 'ANAM') alias = true; else if (t === 'ALST' || t === 'ALLS') { alias = true; aid = v.readUInt32LE(0); } else if (t === 'ALID') r.aliases[z(v)] = aid; }
        res.push(r); q += 24 + sz; }
      p += gs; }
    return { quests: res, mod: info.mod, author, desc, name: info.name };
  }
  // FULL / EDID of specific forms. want: Set of 'owner:local'
  names(plugin, want, out) {
    const info = this.files.get(plugin.toLowerCase()); if (!info) return;
    const b = fs.readFileSync(info.path), hl = b.readUInt32LE(4), masters = [], tf = b.readUInt32LE(8); let tab;
    for (let p = 24; p < 24 + hl;) { const n = b.readUInt16LE(p + 4); if (b.toString('latin1', p, p + 4) === 'MAST') masters.push(z(b.subarray(p + 6, p + 6 + n)).toLowerCase()); p += 6 + n; }
    const light = !!(tf & 0x200) || /\.esl$/i.test(plugin);
    for (let p = 24 + hl; p + 24 <= b.length;) {
      const e = p + b.readUInt32LE(p + 4), g = b.toString('latin1', p + 8, p + 12);
      if (!['CELL', 'WRLD', 'DIAL', 'NAVI', 'LAND', 'QUST'].includes(g)) for (let q = p + 24; q < e;) {
        const sz = b.readUInt32LE(q + 4), fid = b.readUInt32LE(q + 12), mi = fid >>> 24, own = mi < masters.length ? masters[mi] : plugin.toLowerCase();
        const key = own + ':' + (mi >= masters.length && light ? fid & 0xfff : fid & 0xffffff);
        if (want.has(key)) { let d = b.subarray(q + 24, q + 24 + sz); if (b.readUInt32LE(q + 8) & 0x40000) d = zlib.inflateSync(d.subarray(4)); const r = { type: g };
          for (let x = 0; x + 6 <= d.length;) { const t = d.toString('latin1', x, x + 4), n = d.readUInt16LE(x + 4), v = d.subarray(x + 6, x + 6 + n); x += 6 + n; if (t === 'XXXX') break; if (t === 'EDID') r.edid = z(v);
            if (t === 'FULL') { r.name = tf & 0x80 ? (tab ||= this.table(plugin)).strings.get(v.readUInt32LE(0)) : z(v); break; } }
          out.set(key, { ...out.get(key), ...r }); }
        q += 24 + sz; }
      p = e; }
  }
}
export { Order };
