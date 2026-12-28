// The eye you fall into on the way to the hubs. Everything on screen is one shader: a grid of small printed glyphs
// whose weight follows a drawn eye, which break into cyan, magenta and yellow ornaments, merge four to one until a
// single one is left, shrink back into the pupil, blink, and open onto the hubs behind the canvas (alpha 0 there).
// eyeState() turns the scroll (fall 0-1, then e 0-1) and the clock into the shader's settings; OCEYE() draws them.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (v, a, b) => clamp((v - a) / (b - a));
const smooth = (v, a, b) => { const t = span(v, a, b); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// the lids while the eye waits in its window: open, half a blink, open, a full blink, over six seconds
const LIDS = [[0, 0], [.3, 0], [.62, .92], [1.15, .95], [1.35, .5], [1.6, .55], [1.85, 1.05], [2.6, 1], [2.85, 0], [3.05, 0], [3.4, 1], [5.6, .95], [5.85, 0], [6, 0]];
function idleLid(t) {
  t %= 6; const i = LIDS.findIndex(k => k[0] > t), [t0, a] = LIDS[i - 1], [t1, b] = LIDS[i];
  return mix(a, b, smooth(t, t0, t1));
}
// where the pupil looks while the colors spread: e, x, y
const LOOK = [[.15, 0, 0], [.2, -.3, -.08], [.24, -.12, -.12], [.29, .85, -.1], [.33, .7, -.16], [.38, -.35, -.1], [.43, 0, 0]];
function look(e) {
  if (e <= LOOK[0][0] || e >= LOOK.at(-1)[0]) return [0, 0];
  const i = LOOK.findIndex(k => k[0] > e), a = LOOK[i - 1], b = LOOK[i], s = smooth(e, a[0], b[0]);
  return [mix(a[1], b[1], s), mix(a[2], b[2], s)];
}
// when each four-to-one merge starts and ends: from cells a sixteenth of the last ornament up to the ornament itself
const MERGES = [[.485, .53], [.55, .595], [.615, .66], [.68, .735]];
export const HUBS_SEEN = .915;   // the closed-lid moment: from here the hubs are behind the iris

// corner: how far the corner of the screen is from its middle, in units of its shorter side / 4
export function eyeState(fall, e, t, corner) {
  const wide = smooth(e, .0, .05), end = corner * 1.06, port = e >= HUBS_SEEN ? 1 : 0;
  let open = e > 0 ? 1.16 * wide : idleLid(t) * (1 - smooth(fall, .45, .82));
  open *= 1 - smooth(e, .885, .908) * (1 - smooth(e, .922, .955));
  const dive = smooth(e, .945, 1), back = smooth(e, .79, .885), into = smooth(e, .36, .47);
  const zoom = port ? Math.pow(end, dive) : e < .6 ? Math.pow(6, into) : Math.pow(9, 1 - back);
  let step = 0, m = 0;
  MERGES.forEach(([a, b], i) => { if (e >= b) step = i + 1; else if (e >= a) { step = i; m = span(e, a, b); } });
  const [lx, ly] = look(e), [tx, ty] = look(e - .03);
  const drift = e > 0 ? 0 : Math.sin(t * .9) * .05;
  return {
    open, zoom, port, step, m,
    field: e >= .47 && e < .79 ? 1 : 0,
    iris: [lx + drift, ly], trail: [tx + drift, ty],
    pupil: e < .5 ? mix(mix(.36, .16, wide) + .36 * smooth(e, .05, .14), .19, into): .42 * smooth(e, .85, .885),
    tint: e < .6 ? smooth(e, .05, .15) : 0,
    spread: 1 + 2.4 * smooth(e, .18, .42),
    mandala: e >= .79 ? mix(1.28, .3, back) / zoom * mix(1, 1.6, back) : 0,
    phase: span(e, .73, .8) * 2,
    reveal: e < .6 ? 9 : mix(0, 9, Math.pow(span(e, .765, .84), 1.6)),
    hubs: Math.pow(.3, port ? 1 - dive : 1),   // all three hubs fit inside the iris the whole way in
  };
}

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uIris, uTrail;
uniform float uT, uUnit, uOpen, uZoom, uPupil, uTint, uSpread, uMand, uPhase, uReveal, uM;
uniform int uField, uPort, uStep;
out vec4 frag;
const vec3 PAPER = vec3(.882, .863, .784);
const vec3 C = vec3(.15, .77, .93), M = vec3(.87, .01, .55), Y = vec3(1., 1., .14), K = vec3(.22, .215, .21);
const float CELL = 1. / 30., S = 3.2;   // the smallest cell and the last ornament's cell, in units of the iris radius

float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float seg(vec2 p, vec2 b){ return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
float seg2(vec2 p, vec2 a, vec2 b){ return seg(p - a, b - a + 1e-4); }
float box(vec2 p, float s){ p = abs(p) - s; return max(p.x, p.y); }

/* ---- the ornaments: fourteen parts, each printed in one ink ---- */
float part(int k, vec2 p){
  float r = length(p); vec2 b = abs(p), a = b.x > b.y ? b : b.yx;
  if (k == 0) return abs(r - .7) - .07;
  if (k == 1) return max(abs(r - .68) - .13, .15 - a.y);
  if (k == 2) return abs(r - .7 - .06 * cos(12. * atan(p.y, p.x))) - .045;
  if (k == 3) return min(length(a - vec2(.72, 0)), length(a - .51)) - .13;
  if (k == 4) return seg(a, vec2(.72, 0)) - .13;
  if (k == 5) return min(seg(a, vec2(.6)) - .07, length(a - .62) - .15);
  if (k == 6) return min(seg(a, vec2(.82, 0)), seg(a, vec2(.55))) - .03;
  float s = sqrt(a.x) + sqrt(a.y);
  if (k == 7) return abs(s * s - .84) * .42 - .055;
  if (k == 8) return (s * s - .55) * .5;
  if (k == 9) return abs(a.x + a.y - .66) * .707 - .06;
  if (k == 10) return min(box(a - vec2(.66, .42), .13), box(a - vec2(.5, .5), .17));
  if (k == 11) return max((a.x + a.y - .82) * .707, .1 - abs(mod((p.x + p.y) * .707 + .14, .28) - .14)) ;
  if (k == 12) return min(min(length(b - vec2(.3, 0)) - .16, length(b - vec2(.55, 0)) - .1), min(length(b - vec2(.75, 0)) - .05, r - .12));
  return r - .15;
}
vec3 ink(vec3 c, vec3 col, float d, float px){ return c * mix(vec3(1), col, clamp(.5 - d * px, 0., 1.)); }
// one ornament in the square -1..1; px: pixels per unit of p
vec3 ornament(vec2 p, vec2 id, bool black, float px){
  if (max(abs(p.x), abs(p.y)) > 1.02) return vec3(1);
  float turn = floor(uT * .55 + h1(id + 7.) * 9.), f = fract(uT * .55 + h1(id + 7.) * 9.);
  vec2 s = id + turn * 17.; float q = smoothstep(0., .18, f), pop = .86 + .14 * q;   // now and then it changes, with a small turn
  p /= pop; px *= pop; vec3 c = vec3(1);
  vec2 p2 = rot((1. - q) * 1.57) * p;
  int k0 = int(h1(s + 1.) * 12.), k1 = int(h1(s + 2.) * 14.), k2 = int(h1(s + 3.) * 14.); float hue = h1(s + 4.);
  if (black) {
    int kb = k0 < 3 ? 1 : k0 < 5 ? 4 : k0 < 7 ? 5 : k0 < 8 ? 7 : k0 < 10 ? 10 : 0;
    c = ink(c, K, part(kb, p) - .1, px); c = ink(c, K, part(k1, p2) - .05, px);
    if (uTint + float(uField) + uMand > 0. && hue > .55) c = ink(c, hue > .8 ? C : M, part(8 + int(hue * 40.) % 2, p2) - .02, px);
    return c;
  }
  vec3 a = hue < .4 ? C : hue < .75 ? M : Y, b = hue < .2 ? M : hue < .4 ? Y : hue < .6 ? C : hue < .75 ? Y : C;
  c = ink(c, a, part(k0, p), px);
  if (h1(s + 5.) < .8) c = ink(c, b, part(k1, p2), px);
  if (h1(s + 6.) < .3) c = ink(c, hue < .5 ? M : C, part(k2, p), px);
  return c;
}
// the last one, big enough to be drawn with care; w goes 0, 1, 2 through its three states
vec3 mandala(vec2 p, float w, float px){
  float r = length(p); vec2 b = abs(p), a = b.x > b.y ? b : b.yx; float s = pow(pow(a.x, .74) + pow(a.y, .74), .676);   // s * s: a fat four-pointed star
  float n = smoothstep(.55, .75, w), l = smoothstep(1.35, 1.65, w); vec3 c = vec3(1);
  float arm = seg(a, vec2(.8, 0)), diag = seg(a, vec2(.52)), quarter = max(abs(r - .66) - .21, .11 - a.y + (a.x - .45) * .1);
  if (l < 1.) {
    vec3 o = vec3(1);
    o = ink(o, K, quarter, px); o = ink(o, M, min(max(r - .5, .3 - s * s * .6), arm - .13), px);
    o = ink(o, mix(M, C, n), arm - .08 + l * .2, px); o = ink(o, C, diag - .065 + (1. - n) * .3, px);
    o = mix(o, mix(Y, C, n), clamp(.5 - (s * s - .62 + l) * .5 * px, 0., 1.));
    o = ink(o, mix(M, K, n), r - .07 + l * .2, px); c = mix(o, vec3(1), l);
  }
  if (l > 0.) {
    vec3 o = ink(vec3(1), C, abs(r - .66) - .16, px); o = ink(o, Y, min(arm - .2, length(a - vec2(.74, 0)) - .21), px);
    o = ink(o, C, length(a - .47) - .13, px); o = ink(o, C, length(a - vec2(.7, 0)) - .13, px);
    c *= mix(vec3(1), o, l);
  }
  return c;
}

/* ---- the drawn eye: how dark it is at q (0 paper, 1 black) ---- */
float arch(float x){ float u = x / 3.5 - .05; return max(0., 1. - u * u); }
float tilt(float x){ return .09 * x + .02 * x * x; }
float lidUp(float x){ float k = arch(x); return mix(-.12 - .42 * k, -.95 + 2.1 * pow(k, 1.25), uOpen) + tilt(x); }
float lidLow(float x){ float k = arch(x); return mix(-.12 - .42 * k, -.35 - .82 * k, sqrt(min(1., uOpen))) + tilt(x); }
float eyeTone(vec2 q, out bool inside){
  float up = lidUp(q.x), low = lidLow(q.x), n = vn(q * 3.) * .6 + vn(q * 9.) * .4, g = h1(floor(q / CELL) + 3.);
  inside = q.y < up && q.y > low && uOpen > .02;
  if (inside) {
    vec2 d = q - uIris; float r = length(d), t = .02 + .34 * smoothstep(.34, 0., up - q.y) + .16 * smoothstep(.24, 0., q.y - low);
    t += .3 * smoothstep(1.5, 3., abs(q.x - .1));
    float ir = .17 + .14 * n + .1 * sin(atan(d.y, d.x) * 26. + n * 6.) * smoothstep(.3, .9, r) + .2 * smoothstep(.7, 1., r) + .2 * smoothstep(.45, .1, up - q.y);
    if (uTint < 1.) { float w = 1. - uTint; if (r < 1.) t = max(t, ir * w); t = max(t, w * smoothstep(.085, .045, abs(r - 1.))); }
    if (box(d - vec2(-.45, .46), .17) < 0. && uTint < .5) t = 0.;
    return t + (g - .5) * .07;
  }
  float t, streak = vn(vec2(q.x * 1.6 + q.y * .9, q.y * 5. - q.x * 1.8) * 1.3), k = arch(q.x);
  float crease = max(-.35 + 1.62 * pow(k, .8) + tilt(q.x), up + .2 + .06 * k);
  if (q.y > up) {
    float ball = length((q - vec2(-.45, .35)) / vec2(3., 1.35));                                 // the lid, round over the eye
    float lid = .13 + .5 * smoothstep(.45, 1.15, ball) + .1 * smoothstep(.25, 0., q.y - up) + .05 * n;
    float hi = q.y - crease, brow = .4 + .42 * exp(-hi * 1.7) + .3 * (streak - .5) + .1 * (n - .5);
    brow -= .26 * smoothstep(.3, -2.8, q.x) * smoothstep(.1, .7, hi) + .3 * smoothstep(2.6, 3.4, q.y);   // light on the brow bone
    brow += .5 * smoothstep(.28, 0., abs(q.y - 2.75 - .1 * q.x - .5 * (streak - .5))) * smoothstep(3., 1.5, abs(q.x));   // the eyebrow, on tall screens
    t = mix(lid, brow, smoothstep(-.1, .06, hi));
    t += .5 * exp(-pow(hi / (.07 + .05 * smoothstep(-1.5, 2., q.x)), 2.));
    t = max(t, smoothstep(.15, .1, q.y - up));                                                  // the lash line
  } else {
    float dn = low - q.y; t = .13 + .07 * n + .12 * smoothstep(.5, 0., dn);
    t += .25 * exp(-pow((dn - .2 - .05 * n) / .06, 2.)) * smoothstep(.1, .7, uOpen) * smoothstep(3.2, .5, abs(q.x - .4));
    float bag = q.y + 1.62 - .2 * (q.x - .9) + .06 * q.x * q.x, along = smoothstep(-1.1, 1.3, q.x + n * .8);
    t += .6 * along * exp(-pow(bag / (bag > 0. ? .13 + .1 * n : .24), 2.)) + .13 * along * smoothstep(.6, 0., bag) * step(0., bag);
    t -= .06 * smoothstep(1.4, 2.4, dn);
    t = max(t, .95 * smoothstep(.1, .05, dn) * (1. - smoothstep(.1, .6, uOpen)));
  }
  // the lashes: down over the cheek while it is shut, up over the lid once it opens
  float shut = uOpen < .3 ? 1. : 0., dy = shut > 0. ? up - q.y : q.y - up, grow = min(1., abs(uOpen - .3) * 2.6);
  if (dy > 0. && dy < .95) for (float o = 0.; o < 2.; o++) {                                     // two rows, so they cross
    float bx = q.x - (q.x * .3 - .25 + o * .12) * dy * (shut > 0. ? 1. : .55) - .05 * o, gap = .125 + .03 * o, i = floor(bx / gap), j = h1(vec2(i, 5. + o)), l = h1(vec2(i, 9. + o));
    float len = (.35 + .55 * j) * grow * (shut > 0. ? 1. : .62) * smoothstep(3.2, 2.2, abs(q.x));
    if (dy < len) t = max(t, (.95 - .35 * dy / len) * smoothstep(.034, .012, abs(fract(bx / gap) - .25 - .5 * l - dy * (l - .5) * .7) * gap - .02 * (1. - dy / len)));
  }
  t = mix(t, smoothstep(.06, .78, t), .7);   // more contrast, as in print
  return clamp(t + (g - .5) * .15, 0., 1.);
}
/* the small one-ink marks the eye is printed with, light to dark */
float mark(vec2 p, float t, float h, float px){
  float w = mix(.045, .17, t), d = 9., r = length(p); vec2 b = abs(p), a = b.x > b.y ? b : b.yx;
  if (t < .05) return 0.;
  if (t > .74) d = box(p, mix(.72, .92, (t - .74) / .26));
  else if (t > .52) d = r - mix(.6, .9, (t - .52) / .22);
  else if (t < .16) d = h < .5 ? max(abs(abs(p.y) - .25) - w, b.x - .7) : r - .16;
  else if (h < .24) d = max(abs(abs(p.y) - .28) - w, b.x - .72);
  else if (h < .42) d = abs(r - .66) - w;
  else if (h < .56) d = seg(a, vec2(.7, 0)) - w;
  else if (h < .68) d = seg(a, vec2(.52)) - w;
  else if (h < .8) d = abs(a.x + a.y - .78) * .707 - w;
  else if (h < .92) d = max(w - .16 + abs(mod((p.x + p.y) * .707 + .17, .34) - .17) , (a.x + a.y - 1.05) * .707);
  else d = min(abs(r - .66), abs(r - .28)) - w;
  return clamp(.5 - d * px, 0., 1.);
}

bool colored(vec2 q, out bool black){
  bool in_ = q.y < lidUp(q.x) - .16 && q.y > lidLow(q.x) + .08;
  vec2 d = q - uIris; float n = vn(q * 4. + uT * .3);
  black = min(length(d), seg2(q, uIris, uTrail) + uPupil * .35) < uPupil;
  if (!in_ || uOpen < .05) return false;
  if (box(d - vec2(-.45, .46), .17) < 0. && uField == 0 && uSpread < 2.6) return false;
  return black || length(d * vec2(1. / uSpread, 1. / min(uSpread, 1.35))) < uTint * (1. + (n - .5) * .35 * min(1., uSpread - 1.));
}

/* ---- the field: ornaments only, merging four to one ---- */
vec3 cellAt(vec2 u, vec2 id, float s, float px){   // id: the cell's index at size s, u: -1..1 inside it
  vec2 mid = (id + .5) * s; bool black = length(mid) < 1.12;
  vec2 k = s < S / 6. ? abs(id + .5) : id + .5;                                               // small cells mirror, as the pattern does
  if (s < S / 6. && h1(vec2(k.y, 41.)) < .45) k = vec2(mod(k.x - .5, 2.), k.y);               // some rows repeat
  if (s > S / 3.) black = id == vec2(0, -1);
  return ornament(u, k + s * 31., black, px);
}
vec3 field(vec2 p, float unit){
  float s = S / 16. * exp2(float(uStep));
  if (uStep == 4) { vec2 u = p / (S * .5); return length(u) < 1.1 ? mandala(u, uPhase, unit * S * .5) : vec3(1); }
  if (uM <= 0.) { vec2 id = floor(p / s); return cellAt((p / s - id) * 2. - 1., id, s, unit * s * .5); }
  float o = uStep == 3 ? .5 : 0., g = 2. * s; vec2 P = floor(p / g + o), mid = (P + .5 - o) * g, u = (p - mid) / s;   // u: -1..1 inside the group
  float a = smoothstep(0., .7, uM), z = smoothstep(.22, .95, uM); vec3 c = vec3(1);
  if (a < 1.) for (int i = 0; i < 4; i++) {
    vec2 at = vec2(i % 2, i / 2) - .5, id = floor((mid + at * s) / s);
    vec2 v = (u - rot(-a * 2.4) * at * (1. - .62 * a)) * 2. / (1. - .3 * a);
    c *= mix(cellAt(rot(a * 1.57) * v, id, s, unit * s * .5), vec3(1), smoothstep(.72, 1., a));
  }
  if (z > 0.) {
    float k = z * (1. + .25 * sin(z * 3.1416)); vec2 v = rot((1. - z) * -1.9) * u / k;
    if (uStep < 3) c *= cellAt(v, P, g, unit * s * k); else if (P == vec2(0)) c *= mandala(v, 0., unit * s * k);
  }
  return c;
}

void main(){
  float unit = uUnit * uZoom; vec2 p = (gl_FragCoord.xy - uRes * .5) / unit;
  if (uField == 1) { frag = vec4(PAPER * field(p * uZoom, uUnit), 1.); return; }
  vec3 c = vec3(1); bool black, inside;
  if (uMand > 0. && uPort == 0) { float r = length(p) / uMand; if (r < 1.12) { frag = vec4(PAPER * mandala(p / uMand, 2., unit * uMand), 1.); return; } }
  // the ornaments sit on cells four, two or one wide; the closer you are the more of them have split
  float near = clamp((uZoom - 1.) / 4., 0., 1.);
  if (uTint > 0. || length(p - uIris) < 1. || uSpread > 1.) for (int L = 2; L >= 0; L--) {
    float s = CELL * exp2(float(L)); vec2 id = floor(p / s), q = (id + .5) * s;
    if (!colored(q, black) || uPort == 1) continue;
    float want = (L == 2 ? (black ? .75 : .3) : black ? .85 : .8) * (1. - near);
    if (L > 0 && h1(id + float(L) * 71. + floor(uT * .8 + h1(id) * 5.) * 13.) > want) continue;
    vec2 k = abs(id + .5); if (h1(vec2(k.y, 41.)) < .45) k = vec2(mod(k.x - .5, 2.), k.y);
    frag = vec4(PAPER * ornament((p / s - id) * 2. - 1., k + s * 31., black, unit * s * .5), 1.); return;
  }
  vec2 id = floor(p / CELL), q = (id + .5) * CELL; float t = eyeTone(q, inside);
  if (uPort == 1 && inside && length(q) < 1.) { frag = vec4(0); return; }
  if (length(q) * uZoom > uReveal * (1. + h1(id + 9.) * .35)) t = 0.;
  c = mix(vec3(1), vec3(.22, .21, .2), mark((p / CELL - id) * 2. - 1., t, h1(id + 21.), unit * CELL * .5));
  frag = vec4(PAPER * c, 1.);
}`;

const FLOATS = { uOpen: 'open', uZoom: 'zoom', uPupil: 'pupil', uTint: 'tint', uSpread: 'spread', uMand: 'mandala', uPhase: 'phase', uReveal: 'reveal', uM: 'm' };
const INTS = { uField: 'field', uPort: 'port', uStep: 'step' };

// returns { draw(state, t), resize() }, or null where the browser can't run it; draw returns false while the shader is still
// compiling and null once it can never run (it failed, or the browser took the context away)
export function OCEYE(canvas, coarse) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
  let at = null, dead = false;
  canvas.addEventListener('webglcontextlost', () => { dead = true; });
  function ready() {
    if (at || dead) return !dead;
    if (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) return false;   // still compiling, off the main thread
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { dead = true; console.error([...gl.getAttachedShaders(prog)].map(s => gl.getShaderInfoLog(s)).join('\n')); return false; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    at = new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(prog, k)) });
    return true;
  }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const r = Math.min(coarse ? 2 : 1.75, devicePixelRatio || 1, Math.sqrt((coarse ? 1.6e6 : 4e6) / (w * h)));
    canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  return {
    resize,
    draw(s, t) {
      if (!ready()) return dead ? null : false;
      gl.uniform2f(at.uRes, canvas.width, canvas.height); gl.uniform1f(at.uUnit, Math.min(canvas.width, canvas.height) / 4); gl.uniform1f(at.uT, t % 600);
      gl.uniform2f(at.uIris, ...s.iris); gl.uniform2f(at.uTrail, ...s.trail);
      for (const u in FLOATS) gl.uniform1f(at[u], s[FLOATS[u]]);
      for (const u in INTS) gl.uniform1i(at[u], s[INTS[u]]);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
  };
}
