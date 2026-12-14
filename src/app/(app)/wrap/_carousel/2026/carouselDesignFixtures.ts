import { toWrapLetter, type WrapLetter } from '@/lib/api/data/wraps';
import { asV1Letter, goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';

/*
 * Stories only: the letters the fidelity check measures against
 * CarouselV2/V3.dc.html, for the pages and for the board. Read as contract v1
 * did (asV1Letter), as the designs were drawn.
 */

/** The quote each design sets, as the PM's carousel pick. */
const withQuote = (l: WrapLetter, text: string): WrapLetter => {
  const q = l.content.carouselQuote ?? l.content.quotes[0]!;
  return { ...l, content: { ...l.content, carouselQuote: { ...q, text } } };
};

/** Goodness's letter carries CarouselV2's numbers (its quote set as drawn): the fidelity check's V2. */
export const designV2Letter = (): WrapLetter =>
  withQuote(
    asV1Letter(toWrapLetter(goodnessLetter())),
    'Goodness reviewed my essays, identified areas I needed to rework… and shared useful tips on how to strengthen my ideas.',
  );

/**
 * Muhammad's letter patched to CarouselV3's numbers (150 minutes, 3 class
 * periods, 5 mentees as cards, a founding mentor, Sunday): the fidelity check's V3.
 */
function designV3(): WrapLetter {
  const l = asV1Letter(toWrapLetter(muhammadLetter()));
  return {
    ...l,
    rules: l.rules && { ...l.rules, menteesView: 'cards' },
    figures: {
      ...l.figures,
      minutes: 150,
      mentees: 5,
      favouriteDay: 7,
      favouriteDayPct: 45,
      weekdays: [0, 1, 0, 1, 0, 1, 3],
      rating: { value: 5, count: 2 },
      topics: [
        { slug: 'document-preparation', displayName: 'Document preparation', pct: 80 },
        { slug: 'scholarships-financial-aid', displayName: 'Scholarships & funding', pct: 8 },
        { slug: 'school-selection', displayName: 'School & program selection', pct: 5 },
        { slug: 'interview-preparation', displayName: 'Interview prep', pct: 4 },
        { slug: 'test-preparation', displayName: 'Test prep', pct: 3 },
      ],
    },
    content: {
      ...l.content,
      comparison: { ...l.content.comparison, count: 3 },
      archetype: {
        key: 'wordsmith',
        name: 'The Wordsmith',
        line: 'You help students find the right words when the words matter most.',
        icon: 'edit_note',
      },
      stamps: l.content.stamps.map((s) =>
        s.slot === 1
          ? { ...s, key: 'founding_mentor', name: 'Founding mentor', sub: 'since 2024' }
          : s.slot === 3
            ? { ...s, name: 'Weekend Hero', sub: 'Sundays · 2026' }
            : s,
      ),
    },
  };
}
export const designV3Letter = (): WrapLetter =>
  withQuote(
    designV3(),
    'He shared practical guidance on securing fully funded opportunities, emphasizing on early documents, requirement checks, and applying strategically to programs.',
  );
