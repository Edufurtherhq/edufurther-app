import { formatInZone, formatLetterDate, formatLongDay, formatTenths } from './format';

// The hand-rolled labels these helpers replaced, kept here as the reference.
const old = {
  dayMonth: (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }),
  dayHeading: (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }),
  cellLabel: (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }),
};

const DATES = ['2026-01-01', '2026-09-07', '2026-10-12', '2026-12-31', '2028-02-29'];

describe('formatLetterDate without the year', () => {
  it('"1 Jan", byte for byte the old admin label', () => {
    expect(formatLetterDate('2026-01-01', 'short', { year: false })).toBe('1 Jan');
    for (const d of DATES)
      expect(formatLetterDate(d, 'short', { year: false })).toBe(old.dayMonth(d));
  });
  it('keeps the year by default', () => {
    expect(formatLetterDate('2026-11-12', 'short')).toBe('12 Nov 2026');
  });
});

describe('formatLongDay with the weekday', () => {
  it('"Monday, Oct 12" short and "Monday, October 12" long, as the old labels', () => {
    expect(formatLongDay('2026-10-12', { weekday: true, month: 'short' })).toBe('Monday, Oct 12');
    expect(formatLongDay('2026-10-12', { weekday: true })).toBe('Monday, October 12');
    for (const d of DATES) {
      expect(formatLongDay(d, { weekday: true, month: 'short' })).toBe(old.dayHeading(d));
      expect(formatLongDay(d, { weekday: true })).toBe(old.cellLabel(d));
    }
  });
  it('without options, as before', () => {
    expect(formatLongDay('2026-12-20')).toBe('December 20');
    expect(formatLongDay('not a date')).toBe('not a date');
  });
});

describe('cached formatters', () => {
  it('formatInZone keeps zones and options apart', () => {
    const at = '2026-10-12T23:30:00Z';
    expect(formatInZone(at, 'UTC', { day: 'numeric' })).toBe('12');
    expect(formatInZone(at, 'Africa/Lagos', { day: 'numeric' })).toBe('13');
    expect(formatInZone(at, 'UTC', { month: 'short' })).toBe('Oct');
    expect(formatInZone(at, 'UTC', { day: 'numeric' })).toBe('12');
  });
  it('formatTenths', () => {
    expect(formatTenths(5)).toBe('5.0');
    expect(formatTenths(1900)).toBe('1,900.0');
  });
});
