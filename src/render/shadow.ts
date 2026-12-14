// The sun's shadow near the camera (ROADMAP phase 3). One shadow map, but placed with care:
// - it lies on the ground ahead of the view, not around the eye: from the air, with the sun at a slant, a box
//   around the camera would throw its shadows on ground far beside the picture;
// - it grows with the height over the ground, in steps, so it does not breathe while walking;
// - it snaps to its own texel grid in the planet's frame, so shadow edges do not shimmer as the camera moves;
// - it fades out towards its border instead of ending in a hard line (a patch of three's shadow chunk).
import { type DirectionalLight, ShaderChunk, Vector3 } from 'three';

const MAP = 4096;
/** half the box on the ground, metres: on foot, and at most from high up */
const NEAR_HALF = 70, MAX_HALF = 480;

let faded = false;
/** the shadows of directional and spot lights fade out over the outer 12 % of their box (point lights keep theirs) */
function installFade() {
  if (faded) return;
  faded = true;
  const src = ShaderChunk.shadowmap_pars_fragment;
  const cut = src.indexOf('getPointShadow');
  const head = src.slice(0, cut).replaceAll(
    'return mix( 1.0, shadow, shadowIntensity );',
    `vec2 shadowEdge = abs( shadowCoord.xy * 2.0 - 1.0 );
			return mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.76, 0.98, max( shadowEdge.x, shadowEdge.y ) ) ) );`,
  );
  ShaderChunk.shadowmap_pars_fragment = head + src.slice(cut);
}

/** the sun's shadow: a map of 4096² (2048² made the shadow of the figure shimmer, 4096² about a third less), its box placed every frame by placeShadow */
export function setupShadow(sun: DirectionalLight, size = MAP) {
  installFade();
  sun.castShadow = true;
  sun.shadow.mapSize.set(size, size);
}

/** the shadow map's size changes with the graphics level (Phase 6): the old map is dropped, the next frame makes a new one */
export function resizeShadow(sun: DirectionalLight, size: number) {
  if (sun.shadow.mapSize.x === size) return;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.mapSize.set(size, size);
}

const X = new Vector3(), Y = new Vector3(), F = new Vector3(), ahead = new Vector3();
const REF = new Vector3(0, 1, 0), REF2 = new Vector3(1, 0, 0);

/**
 * places the shadow box. All vectors in the frame of the body underfoot: cam the eye, ground the point on the
 * ground (or sea) below it, up the local vertical, forward the view direction, sunDir towards the sun.
 * The scene is drawn relative to the eye, so the box ends up at its place minus cam.
 */
export function placeShadow(sun: DirectionalLight, sunDir: Vector3, cam: Vector3, ground: Vector3, up: Vector3, forward: Vector3) {
  const over = Math.max(0, cam.distanceTo(ground));
  // the box grows with the height in steps of 25 %, so it stays put while walking
  const want = NEAR_HALF + over * 0.8;
  const half = Math.min(MAX_HALF, NEAR_HALF * 1.25 ** Math.round(Math.log(want / NEAR_HALF) / Math.log(1.25)));
  // its centre a little ahead on the ground: behind the camera shadows are rarely seen
  ahead.copy(forward).addScaledVector(up, -forward.dot(up));
  if (ahead.lengthSq() > 1e-6) ahead.normalize();
  F.copy(ground).addScaledVector(ahead, half * 0.45);
  // snap to the texel grid in light space, with the same axes three gives the shadow camera (lookAt, up +y)
  X.crossVectors(Math.abs(sunDir.y) < 0.999 ? REF : REF2, sunDir).normalize();
  Y.crossVectors(sunDir, X);
  const texel = (2 * half) / MAP;
  const fx = F.dot(X), fy = F.dot(Y);
  F.addScaledVector(X, Math.round(fx / texel) * texel - fx).addScaledVector(Y, Math.round(fy / texel) * texel - fy);
  F.sub(cam);
  // far enough towards the sun that a ship 600 m over the ground still casts into the box
  const dist = 600 + half;
  sun.target.position.copy(F);
  sun.position.copy(F).addScaledVector(sunDir, dist);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -half;
  sc.right = sc.top = half;
  sc.near = 1;
  sc.far = dist + half * 1.5;
  sc.updateProjectionMatrix();
  // the bias in metres as before (0.24 m at a far plane of 600 m), the normal offset with the texel; the lower
  // the sun over the ground here, the more the shadow has to stand off it, or fine stripes appear (acne)
  sun.shadow.bias = -0.24 / sc.far;
  sun.shadow.normalBias = (0.12 * (texel / 0.068)) / Math.max(0.2, up.dot(sunDir));
}
