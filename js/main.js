// The page script. The 3D parts load on their own afterwards, so the words and the loader never wait for three.js.
import './lenis.js';
import { $, L, TOUCH, frameStart, setStyle } from './base.js';
import { splitWords, runLoader, watchReveals } from './text.js';
import { initMenu, menuOpen } from './menu.js';
import { initTiles, tileFrame } from './tiles.js';
import { initHubs, hubPictures, startHubs3D, startEye, noEye, hubFrame } from './hubs.js';
import { initCables, cableFrame } from './cables.js';
import { initReel, loadReel, startReel3D, reelFrame } from './reel.js';
import { initScroll, hubPull, loopFrame } from './scroll.js';
import { initExtras, extrasFrame } from './extras.js';
import { startBackdrop, backdropFrame } from './backdrop.js';

L && L.stop();
if (TOUCH) { document.documentElement.classList.add('touch'); document.querySelectorAll('.tw').forEach(e => e.textContent = 'Tap'); }   // phones and tablets: native finger scrolling, no scroll-jacking

splitWords();
runLoader();
initMenu();
watchReveals();
initTiles();
initHubs();
initExtras();

/* the rest of the lab, each row with a link to its page on the lab (Make a file opens from /studio: ?make=1 only works on a project) */
const rows = [['hubs', 'Hubs', '/hubs', 'Every hub and the tools inside it.'], ['studio', 'Studio', '/studio', 'One workspace for every tool, in Simple or Pro.'], ['file', 'Make a file', '/studio', 'Ask in plain words and get a file that works.'], ['work', 'My work', '/work', 'Your runs, their results and what to do next.'], ['computers', 'Computers', '/gpus', "The lab's machines and what they are running now."], ['spaces', 'Spaces', '/spaces', 'Show what you made.'], ['vote', 'Vote', '/vote', 'Vote on which tools get built next.'], ['help', 'Help', '/help', 'How it works, the rules and who to ask.']];
$('#rows').innerHTML = rows.map(([id, n, path, d]) => `<div class="row" id="lab-${id}" tabindex="-1"><h3>${n}</h3><p>${d} <a href="https://lab.opencomputelab.me${path}" target="_blank" rel="noopener">Open ${n} in the lab</a></p></div>`).join('');

initCables();

/* ---------- frame loop ---------- */
const bar = document.querySelector('.bar'), heroTitle = $('#heroTitle');
function frame(now) { requestAnimationFrame(frame); try { frameBody(now); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } } }
function frameBody(now) {
  const t = now / 1000, vh = innerHeight, sy = scrollY;
  frameStart();   // every rect the frame reads, before anything below writes a style
  { const dy = sy - (frameBody.y ?? sy); frameBody.y = sy; if (Math.abs(dy) > 2) bar.classList.toggle('hide', dy > 0 && sy > vh * .6 && !menuOpen()); }
  setStyle(heroTitle, 'transform', `translateY(${-Math.min(sy / vh, 1) * 160}px)`);
  cableFrame(vh);
  hubFrame(vh, sy, t);
  try { hubPull(vh); } catch (e) {}
  loopFrame(vh);
  try { tileFrame(vh); } catch (e) {}
  try { reelFrame(t); } catch (e) {}
  extrasFrame(vh);   // after hubFrame: it may turn the logo white over the dark panel
  backdropFrame(vh, sy, t);
  const solid = sy > vh * .8 && !document.body.classList.contains('dk') && !menuOpen();   // after extrasFrame: it sets dk last
  if (solid !== frameBody.solid) { frameBody.solid = solid; bar.classList.toggle('solid', solid); }
}
requestAnimationFrame(frame);

initReel();
initScroll();

/* ---------- 3D, loaded after first paint ---------- */
const hideCanvas = id => () => { $(id).style.display = 'none'; };
// after the first frame is on screen: the canvas stays hidden until the loader lifts, so nothing waits on it
requestAnimationFrame(() => setTimeout(() => import('./scene/gpu.js').then(({ OCGPU }) => {
  try { OCGPU($('#gpu3d'), { exitX: .9 }); } catch (e) { hideCanvas('#gpu3d')(); }
}, hideCanvas('#gpu3d'))));
requestAnimationFrame(() => setTimeout(() => import('./scene/backdrop.js').then(startBackdrop, hideCanvas('#backdrop'))));
// the reel's clips and card, and the hub GPUs, start about a screen and a half before their sections. The reel is that
// close to the top already, so it also waits for the first scroll: a page that is only opened fetches none of it.
const whenNear = (el, margin, start) => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); start(); } }, { rootMargin: margin + ' 0px' }); o.observe(el); };
const afterScroll = fn => scrollY > 0 ? fn() : addEventListener('scroll', fn, { once: true, passive: true });
// the hub GPUs also start in idle time once someone scrolls, so building them doesn't land mid-flick a screen before the hubs
let hubs3D = false;
const startHubs = () => { if (hubs3D) return; hubs3D = true; import('./scene/eye.js').then(startEye, noEye); import('./scene/hubs3d.js').then(({ OCHUBS }) => startHubs3D(OCHUBS), hideCanvas('#hub3d')); };
// start them only once the page has sat still for 700 ms, so the build never lands in a flick (a phone pauses its frames for it)
let lastMove = performance.now(); addEventListener('scroll', () => { lastMove = performance.now(); }, { passive: true });
const idle = fn => { const go = () => (hubs3D ? 0 : performance.now() - lastMove > 700 ? fn() : setTimeout(() => idle(fn), 400));
  window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500); };   // iOS Safari before 18 has no requestIdleCallback
afterScroll(() => {
  whenNear($('#intro'), '50%', loadReel);
  whenNear($('#reel'), '150%', () => import('./scene/reel3d.js').then(({ OCREEL }) => startReel3D(OCREEL), hideCanvas('#reel3d')));
  idle(startHubs);
});
whenNear($('#hubs'), '150%', () => { hubPictures(); startHubs(); });
