import {
  filtersActive,
  NO_SESSION_FILTERS,
  presetDays,
  sessionSearch,
  withStatus,
} from './sessionFilters';

const NOW = new Date('2026-12-15T23:30:00Z');

describe('the session filters', () => {
  it('presets are whole days counted from today', () => {
    expect(presetDays('all', '2026-12-15')).toBeNull();
    expect(presetDays('today', '2026-12-15')).toEqual(['2026-12-15', '2026-12-15']);
    expect(presetDays('next7', '2026-12-15')).toEqual(['2026-12-15', '2026-12-21']);
    expect(presetDays('last7', '2026-12-15')).toEqual(['2026-12-09', '2026-12-15']);
    expect(presetDays('last30', '2026-12-15')).toEqual(['2026-11-16', '2026-12-15']);
  });

  it('today is the admin’s own, and the dates go out with their offset', () => {
    // 11:30 pm UTC is already Wednesday in Lagos.
    expect(sessionSearch('amara', 'today', 'Africa/Lagos', NOW)).toEqual({
      q: 'amara',
      dateFrom: '2026-12-16T00:00:00.000+01:00',
      dateTo: '2026-12-16T23:59:59.999+01:00',
    });
    expect(sessionSearch('', 'all', 'Africa/Lagos', NOW)).toEqual({
      q: '',
      dateFrom: null,
      dateTo: null,
    });
  });

  it('Awaiting approval sorts by waiting longest; leaving it puts that sort back', () => {
    const on = withStatus(NO_SESSION_FILTERS, 'pending');
    expect(on).toMatchObject({ status: 'pending', sort: 'waiting_longest' });
    expect(withStatus(on, 'confirmed')).toMatchObject({
      status: 'confirmed',
      sort: 'newest_booking',
    });
    expect(withStatus(on, null).sort).toBe('newest_booking');
    // A sort the admin chose themselves stays.
    const own = { ...NO_SESSION_FILTERS, sort: 'starts_soonest' as const };
    expect(withStatus(own, 'completed').sort).toBe('starts_soonest');
  });

  it('anything picked or typed makes the filters active', () => {
    expect(filtersActive('', NO_SESSION_FILTERS)).toBe(false);
    expect(filtersActive(' x ', NO_SESSION_FILTERS)).toBe(true);
    expect(filtersActive('', { ...NO_SESSION_FILTERS, date: 'today' })).toBe(true);
    expect(filtersActive('', withStatus(NO_SESSION_FILTERS, 'noShow'))).toBe(true);
  });
});
