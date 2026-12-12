/**
 * **PENDING BACKEND**: Mentor Wrap 2026 (PRD 32) wire shapes, HAND-WRITTEN to
 * contract v1 (agreed 11 Dec 2026, field names frozen) until backend PR 3
 * publishes them (~15 Dec). snake_case, as the wire.
 *
 * The swap, once the regenerated client has `/api/v1/wraps/…`:
 * 1. regenerate the client (openapi.json + schema.ts);
 * 2. replace each type below with its `components['schemas'][…]` alias (keep
 *    the names, so wraps.ts reads one vocabulary);
 * 3. delete `PendingWrapsResponses` / `PendingWrapsBodies`, move wraps.ts from
 *    `pendingCall` onto `api.GET/PATCH/PUT/POST`, and the mock routes from
 *    `pendingOk` onto `ok`: `tsc` lists every site.
 *
 * Conventions (contract): months 1–12, ISO weekdays 1 = Monday … 7 = Sunday,
 * percentages 0–100, ISO timestamps.
 */

/** Every scene a letter can play, by its PRD 32 `scene_key`. */
export const WRAP_SCENE_KEYS = [
  'envelope',
  'member_since',
  'contents',
  'minutes',
  'reach',
  'consistency',
  'momentum',
  'rhythm',
  'share',
  'topics',
  'rating',
  'archetype',
  'recap',
  'goals',
  'letter',
] as const;
export type WrapSceneKey = (typeof WRAP_SCENE_KEYS)[number];

const KNOWN_SCENES: ReadonlySet<string> = new Set(WRAP_SCENE_KEYS);
/** A scene key this build knows (the one list: data, sound and scenes all read it). */
export function isWrapSceneKey(key: string): key is WrapSceneKey {
  return KNOWN_SCENES.has(key);
}

/** Every LinkedIn carousel page (contract `carousel_pages`). */
export const WRAP_CAROUSEL_PAGES = [
  'letter',
  'minutes',
  'reach',
  'consistency',
  'momentum',
  'rhythm',
  'share',
  'topics',
  'rating',
  'archetype',
  'ps',
] as const;
export type WrapCarouselPage = (typeof WRAP_CAROUSEL_PAGES)[number];

export type WireWrapKind = 'mentor_letter' | 'platform';

/** One edition in GET /api/v1/wraps/current. */
export type WireWrapEditionSummary = {
  key: string;
  kind: WireWrapKind;
  year: number;
  /** Picks the scene registry ("v2", "v3"). */
  design_version: string;
  /** Show the Home banner. */
  entry_banner: boolean;
  /** Show the plain "See EduFurther's 2026 Wrapped" link. */
  platform_wrap: boolean;
  platform_public_link: boolean;
  /** This mentor is in the letter audience. */
  has_letter: boolean;
  sealed: boolean;
  /** The slim bar hides 14 days after. */
  sealed_at: string | null;
  /** "Remind me later" was pressed. */
  banner_dismissed: boolean;
  banner: { first_name: string; archetype_icon: string; body: string } | null;
};

/** `editions: []` when the switch is off. */
export type WireWrapsCurrent = { editions: WireWrapEditionSummary[] };

export type WireWrapFlags = {
  quizzes: boolean;
  goals: boolean;
  seal: boolean;
  quotes: boolean;
  music: boolean;
  auto_advance: boolean;
  /** 3–12, default 6. */
  slide_seconds: number;
  letter_download: boolean;
  carousel_download: boolean;
  platform_wrap: boolean;
  platform_public_link: boolean;
};

export type WireWrapGoals = { mentees: number; hours: number; sessions: number };

/** What every write returns, and `state` on the letter. */
export type WireWrapState = {
  first_opened_at: string | null;
  last_scene_key: string | null;
  banner_dismissed: boolean;
  goals: WireWrapGoals | null;
  goals_set_at: string | null;
  /** Filled by the server once goals are set. */
  ps: string | null;
  sealed_at: string | null;
};

/**
 * A chosen review. `first_name` is a string on /me; the public platform wrap
 * (BE PR 10) sends null. Public output never shows it (`publicQuoteByline`).
 */
export type WireWrapQuote = {
  review_id: string;
  text: string;
  first_name: string | null;
  recommend_score: number;
};

export type WireWrapFigures = {
  sessions: number;
  minutes: number;
  mentees: number;
  returning: number;
  all_time: { months: number; mentees: number; sessions: number };
  /** 12 entries, January first. */
  months: number[];
  active_months: number;
  /** 1–12. */
  busiest_month: number;
  /** ISO weekday 1–7. */
  favourite_day: number;
  favourite_day_pct: number;
  /** 7 entries, Monday first. */
  weekdays: number[];
  /** One decimal; null when hidden. */
  share_pct: number | null;
  top_pct: number | null;
  /** At most 5. */
  topics: { slug: string; display_name: string; pct: number }[];
  rating: { value: number; count: number } | null;
};

export type WireWrapStamp = {
  /** 1–3. */
  slot: number;
  name: string;
  sub: string;
  caption_1: string;
  /** null when the PM leaves it out. */
  caption_2: string | null;
  /** null unless the PM adds one (the PRD's stamps have none). */
  icon: string | null;
};

type Range = [number, number];

export type WireWrapContent = {
  archetype: { name: string; line: string; icon: string };
  stamps: WireWrapStamp[];
  /** Paragraphs, every placeholder filled; the personal line is already the third. */
  letter: string[];
  comparison: { unit_label: string; unit_minutes: number; count: number; closing: string };
  quiz_minutes: { min: number; max: number; step: number; start: number; tolerance: number };
  goals: {
    start: WireWrapGoals;
    step: WireWrapGoals;
    limits: { mentees: Range; hours: Range; sessions: Range };
  };
  carousel_post: string;
  banner_body: string;
  /** 0–4, picked by the PM; the Rating scene plays them in this order. */
  quotes: WireWrapQuote[];
  /** Carousel page 7's quote: one of quotes[].review_id, or null for none. */
  carousel_quote_review_id: string | null;
};

/** GET /api/v1/wraps/{key}/me. 404: off, not in the audience, excluded, or an unknown key. */
export type WireWrapLetter = {
  edition: {
    key: string;
    year: number;
    design_version: string;
    window_start: string;
    window_end: string;
    letter_date: string;
    flags: WireWrapFlags;
  };
  mentor: {
    first_name: string;
    handle: string;
    /** UTM included. */
    profile_url: string;
    /** ISO date. */
    member_since: string;
  };
  /** scene_keys in play order: render ONLY these. */
  scenes: string[];
  carousel_pages: string[];
  figures: WireWrapFigures;
  content: WireWrapContent;
  state: WireWrapState;
};

/** A quiz's answer: minutes (number), a weekday (1–7) or a topic slug. */
export type WireWrapQuizAnswer = { scene_key: string; answer: number | string };

export type WireWrapStatePatch = {
  last_scene_key?: string;
  quiz_answer?: WireWrapQuizAnswer;
  banner_dismissed?: true;
};

/** "METHOD path" → its success body (pending.ts `PendingResponses`). */
export type PendingWrapsResponses = {
  'GET /api/v1/wraps/current': WireWrapsCurrent;
  'GET /api/v1/wraps/{key}/me': WireWrapLetter;
  'PATCH /api/v1/wraps/{key}/me/state': WireWrapState;
  /** 422 out of limits. */
  'PUT /api/v1/wraps/{key}/me/goals': WireWrapState;
  /** Idempotent. */
  'POST /api/v1/wraps/{key}/me/seal': WireWrapState;
};

/** "METHOD path" → its request body, for the pending calls that send one. */
export type PendingWrapsBodies = {
  'PATCH /api/v1/wraps/{key}/me/state': WireWrapStatePatch;
  'PUT /api/v1/wraps/{key}/me/goals': WireWrapGoals;
};
