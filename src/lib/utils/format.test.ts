import { REVIEW_COPY } from '@/lib/copy/profile';
import {
  formatDuration,
  formatLetterDate,
  formatMonthYear,
  formatDecimal,
  formatLongDay,
  formatShortDate,
  monthName,
  timeAgo,
  viewerZone,
  weekdayName,
} from './format';
import { newestFirst } from './reviewable';

describe('formatShortDate', () => {
  it('"Sep 19", read in the zone it is given', () => {
    // 23:30 UTC on the 19th is already the 20th in Lagos (UTC+1).
    expect(formatShortDate('2026-09-19T23:30:00Z', 'UTC')).toBe('Sep 19');
    expect(formatShortDate('2026-09-19T23:30:00Z', 'Africa/Lagos')).toBe('Sep 20');
    expect(formatShortDate('2026-09-20T00:30:00Z', 'America/New_York')).toBe('Sep 19');
  });

  it('without a zone, this device’s', () => {
    const at = '2026-10-12T12:00:00Z';
    expect(formatShortDate(at)).toBe(
      new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    );
  });
});

describe('newestFirst', () => {
  it('orders by time, not by text, and leaves the input alone', () => {
    const list = [
      { id: 'a', startsAt: '2026-09-10T15:00:00Z' },
      // Later, though its text sorts first.
      { id: 'b', startsAt: '2026-09-19T08:00:00-05:00' },
      { id: 'c', startsAt: '2026-09-19T12:00:00Z' },
    ];
    expect(newestFirst(list).map((s) => s.id)).toEqual(['b', 'c', 'a']);
    expect(list.map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('REVIEW_COPY.dueBody', () => {
  const at = '2026-09-19T15:00:00Z';
  it('names the day and the session type', () => {
    expect(REVIEW_COPY.dueBody({ startsAt: at, typeName: 'SOP review' }, 'UTC')).toBe(
      'Your review on Sep 19 (SOP review) helps other mentees choose, and takes about a minute.',
    );
  });
  it('no brackets without a type name', () => {
    expect(REVIEW_COPY.dueBody({ startsAt: at, typeName: '  ' }, 'UTC')).toBe(
      'Your review on Sep 19 helps other mentees choose, and takes about a minute.',
    );
  });
  it('the plain line while no session is known', () => {
    expect(REVIEW_COPY.dueBody(null, 'UTC')).toBe(
      'Your review helps other mentees choose, and takes about a minute.',
    );
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-11-09T12:00:00Z');
  it.each([
    ['2026-11-09T11:59:40Z', 'just now'],
    ['2026-11-09T11:58:00Z', '2 minutes ago'],
    ['2026-11-09T11:59:00Z', '1 minute ago'],
    ['2026-11-09T10:30:00Z', '1 hour ago'],
    ['2026-11-06T12:00:00Z', '3 days ago'],
    ['not a date', 'just now'],
  ])('%s → %s', (at, want) => {
    expect(timeAgo(at, now)).toBe(want);
  });
});

describe('viewerZone', () => {
  it('is the account’s zone, else the device’s', () => {
    expect(viewerZone('Africa/Lagos', 'Europe/London')).toBe('Africa/Lagos');
    expect(viewerZone(null, 'Europe/London')).toBe('Europe/London');
    expect(viewerZone(undefined, 'Europe/London')).toBe('Europe/London');
  });
});

describe('formatDuration', () => {
  it('minutes under an hour, hours under two days, then days', () => {
    expect(formatDuration(20)).toBe('1 min');
    expect(formatDuration(45 * 60)).toBe('45 min');
    expect(formatDuration(5400)).toBe('1.5 h');
    expect(formatDuration(47 * 3600)).toBe('47 h');
    expect(formatDuration(86_400 * 2)).toBe('2 days');
    expect(formatDuration(259_200)).toBe('3 days');
    expect(formatDuration(86_400 * 2.25)).toBe('2.3 days');
  });
});

describe('formatLongDay', () => {
  it('a calendar date as "December 20", never moved a day by a zone', () => {
    expect(formatLongDay('2026-12-20')).toBe('December 20');
    expect(formatLongDay('2027-01-01')).toBe('January 1');
    expect(formatLongDay('not a date')).toBe('not a date');
  });
});

describe('formatLetterDate', () => {
  it('dates a letter day first, long or short, without moving the day', () => {
    expect(formatLetterDate('2026-12-01')).toBe('1 December 2026');
    expect(formatLetterDate('2026-12-01T00:00:00Z', 'short')).toBe('1 Dec 2026');
    expect(formatLetterDate('soon')).toBe('soon');
  });
});

describe('wrap date and number helpers', () => {
  it('formatMonthYear: "Sept 2024" short, "September 2024" long, in UTC', () => {
    expect(formatMonthYear('2024-09-13')).toBe('Sept 2024');
    expect(formatMonthYear('2024-09-01', 'long')).toBe('September 2024');
    expect(formatMonthYear('soon')).toBe('soon');
  });

  it('formatDecimal: separators, at most the given decimals', () => {
    expect(formatDecimal(2160)).toBe('2,160');
    expect(formatDecimal(33.6)).toBe('33.6');
    expect(formatDecimal(2.5)).toBe('2.5');
    expect(formatDecimal(36)).toBe('36');
  });
});

describe('monthName / weekdayName', () => {
  it('names a month by its number, at each width', () => {
    expect(monthName(1)).toBe('January');
    expect(monthName(11, 'short')).toBe('Nov');
    expect(monthName(9, 'short')).toBe('Sep');
    expect(monthName(2, 'narrow')).toBe('F');
  });

  it('names an ISO weekday, Monday first', () => {
    expect(weekdayName(1)).toBe('Monday');
    expect(weekdayName(3)).toBe('Wednesday');
    expect(weekdayName(7, 'short')).toBe('Sun');
    expect(weekdayName(6, 'narrow')).toBe('S');
  });
});

describe('timeSpan', () => {
  const z = 'Africa/Lagos';
  it('shares am/pm once when both ends have it; keeps both across noon', async () => {
    const { timeSpan } = await import('./format');
    expect(timeSpan('2026-12-15T15:00:00Z', '2026-12-15T15:45:00Z', z)).toBe('4:00 to 4:45 pm');
    expect(timeSpan('2026-12-15T10:30:00Z', '2026-12-15T11:30:00Z', z, ' – ')).toBe(
      '11:30 am – 12:30 pm',
    );
  });
  it('without shareHalf, every end keeps its own', async () => {
    const { timeSpan } = await import('./format');
    expect(timeSpan('2026-12-15T16:00:00Z', '2026-12-15T17:00:00Z', z, ' to ', false)).toBe(
      '5:00 pm to 6:00 pm',
    );
  });
});
