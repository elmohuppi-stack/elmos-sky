import type { FindData } from '../types';
import { MIRA_SITES } from '../sites/mira';

const stele = MIRA_SITES.find((s) => s.id === 'stele-1')!;

/**
 * finds on Mira for the understanding test (phase 1b). Directions from a search on the generator, 10.12.2026:
 * the survey point lies 220 m south-west of the stele on flat ground (2°), hidden from the crash site behind
 * the stele's hill, 613 m from it. Three veins point to it: one grows out of the stele (10 m from it whatever
 * the planet's size, so a pulse there always reaches it), the others start 190 m south and west of the survey
 * point. No find flattens the ground, so the heights stay as they are.
 */
export const MIRA_FINDS: FindData[] = [
  { id: 'stele-1', body: 'mira', entry: 'stele', shape: 'stele', dir: stele.dir },
  {
    id: 'vermessungspunkt-1', body: 'mira', entry: 'vermessungspunkt', shape: 'marker',
    dir: { x: -0.7709216635464828, y: 0.1108916580824503, z: -0.6272023826823749 },
  },
  {
    id: 'ader-stele', body: 'mira', entry: 'kristallader', shape: 'vein', toward: 'vermessungspunkt-1',
    dir: stele.dir, skip: 10,
  },
  {
    id: 'ader-sued', body: 'mira', entry: 'kristallader', shape: 'vein', toward: 'vermessungspunkt-1',
    dir: { x: -0.7778383254366588, y: 0.07367384781874992, z: -0.6241311589958269 },
  },
  {
    id: 'ader-west', body: 'mira', entry: 'kristallader', shape: 'vein', toward: 'vermessungspunkt-1',
    dir: { x: -0.7467101084781825, y: 0.12358414413077096, z: -0.6535678795779101 },
  },
  // the Kartografen's survey mark in the deep (Phase 5b): on the floor of a trench 1.3 km north of the start, 40 m down
  {
    id: 'tiefenmarke-1', body: 'mira', entry: 'tiefenmarke', shape: 'marker',
    dir: { x: -0.7635017022306801, y: 0.41555042632828254, z: -0.4943510836128881 },
  },
  // the puzzle of the deep (Phase 5b): two places the survey mark's lines point to. An arch of stone on the shelf,
  // about 9 m down, 440 m from the mark; a reef in the shallows, 2 m under the surface, 330 m beyond the arch
  {
    id: 'felsbogen-1', body: 'mira', entry: 'felsbogen', shape: 'arch',
    dir: { x: -0.8214534442579524, y: 0.3774084681115384, z: -0.4275243701994647 },
  },
  {
    id: 'riff-1', body: 'mira', entry: 'riff', shape: 'reef',
    dir: { x: -0.8432744673381506, y: 0.3251227772171854, z: -0.42799924353921803 },
  },
  // the first echo (Phase 6, GDD section 10): a wreck 240 m west of the crash site, on flat ground, buried. Its
  // signal is found with the receiver in the ship: tune the dial to 37 and turn towards it (flatness 0.4 m in 6 m)
  {
    id: 'fragment-1', body: 'mira', entry: 'signalfragment', shape: 'wreck', freq: 37, hidden: true,
    dir: { x: -0.799358, y: 0.181391, z: -0.572820 },
  },
];
