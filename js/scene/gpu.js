// The hero GPU: a graphics card that floats, follows the pointer, tips as you scroll, and runs a cable bundle
// from its power socket off towards the words.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, Clock,
  CylinderGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Object3D, PerspectiveCamera, PMREMGenerator, SRGBColorSpace, Scene, TorusGeometry, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CARD, COARSE, bladeGeometry, bladeMaterial, bodyMaterial, cableMaterial, chromeMaterial, darkMaterial, frames, metalMaterial, moved, pixelRatio, tubeGeometry, writeTube } from './shared.js';
import { onWidthResize } from '../resize.js';

// each cable in the bundle: color, radius, and its offset from the bundle's centre line (along the normal, the binormal)
const CABLES = [[0x17171d, .032, 0, 0], [0x2e2e32, .028, .062, .01], [0x23232b, .032, -.062, 0], [0x6e6e74, .024, .03, .055], [0x1a1a22, .03, -.032, .054], [0x3e3e43, .024, 0, -.056]];

export function OCGPU(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new PerspectiveCamera(30, 1, .1, 100); camera.position.set(0, 0, 11);
  const key = new DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 6); scene.add(key);
  const warm = new DirectionalLight(0xfff0e4, 2); warm.position.set(-6, 2, -4); scene.add(warm);
  scene.add(new AmbientLight(0xffffff, .25));

  const body = bodyMaterial(), dark = darkMaterial(), metal = metalMaterial(), chrome = chromeMaterial();
  const gold = new MeshStandardMaterial({ color: 0xd8a94a, metalness: 1, roughness: .28 });
  const board = new MeshStandardMaterial({ color: 0x0f2a22, metalness: .2, roughness: .55 });
  const glow = new MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false });
  const blades = bladeMaterial();
  const card = new Group(); scene.add(card);
  const { w: W, h: H, d: D } = CARD;
  card.add(new Mesh(new RoundedBoxGeometry(W, H, D, 6, .1), body));

  // the back plate with the name on it
  const label = document.createElement('canvas'); label.width = 1024; label.height = 400;
  const ctx = label.getContext('2d');
  ctx.fillStyle = '#b9bcc6'; ctx.fillRect(0, 0, 1024, 400);
  for (let y = 0; y < 400; y++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * .08})`; ctx.fillRect(0, y, 1024, 1); }   // brushed metal
  ctx.fillStyle = '#2a2b33'; ctx.font = '500 76px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('OpenCompute Lab', 512, 225);
  ctx.fillStyle = '#ff5a1f'; ctx.fillRect(412, 262, 200, 6);
  const labelTex = new CanvasTexture(label); labelTex.colorSpace = SRGBColorSpace; labelTex.anisotropy = 8;
  const back = new Mesh(new RoundedBoxGeometry(W - .02, H - .02, .06, 4, .03), [metal, metal, metal, metal, metal, new MeshStandardMaterial({ map: labelTex, metalness: .9, roughness: .35 })]);
  back.position.z = -D / 2 - .05; back.rotation.y = Math.PI; card.add(back);

  // cooling fins along the top and bottom edges
  const fins = new InstancedMesh(new BoxGeometry(.018, .1, D * .82), metal, 220), m = new Matrix4();
  for (let i = 0; i < 110; i++) {
    const x = -W / 2 + .25 + i * ((W - .5) / 109);
    m.makeTranslation(x, H / 2 + .035, -.02); fins.setMatrixAt(i, m);
    m.makeTranslation(x, -H / 2 - .035, -.02); fins.setMatrixAt(110 + i, m);
  }
  card.add(fins);

  // two fans
  const rotors = [], blade = bladeGeometry();
  [-.82, .82].forEach(x => {
    const fan = new Group(); fan.position.set(x, 0, D / 2 + .005);
    const well = new Mesh(new CylinderGeometry(.56, .56, .06, 64), dark); well.rotation.x = Math.PI / 2; well.position.z = -.02; fan.add(well);
    const ring = new Mesh(new TorusGeometry(.575, .03, 16, 96), chrome); ring.position.z = .02; fan.add(ring);
    const rotor = new Group();
    for (let k = 0; k < 9; k++) { const b = new Mesh(blade, blades), arm = new Group(); b.rotation.x = .35; arm.add(b); arm.rotation.z = k / 9 * Math.PI * 2; rotor.add(arm); }
    const hub = new Mesh(new CylinderGeometry(.14, .14, .07, 48), body); hub.rotation.x = Math.PI / 2; hub.position.z = .03; rotor.add(hub);
    const dot = new Mesh(new CylinderGeometry(.05, .05, .075, 32), glow); dot.rotation.x = Math.PI / 2; dot.position.z = .035; rotor.add(dot);
    fan.add(rotor); rotors.push(rotor); card.add(fan);
  });
  // the orange light strips
  const strip = new Mesh(new BoxGeometry(W * .86, .025, .02), glow); strip.position.set(0, -H / 2 + .12, D / 2 + .005); card.add(strip);
  const slash = new Mesh(new BoxGeometry(.05, H * .9, .02), glow); slash.position.set(0, 0, D / 2 + .006); slash.rotation.z = -.28; card.add(slash);
  // the circuit board and its gold contacts
  const pcb = new Mesh(new BoxGeometry(W * .9, .34, .05), board); pcb.position.set(.05, -H / 2 - .12, -D / 2 + .03); card.add(pcb);
  const pins = new InstancedMesh(new BoxGeometry(.022, .12, .052), gold, 64);
  for (let i = 0; i < 64; i++) { m.makeTranslation(-1.05 + i * .03 + (i > 10 ? .06 : 0), -H / 2 - .23, -D / 2 + .03); pins.setMatrixAt(i, m); }
  card.add(pins);
  // the bracket and its ports
  const bracket = new Mesh(new BoxGeometry(.04, H + .4, D + .12), chrome); bracket.position.set(-W / 2 - .04, -.12, -.02); card.add(bracket);
  [-.4, -.05, .3].forEach(y => { const port = new Mesh(new BoxGeometry(.045, .18, .32), dark); port.position.set(-W / 2 - .05, y, -.02); card.add(port); });
  // the power socket, and the point the cable leaves from
  const socket = new Mesh(new RoundedBoxGeometry(.34, .16, .22, 3, .03), dark); socket.position.set(W / 2 - .55, H / 2 + .13, -.05); card.add(socket);
  const plug = new Object3D(); plug.position.set(W / 2 - .55, H / 2 + .15, -.05); card.add(plug);

  // touch screens draw the cable smaller, with fewer segments
  const cables = CABLES.map(([color, radius]) => { const c = new Mesh(tubeGeometry(COARSE ? 100 : 140, radius, COARSE ? 8 : 10), cableMaterial(color)); c.frustumCulled = false; c.visible = false; scene.add(c); return c; });
  let path = null, last = [];
  const tmp = new Vector3();
  // a point on the screen (0 to 1 across and down) as a point in the scene at depth z
  function screenToWorld(sx, sy, z = 0) {
    tmp.set(sx * 2 - 1, -(sy * 2 - 1), .5).unproject(camera);
    const dir = tmp.sub(camera.position).normalize(), d = (z - camera.position.z) / dir.z;
    return camera.position.clone().add(dir.multiplyScalar(d));
  }
  // rebuilt only when the plug has moved or turned (start and up) by more than about half a pixel, or the window changed
  function buildCable() {
    const start = plug.getWorldPosition(new Vector3());
    const up = plug.localToWorld(new Vector3(0, .2, 0));
    if (!moved(last, [start, up])) return;
    last = [start, up];
    const end = screenToWorld(1.12, .86, 0);
    const rise = start.clone().add(vw < 760 && vh >= 500 ? new Vector3(.1, .9, -.4) : vh < 500 ? new Vector3(.5, .2, -.4) : new Vector3(.35, .45, -.4));
    const back = new Vector3(start.x + 1.6, start.y + .2, -1.2);
    const mid = new Vector3(end.x + .6, (start.y + end.y) / 2 - .3, -.6);
    const narrow = vw / vh < 1.5;
    path = new CatmullRomCurve3(narrow
      ? [start, up, rise, back, new Vector3(Math.max(back.x + 1.2, screenToWorld(1.2, .4, -1.2).x), back.y - .6, -1.2)]
      : [start, up, rise, back, mid, end.clone().add(new Vector3(-.9, .25, 0)), end], false, 'catmullrom', .4);
    const n = 90, fr = path.computeFrenetFrames(n, false), pts = path.getSpacedPoints(n);
    CABLES.forEach(([, radius, along, across], k) => {
      const line = pts.map((p, i) => { const wob = Math.sin(i / n * 9 + k * 1.7) * .008; return p.clone().addScaledVector(fr.normals[i], along + wob).addScaledVector(fr.binormals[i], across + wob); });
      writeTube(cables[k].geometry, new CatmullRomCurve3(line)); cables[k].visible = true;
    });
  }

  let vw = 1, vh = 1, baseY = .85;
  function resize() {
    const r = canvas.getBoundingClientRect(); vw = r.width; vh = r.height;
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix();
    const phone = vw < 760, tall = vw / vh < 1;
    baseY = phone ? .3 : tall ? .55 : .85;
    const wide = Math.max(0, Math.min(1, (vw / vh - 1) / .6));
    card.position.set(phone ? .25 : tall ? .35 : .35 + 1.55 * wide, baseY, 0);
    card.scale.setScalar(phone ? .56 : tall ? .85 : Math.min(vw < 1200 ? .95 : 1.18, .85 + .33 * wide));
    const s = 1.2 / card.scale.x; socket.scale.set(s, 1, s * 1.1);
    last = [];   // the cable's far end and shape depend on the window
  }
  resize(); onWidthResize(resize);

  let px = 0, py = 0, sx = 0, sy = 0;   // pointer, and the pointer smoothed
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  const clock = new Clock();
  let running = true, ready = false;
  // the shaders compile before the first real render (in parallel where the browser can)
  renderer.compileAsync(scene, camera).then(() => { ready = true; }, () => { ready = true; });
  function loop() {
    if (!running) return;
    if (!ready || scrollY > innerHeight * 1.3) { requestAnimationFrame(loop); return; }   // off screen: draw nothing
    frames.n++;
    const t = clock.getElapsedTime();
    sx += (px - sx) * .05; sy += (py - sy) * .05;
    const s = Math.min(1, scrollY / innerHeight);
    card.rotation.set(.34 + sy * .3 + s * .5, -.78 + sx * .6 + s * .9, .1 - sx * .06);
    card.position.y = baseY + Math.sin(t * 1.2) * .08 + s * .6;
    rotors.forEach((r, i) => r.rotation.z = -t * (7 + i * .6));
    card.updateMatrixWorld(true);
    buildCable();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
  return { stop() { running = false; } };
}
