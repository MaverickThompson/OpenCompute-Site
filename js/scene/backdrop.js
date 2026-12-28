// The page's backdrop: a sheet of warm paper covered in fine drafting marks, in four depths that scroll at different
// speeds, so the page seems to float over them. OCBACKDROP() draws the marks once into three tiling pictures (each of
// a picture's red, green and blue holds one set of marks), and a small WebGL2 shader inks, layers and slowly fades them.
// Our own drawing, after the look of a clip Maverick picked.

export const DEPTHS = { lines: .1, hatch: .2, marks: .4, near: .72 };   // how far each layer moves when the page moves 1
export const FADE = 80;      // seconds for one slow fade from one drawing to the next and back (the clip takes 8.5)
const CALM = 14;             // the most text blocks the marks step back from at once

// the same drawing on every visit
export function seeded(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- the three pictures. T is the tile's side in page pixels, k the pixels drawn for each of them ---- */
const RED = '#f00', GREEN = '#0f0', BLUE = '#00f';
function sheet(T, k) {
  const c = document.createElement('canvas'); c.width = c.height = T * k;
  const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, T, T); g.globalCompositeOperation = 'lighter';
  // what crosses an edge comes back in on the other side, so the tile has no seam
  const bar = (x, y, w, h) => { for (const X of x + w > T ? [x, x - T] : [x]) for (const Y of y + h > T ? [y, y - T] : [y]) g.fillRect(X, Y, w, h); };
  return { c, g, bar, ink(color, a) { g.fillStyle = color; g.globalAlpha = a; } };
}
// a line as a pen would sketch it: two or three thin passes, broken here and there
function sketch(s, r, x, y, len, across, a, color) {
  for (let n = 1 + r() * 2.6 | 0; n > 0; n--) {
    const off = (r() - .5) * 2.4; let at = r() * len * .12;
    while (at < len) {
      const run = Math.min(len - at, 6 + r() * r() * 90); s.ink(color, a * (.45 + r() * .55));
      const w = .5 + r() * .5; across ? s.bar(x + at, y + off, run, w) : s.bar(x + off, y + at, w, run);
      at += run + r() * 7;
    }
  }
}
function arrow(s, x, y, dx, dy, a, color) { s.ink(color, a); for (let i = 1; i < 5; i++) { const w = i * .9; dx ? s.bar(x - dx * i * 1.3, y - w / 2, 1.3, w) : s.bar(x - w / 2, y - dy * i * 1.3, w, 1.3); } }
// a seven-segment number, h high
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
function digit(s, n, x, y, h) {
  const w = h * .54, t = Math.max(.9, h * .12), v = h / 2, i = t * .35;
  for (const c of SEG[n]) {
    if (c === 'a') s.bar(x + i, y, w - 2 * i, t); if (c === 'g') s.bar(x + i, y + v - t / 2, w - 2 * i, t); if (c === 'd') s.bar(x + i, y + h - t, w - 2 * i, t);
    if (c === 'f') s.bar(x, y + i, t, v - 2 * i); if (c === 'e') s.bar(x, y + v + i, t, v - 2 * i);
    if (c === 'b') s.bar(x + w - t, y + i, t, v - 2 * i); if (c === 'c') s.bar(x + w - t, y + v + i, t, v - 2 * i);
  }
}
const number = (s, r, x, y, h) => { digit(s, r() * 10 | 0, x, y, h); if (r() < .22) digit(s, r() * 10 | 0, x + h * .74, y, h); };

// far: two sheets of faint sketched lines, and the close crosshatching that gathers into dark clouds
function farSheet(T, k) {
  const s = sheet(T, k), r = seeded(7);
  for (const color of [RED, GREEN]) {
    for (let i = 0; i < 46; i++) {   // lines come in bundles: many along one stretch, thinning outward
      const across = r() < .45, x = r() * T, y = r() * T, wide = 12 + r() * 70, n = 8 + r() * 26;
      for (let j = 0; j < n; j++) { const o = (r() + r() - 1) * wide, l = 24 + r() * r() * 330, b = (r() - .5) * 160;
        const X = ((x + (across ? b : o)) % T + T) % T, Y = ((y + (across ? o : b)) % T + T) % T; sketch(s, r, X, Y, l, across, .1 + r() * .3, color); }
    }
    for (let i = 0; i < 60; i++) { const x = r() * T, y = r() * T, l = 18 + r() * 60, across = r() < .6; sketch(s, r, x, y, l, across, .55, color); across ? arrow(s, (x + l) % T, y, 1, 0, .6, color) : arrow(s, x, (y + l) % T, 0, 1, .6, color); }
    for (let i = 0; i < 9; i++) { const x = r() * T, y = r() * T, w = 40 + r() * 130, h = 40 + r() * 130; sketch(s, r, x, y, w, 1, .7, color); sketch(s, r, x, (y + h) % T, w, 1, .5, color); sketch(s, r, x, y, h, 0, .7, color); sketch(s, r, (x + w) % T, y, h, 0, .5, color); }
  }
  for (let p = 0; p < T; p += 6) for (const across of [0, 1]) { let at = r() * 30; while (at < T) { const l = 20 + r() * 120, o = p + (r() - .5) * 4 + 2; sketch(s, r, across ? at % T : o, across ? o : at % T, l, across, .2 + r() * .34, BLUE); at += l + r() * 34; } }
  return s.c;
}
// middle: right-angled traces and dots, then small red numbers, then small blue ones, all on one 32 px grid
export const CELL = 32;
function markSheet(T, k) {
  const s = sheet(T, k), r = seeded(21), N = T / CELL, at = i => ((i % N + N) % N) * CELL + CELL / 2;
  for (let i = 0; i < 74; i++) {
    let x = r() * N | 0, y = r() * N | 0, across = r() < .5; const a = .35 + r() * .5;
    for (let j = 1 + r() * 3 | 0; j >= 0; j--) {
      const n = 1 + r() * 4 | 0; s.ink(RED, a); across ? s.bar(at(x), at(y), n * CELL + 1, 1) : s.bar(at(x), at(y), 1, n * CELL + 1);
      if (r() < .3) sketch(s, r, at(x), at(y), n * CELL, across, a * .7, RED);
      across ? x += n : y += n; if (!j) across ? arrow(s, at(x), at(y), 1, 0, a, RED) : arrow(s, at(x), at(y), 0, 1, a, RED); across = !across;
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = r(), X = at(x), Y = at(y);
    if (v < .2) { const d = r() < .12 ? 5 : 1.6 + r(); s.ink(RED, .9); s.bar(X - d / 2, Y - d / 2, d, d); }
    else if (v < .5) { const h = r() < .14 ? 17 : 8 + r() * 4; s.ink(v < .37 ? GREEN : BLUE, .95); number(s, r, X - h * .27, Y - h / 2, h); }
  }
  return s.c;
}
// near: a few large numbers and squares, drawn small because they are seen out of focus
function nearSheet(T, k) {
  const s = sheet(T, k), r = seeded(5), N = 6, C = T / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = r(), X = x * C + r() * C * .5, Y = y * C + r() * C * .5, h = 34 + r() * 50;
    if (v < .5) { s.ink(v < .28 ? RED : GREEN, 1); number(s, r, X, Y, h); } else if (v < .72) { const d = 6 + r() * 9; s.ink(BLUE, 1); s.bar(X, Y, d, d); }
  }
  return s.c;
}

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uFar, uMarks, uNear;
uniform vec2 uSize; uniform vec4 uY; uniform vec3 uTile; uniform vec4 uCalm[${CALM}]; uniform float uSoft[${CALM}];
uniform float uK, uT, uFade, uGain; uniform int uN;
out vec4 frag;
const vec3 INDIGO = vec3(.13, .19, .47), NIGHT = vec3(.12, .12, .22), MAGENTA = vec3(.78, .06, .36), RUST = vec3(.8, .27, .1), BLUE = vec3(.05, .27, .52);
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec3 ink(vec3 c, vec3 col, float a){ return c * mix(vec3(1), col, clamp(a, 0., 1.)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uK - gl_FragCoord.y) / uK, u = p / uSize;
  vec2 pl = p + vec2(0, uY.x), ph = p + vec2(0, uY.y), pm = p + vec2(0, uY.z), pn = p + vec2(0, uY.w);
  // slow clouds decide where the marks gather; each layer's clouds travel with it
  float drift = uT / uFade * 6.283, wave = .5 + .5 * sin(drift);
  float a = vn(pl / 330. + 3.), b = vn(ph / vec2(300., 230.) + vec2(uT * .006, 9.)), fine = vn(ph / 74. + 40.), m = vn(pm / 290. + vec2(17., uT * .008));
  // the marks step back from the words, so they stay easy to read
  float calm = 0.;
  for (int i = 0; i < uN; i++) { vec2 d = max(abs(p - uCalm[i].xy) - uCalm[i].zw, 0.); calm = max(calm, uSoft[i] * (1. - smoothstep(0., 90., length(d)))); }
  float g = uGain * (1. - .82 * calm);

  vec3 far = texture(uFar, pl / uTile.x).rgb, hat = texture(uFar, ph / uTile.x + .37).rgb, mk = texture(uMarks, pm / uTile.y).rgb, nr = texture(uNear, pn / uTile.z, 1.6).rgb;
  vec3 c = vec3(1);
  float sw = smoothstep(.25, .75, wave + (a - .5) * .9);                       // one sheet of lines gives way to the other, patch by patch
  c = ink(c, INDIGO, mix(far.r, far.g, sw) * (.12 + .85 * smoothstep(.2, .85, a)) * g);
  float cloud = smoothstep(.56, .86, b * .74 + fine * .26 + .1 * sin(drift + 1.3));
  c = ink(c, INDIGO, hat.b * cloud * 1.35 * g);
  c = ink(c, MAGENTA, far.g * smoothstep(.5, .9, m) * .22 * g);
  // numbers come and go one at a time
  vec2 id = floor(pm / ${CELL}.); float n = h1(id), on = smoothstep(.0, .3, sin(drift * 1.5 + n * 6.283) + (m - .52) * 5.);
  c = ink(c, NIGHT, mk.r * (.08 + .62 * smoothstep(.3, .75, m)) * g);
  c = ink(c, h1(floor(id / 3.) + 5.) < .68 ? MAGENTA : RUST, mk.g * on * .8 * g);
  c = ink(c, BLUE, mk.b * on * .8 * g);
  float q = smoothstep(.0, .6, sin(drift + h1(floor(pn / (uTile.z / 6.)) + 2.) * 6.283));
  c = ink(c, MAGENTA, nr.r * q * .34 * g); c = ink(c, BLUE, nr.g * q * .3 * g); c = ink(c, NIGHT, nr.b * q * .4 * g);

  // the paper: warm, a little lilac in places, darker toward the top and bottom edges
  vec3 paper = mix(vec3(.914, .910, .862), vec3(.922, .906, .898), smoothstep(.45, .8, vn(pl / 420. + 60.)));
  float edge = smoothstep(.55, 1.15, length((u - .5) * vec2(1.25, 1.75)));
  paper *= mix(vec3(1), vec3(.85, .85, .81), edge * (1. - .6 * calm));
  frag = vec4(paper * c + (h1(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

// returns { draw(scroll, t, blocks), resize() }, or null where the browser can't run it. draw returns false while the
// pictures are still being made, and null once it can never run (the shader failed, or the browser took the context away)
export function OCBACKDROP(canvas, { coarse = false, still = false } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
  let at = null, dead = false, k = 1, W = 1, H = 1;
  canvas.addEventListener('webglcontextlost', () => { dead = true; });
  // one picture at a time, each in its own task, so making them never holds up a scroll
  const T = [1024, 1024, 1536], sharp = coarse ? 1 : 2, todo = [() => farSheet(T[0], sharp), () => markSheet(T[1], sharp), () => nearSheet(T[2], 1 / 3)];
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  (function next(i) {
    if (dead || i === todo.length) { todo.length = 0; return; }
    setTimeout(() => {
      const pic = todo[i](); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2);
      pic.width = 0; next(i + 1);
    }, 30);
  })(0);
  function ready() {
    if (at || dead) return !dead;
    if (todo.length || par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { dead = true; console.error([...gl.getAttachedShaders(prog)].map(s => gl.getShaderInfoLog(s)).join('\n')); return false; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = n => gl.getUniformLocation(prog, n); at = { size: u('uSize'), y: u('uY'), k: u('uK'), t: u('uT'), n: u('uN'), calm: u('uCalm'), soft: u('uSoft') };
    gl.uniform1i(u('uFar'), 0); gl.uniform1i(u('uMarks'), 1); gl.uniform1i(u('uNear'), 2);
    gl.uniform3f(u('uTile'), ...T); gl.uniform1f(u('uFade'), FADE); gl.uniform1f(u('uGain'), 1);
    return true;
  }
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    k = Math.min(coarse ? 1.5 : 1.75, devicePixelRatio || 1, Math.sqrt((coarse ? 1.1e6 : 4e6) / (W * H)));
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); gl.viewport(0, 0, canvas.width, canvas.height); k = canvas.height / H;
  }
  resize();
  const box = new Float32Array(CALM * 4), soft = new Float32Array(CALM);
  return {
    resize,
    // blocks: [rect, how far to step back 0-1] for the words to stay clear of
    draw(scroll, t, blocks) {
      if (!ready()) return dead ? null : false;
      let n = 0;
      for (const [r, by] of blocks) { if (n === CALM || r.bottom < -90 || r.top > H + 90 || !r.width) continue; soft[n] = by; box.set([(r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width / 2, r.height / 2], n++ * 4); }
      const d = DEPTHS, y = still ? [1, 1, 1, 1] : [d.lines, d.hatch, d.marks, d.near];   // with reduced motion it scrolls as one sheet, like any page
      gl.uniform2f(at.size, W, H); gl.uniform4f(at.y, ...y.map(v => v * scroll)); gl.uniform1f(at.k, k); gl.uniform1f(at.t, still ? 20 : t % (FADE * 40));
      gl.uniform1i(at.n, n); if (n) { gl.uniform4fv(at.calm, box); gl.uniform1fv(at.soft, soft); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
  };
}
