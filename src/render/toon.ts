// The soft toon look (VISION: weich-stilisiert): stepped lighting through a small gradient map and colours
// from a palette, not from textures. Built-in MeshToonMaterial for now, no own shaders yet, so a later
// switch to WebGPURenderer stays cheap (OPEN_QUESTIONS, no. 5).
import { DataTexture, MeshToonMaterial, NearestFilter, RedFormat, type MeshToonMaterialParameters } from 'three';

let gradient: DataTexture | null = null;

/** three light steps: shadow side, half light, full light */
export function toonGradient(): DataTexture {
  if (gradient) return gradient;
  const steps = new Uint8Array([90, 175, 255]);
  gradient = new DataTexture(steps, steps.length, 1, RedFormat);
  gradient.minFilter = NearestFilter;
  gradient.magFilter = NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

export function toon(params: MeshToonMaterialParameters = {}): MeshToonMaterial {
  return new MeshToonMaterial({ gradientMap: toonGradient(), ...params });
}
