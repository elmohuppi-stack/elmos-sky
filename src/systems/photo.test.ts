import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { inView, PHOTO, rate } from './photo';
import type { ScanTarget } from './scanner';

const t = (find: string, entry: string, pos: Vector3): ScanTarget => ({ find, entry, body: 'mira', shape: 'marker', pos, radius: 1, voice: 1, index: 0 });

describe('photos', () => {
  it('rates distance and middle of the picture, 0 to 2', () => {
    expect(rate(10, 0)).toBe(2);
    expect(rate(10, 1)).toBe(1);
    expect(rate(1, PHOTO.centred * 2)).toBe(0);
    expect(rate(PHOTO.far + 5, 0)).toBe(1);
  });

  it('takes the known find nearest the middle, within reach', () => {
    const eye = new Vector3(0, 0, 0), fwd = new Vector3(0, 0, -1);
    const targets = [t('a', 'ea', new Vector3(0, 0, -15)), t('b', 'eb', new Vector3(0.5, 0, -15)), t('c', 'ec', new Vector3(0, 0, -200))];
    const hit = inView(targets, (e) => e !== 'ea', eye, fwd);
    expect(hit?.target.find).toBe('b');
    expect(inView(targets, () => false, eye, fwd)).toBeNull();
    expect(inView([t('c', 'ec', new Vector3(0, 0, -200))], () => true, eye, fwd)).toBeNull();
  });
});
