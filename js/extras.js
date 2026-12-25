// The marquees, the "How a run goes" words, the counters, the footer letters and clock, and the cursor dot.
import { $, L, TOUCH, clamp, onWidthResize, rect, reduce, setStyle } from './base.js';

const FINE = !TOUCH && matchMedia('(hover: hover) and (pointer: fine)').matches;   // no custom cursor on touch or (hover:none)
let lit = -1, m1, m2, w1 = 0, w2 = 0, x1 = 0, x2 = 0, sk = 0, fill, fws = [], how, orb, cur, mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;

export function initExtras() {
  /* marquees: majors, then tools */
  const trk = (el, arr) => { const h = arr.map(w => `<span>${w}</span>`).join(''); el.innerHTML = h + h + h; return el; };
  m1 = trk($('#marq1 .trk'), ['Robotics', 'Film', 'Nursing', 'Finance', 'Music', 'Aerospace', 'Biology', 'Computer Science', 'Art', 'Physics', 'Education', 'Economics', 'Chemistry', 'Journalism', 'Civil']);
  m2 = trk($('#marq2 .trk'), ['Simulate a part', 'Fly a model rocket', 'Master a track', 'Forecast sales', 'Find the tempo and key', 'Train a neural network', 'Transcribe a lecture', 'Check a circuit board', 'Value a company', 'Render a Blender scene']);
  // one copy's width, read here instead of every frame (scrollWidth there forced a layout after the frame's writes)
  const measure = () => { w1 = m1.scrollWidth / 3; w2 = m2.scrollWidth / 3; };
  measure(); onWidthResize(measure); document.fonts && document.fonts.ready.then(measure);

  /* the words light up as you read; <b> marks the orange ones */
  fill = $('#fill'); how = $('#how'); orb = $('#orb');
  fill.innerHTML = [...fill.childNodes].map(n => n.nodeType === 3
    ? n.textContent.split(/(\s+)/).map(w => w.trim() ? `<span class="fw">${w}</span>` : w).join('')
    : `<span class="fw hot">${n.textContent}</span>`).join('');
  fws = [...fill.querySelectorAll('.fw')];

  /* the numbers roll up once */
  const nio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; nio.unobserve(e.target);
    const b = e.target, N = +b.dataset.n, pre = b.dataset.pre || '', plus = b.hasAttribute('data-plus'), t0 = performance.now();
    (function r(now) { const p = clamp((now - t0) / 1400), v = Math.round(N * (1 - Math.pow(1 - p, 4))); b.innerHTML = pre + v + (plus ? '<em>+</em>' : ''); if (p < 1) requestAnimationFrame(r); })(t0);
  }), { threshold: .5 });
  if (!reduce) document.querySelectorAll('.nums b').forEach(b => nio.observe(b));

  /* footer wordmark: letters rise in, then lean toward the pointer */
  const fb = $('#fbig'), word = fb.textContent, foot = fb.parentElement;
  fb.innerHTML = `<span class="vh">${word}</span>` + [...word].map((c, i) => `<span class="fl" aria-hidden="true" style="transition-delay:${i * 30}ms"><i>${c === ' ' ? '&nbsp;' : c}</i></span>`).join('');
  new IntersectionObserver(es => es.forEach(e => foot.classList.toggle('in', e.isIntersecting)), { threshold: .25 }).observe(foot);
  const fls = [...fb.querySelectorAll('.fl>i')];
  if (FINE && !reduce) {
    foot.addEventListener('pointermove', e => fls.forEach(l => {
      const r = l.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), k = Math.max(0, 1 - Math.hypot(dx, dy) / 420);
      l.style.transform = `translate(${dx * .08 * k}px,${dy * .12 * k}px) rotate(${dx * .02 * k}deg)`;
    }));
    foot.addEventListener('pointerleave', () => fls.forEach(l => l.style.transform = ''));
  }

  /* Saint Paul clock */
  const clk = $('#clock'), tick = () => clk.textContent = new Date().toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', second: '2-digit' });
  tick(); setInterval(tick, 1000);

  /* the cursor: a small dot everywhere, "Open" over the hub 3D view */
  if (!FINE) return;
  cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span>Open</span>';
  document.body.appendChild(cur); document.documentElement.classList.add('cursor');
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; cur.classList.toggle('on',!!(e.target.closest && e.target.closest('#hub3d'))); cur.classList.remove('hide'); }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('hide'));
}

export function extrasFrame(vh) {
  if (!reduce && !TOUCH) {   // on touch the marquees are a CSS animation
    const v = L ? (L.velocity || 0) : 0; sk += (clamp(v * .35, -14, 14) - sk) * .1;
    x1 -= .6 + Math.abs(v) * .25; x2 += .4 + Math.abs(v) * .15;
    if (-x1 > w1) x1 += w1; if (x2 > 0) x2 -= w2;
    setStyle(m1, 'transform', `translate3d(${x1}px,0,0) skewX(${-sk}deg)`); setStyle(m2, 'transform', `translate3d(${x2 - w2}px,0,0) skewX(${-sk * .6}deg)`);
  }
  /* words light up as the paragraph rises through the screen */
  const r = rect(fill), k = Math.round(clamp((vh * .78 - r.top) / (r.height + vh * .35)) * fws.length);
  if (k !== lit) { lit = k; fws.forEach((w, i) => w.classList.toggle('on', i < k)); }
  const hr = rect(how);
  if (hr.top < 60 && hr.bottom > 60) document.body.classList.add('dk');   // the logo turns white over the dark panel (after hubFrame's toggle)
  if (!TOUCH && hr.bottom > 0 && hr.top < vh) setStyle(orb, 'transform', `translate3d(${(mx / innerWidth - .5) * -60}px,${(hr.top / vh) * -120}px,0)`);
  if (cur) { cx += (mx - cx) * .2; cy += (my - cy) * .2; setStyle(cur, 'transform', `translate3d(${cx}px,${cy}px,0)`); }
}
