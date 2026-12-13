import { lastWord } from './words';

describe('lastWord', () => {
  it('sets a line’s last word apart', () => {
    expect(lastWord('Document review')).toEqual(['Document ', 'review']);
    expect(lastWord('Scholarship & funding guidance')).toEqual([
      'Scholarship & funding ',
      'guidance',
    ]);
    expect(lastWord('  Mentees from across Africa…  ')).toEqual([
      'Mentees from across ',
      'Africa…',
    ]);
    expect(lastWord('Visas')).toEqual(['', 'Visas']);
  });
});
