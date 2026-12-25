// iOS fires resize each time the address bar shows or hides while scrolling; on touch only a width change (rotation)
// re-lays the page. Its own module, free of page globals at load, so the scene modules can use it and npm run check can load them.
export function onWidthResize(fn) {
  if (!matchMedia('(pointer: coarse)').matches) return addEventListener('resize', fn);
  let w = innerWidth;
  addEventListener('resize', e => { if (innerWidth === w) return; w = innerWidth; fn(e); });
}
