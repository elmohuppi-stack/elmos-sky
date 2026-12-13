import { describe, expect, it } from 'vitest';
import { GENERATOR_VERSION } from '../gen/height';
import { addressOf, directionOf, parseAddress } from './address';

describe('place addresses', () => {
  it('gives the same place back: direction, address, direction', () => {
    for (const d of [{ x: 0.3, y: 0.8, z: 0.5 }, { x: -0.6, y: 0.2, z: -0.7 }, { x: 0, y: -1, z: 0 }]) {
      const n = Math.hypot(d.x, d.y, d.z);
      const a = addressOf('dorn', d);
      const back = directionOf(parseAddress(a)!);
      expect(back.x).toBeCloseTo(d.x / n, 2);
      expect(back.y).toBeCloseTo(d.y / n, 2);
      expect(back.z).toBeCloseTo(d.z / n, 2);
    }
  });

  it('writes the generator version, body and two numbers', () => {
    const a = addressOf('mira', { x: 0, y: 0, z: 1 });
    expect(a).toBe(`#/v${GENERATOR_VERSION}/mira/0.000/0.000`);
    expect(parseAddress(a)).toEqual({ version: GENERATOR_VERSION, body: 'mira', lat: 0, lon: 0 });
  });

  it('reads the examples of the GDD and rejects what is not an address', () => {
    expect(parseAddress('/#/v1/mira/12.345/-45.678')).toEqual({ version: 1, body: 'mira', lat: 12.345, lon: -45.678 });
    expect(parseAddress('#/v1/dorn/0/90')).toEqual({ version: 1, body: 'dorn', lat: 0, lon: 90 });
    expect(parseAddress('/#/v1/mira/95/0')).toBeNull();
    expect(parseAddress('hallo')).toBeNull();
    expect(parseAddress('/#/v1/Mira/1/2')).toBeNull();
  });
});
