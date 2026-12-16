import { goodness, muhammad } from '../sceneTestKit';
import { NOTE_H, STACK_ROOM, ratingFrame, selectRating, slotsFor } from './ratingFrame';

describe('rating scene maths', () => {
  it('selects the rating, at most four notes in order, and the year', () => {
    const v = selectRating(goodness());
    expect(v.rating).toEqual({ value: 5, count: 4 });
    expect(v.quotes.map((q) => q.firstName)).toEqual(['Blessing', 'Racheal', 'Yusuf']);
    expect(selectRating(muhammad()).quotes).toHaveLength(1);
  });

  it('spreads the notes over the room so each name and score shows, one note in V3 place', () => {
    // Four fill the room, 112px apart; the top card's top edge stays inside it.
    expect(slotsFor(4)).toEqual([
      [336, -3],
      [224, 2.5],
      [112, -1.5],
      [0, 1],
    ]);
    expect(336 + NOTE_H).toBeLessThanOrEqual(STACK_ROOM);
    // Fewer step at most 120px (an overlap of the blank padding only), centred.
    expect(slotsFor(3)).toEqual([
      [288, -3],
      [168, 2.5],
      [48, -1.5],
    ]);
    expect(slotsFor(2)).toEqual([
      [228, -3],
      [108, 2.5],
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
