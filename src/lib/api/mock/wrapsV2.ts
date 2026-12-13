import type {
  WireWrapLetterV2,
  WireWrapReview,
  WireWrapState,
  WireWrapStampV2,
} from '@/lib/api/data/wrapsWire';
import { goodnessLetter, muhammadLetter } from './wraps';

/**
 * Mentor Wrap 2026, contract v2 fixtures (the engineering handoff, 12 Dec):
 * the server computes every value, these stand in for it. Typed by the
 * hand-written v2 wire shapes (wrapsWire.ts) until the backend PR lands.
 *
 * Two mentors the handoff's rules split: Adaeze, a busy year (every quiz,
 * bars, icons, all-time figures, round trips, returning, share), and Tolu, a
 * first year (reveal only, a calendar, cards, the first-session date, Lagos to
 * Accra, no share, no returning). Built on the v1 fixtures, so the v1 fields
 * stay valid. `top_pct` is null in v2: the guardrails rule out comparing mentors.
 *
 * Every export is a factory: a fresh object per call.
 */

const CANONICAL = [
  { key: 'document-preparation', display_name: 'Document preparation' },
  { key: 'interview-preparation', display_name: 'Interview preparation' },
  { key: 'test-preparation', display_name: 'Test preparation' },
  { key: 'school-program-selection', display_name: 'School and program selection' },
  { key: 'scholarships-financial-aid', display_name: 'Scholarships and financial aid' },
];

/** A session date per session, month by month (a fixture's stand-in for the server's list). */
const datesFor = (months: readonly number[]) =>
  months.flatMap((n, m) =>
    Array.from(
      { length: n },
      (_, k) => `2026-${String(m + 1).padStart(2, '0')}-${String(3 + k * 2).padStart(2, '0')}`,
    ),
  );

const stamp = (s: Omit<WireWrapStampV2, 'caption_2'>): WireWrapStampV2 => ({
  ...s,
  caption_2: null,
});

const ACTIVE_REVIEWS: WireWrapReview[] = [
  {
    id: 'rv-adaeze-1',
    text: 'Adaeze went through my statement line by line and showed me what to cut. I submitted it the next week.',
    stars: 5,
    written_on: '2026-11-28',
    mentee_first_name: 'Kemi',
  },
  {
    id: 'rv-adaeze-2',
    text: 'Patient, clear and honest about what my application needed.',
    stars: 5,
    written_on: '2026-10-14',
    mentee_first_name: null,
  },
  {
    id: 'rv-adaeze-3',
    text: 'I left with a plan and a deadline I could meet.',
    stars: 4,
    written_on: '2026-08-02',
    mentee_first_name: 'Ifeoma',
  },
];

/** The mentor's public profile, as the server sends it for the carousel's last page. */
const profileUrl = (handle: string) =>
  `https://app.edufurther.org/mentors/${handle}?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel`;

/**
 * The words that name the mentor: the letter, the post, the Home banner and
 * the quotes. Each v2 mentor writes its own, so a demo never shows the v1
 * fixture's name under Adaeze or Tolu.
 */
function namedContent(
  name: string,
  handle: string,
  letter: string[],
  quotes: WireWrapLetterV2['content']['quotes'],
) {
  return {
    letter,
    carousel_post: `EduFurther wrote me a letter of recommendation for 2026. Here it is, one page at a time.\n\nApplying to fully funded grad school abroad? Book a session with me: ${profileUrl(handle)}`,
    banner_body: `${name}, your 2026 letter has arrived.`,
    quotes,
  };
}

/** Adaeze (v2, a busy year): every scene the contract sends to such a year. */
export function activeLetterV2(state: Partial<WireWrapState> = {}): WireWrapLetterV2 {
  const base = goodnessLetter(state);
  const months = base.figures.months;
  return {
    ...base,
    mentor: {
      ...base.mentor,
      first_name: 'Adaeze',
      handle: 'adaeze-okafor',
      profile_url: profileUrl('adaeze-okafor'),
    },
    scenes: [
      'envelope',
      'member_since',
      'contents',
      'minutes',
      'reach',
      'returning',
      'consistency',
      'rhythm',
      'share',
      'topics',
      'reviews',
      'stamps',
      'archetype',
      'recap',
      'goals',
      'letter',
    ],
    figures: {
      ...base.figures,
      top_pct: null,
      first_session_date: '2024-09-20',
      session_dates: datesFor(months),
      top_topic: {
        key: 'document-preparation',
        display_name: 'Document preparation',
        sessions: 15,
      },
      topic_options: CANONICAL.map((o) => ({ ...o })),
      no_show_sessions: 2,
    },
    tier: 'active',
    content: {
      ...base.content,
      ...namedContent(
        'Adaeze',
        'adaeze-okafor',
        [
          'To whom it may concern,',
          'It is my privilege to recommend Adaeze, who has mentored on EduFurther since September 2024.',
          'Adaeze’s notes on statements of purpose became the draft three mentees took to their deadlines.',
          'This year, 21 students working on their grad school applications came to Adaeze, many with a draft that wasn’t ready and a deadline that wouldn’t move. Adaeze gave them 2,160 minutes, much of it midweek. 6 mentees came back for more, which tells you everything about their first conversation.',
        ],
        base.content.quotes.map((q) => ({ ...q, text: q.text.replaceAll('Goodness', 'Adaeze') })),
      ),
      archetype: {
        key: 'anchor',
        name: 'The Anchor',
        line: 'The steady presence the whole community leans on. When students needed someone, you were already there.',
        icon: 'anchor',
      },
      stamps: [
        stamp({
          key: 'founding_mentor',
          category: 'joining',
          slot: 1,
          name: 'Founding Mentor',
          sub: 'Joined 2024',
          caption_1:
            'You were here from the very first year, helping build EduFurther from the ground up.',
          icon: 'foundation',
        }),
        stamp({
          key: 'first_light',
          category: 'activity',
          slot: 2,
          name: 'First Light',
          sub: 'Jan–Apr',
          caption_1:
            'Your year started bright. You were there for students from the very first months.',
          icon: 'wb_twilight',
        }),
        stamp({
          key: 'midweek_mvp',
          category: 'day',
          slot: 3,
          name: 'Midweek MVP',
          sub: 'Tue–Thu',
          caption_1: 'Right in the middle of a busy week, you made time for someone else’s future.',
          icon: 'star',
        }),
      ],
    },
    rules: {
      minutes_guess: true,
      day_guess: true,
      month_view: 'bars',
      mentees_view: 'icons',
      show_all_time_mentees: true,
      show_all_time_sessions: true,
      travel: { route: 'round_trip', count: 3, almost: true },
    },
    reviews: ACTIVE_REVIEWS.map((r) => ({ ...r })),
  };
}

/** Tolu (v2, a first year): reveal only, the calendar, cards, the first-session date. */
export function lightLetterV2(state: Partial<WireWrapState> = {}): WireWrapLetterV2 {
  const base = muhammadLetter(state);
  return {
    ...base,
    edition: { ...base.edition, design_version: 'v3' },
    mentor: {
      ...base.mentor,
      first_name: 'Tolu',
      handle: 'tolu-adeyemi',
      profile_url: profileUrl('tolu-adeyemi'),
      member_since: '2026-04-22',
    },
    scenes: [
      'envelope',
      'member_since',
      'contents',
      'minutes',
      'reach',
      'consistency',
      'rhythm',
      'topics',
      'reviews',
      'stamps',
      'archetype',
      'recap',
      'goals',
      'letter',
    ],
    carousel_pages: [
      'letter',
      'minutes',
      'reach',
      'consistency',
      'rhythm',
      'topics',
      'archetype',
      'ps',
    ],
    figures: {
      ...base.figures,
      sessions: 4,
      minutes: 150,
      mentees: 3,
      returning: 1,
      all_time: { months: 8, mentees: 3, sessions: 4 },
      months: [0, 0, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0],
      active_months: 3,
      busiest_month: 10,
      favourite_day: 4,
      favourite_day_pct: 25,
      weekdays: [1, 1, 0, 1, 0, 1, 0],
      share_pct: null,
      top_pct: null,
      topics: [],
      rating: null,
      first_session_date: '2026-05-09',
      session_dates: ['2026-05-09', '2026-10-05', '2026-10-13', '2026-11-19'],
      top_topic: { key: 'document-preparation', display_name: 'Document preparation', sessions: 3 },
      topic_options: CANONICAL.map((o) => ({ ...o })),
      no_show_sessions: 0,
    },
    tier: 'light',
    content: {
      ...base.content,
      ...namedContent(
        'Tolu',
        'tolu-adeyemi',
        [
          'To whom it may concern,',
          'It is my privilege to recommend Tolu, who has mentored on EduFurther since April 2026.',
          'Tolu’s notes on personal statements helped three mentees find their own voice.',
          'This year, 3 students came to Tolu for help with their documents. Tolu gave them 150 minutes, most of it on a Thursday.',
        ],
        base.content.quotes.map((q) => ({ ...q, text: q.text.replaceAll('Muhammad', 'Tolu') })),
      ),
      archetype: {
        key: 'wordsmith',
        name: 'The Wordsmith',
        line: 'You help students find the right words when the words matter most.',
        icon: 'edit_note',
      },
      stamps: [
        stamp({
          key: 'class_of',
          category: 'joining',
          slot: 1,
          name: 'Class of 2026',
          sub: 'Joined 2026',
          caption_1: 'You joined this year and made it count from the start.',
          icon: 'school',
        }),
        stamp({
          key: 'momentum_maker',
          category: 'activity',
          slot: 2,
          name: 'Momentum Maker',
          sub: 'Aug–Dec',
          caption_1:
            'You saved your strongest months for last, carrying students into deadline season.',
          icon: 'bolt',
        }),
        stamp({
          key: 'midweek_mvp',
          category: 'day',
          slot: 3,
          name: 'Midweek MVP',
          sub: 'Tue–Thu',
          caption_1: 'Right in the middle of a busy week, you made time for someone else’s future.',
          icon: 'star',
        }),
      ],
    },
    rules: {
      minutes_guess: false,
      day_guess: false,
      month_view: 'calendar',
      mentees_view: 'cards',
      show_all_time_mentees: false,
      show_all_time_sessions: false,
      travel: { route: 'lagos_accra', count: 3, almost: true },
    },
    reviews: [
      {
        id: 'rv-tolu-1',
        text: 'Tolu helped me rewrite my personal statement so it finally sounded like me.',
        stars: 5,
        written_on: '2026-11-20',
        mentee_first_name: 'Chidi',
      },
    ],
  };
}
