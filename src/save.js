// Reads Skyrim SE/AE .ess saves (read-only).
const fs = require('fs'), zlib = require('zlib');
function lz4(src, outLen) {
  const out = Buffer.allocUnsafe(outLen); let i = 0, o = 0; const n = src.length;
  while (i < n) {
    const t = src[i++]; let l = t >> 4;
    if (l === 15) { let b; do { b = src[i++]; l += b; } while (b === 255); }
    if (l) { src.copy(out, o, i, i + l); i += l; o += l; }
    if (i >= n) break;
    const off = src[i] | (src[i + 1] << 8); i += 2;
    let m = t & 15; if (m === 15) { let b; do { b = src[i++]; m += b; } while (b === 255); }
    m += 4; let s = o - off;
    if (off >= m) { out.copy(out, o, s, s + m); o += m; } else while (m--) out[o++] = out[s++];
  }
  if (o !== outLen) throw Error(`lz4 size mismatch ${o} != ${outLen}`);
  return out;
}
function readHeader(b) {
  if (b.toString('latin1', 0, 13) !== 'TESV_SAVEGAME') throw Error('not a Skyrim save');
  let p = 17; const u32 = () => (p += 4, b.readUInt32LE(p - 4)), u16 = () => (p += 2, b.readUInt16LE(p - 2));
  const ws = () => { const n = u16(); p += n; return b.toString('utf8', p - n, p); };
  const h = { version: u32(), saveNumber: u32(), name: ws(), level: u32(), location: ws(), gameTime: ws(), race: ws(), sex: u16() };
  h.xp = b.readFloatLE(p); h.xpNeeded = b.readFloatLE(p + 4); p += 8;
  h.filetime = Number(b.readBigUInt64LE(p) / 10000n) - 11644473600000; p += 8;
  h.shotW = u32(); h.shotH = u32(); h.comp = u16(); h.shotOff = p; h.bodyOff = p + h.shotW * h.shotH * 4;
  return h;
}
// QUST change form: [flags u16][delay f32][stages][objectives][instances: alias names + global values used in text]
function questState(cf, d, key, fids) {
  let p = 0; const r = { fl: 0, stages: {}, obj: {}, text: {}, globals: {} };
  const vs = () => { const t = d[p] & 3; let v; if (t === 0) v = d[p++]; else if (t === 1) { v = d.readUInt16LE(p); p += 2; } else { v = d.readUInt32LE(p); p += 4; } return v >>> 2; };
  const ref = () => { const a = d[p], v = (a & 63) << 16 | d[p + 1] << 8 | d[p + 2]; p += 3; return a >> 6 === 0 ? fids[v] : a >> 6 === 1 ? v : 0xff000000 + v; };
  if (cf & 1) p += 6; if (cf & 2) { r.fl = d.readUInt16LE(p); p += 2; } if (cf & 4) p += 4;
  if (cf >>> 31) for (let n = vs(); n > 0; n--) { r.stages[d.readUInt16LE(p)] = d[p + 2]; p += 3; }
  if (cf >>> 29 & 1) for (let n = vs(); n > 0; n--) { r.obj[d.readInt32LE(p)] = d.readUInt32LE(p + 4); p += 8; }
  if (cf >>> 27 & 1) {
    // Running quests have an undocumented runtime block before the instances, so look for the offset
    // where the instance list parses cleanly and ends exactly one byte before the end of the record.
    const parse = at => { p = at; const cur = d.readUInt32LE(p); p += 4; if (!cur || cur > 5000) return; const n = vs(); if (!n || n > 500) return; let last = 0, t, g;
      for (let i = 0; i < n; i++) { const id = d.readUInt32LE(p); p += 4; if (id <= last || id > cur) return; last = id; t = {}; g = {};
        const na = vs(); if (na > 200) return; for (let k = 0; k < na; k++) { const a = d.readUInt32LE(p); p += 4; const f = ref(); if (a > 5000 || f === undefined) return; if (f) t[a] = key(f); }
        const ng = vs(); if (ng > 100) return; for (let k = 0; k < ng; k++) { const f = ref(); if (!f) return; g[key(f)] = d.readFloatLE(p); p += 4; } p += 3; }
      return last === cur && p === d.length - 1 ? { t, g } : undefined; };
    for (let at = p, end = cf >>> 28 & 1 ? d.length - 12 : p; at <= end; at++) { let v; try { v = parse(at); } catch {} if (v) { r.text = v.t; r.globals = v.g; break; } }
  }
  return r;
}
function readSave(file) {
  const b = fs.readFileSync(file), h = readHeader(b);
  const ul = b.readUInt32LE(h.bodyOff), cl = b.readUInt32LE(h.bodyOff + 4);
  const raw = b.subarray(h.bodyOff + 8, h.bodyOff + 8 + cl);
  const d = h.comp === 2 ? lz4(raw, ul) : h.comp === 1 ? zlib.inflateSync(raw) : b.subarray(h.bodyOff);
  let p = 0; const u32 = () => (p += 4, d.readUInt32LE(p - 4)), u16 = () => (p += 2, d.readUInt16LE(p - 2)), u8 = () => d[p++];
  const ws = () => { const n = u16(); p += n; return d.toString('utf8', p - n, p); };
  const formVersion = u8(); u32();
  const full = [], light = [];
  for (let n = u8(); n > 0; n--) full.push(ws());
  if (formVersion >= 78) for (let n = u16(); n > 0; n--) light.push(ws());
  const flt = []; for (let i = 0; i < 10; i++) flt.push(u32()); p += 60;
  const [fidOff, , g1Off, g2Off, cfOff, g3Off, g1n, g2n, g3n, cfn] = flt;
  const delta = p - g1Off; // offsets are relative to the uncompressed file layout
  p = fidOff + delta; const nf = u32(), fids = [0]; for (let i = 0; i < nf; i++) fids.push(u32());
  const ref = () => { const a = u8(), v = ((a & 63) << 16) | (u8() << 8) | u8(); return a >> 6 === 0 ? fids[v] : a >> 6 === 1 ? v : (0xff000000 + v); };
  const plug = id => { const t = id >>> 24; return t === 0xfe ? [light[(id >>> 12) & 0xfff], id & 0xfff] : t === 0xff ? ['(dynamic)', id & 0xffffff] : [full[t], id & 0xffffff]; };
  p = cfOff + delta; const quests = [], counts = {};
  for (let i = 0; i < cfn; i++) {
    const id = ref(), flags = u32(), t = u8(), ver = u8(), sz = t >> 6, rd = sz === 0 ? u8 : sz === 1 ? u16 : u32;
    const l1 = rd(), l2 = rd(), type = t & 63; counts[type] = (counts[type] || 0) + 1;
    if (type === 8) { let x = d.subarray(p, p + l1); if (l2) x = zlib.inflateSync(x); const [pl, local] = plug(id); quests.push({ key: pl.toLowerCase() + ':' + local, ...questState(flags >>> 0, x, v => { const [a, c] = plug(v); return (a || '?').toLowerCase() + ':' + c; }, fids) }); }
    p += l1;
  }
  const endOk = p === g3Off + delta;
  // misc stats: global data type 0
  const stats = {}; p = g1Off + delta;
  for (let i = 0; i < g1n; i++) { const ty = u32(), len = u32(), end = p + len; if (ty === 0) { const n = u32(); for (let k = 0; k < n; k++) { const nm = ws(), cat = u8(); stats[nm] = d.readInt32LE(p); p += 4; } } p = end; }
  return { header: h, full, light, quests, stats, counts, endOk, formVersion };
}
module.exports = { readSave, readHeader };
