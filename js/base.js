// Small helpers and the state the page's parts share.
export const L = window.__lenis;
export const $ = s => document.querySelector(s);
export const TOUCH = matchMedia('(pointer: coarse)').matches;   // phones and tablets: native finger scrolling, no scroll-jacking
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => 1 - Math.pow(1 - t, 3);
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export { onWidthResize } from './resize.js';

// One read phase per frame: frameStart() reads every element's rect the frame loop has asked for (one layout), and
// rect() hands back that reading until the next frameStart(), so the styles written in between never force another.
// Call frameStart() again after the frame scrolls the page itself. Outside the frame loop, use fresh().
const seen = new Set(), rects = new Map();
export const fresh = el => el.getBoundingClientRect();
export function rect(el) { let r = rects.get(el); if (!r) { seen.add(el); r = fresh(el); rects.set(el, r); } return r; }
export function frameStart() { rects.clear(); seen.forEach(el => rects.set(el, fresh(el))); }
// a style written only when it differs from the last one this page wrote
const wrote = new WeakMap();
export function setStyle(el, prop, v) { let m = wrote.get(el); if (!m) wrote.set(el, m = {}); if (m[prop] !== v) { m[prop] = v; el.style[prop] = v; } }

export const st = {
  heroReady: false,
  looping: false,
  // the scroll pull, its auto-complete and the hub snap (scroll.js); a page link cancels all three
  pulling: false, autoing: false, snapping: false,
  lastIn: performance.now(), lastDir: 1,
  // the run card's progress (reel.js), read by the scroll cap
  rp: 0, rDone: 0,
};
