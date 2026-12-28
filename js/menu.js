// The menu, page links that jump, and Escape.
import { $, L, st } from './base.js';
import { hubsStart } from './hubs.js';

const menu = $('#menu'), mb = $('#menuBtn');
export const menuOpen = () => menu.classList.contains('open');
const setMenu = open => { menu.classList.toggle('open', open); mb.textContent = open ? 'Close' : 'Menu'; mb.setAttribute('aria-expanded', open); };

export function initMenu() {
  const pin = $('#pin'), hubsSec = $('#hubs');
  mb.addEventListener('click', () => setMenu(!menuOpen()));
  /* page links jump straight there: gliding past the run card or the hubs would get caught by their scroll pull */
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const to = $(a.getAttribute('href')); if (!to) return; e.preventDefault(); setMenu(false);
    const row = to.classList.contains('row'), y = to.getBoundingClientRect().top + scrollY + (row ? -.3 : to === hubsSec ? hubsStart() : 0) * innerHeight;
    st.pulling = st.autoing = st.snapping = false; pin.classList.remove('open');   // a link always wins over the scroll pull
    if (L) L.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
    if (row) to.focus({ preventScroll: true });
  }));
  addEventListener('keydown', e => { if (e.key !== 'Escape') return;
    if (menuOpen()) { setMenu(false); mb.focus(); } else if (pin.classList.contains('open')) { pin.classList.remove('open'); $('#pall').focus({ preventScroll: true }); } });
}
