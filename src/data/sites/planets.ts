import type { SiteData } from '../types';

/** start places on the other bodies: two flat places each, a low one and a high one, 13.12.2026 (a scan of the
 * natural ground for flat land above the sea, 20 m and 50 m rings). Names are placeholders. */
export const PLANET_SITES: Record<string, SiteData[]> = {
  pip: [
    { id: 'pip-tiefland', name: 'Tiefland', body: 'pip', kind: 'spawn', dir: { x: -0.7780618338099896, y: -0.21082188026775672, z: -0.5917549472278231 }, flatRadius: 20, blend: 30 },
    { id: 'pip-hochland', name: 'Hochland', body: 'pip', kind: 'spawn', dir: { x: -0.42758623140792285, y: -0.5903220458060656, z: -0.6846093024095654 }, flatRadius: 20, blend: 30 },
  ],
  dorn: [
    { id: 'dorn-tiefland', name: 'Tiefland', body: 'dorn', kind: 'spawn', dir: { x: 0.581480613160363, y: 0.754080059332125, z: -0.30535808591931396 }, flatRadius: 20, blend: 30 },
    { id: 'dorn-hochland', name: 'Hochland', body: 'dorn', kind: 'spawn', dir: { x: 0.585068946799639, y: -0.568795217515983, z: -0.5780712136248498 }, flatRadius: 20, blend: 30 },
  ],
  esse: [
    { id: 'esse-tiefland', name: 'Tiefland', body: 'esse', kind: 'spawn', dir: { x: 0.36624167542206515, y: 0.14371102870417538, z: 0.9193553042283631 }, flatRadius: 20, blend: 30 },
    { id: 'esse-hochland', name: 'Hochland', body: 'esse', kind: 'spawn', dir: { x: 0.5083154003945438, y: -0.3807075710926065, z: 0.7724488326319761 }, flatRadius: 20, blend: 30 },
  ],
  glas: [
    { id: 'glas-tiefland', name: 'Tiefland', body: 'glas', kind: 'spawn', dir: { x: 0.9119345430876548, y: 0.06289517444100028, z: -0.4054868507800795 }, flatRadius: 20, blend: 30 },
    { id: 'glas-hochland', name: 'Hochland', body: 'glas', kind: 'spawn', dir: { x: 0.5578521795741155, y: -0.3627948552689947, z: -0.7464454693644793 }, flatRadius: 20, blend: 30 },
  ],
};
