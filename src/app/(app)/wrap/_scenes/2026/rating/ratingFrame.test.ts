import { goodness, muhammad } from '../sceneTestKit';
import { ratingFrame, selectRating, slotsFor } from './ratingFrame';

describe('rating scene maths', () => {
  it('selects the rating, at most four notes in order, and the year', () => {
    const v = selectRating(goodness());
    expect(v.rating).toEqual({ value: 5, count: 4 });
    expect(v.quotes.map((q) => q.firstName)).toEqual(['Blessing', 'Racheal', 'Yusuf']);
    expect(selectRating(muhammad()).quotes).toHaveLength(1);
  });

  it('puts fewer notes in the first slots, as drawn, and one note in V3 place', () => {
    expect(slotsFor(4)[0]).toEqual([246, -3]);
    expect(slotsFor(2)).toEqual([
      [246, -3],
      [164, 2.5],
    ]);
    expect(slotsFor(1)).toEqual([[40, -1.5]]);
  });

  it('counts the rating up, then hands over to the notes, all landed at the end', () => {
    expect(ratingFrame(0, 5, 3).shown).toBe(0);
    const end = ratingFrame(1, 5, 3);
    expect(end).toMatchObject({ shown: 5, ratingOpacity: 0, quotesOpacity: 1 });
    expect(end.cards.every((c) => c.landed && c.y === 0)).toBe(true);
    expect(ratingFrame(0.3, 5, 3).cards.every((c) => !c.shown)).toBe(true);
  });

  it('keeps the rating when there are no notes, and shows notes alone when there is no rating', () => {
    expect(ratingFrame(1, 4.8, 0)).toMatchObject({ ratingOpacity: 1, quotesOpacity: 0 });
    const notesOnly = ratingFrame(0.2, null, 1);
    expect(notesOnly).toMatchObject({ ratingOpacity: 0, quotesOpacity: 1 });
    expect(notesOnly.cards[0]!.landed).toBe(true);
  });
});
