import { countUp, stampDrop } from './frame';

describe('stampDrop', () => {
  it('starts above the page, invisible, large and turned', () => {
    const s = stampDrop(0);
    expect(s.opacity).toBe(0);
    expect(s.y).toBe(-30);
    expect(s.scale).toBeCloseTo(1.18);
    expect(s.rotate).toBe(7);
  });

  it('lands flat, full size, with a short shadow', () => {
    const s = stampDrop(1);
    expect(s.opacity).toBe(1);
    expect(s.y).toBeCloseTo(0);
    expect(s.scale).toBeCloseTo(1);
    expect(s.rotate).toBeCloseTo(0);
    expect(s.shadowY).toBe(6);
    expect(s.shadowAlpha).toBeCloseTo(0.35);
  });
});

describe('countUp', () => {
  it('runs from 0 to n, clamped', () => {
    expect(countUp(21, 0)).toBe(0);
    expect(countUp(21, 1)).toBe(21);
    expect(countUp(21, 2)).toBe(21);
    expect(countUp(21, 0.5)).toBeGreaterThan(10);
  });
});
