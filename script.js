const root = document.documentElement;
root.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s) => [...document.querySelectorAll(s)];
const small = matchMedia('(max-width: 820px)');

// Reveal on scroll
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}), { threshold: 0.12 });
$$('.card, .pop').forEach((el) => seen.observe(el));

if (document.querySelector('.hero')) home();

// Click any piece to enlarge it
const box = document.querySelector('.box'), holder = box.querySelector('.holder');
$$('.shot').forEach((b) => b.addEventListener('click', () => { const pic = b.firstElementChild.cloneNode(true);
  if (pic.dataset.full) { pic.removeAttribute('srcset'); pic.loading = 'eager'; pic.src = pic.dataset.full; }
  holder.replaceChildren(pic); box.showModal(); }));
box.addEventListener('click', (e) => { if (!e.target.closest('.holder > *')) box.close(); });

function home() {
// Letters lean away from the pointer and spring back
const mouse = { x: -9999, y: -9999 };
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
const letters = $$('.big i').map((el) => ({ el, v: 0, a: 0, vs: 0, s: 0 }));

// Scalloped outline, used for the portrait and the face
const scallop = (phase, n = 12) => Array.from({ length: 181 }, (_, i) => {
  const t = (i / 180) * Math.PI * 2, r = 47 + 2.6 * Math.cos(n * t + phase);
  return [50 + r * Math.cos(t), 50 + r * Math.sin(t)];
});
const frame = document.querySelector('.scallop'), petal = document.querySelector('.petal');
const drawFrame = (p) => { frame.style.borderRadius = 0; frame.style.clipPath = `polygon(${scallop(p).map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join()})`; };
const drawPetal = (p) => petal.setAttribute('d', 'M' + scallop(p, 10).map(([x, y]) => `${(x * 2).toFixed(1)} ${(y * 2).toFixed(1)}`).join('L') + 'Z');
drawFrame(0); drawPetal(0);

const face = document.querySelector('.face'), pupils = $$('.pupil');
const cards = $$('.card'), photos = document.querySelector('.photos'), strip = document.querySelector('.strip');

// The photo section is as tall as the strip is wide, so scrolling down moves it sideways
const measure = () => {
  photos.style.height = small.matches || calm ? '' : innerHeight + Math.max(0, strip.scrollWidth - innerWidth) + 'px';
  if (small.matches || calm) strip.style.transform = '';
};
measure(); addEventListener('resize', measure); addEventListener('load', () => {
  measure();
  const to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (to) requestAnimationFrame(() => to.scrollIntoView({ behavior: 'instant' }));
});

const near = (r) => r.bottom > 0 && r.top < innerHeight;
function tick(now) {
  const hero = letters[0].el.parentElement.getBoundingClientRect();
  if (near(hero)) {
    letters.forEach((l) => {
      const r = l.el.getBoundingClientRect();
      const dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2);
      const pull = Math.max(0, 1 - Math.hypot(dx, dy) / (r.height * 0.9));
      l.v = (l.v + (-Math.sign(dx) * pull * 13 - l.a) * 0.09) * 0.84; l.a += l.v;
      l.vs = (l.vs + (pull * 0.13 - l.s) * 0.1) * 0.82; l.s += l.vs;
      l.el.style.transform = `rotate(${l.a.toFixed(2)}deg) scale(${(1 + l.s).toFixed(3)},${(1 - l.s).toFixed(3)})`;
    });
  }
  if (near(frame.getBoundingClientRect())) drawFrame(now / 1400);
  const f = face.getBoundingClientRect();
  if (near(f)) {
    drawPetal(-now / 1400);
    const t = Math.atan2(mouse.y - (f.top + f.height * 0.44), mouse.x - (f.left + f.width / 2));
    pupils.forEach((p) => p.setAttribute('transform', `translate(${(Math.cos(t) * 10).toFixed(1)} ${(Math.sin(t) * 10).toFixed(1)})`));
  }
  if (!small.matches) {
    cards.forEach((c, i) => {
      const next = cards[i + 1]; if (!next) return;
      const cover = 1 - Math.min(1, Math.max(0, (next.offsetTop - c.offsetTop) / (c.offsetHeight + 24)));
      c.style.setProperty('--s', (1 - cover * 0.06).toFixed(4));
    });
    const p = photos.getBoundingClientRect();
    if (near(p)) strip.style.transform = `translateX(${Math.max(-(strip.scrollWidth - innerWidth), Math.min(0, p.top))}px)`;
  }
  requestAnimationFrame(tick);
}
if (!calm) requestAnimationFrame(tick);

// Keep a keyboard-focused photo in view while the strip is pinned
strip.addEventListener('focusin', (e) => {
  if (small.matches || calm || !e.target.matches('.shot:focus-visible')) return;
  const x = e.target.offsetLeft - innerWidth / 2 + e.target.offsetWidth / 2;
  scrollTo({ top: photos.offsetTop + Math.max(0, x) });
});

// Draggable stickers
let layer = 4;
$$('.stk').forEach((s) => {
  let x = 0, y = 0, start = null;
  s.addEventListener('pointerdown', (e) => { start = [e.clientX - x, e.clientY - y]; s.setPointerCapture(e.pointerId); s.classList.add('held'); s.style.zIndex = Math.min(++layer, 15); });
  s.addEventListener('pointermove', (e) => { if (!start) return; x = e.clientX - start[0]; y = e.clientY - start[1]; s.style.setProperty('--x', x + 'px'); s.style.setProperty('--y', y + 'px'); });
  ['pointerup', 'pointercancel'].forEach((t) => s.addEventListener(t, () => { start = null; s.classList.remove('held'); }));
});
}

// Drag the long design sideways with a mouse (touch already scrolls it)
$$('.pano').forEach((p) => {
  let from = null;
  p.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { from = e.clientX + p.scrollLeft; p.setPointerCapture(e.pointerId); } });
  p.addEventListener('pointermove', (e) => { if (from !== null) p.scrollLeft = from - e.clientX; });
  ['pointerup', 'pointercancel'].forEach((t) => p.addEventListener(t, () => { from = null; }));
});
