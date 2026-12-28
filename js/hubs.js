// The hubs: the window you fall into, the eye inside it that opens onto them, the 3D hub GPUs three a page, and the list of all 28 with a picture of each.
import { $, TOUCH, clamp, fresh, onWidthResize, rect, reduce, setStyle } from './base.js';

// one color per area of majors, the same as the lab's
const ENG = '#2F5D7C', HEALTH = '#3F7458', BIZ = '#8A6420', ARTS = '#A63F2B', HUM = '#5E6B2E', ALL = '#B93A08';

// slug (its address on the lab and its picture), name, color (its area's), tools
export const HUBS = [
  ['robotics', 'Robotics', ENG, 'Simulate a robot · Train a robot · Check a circuit board'],
  ['cs', 'Computer Science', ENG, 'Train a neural network · Test a model on new data · Shrink a model'],
  ['rocket', 'Aerospace', ENG, 'Design a nozzle · Fly a model rocket · Simulate a part'],
  ['physics', 'Physics', ENG, 'Fly a model rocket · Simulate a part · GPU speed test'],
  ['chemistry', 'Chemistry', ENG, 'Analyze a dataset · Make a file · Train on your table'],
  ['ece', 'Electrical & Computer', ENG, 'Check a circuit board · Simulate a part'],
  ['civil', 'Civil Engineering', ENG, 'Simulate a part · Export for 3D printing'],
  ['math', 'Math & Data Science', ENG, 'Train a neural network · Analyze a dataset'],
  ['environment', 'Environmental Science', ENG, 'Analyze a dataset · Forecast a trend'],
  ['nursing', 'Nursing', HEALTH, 'Flashcards from notes · Practice quiz · Transcribe a lecture'],
  ['biology', 'Biology & Biochemistry', HEALTH, 'Analyze a dataset · Flashcards · Summarize a reading'],
  ['psychology', 'Neuroscience & Psychology', HEALTH, 'Analyze a survey · Flashcards from notes'],
  ['exercise', 'Exercise Science', HEALTH, 'Analyze a dataset · Practice quiz'],
  ['public-health', 'Public Health', HEALTH, 'Analyze a survey · Forecast a trend'],
  ['business', 'Business Administration', BIZ, 'Forecast sales · Value a company · Try a price change'],
  ['marketing', 'Marketing Management', BIZ, 'Find what a customer is worth · Split an ad budget · Forecast a new product'],
  ['finance', 'Financial Management', BIZ, 'Measure portfolio risk · Value a company · Test a strategy'],
  ['accounting', 'Accounting', BIZ, 'Balance the books · Depreciate an asset · Cost your inventory'],
  ['entrepreneurship', 'Entrepreneurship', BIZ, "Split a startup's shares · Find your break-even and runway · Find what a customer is worth"],
  ['econ', 'Economics', BIZ, 'Forecast sales · Analyze a survey'],
  ['film', 'Film & Digital Media', ARTS, 'Render a Blender scene · Subtitles from video · Rough cut'],
  ['art', 'Art & Design', ARTS, 'Colors from a photo · Repeating pattern · Clean sketch lines'],
  ['music', 'Music', ARTS, 'Find the tempo and key · Master a track · Clean up a recording'],
  ['journalism', 'Communication & Journalism', ARTS, 'Transcribe a lecture · Subtitles · Summarize a reading'],
  ['humanities', 'English, History & Philosophy', HUM, 'Summarize a reading · Check citations · Word trends across texts'],
  ['social-science', 'Political Science & Sociology', HUM, 'Analyze a survey · Sort reviews'],
  ['education', 'Education', HUM, 'Practice quiz · Flashcards from notes'],
  ['everyone', 'All majors', ALL, 'Every tool in the lab, in one place'],
];
// the big word on each 3D hub's name plate (the plate writes it in sentence case)
const WORD = { 'robotics': 'ROBOTICS', 'cs': 'COMPUTE', 'rocket': 'AEROSPACE', 'physics': 'PHYSICS', 'chemistry': 'CHEM', 'ece': 'CIRCUITS', 'civil': 'CIVIL', 'math': 'MATH', 'environment': 'EARTH', 'nursing': 'NURSING', 'biology': 'BIOLOGY', 'psychology': 'PSYCH', 'exercise': 'EXERCISE', 'public-health': 'PUBLIC', 'business': 'CAPITAL', 'marketing': 'MARKET', 'finance': 'FINANCE', 'accounting': 'LEDGER', 'entrepreneurship': 'STARTUP', 'econ': 'ECON', 'film': 'FILM', 'art': 'ART', 'music': 'MUSIC', 'journalism': 'PRESS', 'humanities': 'TEXTS', 'social-science': 'SOCIETY', 'education': 'TEACH', 'everyone': 'STUDY' };
export const HPAGES = (HUBS.length - 3) / 3;

// how much scroll each part takes, in screens: the fall into the window, then the eye. With reduced motion, or where
// the eye can't run, its part is 0 and you fall straight into the hubs. The page's height follows through --eye.
export const FALL = 1.4;
export const eyeAt = { len: 0 };
export const hubsStart = () => FALL + eyeAt.len;
function setEyeLen(n) { eyeAt.len = n; hubsSec.style.setProperty('--eye', n); }
let EYE = null, eyeState = null, eyeOn = 0;

let pin, plist, imA, imB, hubOn = -1, front;
let HUB3 = null, lastHe = 0, picsOn = false;
export function hubPictures() { if (picsOn) return; picsOn = true; const i = hubOn; hubOn = -1; pickHub(i); }

function pickHub(i) {
  if (i === hubOn) return; hubOn = i; const h = HUBS[i];
  plist.querySelectorAll('li').forEach((li, k) => { li.classList.toggle('on', k === i); li.firstChild.setAttribute('aria-pressed', k === i); });
  $('#pname').textContent = h[1]; $('#ptools').textContent = h[3].replace(/ · /g, ', ').replace(/, ([A-Z])/g, (m, c) => ', ' + c.toLowerCase());
  $('#popen').href = 'https://lab.opencomputelab.me/hubs/' + h[0];
  if (!picsOn) return;   // the pictures wait until the hubs come near (hubPictures)
  const back = front === imA ? imB : imA; back.classList.add('off');
  back.onload = () => { back.alt = h[1] + ' hub page'; front.alt = ''; back.classList.remove('off'); front.classList.add('off'); front = back; };
  back.src = `media/hubs/${h[0]}.jpg`;
}

export function initHubs() {
  if (reduce) noEye(); else setEyeLen(TOUCH ? 3.4 : 4.4);
  pin = $('#pin'); plist = $('#plist'); imA = $('#pimgA'); imB = $('#pimgB'); front = imA;
  plist.innerHTML = HUBS.map((h, i) => `<li data-i="${i}"><button type="button">${h[1]}</button></li>`).join('');
  plist.addEventListener('mouseover', e => { const li = e.target.closest('li'); if (li) pickHub(+li.dataset.i); });
  plist.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pickHub(+li.dataset.i); });
  imA.classList.add('off'); pickHub(0);
  $('#pback').addEventListener('click', () => pin.classList.remove('open'));
  $('#pall').addEventListener('click', () => { pin.classList.add('open'); $('#pback').focus({ preventScroll: true }); });
}

/* the 3D hub GPUs start when the hubs come near (main.js loads three.js for them) */
export function startHubs3D(OCHUBS) {
  try { HUB3 = OCHUBS($('#hub3d'), { hubs: HUBS.map(h => ({ word: WORD[h[0]] || h[1], name: h[1], color: h[2] })), onPick: i => { pickHub(i); pin.classList.add('open'); } }); } catch (e) { $('#hub3d').style.display = 'none'; }
}

/* the eye starts when the hubs come near, before its part of the page is on screen */
export function startEye(m) {
  if (reduce) return;
  EYE = m && m.OCEYE(eyeCanvas, TOUCH);
  if (!EYE) { noEye(); return; }
  eyeState = m.eyeState; onWidthResize(EYE.resize);
}
// without it the page gets shorter, unless you are already in it: then only the picture goes
export function noEye() { EYE = null; eyeCanvas.style.display = 'none'; if (fresh(hubsSec).top > 0) setEyeLen(0); }
const eyeCanvas = $('#eye'), hub3d = $('#hub3d');
/* the hubs' own part of the window: seen through the iris, small at first, then the whole screen */
function eyeFrame(he, e, vh, now) {
  const on = !!EYE && e < 1;
  setStyle(eyeCanvas, 'visibility', on ? 'visible' : 'hidden');
  if (!on) { setStyle(hub3d, 'transform', 'none'); return; }
  const r = rect(hubsSec); if (r.top > vh || r.bottom < 0) { eyeOn = 0; return; }
  eyeOn = eyeOn || now;   // the eye wakes when you first see it
  const W = innerWidth, s = eyeState(he, e, now - eyeOn, Math.hypot(W, vh) * 2 / Math.min(W, vh));
  const drawn = EYE.draw(s, now); if (drawn === null) { noEye(); return; }
  if (drawn) setStyle(eyeCanvas, 'background', 'none');
  setStyle(hub3d, 'transform', `scale(${s.hubs.toFixed(4)})`);
}

/* each frame: the hub window. You fall into it (hole grows, tilts, slides to centre; the world inside grows with it) */
// module scripts run after the page is parsed, so these are all there
const hubsSec = $('#hubs'), hole = $('#hole'), world = $('#world'), ptl = $('#ptitle'), pnote = document.querySelector('.pnote'), rib2 = $('#rib2'), hcount = $('#hcount');
const halo = $('#halo'), flash = $('#flash'), phint = $('#phint');
let hcountText = '';
let eNow = 0;
export function hubFrame(vh, sy, t) {
  const pr0 = rect(hubsSec), htop = pr0.top;
  const he = clamp(-htop / (vh * FALL));
  // a finger's scroll comes in jumps, so on touch screens the eye follows it a little behind
  const eTo = eyeAt.len ? clamp((-htop / vh - FALL) / eyeAt.len) : he >= 1 ? 1 : 0; eNow = TOUCH && EYE && Math.abs(eTo - eNow) > .0005 ? eNow + (eTo - eNow) * .16 : eTo;
  const seen = eyeAt.len ? clamp((eNow - .97) / .03) : he;   // how far the hubs themselves are in view
  eyeFrame(he, eNow, vh, t);
  { const W = innerWidth, mob = W < 760;
    const w0 = mob ? W * .78 : W * .38, h0 = mob ? vh * .34 : vh * .46, cx0 = mob ? W * .5 : W * .71, cy0 = mob ? vh * .64 : vh * .56;
    const cub = he * he * he, sh = 1 + (Math.hypot(W, vh) / Math.min(w0, h0) * 1.05 - 1) * cub, rot = .4 * cub;
    const cx = cx0 + (W / 2 - cx0) * (1 - Math.pow(1 - he, 2)), cy = cy0 + (vh / 2 - cy0) * (1 - Math.pow(1 - he, 2));
    const off = he > .985;
    hole.classList.toggle('off', off);
    if (!off) {
      setStyle(hole, 'width', w0 + 'px'); setStyle(hole, 'height', h0 + 'px');
      setStyle(hole, 'transform', `translate(${cx - w0 / 2}px,${cy - h0 / 2}px) rotate(${rot}rad) scale(${sh})`);
      setStyle(hole, 'borderRadius', (20 / sh) + 'px');
      const ws = Math.min(1, Math.max((h0 * Math.cos(rot) + w0 * Math.sin(rot)) * sh / vh, (w0 * Math.cos(rot) + h0 * Math.sin(rot)) * sh / W));                       // the world grows exactly with the hole
      const sp = Math.abs(he - lastHe) * 60; lastHe = he;
      setStyle(world, 'transform', `scale(${ws / sh}) rotate(${-rot}rad)`);
      setStyle(world, 'filter', sp > .02 ? `blur(${Math.min(6, sp * 40).toFixed(1)}px)` : 'none');
      const hs = `rgba(10,10,10,${.35 * (1 - he)})`; if (hs !== hole._hs) { hole._hs = hs; hole.style.setProperty('--hs', hs); }
      // the words and the cable fly off with the hole
      const fly = `translate(${cx - cx0}px,${cy - cy0}px) rotate(${rot}rad) scale(${sh})`, org = `${cx0}px ${cy0}px`;
      setStyle(ptl, 'transformOrigin', org); setStyle(pnote, 'transformOrigin', org);
      setStyle(ptl, 'transform', fly); setStyle(pnote, 'transform', fly);
      setStyle(rib2, 'transformOrigin', org); setStyle(rib2, 'transform', `translateY(${Math.max(0, -htop)}px) ` + fly);
    }
    { const vh_ = vh, B0 = htop + sy + vh_ * hubsStart();   // after the fall: three hubs a page
      const f = clamp((sy - B0) / (vh_ * (TOUCH ? .3 : .6)), 0, HPAGES);
      if (HUB3) { HUB3.set(f); HUB3.live((EYE ? eNow > .86 : he > .35) && pr0.bottom > 0); }
      const n = Math.min(HUBS.length - 3, Math.round(f * 3)), txt = `${n + 1}–${Math.min(HUBS.length, n + 3)} of ${HUBS.length}`;
      if (txt !== hcountText) { hcountText = txt; hcount.textContent = txt; }
      setStyle(hcount, 'opacity', String(clamp((seen - .9) * 10))); }
    setStyle(halo, 'opacity', String(he * (.15 + .25 * clamp((he - .5) / .3)) * (he > .9 ? clamp(1 - (he - .9) * 10) : 1)));
    setStyle(flash, 'opacity', String(clamp((he - .7) / .15) * clamp((1 - he) / .15) * .9));
    setStyle(phint, 'opacity', seen > .98 ? '1' : '0'); setStyle(phint, 'visibility', seen > .98 ? 'visible' : 'hidden');
    if (seen < .5) pin.classList.remove('open'); }
  const po = String(1 - clamp(he * 3)); setStyle(ptl, 'opacity', po); setStyle(pnote, 'opacity', po);
  document.body.classList.toggle('dk', seen > .6 && pr0.bottom > vh * .5);
  setStyle(rib2, 'opacity', String(1 - clamp((he - .1) * 4)));
}
