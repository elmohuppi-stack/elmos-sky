// All bodies with ground, by id (the home system is data/system.ts). Mira and Pip are built at the start,
// the others when one comes near them.
import type { PlanetData } from '../types';
import { DORN } from './dorn';
import { ESSE } from './esse';
import { GLAS } from './glas';
import { MIRA } from './mira';
import { PIP } from './pip';

export const PLANETS: Record<string, PlanetData> = { mira: MIRA, pip: PIP, dorn: DORN, esse: ESSE, glas: GLAS };
