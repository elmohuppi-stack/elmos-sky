// The look of the game: style D from the style mockup ("Kräftig mit Ferne", chosen 11.12.2026; stil.html,
// docs/stil/). Toon light in three steps with slightly soft edges, a little rim light, colours a bit more
// saturated than the palette, and haze over the distance (the planet's sky.haze, see main.ts).
// No pass over the whole picture: the colour grade sits at the end of each material. Saturation and
// gain are linear, so they also hold for the air shell, which is added over the ground; contrast is not,
// so the shell gets a matching correction (lookOver) and the result is the same as grading the picture.
// Materials without the look: the plain glows (MeshBasicMaterial), the stars and the sun sprite.
import { Color, LinearSRGBColorSpace, Vector3, type WebGLProgramParametersWithUniforms } from 'three';

export const LOOK = {
  /** light steps on the sun side, softness of their edges (0 hard, 0.5 a slope), brightness of the darkest */
  steps: 3,
  soft: 0.04,
  floor: 0.36,
  /** sunlight and sky light (main.ts) */
  sun: 2.7,
  ambient: 1.15,
  /** light at the edges of things, against the sky; not on the ground, whose far parts would glow */
  rim: 0.15,
  rimColor: 0xfff4e0,
  /** colour grade, on screen values: saturation, contrast round the middle grey, gain per channel */
  saturation: 1.18,
  contrast: 1.06,
  gain: 0xfffcf6,
};

/** a colour as screen values, not turned into linear light as Color.set() does */
const screen = (hex: number) => new Color().setRGB(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, LinearSRGBColorSpace);

/** the colour grade (LOOK_GLSL), for any shader material */
export const gradeUniforms = {
  uGrade: { value: new Vector3(LOOK.saturation, LOOK.contrast, 0) },
  uGain: { value: screen(LOOK.gain) },
};
/** shared by every material with the look; the style mockup (src/tools/stil.ts) changes them */
export const lookUniforms = {
  uRamp: { value: new Vector3(LOOK.steps, LOOK.soft, LOOK.floor) },
  uRim: { value: LOOK.rim },
  uRimColor: { value: new Color(LOOK.rimColor) },
  ...gradeUniforms,
};
const NO_RIM = { value: 0 };

/** the grade, for any fragment shader: lookGrade for opaque things and normal blending (contrast is affine,
 * so a blend of graded colours is the graded blend); lookOver for the air shell, which is added over what
 * lies behind it, which it dims by alpha */
export const LOOK_GLSL = `
uniform vec3 uGrade;
uniform vec3 uGain;
vec3 lookTint( vec3 c ) {
  c *= uGain;
  return mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, uGrade.x );
}
vec3 lookGrade( vec3 c ) { return ( lookTint( c ) - 0.5 ) * uGrade.y + 0.5; }
vec3 lookOver( vec3 c, float through ) { return lookTint( c ) * uGrade.y + ( 0.5 - 0.5 * uGrade.y ) * ( 1.0 - through ); }
`;

/** toon light in steps with soft edges (replaces three.js's gradient map) */
const RAMP = `
uniform vec3 uRamp;
uniform float uRim;
uniform vec3 uRimColor;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection ) * 0.5 + 0.5;
  float t = d * uRamp.x - 0.5;
  float k = floor( t );
  float st = k + smoothstep( 0.5 - uRamp.y, 0.5 + uRamp.y + 1e-4, t - k );
  return vec3( mix( uRamp.z, 1.0, clamp( st / ( uRamp.x - 1.0 ), 0.0, 1.0 ) ) );
}
`;
const RIM = `
{
  float rimK = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
  outgoingLight += uRimColor * ( uRim * rimK * rimK * rimK );
}
`;

/** puts the look into a MeshToonMaterial's shader (in onBeforeCompile) */
export function toonLook(sh: WebGLProgramParametersWithUniforms, rim: boolean) {
  Object.assign(sh.uniforms, lookUniforms);
  if (!rim) sh.uniforms.uRim = NO_RIM;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <gradientmap_pars_fragment>', RAMP + LOOK_GLSL)
    .replace('#include <opaque_fragment>', RIM + '#include <opaque_fragment>')
    // after the fog, as the grade of the finished picture would be
    .replace('#include <dithering_fragment>', 'gl_FragColor.rgb = lookGrade( gl_FragColor.rgb );\n#include <dithering_fragment>');
}
