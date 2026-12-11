// The soft toon look (VISION: weich-stilisiert): stepped lighting and colours from a palette, not from
// textures. Built on MeshToonMaterial; the steps, the rim light and the colour grade come from render/look.ts.
import { MeshToonMaterial, type MeshToonMaterialParameters } from 'three';
import { toonLook } from './look';

/** rim: light at the edges (off for the ground, whose far parts would glow) */
export function toon(params: MeshToonMaterialParameters = {}, { rim = true } = {}): MeshToonMaterial {
  const m = new MeshToonMaterial(params);
  m.onBeforeCompile = (sh) => toonLook(sh, rim);
  m.customProgramCacheKey = () => (rim ? 'look' : 'look-ground');
  return m;
}
