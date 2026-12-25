// The reel: a living picture in the intro that snaps open into the big run as you scroll.
import { $, L, TOUCH, clamp, frameStart, fresh, onWidthResize, rect, reduce, st } from './base.js';

const vB = $('#vBig'), anchor = $('#anchor'), reelBox = $('#reelBox'), reelSec = $('#reel'), rlab = document.querySelector('.reel-label');
const cv = $('#reel3d'), intro = $('#intro');
let held = reduce;   // the Pause button under the big run
const showHeld = () => { rlab.textContent = held ? 'Play' : 'Pause'; held ? vB.pause() : vB.play().catch(() => {}); };

function fitReel() {
  const ar = vB.videoWidth && vB.videoHeight ? vB.videoWidth / vB.videoHeight : 16 / 9;   // studio.mp4 is 1920 x 1080; its size is known only once it loads
  const mob = innerWidth < 760, aw = innerWidth * (mob ? .94 : .94), ah = innerHeight * (mob ? .7 : .8);
  let w = aw, h = w / ar; if (h > ah) { h = ah; w = h * ar; }
  Object.assign(reelBox.style, { left: (innerWidth - w) / 2 + 'px', right: 'auto', width: w + 'px', top: (innerHeight - h) / 2 + 'px', bottom: 'auto', height: h + 'px' });
}

/* touch: the card's canvas covers the page from the top of the intro to the bottom of the reel, so it scrolls natively
   with the text instead of a fixed canvas being redrawn a frame late */
function placeCanvas() {
  const i = fresh(intro), r = fresh(reelSec), c = fresh(cv);
  cv.style.top = cv.offsetTop + i.top - c.top + 'px'; cv.style.height = r.bottom - i.top + 'px';
}

export function initReel() {
  rlab.addEventListener('click', () => { held = !held; showHeld(); });
  fitReel(); vB.addEventListener('loadedmetadata', fitReel); onWidthResize(fitReel);
  if (TOUCH) {
    placeCanvas(); onWidthResize(placeCanvas); document.fonts && document.fonts.ready.then(placeCanvas);
    const ro = new ResizeObserver(placeCanvas); ro.observe(intro); ro.observe(reelSec);
  }
  showHeld();
}

/* the clips are fetched only once someone scrolls towards the intro (main.js), and always before the shader card reads them */
export function loadReel() {
  document.querySelectorAll('.vsrc').forEach(v => { if (!v.src) { v.preload = 'auto'; v.src = v.dataset.src; } });
}

/* the shader card starts when the reel comes near (main.js loads three.js for it) */
let R3 = null;
export const reelReady = () => !!R3;
export function startReel3D(OCREEL) {
  loadReel();
  try { R3 = OCREEL(cv, { clips: [...document.querySelectorAll('.vclip')], big: vB, touch: TOUCH }); } catch (e) { cv.style.display = 'none'; }
}

let rNear = null, lastP = 0, bend = 0, rT = 0, rWas = 0, rArmed = false;
// get: how the rects are read (the frame's rect by default; fresh() outside the frame loop)
export const zone = (get = rect) => { const y = L ? L.animatedScroll : scrollY, c = get(anchor), E = get(reelSec).top + y; return [Math.min(E - innerHeight * .55, c.top + c.height / 2 + y - innerHeight * .6), E]; };   // starts when the small picture's centre is 60% down the screen
export function reelFrame(t) {
  if (!R3) return;
  const [S, E] = zone(), y = scrollY;
  const now = performance.now(), dt = Math.min(.05, (now - (rT || now)) / 1000); rT = now;
  // phones and tablets: a finger flick keeps gliding on its own, so if it glides past the card, bring it back to the card's edge
  if (y > S && y < E) rArmed = true;
  if (!TOUCH && L && rArmed && !st.looping) {
    if (y > E + 1 && y < E + innerHeight * 1.5 && st.lastDir > 0 && st.rp < .995) { L.scrollTo(E, { immediate: true, force: true }); frameStart(); }
    else if (y < S - 1 && y > S - innerHeight * 1.5 && st.lastDir < 0 && st.rp > .005) { L.scrollTo(S, { immediate: true, force: true }); frameStart(); }
  }
  if (st.rp >= .995 || st.rp <= .005) rArmed = y > S && y < E;
  const pt = clamp((scrollY - S) / (E - S));
  // a fast flick can't skip the animation: progress chases the scroll, but never faster than a full open in 1.3 s
  const step = clamp((pt - st.rp) * Math.min(1, dt * 7), -dt / 1.3, dt / 1.3); st.rp = clamp(st.rp + step);
  const end = st.rp > .995 ? 1 : st.rp < .005 ? -1 : 0; if (end && end !== rWas) st.rDone = now; rWas = end;
  const p = st.rp, e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const v = (p - lastP); lastP = p;
  bend += (clamp(Math.abs(v) * 14, 0, 1) * Math.sign(v || 1) - bend) * .12;
  rlab.classList.toggle('on', p > .97);
  const near = y > S - innerHeight * 1.6 && y < E + innerHeight * .9;
  if (near !== rNear) { rNear = near; cv.style.visibility = near ? 'visible' : 'hidden'; document.querySelectorAll('.vsrc').forEach(v => near && !(held && v === vB) && !reduce ? v.play().catch(() => {}) : v.pause()); }
  if (!near) return;
  const tw = Math.abs(bend) * (1 - Math.abs(e - .5) * .6);
  if (!TOUCH) return R3.render(rect(anchor), rect(reelBox), e, t, tw);
  // touch: the boxes in the canvas's own coordinates, so the card's place comes from the native scroll
  const c = rect(cv), inCv = r => ({ left: r.left - c.left, top: r.top - c.top, width: r.width, height: r.height, bottom: r.bottom - c.top });
  R3.render(inCv(rect(anchor)), inCv(rect(reelBox)), e, t, tw, c.bottom < 0 || c.top > innerHeight);
}
