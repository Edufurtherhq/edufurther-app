import { activeLetterV2, lightLetterV2 } from './wrapsV2';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type {
  WireWrapEditionSummary,
  WireWrapGoals,
  WireWrapLetter,
  WireWrapState,
  WireWrapStatePatch,
  WireWrapsCurrent,
} from '@/lib/api/data/wrapsWire';

/**
 * Mentor Wrap 2026 fixtures (PRD 32), typed by the generated spec so they
 * fail `tsc` the moment the contract moves. Two mentors from the design:
 * Goodness (LetterV2, a high-share year) and Muhammad (LetterV3, a lighter
 * year: Momentum instead of Consistency, no Share), first written for
 * contract v1; `asV1Letter` gives the scene tests the v1 letter they cover.
 * Used by the tests, Storybook, and the phase A mock routes
 * (app/api/mock/api/v1/wraps, ENABLE_MOCK_API=1; `MOCK_WRAP` picks the mentor).
 *
 * Every export is a factory: a fresh object per call, so no test or story can
 * change another's data. Quote texts are stand-ins (the PM picks real reviews).
 */

export const MOCK_WRAP_KEY = 'mentor_2026';

/** goodness, muhammad: the design's letters; active, light: contract v2's (wrapsV2.ts). */
export type MockWrapMentor = 'goodness' | 'muhammad' | 'active' | 'light';

const FLAGS = {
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
  platform_public_link: false,
};

const EDITION = {
  key: MOCK_WRAP_KEY,
  year: 2026,
  window_start: '2026-01-01T00:00:00Z',
  window_end: '2027-01-01T00:00:00Z',
  // The edition's live_at, Fri 18 Dec (the production letter's date).
  letter_date: '2026-12-18T00:00:00Z',
};

/** Every canonical topic, in the goal quiz's order (the server's `topic_options`). */
export const CANONICAL_TOPICS = [
  { key: 'document-preparation', display_name: 'Document preparation' },
  { key: 'interview-preparation', display_name: 'Interview preparation' },
  { key: 'test-preparation', display_name: 'Test preparation' },
  { key: 'school-program-selection', display_name: 'School and program selection' },
  { key: 'scholarships-financial-aid', display_name: 'Scholarships and financial aid' },
];

/** A session date per session, month by month (a fixture's stand-in for the server's list). */
export const datesFor = (months: readonly number[]) =>
  months.flatMap((n, m) =>
    Array.from(
      { length: n },
      (_, k) => `2026-${String(m + 1).padStart(2, '0')}-${String(3 + k * 2).padStart(2, '0')}`,
    ),
  );

/** The letter body's word limit (decision 379). */
const BODY_MAX_WORDS = 160;

const LIMITS = {
  mentees: [1, 200] as [number, number],
  hours: [5, 500] as [number, number],
  sessions: [1, 300] as [number, number],
};

/** A letter nobody has opened yet. */
export function wrapStateFixture(over: Partial<WireWrapState> = {}): WireWrapState {
  return {
    first_opened_at: null,
    last_scene_key: null,
    banner_dismissed: false,
    goals: null,
    goals_set_at: null,
    ps: null,
    sealed_at: null,
    ...over,
  };
}

/** Goodness (design_version v2): 14 scenes. */
export function goodnessLetter(state: Partial<WireWrapState> = {}): WireWrapLetter {
  return {
    edition: { ...EDITION, design_version: 'v2', flags: { ...FLAGS } },
    mentor: {
      first_name: 'Goodness',
      handle: 'goodness-ajamu',
      profile_url:
        'https://app.edufurther.org/mentors/goodness-ajamu?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel',
      member_since: '2024-09-13',
    },
    scenes: [
      'envelope',
      'member_since',
      'contents',
      'minutes',
      'reach',
      'consistency',
      'rhythm',
      'share',
      'topics',
      'rating',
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
      'share',
      'rating',
      'archetype',
      'ps',
    ],
    figures: {
      sessions: 36,
      minutes: 2160,
      mentees: 21,
      returning: 6,
      all_time: { months: 27, mentees: 50, sessions: 96 },
      months: [3, 11, 3, 2, 0, 2, 2, 3, 3, 3, 2, 2],
      active_months: 11,
      busiest_month: 2,
      favourite_day: 3,
      favourite_day_pct: 33,
      weekdays: [6, 5, 12, 5, 4, 2, 2],
      share_pct: 33.6,
      top_pct: null,
      topics: [
        { slug: 'document-preparation', display_name: 'Document preparation', pct: 42 },
        { slug: 'scholarships-financial-aid', display_name: 'Scholarships & funding', pct: 23 },
        { slug: 'school-selection', display_name: 'School & program selection', pct: 17 },
        { slug: 'interview-preparation', display_name: 'Interview prep', pct: 11 },
        { slug: 'test-preparation', display_name: 'Test prep', pct: 7 },
      ],
      rating: { value: 5.0, count: 4 },
      no_show_sessions: 0,
      first_session_date: '2024-09-20',
      session_dates: datesFor([3, 11, 3, 2, 0, 2, 2, 3, 3, 3, 2, 2]),
      top_topic: {
        key: 'document-preparation',
        display_name: 'Document preparation',
        sessions: 15,
      },
      topic_options: CANONICAL_TOPICS.map((o) => ({ ...o })),
    },
    content: {
      archetype: {
        key: 'anchor',
        name: 'The Anchor',
        line: 'You’re the steady presence the whole community leans on.',
        icon: 'anchor',
      },
      stamps: [
        {
          slot: 1,
          key: 'founding_mentor',
          category: 'joining',
          name: 'Founding mentor',
          sub: 'Est. 2024',
          caption_1: 'You were here from the very first year of EduFurther.',
          caption_2: 'We say thank you.',
          icon: null,
        },
        {
          slot: 2,
          key: 'first_light',
          category: 'activity',
          name: 'First Light',
          sub: 'Jan – Apr 2026',
          caption_1: 'Your 2026 started bright.',
          caption_2: 'Your busiest stretch was January to April.',
          icon: null,
        },
        {
          slot: 3,
          key: 'midweek_mvp',
          category: 'day',
          name: 'Midweek Ally',
          sub: 'Wednesday · 33%',
          caption_1: 'Right in the middle of a busy week, you made time.',
          caption_2: null,
          icon: null,
        },
      ],
      letter: [
        'To whom it may concern,',
        'It is my privilege to recommend Goodness, who has mentored on EduFurther since September 2024.',
        'Goodness’s notes on statements of purpose became the draft three mentees took to their deadlines.',
        'This year, 21 students working on their grad school applications came to Goodness, many with a draft that wasn’t ready and a deadline that wouldn’t move. Goodness gave them 2,160 minutes, much of it midweek. 6 mentees came back for more, which tells you everything about their first conversation.',
      ],
      body_max_words: BODY_MAX_WORDS,
      comparison: {
        unit_label: 'university lectures',
        unit_minutes: 90,
        count: 24,
        closing:
          'Time you could have spent in 24 lectures of your own, you gave to someone else’s future.',
      },
      quiz_minutes: { min: 0, max: 2880, step: 30, start: 1200, tolerance: 120 },
      goals: {
        start: { mentees: 25, hours: 40, sessions: 40 },
        step: { mentees: 1, hours: 5, sessions: 1 },
        limits: LIMITS,
      },
      carousel_post:
        'EduFurther wrote me a letter of recommendation for 2026. Swipe through it, one page at a time.\n\nApplying to fully funded grad school abroad? Book a session with me: https://app.edufurther.org/mentors/goodness-ajamu?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel',
      banner_body: 'Goodness, your 2026 letter has arrived.',
      quotes: [
        {
          review_id: '0192f0c4-0000-7000-8000-000000000001',
          text: 'I had an insightful session. Goodness went through my statement line by line.',
          first_name: 'Blessing',
          recommend_score: 10,
        },
        {
          review_id: '0192f0c4-0000-7000-8000-000000000002',
          text: 'Patient, clear and honest about what my application needed.',
          first_name: 'Racheal',
          recommend_score: 10,
        },
        {
          review_id: '0192f0c4-0000-7000-8000-000000000003',
          text: 'I left with a plan and a deadline I could actually meet.',
          first_name: 'Yusuf',
          recommend_score: 10,
        },
      ],
      carousel_quote_review_id: '0192f0c4-0000-7000-8000-000000000001',
    },
    tier: 'active',
    rules: {
      minutes_guess: true,
      day_guess: true,
      month_view: 'bars',
      mentees_view: 'icons',
      show_all_time_mentees: true,
      show_all_time_sessions: true,
      travel: { route: 'round_trip', count: 3, almost: true },
    },
    reviews: [],
    state: wrapStateFixture(state),
  };
}

/** Muhammad (design_version v3), a lighter year: 13 scenes, Momentum, no Share. */
export function muhammadLetter(state: Partial<WireWrapState> = {}): WireWrapLetter {
  return {
    edition: { ...EDITION, design_version: 'v3', flags: { ...FLAGS } },
    mentor: {
      first_name: 'Muhammad',
      handle: 'muhammad-bello',
      profile_url:
        'https://app.edufurther.org/mentors/muhammad-bello?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel',
      member_since: '2025-03-04',
    },
    scenes: [
      'envelope',
      'member_since',
      'contents',
      'minutes',
      'reach',
      'momentum',
      'rhythm',
      'topics',
      'rating',
      'archetype',
      'recap',
      'goals',
      'letter',
    ],
    carousel_pages: [
      'letter',
      'minutes',
      'reach',
      'momentum',
      'rhythm',
      'topics',
      'rating',
      'archetype',
      'ps',
    ],
    figures: {
      sessions: 5,
      minutes: 240,
      mentees: 4,
      returning: 0,
      all_time: { months: 21, mentees: 6, sessions: 8 },
      months: [0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 2, 0],
      active_months: 4,
      busiest_month: 11,
      favourite_day: 6,
      favourite_day_pct: 60,
      weekdays: [0, 1, 0, 1, 0, 3, 0],
      share_pct: null,
      top_pct: null,
      topics: [
        { slug: 'school-selection', display_name: 'School & program selection', pct: 60 },
        { slug: 'document-preparation', display_name: 'Document preparation', pct: 40 },
      ],
      rating: { value: 4.8, count: 2 },
      no_show_sessions: 0,
      first_session_date: '2025-03-15',
      session_dates: datesFor([0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 2, 0]),
      top_topic: {
        key: 'school-program-selection',
        display_name: 'School and program selection',
        sessions: 3,
      },
      topic_options: CANONICAL_TOPICS.map((o) => ({ ...o })),
    },
    content: {
      archetype: {
        key: 'wordsmith',
        name: 'The Wordsmith',
        line: 'You help people find the words for where they want to go.',
        icon: 'edit_note',
      },
      stamps: [
        {
          slot: 1,
          key: 'trailblazer',
          category: 'joining',
          name: 'Trailblazer',
          sub: 'Est. 2025',
          caption_1: 'You joined when EduFurther was still finding its feet.',
          caption_2: 'Thank you for building it with us.',
          icon: null,
        },
        {
          slot: 2,
          key: 'momentum_maker',
          category: 'activity',
          name: 'Momentum Maker',
          sub: 'May – Nov 2026',
          caption_1: 'Your year built up, month by month.',
          caption_2: 'November was your strongest yet.',
          icon: null,
        },
        {
          slot: 3,
          key: 'weekend_hero',
          category: 'day',
          name: 'Weekend Hero',
          sub: 'Saturday · 60%',
          caption_1: 'You gave your Saturdays to someone else’s future.',
          caption_2: null,
          icon: null,
        },
      ],
      letter: [
        'To whom it may concern,',
        'It is my privilege to recommend Muhammad, who has mentored on EduFurther since March 2025.',
        'Your questions helped two mentees choose a programme they were sure of.',
        'This year, 4 students came to Muhammad for help choosing where to apply. Muhammad gave them 240 minutes, most of it on a Saturday.',
      ],
      body_max_words: BODY_MAX_WORDS,
      comparison: {
        unit_label: 'class periods',
        unit_minutes: 40,
        count: 6,
        closing: 'Six class periods of your own time, given to someone else’s future.',
      },
      quiz_minutes: { min: 0, max: 400, step: 10, start: 200, tolerance: 20 },
      goals: {
        start: { mentees: 4, hours: 5, sessions: 5 },
        step: { mentees: 1, hours: 5, sessions: 1 },
        limits: LIMITS,
      },
      carousel_post:
        'EduFurther wrote me a letter of recommendation for 2026. Here it is, one page at a time.\n\nApplying to fully funded grad school abroad? Book a session with me: https://app.edufurther.org/mentors/muhammad-bello?utm_source=linkedin&utm_medium=wrap&utm_campaign=mentor_2026&utm_content=carousel',
      banner_body: 'Muhammad, your 2026 letter has arrived.',
      quotes: [
        {
          review_id: '0192f0c4-0000-7000-8000-000000000011',
          text: 'Muhammad helped me narrow ten schools down to three I believe in.',
          first_name: 'Aisha',
          recommend_score: 9,
        },
      ],
      carousel_quote_review_id: '0192f0c4-0000-7000-8000-000000000011',
    },
    tier: 'light',
    rules: {
      minutes_guess: false,
      day_guess: false,
      month_view: 'calendar',
      mentees_view: 'cards',
      show_all_time_mentees: false,
      show_all_time_sessions: false,
      travel: { route: 'lagos_accra', count: 3, almost: false },
    },
    reviews: [],
    state: wrapStateFixture(state),
  };
}

const LETTERS: Record<MockWrapMentor, (state: Partial<WireWrapState>) => WireWrapLetter> = {
  goodness: goodnessLetter,
  muhammad: muhammadLetter,
  active: (s) => activeLetterV2(s),
  light: (s) => lightLetterV2(s),
};

export const mockWrapLetter = (
  who: MockWrapMentor,
  state: Partial<WireWrapState> = {},
): WireWrapLetter => LETTERS[who](state);

/** /current's edition for a letter and its state. */
export function wrapEditionFixture(
  letter: WireWrapLetter,
  over: Partial<WireWrapEditionSummary> = {},
): WireWrapEditionSummary {
  const s = letter.state;
  return {
    key: letter.edition.key,
    kind: 'mentor_letter',
    year: letter.edition.year,
    design_version: letter.edition.design_version,
    entry_banner: true,
    platform_wrap: letter.edition.flags.platform_wrap,
    platform_public_link: letter.edition.flags.platform_public_link,
    has_letter: true,
    sealed: s.sealed_at !== null,
    sealed_at: s.sealed_at,
    banner_dismissed: s.banner_dismissed,
    banner: {
      first_name: letter.mentor.first_name,
      // No archetype: no key and no icon.
      archetype_key: letter.content.archetype?.key ?? null,
      archetype_icon: letter.content.archetype?.icon ?? null,
      body: letter.content.banner_body,
    },
    ...over,
  };
}

export function wrapsCurrentFixture(letters: WireWrapLetter[]): WireWrapsCurrent {
  return { editions: letters.map((l) => wrapEditionFixture(l)) };
}

// ---- The phase A mock's saved state (one per dev server) ----------------------

let saved: WireWrapState = wrapStateFixture();

export const mockWrapState = (): WireWrapState => ({
  ...saved,
  goals: saved.goals && { ...saved.goals },
});

const stamp = () => new Date().toISOString();

export function mockPatchWrapState(p: WireWrapStatePatch): WireWrapState {
  saved = {
    ...saved,
    // As BE #788: a scene or quiz answer opens the letter; Remind me later alone doesn't.
    first_opened_at: saved.first_opened_at ?? (p.last_scene_key || p.quiz_answer ? stamp() : null),
    last_scene_key: p.last_scene_key ?? saved.last_scene_key,
    banner_dismissed: p.banner_dismissed ? true : saved.banner_dismissed,
  };
  return mockWrapState();
}

/** The mock's P.S. stands in for the server's (which the PM words). */
export function mockPutWrapGoals(g: WireWrapGoals, firstName: string): WireWrapState {
  saved = {
    ...saved,
    goals: { ...g },
    goals_set_at: stamp(),
    ps: `P.S. ${firstName} has set out to mentor ${g.mentees} students over ${g.hours} hours in 2027. Watch this space.`,
  };
  return mockWrapState();
}

export function mockSealWrap(): WireWrapState {
  saved = { ...saved, sealed_at: saved.sealed_at ?? stamp() };
  return mockWrapState();
}

/**
 * Which fixture the phase A mock serves: server-only `MOCK_WRAP` = `goodness`
 * (default), `muhammad`, `active` or `light` (contract v2), or `off` (every
 * wrap route answers as the switch off).
 */
export function mockWrapMentor(): MockWrapMentor | null {
  const v = process.env.MOCK_WRAP;
  if (v === 'off') return null;
  return v === 'muhammad' || v === 'active' || v === 'light' ? v : 'goodness';
}

/** The mock's letter for `key` with its saved state, or null (a 404). */
export function mockWrapLetterFor(key: string): WireWrapLetter | null {
  const who = mockWrapMentor();
  if (!who || key !== MOCK_WRAP_KEY) return null;
  return { ...mockWrapLetter(who), state: mockWrapState() };
}

/** A valid goals body inside the contract's limits, or null (the mock's 422). */
export function mockGoalsBody(body: unknown): WireWrapGoals | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const within = (k: keyof typeof LIMITS) =>
    typeof b[k] === 'number' &&
    Number.isInteger(b[k]) &&
    b[k] >= LIMITS[k][0] &&
    b[k] <= LIMITS[k][1];
  if (!within('mentees') || !within('hours') || !within('sessions')) return null;
  return { mentees: b.mentees as number, hours: b.hours as number, sessions: b.sessions as number };
}

/**
 * A letter as contract v1 read (BE #788), for the scene tests that cover the
 * v1 paths the scenes keep: the app shape with every v2 field at its v1 value.
 * The server sends v2 on every letter now, so no wire fixture is v1.
 */
export function asV1Letter(l: WrapLetter): WrapLetter {
  // v1 sent no top topic at all (the topics scene then ranks `topics`).
  const { topTopic: _absent, ...figures } = l.figures;
  return {
    ...l,
    tier: null,
    rules: null,
    reviews: [],
    figures: {
      ...figures,
      firstSessionDate: null,
      sessionDates: [],
      topicOptions: null,
      noShowSessions: null,
    },
    content: {
      ...l.content,
      archetype: l.content.archetype && { ...l.content.archetype, key: null },
      stamps: l.content.stamps.map((s) => ({ ...s, key: null, category: null })),
      bodyMaxWords: null,
    },
  };
}
