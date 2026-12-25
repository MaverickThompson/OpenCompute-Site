// The cable bundles: one runs from the hero GPU into the intro (#rib1), one falls into the hubs window (#rib2).
import { $, L, TOUCH, clamp, onWidthResize, rect, setStyle } from './base.js';

const rib1 = $('#rib1'), rib1p = $('#rib1p'), rib2 = $('#rib2'), rib2p = $('#rib2p'), intro = $('#intro'), hubs = $('#hubs');

/* ribbons: paths sized to their sections */
function ribbon(svg, path, build) {
  const r = svg.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  path.setAttribute('d', build(r.width, r.height)); const L = path.getTotalLength(); path.style.strokeDasharray = L; path._L = L;
}
/* a bundle of real-looking cables that follows a path */
const NS = 'http://www.w3.org/2000/svg';
const STRANDS = [['#505055', 5.2], ['#66666b', 4.6], ['#48484d', 5.2], ['#9a9aa0', 4], ['#3e3e43', 5], ['#5c5c62', 4]];
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(Math.min(255, v * f))); return `rgb(${c})`; };
function buildBundle(svg, base) {
  const g = svg.querySelector('.bundle'); g.innerHTML = '';
  const L = base.getTotalLength(), N = Math.max(40, Math.round(L / 7)), pts = [];
  for (let i = 0; i <= N; i++) pts.push(base.getPointAtLength(L * i / N));
  const nrm = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const add = (cls, col, w) => { const e = document.createElementNS(NS, 'path'); if (cls) e.setAttribute('class', cls); e.style.stroke = col || ''; e.style.strokeWidth = w; g.appendChild(e); return e; };
  const sh = add('sh', '', 60);
  // each cable: dark rim, body, lit side, thin specular line -> reads as a round rubber cable
  const strands = STRANDS.map(([col, w], k) => ({ k, w, ph: k * 1.7, els: [[add('', shade(col, .55), w), 0], [add('', col, w * .72), -w * .06], [add('', shade(col, 1.9), w * .3), -w * .2], [add('', 'rgba(255,255,255,.55)', Math.max(.8, w * .1)), -w * .26]] }));
  const ties = [];
  svg._bundle = { pts, nrm, N, L, sh, strands, ties, spread: -1 };
  shapeBundle(svg, .45);
}
function shapeBundle(svg, spread) {
  const b = svg._bundle, { pts, nrm, N, L } = b;
  const mk = off => 'M' + pts.map((p, i) => { const o = off(i); return (p.x + nrm[i][0] * o).toFixed(1) + ' ' + (p.y + nrm[i][1] * o).toFixed(1); }).join(' L');
  let pos = -(STRANDS.reduce((a, [, w]) => a + w, 0) * (1 + spread * 1.4)) / 2, width = 0;
  b.strands.forEach(st => {
    const gap = st.w * (1 + spread * 1.4), c = pos + gap / 2; pos += gap;
    const tp = i => Math.min(1, (i / N * L) / 260), c0 = c / (1 + spread * 1.4);
    const off = i => c0 + (c - c0) * tp(i) + Math.sin(i / N * L / 140 + st.ph) * (0.6 + spread * 3) * tp(i);
    st.els.forEach(([e, o]) => { e.setAttribute('d', mk(i => off(i) + o)); const l = e.getTotalLength(); e.style.strokeDasharray = l; e._L = l; });
    width = pos;
  });
  b.sh.setAttribute('d', mk(() => 10)); b.sh.style.strokeWidth = width * 2 + 6; b.sh._L = b.sh.getTotalLength(); b.sh.style.strokeDasharray = b.sh._L;
  b.spread = spread;
}
let cableV = 0;   // scroll speed, smoothed: a fast scroll spreads the cables apart
const REST = .12;   // the spread at rest
// shapeBundle rewrites every strand's path, so it runs only when the spread has moved a whole step, at most every
// 120 ms; on touch the spread stays at rest and the bundle is never rebuilt while scrolling
function drawBundle(svg, d) {
  const b = svg._bundle; if (!b) return;
  if (TOUCH) { if (b.spread !== REST) shapeBundle(svg, REST); }
  else {
    const want = REST + Math.min(.28, Math.round(cableV * .28 / .08) * .08), now = performance.now();
    if (Math.abs(want - b.spread) > .001 && now - (b.shaped || 0) > 120) { shapeBundle(svg, want); b.shaped = now; b.d = -1; }
  }
  if (Math.abs(d - (b.d ?? -1)) < .001) return; b.d = d;
  b.sh.style.strokeDashoffset = b.sh._L * (1 - d);
  b.strands.forEach(st => st.els.forEach(([e]) => e.style.strokeDashoffset = e._L * (1 - d)));
}
function layout() {
  { const an = $('#anchor').getBoundingClientRect(), sr = rib1.getBoundingClientRect(); const ax = an.left - sr.left + an.width * .5, ay = an.top - sr.top + 2;
  const tb = document.querySelector('.intro .pill').getBoundingClientRect().bottom - sr.top + 70;
  const ab = an.bottom - sr.top, al = an.left - sr.left, aw = an.width;
  if (innerWidth < 760) ribbon(rib1, rib1p, (w, h) => `M ${w + 40} ${ay - 215} C ${w * .88} ${ay - 210}, ${w * .92} ${ay - 130}, ${ax + aw * .28} ${ay - 85} S ${ax} ${ay - 30}, ${ax} ${ay + 30}`);
  else ribbon(rib1, rib1p, (w, h) => `M ${w + 40} ${tb * .3} C ${w * .9} ${tb * .32}, ${w * .97} ${tb * .75}, ${w * .8} ${tb} S ${ax + aw * .2} ${ay - 120}, ${ax} ${ay + 40} L ${ax - aw * .05} ${ab - 10} C ${ax - aw * .12} ${ab + 140}, ${al - 90} ${ab + 120}, ${al - 60} ${ab - 60}`); } buildBundle(rib1, rib1p);
  const sec = rib2.getBoundingClientRect();
  const mob = innerWidth < 760, ex = sec.width * (mob ? .5 : .71), ey = innerHeight * (mob ? .47 : .33) + 6;
  // always comes DOWN into the window's top edge: every point stays above it, so the cable never doubles back
  ribbon(rib2, rib2p, (w, h) => { const mx = ex + (w - ex) * .55; return `M ${w + 40} ${ey * .05} C ${w * .78} ${ey * .12}, ${w * .97} ${ey * .4}, ${mx} ${ey * .62} S ${ex + (mx - ex) * .15} ${ey * .82}, ${ex} ${ey}`; }); buildBundle(rib2, rib2p);
}

export function initCables() {
  layout(); onWidthResize(layout); document.fonts && document.fonts.ready.then(layout);
}

const qio = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
export function cableFrame(vh) {
  /* ribbon 1 draws as you scroll through the intro */
  { const v = L ? Math.abs(L.velocity || 0) : 0; cableV += (Math.min(1, v / 45) - cableV) * (v / 45 > cableV ? .25 : .06); }
  const d1 = qio(clamp((vh * .4 - rect(intro).top + vh * .55) / (vh * 1.3))); setStyle(rib1, 'visibility', d1 < .01 ? 'hidden' : ''); if (d1 >= .01) drawBundle(rib1, d1);

  /* ribbon 2 falls into the picture */
  const htop = rect(hubs).top;
  const d2 = qio(clamp((vh - htop) / (vh * .6)));
  setStyle(rib2, 'visibility', d2 < .1 ? 'hidden' : ''); if (d2 >= .1) drawBundle(rib2, d2);
}
