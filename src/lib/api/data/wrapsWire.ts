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
   falls back to v1 behaviour field by field. Names follow the draft contract
   and may move with the backend PR. */

/** "active" | "light": drives variants only, never shown. */
export type WireWrapTier = 'active' | 'light';

/** The server's archetype (v2): null means the archetype scene is skipped. */
export type WireWrapArchetypeV2 = { key: string; name: string; line: string; icon: string };

/** A v2 stamp: the v1 stamp plus its badge key and category (slot 1, 2, 3). */
export type WireWrapStampV2 = WireWrapStamp & {
  key: string;
  category: 'joining' | 'activity' | 'day';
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

/** A written review (v2): the mentee is never named. Newest first, up to 3. */
export type WireWrapReview = { text: string; stars: number; written_on: string };

export type WireWrapTopTopic = { key: string; display_name: string; sessions: number };

/** A quiz option: the draft names the canonical keys; a display name may come with it. */
export type WireWrapTopicOption = string | { key: string; display_name: string };

export type WireWrapFiguresV2 = WireWrapFigures & {
  first_session_date?: string | null;
  session_dates?: string[];
  top_topic?: WireWrapTopTopic | null;
  topic_options?: WireWrapTopicOption[];
  /** Mapped, not shown yet: its wording needs the owner. */
  no_show_sessions?: number;
};

/** The letter as v2 sends it: v1 plus optional v2 fields. */
export type WireWrapLetterV2 = Omit<WireWrapLetter, 'figures'> & {
  figures: WireWrapFiguresV2;
  tier?: WireWrapTier;
  archetype?: WireWrapArchetypeV2 | null;
  stamps?: WireWrapStampV2[];
  rules?: WireWrapRules;
  reviews?: WireWrapReview[];
};
