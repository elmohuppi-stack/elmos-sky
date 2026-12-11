// Mira's plants (ROADMAP phase 3, GDD 9): six species, each in three drafts for the plant mockup
// (pflanzen.html). The chosen draft of each goes into the scattering (scatter.ts). Plain shapes from a few
// primitives, one colour per part as vertex colour, smooth and soft for the toon look; on purpose no cone or
// ball trees (GDD 9). Parts that glow at night are a separate geometry (glow), drawn without light.
import {
  BufferGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, SphereGeometry, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface PlantShape {
  body: BufferGeometry;
  /** parts that glow at night (and light up in the scan pulse), drawn unlit */
  glow?: BufferGeometry;
}

export interface Draft {
  id: 'A' | 'B' | 'C';
  name: string;
  build: () => PlantShape;
}

export interface Species {
  id: string;
  name: string;
  /** where it grows (biome.ts) */
  where: string;
  /** the ground under it in the mockup: a key of the palette */
  ground: 'grass' | 'meadow' | 'dryGrass' | 'beach' | 'rock';
  drafts: Draft[];
}

/** paints a geometry in one colour (linear), for merging parts of different colours */
export function paint(g: BufferGeometry, hex: number): BufferGeometry {
  const c = new Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new Float32BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

/** one geometry from parts (all indexed, all with position, normal and colour) */
const all = (parts: BufferGeometry[]) => mergeGeometries(parts)!;

/** a flat lens: a squashed sphere */
const plate = (r: number, flat: number, hex: number, seg = 9) => paint(new SphereGeometry(r, seg, Math.max(4, Math.round(seg / 2))).scale(1, flat, 1), hex);
/** a stem from the ground up */
const stem = (r0: number, r1: number, h: number, hex: number, seg = 6) => paint(new CylinderGeometry(r1, r0, h, seg, 1, true).translate(0, h / 2, 0), hex);
/** a long flat leaf, its base at the origin, pointing along +x, tilted by `down` (radians) and turned by `yaw` */
const leaf = (len: number, wide: number, hex: number, down: number, yaw: number, at: [number, number, number] = [0, 0, 0]) =>
  paint(new SphereGeometry(0.5, 8, 4).scale(len, 0.06 * len, wide).translate(len / 2, 0, 0).rotateZ(-down).rotateY(yaw).translate(...at), hex);
/** a short tilted piece of stem from a point, for bent trunks */
const piece = (r: number, len: number, hex: number, tiltZ: number, at: [number, number, number]) =>
  paint(new CylinderGeometry(r * 0.92, r, len, 6, 1, true).translate(0, len / 2, 0).rotateZ(tiltZ).translate(...at), hex);

const BARK = 0x7a5a3c, BARK_DARK = 0x5e4632, LEAF = 0x3f8f5a, LEAF_LIGHT = 0x56a865, LEAF_DARK = 0x2f7550;
const GLOW = 0x9ff4ff;

// ---------- 1. umbrella tree: savanna and meadow ----------
const schirmA = (): PlantShape => ({
  body: all([stem(0.22, 0.12, 4.4, BARK, 5), plate(2.3, 0.38, LEAF, 8).translate(0, 4.6, 0), plate(1.4, 0.4, LEAF_LIGHT, 7).translate(0.5, 5.3, -0.3)]),
});
const schirmB = (): PlantShape => {
  const parts = [piece(0.2, 4.6, BARK, 0.08, [0, 0, 0]), plate(2.7, 0.28, LEAF, 10).translate(-0.35, 4.75, 0)];
  // a fringe of short tassels hanging from the crown's edge
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    parts.push(paint(new ConeGeometry(0.16, 0.7, 4).rotateX(Math.PI).translate(-0.35 + Math.cos(a) * 2.35, 4.35, Math.sin(a) * 2.35), i % 2 ? LEAF_LIGHT : 0x6bb36a));
  }
  return { body: all(parts) };
};
const schirmC = (): PlantShape => ({
  body: all([
    stem(0.24, 0.18, 2.2, BARK, 6),
    piece(0.15, 2.6, BARK, 0.42, [0, 2.1, 0]), piece(0.13, 2.2, BARK, -0.5, [0, 2.1, 0]),
    plate(1.8, 0.32, LEAF, 9).translate(-1.05, 4.5, 0.1), plate(1.4, 0.34, LEAF_LIGHT, 8).translate(1.0, 4.0, -0.2),
    plate(0.9, 0.4, LEAF, 7).translate(-0.2, 4.9, 0.6),
  ]),
});

// ---------- 2. forest tree: wet lowland ----------
const waldA = (): PlantShape => ({
  // tiers of flat crowns up a tall trunk
  body: all([
    stem(0.28, 0.12, 7.4, BARK_DARK, 6),
    plate(2.4, 0.22, LEAF_DARK, 10).translate(0, 3.6, 0), plate(1.85, 0.25, LEAF, 9).translate(0, 5.1, 0),
    plate(1.2, 0.3, LEAF_LIGHT, 8).translate(0, 6.4, 0), paint(new SphereGeometry(0.35, 6, 4), LEAF_LIGHT).translate(0, 7.4, 0),
  ]),
});
const waldB = (): PlantShape => {
  // a dome with hanging strands, like a willow
  const parts = [stem(0.3, 0.2, 5.4, BARK_DARK, 6), paint(new SphereGeometry(2.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), LEAF).translate(0, 5.2, 0)];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, r = 2.2 + (i % 3) * 0.15, len = 2.2 + (i % 4) * 0.45;
    parts.push(paint(new CapsuleGeometry(0.11, len, 2, 5).translate(Math.cos(a) * r, 5.3 - len / 2, Math.sin(a) * r), i % 2 ? LEAF_LIGHT : 0x4c9d5e));
  }
  return { body: all(parts) };
};
const waldC = (): PlantShape => {
  // a tree fern: a bare trunk, a crown of long arching fronds
  const parts = [stem(0.3, 0.24, 4.8, 0x6b5238, 7), paint(new SphereGeometry(0.34, 6, 4), BARK_DARK).translate(0, 4.85, 0)];
  for (let i = 0; i < 8; i++) parts.push(leaf(3.3, 0.85, i % 2 ? LEAF : LEAF_LIGHT, 0.05 + (i % 3) * 0.18, (i / 8) * Math.PI * 2, [0, 4.85, 0]));
  return { body: all(parts) };
};

// ---------- 3. bush: meadow ----------
const buschA = (): PlantShape => ({
  body: all([
    paint(new SphereGeometry(0.75, 7, 5), 0x4c9150).translate(0, 0.45, 0), paint(new SphereGeometry(0.55, 7, 5), 0x5aa25a).translate(0.6, 0.35, 0.2),
    paint(new SphereGeometry(0.5, 7, 5), 0x447f47).translate(-0.45, 0.3, -0.35),
  ]),
});
const buschB = (): PlantShape => {
  // a low cushion with small flowers
  const parts: BufferGeometry[] = [];
  const lumps: [number, number, number, number][] = [[0, 0, 0, 0.9], [0.8, 0, 0.3, 0.65], [-0.7, 0, -0.2, 0.7], [0.2, 0, -0.75, 0.6], [-0.3, 0, 0.7, 0.55]];
  lumps.forEach(([x, , z, r], i) => parts.push(paint(new SphereGeometry(r, 8, 5).scale(1, 0.5, 1), i % 2 ? 0x5aa25a : 0x4c9150).translate(x, r * 0.3, z)));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.3 + (i % 3) * 0.3;
    parts.push(paint(new SphereGeometry(0.09, 5, 3), i % 3 ? 0xf28cb8 : 0xfff2a8).translate(Math.cos(a) * r, 0.42 + (i % 2) * 0.05, Math.sin(a) * r));
  }
  return { body: all(parts) };
};
const buschC = (): PlantShape => {
  // a fan of broad paddle leaves from one root
  const parts: BufferGeometry[] = [paint(new SphereGeometry(0.25, 6, 4), 0x3f7a44).translate(0, 0.1, 0)];
  for (let i = 0; i < 9; i++) parts.push(leaf(1.3 + (i % 3) * 0.2, 0.5, i % 2 ? 0x5aa25a : 0x468f4d, -0.9 + (i % 3) * 0.2, (i / 9) * Math.PI * 2, [0, 0.1, 0]));
  return { body: all(parts) };
};

// ---------- 4. shore: beach ----------
const kuesteA = (): PlantShape => {
  // a feather palm: a bent trunk of rings, drooping leaves
  const parts: BufferGeometry[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < 7; i++) {
    const tilt = 0.06 + i * 0.045, len = 0.85;
    // each ring a little longer than its step, so the bend shows no gaps
    parts.push(piece(0.2 - i * 0.012, len * 1.12, i % 2 ? 0x9b7b55 : 0x8a6c4a, tilt, [x, y, 0]));
    x -= Math.sin(tilt) * len;
    y += Math.cos(tilt) * len;
  }
  for (let i = 0; i < 7; i++) parts.push(leaf(2.6, 0.55, i % 2 ? LEAF_LIGHT : 0x4f9d5a, 0.35 + (i % 2) * 0.25, (i / 7) * Math.PI * 2, [x, y, 0]));
  parts.push(paint(new SphereGeometry(0.17, 6, 4), 0xc98b3a).translate(x + 0.2, y - 0.25, 0.1), paint(new SphereGeometry(0.16, 6, 4), 0xb87a30).translate(x - 0.1, y - 0.28, -0.2));
  return { body: all(parts) };
};
const kuesteB = (): PlantShape => {
  // reed tubes with round caps, in sea greens
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.2, r = 0.15 + (i % 4) * 0.12, h = 1.2 + ((i * 7) % 5) * 0.35, tilt = (i % 3 - 1) * 0.12;
    const hex = [0x4fa88e, 0x5fbf9a, 0x3f8f7a][i % 3];
    parts.push(paint(new CylinderGeometry(0.06, 0.07, h, 5, 1, true).translate(0, h / 2, 0).rotateZ(tilt).translate(Math.cos(a) * r, 0, Math.sin(a) * r), hex));
    parts.push(paint(new CapsuleGeometry(0.1, 0.25, 2, 5), 0x8a6c4a).translate(Math.cos(a) * r - Math.sin(tilt) * h, h, Math.sin(a) * r));
  }
  return { body: all(parts) };
};
const kuesteC = (): PlantShape => {
  // a creeper on the sand: fleshy lobes in red and green, yellow flowers
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.2, r = 0.5 + (i % 3) * 0.25;
    parts.push(paint(new SphereGeometry(0.5, 8, 4).scale(1.1, 0.28, 0.42).rotateY(-a), i % 2 ? 0x7fae4e : 0xb4584a).translate(Math.cos(a) * r, 0.1, Math.sin(a) * r));
  }
  for (let i = 0; i < 5; i++) parts.push(paint(new SphereGeometry(0.1, 6, 3), 0xffd24a).translate(Math.cos(i * 1.3) * 0.7, 0.22, Math.sin(i * 1.3) * 0.7));
  return { body: all(parts) };
};

// ---------- 5. night glow: forest edge and meadow; lights up at night and in the scan pulse ----------
const leuchtA = (): PlantShape => {
  // glowing bulbs on stalks
  const body: BufferGeometry[] = [], glow: BufferGeometry[] = [];
  const stalks: [number, number, number][] = [[0, 0, 1.6], [0.35, 0.2, 1.1], [-0.3, -0.25, 0.85]];
  for (const [x, z, h] of stalks) {
    body.push(paint(new CylinderGeometry(0.035, 0.05, h, 5, 1, true).translate(x, h / 2, z), 0x3f7a5a));
    glow.push(paint(new SphereGeometry(0.15, 8, 6).scale(1, 1.3, 1), GLOW).translate(x, h + 0.12, z));
  }
  for (let i = 0; i < 5; i++) body.push(leaf(0.6, 0.22, 0x4c9d6e, -0.5, (i / 5) * Math.PI * 2, [0, 0.05, 0]));
  return { body: all(body), glow: all(glow) };
};
const leuchtB = (): PlantShape => {
  // a bent stalk with a hanging lantern
  const body = [piece(0.05, 1.5, 0x3f7a5a, 0.1, [0, 0, 0]), piece(0.04, 0.7, 0x3f7a5a, -1.3, [-0.15, 1.48, 0]), paint(new ConeGeometry(0.17, 0.15, 7), 0x2f6a4a).translate(0.48, 1.55, 0)];
  for (let i = 0; i < 4; i++) body.push(leaf(0.5, 0.2, 0x4c9d6e, -0.4, (i / 4) * Math.PI * 2 + 0.4, [0, 0.05, 0]));
  return { body: all(body), glow: paint(new SphereGeometry(0.16, 8, 6).scale(1, 1.35, 1), 0xfff0a0).translate(0.48, 1.3, 0) };
};
const leuchtC = (): PlantShape => {
  // a ring of mushrooms whose caps glow underneath
  const body: BufferGeometry[] = [], glow: BufferGeometry[] = [];
  const caps: [number, number, number, number][] = [[0, 0, 0.75, 0.32], [0.45, 0.25, 0.5, 0.24], [-0.4, 0.3, 0.42, 0.2], [0.1, -0.45, 0.35, 0.17]];
  for (const [x, z, h, r] of caps) {
    body.push(paint(new CylinderGeometry(r * 0.25, r * 0.3, h, 6, 1, true).translate(x, h / 2, z), 0xe8e0d0));
    body.push(paint(new SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1), 0x6c5a9e).translate(x, h, z));
    glow.push(paint(new TorusGeometry(r * 0.7, r * 0.12, 4, 12).rotateX(Math.PI / 2), 0xb8a0ff).translate(x, h - 0.01, z));
  }
  return { body: all(body), glow: all(glow) };
};

// ---------- 6. grass and flowers: everywhere ----------
const grasA = (): PlantShape => {
  const blades: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    blades.push(paint(new ConeGeometry(0.05, 0.7 + (i % 3) * 0.2, 3).translate(0, 0.35, 0).rotateZ(0.25 * Math.cos(a)).rotateX(0.25 * Math.sin(a)).translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), i % 2 ? 0x9fd36a : 0x86c25a));
  }
  return { body: all(blades) };
};
const grasB = (): PlantShape => {
  const parts = [grasA().body];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1, h = 0.8 + i * 0.15;
    parts.push(paint(new CylinderGeometry(0.015, 0.02, h, 4, 1, true).translate(Math.cos(a) * 0.15, h / 2, Math.sin(a) * 0.15), 0x6fae4a));
    parts.push(paint(new SphereGeometry(0.08, 6, 4).scale(1, 0.6, 1), i === 1 ? 0xffffff : 0xffd24a).translate(Math.cos(a) * 0.15, h, Math.sin(a) * 0.15));
  }
  return { body: all(parts) };
};
const grasC = (): PlantShape => {
  // feather grass: tall stems with soft plumes, savanna beige
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, h = 0.9 + (i % 3) * 0.25, tilt = 0.2 + (i % 2) * 0.1;
    const x = Math.cos(a) * 0.1, z = Math.sin(a) * 0.1;
    parts.push(paint(new CylinderGeometry(0.012, 0.02, h, 3, 1, true).translate(0, h / 2, 0).rotateZ(tilt * Math.cos(a)).rotateX(-tilt * Math.sin(a)).translate(x, 0, z), 0xb0a860));
    parts.push(paint(new SphereGeometry(0.07, 5, 4).scale(1, 3.2, 1).translate(0, h + 0.15, 0).rotateZ(tilt * Math.cos(a)).rotateX(-tilt * Math.sin(a)).translate(x, 0, z), 0xe8dca8));
  }
  return { body: all(parts) };
};

export const MIRA_PLANTS: Species[] = [
  { id: 'schirm', name: 'Schirmbaum', where: 'Savanne, Wiese', ground: 'dryGrass', drafts: [
    { id: 'A', name: 'Zwei Schirme (heute)', build: schirmA }, { id: 'B', name: 'Schirm mit Fransen', build: schirmB }, { id: 'C', name: 'Gabelschirm', build: schirmC },
  ] },
  { id: 'wald', name: 'Waldbaum', where: 'Wald (feucht)', ground: 'meadow', drafts: [
    { id: 'A', name: 'Stufenbaum', build: waldA }, { id: 'B', name: 'Hängebaum', build: waldB }, { id: 'C', name: 'Wedelbaum', build: waldC },
  ] },
  { id: 'busch', name: 'Busch', where: 'Wiese, Wald', ground: 'grass', drafts: [
    { id: 'A', name: 'Kugelbusch (heute)', build: buschA }, { id: 'B', name: 'Polster mit Blüten', build: buschB }, { id: 'C', name: 'Fächerbusch', build: buschC },
  ] },
  { id: 'kueste', name: 'Küstenpflanze', where: 'Strand', ground: 'beach', drafts: [
    { id: 'A', name: 'Federpalme', build: kuesteA }, { id: 'B', name: 'Röhrenschilf', build: kuesteB }, { id: 'C', name: 'Strandkriecher', build: kuesteC },
  ] },
  { id: 'leucht', name: 'Leuchtpflanze', where: 'Waldrand, nachts', ground: 'meadow', drafts: [
    { id: 'A', name: 'Leuchtkolben', build: leuchtA }, { id: 'B', name: 'Laternenblume', build: leuchtB }, { id: 'C', name: 'Glimmpilze', build: leuchtC },
  ] },
  { id: 'gras', name: 'Gras', where: 'überall', ground: 'grass', drafts: [
    { id: 'A', name: 'Grasbüschel (heute)', build: grasA }, { id: 'B', name: 'Büschel mit Blüten', build: grasB }, { id: 'C', name: 'Federgras', build: grasC },
  ] },
];

/** the drafts chosen for the game (plant mockup, 11.12.2026: series A) */
export const MIRA_CHOICE: Record<string, Draft['id']> = { schirm: 'A', wald: 'A', busch: 'A', kueste: 'A', leucht: 'A', gras: 'A' };

/** the chosen shape of a species */
export function chosenShape(species: string): PlantShape {
  const sp = MIRA_PLANTS.find((s) => s.id === species)!;
  return sp.drafts.find((d) => d.id === MIRA_CHOICE[species])!.build();
}
