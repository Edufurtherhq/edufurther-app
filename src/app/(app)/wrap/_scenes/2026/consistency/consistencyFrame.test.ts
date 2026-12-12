import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter } from '@/lib/api/mock/wraps';
import { busiestStretch, consistencyFrame, selectConsistency } from './consistencyFrame';

describe('selectConsistency', () => {
  it('takes the months, the busiest, its stretch and stamp 2', () => {
    const v = selectConsistency(toWrapLetter(goodnessLetter()));
    expect(v).toMatchObject({
      months: [3, 11, 3, 2, 0, 2, 2, 3, 3, 3, 2, 2],
      activeMonths: 11,
      busiestMonth: 2,
      stretchStart: 0,
      stretch: 'early',
    });
    expect(v.stamp).toMatchObject({ slot: 2, of: 3, name: 'First Light' });
  });
});

describe('busiestStretch', () => {
  it('finds the busiest four months in a row', () => {
    expect(busiestStretch([0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 2, 0])).toBe(7);
    expect(busiestStretch([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])).toBe(0);
  });
});

describe('consistencyFrame', () => {
  const view = selectConsistency(toWrapLetter(goodnessLetter()));

  it('counts the months up and grows every bar', () => {
    expect(consistencyFrame(0, view).count).toBe(0);
    const mid = consistencyFrame(0.3, view);
    expect(mid.count).toBe(11);
    expect(mid.bars.every((b) => b.grow === 1)).toBe(true);
    expect(mid.bars[1]?.height).toBe(1);
    expect(mid.bars[4]?.empty).toBe(true);
  });

  it('turns the busiest month gold from a third of the way in', () => {
    expect(consistencyFrame(0.32, view).bars[1]?.busiest).toBe(false);
    expect(consistencyFrame(0.34, view).bars[1]?.busiest).toBe(true);
  });

  it('ends with the chart risen, the stretch glowing and the stamp down', () => {
    const end = consistencyFrame(1, view);
    expect(end.chartY).toBe(24);
    expect(end.topOpacity).toBe(0);
    expect(end.bars.slice(0, 4).every((b) => b.pulse)).toBe(true);
    expect(end.bars[5]?.glow).toBe(0);
    expect(end.drop.opacity).toBe(1);
    expect(end.cap2).toBe(1);
  });
});
