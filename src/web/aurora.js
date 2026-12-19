// The northern lights on the first screen. The page starts with a still picture of them, and this fades in on top once the page has loaded.
// It has to stay cheap: few dots, 30 pictures a second, and only while it is in view. A slow computer keeps the still picture.
const canvas = document.querySelector('.aurora'), still = matchMedia('(prefers-reduced-motion: reduce)');
const SHADER = `#version 300 es
precision highp float;
uniform sampler2D tile; uniform vec2 size, span; uniform float time; out vec4 color;
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture(tile, (i + f + .5) / 256.).r * 2. - 1.; }
float cloud(vec2 p, int octaves) { float sum = 0., a = .5; for (int i = 0; i < octaves; i++) { sum += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return sum; }
vec3 curtain(vec2 p, float at, float seed) {
  float fold = cloud(vec2(p.x * 2.7 + seed + time * .03, seed + time * .042), 3); // the curtain folds slowly
  float d = p.y - (at + fold * .27 + p.x * .04), along = p.x + fold * .16 + p.y * .12 * noise(vec2(p.x * 2. + seed, time * .05)); // the rays lean and follow the folds
  float rays = smoothstep(-.34, .4, cloud(vec2(along * 46. + time * .22, p.y * .7 + seed + time * .16), 3)); // and flicker
  float swell = smoothstep(-.32, .36, cloud(vec2(p.x * 3. + seed - time * .16, seed + time * .1), 2)); // brighter parts travel along it
  float edge = d > 0. ? exp(-d * 48.) : exp(d * 21.), high = d > 0. ? 0. : exp(d * 6.5) * (1. - exp(d * 30.)); // a bright lower edge, with rays that rise from it
  return (edge * (.5 + .5 * rays) * 1.05 * vec3(.1, .56, .42) + high * (.12 + .88 * rays) * .8 * mix(vec3(.094, .494, .392), vec3(.19, .27, .44), smoothstep(.08, .3, -d) * .7)) * (.22 + 1.1 * swell); // green, and a little violet high up
}
void main() {
  vec2 p = vec2((gl_FragCoord.x - size.x * .5) / span.x + .5, (size.y - gl_FragCoord.y) / span.y);
  // the same sky as dusk() in scripts/art.js
  vec3 c = mix(vec3(.051, .075, .106), vec3(.384, .443, .475), pow(smoothstep(0., .64, p.y), 1.5));
  c = mix(c, vec3(.204, .243, .278), smoothstep(-.12, .42, cloud(vec2(p.x * 2.4 - time * .006 + noise(vec2(p.x * 3., p.y * 6.)) * .4, p.y * 6.5), 4)) * .4 * (1. - p.y * .6));
  c += exp(-((p.x - .5) * (p.x - .5) * 9. + (p.y - .52) * (p.y - .52) * 26.)) * vec3(.22, .192, .141);
  vec3 light = (curtain(p, .19, 2.) + .45 * curtain(p, .11, 11.)) * smoothstep(0., .22, p.x) * (1. - smoothstep(.66, 1.04, p.x));
  c += light / (1. + .5 * light.g); // never so bright that the words on top get hard to read
  color = vec4(c + (texelFetch(tile, ivec2(gl_FragCoord.xy) & 255, 0).r - .5) / 120., 1); // a little grain against bands in the dark
}`;

function start() {
  // no real graphics card: the browser says so, and the still picture stays
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) return;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [gl.FRAGMENT_SHADER, SHADER]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return; gl.useProgram(program);
  let seed = 77; const dust = Uint8Array.from({ length: 65536 }, () => (seed = seed * 16807 % 2147483647) >> 8 & 255), at = name => gl.getUniformLocation(program, name);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, dust); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  let time = 0, last = 0, seen = false, running = false, off = false, drawn = 0, spent = 0;
  const size = () => { // one dot for every two CSS pixels, at most 800 wide. The picture below covers its box with a width of 1.6 times the height
    const box = canvas.parentElement, w = box.clientWidth, h = box.clientHeight, scale = Math.min(.5, 800 / w), wide = Math.max(w, h * 1.6) * scale;
    canvas.width = Math.round(w * scale); canvas.height = Math.round(canvas.clientHeight * scale); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(at('size'), canvas.width, canvas.height); gl.uniform2f(at('span'), wide, wide * .625);
  };
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame); const gap = now - last; if (gap < 30) return; last = now;
    time += Math.min(100, gap) / 1000; gl.uniform1f(at('time'), time); gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('on');
    if (++drawn > 30 && drawn <= 90) { spent += gap; if (drawn === 90 && spent / 60 > 55) { off = true; check(); } } // under 18 pictures a second: not worth it here
  }
  function check() { const on = seen && !still.matches && !off; if (still.matches || off) canvas.classList.remove('on'); if (on && !running) { running = true; last = performance.now(); size(); requestAnimationFrame(frame); } else if (!on) running = false; }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; check(); }).observe(canvas);
  new ResizeObserver(() => { if (running) size(); }).observe(canvas); still.addEventListener('change', check);
  canvas.addEventListener('webglcontextlost', () => { off = true; check(); });
}
if (canvas && !navigator.connection?.saveData) {
  const soon = () => (window.requestIdleCallback || setTimeout)(start);
  if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
}
