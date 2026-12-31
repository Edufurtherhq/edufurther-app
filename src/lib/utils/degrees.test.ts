import { MOCK_DEGREE_LEVELS } from '@/lib/api/mock/entries';
import { DEGREES, degreeFromSaved, educationPatch, levelCodeFor, yearToDate } from './degrees';

describe('degrees', () => {
  it('each offered degree maps to its catalog level; Other to none', () => {
    expect(levelCodeFor('PhD')).toBe('doctorate');
    expect(levelCodeFor('MEng')).toBe('masters');
    expect(levelCodeFor('MBA')).toBe('masters');
    expect(levelCodeFor('BA')).toBe('bachelors');
    expect(levelCodeFor('Other')).toBeNull();
    expect(levelCodeFor('LLM')).toBeUndefined();
  });

  it('every degree offered has a level the catalog lists', () => {
    const codes = MOCK_DEGREE_LEVELS.map((l) => l.code);
    expect(codes).toEqual(['diploma', 'bachelors', 'masters', 'doctorate']);
    for (const d of DEGREES.filter((x) => x !== 'Other')) expect(codes).toContain(levelCodeFor(d));
  });

  it('an edit that changes the degree sends its level too, even an unchanged one', () => {
    const msc = { degree_abbreviation: 'MSc', degree_level_id: 'dl-masters', study_course: 'Law' };
    // "MPH" isn't in the server's list: without the level, it would clear it.
    expect(educationPatch(msc, { ...msc, degree_abbreviation: 'MPH' })).toEqual({
      degree_abbreviation: 'MPH',
      degree_level_id: 'dl-masters',
    });
    expect(educationPatch(msc, { ...msc, study_course: 'Economics' })).toEqual({
      study_course: 'Economics',
    });
  });

  it('a saved abbreviation is kept as is; none reads as Other', () => {
    expect(degreeFromSaved('LLM')).toBe('LLM');
    expect(degreeFromSaved(null)).toBe('Other');
  });

  it('a year becomes Jan 1; a saved date keeps its month and day while its year stands', () => {
    expect(yearToDate(2024, null)).toBe('2024-01-01');
    expect(yearToDate(2023, '2023-08-15')).toBe('2023-08-15');
    expect(yearToDate(2024, '2023-08-15')).toBe('2024-01-01');
  });
});
