import type { SiteData } from '../types';
import { MIRA_SITES } from './mira';
import { PLANET_SITES } from './planets';

/** all hand-placed sites by body id */
export const SITES: Record<string, SiteData[]> = { mira: MIRA_SITES, ...PLANET_SITES };

/** the places the start screen offers: the crash site, the spawn places, on every body (Mira first) */
export const START_PLACES: SiteData[] = Object.values(SITES).flat().filter((s) => s.kind === 'start' || s.kind === 'spawn');
