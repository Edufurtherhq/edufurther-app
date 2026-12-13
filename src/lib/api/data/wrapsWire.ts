import type { components } from '@/lib/api/generated/schema';

/**
 * Mentor Wrap 2026 (PRD 32): the scene and carousel-page vocabulary this
 * build knows, and the wire shapes as the published spec types them (BE #788).
 * Conventions: months 1–12, ISO weekdays 1 = Monday … 7 = Sunday,
 * percentages 0–100, ISO timestamps.
 */

/** Every scene a letter can play, by its PRD 32 `scene_key`. */
export const WRAP_SCENE_KEYS = [
  'envelope',
  'member_since',
  'contents',
  'minutes',
  'reach',
  // v2: repeat mentees, after reach.
  'returning',
  'consistency',
  // v1 only: new letters don't send it, old ones still play it.
  'momentum',
  'rhythm',
  'share',
  'topics',
  // v1 only (v2 sends reviews in its place).
  'rating',
  // v2: written reviews, then the three stamps onto the envelope.
  'reviews',
  'stamps',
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

type S = components['schemas'];

/* The wire shapes are the published spec's (BE #788). These names are the
   seam the mappers in wraps.ts read; nothing here is hand-typed any more. */
export type WireWrapKind = S['WrapKind'];
export type WireWrapEditionSummary = S['WrapEditionSummaryRead'];
export type WireWrapsCurrent = S['WrapsCurrentRead'];
export type WireWrapFlags = S['WrapFlagsRead'];
export type WireWrapGoals = S['WrapGoals'];
export type WireWrapState = S['WrapStateRead'];
export type WireWrapQuote = S['WrapQuoteRead'];
export type WireWrapFigures = S['WrapFiguresRead'];
export type WireWrapStamp = S['WrapStampRead'];
export type WireWrapContent = S['WrapContentRead'];
export type WireWrapLetter = S['WrapLetterRead'];
export type WireWrapQuizAnswer = S['WrapQuizAnswer'];
export type WireWrapStatePatch = S['WrapStatePatch'];

/* The Platform wrap (PRD 32 PR 7): one shape for both reads, the signed-in
   `/{key}/platform` and the public `/public/{year}`. */
export type WirePlatformWrap = S['PlatformWrapRead'];
export type WirePlatformFigures = S['PlatformFiguresRead'];
export type WirePlatformContent = S['PlatformContentRead'];
export type WirePlatformMentor = S['PlatformMentorRead'];
export type WirePlatformCountry = S['PlatformCountryRead'];

/* ---- Contract v2 (decision 379, the engineering handoff, 12 Dec) ----------
   HAND-WRITTEN until the backend PR lands in the spec: replace these with
   `S[...]` aliases then. Every v2 field is optional here, so a v1 letter
   (BE #788) still type-checks and plays as it did; the mapper in wraps.ts
   falls back to v1 behaviour field by field. Placement and shapes follow
   backend #794 (feat/wrap-doc-rules): tier, rules and reviews top-level; the
   archetype and stamps stay in `content`, now computed.
   TODO(backend #794): once its spec is on development, run gen:api and
   replace these with the generated `S[...]` types. Until then each v2 type
   Omits the generated field it overrides, so the regenerated spec can't
   intersect with these into something neither side sends. */

/**
 * The Home banner (v2, backend #794): `archetype_key` is new and always sent,
 * the same keys as `content.archetype.key`; it and `archetype_icon` are null
 * when the letter has no archetype. A server before #794 sends no key.
 * TODO(backend #794): drop for `S['WrapBannerRead']` once the spec has the key.
 */
export type WireWrapBannerV2 = Omit<S['WrapBannerRead'], 'archetype_icon' | 'archetype_key'> & {
  archetype_icon: string | null;
  archetype_key: string | null;
};

/** A /current edition with the v2 banner. */
export type WireWrapEditionSummaryV2 = Omit<WireWrapEditionSummary, 'banner'> & {
  banner: WireWrapBannerV2 | null;
};

/** /current with v2 banners. */
export type WireWrapsCurrentV2 = Omit<WireWrapsCurrent, 'editions'> & {
  editions: WireWrapEditionSummaryV2[];
};

/** "active" | "light": drives variants only, never shown. */
export type WireWrapTier = 'active' | 'light';

/** `content.archetype` (v2: computed): null means the archetype scene is skipped. */
export type WireWrapArchetypeV2 = { key?: string; name: string; line: string; icon: string };

/** A `content.stamps` entry: v2 adds its badge key and category (slot 1, 2, 3). */
export type WireWrapStampV2 = WireWrapStamp & {
  key?: string;
  category?: 'joining' | 'activity' | 'day';
};

/** The content file as v2 sends it: the archetype may be null, stamps carry keys. */
export type WireWrapContentV2 = Omit<WireWrapContent, 'archetype' | 'stamps'> & {
  archetype: WireWrapArchetypeV2 | null;
  stamps: WireWrapStampV2[];
  /** The letter body's word limit (backend, coming): the final page cuts at a sentence past it. */
  body_max_words?: number | null;
};

export type WireWrapTravel = {
  route: 'lagos_accra' | 'lagos_london' | 'round_trip';
  /** One-way trips (lagos_accra, lagos_london) or round trips (round_trip). */
  count: number;
  /** `count` was rounded up: say "almost". */
  almost: boolean;
};

/** The slide rules the server worked out; the frontend follows them, never re-derives. */
export type WireWrapRules = {
  minutes_guess: boolean;
  day_guess: boolean;
  month_view: 'bars' | 'calendar';
  mentees_view: 'icons' | 'cards';
  show_all_time_mentees: boolean;
  show_all_time_sessions: boolean;
  /** null: minutes only (under two hours). */
  travel: WireWrapTravel | null;
};

/**
 * A written review (v2): the mentee is never named. Newest first, up to 3.
 * `id` is in the same id space as `content.quotes[].review_id`; coming, so optional.
 */
export type WireWrapReview = {
  id?: string;
  text: string;
  stars: number;
  written_on: string;
  /** The reviewer's first name, for the private letter only; null when the account is gone or has none. Optional until the server sends it. */
  mentee_first_name?: string | null;
};

export type WireWrapTopTopic = { key: string; display_name: string; sessions: number };

/** A quiz option. */
export type WireWrapTopicOption = { key: string; display_name: string };

type V2FigureKeys =
  'first_session_date' | 'session_dates' | 'top_topic' | 'topic_options' | 'no_show_sessions';

export type WireWrapFiguresV2 = Omit<WireWrapFigures, V2FigureKeys> & {
  first_session_date?: string | null;
  session_dates?: string[];
  top_topic?: WireWrapTopTopic | null;
  /** Objects; a bare key (the draft's shape) is still read, as a fallback. */
  topic_options?: (WireWrapTopicOption | string)[];
  /** Mapped, not shown yet: its wording needs the owner. */
  no_show_sessions?: number;
};

/** The letter as v2 sends it: v1 plus optional v2 fields. */
export type WireWrapLetterV2 = Omit<
  WireWrapLetter,
  'figures' | 'content' | 'tier' | 'rules' | 'reviews'
> & {
  figures: WireWrapFiguresV2;
  content: WireWrapContentV2;
  tier?: WireWrapTier;
  rules?: WireWrapRules;
  reviews?: WireWrapReview[];
};
