import type { SiteData } from '../types';

/** hand-placed sites on Mira. Directions come from a search for flat land near the mountains, 7.12.2026. */
export const MIRA_SITES: SiteData[] = [
  {
    // the crash site: flat lowland, the sea about 400 m to the north-west, a mountain chain 600 m south
    id: 'absturzstelle',
    name: 'Absturzstelle',
    body: 'mira',
    kind: 'start',
    dir: { x: -0.8272469872445737, y: 0.16961278997126905, z: -0.5356247973842684 },
    flatRadius: 30,
    blend: 40,
  },
  {
    // a Cartographers' stele on a hill 400 m away, the first thing that catches the eye; also a place to start
    id: 'stele-1',
    name: 'Stele',
    body: 'mira',
    kind: 'spawn',
    dir: { x: -0.7889149780552994, y: 0.13899761510674363, z: -0.5985756597078135 },
    flatRadius: 6,
    blend: 14,
  },
  {
    // a flat strip of shore 650 m north-west of the crash site, the sea within 50 m (scan 13.12.2026, 2 km around the site)
    id: 'ufer-1',
    name: 'Ufer',
    body: 'mira',
    kind: 'spawn',
    dir: { x: -0.8135238779374331, y: 0.29423988012633995, z: -0.501599235414965 },
    flatRadius: 20,
    blend: 30,
  },
];
