import { describe, expect, it } from 'vitest';
import {
  FIRST_VISIT_DAYS,
  isNewForYou,
  lastSeenAt,
  newForYouCount,
  seenKeyFor,
} from './updatesSeen';
import { SEEN_KEY } from './whatsNew';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const at = (iso: string) => ({ date: iso });
const secs = (iso: string) => Date.parse(iso) / 1000;

describe('lastSeenAt', () => {
  it('is the latest help-updates mark, ignoring tour keys and junk', () => {
    expect(
      lastSeenAt([
        'whats-new:2026-11-migration',
        `help-updates:${secs('2026-11-21T00:00:00Z')}`,
        `help-updates:${secs('2026-12-01T00:00:00Z')}`,
        'help-updates:abc',
        'help-updates:',
      ]),
    ).toBe(Date.parse('2026-12-01T00:00:00Z'));
  });

  it('is null with no mark, or no list at all', () => {
    expect(lastSeenAt(['welcome:2026-11'])).toBeNull();
    expect(lastSeenAt(undefined)).toBeNull();
  });
});

describe('isNewForYou', () => {
  const last = Date.parse('2026-12-01T00:00:00Z');

  it('is what shipped after the last visit', () => {
    expect(isNewForYou(at('2026-12-03T09:00:00Z'), last, NOW)).toBe(true);
    expect(isNewForYou(at('2026-11-25T09:00:00Z'), last, NOW)).toBe(false);
    expect(isNewForYou(at('2026-12-01T00:00:00Z'), last, NOW)).toBe(false);
  });

  it('never visited: only the last 30 days, and nothing from the future', () => {
    const recent = new Date(NOW - (FIRST_VISIT_DAYS - 1) * 86_400_000).toISOString();
    const old = new Date(NOW - (FIRST_VISIT_DAYS + 1) * 86_400_000).toISOString();
    expect(isNewForYou(at(recent), null, NOW)).toBe(true);
    expect(isNewForYou(at(old), null, NOW)).toBe(false);
    expect(isNewForYou(at('2027-01-01T00:00:00Z'), null, NOW)).toBe(false);
  });

  it('an update with no date or a bad one is never new', () => {
    expect(isNewForYou({ date: null }, null, NOW)).toBe(false);
    expect(isNewForYou(at('soon'), null, NOW)).toBe(false);
  });

  it('a marked update stays seen though its time has milliseconds', () => {
    const shipped = '2026-12-03T09:00:00.750Z';
    const key = seenKeyFor([at(shipped)], [], NOW)!;
    expect(isNewForYou(at(shipped), lastSeenAt([key]), NOW)).toBe(false);
  });
});

describe('newForYouCount', () => {
  it('counts the updates after the mark', () => {
    const seen = [`help-updates:${secs('2026-12-01T00:00:00Z')}`];
    const updates = [
      at('2026-12-03T00:00:00Z'),
      at('2026-12-02T00:00:00Z'),
      at('2026-11-20T00:00:00Z'),
    ];
    expect(newForYouCount(updates, seen, NOW)).toBe(2);
  });
});

describe('seenKeyFor', () => {
  it('marks the newest update, in whole seconds, as a valid seen key', () => {
    const key = seenKeyFor([at('2026-11-21T00:00:00Z'), at('2026-12-03T09:00:00.500Z')], [], NOW);
    expect(key).toBe(`help-updates:${secs('2026-12-03T09:00:00Z')}`);
    expect(SEEN_KEY.test(key!)).toBe(true);
  });

  it('writes nothing when nothing is newer than the mark', () => {
    const seen = [`help-updates:${secs('2026-12-03T09:00:00Z')}`];
    expect(seenKeyFor([at('2026-12-03T09:00:00Z')], seen, NOW)).toBeNull();
    expect(seenKeyFor([at('2026-12-04T09:00:00Z')], seen, NOW)).toBe(
      `help-updates:${secs('2026-12-04T09:00:00Z')}`,
    );
  });

  it('writes nothing with no dated update', () => {
    expect(seenKeyFor([], [], NOW)).toBeNull();
    expect(seenKeyFor([{ date: null }], [], NOW)).toBeNull();
  });

  it('never marks a future date, so later updates still read as new', () => {
    const key = seenKeyFor([at('2027-01-01T00:00:00Z'), at('2026-12-03T09:00:00Z')], [], NOW);
    expect(key).toBe(`help-updates:${secs('2026-12-03T09:00:00Z')}`);
    expect(isNewForYou(at('2027-01-01T00:00:00Z'), lastSeenAt([key!]), NOW)).toBe(false);
    expect(seenKeyFor([at('2027-01-01T00:00:00Z')], [], NOW)).toBeNull();
  });
});
