import type { WrapLetter } from '@/lib/api/data/wraps';
import { goodness, light } from '../sceneTestKit';
import {
  BODY_PX,
  LETTER_MAX_WORDS,
  bodyPx,
  letterParagraphs,
  lineCount,
  sentences,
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

  it('splits sentences after their closing mark and any closing quote', () => {
    expect(sentences('One. “Two,” she said. Three? Four!')).toEqual([
      'One.',
      '“Two,” she said.',
      'Three?',
      'Four!',
    ]);
    expect(sentences('2,160 minutes, much of it midweek. 6 came back')).toEqual([
      '2,160 minutes, much of it midweek.',
      '6 came back',
    ]);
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
