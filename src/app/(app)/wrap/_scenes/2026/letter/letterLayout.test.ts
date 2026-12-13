import type { WrapLetter } from '@/lib/api/data/wraps';
import { goodness, light } from '../sceneTestKit';
import { BODY_PX, QUOTE_MAX, bodyPx, letterParagraphs, lineCount } from './letterLayout';

const withFigures = (l: WrapLetter, f: Partial<WrapLetter['figures']>): WrapLetter => ({
  ...l,
  figures: { ...l.figures, ...f },
});

describe('letterParagraphs', () => {
  it('closes a busy year as LetterV2 does: its words, five stars, the share, the archetype', () => {
    const g = goodness();
    // LetterV2's own body: the content file without its personal line.
    const l: WrapLetter = {
      ...g,
      content: { ...g.content, letter: g.content.letter.filter((_, i) => i !== 2) },
    };
    const p = letterParagraphs(l);
    expect(p.slice(0, l.content.letter.length)).toEqual(l.content.letter);
    expect(p.slice(l.content.letter.length)).toEqual([
      'Goodness helped them put into words who they are and where they’re going. Every review Goodness received this year was five stars.',
      'One in every three minutes of mentoring on EduFurther this year was Goodness’s, placing Goodness in the top 6% of our mentors. Our community leans on Goodness, and so do the students whose next chapter began in a conversation with Goodness.',
      'We call Goodness the Anchor, and we recommend Goodness without reservation.',
    ]);
  });

  it('lets the server’s personal line take the room of the least load-bearing sentence', () => {
    const p = letterParagraphs(goodness());
    expect(bodyPx(p)).toBeLessThanOrEqual(BODY_PX.none);
    expect(p.join(' ')).not.toMatch(/put into words/);
    expect(p.join(' ')).toMatch(/leans on Goodness/);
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

  it('puts it into words for a busy documents year only, and leans on the Anchor alone', () => {
    expect(letterParagraphs(light()).join(' ')).not.toMatch(/put into words/);
    const other = withFigures(goodness(), {
      topics: [{ slug: 'school-selection', displayName: 'School', pct: 60 }],
    });
    expect(letterParagraphs(other).join(' ')).not.toMatch(/put into words/);
    const l = goodness();
    const sage: WrapLetter = {
      ...l,
      content: {
        ...l.content,
        archetype: { key: 'pathfinder', name: 'The Pathfinder', line: '', icon: 'explore' },
      },
    };
    expect(letterParagraphs(sage).join(' ')).not.toMatch(/leans on/);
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
    expect(letterParagraphs(noTop).join(' ')).toContain(
      'One in every three minutes of mentoring on EduFurther this year was Goodness’s. Our',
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
        letter: [
          ...l.content.letter,
          'Put into words. Every review was five stars. One in every three minutes.',
        ],
      },
    };
    expect(letterParagraphs(said)).toEqual(said.content.letter);
  });

  it('gives up the least load-bearing sentences when a P.S. leaves less room', () => {
    const l = goodness();
    const withPs: WrapLetter = {
      ...l,
      state: { ...l.state, ps: 'P.S. Goodness has set out to mentor 25 students.' },
    };
    const p = letterParagraphs(withPs);
    expect(bodyPx(p)).toBeLessThanOrEqual(BODY_PX.ps);
    const text = p.join(' ');
    expect(text).not.toMatch(/put into words|leans on/);
    expect(text).toMatch(/five stars.*in every three.*without reservation/s);
  });

  it('wraps by word as the 314px column does', () => {
    expect(lineCount('To whom it may concern,')).toBe(1);
    expect(
      lineCount(
        'It is my privilege to recommend Goodness, who has mentored on EduFurther since September 2024.',
      ),
    ).toBe(2);
  });
});
