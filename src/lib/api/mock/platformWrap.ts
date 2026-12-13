import avatars from './avatars/manifest.json';
import type {
  WirePlatformMentor,
  WirePlatformWrap,
  WireWrapEditionSummaryV2,
} from '@/lib/api/data/wrapsWire';
import { mockWrapMentor } from './wraps';

/**
 * The Platform wrap fixture (PRD 32 PR 7), typed by the published spec
 * (`PlatformWrapRead`), so it fails `tsc` the moment the contract moves. One
 * year of figures, the mock portraits' fictional names (avatars/manifest.json)
 * as the mentors, and the team's words. Quote texts are stand-ins.
 *
 * Every export is a factory: a fresh object per call.
 */

export const MOCK_PLATFORM_KEY = 'platform_2026';
export const MOCK_PLATFORM_YEAR = 2026;

const COUNTRIES: readonly [string, string][] = [
  ['GB', 'United Kingdom'],
  ['US', 'United States'],
  ['CA', 'Canada'],
  ['DE', 'Germany'],
  ['NG', 'Nigeria'],
  ['IE', 'Ireland'],
  ['NL', 'Netherlands'],
];

/** 20 portraits, then four more first names with no photo (initials). */
function mentors(): WirePlatformMentor[] {
  const withPhoto = avatars.people.map((p, i) => {
    const [code, name] = COUNTRIES[i % COUNTRIES.length]!;
    return {
      first_name: p.first_name,
      country_code: code,
      country_name: name,
      avatar_url: `/api/mock/avatars/${p.file}`,
    };
  });
  const without = ['Adaeze', 'Bisi', 'Chuka', 'Dami'].map((first_name, i) => ({
    first_name,
    country_code: i === 3 ? null : COUNTRIES[i]![0],
    country_name: i === 3 ? null : COUNTRIES[i]![1],
    avatar_url: null,
  }));
  return [...withPhoto, ...without];
}

const QUOTES = [
  {
    review_id: 'rev-p-1',
    text: 'My mentor read my statement three times and never once made me feel behind.',
    first_name: 'Blessing',
    recommend_score: 10,
  },
  {
    review_id: 'rev-p-2',
    text: 'I came in with ten schools and left with three I believe in.',
    first_name: 'Aisha',
    recommend_score: 10,
  },
  {
    review_id: 'rev-p-3',
    text: 'Honest, kind and specific. I finally knew what to do next.',
    first_name: 'Yusuf',
    recommend_score: 9,
  },
];

/** The signed-in read: quotes carry first names (the private payload). */
export function platformWrapFixture(): WirePlatformWrap {
  return {
    edition: {
      key: MOCK_PLATFORM_KEY,
      year: MOCK_PLATFORM_YEAR,
      design_version: 'v1',
      window_start: '2026-01-01T00:00:00Z',
      window_end: '2027-01-01T00:00:00Z',
      letter_date: '2026-12-01T00:00:00Z',
      flags: {
        quizzes: true,
        goals: true,
        seal: true,
        quotes: true,
        music: true,
        auto_advance: true,
        slide_seconds: 6,
        letter_download: true,
        carousel_download: true,
        platform_wrap: true,
        platform_public_link: true,
      },
    },
    figures: {
      mentees: 2184,
      mentors: 146,
      pairs: 2630,
      minutes: 187_350,
      sessions: 4_412,
      sessions_booked: 5_218,
      avg_session_minutes: 42,
      share_of_all_time_pct: 61,
      booked_by_year: [
        { year: 2024, sessions: 402, sessions_booked: 517 },
        { year: 2025, sessions: 1_960, sessions_booked: 2_388 },
        { year: 2026, sessions: 4_412, sessions_booked: 5_218 },
      ],
      months: [188, 214, 251, 276, 302, 341, 377, 498, 512, 466, 529, 458],
      weekdays: [712, 688, 655, 640, 571, 612, 534],
      busiest_month: 11,
      favourite_day: 1,
      favourite_day_pct: 16,
      topics: [
        { slug: 'school-selection', display_name: 'School selection', pct: 27 },
        { slug: 'document-preparation', display_name: 'Application documents', pct: 22 },
        { slug: 'scholarships-financial-aid', display_name: 'Scholarships & funding', pct: 19 },
        { slug: 'program-selection', display_name: 'Program selection', pct: 14 },
        { slug: 'interview-preparation', display_name: 'Visa and interview', pct: 11 },
        { slug: 'career-guidance', display_name: 'Career guidance', pct: 7 },
      ],
      origins: [
        { code: 'NG', name: 'Nigeria', mentees: 1_412 },
        { code: 'GH', name: 'Ghana', mentees: 236 },
        { code: 'KE', name: 'Kenya', mentees: 148 },
        { code: 'IN', name: 'India', mentees: 97 },
        { code: 'CM', name: 'Cameroon', mentees: 71 },
        { code: 'ZA', name: 'South Africa', mentees: 52 },
        { code: 'PK', name: 'Pakistan', mentees: 38 },
      ],
      destinations: [
        { code: 'GB', name: 'United Kingdom', mentees: 804 },
        { code: 'US', name: 'United States', mentees: 611 },
        { code: 'CA', name: 'Canada', mentees: 382 },
        { code: 'DE', name: 'Germany', mentees: 167 },
        { code: 'IE', name: 'Ireland', mentees: 91 },
      ],
      rating: { value: 4.9, count: 1_186 },
    },
    mentors: mentors(),
    content: {
      wins: 318,
      // The Wins caption, as the PRD's content file writes it.
      wins_line: 'Three hundred futures and counting, officially unlocked.',
      shipped_period: 'Aug - Nov 2026',
      journeys_line: null,
      shipped: [
        { icon: 'chat', name: 'Messages' },
        { icon: 'calendar_month', name: 'Calendar sync' },
        { icon: 'video_call', name: 'Session rooms' },
        { icon: 'notifications', name: 'Push notifications' },
        { icon: 'help', name: 'Help centre' },
        { icon: 'redeem', name: 'Thank-you videos' },
      ],
      quotes: QUOTES.map((q) => ({ ...q })),
    },
  };
}

/** The public read: public profiles only, every quote's first name null. */
export function publicPlatformWrapFixture(): WirePlatformWrap {
  const w = platformWrapFixture();
  return {
    ...w,
    mentors: w.mentors.filter((_, i) => i % 5 !== 4),
    content: { ...w.content, quotes: w.content.quotes.map((q) => ({ ...q, first_name: null })) },
  };
}

/**
 * Which answer the phase A mock gives: `MOCK_WRAP=off` is the switch off
 * (404), as for the letter; `MOCK_PLATFORM_WRAP=busy` answers the public read
 * with a 429 (Retry-After 20) to see the busy state.
 */
export const mockPlatformOn = () => mockWrapMentor() !== null;
export const mockPublicBusy = () => process.env.MOCK_PLATFORM_WRAP === 'busy';

/** /current's row for the Platform wrap (kind `platform`): no letter, no banner. */
export function platformEditionFixture(): WireWrapEditionSummaryV2 {
  const w = platformWrapFixture();
  return {
    key: w.edition.key,
    kind: 'platform',
    year: w.edition.year,
    design_version: w.edition.design_version,
    entry_banner: false,
    platform_wrap: true,
    platform_public_link: true,
    has_letter: false,
    sealed: false,
    sealed_at: null,
    banner_dismissed: false,
    banner: null,
  };
}
