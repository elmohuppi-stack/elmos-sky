// The style mockup (ROADMAP, phase 3): the looks to compare, as data. "Heute" is the game as it was up to
// 0.1.12, A to E the candidates; D was chosen on 11.12.2026 and is the game's look since 0.1.13
// (render/look.ts, Mira's sky.haze). Each one sets only uniforms, lights, fog and a colour grade, so the
// same scene can be drawn in all of them one after the other (src/tools/stil.ts).

export interface Stil {
  id: string;
  name: string;
  /** the idea in one sentence, shown under the picture */
  idee: string;
  /** what it would cost in the game */
  kosten: string;
  light: {
    /** brightness steps of the sun side; 3 = shadow, half light, full light */
    steps: number;
    /** softness of the step edges: 0 hard, 0.5 a smooth slope */
    soft: number;
    /** brightness of the darkest step, 0..1 */
    floor: number;
    sun: number;
    /** sky light: from above and from the ground; it fills the shadows and gives them their colour */
    sky: number;
    ground: number;
    ambient: number;
    /** light at the edge of shapes, seen against the sky */
    rim: number;
    rimColor: number;
  };
  /** fog nearer (< 1) or farther (> 1) than the planet's own; tint: blend of the fog colour towards it */
  fog: { near: number; far: number; tint: number; tintAmount: number };
  /** colour grade over the finished picture (in the game it would go at the end of the materials) */
  grade: {
    saturation: number;
    contrast: number;
    /** raises the darkest tones towards this colour (0 none) */
    lift: number;
    liftAmount: number;
    /** multiplies the bright tones */
    gain: number;
    /** fine paper grain, 0 none */
    grain: number;
    /** darker corners, 0 none */
    vignette: number;
    /** brightness in this many flat bands, like a print in few colours (0 smooth) */
    posterize: number;
  };
  /** ink around near objects (inverted hull), width in metres, or none */
  outline: { width: number; color: number } | null;
  /** contour lines on the ground like on a map: every step metres, every fifth one stronger */
  contour: { step: number; strength: number; color: number; fade: number } | null;
}

export const HEUTE: Stil = {
  id: 'heute',
  name: 'Bis 0.1.12',
  idee: 'Das Spiel bis 0.1.12: drei harte Lichtstufen, keine Umrisse, Farben aus der Palette ohne Korrektur.',
  kosten: 'Vergleichsbild',
  light: { steps: 3, soft: 0, floor: 90 / 255, sun: 2.6, sky: 0x5c9de0, ground: 0x6b5a45, ambient: 1.1, rim: 0, rimColor: 0xffffff },
  fog: { near: 1, far: 1, tint: 0xffffff, tintAmount: 0 },
  grade: { saturation: 1, contrast: 1, lift: 0x000000, liftAmount: 0, gain: 0xffffff, grain: 0, vignette: 0, posterize: 0 },
  outline: null,
  contour: null,
};

export const STILE: Stil[] = [
  HEUTE,
  {
    id: 'A',
    name: 'A · Dunst',
    idee: 'Weite und Stille: weiche Lichtstufen, viel Luft, die Ferne verblasst früh ins Himmelsblau, Schatten hell und bläulich, gedämpfte Farben, keine Umrisse.',
    kosten: 'Nichts extra: Nebel, Licht und Farbe stecken in den Materialien.',
    light: { steps: 3, soft: 0.45, floor: 0.5, sun: 2.0, sky: 0x9cc0ee, ground: 0x9a92a8, ambient: 1.6, rim: 0.22, rimColor: 0xe4f2ff },
    fog: { near: 0, far: 0.22, tint: 0xe2ecf6, tintAmount: 0.5 },
    grade: { saturation: 0.86, contrast: 0.82, lift: 0xc4daf2, liftAmount: 0.24, gain: 0xfffaf4, grain: 0, vignette: 0.06, posterize: 0 },
    outline: null,
    contour: null,
  },
  {
    id: 'B',
    name: 'B · Vermessung',
    idee: 'Die Welt als Karte, die man verstehen will: Tintenlinien um nahe Dinge, Höhenlinien auf dem Boden, harte Stufen, zurückhaltende Farben wie auf Papier.',
    kosten: 'Umrisse zeichnen nahe Objekte ein zweites Mal, Höhenlinien kosten ein paar Befehle im Boden-Shader.',
    light: { steps: 3, soft: 0.03, floor: 0.55, sun: 2.3, sky: 0xa8b4c0, ground: 0x948c7c, ambient: 1.35, rim: 0, rimColor: 0xffffff },
    fog: { near: 0.3, far: 0.7, tint: 0xece6d6, tintAmount: 0.75 },
    grade: { saturation: 0.42, contrast: 1.08, lift: 0xf0e8d6, liftAmount: 0.16, gain: 0xfff6e6, grain: 0.04, vignette: 0.2, posterize: 0 },
    outline: { width: 0.045, color: 0x18202c },
    contour: { step: 1, strength: 0.5, color: 0x24364c, fade: 320 },
  },
  {
    id: 'C',
    name: 'C · Plakat',
    idee: 'Klare Flächen, kräftige Kontraste: zwei harte Lichtstufen, warmes Sonnenlicht gegen violett-kühle Schatten, helles Randlicht, satte Farben.',
    kosten: 'Nichts extra: Licht und Farbe stecken in den Materialien.',
    light: { steps: 2, soft: 0.01, floor: 0.3, sun: 3.0, sky: 0x7a68e0, ground: 0x5a4888, ambient: 1.8, rim: 0.7, rimColor: 0xffd9a8 },
    fog: { near: 0.7, far: 1.0, tint: 0xf2b894, tintAmount: 0.4 },
    grade: { saturation: 1.35, contrast: 1.12, lift: 0x4a3a8a, liftAmount: 0.26, gain: 0xffecd2, grain: 0, vignette: 0.06, posterize: 6 },
    outline: null,
    contour: null,
  },
  // after the first look (11.12.2026): strong colours as in Heute or C, but the distance fades into the sky
  {
    id: 'D',
    name: 'D · Kräftig mit Ferne (gewählt, im Spiel seit 0.1.13)',
    idee: 'Heute, etwas satter, mit Luftperspektive: Nahes bleibt kräftig, was weiter als 100 m weg ist, verblasst ins Himmelsblau.',
    kosten: 'Nichts extra: Nebel, Licht und Farbe stecken in den Materialien.',
    light: { steps: 3, soft: 0.04, floor: 0.36, sun: 2.7, sky: 0x5c9de0, ground: 0x6b5a45, ambient: 1.15, rim: 0.15, rimColor: 0xfff4e0 },
    fog: { near: 0.03, far: 0.17, tint: 0xb4d8fa, tintAmount: 0.3 },
    grade: { saturation: 1.18, contrast: 1.06, lift: 0x000000, liftAmount: 0, gain: 0xfffcf6, grain: 0, vignette: 0.05, posterize: 0 },
    outline: null,
    contour: null,
  },
  {
    id: 'E',
    name: 'E · Plakat mit Ferne',
    idee: 'C ohne Helligkeitsbänder, mit Luftperspektive: satte Farben, violette Schatten, Randlicht, die Ferne verblasst ins Himmelsblau.',
    kosten: 'Nichts extra: Licht und Farbe stecken in den Materialien.',
    light: { steps: 2, soft: 0.01, floor: 0.3, sun: 3.0, sky: 0x7a68e0, ground: 0x5a4888, ambient: 1.8, rim: 0.6, rimColor: 0xffd9a8 },
    fog: { near: 0.03, far: 0.17, tint: 0xb4d4f8, tintAmount: 0.3 },
    grade: { saturation: 1.3, contrast: 1.1, lift: 0x4a3a8a, liftAmount: 0.2, gain: 0xffecd2, grain: 0, vignette: 0.05, posterize: 0 },
    outline: null,
    contour: null,
  },
];

/** the looks in the grid (G), top left to bottom right; the others can be chosen one by one */
export const RASTER = ['heute', 'C', 'D', 'E'];
