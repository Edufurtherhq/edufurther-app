import type { WrapLetter, WrapTopic, WrapTopicOption, WrapTopTopic } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { easeOut, segment, typed } from '../../../_engine/timeline';

/**
 * The ranking (LetterV2/V3 v8a): `figures.topics`, most asked first (the
 * backend's order, at most 5), each with its share of sessions. v1 asks from
 * the ranking itself. v2 (`top` set, even to null) asks from `options`
 * (`topic_options`) and the answer is `top` (`top_topic`); null: no reveal.
 */
export type TopicsView = {
  topics: WrapTopic[];
  /** v2 only; undefined on a v1 letter. Null: nothing to show. */
  top?: WrapTopTopic | null;
  options: WrapTopicOption[];
};

/** The most the ranking lists: the #1 card and rows 02 to 05 (the design's topRest). */
const SHOWN = 5;

/**
 * An offering slug's canonical topic, the quiz's key (backend wrap_topics:
 * school and program selection are one topic); any other slug is its own.
 */
const CANONICAL: Readonly<Record<string, string>> = {
  'school-selection': 'school-program-selection',
  'program-selection': 'school-program-selection',
};

/** Whether a ranked topic is the quiz choice `key`, v1 (a slug) or v2 (a canonical key). */
export const isTopic = (slug: string, key: string) => slug === key || CANONICAL[slug] === key;

export const selectTopics = (l: WrapLetter): TopicsView => {
  const f = l.figures;
  const ranked = f.topics.slice(0, SHOWN).map((x) => ({ ...x }));
  if (f.topTopic === undefined) return { topics: ranked, options: [] };
  const top = f.topTopic;
  // The answer is always an option: the top topic is added when the server
  // left it out (or sent no options), else every guess would read as wrong.
  const sent = f.topicOptions ?? [];
  const options =
    top && !sent.some((o) => o.key === top.key)
      ? [...sent, { key: top.key, displayName: top.displayName }]
      : sent;
  return {
    topics: top ? leadWith(ranked, top.key) : [],
    top: top && { ...top },
    options: options.map((o) => ({ ...o })),
  };
};

/**
 * The answer heads the ranking on a tie: the server breaks a tie in shares
 * by the platform's order, the top topic's by bookings, and the #1 card must
 * be the topic the verdict calls right.
 */
export function leadWith(ranked: WrapTopic[], key: string): WrapTopic[] {
  const k = ranked.findIndex((x) => isTopic(x.slug, key));
  if (k <= 0 || ranked[k]!.pct !== ranked[0]!.pct) return ranked;
  return [ranked[k]!, ...ranked.slice(0, k), ...ranked.slice(k + 1)];
}

/**
 * Whether a pick is right: the answer, or a topic tied with it at the top
 * share (owner, 15 Dec: Shakirat's document preparation tied scholarships).
 */
export function isRightPick(topics: readonly WrapTopic[], answer: string, key: string): boolean {
  if (key === answer) return true;
  const top = topics.find((x) => isTopic(x.slug, answer));
  const mine = topics.find((x) => isTopic(x.slug, key));
  return !!top && !!mine && mine.pct === top.pct;
}

/** A quiz choice, v1 or v2: its key (slug) and name. */
export type TopicChoice = { key: string; displayName: string };

/** The quiz: its options and which one is right, from either contract. */
export function quizOf(view: TopicsView): { options: TopicChoice[]; answer: string } | null {
  if (view.top !== undefined) {
    if (!view.top) return null;
    return { options: view.options, answer: view.top.key };
  }
  const first = view.topics[0];
  if (!first) return null;
  return {
    options: view.topics.map((x) => ({ key: x.slug, displayName: x.displayName })),
    answer: first.slug,
  };
}

/**
 * The quiz's options, as indexes into the ranked topics, in label order. The
 * design lists them by rank, which always puts the answer first; the owner
 * chose a stable A–Z order instead (2026-12-11). The answer still ranks by pct.
 */
export const optionOrder = (topics: readonly { displayName: string }[]): number[] =>
  topics
    .map((_, i) => i)
    .sort((a, b) => topics[a]!.displayName.localeCompare(topics[b]!.displayName, 'en'));

/** The question, typed in while the scene waits (4.2 s, LetterV2 scene 8 v8q). */
export function askFrame(t: number) {
  return {
    question: typed(C.topicsAsk, segment(t, 0.04, 0.45)),
    caret: t < 0.47,
    optionsOpacity: segment(t, 0.45, 0.6),
  };
}

/** After the pick (the timeline restarts, 4.2 s): the ranking fills in (v8a), whole percentages. */
export function answerFrame(t: number, topics: readonly WrapTopic[]) {
  const sg = (a: number, b: number) => segment(t, a, b);
  const top = topics[0]?.pct ?? 0;
  const grow = sg(0.3, 0.6);
  return {
    pickOpacity: sg(0, 0.1),
    topOpacity: sg(0.1, 0.25),
    topY: (1 - easeOut(sg(0.1, 0.25))) * 20,
    topPct: Math.round(top * sg(0.15, 0.45)),
    rest: topics.slice(1).map((x) => ({
      pct: Math.round(x.pct * grow),
      // Bars are drawn against the top topic, as in the design.
      width: top > 0 ? (x.pct / top) * 100 * grow : 0,
    })),
  };
}
