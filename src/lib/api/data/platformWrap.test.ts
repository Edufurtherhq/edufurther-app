import { ApiError } from './errors';
import {
  THANK_YOU_FACES,
  daysOf,
  hoursOf,
  mapPins,
  retryAtFor,
  thankYouFaces,
  toPlatformWrap,
  type PlatformMentor,
} from './platformWrap';
import { platformWrapFixture, publicPlatformWrapFixture } from '@/lib/api/mock/platformWrap';

const mentor = (over: Partial<PlatformMentor> = {}): PlatformMentor => ({
  firstName: 'Amina',
  countryCode: 'GB',
  countryName: 'United Kingdom',
  avatarUrl: null,
  ...over,
});

describe('derived figures', () => {
  it('hours are whole hours, rounded down', () => {
    expect(hoursOf(0)).toBe(0);
    expect(hoursOf(59)).toBe(0);
    expect(hoursOf(60)).toBe(1);
    expect(hoursOf(187_350)).toBe(3_122);
  });

  it('days are the nearest half day', () => {
    expect(daysOf(0)).toBe(0);
    expect(daysOf(1440)).toBe(1);
    // 1.24 days → 1, 1.25 → 1.5, 1.74 → 1.5, 1.75 → 2
    expect(daysOf(1440 * 1.24)).toBe(1);
    expect(daysOf(1440 * 1.25)).toBe(1.5);
    expect(daysOf(1440 * 1.74)).toBe(1.5);
    expect(daysOf(1440 * 1.75)).toBe(2);
    expect(daysOf(187_350)).toBe(130);
  });

  it('pins one country once, most mentors first, then by name', () => {
    const pins = mapPins([
      mentor({ countryCode: 'us', countryName: 'United States' }),
      mentor(),
      mentor({ countryCode: 'US', countryName: 'United States' }),
      mentor({ countryCode: 'CA', countryName: 'Canada' }),
      mentor({ countryCode: null, countryName: null }),
    ]);
    expect(pins).toEqual([
      { code: 'US', name: 'United States', mentors: 2 },
      { code: 'CA', name: 'Canada', mentors: 1 },
      { code: 'GB', name: 'United Kingdom', mentors: 1 },
    ]);
  });

  it('the thank-you grid shows 16 faces, in the server order', () => {
    const many = Array.from({ length: 24 }, (_, i) => mentor({ firstName: `M${i}` }));
    expect(THANK_YOU_FACES).toBe(16);
    expect(thankYouFaces(many).map((m) => m.firstName)).toEqual(
      many.slice(0, 16).map((m) => m.firstName),
    );
    expect(thankYouFaces(many.slice(0, 3))).toHaveLength(3);
  });
});

describe('toPlatformWrap', () => {
  it('maps the figures and derives hours and days', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'member');
    expect(w.audience).toBe('member');
    expect(w.edition).toMatchObject({ key: 'platform_2026', year: 2026, designVersion: 'v1' });
    expect(w.edition.flags.platformPublicLink).toBe(true);
    expect(w.figures).toMatchObject({
      minutes: 187_350,
      hours: 3_122,
      days: 130,
      sessions: 4_412,
      sessionsBooked: 5_218,
      busiestMonth: 11,
      favouriteDay: 1,
    });
    expect(w.figures.bookedByYear.at(-1)).toEqual({
      year: 2026,
      sessions: 4_412,
      sessionsBooked: 5_218,
    });
    expect(w.figures.topics[0]).toEqual({
      slug: 'school-selection',
      displayName: 'School selection',
      pct: 27,
    });
  });

  it('keeps first names on the signed-in read', () => {
    const w = toPlatformWrap(platformWrapFixture(), 'member');
    expect(w.content.quotes.map((q) => q.firstName)).toEqual(['Blessing', 'Aisha', 'Yusuf']);
  });

  it('never carries a mentee name on the public read, whatever the payload says', () => {
    // A payload that wrongly names its mentees: the mapper still drops them.
    const leaky = platformWrapFixture();
    const w = toPlatformWrap(leaky, 'public');
    expect(w.content.quotes.every((q) => q.firstName === null)).toBe(true);
    expect(JSON.stringify(w.content)).not.toMatch(/Blessing|Aisha|Yusuf/);
  });

  it('loads a guest photo only from our public storage', () => {
    const wire = publicPlatformWrapFixture();
    wire.mentors[0]!.avatar_url = 'https://tracker.example.com/pixel.png';
    const w = toPlatformWrap(wire, 'public');
    expect(w.mentors[0]!.avatarUrl).toBeNull();
  });

  it('caps every list at what the design draws', () => {
    const wire = platformWrapFixture();
    const t = wire.figures.topics[0]!;
    const c = wire.figures.origins[0]!;
    wire.figures.topics = Array(9).fill(t);
    wire.figures.origins = Array(9).fill(c);
    wire.figures.destinations = Array(9).fill(c);
    wire.content.shipped = Array(12).fill(wire.content.shipped[0]!);
    wire.content.quotes = Array(5).fill(wire.content.quotes[0]!);
    const w = toPlatformWrap(wire, 'member');
    expect(w.figures.topics).toHaveLength(6);
    expect(w.figures.origins).toHaveLength(7);
    expect(w.figures.destinations).toHaveLength(5);
    expect(w.content.shipped).toHaveLength(10);
    expect(w.content.quotes).toHaveLength(3);
  });

  it('keeps a year with no sessions as nulls, not zeros', () => {
    const wire = platformWrapFixture();
    wire.figures.busiest_month = null;
    wire.figures.favourite_day = null;
    wire.figures.rating = null;
    const w = toPlatformWrap(wire, 'public');
    expect(w.figures.busiestMonth).toBeNull();
    expect(w.figures.favouriteDay).toBeNull();
    expect(w.figures.rating).toBeNull();
  });
});

describe('retryAtFor', () => {
  it('waits out a 429 for its Retry-After', () => {
    expect(retryAtFor(new ApiError(429, undefined, undefined, 20), 1_000)).toBe(21_000);
  });
  it('waits 30 s when a 429 does not say', () => {
    expect(retryAtFor(new ApiError(429), 1_000)).toBe(31_000);
  });
  it('anything else may be retried at once', () => {
    expect(retryAtFor(new ApiError(500), 1_000)).toBeNull();
    expect(retryAtFor(new TypeError('offline'), 1_000)).toBeNull();
  });
});
