import { loadZoneData } from '@/lib/vendor/tz/zoneData';
import {
  dayBounds,
  COMMON_ZONES,
  MAX_RESULTS,
  canonicalZone,
  offsetOf,
  searchZones,
  zoneLabel,
  zoneRows,
} from './timezones';

const at = new Date('2026-01-15T12:00:00Z');

describe('zoneLabel', () => {
  it('keeps the labels other screens already show', () => {
    expect(zoneLabel('Africa/Lagos')).toBe('Lagos (WAT)');
    expect(zoneLabel('America/New_York')).toBe('New York (ET)');
    expect(zoneLabel('Asia/Kolkata')).toBe('India (IST)');
  });
  it('names African zones Intl has no short name for, and any other zone by city', () => {
    expect(zoneLabel('Africa/Accra')).toBe('Accra (GMT)');
    expect(zoneLabel('Africa/Douala')).toBe('Douala (WAT)');
    expect(zoneLabel('Africa/Johannesburg')).toBe('Johannesburg (SAST)');
    expect(zoneLabel('Asia/Tokyo')).toMatch(/^Tokyo/);
  });
});

describe('offsetOf', () => {
  it('is the live GMT offset, GMT+0 for GMT itself', () => {
    expect(offsetOf('Africa/Lagos', at)).toBe('GMT+1');
    expect(offsetOf('Africa/Accra', at)).toBe('GMT+0');
    expect(offsetOf('Asia/Kolkata', at)).toBe('GMT+5:30');
  });
});

describe('with the dataset', () => {
  it('finds a zone by country, city, abbreviation or offset, accents ignored', async () => {
    const rows = zoneRows(await loadZoneData(), at);
    const ids = (q: string) => searchZones(rows, q).map((r) => r.id);
    expect(ids('Ghana')).toContain('Africa/Accra');
    expect(ids('cameroon')).toContain('Africa/Douala');
    expect(ids('Nigeria')).toContain('Africa/Lagos');
    expect(ids('Kumasi')).toContain('Africa/Accra');
    expect(ids('yaounde')).toContain('Africa/Douala');
    expect(ids('WAT')).toContain('Africa/Lagos');
    expect(ids('gmt+1 nigeria')).toEqual(['Africa/Lagos']);
    expect(searchZones(rows, 'zzzz')).toEqual([]);
  });
  it('covers every common zone, caps results and sorts by offset', async () => {
    const rows = zoneRows(await loadZoneData(), at);
    for (const id of COMMON_ZONES) expect(rows.some((r) => r.id === id)).toBe(true);
    expect(searchZones(rows, 'a').length).toBe(MAX_RESULTS);
    const mins = searchZones(rows, 'africa').map((r) => r.minutes);
    expect(mins).toEqual([...mins].sort((a, b) => a - b));
  });
  it('always has a UTC row, and a row for a saved zone the dataset lacks', async () => {
    const rows = zoneRows(await loadZoneData(), at, ['Etc/GMT+5']);
    expect(rows.some((r) => r.id === 'UTC')).toBe(true);
    expect(rows.some((r) => r.id === 'Etc/GMT+5')).toBe(true);
  });
  it('reads an old alias as its canonical zone', async () => {
    expect(canonicalZone('Asia/Calcutta', await loadZoneData())).toBe('Asia/Kolkata');
    expect(canonicalZone('Africa/Lagos', null)).toBe('Africa/Lagos');
    // Without the dataset too: other screens label a Chrome device zone the same way.
    expect(canonicalZone('Asia/Calcutta', null)).toBe('Asia/Kolkata');
    expect(zoneLabel('Asia/Calcutta')).toBe('India (IST)');
  });
});

describe('without the dataset', () => {
  it('falls back to the browser’s list, searchable by city', () => {
    const rows = zoneRows(null, at);
    expect(rows.length).toBeGreaterThan(300);
    expect(searchZones(rows, 'accra').map((r) => r.id)).toContain('Africa/Accra');
  });
});

describe('zoneAbbr', () => {
  it('Africa’s own short names, Intl’s elsewhere, at that instant', async () => {
    const { zoneAbbr } = await import('./timezones');
    expect(zoneAbbr('Africa/Lagos')).toBe('WAT');
    expect(zoneAbbr('Africa/Nairobi')).toBe('EAT');
    expect(zoneAbbr('Europe/London', new Date('2026-12-15T12:00:00Z'))).toBe('GMT');
    expect(zoneAbbr('Europe/London', new Date('2026-07-15T12:00:00Z'))).toBe('GMT+1');
    expect(zoneAbbr('America/New_York', new Date('2026-12-15T12:00:00Z'))).toBe('EST');
  });
});

describe('dayBounds', () => {
  it('the start of the first day and the end of the last, with the zone’s offset', () => {
    expect(dayBounds('2026-12-15', '2026-12-21', 'Africa/Lagos')).toEqual({
      from: '2026-12-15T00:00:00.000+01:00',
      to: '2026-12-21T23:59:59.999+01:00',
    });
    expect(dayBounds('2026-12-15', '2026-12-15', 'UTC').from).toBe('2026-12-15T00:00:00.000+00:00');
    expect(dayBounds('2026-12-15', '2026-12-15', 'Asia/Kolkata').to).toBe(
      '2026-12-15T23:59:59.999+05:30',
    );
  });

  it('each end takes its own offset across a DST change', () => {
    // New York leaves EDT (-4) for EST (-5) on Nov 1, 2026.
    expect(dayBounds('2026-10-31', '2026-11-02', 'America/New_York')).toEqual({
      from: '2026-10-31T00:00:00.000-04:00',
      to: '2026-11-02T23:59:59.999-05:00',
    });
  });

  it('each bound is the instant it names', () => {
    const b = dayBounds('2026-12-15', '2026-12-15', 'America/New_York');
    expect(new Date(b.from).toISOString()).toBe('2026-12-15T05:00:00.000Z');
  });
});
