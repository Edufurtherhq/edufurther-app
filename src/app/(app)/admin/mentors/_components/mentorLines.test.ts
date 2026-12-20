import { selfPauseLines } from './mentorLines';

describe('selfPauseLines: the Inactive Reason cell for a mentor’s own pause (decision 390)', () => {
  it('their reason, said about them, with the return date and who can resume', () => {
    expect(selfPauseLines('too_many_requests', null, '2027-01-04')).toEqual({
      text: 'More requests than they can take on',
      sub: 'Back Jan 4 · only they can resume',
      given: true,
    });
  });
  it('Other shows their words; no date reads not sure', () => {
    expect(selfPauseLines('other', 'New job in January', null)).toEqual({
      text: 'Other: “New job in January”',
      sub: 'Not sure when · only they can resume',
      given: true,
    });
  });
  it('a pause from before we asked, or a code we don’t know, says so in grey', () => {
    for (const code of [null, 'something_new'])
      expect(selfPauseLines(code, null, null)).toMatchObject({
        text: 'No reason: paused before we asked',
        given: false,
      });
  });
});
