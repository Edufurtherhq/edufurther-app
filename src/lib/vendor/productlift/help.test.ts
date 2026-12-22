// @vitest-environment node
import { memberShortName } from './help';

describe('memberShortName', () => {
  it('shortens a typed full name as saved names are', () => {
    expect(memberShortName('Kemi Okafor')).toBe('Kemi O.');
    expect(memberShortName('Kemi Ngozi Okafor')).toBe('Kemi N.');
    expect(memberShortName('Kemi')).toBe('Kemi');
  });
  it('no name: "A member"', () => {
    expect(memberShortName('  ')).toBe('A member');
  });
});
