import { goodness, muhammad } from '../sceneTestKit';
import { dotCounts, goldIndices, reachFrame, selectReach } from './reachFrame';

describe('selectReach', () => {
  it('takes the mentees and who came back, and the grid for a bigger year', () => {
    expect(selectReach(goodness())).toEqual({
      mentees: 21,
      returning: 6,
      layout: 'dots',
    });
  });

  it('gives a year of five or fewer one card each', () => {
    expect(selectReach(muhammad())).toMatchObject({ mentees: 4, layout: 'cards' });
  });
});

describe('reachFrame', () => {
  const dots = { mentees: 21, returning: 6, layout: 'dots' as const };

  it('counts up from 0 and ends on the number, the returning figures gold', () => {
    expect(reachFrame(0, dots).count).toBe(0);
    const end = reachFrame(1, dots);
    expect(end.count).toBe(21);
    expect(end.dots).toHaveLength(21);
    expect(end.dots.filter((d) => d.gold)).toHaveLength(6);
    expect(end.dots.find((d) => !d.gold)?.opacity).toBeCloseTo(0.55);
    expect(end.captionOpacity).toBe(1);
  });

  it('draws at most 21 figures and keeps the gold share in proportion', () => {
    expect(dotCounts(60, 30)).toEqual({ count: 21, gold: 11 });
    expect(dotCounts(10, 3)).toEqual({ count: 10, gold: 3 });
    // Anyone who came back shows as gold, however large the year.
    expect(dotCounts(100, 2)).toEqual({ count: 21, gold: 1 });
    expect(dotCounts(100, 0)).toEqual({ count: 21, gold: 0 });
    expect([...goldIndices(21, 6)]).toEqual([1, 4, 8, 11, 15, 19]);
    expect(goldIndices(7, 7).size).toBe(7);
    expect([...goldIndices(6, 4)]).toEqual([0, 2, 3, 5]);
  });

  it('fans the cards out to the drawn five at rest', () => {
    const end = reachFrame(1, { mentees: 5, returning: 0, layout: 'cards' });
    expect(end.cards.map((c) => Math.round(c.x))).toEqual([-118, -60, 0, 60, 118]);
    expect(end.cards.map((c) => Math.round(c.rotate * 10) / 10)).toEqual([-15, -7.5, 0, 7.5, 15]);
    expect(end.cards.every((c) => c.shown)).toBe(true);
    expect(reachFrame(0, { mentees: 5, returning: 0, layout: 'cards' }).cards[0]?.shown).toBe(
      false,
    );
  });

  it('caps the fan at five cards', () => {
    expect(reachFrame(1, { mentees: 9, returning: 0, layout: 'cards' }).cards).toHaveLength(5);
  });

  it('centres a smaller fan', () => {
    const end = reachFrame(1, { mentees: 1, returning: 0, layout: 'cards' });
    expect(end.cards).toHaveLength(1);
    expect(end.cards[0]?.x).toBe(0);
  });
});
