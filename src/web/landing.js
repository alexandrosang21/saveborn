// The landing page's moving parts: the quest tree on the first screen, and the snow. The northern lights are in aurora.js, and the night at the end is in night.js.
import './aurora.js';
import './night.js';

const tree = document.querySelector('.tree'), links = tree.querySelector('.tree-links'), drawn = new Map();

const phone = matchMedia('(max-width: 640px)');

// Joins every open part of the tree to the one it grows from. The places are read from the page, so it fits any screen.
function join() {
  const box = tree.getBoundingClientRect(), seen = new Set(), place = n => { const r = n.querySelector('.ic').getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, left: r.left - box.left, top: r.top - box.top, bottom: r.bottom - box.top, mid: r.top + r.height / 2 - box.top }; };
  links.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  for (const n of tree.querySelectorAll('[data-up]')) {
    const twig = n.closest('.twig'), up = tree.querySelector(`[data-node="${n.dataset.up}"]`), me = n.getBoundingClientRect();
    if (!me.width || (twig && (!twig.classList.contains('open') || me.top + 14 > twig.getBoundingClientRect().bottom))) continue;
    const a = place(up), b = place(n), y = up.getBoundingClientRect().bottom - box.top + 5, turn = (y + b.top - 5) / 2, side = Math.sign(b.x - a.x), c = Math.min(12, Math.abs(b.x - a.x) / 2, Math.abs(turn - y)), r = Math.min(12, Math.max(0, b.left - 7 - a.x), Math.max(0, b.mid - a.bottom - 5));
    const d = twig && up.closest('.twig') === twig ? `M${b.x} ${a.bottom + 3}V${b.top - 3}` // one quest after the other
      : phone.matches ? `M${a.x} ${a.bottom + 5}V${b.mid - r}Q${a.x} ${b.mid} ${a.x + r} ${b.mid}H${b.left - 7}` // down and round the corner
      : `M${a.x} ${y}V${turn - c}Q${a.x} ${turn} ${a.x + side * c} ${turn}H${b.x - side * c}Q${b.x} ${turn} ${b.x} ${turn + c}V${b.top - 5}`; // down, across and down again
    const kind = n.matches('[aria-expanded=true], .is-active') || (twig && up.tagName === 'BUTTON') ? 'to-open' : twig && n.matches('.is-done') ? 'to-done' : 'to-other';
    let path = drawn.get(n);
    if (!path) { path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('pathLength', 1); path.style.animationDelay = `${[...n.closest('ul').children].indexOf(n.closest('li')) * 45}ms`; drawn.set(n, path); links.prepend(path); }
    if (path.getAttribute('class') !== kind) { path.setAttribute('class', kind); if (kind === 'to-open') links.append(path); } // the open path lies on top
    path.setAttribute('d', d); seen.add(n);
  }
  for (const [n, path] of drawn) if (!seen.has(n)) { path.remove(); drawn.delete(n); }
}
let until = 0;
function follow() { join(); if (performance.now() < until) requestAnimationFrame(follow); } // keeps the lines attached while a branch opens
const settle = () => { const idle = performance.now() >= until; until = performance.now() + 650; if (idle) follow(); };
tree.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const list = b.parentElement.parentElement, kind = list.classList.contains('tree-kinds'), open = b.getAttribute('aria-expanded') !== 'true';
  if (!open && !phone.matches) return; // on larger screens one branch is always open at each level
  for (const item of list.children) {
    const o = item.querySelector('button'), on = o === b && open, part = document.getElementById(o.getAttribute('aria-controls')); o.setAttribute('aria-expanded', on);
    if (kind) part.hidden = !on; else part.classList.toggle('open', on);
  }
  settle();
});
new ResizeObserver(settle).observe(tree); document.fonts?.ready.then(settle);

const canvas = document.querySelector('.snow'), still = matchMedia('(prefers-reduced-motion: reduce)');
if (canvas && !still.matches) {
  const ctx = canvas.getContext('2d'), flakes = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() ** 2 * .7, p: Math.random() * 6.3 }));
  let running = false, last = 0, w = 0, h = 0;
  const size = () => { const d = Math.min(devicePixelRatio, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#eef2f4'; };
  function frame(t) {
    if (!running) return; const dt = Math.min(50, t - last) / 1000; last = t; ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.y += f.z * 34 * dt / h; f.x += (Math.sin(t / 2600 + f.p) * 9 + 13) * f.z * dt / w; if (f.y > 1) { f.y = -.01; f.x = Math.random(); } if (f.x > 1) f.x = 0;
      ctx.globalAlpha = f.z * .6; ctx.beginPath(); ctx.arc(f.x * w, f.y * h, f.z * 1.9, 0, 6.3); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  const run = on => { if (on && !running) { running = true; last = performance.now(); size(); requestAnimationFrame(frame); } else if (!on) running = false; };
  new IntersectionObserver(([e]) => run(e.isIntersecting && !still.matches)).observe(canvas);
  new ResizeObserver(() => { if (running) size(); }).observe(canvas);
  still.addEventListener('change', () => run(!still.matches));
}
