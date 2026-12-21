import { isDailyRoom } from './sessionEnter';

describe('isDailyRoom', () => {
  it.each([
    ['https://edufurther.daily.co/room', true],
    ['https://edufurther-dev.daily.co/room?t=x', true],
    ['http://edufurther.daily.co/room', false],
    ['https://daily.co/room', false],
    ['https://edufurther.daily.co.evil.test/room', false],
    ['https://meet.google.com/abc', false],
    ['not a url', false],
  ])('%s → %s', (url, daily) => {
    expect(isDailyRoom(url)).toBe(daily);
  });
});
