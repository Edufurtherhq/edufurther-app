import { THANK_YOU_COPY as COPY } from './thankYou';

describe('thank-you copy: a missing name never leaves a gap', () => {
  it('names when the invite has them', () => {
    expect(COPY.ask.title('Mariam')).toBe('Say thank you to Mariam');
    expect(COPY.ask.body('Chiamaka', 'Mariam')).toMatch(/^Hi Chiamaka, record a short video/);
    expect(COPY.done.title('Chiamaka')).toBe('Thank you, Chiamaka');
  });

  it('“your mentor” and no greeting when it doesn’t', () => {
    expect(COPY.ask.title(null)).toBe('Say thank you to your mentor');
    expect(COPY.ask.body(null, null)).toMatch(
      /^Record a short video, up to 60 seconds, about how your mentor helped you\./,
    );
    expect(COPY.done.title(null)).toBe('Thank you');
    expect(COPY.already.body(null)).toContain('saying thank you to your mentor.');
  });

  it('the send-by date as a calendar date, never moved a day', () => {
    expect(COPY.ask.sendBy('2026-12-20')).toBe('Please send it by December 20.');
  });

  it('rate limited: the minutes when known', () => {
    expect(COPY.problems.rateLimited(10)).toContain('wait 10 minutes');
    expect(COPY.problems.rateLimited(1)).toContain('wait 1 minute,');
    expect(COPY.problems.rateLimited(null)).toContain('a few minutes');
  });
});
