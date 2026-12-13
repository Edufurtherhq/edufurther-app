import type { WrapLetter } from '@/lib/api/data/wraps';
import { goodness, light } from '../sceneTestKit';
import { QUOTE_MAX, letterParagraphs } from './letterLayout';

const withFigures = (l: WrapLetter, f: Partial<WrapLetter['figures']>): WrapLetter => ({
  ...l,
  figures: { ...l.figures, ...f },
});

describe('letterParagraphs', () => {
  it('closes a busy year as LetterV2 does: five stars, the share, the archetype', () => {
    const l = goodness();
    const p = letterParagraphs(l);
    expect(p.slice(0, l.content.letter.length)).toEqual(l.content.letter);
    expect(p.slice(l.content.letter.length)).toEqual([
      'Every review Goodness received this year was five stars.',
      "One in every three minutes of mentoring on EduFurther this year was Goodness's, placing Goodness in the top 6% of our mentors.",
      'We call Goodness the Anchor, and we recommend Goodness without reservation.',
    ]);
  });

  it('gives a light year the V3 close: momentum and its one review, then the archetype', () => {
    const l = light();
    expect(letterParagraphs(l).slice(l.content.letter.length)).toEqual([
      'Tolu saved the strongest months for last, building momentum as the year moved towards its close. The review Tolu received this year was five stars, and it named exactly what makes Tolu valuable: “Tolu helped me rewrite my personal statement so it finally sounded like me.”',
      'We call Tolu the Wordsmith, and we recommend Tolu without reservation.',
    ]);
  });

  it('quotes no review past QUOTE_MAX, and claims nothing from three reviews alone', () => {
    const long: WrapLetter = {
      ...light(),
      reviews: [{ id: null, text: 'x'.repeat(QUOTE_MAX + 1), stars: 5, writtenOn: '2026-11-20' }],
    };
    expect(letterParagraphs(long)).toContain(
      'Tolu saved the strongest months for last, building momentum as the year moved towards its close. The review Tolu received this year was five stars.',
    );
    const r = { id: null, text: 'Good.', stars: 5, writtenOn: '2026-11-20' };
    const three: WrapLetter = { ...light(), reviews: [r, r, r] };
    expect(letterParagraphs(three).join(' ')).not.toMatch(/five stars/);
    const four: WrapLetter = { ...light(), reviews: [{ ...r, stars: 4 }] };
    expect(letterParagraphs(four).join(' ')).not.toMatch(/five stars/);
  });

  it('tells the momentum story only for the Momentum Maker stamp', () => {
    const l = light();
    const none: WrapLetter = {
      ...l,
      content: { ...l.content, stamps: l.content.stamps.filter((s) => s.key !== 'momentum_maker') },
    };
    expect(letterParagraphs(none).join(' ')).not.toMatch(/momentum/);
  });

  it('says "the review" for one five-star review, nothing below five', () => {
    const one = withFigures({ ...light(), reviews: [] }, { rating: { value: 5, count: 1 } });
    expect(
      letterParagraphs(one).some((p) =>
        p.endsWith('The review Tolu received this year was five stars.'),
      ),
    ).toBe(true);
    const lower = withFigures(goodness(), { rating: { value: 4.8, count: 4 } });
    expect(letterParagraphs(lower).join(' ')).not.toMatch(/five stars/);
  });

  it('drops the top clause without a top figure, and the share past one in two', () => {
    const noTop = withFigures(goodness(), { topPct: null });
    expect(letterParagraphs(noTop)).toContain(
      "One in every three minutes of mentoring on EduFurther this year was Goodness's.",
    );
    const most = withFigures(goodness(), { sharePct: 80 });
    expect(letterParagraphs(most).join(' ')).not.toMatch(/in every/);
  });

  it('adds nothing the server letter already says, and no close without an archetype', () => {
    const l = goodness();
    const said: WrapLetter = {
      ...l,
      content: {
        ...l.content,
        archetype: null,
        letter: [...l.content.letter, 'Every review was five stars. One in every three minutes.'],
      },
    };
    expect(letterParagraphs(said)).toEqual(said.content.letter);
  });
});
