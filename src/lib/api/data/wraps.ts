'use client';

import { clipWords } from '@/lib/utils/text';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { Remote } from '@/types/mentor';
import { ApiError, apiError, normaliseError, retryOnce } from './errors';
import { keys } from './keys';
import { api } from './http';
import { PROBLEM_READ_ONLY } from './previewMiddleware';
import { isPreviewing } from './previewStore';
import { sessionKey, useSession } from './session';
import {
  WRAP_CAROUSEL_PAGES,
  WRAP_SCENE_KEYS,
  type WireWrapEditionSummary,
  type WireWrapEditionSummaryV2,
  type WireWrapFlags,
  type WireWrapGoals,
  type WireWrapLetter,
  type WireWrapLetterV2,
  type WireWrapQuote,
  type WireWrapTopicOption,
  type WireWrapState,
  type WireWrapStatePatch,
  type WrapCarouselPage,
  type WrapSceneKey,
} from './wrapsWire';

/**
 * Mentor Wrap 2026 (PRD 32): the editions on offer (GET /wraps/current), one
 * mentor's letter (GET /wraps/{key}/me), and its three writes.
 *
 * Wire types are the published spec's (wrapsWire.ts aliases, BE #788); the
 * mappers below turn them into the app's camelCase shapes.
 *
 * Preview as user (owner rule): no write leaves the browser. A quiz answer,
 * goals and the seal update the cached letter only, so the admin can walk the
 * whole letter; a 403 read_only_view_as from the server is the same quiet
 * local update. A 404 on a read is "no wrap" (`none`), never an error state.
 */

export type { WrapCarouselPage, WrapSceneKey } from './wrapsWire';

// ---- App-facing shapes ------------------------------------------------------

/** The app's goals; the wire's are mapped field by field (toWireGoals), so a backend rename stops here. */
export type WrapGoals = { mentees: number; hours: number; sessions: number };

export const toWireGoals = (g: WrapGoals): WireWrapGoals => ({
  mentees: g.mentees,
  hours: g.hours,
  sessions: g.sessions,
});

export type WrapEdition = {
  key: string;
  kind: 'mentor_letter' | 'platform';
  year: number;
  designVersion: string;
  entryBanner: boolean;
  platformWrap: boolean;
  platformPublicLink: boolean;
  hasLetter: boolean;
  sealed: boolean;
  sealedAt: string | null;
  bannerDismissed: boolean;
  /**
   * `archetypeIcon` and `archetypeKey` null: the letter has no archetype
   * (contract v2). `archetypeKey` is also null from a server before backend
   * #794, which sends no key; the stamp then goes by the icon.
   */
  banner: {
    firstName: string;
    archetypeKey: string | null;
    archetypeIcon: string | null;
    body: string;
  } | null;
};

export type WrapState = {
  firstOpenedAt: string | null;
  lastSceneKey: string | null;
  bannerDismissed: boolean;
  goals: WrapGoals | null;
  goalsSetAt: string | null;
  /** The server's P.S., once goals are set; null in a preview (built on the server only). */
  ps: string | null;
  sealedAt: string | null;
};

export type WrapFlags = {
  quizzes: boolean;
  goals: boolean;
  seal: boolean;
  quotes: boolean;
  music: boolean;
  autoAdvance: boolean;
  slideSeconds: number;
  letterDownload: boolean;
  carouselDownload: boolean;
  platformWrap: boolean;
  platformPublicLink: boolean;
};

export type WrapQuote = {
  reviewId: string;
  text: string;
  /** For the private letter only: public output uses `publicQuoteByline`. */
  firstName: string | null;
  recommendScore: number;
};

export type WrapTopic = { slug: string; displayName: string; pct: number };

/** v2: the most asked canonical topic and its session count (never a percentage). */
export type WrapTopTopic = { key: string; displayName: string; sessions: number };
export type WrapTopicOption = { key: string; displayName: string };

/** v2: what the mentor's minutes would fly. */
export type WrapTravel = {
  route: 'lagos_accra' | 'lagos_london' | 'round_trip';
  count: number;
  almost: boolean;
};

/**
 * v2 slide rules: the server decides each variant, the scenes follow. A v1
 * letter has none (`WrapLetter.rules` null) and every scene plays as before.
 */
export type WrapRules = {
  minutesGuess: boolean;
  dayGuess: boolean;
  monthView: 'bars' | 'calendar';
  menteesView: 'icons' | 'cards';
  showAllTimeMentees: boolean;
  showAllTimeSessions: boolean;
  travel: WrapTravel | null;
};

/**
 * v2: a written review. `id` matches a quote's reviewId; null until the
 * backend sends it. `menteeFirstName`: the private letter's byline only
 * (null: no name); a shared image draws the public byline (toShareableLetter).
 */
export type WrapReview = {
  id: string | null;
  text: string;
  stars: number;
  writtenOn: string;
  menteeFirstName: string | null;
};

export type WrapFigures = {
  sessions: number;
  minutes: number;
  mentees: number;
  returning: number;
  allTime: { months: number; mentees: number; sessions: number };
  /** 12 entries, January first. */
  months: number[];
  activeMonths: number;
  /** 1–12. */
  busiestMonth: number;
  /** ISO weekday 1 = Monday … 7 = Sunday. */
  favouriteDay: number;
  favouriteDayPct: number;
  /** 7 entries, Monday first. */
  weekdays: number[];
  sharePct: number | null;
  topPct: number | null;
  topics: WrapTopic[];
  rating: { value: number; count: number } | null;
  /** v2 (null on a v1 letter): the first session's date, ISO. */
  firstSessionDate: string | null;
  /** v2 ([] on a v1 letter): this year's session dates, ISO local dates. */
  sessionDates: string[];
  /** v2; undefined on a v1 letter (the topics scene then ranks `topics`). */
  topTopic?: WrapTopTopic | null;
  /** v2: the topics quiz's options; null on a v1 letter. */
  topicOptions: WrapTopicOption[] | null;
  /** v2, mapped only: its wording needs the owner before any scene shows it. */
  noShowSessions: number | null;
};

export type WrapStamp = {
  /** v2: the badge's key and category; null on a v1 letter. */
  key: string | null;
  category: 'joining' | 'activity' | 'day' | null;
  slot: number;
  name: string;
  sub: string;
  caption1: string;
  caption2: string | null;
  icon: string | null;
};

type Range = [number, number];

export type WrapContent = {
  /** v2 null: no archetype this year (the scene is left out). */
  archetype: { key: string | null; name: string; line: string; icon: string } | null;
  /** Sorted by slot. */
  stamps: WrapStamp[];
  letter: string[];
  /** v2 (backend, coming): the letter body's word limit; null: the page's own (letterLayout). */
  bodyMaxWords: number | null;
  comparison: { unitLabel: string; unitMinutes: number; count: number; closing: string };
  quizMinutes: { min: number; max: number; step: number; start: number; tolerance: number };
  goals: {
    start: WrapGoals;
    step: WrapGoals;
    limits: { mentees: Range; hours: Range; sessions: Range };
  };
  carouselPost: string;
  bannerBody: string;
  quotes: WrapQuote[];
  /** Carousel page 7: the PM's pick from quotes, or null (no page-7 quote). */
  carouselQuote: WrapQuote | null;
};

export type WrapLetter = {
  edition: {
    key: string;
    year: number;
    designVersion: string;
    windowStart: string;
    windowEnd: string;
    letterDate: string;
    flags: WrapFlags;
  };
  mentor: { firstName: string; handle: string; profileUrl: string; memberSince: string };
  /** Play order; a key this build doesn't know is left out. */
  scenes: WrapSceneKey[];
  carouselPages: WrapCarouselPage[];
  figures: WrapFigures;
  content: WrapContent;
  state: WrapState;
  /** v2: drives variants only, never shown; null on a v1 letter. */
  tier: 'active' | 'light' | null;
  /** v2 slide rules; null on a v1 letter (every scene plays its v1 way). */
  rules: WrapRules | null;
  /** v2: up to three written reviews, newest first; [] on a v1 letter. */
  reviews: WrapReview[];
};

/** A State patch: the last scene reached, a quiz answer, or "Remind me later". */
export type WrapStatePatch = {
  lastSceneKey?: WrapSceneKey;
  quizAnswer?: { sceneKey: WrapSceneKey; answer: number | string };
  bannerDismissed?: true;
};

// ---- Mapping at the seam ----------------------------------------------------

const SCENES: ReadonlySet<string> = new Set(WRAP_SCENE_KEYS);
const PAGES: ReadonlySet<string> = new Set(WRAP_CAROUSEL_PAGES);
const isScene = (k: string): k is WrapSceneKey => SCENES.has(k);
const KINDS: ReadonlySet<string> = new Set<WrapEdition['kind']>(['mentor_letter', 'platform']);
const isPage = (k: string): k is WrapCarouselPage => PAGES.has(k);

export function toWrapEdition(w: WireWrapEditionSummary | WireWrapEditionSummaryV2): WrapEdition {
  // The v2 banner (backend #794): a key, and nulls with no archetype.
  const e = w as WireWrapEditionSummaryV2;
  return {
    key: e.key,
    kind: e.kind,
    year: e.year,
    designVersion: e.design_version,
    entryBanner: e.entry_banner,
    platformWrap: e.platform_wrap,
    platformPublicLink: e.platform_public_link,
    hasLetter: e.has_letter,
    sealed: e.sealed,
    sealedAt: e.sealed_at,
    bannerDismissed: e.banner_dismissed,
    banner: e.banner
      ? {
          firstName: e.banner.first_name,
          // Absent from a server before #794: read as "no key".
          archetypeKey: e.banner.archetype_key ?? null,
          archetypeIcon: e.banner.archetype_icon ?? null,
          body: e.banner.body,
        }
      : null,
  };
}

export function toWrapState(s: WireWrapState): WrapState {
  return {
    firstOpenedAt: s.first_opened_at,
    lastSceneKey: s.last_scene_key,
    bannerDismissed: s.banner_dismissed,
    goals: s.goals ? { ...s.goals } : null,
    goalsSetAt: s.goals_set_at,
    ps: s.ps,
    sealedAt: s.sealed_at,
  };
}

/** An edition's switches, as both the letter and the Platform wrap read them. */
export function toWrapFlags(f: WireWrapFlags): WrapFlags {
  return {
    quizzes: f.quizzes,
    goals: f.goals,
    seal: f.seal,
    quotes: f.quotes,
    music: f.music,
    autoAdvance: f.auto_advance,
    slideSeconds: f.slide_seconds,
    letterDownload: f.letter_download,
    carouselDownload: f.carousel_download,
    platformWrap: f.platform_wrap,
    platformPublicLink: f.platform_public_link,
  };
}

export const toQuote = (q: WireWrapQuote): WrapQuote => ({
  reviewId: q.review_id,
  text: q.text,
  firstName: q.first_name,
  recommendScore: q.recommend_score,
});

/** The canonical topics' names, for an option the server sends as a bare key. */
const TOPIC_NAMES: Readonly<Record<string, string>> = {
  'document-preparation': 'Document preparation',
  'interview-preparation': 'Interview preparation',
  'test-preparation': 'Test preparation',
  'school-program-selection': 'School and program selection',
  'scholarships-financial-aid': 'Scholarships and financial aid',
};

/** "visa-interview-prep" -> "Visa interview prep": a key the table doesn't know still shows. */
const nameFromKey = (key: string) => {
  const words = key.split(/[-_]+/).filter(Boolean).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const toTopicOption = (o: WireWrapTopicOption | string): WrapTopicOption => {
  if (typeof o !== 'string') return { key: o.key, displayName: o.display_name };
  return { key: o, displayName: TOPIC_NAMES[o] ?? nameFromKey(o) };
};

/**
 * One mentor's letter, v1 or v2. Every v2 field is optional on the wire and
 * falls back to v1 behaviour when absent, so a letter written before v2 plays
 * as it always did.
 */
export function toWrapLetter(w: WireWrapLetter | WireWrapLetterV2): WrapLetter {
  const v2 = w as WireWrapLetterV2;
  const { edition: e, figures: f, content: c } = v2;
  // Both stay in the content file; v2 computes them. A null archetype is "none".
  const archetype = c.archetype && {
    key: c.archetype.key ?? null,
    name: c.archetype.name,
    line: c.archetype.line,
    icon: c.archetype.icon,
  };
  const r = v2.rules;
  return {
    edition: {
      key: e.key,
      year: e.year,
      designVersion: e.design_version,
      windowStart: e.window_start,
      windowEnd: e.window_end,
      letterDate: e.letter_date,
      flags: toWrapFlags(e.flags),
    },
    mentor: {
      firstName: w.mentor.first_name,
      handle: w.mentor.handle,
      profileUrl: w.mentor.profile_url,
      memberSince: w.mentor.member_since,
    },
    // The server's list is final (every switch applied); a scene a newer
    // backend adds before this build knows it is skipped, not drawn blank.
    // The server leaves the archetype out when it has none; guarded here too.
    // Likewise the share scene with no share (a light year sends null).
    scenes: w.scenes
      .filter(isScene)
      .filter((k) => k !== 'archetype' || archetype !== null)
      .filter((k) => k !== 'share' || f.share_pct !== null),
    carouselPages: w.carousel_pages.filter(isPage),
    figures: {
      sessions: f.sessions,
      minutes: f.minutes,
      mentees: f.mentees,
      returning: f.returning,
      allTime: { ...f.all_time },
      months: [...f.months],
      activeMonths: f.active_months,
      busiestMonth: f.busiest_month,
      favouriteDay: f.favourite_day,
      favouriteDayPct: f.favourite_day_pct,
      weekdays: [...f.weekdays],
      sharePct: f.share_pct,
      topPct: f.top_pct,
      topics: f.topics.map((t) => ({ slug: t.slug, displayName: t.display_name, pct: t.pct })),
      rating: f.rating ? { ...f.rating } : null,
      firstSessionDate: f.first_session_date ?? null,
      sessionDates: [...(f.session_dates ?? [])],
      ...(f.top_topic !== undefined && {
        topTopic: f.top_topic && {
          key: f.top_topic.key,
          displayName: f.top_topic.display_name,
          sessions: f.top_topic.sessions,
        },
      }),
      topicOptions: f.topic_options ? f.topic_options.map(toTopicOption) : null,
      noShowSessions: f.no_show_sessions ?? null,
    },
    content: {
      archetype,
      stamps: [...c.stamps]
        .sort((a, b) => a.slot - b.slot)
        .map((s) => ({
          key: s.key ?? null,
          category: s.category ?? null,
          slot: s.slot,
          name: s.name,
          sub: s.sub,
          caption1: s.caption_1,
          caption2: s.caption_2,
          icon: s.icon,
        })),
      letter: [...c.letter],
      bodyMaxWords: c.body_max_words ?? null,
      comparison: {
        unitLabel: c.comparison.unit_label,
        unitMinutes: c.comparison.unit_minutes,
        count: c.comparison.count,
        closing: c.comparison.closing,
      },
      quizMinutes: { ...c.quiz_minutes },
      goals: {
        start: { ...c.goals.start },
        step: { ...c.goals.step },
        limits: {
          mentees: range(c.goals.limits.mentees),
          hours: range(c.goals.limits.hours),
          sessions: range(c.goals.limits.sessions),
        },
      },
      carouselPost: c.carousel_post,
      bannerBody: c.banner_body,
      quotes: c.quotes.map(toQuote),
      // An id that isn't one of the quotes is no quote, never a guess.
      carouselQuote: (() => {
        const q = c.quotes.find((x) => x.review_id === c.carousel_quote_review_id);
        return q ? toQuote(q) : null;
      })(),
    },
    state: toWrapState(w.state),
    tier: v2.tier ?? null,
    rules: r
      ? {
          minutesGuess: r.minutes_guess,
          dayGuess: r.day_guess,
          monthView: r.month_view,
          menteesView: r.mentees_view,
          showAllTimeMentees: r.show_all_time_mentees,
          showAllTimeSessions: r.show_all_time_sessions,
          travel: r.travel && { ...r.travel },
        }
      : null,
    reviews: (v2.reviews ?? []).slice(0, 3).map((x) => ({
      id: x.id ?? null,
      text: x.text,
      stars: x.stars,
      writtenOn: x.written_on,
      menteeFirstName: x.mentee_first_name ?? null,
    })),
  };
}

export function toWireStatePatch(p: WrapStatePatch): WireWrapStatePatch {
  return {
    ...(p.lastSceneKey !== undefined && { last_scene_key: p.lastSceneKey }),
    ...(p.quizAnswer && {
      quiz_answer: { scene_key: p.quizAnswer.sceneKey, answer: p.quizAnswer.answer },
    }),
    ...(p.bannerDismissed && { banner_dismissed: true as const }),
  };
}

// ---- Guardrail --------------------------------------------------------------

/** What a public page (the LinkedIn carousel, Platform wrap) shows under a quote. */
export const PUBLIC_QUOTE_BYLINE = 'A mentee';

/**
 * The byline for a quote in any public output (PRD 32 guardrail): never the
 * mentee's first name, whatever the payload carries.
 */
export function publicQuoteByline(_quote: Pick<WrapQuote, 'firstName'>): string {
  return PUBLIC_QUOTE_BYLINE;
}

/** A quote as public output may carry it: no first name to render by mistake. */
export type PublicWrapQuote = Omit<WrapQuote, 'firstName'> & { byline: string };

/** The only way to a public quote: the first name is dropped, not hidden. */
export function toPublicQuote({ firstName: _dropped, ...q }: WrapQuote): PublicWrapQuote {
  return { ...q, byline: PUBLIC_QUOTE_BYLINE };
}

/** A note's words in a shared image: about two lines, so three notes fit whole. */
const SHARED_NOTE_CHARS = 84;

/**
 * The letter as a shared page image may draw it (owner, 2026-12-13): every
 * quote's first name dropped (the notes then read "A mentee"), every written
 * review's name replaced by the public byline, each note's words clipped at a
 * word with an ellipsis (the image draws no CSS clamp), and no no-show
 * figure. The only letter a per-page share draws from.
 */
export function toShareableLetter(l: WrapLetter): WrapLetter {
  const clip = (text: string) => clipWords(text, SHARED_NOTE_CHARS);
  const unnamed = (q: WrapQuote): WrapQuote => ({ ...q, text: clip(q.text), firstName: null });
  return {
    ...l,
    reviews: l.reviews.map((r) => ({
      ...r,
      text: clip(r.text),
      menteeFirstName: PUBLIC_QUOTE_BYLINE,
    })),
    figures: { ...l.figures, noShowSessions: null },
    content: {
      ...l.content,
      quotes: l.content.quotes.map(unnamed),
      carouselQuote: l.content.carouselQuote && unnamed(l.content.carouselQuote),
    },
  };
}

// ---- Local state (Preview as user) ------------------------------------------

/** The server sets first_opened_at on the first scene or quiz answer, never on
 *  Remind me later alone (BE #788); the local copy does the same. */
const opened = (s: WrapState, p: WrapStatePatch, now: string) =>
  s.firstOpenedAt ?? (p.lastSceneKey || p.quizAnswer ? now : null);

/** A State patch applied here, as the server would apply it (quiz answers are kept for metrics only). */
export function localStatePatch(s: WrapState, p: WrapStatePatch, now: string): WrapState {
  return {
    ...s,
    firstOpenedAt: opened(s, p, now),
    lastSceneKey: p.lastSceneKey ?? s.lastSceneKey,
    bannerDismissed: p.bannerDismissed ? true : s.bannerDismissed,
  };
}

/** Goals saved here. `ps` stays as it was: the server writes the P.S. */
export function localGoals(s: WrapState, goals: WrapGoals, now: string): WrapState {
  return { ...s, goals: { ...goals }, goalsSetAt: now };
}

/** Sealed here; idempotent, as the server's seal. */
export function localSeal(s: WrapState, now: string): WrapState {
  return { ...s, sealedAt: s.sealedAt ?? now };
}

// ---- Reads ------------------------------------------------------------------

/**
 * In Preview as user the cache is the only copy of what the admin did (no
 * write leaves), so it never refetches over it; leaving the preview clears
 * the cache anyway.
 */
const previewFreshness = () =>
  isPreviewing() ? { staleTime: Infinity, refetchOnWindowFocus: false } : { staleTime: 60_000 };

/**
 * The wrap editions for the signed-in viewer (Home banner, the platform
 * link). Empty when the switch is off, and on a 404.
 */
export function useWrapsCurrent(userId: string | null, active = true): Remote<WrapEdition[]> {
  const session = useSession();
  const enabled = active && !!userId && session.status !== 'unknown';
  const query = useQuery({
    queryKey: keys.wraps.current(sessionKey(session)),
    enabled,
    ...previewFreshness(),
    retry: retryOnce,
    queryFn: async ({ signal }): Promise<WrapEdition[]> => {
      const { data, error, response } = await api.GET('/api/v1/wraps/current', { signal });
      if (response.status === 404) return [];
      if (!data) throw apiError(response.status, error, response);
      // A kind a newer backend adds is skipped until this build knows it.
      return data.editions.filter((e) => KINDS.has(e.kind)).map(toWrapEdition);
    },
  });
  return {
    data: query.data ?? null,
    isLoading: enabled && query.isPending,
    error: query.error ? normaliseError(query.error) : null,
    retry: () => void query.refetch(),
  };
}

/**
 * One mentor's letter. `none`: the server answered 404 (off, not in the
 * audience, excluded, unknown key): the page renders nothing, not an error.
 */
export type WrapLetterRead = Remote<WrapLetter> & { none: boolean };

export function useWrapLetter(key: string | null, userId: string | null): WrapLetterRead {
  const session = useSession();
  const enabled = !!key && !!userId && session.status !== 'unknown';
  const query = useQuery({
    queryKey: keys.wraps.letter(key ?? '', sessionKey(session)),
    enabled,
    ...previewFreshness(),
    retry: retryOnce,
    queryFn: async ({ signal }): Promise<WrapLetter | null> => {
      const { data, error, response } = await api.GET('/api/v1/wraps/{key}/me', {
        params: { path: { key: key! } },
        signal,
      });
      if (response.status === 404) return null;
      if (!data) throw apiError(response.status, error, response);
      // openapi-fetch widens the schema's [min, max] pairs to number[]; the
      // body is the schema's WrapLetterRead, and range() reads the pairs.
      return toWrapLetter(data as WireWrapLetterV2);
    },
  });
  return {
    data: query.data ?? null,
    isLoading: enabled && query.isPending,
    error: query.error ? normaliseError(query.error) : null,
    none: query.data === null,
    retry: () => void query.refetch(),
  };
}

// ---- Writes -----------------------------------------------------------------

/** The server's 403 for a write in Preview as user (previewMiddleware answers the same). */
function isReadOnlyViewAs(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const p = error as { type?: unknown; code?: unknown };
  return p.type === PROBLEM_READ_ONLY || p.code === 'read_only_view_as';
}

/** Puts a State on the cached letter and the matching edition in /current. */
export function setWrapState(qc: QueryClient, key: string, who: string, state: WrapState) {
  qc.setQueryData<WrapLetter | null>(keys.wraps.letter(key, who), (old) =>
    old ? { ...old, state } : old,
  );
  qc.setQueryData<WrapEdition[]>(keys.wraps.current(who), (old) =>
    old?.map((e) =>
      e.key === key
        ? {
            ...e,
            bannerDismissed: state.bannerDismissed,
            sealed: state.sealedAt !== null,
            sealedAt: state.sealedAt,
          }
        : e,
    ),
  );
}

/** The spec types a [min, max] pair as number[]; the contract sends two. */
function range(r: readonly number[]): Range {
  return [r[0] ?? 0, r[1] ?? 0];
}

/** What each write's client call resolves to: State on success. */
type WireStateResult = { data?: WireWrapState; error?: unknown; response: Response };

/**
 * One wrap write. Resolves to the State now cached, or null when there was
 * nothing to update (a preview before the letter loaded). Throws ApiError
 * (normaliseError it for copy) on any other refusal.
 */
function useWrapWrite<V>(
  key: string,
  send: (key: string, v: V) => Promise<WireStateResult>,
  local: (s: WrapState, v: V, now: string) => WrapState,
  localEdition: (e: WrapEdition, v: V, now: string) => WrapEdition = (e) => e,
) {
  const qc = useQueryClient();
  const who = sessionKey(useSession());
  return useMutation<WrapState | null, ApiError, V>({
    // One letter's writes run in order: a later reply never lands under an
    // earlier one (each carries the whole State).
    scope: { id: `wrap:${key}:${who}` },
    networkMode: 'always',
    // A read in flight would land after this write and undo it.
    onMutate: () => qc.cancelQueries({ queryKey: keys.wraps.letter(key, who) }),
    mutationFn: async (v) => {
      const here = () => {
        const now = new Date().toISOString();
        const s = qc.getQueryData<WrapLetter | null>(keys.wraps.letter(key, who))?.state;
        if (s) return local(s, v, now);
        // No letter cached (Home's banner): the edition in /current still changes.
        qc.setQueryData<WrapEdition[]>(keys.wraps.current(who), (old) =>
          old?.map((e) => (e.key === key ? localEdition(e, v, now) : e)),
        );
        return null;
      };
      if (isPreviewing()) return here();
      const { data, error, response } = await send(key, v);
      if (data) return toWrapState(data);
      // Only a preview that began mid-call; for a real mentor it is an error, never a fake save.
      if (response.status === 403 && isReadOnlyViewAs(error) && isPreviewing()) return here();
      throw apiError(response.status, error, response);
    },
    onSuccess: (state) => {
      if (state) setWrapState(qc, key, who, state);
    },
  });
}

const path = (key: string) => ({ path: { key } });

/** PATCH …/me/state: the last scene reached, a quiz answer, or "Remind me later". */
export function usePatchWrapState(key: string) {
  return useWrapWrite<WrapStatePatch>(
    key,
    (k, p) =>
      api.PATCH('/api/v1/wraps/{key}/me/state', {
        params: path(k),
        body: toWireStatePatch(p),
      }),
    localStatePatch,
    (e, p) => (p.bannerDismissed ? { ...e, bannerDismissed: true } : e),
  );
}

/** PUT …/me/goals: the 2027 goals (422 outside `content.goals.limits`). */
export function usePutWrapGoals(key: string) {
  return useWrapWrite<WrapGoals>(
    key,
    (k, goals) =>
      api.PUT('/api/v1/wraps/{key}/me/goals', {
        params: path(k),
        body: toWireGoals(goals),
      }),
    localGoals,
  );
}

/** POST …/me/seal: seals the letter (idempotent). */
export function useSealWrapLetter(key: string) {
  return useWrapWrite<void>(
    key,
    (k) => api.POST('/api/v1/wraps/{key}/me/seal', { params: path(k) }),
    (s, _v, now) => localSeal(s, now),
    (e, _v, now) => ({ ...e, sealed: true, sealedAt: e.sealedAt ?? now }),
  );
}
