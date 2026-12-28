// How scrolling behaves on a mouse or trackpad: the hold at the run card, its auto-complete, the hub pull and
// snap, and the loop back to the top. Phones and tablets (TOUCH) keep native scrolling: none of this runs there.
import { $, L, TOUCH, clamp, fresh, frameStart, rect, setStyle, st } from './base.js';
import { reelReady, zone } from './reel.js';
import { FALL, HPAGES, eyeAt, hubsStart } from './hubs.js';

const hubsSec = $('#hubs'), loop = $('#loop'), lbar = $('#lbar');

/* auto-complete: stop partway and the card finishes opening (or closing) by itself; any input cancels */
/* the hub pull: barely scroll in and it drags you the rest of the way, faster the deeper you go, then plays the eye
   at an even pace (about seven seconds); scrolling on goes faster, scrolling up stops it */
const EYE_PACE = .62;   // screens a second
let pullY = 0, pullRamp = 0, pullT = 0;
export function hubPull(vh) {
  if (!L || st.looping || TOUCH) return;
  const T = rect(hubsSec).top + L.animatedScroll, S = T - vh * .5, E = T + vh * hubsStart(), y = L.animatedScroll;
  const now = performance.now(), dt = Math.min(.05, (now - (pullT || now)) / 1000); pullT = now;
  if (!st.pulling && st.lastDir > 0 && y > S + 8 && y < E - 4 && now - st.lastIn > 90) { st.pulling = true; pullY = y; pullRamp = 0; }
  if (!st.pulling) return;
  if (st.lastDir < 0 || pullY >= E) { st.pulling = false; return; }
  pullRamp = Math.min(1, pullRamp + dt / 1.2);
  const F = T + vh * FALL, e = clamp((pullY - T) / (vh * FALL)), land = clamp((F - pullY) / (vh * .45));
  const v = pullY < F - 1 ? vh * 1.5 * pullRamp * Math.max(.3, clamp(e / .5)) * Math.max(eyeAt.len ? EYE_PACE / 1.5 : .12, land) : vh * EYE_PACE * pullRamp;
  pullY = Math.min(E, pullY + v * dt);
  L.scrollTo(pullY, { immediate: true, force: true }); frameStart();   // the page moved: read the rects again
  if (pullY >= E) { st.pulling = false; L.stop(); setTimeout(() => L.start(), 400); }
}

export function initScroll() {
  window.__cap = dy => {
    if (!L || TOUCH) return dy; const a = L.animatedScroll, vh = innerHeight;
    let lead = vh * .5, tgt = L.targetScroll + dy;   // the page never runs more than half a screen ahead of what you see
    // the reel is a moment: once you reach it, the page waits at its edge until the card has played (then a 0.4 s rest)
    // (only once the card exists: while three.js is still loading, or if it failed, nothing plays, so nothing holds)
    const [S, E] = zone(fresh), now = performance.now();
    if (reelReady() && dy > 0 && a > S - vh * .3 && a < E + 2 && (st.rp < .995 || now - st.rDone < 400)) tgt = Math.min(tgt, E);
    if (reelReady() && dy < 0 && a < E + vh * .3 && a > S - 2 && (st.rp > .005 || now - st.rDone < 400)) tgt = Math.max(tgt, S);
    return clamp(tgt, a - lead, a + lead) - L.targetScroll;
  };
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { st.lastIn = performance.now(); st.autoing = false; if (st.pulling) { pullRamp = 0; pullY = L.targetScroll; } }, { passive: true }));
  if (L) L.on('scroll', ({ direction }) => { if (direction) st.lastDir = direction; });
  setInterval(() => {
    if (!L || TOUCH || !reelReady() || st.looping || st.autoing || performance.now() - st.lastIn < 160) return;
    const [S, E] = zone(fresh), y = L.targetScroll;
    const z = (y > S + 2 && y < E - 2) ? [S, E] : null;
    if (!z) return;
    const to = st.lastDir > 0 ? z[1] : z[0], dist = Math.abs(to - y) / innerHeight;
    st.autoing = true;
    L.scrollTo(to, { duration: Math.max(1.7, dist * 1.8 + 1.1), easing: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t), onComplete: () => { L.stop(); setTimeout(() => { L.start(); st.autoing = false; }, 400); } });
  }, 60);

  let hPage = 0;
  setInterval(() => {
    if (!L || TOUCH || st.looping || st.autoing || st.pulling || st.snapping || performance.now() - st.lastIn < 220) return;
    const vh = innerHeight, B0 = hubsSec.getBoundingClientRect().top + L.animatedScroll + vh * hubsStart(), pl = vh * .6, y = L.targetScroll;
    if (y < B0 - 2 || y > B0 + HPAGES * pl + 2) { hPage = y < B0 ? 0 : HPAGES; return; }
    const k = (y - B0) / pl, stops = [...Array(Math.floor(HPAGES) + 1).keys(), HPAGES];
    // a little nudge is enough: past 12% of a page in the direction you scrolled, it goes on to the next three
    const dir = k - hPage, kk = dir > .12 ? stops.find(v => v > hPage + .01) ?? HPAGES : dir < -.12 ? [...stops].reverse().find(v => v < hPage - .01) ?? 0 : hPage;
    const to = B0 + kk * pl; hPage = kk; if (Math.abs(to - y) < 2) return;
    st.snapping = true;
    L.scrollTo(to, { duration: .7, easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { L.stop(); setTimeout(() => { L.start(); st.snapping = false; }, 400); } });
  }, 60);
}

/* the way back up: past the footer, a bar fills and the page glides to the top */
export function loopFrame(vh) {
  const lr = rect(loop), lp = clamp(1 - lr.top / vh * 1.02);
  setStyle(lbar, 'width', (lp * 100) + '%');
  if (lp >= .995 && !st.looping) { st.looping = true; backToTop(); }
}
function backToTop() {
  const hero = $('#hero'); hero.classList.remove('go');
  const done = () => { setTimeout(() => hero.classList.add('go'), 80); setTimeout(() => st.looping = false, 600); };
  if (L) L.scrollTo(0, { duration: 1.9, easing: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, onComplete: done });
  else { scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(done, 1200); }
}
