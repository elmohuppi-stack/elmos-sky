// Worker for terrain chunks: rebuilds a body's ground and colours once from its data, the same way the
// main thread does (gen/height.ts, render/palette.ts), then works out chunk after chunk (chunkData.ts)
// and hands the arrays back without copying.
import type { PlanetData, SiteData } from '../data/types';
import { makeGround } from '../gen/height';
import { groundColor } from '../render/palette';
import { chunkData, transferOf, type ChunkSpec, type TerrainSource } from './chunkData';

export type TerrainJob =
  | { op: 'body'; key: string; planet: PlanetData; sites: SiteData[] }
  | { op: 'drop'; key: string }
  | { op: 'chunk'; id: number; key: string; spec: ChunkSpec };

const bodies = new Map<string, TerrainSource>();

self.onmessage = (e: MessageEvent<TerrainJob>) => {
  const j = e.data;
  if (j.op === 'body') {
    const g = makeGround(j.planet, j.sites);
    bodies.set(j.key, { radius: j.planet.radius, height: g.height, color: groundColor(j.planet) });
    return;
  }
  if (j.op === 'drop') {
    bodies.delete(j.key);
    return;
  }
  let a = null;
  try {
    a = chunkData(bodies.get(j.key)!, j.spec);
  } catch (err) {
    console.warn('Kachel', err);
  }
  (self as unknown as Worker).postMessage({ id: j.id, a }, a ? transferOf(a) : []);
};
