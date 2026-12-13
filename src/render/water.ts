// The water (ROADMAP phase 3) in the toon look, without a depth texture or reflections. The sea stays a
// sphere shell; the depth that makes water look like water is drawn by the ground under it, which knows its
// own height:
// - the ground under the sea turns turquoise in the shallows and deep blue further down, with a firm step;
// - on the beach a line of foam runs up and down, broken into patches, with damp sand above it;
// - the sea surface lets the ground through when looked at from above and turns to a mirror of the sky
//   towards the horizon; wave lines drift slowly near the eye, and the sun glints on it.
// Positions come from render/detail.ts (fixed to the planet); the planet's centre relative to the eye has
// to be set every frame (Body.placeWater), the time once for all (waterTime).
import { Color, type Material, Vector3 } from 'three';
import type { PlanetData } from '../data/types';
import { addPlanetPos } from './detail';

/** seconds, for the swash and the waves; the same for every body */
export const waterTime = { value: 0 };
/** 1 while the eye is under the surface (set every frame, main.ts): the surface is then seen from below */
export const underWater = { value: 0 };

export interface WaterUniforms {
  uWaterR: { value: number };
  /** the planet's centre relative to the eye, world axes */
  uWaterCentre: { value: Vector3 };
  uShallow: { value: Color };
  uDeep: { value: Color };
  uFoam: { value: Color };
  uSkyTint: { value: Color };
  uClear: { value: number };
  uWaterTime: { value: number };
  uUnder: { value: number };
}

/** the water's uniforms for a planet with a sea, or null */
export function waterUniforms(p: PlanetData): WaterUniforms | null {
  const w = p.sky.water;
  if (p.seaLevel === null || !w) return null;
  return {
    uWaterR: { value: p.radius + p.seaLevel },
    uWaterCentre: { value: new Vector3() },
    uShallow: { value: new Color(w.shallow) },
    uDeep: { value: new Color(w.deep) },
    uFoam: { value: new Color(w.foam) },
    uSkyTint: { value: new Color(p.sky.horizon) },
    uClear: { value: w.clear },
    uWaterTime: waterTime,
    uUnder: underWater,
  };
}

const HEAD = `
uniform float uWaterR;
uniform vec3 uWaterCentre;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoam;
uniform vec3 uSkyTint;
uniform float uClear;
uniform float uWaterTime;
uniform float uUnder;
`;

/** on the ground, after its colour and the detail: under the water, foam and damp sand on the beach */
const GROUND = `
{
  float hs = length( vDetailPos - uWaterCentre ) - uWaterR;
  vec3 wdp = vDetailPos + uDetailOrigin;
  // where one pixel spans more height than the foam is thick, the fine things go (no sparkle from afar)
  float wfar = 1.0 - smoothstep( 0.1, 0.3, fwidth( hs ) );
  float d = max( -hs, 0.0 );
  float under = 1.0 - dEdge( 0.0, hs );
  vec3 wc = mix( diffuseColor.rgb, uShallow, 0.3 + 0.45 * smoothstep( 0.0, 1.5, d ) );
  wc = mix( wc, uDeep, 0.55 * dEdge( uClear * 0.35, d ) + 0.4 * smoothstep( uClear * 0.35, uClear, d ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, wc, under );
  // the swash runs up to 0.3 m over the sea and back, a little out of step along the shore
  float sw = 0.16 + 0.14 * sin( uWaterTime * 0.8 + dNoise( wdp * 0.04 ) * 9.0 );
  float foam = ( 1.0 - dEdge( sw, hs ) ) * dEdge( -0.15, hs );
  foam *= dEdge( 0.4, dNoise( wdp * vec3( 0.9 ) + vec3( 0.0, uWaterTime * 0.3, 0.0 ) ) * 0.7 + 0.3 * ( 1.0 - smoothstep( -0.15, sw, hs ) ) );
  float damp = dEdge( sw, hs ) * ( 1.0 - dEdge( sw + 0.6, hs ) );
  diffuseColor.rgb *= 1.0 - 0.2 * damp * wfar;
  diffuseColor.rgb = mix( diffuseColor.rgb, uFoam, foam * wfar );
}
`;

/** the sea surface's colour and clearness */
const SURFACE = `
// the sea is a double-sided shell: from above only its outer side is drawn, from under the water only the
// inner side (the surface seen from below)
if ( gl_FrontFacing == ( uUnder > 0.5 ) ) discard;
float wDist = length( vViewPosition );
vec3 wN = normalize( vNormal );
vec3 wV = normalize( vViewPosition );
vec3 wdp = vDetailPos + uDetailOrigin;
// clear when looked at from above, a mirror of the sky's colour at a slant
float wFres = pow( 1.0 - abs( dot( wN, wV ) ), 3.0 );
diffuseColor.a = mix( 0.45, 0.97, wFres );
diffuseColor.rgb = mix( diffuseColor.rgb, uSkyTint, wFres * 0.5 );
// slow wave lines near the eye
float wNear = 1.0 - smoothstep( 40.0, 240.0, wDist );
float wv = dNoise( wdp * 0.09 + vec3( uWaterTime * 0.11, uWaterTime * 0.04, -uWaterTime * 0.08 ) ) * 0.65
  + dNoise( wdp * 0.3 - vec3( uWaterTime * 0.17, -uWaterTime * 0.06, uWaterTime * 0.12 ) ) * 0.35;
float wCrest = dEdge( 0.6, wv ) * ( 1.0 - dEdge( 0.67, wv ) ) * wNear;
diffuseColor.rgb = mix( diffuseColor.rgb, uFoam, wCrest * 0.4 );
diffuseColor.a = max( diffuseColor.a, wCrest * 0.6 );
`;

/** after the light: glints of the sun on small waves, and a soft path of light towards it */
const GLINT = `
#if NUM_DIR_LIGHTS > 0
{
  vec3 wL = directionalLights[ 0 ].direction;
  vec3 wJ = vec3( dNoise( wdp * 0.7 + vec3( 0.0, uWaterTime * 0.5, 0.0 ) ), dNoise( wdp * 0.7 + vec3( 31.0, -uWaterTime * 0.4, 7.0 ) ), 0.5 ) - 0.5;
  vec3 wN2 = normalize( wN + wJ * 0.35 );
  float wS = dot( reflect( -wV, wN2 ), wL );
  float wGlint = dEdge( 0.975, wS ) * ( 1.0 - smoothstep( 150.0, 700.0, wDist ) );
  float wPath = smoothstep( 0.85, 1.0, dot( reflect( -wV, wN ), wL ) ) * 0.2;
  outgoingLight += directionalLights[ 0 ].color * ( wGlint * 0.6 + wPath );
  diffuseColor.a = max( diffuseColor.a, wGlint );
}
#endif
`;

function chain(mat: Material, key: string, patch: (sh: Parameters<Material['onBeforeCompile']>[0]) => void) {
  const before = mat.onBeforeCompile.bind(mat);
  const beforeKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    before(sh, r);
    patch(sh);
  };
  mat.customProgramCacheKey = () => beforeKey + '|' + key;
  mat.needsUpdate = true;
}

/** the ground of a planet with a sea: water colours under it, foam on the beach (after the detail) */
export function withWaterGround(mat: Material, u: WaterUniforms) {
  chain(mat, 'water-ground', (sh) => {
    addPlanetPos(sh);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = HEAD + sh.fragmentShader.replace('#include <emissivemap_fragment>', GROUND + '#include <emissivemap_fragment>');
  });
}

/** the sea surface: clear from above, sky at a slant, waves and glints */
export function withWaterSurface(mat: Material, u: WaterUniforms) {
  chain(mat, 'water-surface', (sh) => {
    addPlanetPos(sh);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = HEAD + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + SURFACE)
      .replace('#include <opaque_fragment>', GLINT + '#include <opaque_fragment>');
  });
}
