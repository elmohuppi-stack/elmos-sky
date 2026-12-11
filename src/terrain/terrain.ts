// Terrain mesh of a body with level of detail, taken from Oliversum (src/world/terrain.ts). Each of the six
// cube-sphere faces is a quadtree of chunks with 32 × 32 cells. Near the camera chunks split down to about
// 1 m between vertices, far away a whole face is one chunk. Heights come from the same function the
// collision uses. Cracks between levels are hidden by skirts hanging down under every edge.
// Geomorphing (after Oliversum, src/world/terrain.ts, there since 0.6.10): a new chunk starts in the shape of
// its parent and slides into its own shape as the camera comes closer, so splitting and merging do not pop.
// Only the look slides; the collision always uses the exact heights, and right around the player the chunks
// have fully arrived in their own shape (the slide starts beyond 0.6 × the parent's split distance).
// Chunk geometry is stored relative to the chunk centre, never relative to the planet centre.
// The chunk data comes from web workers (pool.ts); the main thread only turns finished arrays into meshes,
// at most budgetMs per frame. Without a source (tests, ?terrain=main) it builds them itself as before.
import { BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3, type Material } from 'three';
import { chunkData, chunkIndices, dirAt, FACES, N, type ChunkArrays, type ChunkSpec, type TerrainSource } from './chunkData';
import type { ChunkSource } from './pool';

export type { RGB, TerrainSource } from './chunkData';

/** a chunk splits when the camera is closer than SPLIT × its edge length, and merges again beyond MERGE × */
const SPLIT = 2.0;
const MERGE = 2.3;

/** the morph in the vertex shader: mk is 1 where the parent would split (the chunk looks like its parent),
 * 0 from 0.6 × that distance inwards (its own shape) */
const VERT_HEAD = `
attribute vec3 morph;
attribute vec3 cnor;
attribute vec3 ccol;
attribute vec4 mpar;
uniform float uMorphOn;
`;
const VERT_MORPH = `
float mDist = length((modelViewMatrix * vec4(mpar.xyz, 1.0)).xyz);
float mk = mpar.w > 0.0 ? smoothstep(0.6 * mpar.w, mpar.w, mDist) * uMorphOn : 0.0;
objectNormal = normalize(mix(objectNormal, cnor, mk));
`;
const VERT_BODY = `
transformed += morph * mk;
#ifdef USE_COLOR
vColor.rgb = mix(vColor.rgb, ccol, mk);
#endif
`;

/** the scan pulse (systems/scanner.ts) as a bright band where the ground meets a sphere around its origin,
 * with a faint glow inside; in view space, so the shader needs no planet-sized numbers */
const FRAG_HEAD = `
uniform vec3 uScanCenter;
uniform float uScanRadius;
uniform float uScanOn;
`;
const FRAG_SCAN = `
if (uScanOn > 0.0) {
  float sd = length(-vViewPosition - uScanCenter);
  float band = 1.0 - smoothstep(0.0, 1.4, abs(sd - uScanRadius));
  // inside the ring a faint glow that trails it
  float inner = step(sd, uScanRadius) * (0.03 + 0.12 * smoothstep(uScanRadius - 14.0, uScanRadius, sd));
  gl_FragColor.rgb += vec3(0.45, 0.95, 1.0) * (band * 0.85 + inner) * uScanOn;
}
`;

interface Chunk {
  face: number;
  level: number;
  /** corner and size in face coordinates */
  u: number;
  v: number;
  size: number;
  /** centre on the ground, planet frame */
  center: Vector3;
  /** edge length, metres */
  edge: number;
  /** the parent's centre (null for the roots) and the distance at which the parent splits: the morph range */
  parentCenter: Vector3 | null;
  morphAt: number;
  mesh: Mesh | null;
  children: Chunk[] | null;
  /** asked from a worker, answer not there yet */
  pending: boolean;
  /** disposed: an answer arriving late is thrown away */
  dead: boolean;
}

export class Terrain {
  readonly group = new Group();
  readonly maxLevel: number;
  private roots: Chunk[];
  private queue = new Set<Chunk>();
  /** answers from the workers, waiting to become meshes */
  private arrived: { c: Chunk; a: ChunkArrays }[] = [];
  private pending = 0;
  private idle: (() => void)[] = [];
  private cam = new Vector3();
  private morphOn = { value: 1 };
  /** the scan ring: centre in view space, radius (m) and strength (0 off); set every frame from outside */
  readonly scan = { center: { value: new Vector3() }, radius: { value: 0 }, on: { value: 0 } };

  /** geomorphing on or off (debug panel, to compare) */
  get morphing() {
    return this.morphOn.value > 0;
  }
  set morphing(on: boolean) {
    this.morphOn.value = on ? 1 : 0;
  }

  /**
   * by default splits down to about 1 m between vertices (level 8 on Mira with 5 km radius). With a source
   * the chunks are built in workers, without one on the main thread.
   */
  constructor(private src: TerrainSource, private mat: Material, private source: ChunkSource | null = null, maxLevel?: number) {
    this.maxLevel = maxLevel ?? Math.max(2, Math.round(Math.log2((src.radius * Math.PI) / 2 / N)));
    this.roots = FACES.map((_, f) => this.chunk(f, 0, -1, -1, 2, null));
    // the material's own additions (the look, render/look.ts) first
    const before = mat.onBeforeCompile.bind(mat);
    const beforeKey = mat.customProgramCacheKey();
    mat.onBeforeCompile = (sh, r) => {
      before(sh, r);
      sh.uniforms.uMorphOn = this.morphOn;
      sh.uniforms.uScanCenter = this.scan.center;
      sh.uniforms.uScanRadius = this.scan.radius;
      sh.uniforms.uScanOn = this.scan.on;
      sh.fragmentShader = FRAG_HEAD + sh.fragmentShader.replace('#include <tonemapping_fragment>', FRAG_SCAN + '#include <tonemapping_fragment>');
      sh.vertexShader = VERT_HEAD + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + VERT_MORPH)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    };
    mat.customProgramCacheKey = () => beforeKey + '|terrain-morph';
  }

  /** whether the chunks come from workers */
  get inWorkers() {
    return !!this.source;
  }

  /** number of chunks with a mesh, visible ones, the finest level drawn and the queue; for the debug panel */
  stats() {
    let meshes = 0, finest = 0, visible = 0;
    const walk = (c: Chunk) => {
      if (c.mesh) {
        meshes++;
        if (c.mesh.visible) {
          visible++;
          finest = Math.max(finest, c.level);
        }
      }
      c.children?.forEach(walk);
    };
    this.roots.forEach(walk);
    return { meshes, visible, finest, queued: this.queue.size + this.pending + this.arrived.length };
  }

  /** call every frame with the camera position in the planet frame; builds chunks for at most budgetMs */
  update(cam: Vector3, budgetMs = 4) {
    this.cam.copy(cam);
    for (const r of this.roots) this.resolve(r);
    this.build(budgetMs);
  }

  /** builds everything needed around cam, for the start; without workers it is done when this returns */
  async prebuild(cam: Vector3) {
    this.cam.copy(cam);
    for (let i = 0; i < 40; i++) {
      for (const r of this.roots) this.resolve(r);
      if (!this.queue.size && !this.pending && !this.arrived.length) break;
      this.build(Infinity);
      if (this.pending) await new Promise<void>((done) => this.idle.push(done));
    }
  }

  dispose() {
    for (const r of this.roots) this.disposeChunk(r);
    this.queue.clear();
    this.arrived.length = 0;
    this.source?.dispose();
    for (const done of this.idle.splice(0)) done();
  }

  private chunk(face: number, level: number, u: number, v: number, size: number, parent: Chunk | null): Chunk {
    const d = dirAt(face, u + size / 2, v + size / 2, new Vector3());
    const r = this.src.radius + this.src.height(d);
    return {
      face, level, u, v, size,
      center: d.multiplyScalar(r),
      edge: (this.src.radius * Math.PI) / 2 / 2 ** level,
      parentCenter: parent ? parent.center : null,
      morphAt: parent ? parent.edge * SPLIT : 0,
      mesh: null,
      children: null,
      pending: false,
      dead: false,
    };
  }

  /** decides what to draw; returns whether the chunk's area is covered by visible meshes */
  private resolve(c: Chunk): boolean {
    const dist = c.center.distanceTo(this.cam);
    const split = c.level < this.maxLevel && dist < c.edge * (c.children ? MERGE : SPLIT);
    if (split) {
      if (!c.children) {
        const h = c.size / 2;
        c.children = [
          this.chunk(c.face, c.level + 1, c.u, c.v, h, c), this.chunk(c.face, c.level + 1, c.u + h, c.v, h, c),
          this.chunk(c.face, c.level + 1, c.u, c.v + h, h, c), this.chunk(c.face, c.level + 1, c.u + h, c.v + h, h, c),
        ];
      }
      let all = true;
      for (const ch of c.children) if (!this.resolve(ch)) all = false;
      if (all) {
        if (c.mesh) c.mesh.visible = false;
        return true;
      }
      // children not ready yet: draw this chunk meanwhile
      this.hideBelow(c);
      if (c.mesh) {
        c.mesh.visible = true;
        return true;
      }
      this.queue.add(c);
      return false;
    }
    if (c.children) {
      // merge once this chunk has its own mesh; until then the children keep drawing
      if (!c.mesh) {
        this.queue.add(c);
        return this.covered(c);
      }
      for (const ch of c.children) this.disposeChunk(ch);
      c.children = null;
    }
    if (c.mesh) {
      c.mesh.visible = true;
      return true;
    }
    this.queue.add(c);
    return false;
  }

  private covered(c: Chunk): boolean {
    if (c.mesh?.visible) return true;
    return !!c.children && c.children.every((ch) => this.covered(ch));
  }

  private hideBelow(c: Chunk) {
    for (const ch of c.children ?? []) {
      if (ch.mesh) ch.mesh.visible = false;
      this.hideBelow(ch);
    }
  }

  private disposeChunk(c: Chunk) {
    for (const ch of c.children ?? []) this.disposeChunk(ch);
    c.dead = true;
    c.children = null;
    this.queue.delete(c);
    if (c.mesh) {
      this.group.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.mesh = null;
    }
  }

  private build(budgetMs: number) {
    const t0 = performance.now();
    const near = (a: { center: Vector3 }, b: { center: Vector3 }) => a.center.distanceToSquared(this.cam) - b.center.distanceToSquared(this.cam);
    if (this.source) {
      // finished arrays first, nearest first, within the budget; then ask the workers for all the rest
      if (this.arrived.length) {
        this.arrived.sort((x, y) => near(x.c, y.c));
        while (this.arrived.length) {
          const { c, a } = this.arrived.shift()!;
          if (!c.dead && !c.mesh) this.make(c, a);
          if (performance.now() - t0 > budgetMs) break;
        }
      }
      for (const c of this.queue) {
        this.queue.delete(c);
        if (!c.mesh && !c.pending) this.request(c);
      }
      return;
    }
    if (!this.queue.size) return;
    const list = [...this.queue].sort(near);
    for (const c of list) {
      this.queue.delete(c);
      if (!c.mesh) this.make(c, chunkData(this.src, this.spec(c)));
      if (performance.now() - t0 > budgetMs) break;
    }
  }

  private spec(c: Chunk): ChunkSpec {
    const pc = c.parentCenter;
    return {
      face: c.face, u: c.u, v: c.v, size: c.size, center: [c.center.x, c.center.y, c.center.z], edge: c.edge,
      parentCenter: pc ? [pc.x, pc.y, pc.z] : null, morphAt: c.morphAt,
    };
  }

  private request(c: Chunk) {
    c.pending = true;
    this.pending++;
    this.source!.request(this.spec(c), () => c.center.distanceToSquared(this.cam), () => !c.dead && !c.mesh).then((a) => {
      c.pending = false;
      this.pending--;
      if (a && !c.dead) this.arrived.push({ c, a });
      if (!this.pending) for (const done of this.idle.splice(0)) done();
    });
  }

  private make(c: Chunk, a: ChunkArrays) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(a.pos, 3));
    geo.setAttribute('normal', new BufferAttribute(a.nor, 3));
    geo.setAttribute('color', new BufferAttribute(a.col, 3));
    geo.setAttribute('morph', new BufferAttribute(a.morph, 3));
    geo.setAttribute('cnor', new BufferAttribute(a.cnor, 3));
    geo.setAttribute('ccol', new BufferAttribute(a.ccol, 3));
    geo.setAttribute('mpar', new BufferAttribute(a.mpar, 4));
    geo.setIndex(new BufferAttribute(chunkIndices(), 1));
    // (sliding towards the parent's shape moves a vertex at most err)
    geo.boundingSphere = new Sphere(new Vector3(), a.radius + a.err);
    const m = new Mesh(geo, this.mat);
    m.position.copy(c.center);
    m.receiveShadow = true;
    m.castShadow = true;
    m.visible = false;
    c.mesh = m;
    this.group.add(m);
  }
}
