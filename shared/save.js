// Reads Skyrim SE/AE .ess saves. Runs in Node and in the browser; `inflate` unpacks zlib data.
const utf8 = new TextDecoder();
class Reader {
  constructor(b, p = 0) { this.b = b; this.v = new DataView(b.buffer, b.byteOffset, b.byteLength); this.p = p; }
  u8() { return this.v.getUint8(this.p++); }
  u16() { this.p += 2; return this.v.getUint16(this.p - 2, true); }
  u32() { this.p += 4; return this.v.getUint32(this.p - 4, true); }
  i32() { this.p += 4; return this.v.getInt32(this.p - 4, true); }
  f32() { this.p += 4; return this.v.getFloat32(this.p - 4, true); }
  ws() { const n = this.u16(); this.p += n; return utf8.decode(this.b.subarray(this.p - n, this.p)); }
  // variable-size number: the low two bits say how many bytes follow
  vs() { const t = this.v.getUint8(this.p) & 3; return (t === 0 ? this.u8() : t === 1 ? this.u16() : this.u32()) >>> 2; }
  // 3-byte form reference: an index into the save's form list, a Skyrim.esm form, or one created in game
  ref(fids) { const a = this.u8(), v = (a & 63) << 16 | this.u8() << 8 | this.u8(); return a >> 6 === 0 ? fids[v] : a >> 6 === 1 ? v : 0xff000000 + v; }
}
function lz4(src, outLen) {
  const out = new Uint8Array(outLen); let i = 0, o = 0; const n = src.length;
  while (i < n) {
    const t = src[i++]; let l = t >> 4;
    if (l === 15) { let b; do { b = src[i++]; l += b; } while (b === 255); }
    if (l) { out.set(src.subarray(i, i + l), o); i += l; o += l; }
    if (i >= n) break;
    const off = src[i] | (src[i + 1] << 8); i += 2;
    let m = t & 15; if (m === 15) { let b; do { b = src[i++]; m += b; } while (b === 255); }
    m += 4; let s = o - off;
    if (off >= m) { out.copyWithin(o, s, s + m); o += m; } else while (m--) out[o++] = out[s++];
  }
  if (o !== outLen) throw Error('The save is damaged or not completely written.');
  return out;
}
export function readHeader(b) {
  if (b.length < 100 || utf8.decode(b.subarray(0, 13)) !== 'TESV_SAVEGAME') throw Error('This is not a Skyrim save.');
  const r = new Reader(b, 17), version = r.u32();
  if (version < 12) throw Error('This save is from the original 2011 Skyrim. Only Special Edition and Anniversary Edition saves work.');
  const h = { version, saveNumber: r.u32(), name: r.ws(), level: r.u32(), location: r.ws(), gameTime: r.ws(), race: r.ws(), sex: r.u16() };
  r.p += 16; h.shotW = r.u32(); h.shotH = r.u32(); h.comp = r.u16(); h.shotOff = r.p; h.bodyOff = r.p + h.shotW * h.shotH * 4;
  return h;
}
// QUST change form: [flags u16][delay f32][stages][objectives][instances: alias names + global values used in text]
function questState(cf, d, key, fids) {
  const r = new Reader(d), q = { fl: 0, stages: {}, obj: {}, text: {}, globals: {} };
  if (cf & 1) r.p += 6; if (cf & 2) q.fl = r.u16(); if (cf & 4) r.p += 4;
  if (cf >>> 31) for (let n = r.vs(); n > 0; n--) { const i = r.u16(); q.stages[i] = r.u8(); }
  if (cf >>> 29 & 1) for (let n = r.vs(); n > 0; n--) { const i = r.i32(); q.obj[i] = r.u32(); }
  if (cf >>> 27 & 1) {
    // Running quests have an undocumented runtime block before the instances, so look for the offset
    // where the instance list parses cleanly and ends exactly one byte before the end of the record.
    const parse = at => { r.p = at; const cur = r.u32(); if (!cur || cur > 5000) return; const n = r.vs(); if (!n || n > 500) return; let last = 0, t, g;
      for (let i = 0; i < n; i++) { const id = r.u32(); if (id <= last || id > cur) return; last = id; t = {}; g = {};
        const na = r.vs(); if (na > 200) return; for (let k = 0; k < na; k++) { const a = r.u32(), f = r.ref(fids); if (a > 5000 || f === undefined) return; if (f) t[a] = key(f); }
        const ng = r.vs(); if (ng > 100) return; for (let k = 0; k < ng; k++) { const f = r.ref(fids); if (!f) return; g[key(f)] = r.f32(); } r.p += 3; }
      return last === cur && r.p === d.length - 1 ? { t, g } : undefined; };
    for (let at = r.p, end = cf >>> 28 & 1 ? d.length - 12 : at; at <= end; at++) { let v; try { v = parse(at); } catch { /* ran past the end: wrong offset */ } if (v) { q.text = v.t; q.globals = v.g; break; } }
  }
  return q;
}
export function readSave(b, inflate) {
  const h = readHeader(b), z = new Reader(b, h.bodyOff), ul = z.u32(), cl = z.u32();
  if (h.comp && z.p + cl > b.length) throw Error('The save is damaged or not completely written.');
  const raw = b.subarray(z.p, z.p + cl), d = h.comp === 2 ? lz4(raw, ul) : h.comp === 1 ? inflate(raw) : b.subarray(h.bodyOff);
  const r = new Reader(d), formVersion = r.u8(); r.u32();
  const full = [], light = [];
  for (let n = r.u8(); n > 0; n--) full.push(r.ws());
  if (formVersion >= 78) for (let n = r.u16(); n > 0; n--) light.push(r.ws());
  const flt = []; for (let i = 0; i < 10; i++) flt.push(r.u32()); r.p += 60;
  const [fidOff, , g1Off, , cfOff, g3Off, g1n, , , cfn] = flt;
  const delta = r.p - g1Off; // offsets are relative to the uncompressed file layout
  r.p = fidOff + delta; const fids = [0]; for (let n = r.u32(); n > 0; n--) fids.push(r.u32());
  const plug = id => { const t = id >>> 24; return t === 0xfe ? [light[(id >>> 12) & 0xfff], id & 0xfff] : t === 0xff ? ['(dynamic)', id & 0xffffff] : [full[t], id & 0xffffff]; };
  const key = id => { const [p, local] = plug(id); return (p || '?').toLowerCase() + ':' + local; };
  r.p = cfOff + delta; const quests = [];
  for (let i = 0; i < cfn; i++) {
    const id = r.ref(fids), flags = r.u32(), t = r.u8(); r.p++; const size = () => t >> 6 === 0 ? r.u8() : t >> 6 === 1 ? r.u16() : r.u32();
    const l1 = size(), l2 = size();
    if ((t & 63) === 8) { let x = d.subarray(r.p, r.p + l1); if (l2) x = inflate(x); quests.push({ key: key(id), ...questState(flags, x, key, fids) }); }
    r.p += l1;
  }
  const endOk = r.p === g3Off + delta;
  const stats = {}; r.p = g1Off + delta; // global data type 0: the in-game statistics page
  for (let i = 0; i < g1n; i++) { const ty = r.u32(), len = r.u32(), end = r.p + len; if (ty === 0) for (let n = r.u32(); n > 0; n--) { const name = r.ws(); r.u8(); stats[name] = r.i32(); } r.p = end; }
  return { header: h, full, light, quests, stats, endOk };
}
