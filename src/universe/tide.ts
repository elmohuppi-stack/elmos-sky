// The tide's level (Plan 4.2): a sine of the game's time, metres above (+) or below (-) the base sea level. Presentation
// and the walker's sea only, not the height function, so sin is fine here. No Three.js.

/** the sea's offset at game time t (seconds) for a tide with the given amplitude and period */
export function tideAt(t: number, amplitude: number, period: number): number {
  return amplitude * Math.sin((2 * Math.PI * t) / period);
}
