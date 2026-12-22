import { coverFor } from './cover';
import {
  clampFocus,
  firstNameOf,
  focusVars,
  fullName,
  nameInitials,
  nameShort,
  personCover,
  personInitials,
  shortName,
} from './person';

describe('fullName', () => {
  it('joins first and last with one space', () => {
    expect(fullName('Kemi', 'Okafor')).toBe('Kemi Okafor');
  });
  it('trims each part, so no double or trailing space', () => {
    expect(fullName('  Kemi ', ' Okafor  ')).toBe('Kemi Okafor');
    expect(fullName('Kemi ', ' ')).toBe('Kemi');
  });
  it('drops an empty or missing part', () => {
    expect(fullName('', 'Okafor')).toBe('Okafor');
    expect(fullName('Kemi', null)).toBe('Kemi');
    expect(fullName(undefined, 'Okafor')).toBe('Okafor');
  });
  it('both empty: an empty string', () => {
    expect(fullName('', '')).toBe('');
    expect(fullName('  ', null)).toBe('');
    expect(fullName(null, undefined)).toBe('');
  });
});

describe('nameInitials', () => {
  it('first word and the rest, as a saved name splits', () => {
    expect(nameInitials('Kemi Okafor')).toBe('KO');
    expect(nameInitials('Chiamaka Ngozi Obi')).toBe('CN');
    expect(nameInitials('Kemi O.')).toBe('KO');
  });
  it('matches personInitials on the saved first and last names', () => {
    expect(nameInitials('  chiamaka   ngozi obi ')).toBe(personInitials('Chiamaka', 'Ngozi Obi'));
  });
  it('one word: its letter; blank: the fallback, else empty', () => {
    expect(nameInitials('Kemi')).toBe('K');
    expect(nameInitials('  ', 'ada@x.test')).toBe('A');
    expect(nameInitials(null)).toBe('');
  });
});

describe('nameShort', () => {
  it('first word, then the first letter of the rest, as saved names shorten', () => {
    expect(nameShort('Kemi Okafor')).toBe('Kemi O.');
    expect(nameShort('Kemi Ngozi Okafor')).toBe('Kemi N.');
    expect(nameShort('  kemi   okafor ')).toBe('kemi O.');
  });
  it('one word: that word; blank or missing: empty', () => {
    expect(nameShort('Kemi')).toBe('Kemi');
    expect(nameShort('   ')).toBe('');
    expect(nameShort(null)).toBe('');
  });
});

describe('firstNameOf', () => {
  it('the first word of a full name', () => {
    expect(firstNameOf('Kemi Okafor')).toBe('Kemi');
    expect(firstNameOf('Chiamaka Ngozi Obi')).toBe('Chiamaka');
  });
  it('ignores outer and repeated spaces', () => {
    expect(firstNameOf('  Kemi   Okafor ')).toBe('Kemi');
  });
  it('one word: that word; blank or missing: empty', () => {
    expect(firstNameOf('Kemi')).toBe('Kemi');
    expect(firstNameOf('   ')).toBe('');
    expect(firstNameOf('')).toBe('');
    expect(firstNameOf(null)).toBe('');
  });
});

describe('personInitials', () => {
  it('first and last: two letters, upper case', () => {
    expect(personInitials('grace', 'eze')).toBe('GE');
  });
  it('one name: its first letter', () => {
    expect(personInitials('Grace', '')).toBe('G');
    expect(personInitials(null, 'Eze')).toBe('E');
  });
  it('no name: the fallback’s first letter, else empty', () => {
    expect(personInitials('', ' ', 'ada@example.com')).toBe('A');
    expect(personInitials(undefined, undefined)).toBe('');
  });
});

describe('clampFocus and focusVars', () => {
  it('clamps to 0–1 and drops malformed points', () => {
    expect(clampFocus({ x: -1, y: 2 })).toEqual({ x: 0, y: 1 });
    expect(clampFocus({ x: Number.NaN, y: 0.5 })).toBeNull();
    expect(clampFocus(null)).toBeNull();
  });
  it('turns a point into the crop variables', () => {
    expect(focusVars({ x: 0.5, y: 0.25 })).toEqual({
      '--avatar-x': '50.0%',
      '--avatar-y': '25.0%',
    });
    expect(focusVars(null)).toEqual({});
  });
});

describe('personCover', () => {
  it('the chosen cover, else the id’s', () => {
    expect(personCover('u1', 'sky')).toBe('sky');
    expect(personCover('u1', null)).toBe(coverFor('u1'));
  });
});

describe('shortName', () => {
  it('first name and last initial; the first name alone; nothing without one', () => {
    expect(shortName('Chiamaka', 'okafor')).toBe('Chiamaka O.');
    expect(shortName(' Tunde ', null)).toBe('Tunde');
    expect(shortName(null, 'Okafor')).toBe('');
    expect(shortName('', '')).toBe('');
  });
});
