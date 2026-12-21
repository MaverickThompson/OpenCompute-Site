// What the 3D scenes share: the touch flag, a frame counter, and the GPU card's materials and fan blade.
import { DoubleSide, ExtrudeGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Shape } from 'three';

export const COARSE = typeof matchMedia == 'function' && matchMedia('(pointer: coarse)').matches;
// counts frames drawn by the hero GPU and the hub GPUs together; on touch screens their cables rebuild every other frame
export const frames = { n: 0 };
export const pixelRatio = () => Math.min(COARSE ? 1.5 : 2, devicePixelRatio || 1);

// the GPU card is 3.4 x 1.32 x 0.62
export const CARD = { w: 3.4, h: 1.32, d: .62 };
export const bodyMaterial = () => new MeshPhysicalMaterial({ color: 0x1d1e24, metalness: .55, roughness: .34, clearcoat: .7, clearcoatRoughness: .25 });
export const darkMaterial = () => new MeshStandardMaterial({ color: 0x0c0c10, metalness: .3, roughness: .6 });
export const metalMaterial = () => new MeshStandardMaterial({ color: 0xc9ccd4, metalness: 1, roughness: .32 });
export const chromeMaterial = () => new MeshStandardMaterial({ color: 0xe6e8ee, metalness: 1, roughness: .16 });
export const bladeMaterial = () => new MeshPhysicalMaterial({ color: 0x14141a, metalness: .2, roughness: .45, clearcoat: .5, side: DoubleSide });
export const cableMaterial = color => new MeshPhysicalMaterial({ color, metalness: .05, roughness: .42, clearcoat: .7, clearcoatRoughness: .35 });

export function bladeGeometry() {
  const s = new Shape();
  s.moveTo(.1, -.03);
  s.quadraticCurveTo(.32, -.12, .47, .02);
  s.quadraticCurveTo(.34, .08, .1, .06);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .004, bevelSegments: 2 });
}
