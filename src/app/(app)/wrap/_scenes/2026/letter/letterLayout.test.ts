import { goodness } from '../sceneTestKit';
import { airmailBands, gradientLine, layoutLetter, wrapLines } from './letterLayout';
import { letterFrame, letterView, psBody } from './letterView';

// A fixed-pitch measure: 6px a character.
const measure = (s: string) => s.length * 6;

describe('wrapLines', () => {
  it('breaks between words at the width', () => {
    expect(wrapLines('aaa bbb ccc', 42, measure)).toEqual(['aaa bbb', 'ccc']);
  });
  it('keeps a word wider than the line on its own line', () => {
    expect(wrapLines('aaaaaaaaaa b', 30, measure)).toEqual(['aaaaaaaaaa', 'b']);
  });
  it('leaves room on the first line for an indent', () => {
    expect(wrapLines('aaa bbb', 48, measure, 12)).toEqual(['aaa', 'bbb']);
  });
  it('gives one empty line for empty text', () => {
    expect(wrapLines('', 100, measure)).toEqual(['']);
  });
});

describe('layoutLetter', () => {
  const base = {
    paragraphs: ['To whom it may concern,', 'one two three'],
    measureBody: measure,
    psMarkWidth: 24,
    monoLine: 12,
    thanksLine: 11,
  };
  it('stacks the card as the screen does', () => {
    const L = layoutLetter({ ...base, ps: null });
    expect(L.headTop).toBe(98);
    expect(L.labelTop).toBe(98 + 14 + 12);
    expect(L.paragraphs[0]?.top).toBe(L.labelTop + 12 + 10);
    expect(L.paragraphs[1]?.top).toBeCloseTo((L.paragraphs[0]?.top ?? 0) + 17.4 + 5);
    expect(L.signoffH).toBe(92);
    expect(L.ps).toBeNull();
    // The keepsake has no press-and-hold hint: nothing below the card.
    expect(L).not.toHaveProperty('hintTop');
  });
  it('adds the P.S. under a rule', () => {
    const L = layoutLetter({ ...base, ps: 'Watch this space.' });
    expect(L.ps?.ruleTop).toBe(L.signoffTop + L.signoffH + 10);
    expect(L.ps?.lines).toEqual(['Watch this space.']);
    expect(L).not.toHaveProperty('hintTop');
  });
});

describe('airmail stripe', () => {
  it('repeats blue, white, gold, white, mint, white every 51px', () => {
    const b = airmailBands(60);
    expect(b.map((x) => x.role).slice(0, 7)).toEqual([
      'blue',
      'white',
      'gold',
      'white',
      'mint',
      'white',
      'blue',
    ]);
    expect(b.at(-1)).toEqual({ from: 51, to: 60, role: 'blue' });
  });
  it('runs the 135deg gradient line corner to corner', () => {
    expect(gradientLine(354, 8).length).toBeCloseTo((354 + 8) * Math.SQRT1_2);
  });
});

describe('letterView', () => {
  it('drops the server P.S. prefix, which the page draws bold', () => {
    expect(psBody('P.S. Goodness has set out to mentor.')).toBe('Goodness has set out to mentor.');
    expect(psBody(null)).toBeNull();
    expect(psBody('P.S.')).toBeNull();
  });
  it('reads the page from the letter', () => {
    const v = letterView(goodness());
    expect(v.dated).toBe('1 Dec 2026');
    expect(v.paragraphs[0]).toBe('To whom it may concern,');
    expect(v.thanks).toMatch(/^With thanks from \d+ mentees?$/);
  });
  it('fades the hint in, and out once sealed', () => {
    expect(letterFrame(1, false).hintOpacity).toBe(1);
    expect(letterFrame(1, true).hintOpacity).toBe(0);
    expect(letterFrame(0, false).cardY).toBe(20);
  });
});
