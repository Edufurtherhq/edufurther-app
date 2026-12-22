import { matchesSearch } from './mentorList';
import { mentorRow as row } from './mentorTestFixtures';

describe('matchesSearch', () => {
  const chloe = row({ name: 'Chloé Dubois', email: 'chloe.d@example.com' });

  it('ignores case and accents, as every text search does', () => {
    expect(matchesSearch(chloe, 'chloe')).toBe(true);
    expect(matchesSearch(chloe, 'CHLOÉ')).toBe(true);
    expect(matchesSearch(chloe, '  dubois ')).toBe(true);
  });

  it('matches the email, and a blank search matches everyone', () => {
    expect(matchesSearch(chloe, 'chloe.d@')).toBe(true);
    expect(matchesSearch(chloe, '   ')).toBe(true);
    expect(matchesSearch(chloe, 'amaka')).toBe(false);
  });
});
