// The reel card: one shader plane drawn over the page. Small, it sits on the intro's picture and cycles the tool
// clips in duotone; as you scroll it peels open into the big run, in colour.
import { MathUtils, Mesh, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, ShaderMaterial, Vector4, VideoTexture, WebGLRenderer } from 'three';
import { pixelRatio } from './shared.js';
import { onWidthResize } from '../resize.js';

const vertexShader = `
      uniform vec4 uRA; uniform vec4 uRB; uniform float uP; uniform float uTw; varying vec2 vUv; varying float vP;
      void main(){
        vUv = uv;
        // peel: bottom-right corner leads, top-left corner follows
        float w = 1.0 - (pow(uv.x,1.5) + pow(1.0-uv.y,1.5)) * 0.5;
        w = 1.0 - w;
        float vp = smoothstep(0.3*(1.0-w), 0.7 + 0.3*(1.0-w), uP);
        vP = vp;
        vec2 a = uRA.xy + (uv-0.5)*uRA.zw;
        vec2 b = uRB.xy + (uv-0.5)*uRB.zw;
        vec2 p = mix(a, b, vp);
        float mid = sin(vp*3.14159);
        float wid = mix(uRA.z, uRB.z, uP);
        p.x += mid * sin(uv.y*3.14159) * 0.10 * wid;
        float z = mid * 0.12 * wid * sin(uv.x*3.14159);
        vec2 c = mix(uRA.xy, uRB.xy, uP);
        float ang = uTw * mid; vec2 d = p - c;
        p = c + vec2(d.x*cos(ang) - d.y*sin(ang), d.x*sin(ang) + d.y*cos(ang));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, z, 1.0);
      }`;

const fragmentShader = `
      uniform sampler2D uCur; uniform sampler2D uNext; uniform sampler2D uB;
      uniform float uT; uniform float uType; uniform float uColor; uniform float uWhich;
      uniform float uAspect; uniform float uAspA; uniform float uAspB; uniform float uRadius; varying vec2 vUv; varying float vP;
      const vec3 BLUE = vec3(0.12,0.12,0.13);
      const vec3 PALE = vec3(0.93,0.92,0.9);
      vec2 cover(vec2 uv, float box, float img){ vec2 s = box > img ? vec2(1.0, img/box) : vec2(box/img, 1.0); return (uv-0.5)*s+0.5; }
      vec3 blurT(sampler2D t, vec2 uv, float r){
        vec3 c = vec3(0.0); float n = 0.0;
        for (int i=-2;i<=2;i++) for (int j=-2;j<=2;j++){ c += texture2D(t, uv + vec2(float(i),float(j))*r).rgb; n += 1.0; }
        return c/n;
      }
      vec3 duo(vec3 c){ float l = dot(c, vec3(0.299,0.587,0.114)); return mix(vec3(0.07,0.07,0.075), vec3(0.93,0.92,0.9), smoothstep(0.05,0.95,l)); }
      float ease(float t){ return t<0.5 ? 4.0*t*t*t : 1.0-pow(-2.0*t+2.0,3.0)/2.0; }
      void main(){
        vec2 q = abs(vUv-0.5)*vec2(uAspect,1.0); vec2 r = vec2(0.5*uAspect,0.5) - uRadius;
        float dd = length(max(q - r, 0.0)) - uRadius; if (dd > 0.0) discard;
        vec2 uvA = cover(vUv, uAspect, uAspA);
        vec3 small;
        if (uType < 0.5) {
          // soft blur dissolve
          float b = sin(uT*3.14159) * 0.006;
          small = duo(mix(blurT(uCur, uvA, b), blurT(uNext, uvA, b), smoothstep(0.3,0.7,uT)));
        } else {
          // ripple iris: rings open from the centre, the card goes blue, the next shot grows from the middle
          vec2 p = (vUv-0.5)*vec2(uAspect,1.0); float d = length(p);
          vec3 old = duo(texture2D(uCur, uvA).rgb);
          float R = smoothstep(0.0,0.5,uT) * (0.5*uAspect+0.6);
          float band = smoothstep(-0.25,0.25, sin((R - d)*18.0));
          vec3 rings = mix(BLUE, PALE, band);
          vec3 c = d < R ? rings : old;
          float fill = smoothstep(0.38,0.5,uT);
          c = mix(c, BLUE, fill * step(d, R + 0.02));
          float g = ease(clamp((uT-0.5)/0.5,0.0,1.0));
          float sc = mix(0.12, 1.0, g);
          vec2 u2 = (vUv-0.5)/sc + 0.5;
          vec2 e = abs(u2-0.5);
          float inside = step(e.x,0.5)*step(e.y,0.5);
          vec3 nxt = duo(texture2D(uNext, cover(u2, uAspect, uAspA)).rgb);
          c = mix(c, nxt, inside * step(0.5,uT));
          small = c;
        }
        vec3 big = texture2D(uB, cover(vUv, uAspect, uAspB)).rgb;
        vec3 bt = max(vec3(0.16,0.16,0.17)*(0.35+0.9*dot(big,vec3(0.299,0.587,0.114))), vec3(dot(big,vec3(0.299,0.587,0.114))));
        float sw = smoothstep(0.15,0.45,vP);
        vec3 col = mix(small, mix(bt, big, smoothstep(0.35,0.95,vP)), sw);
        gl_FragColor = vec4(col, 1.0);
      }`;

export function OCREEL(canvas, opts) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(pixelRatio());
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(), camera = new PerspectiveCamera(35, 1, 1, 2e4);
  const videoTexture = v => { const t = new VideoTexture(v); t.colorSpace = SRGBColorSpace; return t; };
  const clips = opts.clips.map(videoTexture);
  const uniforms = {
    uCur: { value: clips[0] }, uNext: { value: clips[1] }, uB: { value: videoTexture(opts.big) },
    uT: { value: 0 }, uType: { value: 0 }, uColor: { value: 0 }, uBend: { value: 0 },
    uRA: { value: new Vector4() }, uRB: { value: new Vector4() }, uP: { value: 0 }, uTw: { value: 0 }, uWhich: { value: 0 }, uTime: { value: 0 },
    uAspect: { value: 1.6 }, uAspA: { value: 1.6 }, uAspB: { value: 16 / 9 }, uRadius: { value: .03 },
  };
  const plane = new Mesh(new PlaneGeometry(1, 1, 48, 48), new ShaderMaterial({ uniforms, transparent: true, vertexShader, fragmentShader }));
  plane.frustumCulled = false; scene.add(plane);
  // the shader compiles before the first real render (in parallel where the browser can), not mid-scroll
  let ready = false; renderer.compileAsync(scene, camera).then(() => { ready = true; }, () => { ready = true; });

  // the camera sits so one scene unit is one CSS pixel, centred on the window (on touch, on the canvas, which is in the page)
  let w = 1, h = 1;
  function resize() {
    w = opts.touch ? canvas.clientWidth || 1 : innerWidth; h = opts.touch ? canvas.clientHeight || 1 : innerHeight;
    if (opts.touch) renderer.setPixelRatio(Math.min(pixelRatio(), 4096 / h));   // a tall canvas stays under 4096 device pixels
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.set(0, 0, h / 2 / Math.tan(MathUtils.degToRad(17.5))); camera.updateProjectionMatrix();
  }
  resize(); opts.touch ? new ResizeObserver(resize).observe(canvas) : onWidthResize(resize);

  const lerp = (a, b, k) => a + (b - a) * k;
  // the small picture shows each clip for 4.2 s, then changes over 1.4 s, the two kinds of change taking turns
  let cur = 0, since = performance.now() / 1000, type = 1;
  const HOLD = 4.2, CHANGE = 1.4;
  opts.clips.forEach(v => { v.loop = true; v.play().catch(() => {}); });
  return {
    // small and big are the two boxes' rectangles on the canvas, p how far open (0 to 1), t the time in seconds;
    // off (touch only): the canvas itself is off screen
    render(small, big, p, t, bend, off) {
      if (t - since > HOLD + CHANGE) { cur = (cur + 1) % clips.length; since = t; type = 1 - type; }
      // hidden first: a hidden card draws nothing (main.js may set visibility too, so compare with what is there)
      const vis = (opts.touch ? off : big.bottom < 0 || small.top > h && p === 0) ? 'hidden' : 'visible';
      if (canvas.style.visibility !== vis) canvas.style.visibility = vis;
      if (vis === 'hidden' || !ready) return;
      const k = Math.max(0, Math.min(1, (t - since - HOLD) / CHANGE));
      uniforms.uCur.value = clips[cur]; uniforms.uNext.value = clips[(cur + 1) % clips.length];
      uniforms.uT.value = k; uniforms.uType.value = type;
      uniforms.uRA.value.set(small.left + small.width / 2 - w / 2, h / 2 - (small.top + small.height / 2), small.width, small.height);
      uniforms.uRB.value.set(big.left + big.width / 2 - w / 2, h / 2 - (big.top + big.height / 2), big.width, big.height);
      uniforms.uP.value = p; uniforms.uTw.value = .049; uniforms.uTime.value = t;
      const bw = lerp(small.width, big.width, p), bh = lerp(small.height, big.height, p);
      uniforms.uAspect.value = bw / bh; uniforms.uRadius.value = lerp(.045, .02, p);
      renderer.render(scene, camera);
    },
  };
}
