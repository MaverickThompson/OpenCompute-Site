// Small helpers and the state the page's parts share.
export const L = window.__lenis;
export const $ = s => document.querySelector(s);
export const TOUCH = matchMedia('(pointer: coarse)').matches;   // phones and tablets: native finger scrolling, no scroll-jacking
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => 1 - Math.pow(1 - t, 3);
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export { onWidthResize } from './resize.js';

export const st = {
  heroReady: false,
  looping: false,
  // the scroll pull, its auto-complete and the hub snap (scroll.js); a page link cancels all three
  pulling: false, autoing: false, snapping: false,
  lastIn: performance.now(), lastDir: 1,
  // the run card's progress (reel.js), read by the scroll cap
  rp: 0, rDone: 0,
};
