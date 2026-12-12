import { LETTER, MIN_SCALE, PLATFORM_CANVAS, WIDE_SCENE, fitLetter, fitWide } from './fit';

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

describe('fitWide', () => {
  it('fits the two-column drawing between the chrome bands (OptionB, 1440×900)', () => {
    const f = fitWide(1440, 900, WIDE_SCENE);
    expect(f).toMatchObject({ padX: 80, top: 96, bottom: 120 });
    expect(f.scale).toBeCloseTo((900 - 96 - 120) / 780);
  });

  it('uses the tablet margins on a 1194×834 landscape tablet (OptionC)', () => {
    const f = fitWide(1194, 834, WIDE_SCENE);
    expect(f).toMatchObject({ padX: 48, bottom: 104 });
    expect(f.scale).toBeCloseTo((834 - 96 - 104) / 780);
  });

  it('centres a phone drawing by its height, and never draws above full size', () => {
    expect(fitWide(1440, 900, LETTER).scale).toBeCloseTo((900 - 96 - 120) / 780);
    expect(fitWide(2560, 1600, WIDE_SCENE).scale).toBe(1);
    expect(fitWide(1100, 300, WIDE_SCENE).scale).toBe(MIN_SCALE);
  });
});
