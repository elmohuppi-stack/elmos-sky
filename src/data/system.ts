import type { SystemData } from './types';

/**
 * The home system (GDD, section 2): Esse closest to the sun, then Dorn, Mira, Glas; Pip circles Mira.
 * Neighbouring planets 350–600 km apart, Pip 15 km from Mira. Phases chosen so that at the crash site
 * Pip stands in front, Dorn and Glas high on the right, Esse low beside the sun (worked out on 8.12.2026).
 * Periods are in game time and slow, so the planets wander across the sky without rushing.
 */
export const HOME_SYSTEM: SystemData = {
  home: 'mira',
  sun: { radius: 30000, distance: 1_200_000, color: 0xfff1dc },
  // an hour takes 150 s by day and 40 s by night: about 32 minutes of day and 7 of night; the first evening
  // comes about 12 minutes after the start. At 42° the days are a little longer than the nights (the sun
  // stands 7° north)
  day: { dayHour: 150, nightHour: 40, latitude: 42 },
  bodies: [
    { id: 'pip', name: 'Pip', radius: 300, parent: 'mira', orbit: 15000, period: 1500, phase: 2.4, tilt: -0.35, color: 0xbdb6a8, atmosphere: null },
    { id: 'esse', name: 'Esse', radius: 3000, parent: 'sun', orbit: 500_000, period: 2400, phase: -1.2, tilt: 0.05, color: 0xb4573a, atmosphere: 0xff8a50 },
    { id: 'dorn', name: 'Dorn', radius: 4000, parent: 'sun', orbit: 850_000, period: 4200, phase: 0.6, tilt: 0.03, color: 0xd9a35f, atmosphere: 0xf0c080 },
    { id: 'glas', name: 'Glas', radius: 4000, parent: 'sun', orbit: 1_800_000, period: 9000, phase: 1.2, tilt: 0.06, color: 0xd4eaf5, atmosphere: 0xa8d8ff },
  ],
};
