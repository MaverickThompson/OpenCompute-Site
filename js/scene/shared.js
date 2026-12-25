// What the 3D scenes share: the touch flag, a frame counter, and the GPU card's materials and fan blade.
import { DoubleSide, DynamicDrawUsage, ExtrudeGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Shape, TubeGeometry, Vector3 } from 'three';

export const COARSE = typeof matchMedia == 'function' && matchMedia('(pointer: coarse)').matches;
// counts frames drawn by the hero GPU and the hub GPUs together; on touch screens their cables rebuild every other frame
export const frames = { n: 0 };
export const pixelRatio = () => Math.min(COARSE ? 1.25 : 2, devicePixelRatio || 1);

// the GPU card is 3.4 x 1.32 x 0.62
export const CARD = { w: 3.4, h: 1.32, d: .62 };
export const bodyMaterial = () => new MeshPhysicalMaterial({ color: 0x1d1e24, metalness: .55, roughness: .34, clearcoat: .7, clearcoatRoughness: .25 });
export const darkMaterial = () => new MeshStandardMaterial({ color: 0x0c0c10, metalness: .3, roughness: .6 });
export const metalMaterial = () => new MeshStandardMaterial({ color: 0xc9ccd4, metalness: 1, roughness: .32 });
export const chromeMaterial = () => new MeshStandardMaterial({ color: 0xe6e8ee, metalness: 1, roughness: .16 });
export const bladeMaterial = () => new MeshPhysicalMaterial({ color: 0x14141a, metalness: .2, roughness: .45, clearcoat: .5, side: DoubleSide });
export const cableMaterial = color => new MeshPhysicalMaterial({ color, metalness: .05, roughness: .42, clearcoat: .7, clearcoatRoughness: .35 });

// A cable's tube, made once and then rewritten in place (writeTube), so a moving cable costs no new GPU buffers.
// Its mesh needs frustumCulled = false: the bounding sphere isn't kept up to date.
export function tubeGeometry(tubularSegments, radius, radialSegments) {
  const g = new TubeGeometry(undefined, tubularSegments, radius, radialSegments, false);
  g.attributes.position.setUsage(DynamicDrawUsage); g.attributes.normal.setUsage(DynamicDrawUsage);
  return g;
}
// the same vertices and normals as new TubeGeometry(curve, ...) with g's own sizes (three.js r170's generateSegment)
const P = new Vector3(), Nm = new Vector3();
export function writeTube(g, curve) {
  const { tubularSegments: n, radius, radialSegments: r } = g.parameters;
  const fr = curve.computeFrenetFrames(n, false), pos = g.attributes.position.array, nor = g.attributes.normal.array;
  for (let i = 0, o = 0; i <= n; i++) {
    curve.getPointAt(i / n, P); const N = fr.normals[i], B = fr.binormals[i];
    for (let j = 0; j <= r; j++, o += 3) {
      const v = j / r * Math.PI * 2, sin = Math.sin(v), cos = -Math.cos(v);
      Nm.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
      nor[o] = Nm.x; nor[o + 1] = Nm.y; nor[o + 2] = Nm.z;
      pos[o] = P.x + radius * Nm.x; pos[o + 1] = P.y + radius * Nm.y; pos[o + 2] = P.z + radius * Nm.z;
    }
  }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
}
// how far a cable's anchor points may drift before it is rebuilt: about half a pixel in both scenes
export const CABLE_EPS = .003;
export const moved = (last, pts) => !last.length || pts.some((p, i) => p.distanceTo(last[i]) > CABLE_EPS);

export function bladeGeometry() {
  const s = new Shape();
  s.moveTo(.1, -.03);
  s.quadraticCurveTo(.32, -.12, .47, .02);
  s.quadraticCurveTo(.34, .08, .1, .06);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .004, bevelSegments: 2 });
}
