// Draws the website's pictures. Everything is computed here: no game files, photos or other artwork.
// Usage: node scripts/make-art.js <view> [width] [file.png]   (a few seconds per 1000 pixels of width)
//   peak   the great mountain under northern lights (404 page)          moon   the night at the end of the page (also writes -clear and -depth, see src/web/night.js)
//   sky    only the northern lights (first screen and demo header)
//   snow   a snowy ridge with a see-through sky                         rock   the same in the dark, for the way back to night
import { cloud, dusk, mix, mix3, noise, png, ridges, smooth } from './art.js';

const VIEWS = {
  peak: { ratio: 0.625, horizon: 0.6, eye: 1.15, sun: [0.55, 0.67, -0.5], at: [0, 0], peaks: [[7.6, 31, 9.5, 10, 12.2]], tint: [1, 1, 1.03] },
  moon: { ratio: 0.5, horizon: 0.66, eye: 1.9, sun: [0.7, 0.62, -0.12], at: [41, 17], peaks: [[-13, 35, 8.5, 9, 8.2], [-5.5, 45, 9, 9, 8], [14.5, 39, 10, 10, 7.4]], tint: [0.41, 0.365, 0.385], rough: 1, fog: true },
  sky: { ratio: 0.625 }, snow: { ratio: 0.075 }, rock: { ratio: 0.075 },
};
const NAME = process.argv[2] || 'peak', VIEW = VIEWS[NAME], W = +process.argv[3] || 2880, H = Math.round(W * VIEW.ratio / 2) * 2, OUT = process.argv[4] || NAME + '.png';
const HORIZON = H * VIEW.horizon, FOCAL = W * 0.92, EYE = VIEW.eye, SUN = VIEW.sun;

const random = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);

// --- the land: a valley, ranges behind it and the great peaks ---
function height(x, z) {
  const far = smooth(6, 24, z) * (1 + 0.25 * smooth(26, 40, z)), side = 0.42 + 0.58 * smooth(0.1, 0.55, Math.abs(x / z + 0.05));
  const [ax, az] = VIEW.at, r = ridges(x * 0.085 + 3.7 + ax, z * 0.085 + 1.2 + az, 9), spur = ridges(x * 0.2 + 1.3 + ax, z * 0.2 + 4.1 + az, 7);
  let cone = 0, rise = 0;
  for (const [px, pz, w, d, tall] of VIEW.peaks) { const c = Math.pow(Math.max(0, 1 - Math.hypot((x - px) / w, (z - pz) / d)), 1.55); cone = Math.max(cone, c); rise = Math.max(rise, c * (tall + spur * 3.4)); }
  const rough = VIEW.rough ? (ridges(x * 0.34 + cloud(x * 0.3, z * 0.3, 3) * 0.5, z * 0.34 + 9, 5) - 0.5) * 1.5 * smooth(12, 26, z) * smooth(0, 0.35, cone) : 0; // gullies and broken rock
  return r * 6 * far * side * (1 - 0.55 * cone) + rise + rough + cloud(x * 0.35, z * 0.35, 4) * 0.5 - 0.25 + smooth(0, 6, Math.abs(x)) * 0.25 * (1 - far);
}

// --- the skies ---
const MOON = { u: 0.64, v: 0.28, r: 0.108 }; // a full red moon, clear of the fog: where it stands, and its radius as a part of the picture's height
const toMoon = (u, v) => [(u - MOON.u) * 2 / MOON.r, (v - MOON.v) / MOON.r * 1.04]; // the air near the horizon presses it a little flat
// the moon's own face: dark plains, craters of every size with bright rims, and shadow creeping in from one side
const pits = []; { const next = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4242); for (let i = 0; i < 1500; i++) { const a = next() * 6.283, d = Math.sqrt(next()) * 0.97, size = Math.min(0.06, 0.0048 * Math.pow(next() + 0.003, -0.56)); pits.push([Math.cos(a) * d, Math.sin(a) * d, size, next()]); } }
const squares = Array.from({ length: 400 }, () => []), square = k => Math.min(19, Math.max(0, Math.floor((k + 1) * 10))); // the craters near each part of the face
for (const p of pits) for (let j = square(p[1] - p[2] * 1.7); j <= square(p[1] + p[2] * 1.7); j++) for (let i = square(p[0] - p[2] * 1.7); i <= square(p[0] + p[2] * 1.7); i++) squares[j * 20 + i].push(p);
const plains = (x, y) => smooth(-0.1, 0.27, cloud(x * 1.35 + 3.4, y * 1.35 + 8.2, 6) + 0.07 - x * 0.1 - y * 0.2);
function ground(x, y) {
  let h = cloud(x * 7, y * 7, 5) * 0.012 * (1 - plains(x, y) * 0.7); const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
  for (const [cx, cy, size, keep] of squares[square(y) * 20 + square(x)]) { // craters near the edge look narrower, as on a ball
    const dx = x - cx, dy = y - cy; if (Math.abs(dx) > size * 1.7 || Math.abs(dy) > size * 1.7 || (keep < 0.72 && size < 0.07 && plains(cx, cy) > 0.5)) continue;
    const out = Math.hypot(cx, cy) || 1, along = (dx * cx + dy * cy) / out, across = (dy * cx - dx * cy) / out, t = Math.hypot(along / Math.max(0.35, z), across) / size; if (t > 1.7) continue;
    h += size * (t < 1 ? (t * t - 1) * 0.2 : 0) + size * 0.085 * Math.exp(-(((t - 1) / 0.2) ** 2));
  }
  return h;
}
function moonFace(x, y) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), e = 0.003, h = ground(x, y), gx = (ground(x + e, y) - h) / e, gy = (ground(x, y + e) - h) / e;
  const lit = (0.7 + 0.3 * Math.sqrt(z)) * (1 + Math.max(-0.4, Math.min(0.4, gy * 0.24 - gx * 0.33))), m = plains(x, y); let bright = mix(1.06, 0.58, m) * (1 + cloud(x * 9 + 2, y * 9, 5) * 0.26);
  for (const [cx, cy, reach] of [[0.16, 0.66, 0.85], [-0.3, -0.12, 0.34], [0.52, -0.3, 0.26]]) { const d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx); bright += 0.045 * smooth(reach, 0.02, d) * smooth(0.02, 0.3, noise(a * 5.1 + cx * 30, 2.5 + cx * 9) + 0.06) + 0.12 * smooth(0.03, 0.008, d); } // young craters with rays
return mix3([206, 48, 38], [146, 22, 24], smooth(0.1, 1, x * x + y * y)).map(k => k * bright * lit); // blood red, deeper towards the rim
}
function moonlit(u, v) {
  const c = cloud(u * 2 + 5 + cloud(u * 2.4, v * 4, 3) * 0.8, v * 5 + 2, 7), [mx, my] = toMoon(u, v), far = Math.hypot(mx, my), out = Math.max(0, far - 1) * MOON.r;
  const base = mix3([6, 8, 14], [38, 25, 28], Math.pow(smooth(0.12, 0.74, v), 1.7)), veil = smooth(0, 0.5, c) * smooth(0.02, 0.3, v);
  const glow = Math.exp(-out * 6) * (0.3 + 0.4 * veil) + Math.exp(-out * 26) * 0.22, night = mix3(base, [30, 26, 34], veil * 0.6).map((k, i) => k + glow * [104, 20, 20][i]);
  if (far >= 1) return night;
  // towards its lower edge it sinks into the haze
  const face = moonFace(mx, my), thin = veil * 0.06 + smooth(0.4, 1.1, my) * 0.3; return face.map((k, i) => mix(k, night[i], thin));
}
// dark strips of cloud in front of the moon, from 0 to 1
const strips = (u, v) => { const [x, y] = toMoon(u, v), far = Math.hypot(x, y); return far > 2.2 ? 0 : 0.6 * smooth(0.13, 0.44, cloud(u * 5 + 3 + cloud(u * 4, v * 9, 3) * 0.7, v * 21 + 4, 5)) * smooth(2.2, 0.9, far); };
// northern lights over the valley: two curtains, strongest away from the moon
function lights(u, v) {
  let sum = 0;
  for (const [at, power, seed] of [[0.27, 1, 2], [0.15, 0.55, 11]]) {
    const w = cloud(u * 2.1 + seed, v * 0.5 + seed, 4), d = v - (at + w * 0.2 + u * 0.05), curtain = d > 0 ? Math.exp(-d * 30) : Math.exp(d * 6);
    sum += power * curtain * (0.35 + 0.65 * smooth(-0.25, 0.45, cloud(u * 34 + w * 9 + seed, v * 1.1, 4))) * smooth(-0.05, 0.12, u) * smooth(0.54, 0.2, u) * (0.75 + 0.75 * smooth(-0.3, 0.3, cloud(u * 3 + 9 + seed, 1, 3)));
  }
  return sum;
}
const sky = NAME === 'moon' ? moonlit : dusk;

const px = new Float32Array(W * H * 3), depth = new Float32Array(VIEW.fog ? W * H : 0).fill(1e3);
const put = (x, y, c) => { const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const alpha = new Float32Array(W * H).fill(255), EDGE = NAME === 'snow' || NAME === 'rock';

// the edges: two drifts, the far one in shadow, that run out into the flat colour of the section below them
if (EDGE) {
  const flat = NAME === 'snow' ? [228, 235, 238] : [12, 18, 24], shade = NAME === 'snow' ? [128, 147, 161] : [38, 51, 62], light = NAME === 'snow' ? [246, 250, 252] : [78, 96, 109];
  const line = (x, k) => H * (k ? 0.5 : 0.3) - ridges(x * (k ? 5 : 8) + k * 7 + 2, k * 3.1 + 0.4, 8) * H * (k ? 0.42 : 0.34) + H * (k ? 0.16 : 0.12) + cloud(x * 3 + k * 9, k + 0.5, 3) * H * 0.3;
  for (let x = 0; x < W; x++) {
    const u = x / W * (W / H) / 13.3, a = line(u, 0), b = line(u, 1);
    for (let y = 0; y < H; y++) {
      const near = y > b, top = near ? b : a, depth = (y - top) / (H * (near ? 0.5 : 0.7)), n = cloud(u * 26 + y / H * 2.2, y / H * 3.4 + (near ? 4 : 0), 6);
      const c = mix3(shade, light, Math.min(1, Math.max(0, (near ? 0.72 : 0.3) + n * 1.5 - depth * 0.25)));
      put(x, y, mix3(c, flat, Math.max(near ? smooth(0, 0.75, depth) : 0, smooth(0.62, 0.97, y / H)))); alpha[y * W + x] = y >= Math.min(a, b) ? 255 : 0;
    }
  }
} else for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, sky(x / W, y / H));
if (NAME === 'moon') { // the moon through thin mist: a soft face, and a wide glow that spills over its edge
  const reach = MOON.r * 2.1 * H, x0 = Math.max(0, Math.round(MOON.u * W - reach)), y0 = Math.max(0, Math.round(MOON.v * H - reach)), w = Math.min(W, Math.round(MOON.u * W + reach)) - x0, h = Math.min(H, Math.round(MOON.v * H + reach)) - y0;
  const blur = (from, size) => [1, w].reduce((src, step) => { // along the rows, then along the columns
    const out = new Float32Array(src.length), r = Math.ceil(size * 2.6), weights = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * size * size))), sum = weights.reduce((a, b) => a + b);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let v = 0; for (let i = -r; i <= r; i++) { const X = step === 1 ? Math.min(w - 1, Math.max(0, x + i)) : x, Y = step === 1 ? y : Math.min(h - 1, Math.max(0, y + i)); v += src[(Y * w + X) * 3 + c] * weights[i + r]; } out[(y * w + x) * 3 + c] = v / sum; }
    return out;
  }, from);
  const face = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w * 3; x++) face[y * w * 3 + x] = px[((y0 + y) * W + x0) * 3 + x];
  const soft = blur(face, H * 0.0052), glow = blur(face, H * 0.024);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const far = Math.hypot(...toMoon((x0 + x) / W, (y0 + y) / H)), fade = smooth(2, 1.3, far), i = (y * w + x) * 3, o = ((y0 + y) * W + x0 + x) * 3;
    for (let c = 0; c < 3; c++) px[o + c] = mix(px[o + c], soft[i + c] * 0.8 + glow[i + c] * 0.42, fade);
  }
}
if (NAME === 'moon') for (let k = 0; k < 5200; k++) { // stars, closer together in a band across the sky
  const x = random() * 0.998, y = Math.pow(random(), 1.15) * 0.62, band = Math.exp(-(((y - 0.46 + x * 0.62) / 0.11) ** 2)), [mx, my] = toMoon(x, y), far = Math.hypot(mx, my);
  if (far < 1.05 || random() > 0.22 + band * 0.78) continue; const b = (Math.pow(random(), 7) * 235 + 16 + band * 20) * (1 - Math.exp(-(far - 1) * 1.5)) * smooth(0.6, 0.3, y), size = b > 120 ? 1.5 : 0.9, tone = random();
  const X = x * W, Y = y * H, R = size * W / 2880; for (let j = Math.floor(Y - R * 2); j <= Y + R * 2; j++) for (let i = Math.floor(X - R * 2); i <= X + R * 2; i++) if (i >= 0 && j >= 0 && i < W && j < H) { const a = b * Math.exp(-(((i - X) ** 2 + (j - Y) ** 2) / (R * R * 0.7))), o = (j * W + i) * 3; px[o] += a * mix(0.82, 1, tone); px[o + 1] += a * 0.93; px[o + 2] += a * mix(1, 0.84, tone); }
}

// walk each column of the picture away from the viewer and draw the land where it rises above what is already there
function shade(x, z, h, haze, v) {
  // the slope is measured on the near side only, so a ridge never takes light from behind it
  const e = 0.0035 * z, nx = (h - height(x + e, z)) / e, nz = (height(x, z - e) - h) / e, n = Math.hypot(nx, 1, nz);
  const lit = Math.max(0, (nx * SUN[0] + SUN[1] + nz * SUN[2]) / n), snow = smooth(0.3, 0.52, 1 / n + cloud(x * 1.7, z * 1.7, 4) * 0.3);
  const c = mix3([40, 44, 50], [208, 218, 227], snow).map((k, i) => k * (0.17 + 1.02 * lit) * VIEW.tint[i]);
  const air = 1 - Math.exp(-Math.pow(z / 36, 1.8)), mist = smooth(3.2, 0, h) * smooth(6, 26, z) * 0.7, dark = 1 - 0.62 * smooth(0.62, 1, v);
  return mix3(c, haze, Math.min(0.97, air + mist * (1 - air))).map((k, i) => k * dark * [0.86, 0.89, 0.95][i]);
}
if (VIEW.peaks) for (let sx = 0; sx < W; sx++) {
  const dir = (sx / W - 0.5) * W / FOCAL, haze = sky(sx / W, 0.57); let top = H, before = null, z0 = 1.6, z1 = 1.6, q0 = -9, q1 = -9; // the last two steps and how high they look
  const step = z => { // draws what this step adds to the column. Land that was hidden until now does not mix with the ridge in front of it
    const x = dir * z, h = height(x, z), q = (h - EYE) / z, sy = Math.max(0, Math.floor(HORIZON - q * FOCAL)); if (sy >= top) { before = null; return q; }
    const col = shade(x, z, h, haze, sy / H), from = before || col; before = col;
    for (let y = sy; y < top; y++) { put(sx, y, mix3(from, col, Math.min(1, (top - y) / Math.max(1, top - sy)))); if (VIEW.fog) depth[y * W + sx] = z; }
    top = sy; return q;
  };
  for (let z = 1.6; z < 62 && top; z *= 1.0015) {
    const x = dir * z, q = (height(x, z) - EYE) / z;
    if (q1 > q0 && q1 > q && HORIZON - q1 * FOCAL < top + 12) { // just past the top of a ridge: find the exact top and draw the way up to it finely
      let a = z0, b = z; const look = v => (height(dir * v, v) - EYE) / v; for (let k = 0; k < 14; k++) { const m = a + (b - a) / 3, n = b - (b - a) / 3; if (look(m) < look(n)) a = m; else b = n; }
      for (let k = 1; k <= 6; k++) step(z0 + ((a + b) / 2 - z0) * k / 6);
    }
    step(z); z0 = z1; q0 = q1; z1 = z; q1 = q;
  }
}

// fog: banks that lie across the valley, each in front of the land behind it, brighter below the moon
const BANKS = [[46, 0.52, 0.075, 0.85], [37, 0.585, 0.06, 0.8], [27, 0.635, 0.05, 0.85], [18, 0.69, 0.05, 0.8], [11, 0.765, 0.055, 0.7], [6, 0.86, 0.07, 0.6]]; // distance, height in the picture, thickness, strength
if (VIEW.fog) for (let i = 0; i < W * H; i++) if (depth[i] < 900) { const g = 0.3 * smooth(0.75, 0.1, i % W / W); const u = i % W / W, w = Math.exp(-(((u - MOON.u - 0.06) / 0.2) ** 2)) * smooth(60, 16, depth[i]) * smooth(4, 14, depth[i]); px[i * 3] *= (1 + g * 0.5) * (1 + w * 0.85); px[i * 3 + 1] *= 1 - g * 0.25; } // the northern lights and the moon shine on the snow
// the wanderer: our own figure, seen from behind on a rock in front, with a greatsword, a round shield and a hound, looking at the moon.
// x and y are in body heights from the feet, with up as plus. night.js draws the same cloak while it moves
const HERO = { u: 0.72, v: 0.812, size: 0.31 };
const curve = (pts, closed = true) => pts.flatMap((p, i) => { // a smooth outline through the points
  const n = pts.length, g = k => closed ? pts[(k + n) % n] : pts[Math.min(n - 1, Math.max(0, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return Array.from({ length: 10 }, (_, s) => { const t = s / 10; return [0, 1].map(q => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q])))); });
});
const within = (p, x, y) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const [CLOAK, STONE, HAIR, FUR, GRIP, STEEL, HOUND, SHIELD, HELM, MAIL] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const BACK = { x: 0.012, y: 0.545, r: 0.152 }, SWORD = -0.262; // the middle of the shield, and where the sword stands
const FIGURE = [ // later parts lie on top of earlier ones
  [CLOAK, curve([[-0.1, 0.12], [-0.1, 0.03], [-0.135, -0.008], [-0.04, -0.012], [-0.03, 0.12]])], [CLOAK, curve([[0.03, 0.12], [0.045, 0.03], [0.03, -0.012], [0.135, -0.008], [0.11, 0.12]])],
  [CLOAK, curve([[-0.07, 0.84], [-0.155, 0.775], [-0.172, 0.62], [-0.16, 0.44], [-0.185, 0.24], [-0.215, 0.085], [-0.15, 0.1], [-0.08, 0.055], [-0.01, 0.085], [0.07, 0.045], [0.14, 0.085], [0.215, 0.07], [0.185, 0.25], [0.158, 0.45], [0.165, 0.62], [0.15, 0.775], [0.07, 0.84]])],
  [GRIP, [[SWORD - 0.0095, 0.63], [SWORD - 0.0095, 0.83], [SWORD + 0.0095, 0.83], [SWORD + 0.0095, 0.63]]], [STEEL, curve([[SWORD - 0.021, 0.842], [SWORD, 0.866], [SWORD + 0.021, 0.842], [SWORD, 0.818]])],
  [STEEL, [[SWORD - 0.026, 0.62], [SWORD - 0.021, 0.07], [SWORD, -0.02], [SWORD + 0.021, 0.07], [SWORD + 0.026, 0.62]]], [STEEL, curve([[SWORD - 0.1, 0.606], [SWORD - 0.104, 0.632], [SWORD - 0.04, 0.646], [SWORD + 0.04, 0.646], [SWORD + 0.104, 0.632], [SWORD + 0.1, 0.606], [SWORD + 0.04, 0.618], [SWORD - 0.04, 0.618]])],
  [CLOAK, curve([[-0.13, 0.77], [-0.19, 0.715], [-0.232, 0.7], [-0.282, 0.708], [-0.288, 0.742], [-0.25, 0.76], [-0.2, 0.778], [-0.14, 0.815]])], // the arm, with the hand on the grip
  [SHIELD, Array.from({ length: 60 }, (_, i) => [BACK.x + Math.cos(i / 60 * 6.2832) * BACK.r, BACK.y + Math.sin(i / 60 * 6.2832) * BACK.r])],
  [FUR, curve(Array.from({ length: 46 }, (_, i) => { const a = i / 46 * 6.283, r = 1 + (i % 2 ? 0.1 : -0.08) + noise(i * 1.7, 4) * 0.14; return [Math.cos(a) * 0.17 * r, 0.805 + Math.sin(a) * 0.06 * r]; }))],
  [HAIR, curve([[-0.018, 0.86], [0.036, 0.86], [0.044, 0.83], [0.03, 0.795], [0.04, 0.76], [0.026, 0.725], [0.032, 0.69], [0.018, 0.655], [0.006, 0.62], [-0.006, 0.655], [-0.014, 0.69], [-0.006, 0.725], [-0.022, 0.76], [-0.01, 0.795], [-0.026, 0.83]])],
  [MAIL, curve([[-0.064, 0.925], [-0.074, 0.88], [-0.094, 0.838], [-0.05, 0.822], [0.0, 0.83], [0.05, 0.822], [0.094, 0.838], [0.074, 0.88], [0.064, 0.925]])],
  [HELM, curve([[-0.068, 0.902], [-0.073, 0.945], [-0.056, 0.988], [-0.018, 1.022], [0.0, 1.052], [0.018, 1.022], [0.056, 0.988], [0.073, 0.945], [0.068, 0.902], [0.0, 0.894]])],
  [HOUND, curve([[0.3, -0.012], [0.283, 0.018], [0.318, 0.045], [0.326, 0.14], [0.288, 0.215], [0.282, 0.275], [0.292, 0.318], [0.25, 0.334], [0.192, 0.366], [0.16, 0.396], [0.166, 0.416], [0.215, 0.418], [0.262, 0.43], [0.29, 0.452], [0.308, 0.502], [0.33, 0.458], [0.352, 0.492], [0.372, 0.438], [0.412, 0.372], [0.458, 0.28], [0.496, 0.18], [0.518, 0.09], [0.51, 0.035], [0.6, 0.022], [0.672, 0.062], [0.69, 0.045], [0.63, -0.008], [0.5, -0.014]])],
];
const ROCK = curve([[-0.5, -1.4], [-0.42, -0.8], [-0.52, -0.5], [-0.43, -0.28], [-0.56, -0.12], [-0.62, -0.035], [-0.4, -0.006], [-0.1, 0.0], [0.3, 0.004], [0.68, -0.012], [0.98, -0.1], [1.2, -0.13], [1.5, -0.3], [2.0, -0.42], [2.7, -0.8], [2.7, -1.4]]);
// the part of the cloak that flies. night.js has the same lines
const flying = (x, y, t) => { const s = (0.79 - y) / 0.6, hem = 1 + 0.07 * Math.sin(x * 15 - t * 3.4) + 0.04 * Math.sin(x * 33 - t * 5); return s > 0 && s < hem && x > 0 && x < 0.1 + 0.36 * Math.pow(s, 1.3) + s * (0.045 * Math.sin(s * 7 - t * 3.1) + 0.022 * Math.sin(s * 15 - t * 4.7)); };
// planks with an iron rim and boss, and our own sign: the diamond of a quest you are on, half filled
function shield(x, y, n) {
  const far = Math.hypot(x, y), d = Math.abs(x) + Math.abs(y), light = 0.72 + 0.42 * smooth(0.7, -0.9, x * 0.8 - y * 0.6); let c = [66, 27, 25].map(v => v * (Math.abs((x * 3.5 + 10) % 1 - 0.5) > 0.46 ? 0.5 : 1) * (1 + n * 0.22));
  if (d < 0.72 && (d > 0.6 || x > 0)) c = [158, 102, 60]; if (far < 0.17) c = [112, 66, 60].map(v => v * (1.15 - far * 2.6)); if (far > 0.88) c = [106, 62, 58];
  return c.map(v => v * light);
}
function stand(target, moving) { // moving: only the flying part of the cloak, for the still picture
  const k = H * HERO.size, X = HERO.u * W, Y = HERO.v * H, x0 = Math.max(0, Math.floor(X - k * 2.3)), x1 = Math.min(W, Math.ceil(X + k * 2.7)), y0 = Math.floor(Y - k * 1.32), w = x1 - x0, h = H - y0, part = new Uint8Array(w * h), body = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (x0 + i - X) / k, y = (Y - y0 - j) / k, o = j * w + i;
    if (x > -0.38 && x < 0.72 && y > -0.03) for (const [id, p] of FIGURE) if (within(p, x, y)) body[o] = id;
    if (moving) part[o] = body[o] ? 0 : flying(x, y, 0) ? CLOAK : 0;
    else part[o] = body[o] || (y < 0.04 && within(ROCK, x + noise(y * 6, 5) * 0.05, y - noise(x * 4, 3) * 0.03 * smooth(0.5, 0.9, Math.abs(x)) - noise(x * 19, 8) * 0.012) ? STONE : 0);
    if (moving && part[o]) body[o] = part[o];
  }
  const solid = (i, j) => i >= 0 && j >= 0 && i < w && j < h && (body[j * w + i] > 0), stone = (x, y) => ridges(x * 1.7 + 3, y * 2.4 + 1, 6) * 0.5 + cloud(x * 5, y * 9, 4) * 0.3;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = part[j * w + i]; if (!q) continue; const x = (x0 + i - X) / k, y = (Y - y0 - j) / k, o = ((y0 + j) * W + x0 + i) * 3; let c;
    if (q === STONE) {
      let top = 0; while (top < 80 && part[Math.max(0, j - Math.round(top * k / 500)) * w + i] === STONE) top += 4; // how far below the snow line
      const e = 0.01, lit = 0.5 + (stone(x - e, y + e) - stone(x, y)) * 11, snow = smooth(30 + noise(x * 7, 2) * 34, 2, top); c = mix3([13, 8, 11], [58, 27, 30], lit); c = mix3(c, [128, 66, 72], snow * (0.62 + noise(x * 15, y * 20) * 0.35));
    } else {
      let moon = 0; for (const d of [0.003, 0.007, 0.012, 0.02]) { if (!solid(Math.round(i - d * k * 0.9), Math.round(j - d * k * 0.6))) moon += 0.25; }
      const fold = noise(x * 21 + y * 2.5, y * 1.5 + 7), n = noise(x * 90 + y * 20, y * 34), side = smooth(0.05, -0.2, x);
      c = q === CLOAK ? [25 + fold * 15 + side * 17, 12 + fold * 7 + side * 4, 16 + fold * 8 + side * 5] : q === FUR ? [56 + n * 34, 34 + n * 22, 35 + n * 21] : q === HAIR ? [52, 26, 21].map(v => v * (0.82 + 0.3 * noise(x * 95, y * 11)) * (y < 0.84 ? 0.62 + 0.5 * Math.abs(Math.sin(y * 88 + x * 26)) : 1))
        : q === STEEL ? (y > 0.6 ? [104, 60, 44] : Math.abs(x - SWORD) < 0.005 && y > 0.16 ? [58, 30, 34] : x < SWORD ? [172, 88, 86] : [84, 44, 49]).map(v => v * (0.9 + 0.2 * noise(y * 9, x * 60))) : q === GRIP ? [50, 26, 21].map(v => v * (0.8 + 0.4 * Math.abs(Math.sin(y * 150 + x * 60)))) : q === HOUND ? [29 + n * 7, 18 + n * 4, 20 + n * 4]
        : q === SHIELD ? shield((x - BACK.x) / BACK.r, (y - BACK.y) / BACK.r, n) : q === MAIL ? [50, 31, 34].map(v => v * (0.72 + 0.5 * Math.abs(Math.sin(x * 300 + Math.round(y * 110) * 1.57)) * Math.abs(Math.sin(y * 345))))
        : (y < 0.921 || Math.abs(x) < 0.008 ? [134, 80, 52] : [78, 44, 47]).map(v => v * (0.66 + 0.75 * smooth(0.05, -0.06, x) + 0.16 * noise(x * 40, y * 40)));
      const r = q === GRIP || q === STEEL ? 0 : 1; c = [c[0] + r * moon * 118, c[1] + r * moon * 30, c[2] + r * moon * 28]; // an edge of moonlight on the left and above
    }
    target[o] = c[0]; target[o + 1] = c[1]; target[o + 2] = c[2]; if (!moving) depth[(y0 + j) * W + x0 + i] = 4;
  }
}
if (VIEW.fog) stand(px, false);
const clear = VIEW.fog && px.slice(); // the moving version on the page adds its own lights and fog to this one
if (VIEW.fog) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, u = x / W, v = y / H, light = depth[i] > 900 ? (Math.hypot(...toMoon(u, v)) < 1 ? 0 : lights(u, v)) : 0;
  if (depth[i] > 900) { const s = strips(u, v); if (s) for (const c of [0, 1, 2]) px[i * 3 + c] = mix(px[i * 3 + c], [19, 15, 19][c], s); }
  if (light) { px[i * 3] += light * 98; px[i * 3 + 1] += light * 15; px[i * 3 + 2] += light * 14; }
  if (v < 0.36) continue;
  const glow = Math.exp(-(((u - MOON.u) / 0.24) ** 2)), o = i * 3; let c = [px[o], px[o + 1], px[o + 2]];
  for (const [far, at, thick, strength] of BANKS) {
    const past = smooth(far * 0.86, far * 1.14, depth[i]); if (!past) continue;
    const k = Math.min(3, 60 / far), drift = cloud(u * k * 1.5 + far, v * k * 4.2 + far * 0.7 + cloud(u * k * 2 + 5, v * k * 3 + far, 3) * 0.5, 6), line = at + cloud(u * 3 + far * 1.7, far, 3) * 0.07;
    const d = v - line, body = d < 0 ? Math.exp(-((d / thick) ** 2)) : Math.exp(-((d / (thick * 2.1)) ** 2)); // thin at the top, deep below
    const a = past * strength * body * smooth(-0.42, 0.34, drift), shine = 0.72 + glow * 0.5, near = mix(1, 0.62, smooth(30, 6, far));
    const warm = glow * 0.62; c = mix3(c, mix3([46, 39, 42], [98, 42, 34], warm).map(k => k * shine * near), Math.min(0.96, a));
  }
  px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
}

// half size with every four pixels averaged, which smooths the ridge lines, plus a little grain against banding
function save(file, px) {
  const w = W >> 1, h = H >> 1, N = EDGE ? 4 : 3, raw = Buffer.alloc((w * N + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const grain = random() - 0.5;
    for (let c = 0; c < 3; c++) {
      const i = (y * 2 * W + x * 2) * 3 + c, v = (px[i] + px[i + 3] + px[i + W * 3] + px[i + W * 3 + 3]) / 4;
      raw[y * (w * N + 1) + 1 + x * N + c] = Math.max(0, Math.min(255, v + grain * 2));
    }
    if (EDGE) { const i = y * 2 * W + x * 2; raw[y * (w * 4 + 1) + 4 + x * 4] = (alpha[i] + alpha[i + 1] + alpha[i + W] + alpha[i + W + 1]) / 4; }
  }
  png(file, w, h, N, raw);
}
if (VIEW.fog) stand(px, true);
save(OUT, px);
if (VIEW.fog) { // distances from 1.6 to 62 as grey, the sky as white. src/web/night.js turns them back
  save(OUT.replace('.png', '-clear.png'), clear); const grey = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) grey[i * 3] = grey[i * 3 + 1] = grey[i * 3 + 2] = depth[i] > 900 ? 255 : Math.log(depth[i] / 1.6) / Math.log(62 / 1.6) * 225;
  save(OUT.replace('.png', '-depth.png'), grey);
}
