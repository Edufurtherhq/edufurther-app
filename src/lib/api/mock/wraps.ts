import { activeLetterV2, lightLetterV2 } from './wrapsV2';
import type {
  WireWrapEditionSummaryV2,
  WireWrapGoals,
  WireWrapLetter,
  WireWrapLetterV2,
  WireWrapState,
  WireWrapStatePatch,
  WireWrapsCurrentV2,
} from '@/lib/api/data/wrapsWire';

/**
 * Mentor Wrap 2026 fixtures (PRD 32, contract v1), typed by the hand-written
 * wire shapes (pendingWraps.ts) so they fail `tsc` the moment the contract
 * moves. Two mentors from the design: Goodness (LetterV2, a high-share year)
 * and Muhammad (LetterV3, a lighter year: Momentum instead of Consistency, no
 * Share). Used by the tests, Storybook, and the phase A mock routes
 * (app/api/mock/api/v1/wraps, ENABLE_MOCK_API=1; `MOCK_WRAP` picks the mentor).
 *
 * Every export is a factory: a fresh object per call, so no test or story can
 * change another's data. Quote texts are stand-ins (the PM picks real reviews).
 */

export const MOCK_WRAP_KEY = 'mentor_2026';

/** goodness, muhammad: contract v1 letters; active, light: contract v2 (wrapsV2.ts). */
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
  letter_date: '2026-12-01',
};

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
      top_pct: 6,
      topics: [
        { slug: 'document-preparation', display_name: 'Document preparation', pct: 42 },
        { slug: 'scholarships-financial-aid', display_name: 'Scholarships & funding', pct: 23 },
        { slug: 'school-selection', display_name: 'School & program selection', pct: 17 },
        { slug: 'interview-preparation', display_name: 'Interview prep', pct: 11 },
        { slug: 'test-preparation', display_name: 'Test prep', pct: 7 },
      ],
      rating: { value: 5.0, count: 4 },
    },
    content: {
      archetype: {
        name: 'The Anchor',
        line: 'You’re the steady presence the whole community leans on.',
        icon: 'anchor',
      },
      stamps: [
        {
          slot: 1,
          name: 'Founding mentor',
          sub: 'Est. 2024',
          caption_1: 'You were here from the very first year of EduFurther.',
          caption_2: 'We say thank you.',
          icon: null,
        },
        {
          slot: 2,
          name: 'First Light',
          sub: 'Jan – Apr 2026',
          caption_1: 'Your 2026 started bright.',
          caption_2: 'Your busiest stretch was January to April.',
          icon: null,
        },
        {
          slot: 3,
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
    },
    content: {
      archetype: {
        name: 'The Wordsmith',
        line: 'You help people find the words for where they want to go.',
        icon: 'edit_note',
      },
      stamps: [
        {
          slot: 1,
          name: 'Trailblazer',
          sub: 'Est. 2025',
          caption_1: 'You joined when EduFurther was still finding its feet.',
          caption_2: 'Thank you for building it with us.',
          icon: null,
        },
        {
          slot: 2,
          name: 'Momentum Maker',
          sub: 'May – Nov 2026',
          caption_1: 'Your year built up, month by month.',
          caption_2: 'November was your strongest yet.',
          icon: null,
        },
        {
          slot: 3,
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
    state: wrapStateFixture(state),
  };
}

const LETTERS: Record<
  MockWrapMentor,
  (state: Partial<WireWrapState>) => WireWrapLetter | WireWrapLetterV2
> = {
  goodness: goodnessLetter,
  muhammad: muhammadLetter,
  active: (s) => activeLetterV2(s),
  light: (s) => lightLetterV2(s),
};

export const mockWrapLetter = (
  who: MockWrapMentor,
  state: Partial<WireWrapState> = {},
): WireWrapLetter | WireWrapLetterV2 => LETTERS[who](state);

/** /current's edition for a letter and its state. */
export function wrapEditionFixture(
  letter: WireWrapLetter | WireWrapLetterV2,
  over: Partial<WireWrapEditionSummaryV2> = {},
): WireWrapEditionSummaryV2 {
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
      // v2 (backend #794): no archetype, no key and no icon. A v1 letter has no key.
      archetype_key: (letter as WireWrapLetterV2).content.archetype?.key ?? null,
      archetype_icon: letter.content.archetype?.icon ?? null,
      body: letter.content.banner_body,
    },
    ...over,
  };
}

export function wrapsCurrentFixture(
  letters: (WireWrapLetter | WireWrapLetterV2)[],
): WireWrapsCurrentV2 {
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
export function mockWrapLetterFor(key: string): WireWrapLetter | WireWrapLetterV2 | null {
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
