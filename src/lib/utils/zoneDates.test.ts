import {
  calendarDaysBetween,
  formatDecimal,
  formatInZone,
  formatShortDate,
  minutesBetween,
  weekdayIn,
} from './format';
import { dayKey, zoneDate } from './slots';
import { isRenderableZone } from './timezones';

const NY = 'America/New_York';

describe('calendarDaysBetween', () => {
  it('counts calendar days, positive forward and negative back', () => {
    expect(calendarDaysBetween('2026-10-20T12:00:00Z', '2026-10-27T12:00:00Z', 'UTC')).toBe(7);
    expect(calendarDaysBetween('2026-10-27T12:00:00Z', '2026-10-20T12:00:00Z', 'UTC')).toBe(-7);
    expect(calendarDaysBetween('2026-10-27T01:00:00Z', '2026-10-27T22:00:00Z', 'UTC')).toBe(0);
  });

  it('two minutes across midnight are a day apart; 23 hours on one day are not', () => {
    expect(calendarDaysBetween('2026-10-26T23:59:00Z', '2026-10-27T00:01:00Z', 'UTC')).toBe(1);
    expect(calendarDaysBetween('2026-10-27T00:00:00Z', '2026-10-27T23:59:59Z', 'UTC')).toBe(0);
  });

  it('reads the day in the zone it is given', () => {
    // 23:30Z on the 26th is already the 27th in Lagos (UTC+1).
    const late = '2026-10-26T23:30:00Z';
    const noon = '2026-10-27T12:00:00Z';
    expect(calendarDaysBetween(late, noon, 'UTC')).toBe(1);
    expect(calendarDaysBetween(late, noon, 'Africa/Lagos')).toBe(0);
    // An hour that crosses midnight at UTC+14 and not at UTC−11.
    const a = '2026-10-27T09:30:00Z';
    const b = '2026-10-27T10:30:00Z';
    expect(calendarDaysBetween(a, b, 'Pacific/Kiritimati')).toBe(1);
    expect(calendarDaysBetween(a, b, 'Pacific/Pago_Pago')).toBe(0);
  });

  it('a 23-hour spring-forward day and a 25-hour fall-back day are one day each', () => {
    // New York springs forward on 8 Mar 2026 and falls back on 1 Nov 2026.
    expect(calendarDaysBetween('2026-03-07T12:00:00-05:00', '2026-03-08T12:00:00-04:00', NY)).toBe(
      1,
    );
    expect(calendarDaysBetween('2026-03-08T00:30:00-05:00', '2026-03-08T23:30:00-04:00', NY)).toBe(
      0,
    );
    // 24h40m apart, both on 1 Nov.
    expect(calendarDaysBetween('2026-11-01T00:10:00-04:00', '2026-11-01T23:50:00-05:00', NY)).toBe(
      0,
    );
    expect(calendarDaysBetween('2026-10-31T12:00:00-04:00', '2026-11-02T12:00:00-05:00', NY)).toBe(
      2,
    );
  });

  it('crosses a year end and a leap day', () => {
    expect(calendarDaysBetween('2026-12-31T12:00:00Z', '2027-01-01T12:00:00Z', 'UTC')).toBe(1);
    expect(calendarDaysBetween('2028-02-28T12:00:00Z', '2028-03-01T12:00:00Z', 'UTC')).toBe(2);
  });

  it('takes a Date or an ISO string', () => {
    const now = new Date('2026-10-27T12:00:00Z');
    expect(calendarDaysBetween(now, '2026-10-30T08:00:00Z', 'UTC')).toBe(3);
    expect(calendarDaysBetween('2026-10-24T08:00:00Z', now, 'UTC')).toBe(3);
  });

  it('throws on a zone Intl does not know, as Intl does', () => {
    expect(() =>
      calendarDaysBetween('2026-10-27T12:00:00Z', '2026-10-28T12:00:00Z', 'Mars/Base'),
    ).toThrow(RangeError);
  });
});

describe('dayKey and zoneDate', () => {
  it('YYYY-MM-DD in the zone, zero-padded, whatever a locale lays out', () => {
    expect(dayKey('2026-01-05T12:00:00Z', 'UTC')).toBe('2026-01-05');
    expect(dayKey('2026-01-05T23:30:00Z', 'Africa/Lagos')).toBe('2026-01-06');
    expect(dayKey(new Date('2026-01-05T03:00:00Z'), 'America/Los_Angeles')).toBe('2026-01-04');
    expect(zoneDate('2026-03-08T07:30:00Z', NY)).toEqual({ year: 2026, month: 3, day: 8 });
  });

  it('midnight belongs to the new day', () => {
    expect(dayKey('2026-10-27T00:00:00Z', 'UTC')).toBe('2026-10-27');
    expect(dayKey('2026-10-26T23:59:59.999Z', 'UTC')).toBe('2026-10-26');
  });
});

describe('minutesBetween', () => {
  it('minutes from one instant to the next, negative when the second is earlier', () => {
    expect(minutesBetween('2026-10-27T12:00:00Z', '2026-10-27T12:45:00Z')).toBe(45);
    expect(minutesBetween(new Date('2026-10-27T12:45:00Z'), '2026-10-27T12:00:00Z')).toBe(-45);
    expect(minutesBetween(Date.parse('2026-10-27T12:00:00Z'), '2026-10-27T12:00:30Z')).toBe(0.5);
  });
});

describe('formatInZone and weekdayIn', () => {
  const late = '2026-10-12T23:30:00Z';
  it('reads the instant in the zone', () => {
    expect(weekdayIn(late, 'UTC')).toBe('Mon');
    expect(weekdayIn(late, 'Africa/Lagos')).toBe('Tue');
    expect(weekdayIn(late, 'Africa/Lagos', 'long')).toBe('Tuesday');
    expect(formatInZone(late, 'Africa/Lagos', { month: 'short', day: 'numeric' })).toBe('Oct 13');
  });
});

describe('formatShortDate year', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  it('always: with the year', () => {
    expect(formatShortDate('2026-10-04T12:00:00Z', 'UTC', { year: 'always' })).toBe('Oct 4, 2026');
  });
  it('auto: the year only when it is not this one, in that zone', () => {
    expect(formatShortDate('2026-06-01T12:00:00Z', 'UTC', { year: 'auto', now })).toBe('Jun 1');
    expect(formatShortDate('2027-01-05T12:00:00Z', 'UTC', { year: 'auto', now })).toBe(
      'Jan 5, 2027',
    );
    // 23:30Z on 31 Dec is already 2027 in Lagos.
    const eve = '2026-12-31T23:30:00Z';
    const morning = new Date('2026-12-31T12:00:00Z');
    expect(formatShortDate(eve, 'UTC', { year: 'auto', now: morning })).toBe('Dec 31');
    expect(formatShortDate(eve, 'Africa/Lagos', { year: 'auto', now: morning })).toBe(
      'Jan 1, 2027',
    );
  });
});

describe('formatDecimal', () => {
  it('separators and at most the given decimals', () => {
    expect(formatDecimal(2160)).toBe('2,160');
    expect(formatDecimal(33.64)).toBe('33.6');
    expect(formatDecimal(5)).toBe('5');
    expect(formatDecimal(1.256, 2)).toBe('1.26');
    expect(formatDecimal(1.256, 0)).toBe('1');
    // The cached formatter per digits keeps them apart.
    expect(formatDecimal(1.256)).toBe('1.3');
  });
});

describe('isRenderableZone', () => {
  it('true for a zone Intl reads, false for anything else', () => {
    expect(isRenderableZone('Africa/Lagos')).toBe(true);
    expect(isRenderableZone('UTC')).toBe(true);
    expect(isRenderableZone('Mars/Olympus_Mons')).toBe(false);
    expect(isRenderableZone('')).toBe(false);
  });
});
