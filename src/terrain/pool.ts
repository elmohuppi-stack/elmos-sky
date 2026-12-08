// A few workers that build terrain chunks (terrain.worker.ts), after Oliversum (src/world/terrainPool.ts).
// The nearest chunk is built first; a chunk no longer wanted when its turn comes is skipped.
import type { PlanetData, SiteData } from '../data/types';
import type { ChunkArrays, ChunkSpec } from './chunkData';
import type { TerrainJob } from './terrain.worker';

/** how a terrain asks for its chunks: resolves with null when the chunk was dropped or failed */
export interface ChunkSource {
  request(spec: ChunkSpec, prio: () => number, alive: () => boolean): Promise<ChunkArrays | null>;
  /** the body is gone: forget it in the workers */
  dispose(): void;
}

interface Wait {
  key: string;
  spec: ChunkSpec;
  prio: () => number;
  alive: () => boolean;
  done: (a: ChunkArrays | null) => void;
}

interface W {
  w: Worker;
  /** the bodies it knows */
  keys: Set<string>;
  busy: boolean;
}

let workers: W[] | null = null;
const waiting: Wait[] = [];
const running = new Map<number, (a: ChunkArrays | null) => void>();
const bodyOf = new Map<string, { planet: PlanetData; sites: SiteData[] }>();
let nextId = 1;

/** half the cores, at least two, at most four: a chunk takes a few ms, more workers would only fight the main thread */
export const workerCount = () => Math.max(2, Math.min(4, Math.floor((navigator.hardwareConcurrency || 4) / 2)));

function pool(): W[] {
  if (workers) return workers;
  workers = [];
  for (let i = 0; i < workerCount(); i++) {
    const x: W = { w: new Worker(new URL('./terrain.worker.ts', import.meta.url), { type: 'module' }), keys: new Set(), busy: false };
    x.w.onmessage = (e: MessageEvent<{ id: number; a: ChunkArrays | null }>) => {
      running.get(e.data.id)?.(e.data.a);
      running.delete(e.data.id);
      x.busy = false;
      pump();
    };
    workers.push(x);
  }
  return workers;
}

function pump() {
  for (const x of pool()) {
    if (x.busy) continue;
    // the most wanted chunk that is still wanted
    let best = -1, bestPrio = Infinity;
    for (let i = 0; i < waiting.length; i++) {
      if (!waiting[i].alive()) {
        waiting[i].done(null);
        waiting.splice(i--, 1);
        continue;
      }
      const p = waiting[i].prio();
      if (p < bestPrio) {
        best = i;
        bestPrio = p;
      }
    }
    if (best < 0) return;
    const j = waiting.splice(best, 1)[0], id = nextId++;
    if (!x.keys.has(j.key)) {
      const b = bodyOf.get(j.key)!;
      x.w.postMessage({ op: 'body', key: j.key, planet: b.planet, sites: b.sites } satisfies TerrainJob);
      x.keys.add(j.key);
    }
    running.set(id, j.done);
    x.busy = true;
    x.w.postMessage({ op: 'chunk', id, key: j.key, spec: j.spec } satisfies TerrainJob);
  }
}

/** where the chunks of this planet come from; prio is asked again whenever a worker is free */
export function workerSource(planet: PlanetData, sites: SiteData[]): ChunkSource {
  const key = `${nextId++}:${planet.id}`;
  bodyOf.set(key, { planet, sites });
  return {
    request: (spec, prio, alive) => new Promise((done) => {
      waiting.push({ key, spec, prio, alive, done });
      pump();
    }),
    dispose() {
      bodyOf.delete(key);
      for (const x of workers ?? []) {
        if (x.keys.delete(key)) x.w.postMessage({ op: 'drop', key } satisfies TerrainJob);
      }
    },
  };
}
