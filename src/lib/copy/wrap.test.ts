import { WRAP_COPY as C } from './wrap';
import { WRAP_CAROUSEL_COPY as K } from './wrapCarousel';

// Counts and days read as a person would write them (owner, 15 Dec): the
// singular for 1, and a day that's a habit across the year in the plural.
describe('wrap copy, singular and plural', () => {
  it('names the tile counts in the singular for 1', () => {
    expect(C.tileMentees(1)).toBe('mentee mentored');
    expect(C.tileMentees(21)).toBe('mentees mentored');
    expect(C.tileSessions(1)).toBe('session this year');
    expect(C.tileMonths(1)).toBe('month you showed up');
    expect(C.tileStamps(1)).toBe('stamp earned');
    expect(C.tileMinutes(1)).toBe('minute given');
    expect(C.tileTopTopic(1, 'Essays')).toBe('session on essays');
    expect(C.tileTopTopic(3, 'Essays')).toBe('sessions on essays');
  });

  it('says a favourite day in the plural, never "on a Wednesday"', () => {
    expect(C.dayShare('A third', 33, 'Wednesday').rest).toBe(' happened on Wednesdays.');
    expect(C.dayShare(null, 41, 'Saturday').rest).toBe(' of your sessions happened on Saturdays.');
    expect(C.rhythmSaid('Thursday')).toBe('You mentored most on Thursdays.');
    expect(K.dayShare(null, 41, 'Saturday', 'Ada').rest).toBe(
      " of Ada's sessions happened on Saturdays.",
    );
  });
});
