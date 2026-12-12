import { MIN_SCALE, PLATFORM_CANVAS, fitLetter } from './fit';

describe('fitLetter', () => {
  it('shows the whole stage at full size when it fits', () => {
    expect(fitLetter(1440, 900)).toEqual({ arrows: true, w: 560, h: 820, scale: 1 });
  });

  it('scales a short window down to fit its height', () => {
    expect(fitLetter(1280, 615).scale).toBeCloseTo(0.75);
  });

  it('drops the arrows on a phone and fits the letter alone', () => {
    const f = fitLetter(390, 844);
    expect(f).toMatchObject({ arrows: false, w: 390, h: 780, scale: 1 });
    expect(fitLetter(360, 640).scale).toBeCloseTo(640 / 780);
  });

  it('fits the Platform wrap’s 540×960 canvas alone, never with arrows', () => {
    expect(fitLetter(1440, 900, PLATFORM_CANVAS, null)).toEqual({
      arrows: false,
      w: 540,
      h: 960,
      scale: 900 / 960,
    });
    expect(fitLetter(390, 844, PLATFORM_CANVAS, null).scale).toBeCloseTo(390 / 540);
  });

  it('never goes below 45%', () => {
    expect(fitLetter(1280, 200).scale).toBe(MIN_SCALE);
  });
});
