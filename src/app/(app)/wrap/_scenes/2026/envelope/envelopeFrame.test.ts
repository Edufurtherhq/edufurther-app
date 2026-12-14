import { envelopeFrame } from './envelopeFrame';

describe('envelopeFrame', () => {
  it('arrives from below the letter and settles at rest, sealed and closed', () => {
    const start = envelopeFrame(0, false);
    const rest = envelopeFrame(1, false);
    expect(start.envTop).toBeGreaterThan(rest.envTop);
    expect(rest).toMatchObject({
      envTop: 330,
      envRotate: -3,
      flapDeg: 0,
      flapFront: true,
      sealOpacity: 1,
    });
    expect(rest.coverOpacity).toBe(1);
    expect(rest.dear).toBe(0);
  });

  it('opens: the seal goes, the flap lifts past upright, the cover fades', () => {
    const f = envelopeFrame(0.3, true);
    expect(f.sealOpacity).toBe(0);
    expect(f.flapDeg).toBe(180);
    expect(f.flapFront).toBe(false);
    expect(f.coverOpacity).toBe(0);
  });

  it('ends with the envelope gone and the letter placed, struck and written', () => {
    const end = envelopeFrame(1, true);
    expect(end.envOpacity).toBe(0);
    expect(end.letterTop).toBe(96);
    expect(end.clipHeight).toBe(780);
    expect(end.strikeWidth).toBe(182);
    expect(end.dear).toBe(1);
    expect(end.body).toBe(1);
    expect(end.caret).toBe(false);
  });
});

describe('envelopeFrame centre (Wide: the envelope moves to the centre, then opens)', () => {
  it('rests in the right column, and reaches the centre before the seal cracks', () => {
    expect(envelopeFrame(1, false).centre).toBe(0);
    expect(envelopeFrame(0, true).centre).toBe(0);
    expect(envelopeFrame(0.06, true).centre).toBeGreaterThan(0);
    expect(envelopeFrame(0.06, true).centre).toBeLessThan(1);
    expect(envelopeFrame(0.1, true).centre).toBe(1);
    expect(envelopeFrame(0.1, true).sealOpacity).toBe(1);
    expect(envelopeFrame(1, true).centre).toBe(1);
  });
});
