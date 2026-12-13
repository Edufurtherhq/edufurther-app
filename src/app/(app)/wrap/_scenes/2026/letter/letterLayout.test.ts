import type { WrapLetter } from '@/lib/api/data/wraps';
import { goodness, light } from '../sceneTestKit';
import {
  BODY_PX,
  LETTER_MAX_WORDS,
  bodyPx,
  letterParagraphs,
  lineCount,
  sentenceEnds,
  wordCount,
} from './letterLayout';

const withLetter = (l: WrapLetter, letter: string[], bodyMaxWords: number | null = null) => ({
  ...l,
  content: { ...l.content, letter, bodyMaxWords },
});

const long = (n: number) =>
  Array.from(
    { length: n },
    (_, i) => `Sentence ${i + 1} tells one more true thing about the year.`,
  );

describe('letterParagraphs', () => {
  it('draws the server letter as sent, nothing added, when it fits', () => {
    for (const l of [goodness(), light()]) {
      expect(letterParagraphs(l)).toEqual(l.content.letter);
    }
  });

  it('cuts a long letter at the end of a whole sentence, last first, keeping the salutation', () => {
    const body = ['To whom it may concern,', long(10).join(' '), long(10).join(' ')];
    const p = letterParagraphs(withLetter(goodness(), body));
    expect(p[0]).toBe('To whom it may concern,');
    expect(bodyPx(p)).toBeLessThanOrEqual(BODY_PX);
    expect(wordCount(p)).toBeLessThanOrEqual(LETTER_MAX_WORDS);
    for (const para of p.slice(1)) expect(para).toMatch(/\.$/);
    // The cut is a prefix of the letter's own sentences: none reworded, none skipped.
    expect(p.join(' ')).toBe(body.join(' ').slice(0, p.join(' ').length));
  });

  it('drops a paragraph the cut empties', () => {
    const body = ['To whom it may concern,', long(16).join(' '), 'A short last word.'];
    const p = letterParagraphs(withLetter(goodness(), body));
    expect(p).not.toContain('A short last word.');
    expect(p.length).toBe(2);
  });

  it('reads the word limit from the server when it sends one', () => {
    const body = ['To whom it may concern,', long(4).join(' ')];
    expect(letterParagraphs(withLetter(goodness(), body))).toEqual(body);
    const p = letterParagraphs(withLetter(goodness(), body, 25));
    expect(wordCount(p)).toBeLessThanOrEqual(25);
    expect(p[1]).toBe(long(2).join(' '));
  });

  it('never cuts at a dot inside a token or an abbreviation', () => {
    const cuts = (p: string) => sentenceEnds(p).map((e) => p.slice(0, e));
    expect(cuts('Goodness gave 4.5 hours a week. Then more.')).toEqual([
      'Goodness gave 4.5 hours a week.',
      'Goodness gave 4.5 hours a week. Then more.',
    ]);
    expect(cuts('Reviews averaged 4.9 stars. “Brilliant,” one said.')).toEqual([
      'Reviews averaged 4.9 stars.',
      'Reviews averaged 4.9 stars. “Brilliant,” one said.',
    ]);
    expect(cuts('Documents, e.g. the personal statement, came first. Done.')).toEqual([
      'Documents, e.g. the personal statement, came first.',
      'Documents, e.g. the personal statement, came first. Done.',
    ]);
    expect(cuts('See edufurther.com/help for more')).toEqual([]);
  });

  it('never ends a sentence on a title or abbreviation', () => {
    const cuts = (p: string) => sentenceEnds(p).map((e) => p.slice(0, e));
    for (const [p, first] of [
      ['Thanks to Dr. Okafor it worked. Done.', 'Thanks to Dr. Okafor it worked.'],
      ['Many chose U.S. universities. Done.', 'Many chose U.S. universities.'],
      ['She was No. 1 here. Done.', 'She was No. 1 here.'],
      ['Top schools, e.g. Harvard, came. Done.', 'Top schools, e.g. Harvard, came.'],
    ] as const) {
      expect(cuts(p)).toEqual([first, p]);
    }
  });

  it('cuts the same without Intl.Segmenter', () => {
    // A browser without it (Firefox before 125).
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined });
    try {
      const p = 'Goodness gave 4.5 hours a week. Thanks to Dr. Okafor it worked. Done.';
      expect(sentenceEnds(p).map((e) => p.slice(0, e))).toEqual([
        'Goodness gave 4.5 hours a week.',
        'Goodness gave 4.5 hours a week. Thanks to Dr. Okafor it worked.',
        p,
      ]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('leaves a letter that fits byte for byte as sent, decimals and all', () => {
    const body = [
      'To whom it may concern,',
      'Goodness gave 4.5 hours a week.  Reviews averaged 4.9 stars.',
    ];
    expect(letterParagraphs(withLetter(goodness(), body))).toEqual(body);
  });

  it('cuts an over-limit letter to an exact prefix of the server text, decimals intact', () => {
    const kept = 'Goodness gave 4.5 hours a week, e.g. on Wednesdays.  Reviews averaged 4.9 stars.';
    const cut = ' The 2.5 sessions a mentee booked on average beat last year.';
    const body = ['To whom it may concern,', long(12).join(' '), kept + cut];
    const p = letterParagraphs(withLetter(goodness(), body, wordCount(body) - 10));
    expect(p).toEqual(['To whom it may concern,', long(12).join(' '), kept]);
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
