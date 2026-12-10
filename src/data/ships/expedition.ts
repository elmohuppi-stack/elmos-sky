import type { ShipSpec } from '../types';

/** the explorer's compact VTOL expedition ship (GDD, section 7); start values for the prototype */
export const EXPEDITION: ShipSpec = {
  id: 'expedition',
  name: 'Expeditionsschiff',
  maxSpeed: 150,
  boost: 1.6,
  hoverMax: 20,
  throttleRate: 0.45,
  hoverAccel: 10,
  flightAccel: 18,
  grip: 2.5,
  turnRate: 1.4,
  liftSpeed: 12,
  strafeSpeed: 12,
  bankPerTurn: 0.6,
  maxBank: 0.7,
  rollRate: 1.6,
  landSpeed: 4,
  landMaxHeight: 40,
  landMaxSpeed: 10,
  // 20°: two thirds of Mira's dry land; the ground under the ship is hardly ever twisted (measured 10.12.2026)
  landMaxSlope: 20,
  landMaxTwist: 0.5,
  crashSpeed: 20,
  autoSpeed: 70,
  autoSink: 60,
  autoClearance: 25,
  bounce: 0.3,
  // space: 2 km/s (GDD, section 2), from standstill in about 15 s; the pulse drive up to 30 km/s
  spaceMax: 2000,
  spaceAccel: 130,
  spaceGrip: 1.2,
  spaceClear: 250,
  pulseMax: 30000,
  pulseAccel: 3000,
}
