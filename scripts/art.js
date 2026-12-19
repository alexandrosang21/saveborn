// What make-art.js needs: maths, noise, the evening sky and the PNG writer.
import fs from 'node:fs';
import zlib from 'node:zlib';

// --- maths ---
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// --- gradient noise ---
const perm = new Uint8Array(512), gx = new Float64Array(256), gy = new Float64Array(256);
{
  let s = 1337; const r = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = a[i & 255];
  for (let i = 0; i < 256; i++) { gx[i] = Math.cos(i * 2.399); gy[i] = Math.sin(i * 2.399); }
}
export function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const p0 = perm[Y & 255], p1 = perm[(Y + 1) & 255], x0 = X & 255, x1 = (X + 1) & 255;
  const a = perm[x0 + p0], b = perm[x1 + p0], c = perm[x0 + p1], d = perm[x1 + p1];
  const n00 = gx[a] * fx + gy[a] * fy, n10 = gx[b] * (fx - 1) + gy[b] * fy;
  const n01 = gx[c] * fx + gy[c] * (fy - 1), n11 = gx[d] * (fx - 1) + gy[d] * (fy - 1);
  return (n00 + (n10 - n00) * u + (n01 - n00) * v + (n00 - n10 - n01 + n11) * u * v) * 1.5;
}
export function cloud(x, y, octaves) {
  let sum = 0, a = 0.5;
  for (let i = 0; i < octaves; i++) { sum += a * noise(x, y); [x, y] = [x * 1.6 - y * 1.2, x * 1.2 + y * 1.6]; a *= 0.5; }
  return sum;
}
export function ridges(x, y, octaves) {
  let sum = 0, a = 0.55, w = 1;
  for (let i = 0; i < octaves; i++) {
    let n = 1 - Math.abs(noise(x, y)) * 1.55; n = n * n * w; w = Math.min(1, Math.max(0, n * 1.6)); sum += a * n;
    const t = x * 1.62 - y * 1.18; y = x * 1.18 + y * 1.62; x = t; a *= 0.48;
  }
  return sum;
}

// --- the evening sky, with u and v from 0 to 1 ---
export function dusk(u, v) {
  // light low down, clouds, northern lights
  const base = mix3([13, 19, 27], [98, 113, 121], Math.pow(smooth(0, 0.64, v), 1.5));
  const c = cloud(u * 2.4 + cloud(u * 3, v * 6, 3) * 0.9, v * 6.5, 7), q = mix3(base, [52, 62, 71], smooth(-0.12, 0.42, c) * 0.6 * (1 - v * 0.6));
  const low = Math.exp(-((u - 0.5) ** 2 * 9 + (v - 0.52) ** 2 * 26));
  const w = cloud(u * 2.1 + 2, v * 0.5, 4), d = v - (0.2 + w * 0.2 + u * 0.06), curtain = d > 0 ? Math.exp(-d * 26) : Math.exp(d * 5.5);
  const rays = 0.45 + 0.55 * smooth(-0.25, 0.45, cloud(u * 38 + w * 9, v * 1.1, 4));
  const light = curtain * rays * smooth(0, 0.25, u) * smooth(1.05, 0.6, u) * (0.6 + 0.6 * smooth(-0.3, 0.3, cloud(u * 3 + 9, 1, 3)));
  return [q[0] + low * 56 + light * 24, q[1] + low * 49 + light * 126, q[2] + low * 36 + light * 100];
}

// --- a PNG file from rows of 8-bit pixels, each row starting with a zero byte ---
export function png(file, w, h, channels, raw) {
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([len, b, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = channels === 4 ? 6 : 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`${file}: ${w} x ${h}`);
}
