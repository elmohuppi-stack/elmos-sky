// Detail per pixel near the camera (ROADMAP phase 3, from Oliversum): close up the ground is one vertex colour
// per metre, which reads as smooth plastic. This adds painted variation to the ground's colour only, never to
// its normals, because fine light noise would flicker against the three light steps of look D: soft patches
// of a few metres, and light and dark dabs with firm edges, like brush strokes. It fades out by uDetail.z
// metres, the fine dabs earlier, so nothing shimmers in the distance.
//
// The noise needs a position fixed to the planet, but the shader only knows positions relative to the eye.
// So the eye is reduced modulo 1024 m on the CPU (in doubles) and added in the shader: small numbers, exact
// enough, and the noise repeats every 1024 m along each axis, so the jump of the origin cannot be seen.
import type { Material } from 'three';
import { Vector3, Vector4 } from 'three';

const PERIOD = 1024;

export const detailUniforms = {
  /** strength (0 off), distance where it starts to fade, distance where it is gone, unused */
  uDetail: { value: new Vector4(1, 12, 45, 0) },
  /** the eye in the planet's frame, modulo PERIOD */
  uDetailOrigin: { value: new Vector3() },
};

/** eye: the camera in the frame of the planet whose ground is drawn (each axis modulo the noise's period) */
export function setDetailOrigin(eye: Vector3) {
  const m = (x: number) => x - Math.floor(x / PERIOD) * PERIOD;
  detailUniforms.uDetailOrigin.value.set(m(eye.x), m(eye.y), m(eye.z));
}

const VERT_HEAD = 'varying vec3 vDetailPos;\n';
/** after project_vertex: the vertex relative to the eye, in world directions (the scene is not rotated) */
const VERT = 'vDetailPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;\n';

/** vDetailPos (relative to the eye), uDetailOrigin and the noise below; the water (water.ts) uses them too */
const POS_HEAD = `
uniform vec3 uDetailOrigin;
varying vec3 vDetailPos;
// value noise on a lattice that repeats every 256 cells: at the frequencies below (1/4 .. 4 per metre) that
// divides 1024 m, the period of uDetailOrigin
float dHash( vec3 c ) {
  uvec3 q = uvec3( ivec3( mod( c, 256.0 ) ) );
  uint h = q.x * 1597334677u ^ q.y * 3812015801u ^ q.z * 2798796415u;
  h = ( h ^ ( h >> 16u ) ) * 2246822519u;
  h ^= h >> 13u;
  return float( h ) * ( 1.0 / 4294967295.0 );
}
float dNoise( vec3 p ) {
  vec3 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( mix( dHash( i ), dHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( dHash( i + vec3( 0, 1, 0 ) ), dHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( dHash( i + vec3( 0, 0, 1 ) ), dHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( dHash( i + vec3( 0, 1, 1 ) ), dHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
    f.z );
}
// a firm edge at t that stays one pixel wide, so the dabs neither blur close up nor alias further away
float dEdge( float t, float x ) {
  float w = max( fwidth( x ), 0.015 );
  return smoothstep( t - w, t + w, x );
}
`;

const FRAG = `
{
  float dDist = length( vViewPosition );
  float dNear = uDetail.x * ( 1.0 - smoothstep( uDetail.y, uDetail.z, dDist ) );
  if ( dNear > 0.0 ) {
    vec3 dp = vDetailPos + uDetailOrigin;
    float big = dNoise( dp * 0.25 );
    float mid = dNoise( dp * 1.0 );
    float fine = dNoise( dp * 4.0 );
    // the fine dabs only in the first metres
    float fineK = 1.0 - smoothstep( uDetail.y * 0.35, uDetail.y, dDist );
    float lit = dEdge( 0.64, mid * 0.65 + mix( 0.5, fine, fineK ) * 0.35 );
    float shade = 1.0 - dEdge( 0.36, mid * 0.6 + big * 0.4 );
    vec3 c = diffuseColor.rgb * ( 0.9 + 0.2 * big );
    // light dabs a little warmer, like sunlit tips; dark ones a little cooler
    c = mix( c, c * vec3( 1.16, 1.13, 0.95 ), lit * 0.55 );
    c = mix( c, c * vec3( 0.8, 0.84, 0.86 ), shade * 0.5 );
    diffuseColor.rgb = mix( diffuseColor.rgb, c, dNear );
  }
}
`;

type Shader = { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string };

/** a position fixed to the planet for the fragment shader: vDetailPos + uDetailOrigin, with dNoise and dEdge.
 * Adds itself once, however many parts of a material ask for it */
export function addPlanetPos(sh: Shader) {
  if (sh.fragmentShader.includes('float dNoise(')) return;
  sh.uniforms.uDetailOrigin = detailUniforms.uDetailOrigin;
  sh.vertexShader = VERT_HEAD + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT);
  sh.fragmentShader = POS_HEAD + sh.fragmentShader;
}

/** the ground's material gets the detail; chains what the material already does */
export function withDetail(mat: Material) {
  const before = mat.onBeforeCompile.bind(mat);
  const beforeKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    before(sh, r);
    addPlanetPos(sh);
    sh.uniforms.uDetail = detailUniforms.uDetail;
    sh.fragmentShader = 'uniform vec4 uDetail;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG);
  };
  mat.customProgramCacheKey = () => beforeKey + '|detail';
  mat.needsUpdate = true;
}
