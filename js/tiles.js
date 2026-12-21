// The four tool tiles: each recording opens out of its middle as you scroll.
import { $, clamp, reduce } from './base.js';
import { io } from './text.js';

const tools = [
  ['Simulate a part', 'Put a load on it and see where it strains.', 'simulate'],
  ['Fly a model rocket', 'See how high it goes and how fast it lands.', 'rocket'],
  ['Clean up noisy audio', 'Take the noise out of a recording.', 'audio'],
  ['Forecast sales', 'See where past sales are heading.', 'forecast'],
];
let tiles = [];

export function initTiles() {
  const grid = $('#grid'), PHONE_CLIPS = innerWidth < 760;
  tools.forEach(([name, line, m]) => {
    const a = document.createElement('article');
    a.className = 'tile';
    const src = PHONE_CLIPS ? `media/phone/${m}` : `media/${m}`;   // phones get the 9:16 phone recordings only
    a.innerHTML = `<div class="img"${PHONE_CLIPS ? ' style="aspect-ratio:9/16"' : ''}><video data-src="${src}.mp4" data-poster="${src}.jpg" muted loop playsinline preload="none" aria-hidden="true"></video></div><h3>${name}</h3><p>${line}</p>`;
    grid.appendChild(a);
    io.observe(a);
  });
  tiles = [...grid.children].map(a => ({ a, img: a.querySelector('.img'), v: a.querySelector('video') }));
  // until a clip loads, the box keeps the CSS shape, which is the clips' own (16:10, 9:16 on phones)
  tiles.forEach(({ img, v }) => v.addEventListener('loadedmetadata', () => { if (v.videoWidth) img.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight; }));
  // a clip and its poster are fetched when the tile is about a screen away (the poster shows until the clip plays),
  // and the clip plays while a quarter of it shows
  const load = v => { if (!v.src) { v.poster = v.dataset.poster; v.preload = 'auto'; v.src = v.dataset.src; } };
  const lio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { lio.unobserve(e.target); load(e.target); } }), { rootMargin: '100% 0px' });
  const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; e.isIntersecting && !reduce ? (load(v), v.play().catch(() => {})) : v.pause(); }), { threshold: .25 });
  document.querySelectorAll('.tile video').forEach(v => { lio.observe(v); vio.observe(v); });
}

/* tiles grow out of their middle as you scroll (scrubbed, not timed) */
export function tileFrame(vh) {
  tiles.forEach(({ a, img, v }) => {
    const r = a.getBoundingClientRect(); const q = clamp((vh - r.top) / (vh * .8));
    const e = 1 - Math.pow(1 - q, 3), ins = 50 * (1 - e);
    img.style.clipPath = `inset(${ins}% ${ins}% ${ins}% ${ins}% round 10px)`;
    v.style.transform = `scale(${1.35 - .35 * e})`;
    a.classList.toggle('in', q > .55);
  });
}
