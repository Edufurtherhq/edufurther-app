import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter, WrapTopic, WrapTopicOption, WrapTopTopic } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { easeOut, segment, typed } from '../../../_engine/timeline';

/**
 * v1: the topics, most asked first (the backend's order, at most 5), ranked
 * by percentage. v2 (`top` set, even to null): the top topic and its session
 * count, never a percentage; the quiz offers `options` (`topic_options`).
 */
export type TopicsView = {
  topics: WrapTopic[];
  /** v2 only; undefined on a v1 letter. Null: nothing to show. */
  top?: WrapTopTopic | null;
  options: WrapTopicOption[];
};

export const selectTopics = (l: WrapLetter): TopicsView => {
  const f = l.figures;
  if (f.topTopic === undefined) return { topics: f.topics, options: [] };
  const top = f.topTopic;
  // The answer is always an option: the top topic is added when the server
  // left it out (or sent no options), else every guess would read as wrong.
  const sent = f.topicOptions ?? [];
  const options =
    top && !sent.some((o) => o.key === top.key)
      ? [...sent, { key: top.key, displayName: top.displayName }]
      : sent;
  return { topics: [], top: top && { ...top }, options: options.map((o) => ({ ...o })) };
};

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

/** Each help area's glyph (LetterV2 TOPICS); an area the design didn't draw takes the scene's own. */
const ICONS: Readonly<Record<string, IconName>> = {
  'document-preparation': 'description',
  'scholarships-financial-aid': 'payments',
  'school-selection': 'school',
  // v2's canonical topic: school and program selection as one.
  'school-program-selection': 'school',
  'interview-preparation': 'forum',
  'test-preparation': 'edit_note',
};
/**
 * The quiz's options, as indexes into the ranked topics, in label order. The
 * design lists them by rank, which always puts the answer first; the owner
 * chose a stable A–Z order instead (2026-12-11). The answer still ranks by pct.
 */
export const optionOrder = (topics: readonly { displayName: string }[]): number[] =>
  topics
    .map((_, i) => i)
    .sort((a, b) => topics[a]!.displayName.localeCompare(topics[b]!.displayName, 'en'));

export const topicIcon = (slug: string): IconName => ICONS[slug] ?? 'lightbulb';

/** The question, typed in while the scene waits (4.2 s, LetterV2 scene 8 v8q). */
export function askFrame(t: number) {
  return {
    question: typed(C.topicsAsk, segment(t, 0.04, 0.45)),
    caret: t < 0.47,
    optionsOpacity: segment(t, 0.45, 0.6),
  };
}

/** After the pick (the timeline restarts, 4.2 s): the ranking fills in (v8a). */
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
