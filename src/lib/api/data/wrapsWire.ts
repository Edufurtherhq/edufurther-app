import type { components } from '@/lib/api/generated/schema';

/**
 * Mentor Wrap 2026 (PRD 32): the scene and carousel-page vocabulary this
 * build knows, and the wire shapes as the published spec types them.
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
  // The monthly page by tier (owner, 15 Dec): consistency for an active
  // letter, momentum for a light one; the backend sends one or the other.
  'consistency',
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

/* The wire shapes are the published spec's. These names are the seam the
   mappers in wraps.ts read; nothing here is hand-typed. */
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

/* Contract v2 (decision 379; BE #794, #803–#805, backend development
   6336f9a5): the same spec, no hand-written field left. */
export type WireWrapBanner = S['WrapBannerRead'];
export type WireWrapArchetype = S['WrapArchetypeRead'];
export type WireWrapTier = WireWrapLetter['tier'];
export type WireWrapRules = S['WrapRulesRead'];
export type WireWrapTravel = S['WrapTravelRead'];
export type WireWrapReview = S['WrapReviewRead'];
export type WireWrapTopTopic = S['WrapTopTopicRead'];
export type WireWrapTopicOption = S['WrapTopicOptionRead'];
