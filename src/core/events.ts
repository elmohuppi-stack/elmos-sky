// What the systems tell each other over the bus (bus.ts). Phase 1b: scanning, analysing, the codex.
import type { Vector3 } from 'three';
import type { CodexEntryData, InsightData } from '../data/types';
import type { ScanTarget } from '../systems/scanner';
import { Bus } from './bus';

export interface GameEvents {
  /** F: a pulse starts at origin (planet frame) */
  'scan:pulse': { origin: Vector3 };
  /** each frame of a pulse: the ring ran from `from` to `to` metres round origin (deposits, animals, plants answer) */
  'scan:ring': { origin: Vector3; from: number; to: number };
  /** the ring passed a find; dist from the origin, metres */
  'scan:hit': { target: ScanTarget; dist: number };
  /** a find analysed up close (E held for two seconds) */
  'analysis:done': { target: ScanTarget };
  /** a codex entry learnt for the first time */
  'codex:entry': { entry: CodexEntryData };
  /** a conclusion drawn */
  'codex:insight': { insight: InsightData };
}

export type GameBus = Bus<GameEvents>;
export const newBus = (): GameBus => new Bus<GameEvents>();
