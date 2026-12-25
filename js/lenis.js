// Smooth wheel scrolling. Imported first, so the page script finds it stopped and starts it when the loader goes.
import Lenis from 'lenis';

const lenis = new Lenis({
  lerp: .18, wheelMultiplier: 1, smoothWheel: true,
  virtualScroll: t => {
    if (t.event && t.event.type === 'wheel') t.deltaY = Math.max(-200, Math.min(200, t.deltaY));
    // window.__cap (scroll.js) holds the page at the run card and never lets it run far ahead of what you see
    if (window.__cap && t.event && t.event.type === 'wheel' && (t.deltaY = window.__cap(t.deltaY), Math.abs(t.deltaY) < .01)) {
      if (t.event && t.event.cancelable) t.event.preventDefault();
      return false;
    }
    return true;
  },
});
window.__lenis = lenis;
function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
requestAnimationFrame(raf);
