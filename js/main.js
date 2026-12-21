// The page script. The 3D parts load on their own afterwards, so the words and the loader never wait for three.js.
import './lenis.js';
import { $, L, TOUCH } from './base.js';
import { splitWords, runLoader, watchReveals } from './text.js';
import { initMenu, menuOpen } from './menu.js';
import { initTiles, tileFrame } from './tiles.js';
import { initHubs, startHubs3D, hubFrame } from './hubs.js';
import { initCables, cableFrame } from './cables.js';
import { initReel, startReel3D, reelFrame } from './reel.js';
import { initScroll, hubPull, loopFrame } from './scroll.js';

L && L.stop();
if (TOUCH) { document.documentElement.classList.add('touch'); document.querySelectorAll('.tw').forEach(e => e.textContent = 'Tap'); }   // phones and tablets: native finger scrolling, no scroll-jacking

splitWords();
runLoader();
initMenu();
watchReveals();
initTiles();
initHubs();

/* the rest of the lab */
const rows = [['studio', 'Studio', 'One workspace for every tool, in Simple or Pro.'], ['file', 'Make a file', 'Ask in plain words and get a file that works.'], ['work', 'My work', 'Your runs, their results and what to do next.'], ['computers', 'Computers', 'The campus machines and what they are running now.'], ['spaces', 'Spaces', 'Show what you made.'], ['vote', 'Vote', 'Pick the tools we build next.'], ['help', 'Help', 'How it works, the rules and who to ask.']];
$('#rows').innerHTML = rows.map(([id, n, d]) => `<div class="row" id="lab-${id}" tabindex="-1"><h3>${n}</h3><p>${d}</p></div>`).join('');

initCables();

/* ---------- frame loop ---------- */
const bar = document.querySelector('.bar'), heroTitle = $('#heroTitle');
function frame(now) { requestAnimationFrame(frame); try { frameBody(now); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } } }
function frameBody(now) {
  const t = now / 1000, vh = innerHeight, sy = scrollY;
  { const dy = sy - (frameBody.y ?? sy); frameBody.y = sy; if (Math.abs(dy) > 2) bar.classList.toggle('hide', dy > 0 && sy > vh * .6 && !menuOpen()); }
  heroTitle.style.transform = `translateY(${-Math.min(sy / vh, 1) * 160}px)`;
  cableFrame(vh);
  hubFrame(vh, sy);
  try { hubPull(vh); } catch (e) {}
  loopFrame(vh);
  try { tileFrame(vh); } catch (e) {}
  try { reelFrame(t); } catch (e) {}
}
requestAnimationFrame(frame);

initReel();
initScroll();

/* ---------- 3D, loaded after first paint ---------- */
const hideCanvas = id => () => { $(id).style.display = 'none'; };
import('./scene/gpu.js').then(({ OCGPU }) => {
  try { OCGPU($('#gpu3d'), { exitX: .9 }); } catch (e) { hideCanvas('#gpu3d')(); }
}, hideCanvas('#gpu3d'));
// the reel card and the hub GPUs start about two screens before their sections, well before anyone sees them
const whenNear = (el, start) => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: '250% 0px' }); o.observe(el); };
whenNear($('#reel'), () => import('./scene/reel3d.js').then(({ OCREEL }) => startReel3D(OCREEL), hideCanvas('#reel3d')));
whenNear($('#hubs'), () => import('./scene/hubs3d.js').then(({ OCHUBS }) => startHubs3D(OCHUBS), hideCanvas('#hub3d')));
