import { MIN_SCALE, fitLetter } from './fit';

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

  it('never goes below 45%', () => {
    expect(fitLetter(1280, 200).scale).toBe(MIN_SCALE);
  });
});
