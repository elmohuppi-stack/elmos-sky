import { describe, expect, it } from 'vitest';
import { postcardFile, postcardLines } from './postcard';

describe('the postcard (Plan 5.10)', () => {
  it('writes the title, the address and the date under the photo', () => {
    const lines = postcardLines('Stele', '/#/v3/mira/12.3/-4.5', '2026-12-15');
    expect(lines[0]).toBe('Stele');
    expect(lines[1]).toBe('Ort: /#/v3/mira/12.3/-4.5');
    expect(lines[2]).toBe('2026-12-15  ·  FRONTIER');
  });

  it('says so when there is no address or date', () => {
    expect(postcardLines('Stele', undefined, undefined)[1]).toBe('ohne Ortsadresse');
    expect(postcardLines('Stele', undefined, undefined)[2]).toBe('FRONTIER');
  });

  it('names the file plainly from the id', () => {
    expect(postcardFile('kristallader')).toBe('postkarte-kristallader.png');
    expect(postcardFile('signal fragment/1')).toBe('postkarte-signal-fragment-1.png');
  });
});
