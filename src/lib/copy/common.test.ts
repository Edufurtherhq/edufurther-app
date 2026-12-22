import { describe, expect, it } from 'vitest';
import { plural, pluralWord } from './common';

describe('plural', () => {
  it('says the count and the word, singular at exactly one', () => {
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(3, 'day')).toBe('3 days');
    expect(plural(0, 'day')).toBe('0 days');
  });

  it('takes an irregular plural', () => {
    expect(plural(1, 'match', 'matches')).toBe('1 match');
    expect(plural(2, 'match', 'matches')).toBe('2 matches');
  });
});

describe('pluralWord', () => {
  it('says the word alone, singular at exactly one', () => {
    expect(pluralWord(1, 'session')).toBe('session');
    expect(pluralWord(2, 'session')).toBe('sessions');
    expect(pluralWord(0, 'session')).toBe('sessions');
  });

  it('takes an irregular plural', () => {
    expect(pluralWord(1, 'your mentor', 'the mentor on each')).toBe('your mentor');
    expect(pluralWord(4, 'your mentor', 'the mentor on each')).toBe('the mentor on each');
  });
});
