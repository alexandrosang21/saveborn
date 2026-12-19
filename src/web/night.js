// The night at the end of the page: northern lights, fog that drifts between the mountains, a wanderer whose cloak flies in the wind, and now and then a shooting star.
// The page starts with a still picture. This lays a clear version of it on top and draws the moving parts over that.
// scripts/make-art.js makes all three pictures. The grey one says how far away everything is, so the fog can go behind a ridge.
import clearUrl from '../assets/night-clear.webp?url';
import depthUrl from '../assets/night-depth.webp?url';

const live = document.querySelector('.night-live'), still = matchMedia('(prefers-reduced-motion: reduce)');
const SHADER = `#version 300 es
precision highp float;
uniform sampler2D tile, depth; uniform vec2 size, offset, span; uniform float time; out vec4 color;
const vec2 MOON = vec2(.64, .28); const float R = .108;
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(tile, (i + f + .5) / 256.).r * 2. - 1.; }
float cloud(vec2 p, int octaves) { float sum = 0., a = .5; for (int i = 0; i < octaves; i++) { sum += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return sum; }
float square(float x) { return x * x; } // pow() of a negative number gives nothing on some graphics cards
const vec2 HERO = vec2(.72, .812); // the wanderer's feet. The figure itself is in the picture, the cloak flies here
float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }
float curtain(vec2 p, float at, float seed) {
  float w = cloud(vec2(p.x * 2.1 + seed + time * .011, p.y * .5 + seed + time * .023), 4), d = p.y - (at + w * .2 + p.x * .05);
  float rays = cloud(vec2(p.x * 34. + w * 9. + seed + time * .07, p.y * 1.1 + time * .05), 4), swell = cloud(vec2(p.x * 3. + 9. + seed - time * .045, 1. + time * .06), 3);
  return (d > 0. ? exp(-d * 30.) : exp(d * 6.)) * (.3 + .7 * smoothstep(-.25, .45, rays)) * smoothstep(-.05, .12, p.x) * (1. - smoothstep(.14, .54, p.x)) * (.75 + 1.05 * smoothstep(-.3, .3, swell));
}
void main() {
  vec2 p = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - offset) / span; float disc = length((p - MOON) * vec2(2, 1.04)) / R, grey = texture(depth, p).r, far = grey > .94 ? 1000. : 1.6 * exp(grey * 4.1446);
  float air = smoothstep(.84, .94, grey), sky = air * smoothstep(.98, 1.03, disc); vec3 c = vec3(0); float a = 0.;
  if (sky > 0. && p.y < .62) {
    float l = curtain(p, .27, 2.) + .55 * curtain(p, .15, 11.); c += l * vec3(.385, .059, .055) * sky;
    float turn = floor(time / 11.), s = fract(time / 11.) * 11. / .8; // a shooting star every 11 seconds
    if (s < 1. && turn > 0.) { vec2 from = vec2(.12 + hash(turn) * .4, .08 + hash(turn + 7.) * .14), way = vec2(.13 + hash(turn + 3.) * .06, .075), q = p - from; float l2 = dot(way, way), k = clamp(dot(q * vec2(4, 1), way * vec2(1, 1)) / dot(way * vec2(4, 1), way), 0., s); c += vec3(.9, .96, 1) * (1. - smoothstep(0., .0022, length((q - way * k) * vec2(2, 1)))) * smoothstep(s - .45, s, k) * sin(s * 3.14) * sky; }
  }
  a = min(1., max(c.r, max(c.g, c.b))); // browsers may drop light that has no opacity of its own
  if (air > 0. && disc < 2.2) { // dark strips of cloud drift in front of the moon
    float wind = time * .03, strip = .55 * smoothstep(.14, .45, cloud(vec2(p.x * 5. + 3. - wind + cloud(vec2(p.x * 4. - wind, p.y * 9. + time * .02), 3) * .7, p.y * 21. + 4.), 5)) * (1. - smoothstep(.9, 2.2, disc)) * air;
    c = mix(c, vec3(.075, .059, .075), strip); a += (1. - a) * strip;
  }
  // the same banks as in make-art.js, from far to near: distance, height in the picture, thickness, strength
  vec4 banks[7] = vec4[7](vec4(46, .52, .075, .85), vec4(37, .585, .06, .8), vec4(27, .635, .05, .85), vec4(18, .69, .05, .8), vec4(11, .765, .055, .7), vec4(6, .86, .07, .6), vec4(2.4, .97, .08, .45));
  float near = exp(-square((p.x - MOON.x) / .24)), shine = .72 + .5 * near, ember = (1. - smoothstep(.1, .7, p.x)) * .03;
  if (p.y > .2) for (int i = 0; i < 7; i++) {
    vec4 b = banks[i]; float past = smoothstep(b.x * .86, b.x * 1.14, far); if (past <= 0.) continue;
    float k = min(3., 60. / b.x), wind = time * (.034 + .26 / b.x), line = b.y + cloud(vec2(p.x * 3. + b.x * 1.7 - wind * .6, b.x + time * .05), 3) * .095, d = p.y - line;
    float body = d < 0. ? exp(-square(d / b.z)) : exp(-square(d / (b.z * 2.1))); body = max(0., body - .012); if (body <= 0.) continue;
    float swirl = cloud(vec2(p.x * k * 2. + 5. - wind, p.y * k * 3. + b.x + time * .035), 3), drift = cloud(vec2(p.x * k * 1.5 + b.x - wind, p.y * k * 4.2 + b.x * .7 + swirl * .6), 5);
    float f = min(.96, past * b.w * body * smoothstep(-.31, .3, drift)); vec3 fog = (mix(vec3(.18, .153, .165), vec3(.384, .165, .133), near * .62) * shine + vec3(ember, 0, ember * .2)) * mix(1., .62, (1. - smoothstep(6., 30., b.x)));
    c = mix(c, fog, f); a += (1. - a) * f;
  }
  float front = step(abs(grey - .221), .035); // the wanderer and the rock
  vec2 q = vec2((p.x - HERO.x) * 2., HERO.y - p.y) / .31;
  if (front < .5 && q.x > 0. && q.x < .75 && q.y > .05 && q.y < .82) { // the same lines as in make-art.js
    float s = (.79 - q.y) / .6, hem = 1. + .07 * sin(q.x * 15. - time * 3.4) + .04 * sin(q.x * 33. - time * 5.), w = max(s, 0.);
    float edge = .1 + .36 * pow(w, 1.3) + w * (.045 * sin(w * 7. - time * 3.1) + .022 * sin(w * 15. - time * 4.7)) - q.x;
    float cloak = step(0., s) * step(0., q.x) * smoothstep(0., .008, edge) * smoothstep(0., .014, hem - s);
    vec3 cloth = vec3(.098, .047, .063) * (1. + .75 * noise(vec2(q.x * 19. + w * 3. - time * 1.3, q.y * 1.6 - time * .4)));
    c = mix(c, cloth, cloak); a += (1. - a) * cloak;
  }
  float grain = (texelFetch(tile, ivec2(gl_FragCoord.xy) & 255, 0).r - .5) / 200.; color = vec4(clamp(c + grain * a, 0., a), a); // a little grain against bands in the dark
}`;

async function load() {
  const [image, canvas] = live.children, gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  const far = new Image(); far.src = depthUrl; image.src = clearUrl; await Promise.all([far.decode(), image.decode()]);
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [gl.FRAGMENT_SHADER, SHADER]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
  const at = name => gl.getUniformLocation(program, name), texture = (unit, wrap, ...data) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, ...data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  let seed = 77; const dust = Uint8Array.from({ length: 65536 }, () => (seed = seed * 16807 % 2147483647) >> 8 & 255); // random grey dots: the stuff that clouds are made of
  texture(0, gl.REPEAT, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, dust); texture(1, gl.CLAMP_TO_EDGE, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, far); gl.uniform1i(at('tile'), 0); gl.uniform1i(at('depth'), 1);

  let time = 0, last = 0, seen = false, running = false, lost = false;
  const size = () => { // fog is soft, so one dot per CSS pixel is enough. The picture is twice as wide as high and covers the box
    const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight, wide = Math.max(w, h * 2), [x, y] = getComputedStyle(image).objectPosition.split(' ').map(parseFloat);
    gl.viewport(0, 0, w, h); gl.uniform2f(at('size'), w, h); gl.uniform2f(at('span'), wide, wide / 2); gl.uniform2f(at('offset'), (w - wide) * x / 100, (h - wide / 2) * y / 100);
  };
  function frame(now) { if (!running) return; time += Math.min(50, now - last) / 1000; last = now; gl.uniform1f(at('time'), time); gl.drawArrays(gl.TRIANGLES, 0, 3); live.classList.add('on'); requestAnimationFrame(frame); }
  const check = () => { const on = seen && !still.matches && !lost; if (still.matches || lost) live.classList.remove('on'); if (on && !running) { running = true; last = performance.now(); size(); requestAnimationFrame(frame); } else if (!on) running = false; };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; check(); }).observe(live);
  new ResizeObserver(() => { if (running) size(); }).observe(live); still.addEventListener('change', check);
  canvas.addEventListener('webglcontextlost', () => { lost = true; check(); });
}
// fetched only when the visitor comes near the end of the page
if (live && !navigator.connection?.saveData) {
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !still.matches) { near.disconnect(); load().catch(() => {}); } }, { rootMargin: '700px' });
  near.observe(live); still.addEventListener('change', () => { near.unobserve(live); near.observe(live); });
}
