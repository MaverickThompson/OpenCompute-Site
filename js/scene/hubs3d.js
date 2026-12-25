// The hub GPUs inside the hubs window: one card per hub with a name plate and a cable bundle, three a page.
// Six cards are reused for all 28 hubs as you scroll; click one to open that hub.
import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, CanvasTexture, CatmullRomCurve3, Clock,
  CylinderGeometry, DirectionalLight, Group, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, SRGBColorSpace, Scene, TorusGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CARD, COARSE, bladeGeometry, bladeMaterial, bodyMaterial, cableMaterial, chromeMaterial, darkMaterial, frames, metalMaterial, moved, pixelRatio, tubeGeometry, writeTube } from './shared.js';
import { onWidthResize } from '../resize.js';

// each cable in a card's bundle: color, radius, offset along the normal, offset along the binormal
const CABLES = [[0x17171d, .034, 0, 0], [0x2e2e32, .03, .066, .008], [0x26262e, .034, -.066, 0], [0x6e6e74, .026, .033, .058], [0x1c1c24, .032, -.034, .057]];

export function OCHUBS(canvas, opts) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(pixelRatio());
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const camera = new PerspectiveCamera(30, 1, .1, 200); camera.position.set(0, 0, 16);
  const key = new DirectionalLight(0xffffff, 2.4); key.position.set(4, 6, 8); scene.add(key);
  const warm = new DirectionalLight(0xfff0e4, 1.6); warm.position.set(-6, 2, -4); scene.add(warm);
  scene.add(new AmbientLight(0xffffff, .3));

  const body = bodyMaterial(), dark = darkMaterial(), metal = metalMaterial(), chrome = chromeMaterial(), blades = bladeMaterial();
  const { w: W, h: H, d: D } = CARD;
  const finGeo = new BoxGeometry(.018, .1, D * .82), m = new Matrix4();
  const blade = bladeGeometry(), shell = new RoundedBoxGeometry(W, H, D, 6, .1);
  const cableMats = CABLES.map(([color]) => cableMaterial(color));

  // the name plate: the hub's word in sentence case, and its full name under it when that says more
  function plateTexture(word, name) {
    word = word.charAt(0) + word.slice(1).toLowerCase();
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const ctx = c.getContext('2d'), font = px => `600 ${px}px OCD, Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
    let px = 104;
    for (ctx.font = font(px); ctx.measureText(word).width > 960 && px > 40;) { px -= 6; ctx.font = font(px); }
    ctx.fillText(word, 512, 146);
    if (name && name.toLowerCase() !== word.toLowerCase()) {
      const small = innerWidth < 760 || innerHeight < 500;
      ctx.font = `400 ${small ? 58 : 36}px OC, Inter, system-ui, sans-serif`; ctx.fillStyle = 'rgba(241,240,236,.62)';
      ctx.fillText(name, 512, small ? 226 : 210);
    }
    const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  }
  // the plates are drawn again once the display font has loaded
  document.fonts && document.fonts.load('600 80px OCD').then(() => rigs.forEach(r => r.idx = -1)).catch(() => {});

  function makeRig() {
    const g = new Group(), glow = new MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false });
    g.add(new Mesh(shell, body));
    const fins = new InstancedMesh(finGeo, metal, 160);
    for (let i = 0; i < 80; i++) {
      const x = -W / 2 + .25 + i * ((W - .5) / 79);
      m.makeTranslation(x, H / 2 + .035, -.02); fins.setMatrixAt(i, m);
      m.makeTranslation(x, -H / 2 - .035, -.02); fins.setMatrixAt(80 + i, m);
    }
    g.add(fins);
    const rotors = [];
    [-.95, .95].forEach(x => {
      const fan = new Group(); fan.position.set(x, .12, D / 2 + .005);
      const well = new Mesh(new CylinderGeometry(.46, .46, .06, 48), dark); well.rotation.x = Math.PI / 2; well.position.z = -.02; fan.add(well);
      const ring = new Mesh(new TorusGeometry(.475, .026, 12, 72), chrome); ring.position.z = .02; fan.add(ring);
      const rotor = new Group();
      for (let k = 0; k < 9; k++) { const b = new Mesh(blade, blades); b.scale.setScalar(.82); const arm = new Group(); b.rotation.x = .35; arm.add(b); arm.rotation.z = k / 9 * Math.PI * 2; rotor.add(arm); }
      const dot = new Mesh(new CylinderGeometry(.05, .05, .075, 24), glow); dot.rotation.x = Math.PI / 2; dot.position.z = .035; rotor.add(dot);
      fan.add(rotor); rotors.push(rotor); g.add(fan);
    });
    const strip = new Mesh(new BoxGeometry(W * .86, .025, .02), glow); strip.position.set(0, -H / 2 + .1, D / 2 + .005); g.add(strip);
    const plateMat = new MeshBasicMaterial({ transparent: true, toneMapped: false });
    const plate = new Mesh(new PlaneGeometry(3.6, .9), plateMat); scene.add(plate);
    const socket = new Mesh(new RoundedBoxGeometry(.34, .16, .22, 3, .03), dark); socket.position.set(0, H / 2 + .13, -.05); g.add(socket);
    const top = new Object3D(); top.position.set(0, H / 2 + .2, -.05); g.add(top);
    const wires = CABLES.map(([, radius], k) => { const w = new Mesh(tubeGeometry(COARSE ? 36 : 64, radius, COARSE ? 6 : 8), cableMats[k]); w.frustumCulled = false; w.visible = false; scene.add(w); return w; });
    scene.add(g);
    return { g, glow, plateMat, plate, rotors, top, wires, idx: -1, last: [] };
  }
  const rigs = [...Array(6)].map(makeRig), hubs = opts.hubs;
  function dress(rig, i) {
    if (rig.idx === i) return;
    rig.idx = i; const hub = hubs[i];
    rig.glow.color.set(hub.color); rig.glow.color.offsetHSL(0, .15, .12);
    rig.plateMat.map && rig.plateMat.map.dispose();
    rig.plateMat.map = plateTexture(hub.word, hub.name); rig.plateMat.needsUpdate = true;
  }
  // the first page's plates are on, so the shaders compile as they will be drawn, before the first real render
  // (in parallel where the browser can), not mid-scroll
  rigs.forEach((rig, i) => dress(rig, i));
  let ready = false; renderer.compileAsync(scene, camera).then(() => { ready = true; }, () => { ready = true; });

  let vw = 1, vh = 1, gap = 4.6, tall = false;
  function resize() {
    vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight;
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix();
    tall = vw / vh < 1; gap = tall ? 2.95 : 4.6;   // tall screens stack the hubs, wide ones line them up
    camera.position.z = tall ? vw / vh < .7 ? 21 : 18 : 16;
  }
  resize(); onWidthResize(resize);

  let px = 0, py = 0, sx = 0, sy = 0, page = 0, pageTo = 0, hover = -1;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  const ray = new Raycaster(), ndc = new Vector2();
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    let best = null;
    rigs.forEach(rig => { if (!rig.g.visible) return; const hit = ray.intersectObjects([rig.g, rig.plate], true)[0]; if (hit && (!best || hit.distance < best.dist)) best = { rig, dist: hit.distance }; });
    return best ? best.rig.idx : -1;
  }
  canvas.addEventListener('click', e => { const i = pick(e); if (i >= 0 && opts.onPick) opts.onPick(i); });
  canvas.addEventListener('pointermove', e => { hover = pick(e); canvas.style.cursor = hover >= 0 ? 'pointer' : ''; });

  const clock = new Clock();
  const viewTop = () => Math.tan(MathUtils.degToRad(15)) * camera.position.z + 1.5;   // just above the top of the view
  let live = true;
  function loop() {
    requestAnimationFrame(loop);
    if (!live || !ready) return;
    frames.n++;
    const t = clock.getElapsedTime();
    sx += (px - sx) * .05; sy += (py - sy) * .05; page += (pageTo - page) * .12;
    const at = page * 3, first = Math.ceil(at + 1 - 2.6), last = Math.floor(at + 1 + 2.6);
    rigs.forEach(r => { r.g.visible = false; r.plate.visible = false; });
    for (let i = Math.max(0, first); i <= Math.min(hubs.length - 1, last); i++) {
      const rig = rigs[i % rigs.length]; dress(rig, i);
      const off = i - at - 1, x0 = off * gap;   // -1, 0, 1 are the three on this page
      if (Math.abs(off) > (tall ? 1.35 : 2.6)) { rig.wires.forEach(w => w.visible = false); continue; }
      rig.g.visible = true; rig.plate.visible = true; rig.wires.forEach(w => w.visible = rig.last.length > 0);
      const away = Math.max(0, Math.abs(off) - 1);
      const y = tall ? -off * gap + .55 + Math.sin(t * 1.1 + i) * .06 : .55 + Math.sin(t * 1.1 + i) * .1 + away * 1.6, x = tall ? .15 : x0;
      rig.g.position.set(x, y, -away * 1.5);
      const hov = hover === i ? 1 : 0;
      rig.g.rotation.set(.28 + sy * .25 + (tall ? off * .12 : 0) + Math.sin(t * .7 + i) * .03, (tall ? -.38 : -.5 - off * .22) + sx * .5, .06 - sx * .05);
      rig.g.scale.setScalar((tall ? .82 : .95) + hov * .05);
      rig.plate.position.set(x + .05, y - (tall ? 1.3 : 1.55), -away * 1.5 + .4);
      rig.plate.scale.setScalar(tall ? .8 : 1);
      rig.plate.material.opacity = Math.max(0, 1 - away * 1.2);
      rig.rotors.forEach((r, k) => r.rotation.z = -t * (6 + k * .7 + hov * 6));
      rig.g.updateMatrixWorld(true);
      // the cable goes up off the screen (off to the right on tall screens)
      const from = rig.top.getWorldPosition(new Vector3());
      const to = tall ? new Vector3(Math.tan(MathUtils.degToRad(15)) * camera.position.z * camera.aspect + 3, y + 1.05, -2.5) : new Vector3(x0 * .85 + .4, viewTop(), -1.5);
      const mid = tall ? new Vector3((from.x + to.x) / 2, from.y + .22 + Math.sin(t * .6 + i) * .05, -1.6) : new Vector3((from.x + to.x) / 2 + Math.sin(t * .6 + i) * .25, (from.y + to.y) / 2 + .6, -1);
      if (COARSE && (frames.n + i) % 2) continue;
      // rebuilt only when one of its three anchor points has moved more than about half a pixel
      if (!moved(rig.last, [from, mid, to])) continue;
      rig.last = [from, mid, to];
      const path = new CatmullRomCurve3([from, from.clone().add(new Vector3(.05, tall ? .22 : .6, -.3)), mid, to], false, 'catmullrom', .4);
      const n = COARSE ? 28 : 48, fr = path.computeFrenetFrames(n, false), pts = path.getSpacedPoints(n);
      CABLES.forEach(([, , along, across], k) => {
        const line = pts.map((p, j) => p.clone().addScaledVector(fr.normals[j], along).addScaledVector(fr.binormals[j], across));
        writeTube(rig.wires[k].geometry, new CatmullRomCurve3(line)); rig.wires[k].visible = true;
      });
    }
    rigs.forEach(r => { r.g.visible || r.wires.forEach(w => w.visible = false); });
    renderer.render(scene, camera);
  }
  loop();
  return { set(p) { pageTo = p; }, live(on) { live = on; }, resize };
}
