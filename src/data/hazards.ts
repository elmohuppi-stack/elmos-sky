// Hazard zones (GDD, section 5): where and when a place is dangerous to walk without protection. The values are
// game data; the rule that uses them is in systems/hazard.ts. Unprotected in a zone, the shield runs down; when it
// is empty, the walker wakes at the ship (main.ts). Nothing is lost.

export const HAZARDS = {
  /** Dorn by day, out of the shade of the ground: the sun's height over the ground (sine of the angle; 0.1 is about 6°) from which the heat counts */
  heat: {
    planet: 'dorn',
    sunFrom: 0.1,
    /** seconds of shield with no protection */
    seconds: 60,
    /** seconds of shield regained per second outside the zone */
    refill: 10,
    /** the research that protects the walker (research.ts) */
    protection: 'hitzeschutz-1',
  },
  /** Glas's cold (GDD, section 1: Gefahr Kälte): on foot, outside a shelter, the cold runs the shield down, day and night */
  cold: {
    planet: 'glas',
    /** seconds of shield with no protection */
    seconds: 90,
    /** seconds of shield regained per second outside the zone */
    refill: 10,
    /** the research that protects the walker (research.ts) */
    protection: 'heizsystem',
  },
  /** Dorn's sandstorm (GDD, section 5): the dust hides the distance and the scanner gives no answer while it blows */
  storm: {
    planet: 'dorn',
    /** game seconds from one storm to the next */
    period: 480,
    /** game seconds a storm blows */
    lasts: 100,
    /** the distance the fog reaches to while it blows (m); normally it is far further */
    fogFar: 90,
  },
} as const;
