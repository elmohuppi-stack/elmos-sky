import { describe, expect, it } from 'vitest';
import { REACT, step } from './reactive';

const none = { walkerNear: false, pinged: false };

describe('reactive plants: the state machines', () => {
  it('a spore fungus opens when pinged and closes after its time', () => {
    let s = step('sporenpilz', 'zu', 0, 0.1, { ...none, pinged: true });
    expect(s.state).toBe('offen');
    expect(s.timer).toBe(REACT.sporeTime);
    // a ping while open changes nothing
    expect(step('sporenpilz', 'offen', 5, 0.1, { ...none, pinged: true }).state).toBe('offen');
    s = step('sporenpilz', 'offen', 0.05, 0.1, none);
    expect(s.state).toBe('zu');
  });

  it('a spring plant bends when the walker is near, then jumps, then rests', () => {
    let s = step('sprungpflanze', 'zu', 0, 0.1, { ...none, walkerNear: true });
    expect(s.state).toBe('geduckt');
    s = step('sprungpflanze', 'geduckt', 0.05, 0.1, none);
    expect(s.state).toBe('gesprungen');
    expect(s.timer).toBe(REACT.springJump);
    s = step('sprungpflanze', 'gesprungen', 0.05, 0.1, none);
    expect(s.state).toBe('zu');
  });

  it('a spring plant does not bend when the walker is far', () => {
    expect(step('sprungpflanze', 'zu', 0, 0.1, none).state).toBe('zu');
  });

  it('a desert flower opens in the sun and closes at once when it is not warm (Plan 5.4, Dorn)', () => {
    expect(step('wuestenblume', 'zu', 0, 0.1, { ...none, warm: true }).state).toBe('offen');
    // a scan pulse does not open it
    expect(step('wuestenblume', 'zu', 0, 0.1, { ...none, pinged: true }).state).toBe('zu');
    // open stays open while it is warm, however long it has been open
    expect(step('wuestenblume', 'offen', 0.01, 0.1, { ...none, warm: true }).state).toBe('offen');
    expect(step('wuestenblume', 'offen', 0.01, 0.1, none).state).toBe('zu');
  });

  it('a frost bloom opens when the ground is shaken and closes after its time (Plan 5.4, Glas)', () => {
    expect(step('frostblume', 'zu', 0, 0.1, { ...none, shaken: true }).state).toBe('offen');
    // a scan pulse does not open it
    expect(step('frostblume', 'zu', 0, 0.1, { ...none, pinged: true }).state).toBe('zu');
    expect(step('frostblume', 'offen', 0.05, 0.1, none).state).toBe('zu');
  });

  it('a signal plant turns when pinged, and turns back after its time', () => {
    let s = step('signalpflanze', 'zu', 0, 0.1, { ...none, pinged: true });
    expect(s.state).toBe('weist');
    s = step('signalpflanze', 'weist', 0.05, 0.1, none);
    expect(s.state).toBe('zu');
  });
});
