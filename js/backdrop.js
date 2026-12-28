// When the backdrop (scene/backdrop.js) draws, and which words its marks step back from.
import { $, TOUCH, onWidthResize, rect, reduce } from './base.js';

const canvas = $('#backdrop'), hubs = $('#hubs'), hole = $('#hole'), how = $('#how'), foot = document.querySelector('footer');
const WORDS = '.hero-note, .intro [data-reveal], .reel-foot>span, .marq.b, .tile h3, .tile p, .pnote, .list h2, .row h3, .row p, .nums span';
const BIG = '.ln.out, .marq:not(.b), .ptitle, .nums b';   // large type needs less room
let paper = null, words = [], lastY = -1, lastT = 0, shown = false;

export function startBackdrop({ OCBACKDROP }) {
  paper = OCBACKDROP(canvas, { coarse: TOUCH, still: reduce });
  if (!paper) return;
  words = [...document.querySelectorAll(WORDS)].map(e => [e, 1]).concat([...document.querySelectorAll(BIG)].map(e => [e, .6])); onWidthResize(() => { paper && paper.resize(); lastY = -1; });
}
// a dark panel or the hubs fill the screen, so nobody would see it
const covered = vh => [how, foot].some(el => rect(el).top <= -20 && rect(el).bottom >= vh + 20) || hole.classList.contains('off') && rect(hubs).top <= 0 && rect(hubs).bottom >= vh;
export function backdropFrame(vh, sy, t) {
  if (!paper || covered(vh)) return;
  // every frame while the page moves; twelve times a second at rest, enough for a fade this slow
  if (sy === lastY && (shown && reduce || t - lastT < 1 / 12)) return;
  const drawn = paper.draw(sy, t, words.map(([el, by]) => [rect(el), by]));
  if (drawn === null) { paper = null; canvas.style.display = 'none'; return; }
  if (!drawn) return;
  lastY = sy; lastT = t; if (!shown) { shown = true; canvas.classList.add('on'); }
}
