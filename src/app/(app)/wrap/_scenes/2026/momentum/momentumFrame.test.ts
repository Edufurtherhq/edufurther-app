import { toWrapLetter } from '@/lib/api/data/wraps';
import { muhammadLetter } from '@/lib/api/mock/wraps';
import { momentumFrame, momentumNodes, selectMomentum } from './momentumFrame';

describe('selectMomentum', () => {
  it('takes the year, the busiest month, the months on the line and stamp 2', () => {
    const v = selectMomentum(toWrapLetter(muhammadLetter()));
    expect(v).toMatchObject({
      year: 2026,
      busiestMonth: 11,
      nodes: [5, 9, 10, 11],
      counts: [1, 1, 1, 2],
    });
    expect(v.stamp).toMatchObject({ slot: 2, name: 'Momentum Maker' });
  });
});

describe('momentum stretch', () => {
  const at = (busiestMonth: number) => {
    const l = toWrapLetter(muhammadLetter());
    return selectMomentum({ ...l, figures: { ...l.figures, busiestMonth } }).stretch;
  };
  it('claims a strong finish only for a late peak', () => {
    expect(at(11)).toBe('late');
    expect(at(12)).toBe('late');
    expect(at(3)).toBe('early');
    expect(at(7)).toBe('middle');
  });
});

describe('momentumNodes', () => {
  it('ends on the busiest month, leaving out months after it', () => {
    expect(momentumNodes([0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 2, 3], 11)).toEqual([5, 9, 10, 11]);
  });

  it('keeps the first month and the last three when there are more', () => {
    expect(momentumNodes([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], 6)).toEqual([1, 4, 5, 6]);
  });

  it('always has the busiest month', () => {
    expect(momentumNodes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2], 12)).toEqual([12]);
  });
});

describe('momentumFrame', () => {
  const view = selectMomentum(toWrapLetter(muhammadLetter()));

  it('draws the line in and puts the busiest month last, gold', () => {
    expect(momentumFrame(0, view).path).toBe(1);
    const end = momentumFrame(1, view);
    expect(end.path).toBe(0);
    expect(end.nodes).toHaveLength(4);
    expect(end.nodes[3]).toMatchObject({
      x: 296,
      y: 40,
      d: 58,
      last: true,
      starOpacity: 1,
      pulse: true,
    });
    expect(end.nodes.every((n) => n.scale === 1)).toBe(true);
    expect(end.chartY).toBe(16);
  });

  it('places fewer months from the start, the busiest always last', () => {
    const end = momentumFrame(1, { ...view, nodes: [9, 11], counts: [1, 2] });
    expect(end.nodes.map((n) => n.x)).toEqual([30, 296]);
  });
});
