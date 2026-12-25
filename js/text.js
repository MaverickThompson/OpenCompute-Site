// The headline and small-text word animations, the loader, and reveals as things scroll in.
import { $, L, clamp, ease, reduce, st } from './base.js';

export function splitWords() {
  /* headline: words in line masks (Lusion timing) */
  document.querySelectorAll('[data-split]').forEach(el => {
    if (el.querySelector('.lw')) return;   // the hero's are already split in index.html
    const lag = +(el.dataset.lag || 0);
    el.innerHTML = '<span class="lw">' + el.textContent.trim().split(' ').map((w, i) => `<span class="wd" style="transition-delay:${lag + i * 25}ms">${w}</span>`).join(' ') + '</span>';
  });
  /* small text: each word rises and untips, 50 ms apart (brought back on the owner's ask) */
  document.querySelectorAll('[data-small]').forEach(el => {
    if (el.querySelector('.sw')) return;
    const d0 = el.classList.contains('hero-note') ? 700 : +(el.dataset.delay || 0);
    el.innerHTML = el.textContent.trim().split(' ').map((w, i) => `<span class="sw" style="--d:${d0 + i * 50}ms">${w}</span>`).join(' ');
  });
}

export function runLoader() {
  const ring = $('#ldRing'), num = $('#ldNum').firstChild;
  const t0 = performance.now(), dur = reduce ? 200 : 1000;
  (function load(now) {
    const p = clamp((now - t0) / dur), e = ease(p);
    ring.style.strokeDashoffset = 340 * (1 - e);
    num.nodeValue = Math.round(100 * e);   // the counter follows the ring
    if (p < 1) return requestAnimationFrame(load);
    setTimeout(() => {
      const h = $('#heroTitle'); h.classList.remove('pre'); getComputedStyle(h.querySelector('.wd')).transform; h.classList.remove('snap'); $('#hero .hero-note').classList.remove('pre');   // back below the masks at once, still covered
      $('#loader').classList.add('out');
      document.body.classList.remove('locked'); L && L.start();
      setTimeout(() => { $('#hero').classList.add('go'); st.heroReady = true; }, 250);
    }, 250);
  })(t0);
}

/* reveal on enter: tiles get "in" once; [data-reveal] goes and comes back as it leaves the screen */
export const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add(e.target.matches('[data-reveal]') ? 'go' : 'in'); io.unobserve(e.target); } }), { threshold: .2 });

export function watchReveals() {
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('go'); else if (e.boundingClientRect.top > 0 || e.boundingClientRect.bottom < 0) e.target.classList.remove('go'); }), { rootMargin: '0px 0px -5% 0px', threshold: 0 });
  document.querySelectorAll('[data-reveal]').forEach(el => rio.observe(el));
  const hio = new IntersectionObserver(es => es.forEach(e => { if (!st.heroReady) return; e.isIntersecting ? $('#hero').classList.add('go') : $('#hero').classList.remove('go'); }), { threshold: 0 });
  hio.observe($('#heroTitle'));
}
