import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import { easeOut } from '../../../_engine/timeline';
import { beats } from '../motion';

/** The topics scene's length (PlatformWrap.dc.html s4b: 6.6 s). */
export const TOPICS_SECONDS = 6.6;

/** The design draws six: the top one on its card, five in the list. */
export const TOPICS_MAX = 6;

export type PlatformTopic = { slug: string; name: string; pct: number };
export type TopicsView = { topics: PlatformTopic[] };

export const selectPlatformTopics = (w: PlatformWrap): TopicsView => ({
  topics: w.figures.topics
    .slice(0, TOPICS_MAX)
    .map((x) => ({ slug: x.slug, name: x.displayName, pct: x.pct })),
});

/** A name's last word apart, for the card's italic ("Document " + "review"). */
export function lastWord(name: string): [string, string] {
  const s = name.trim();
  const i = s.lastIndexOf(' ');
  return i < 0 ? ['', s] : [s.slice(0, i + 1), s.slice(i + 1)];
}

/** One row of the list at a moment: its fade, its slide, and how far its bar has grown. */
export type TopicRow = { opacity: number; x: number; grow: number };

/**
 * The scene at `t` (0..1 of 6.6 s): the top topic's card rises in and its
 * ring and percentage fill; then the rest slide in, their bars growing.
 * Bars are against the largest of the rest, as drawn, not against 100.
 * Reduced motion is the last frame.
 */
export function topicsFrame(t: number, view: TopicsView) {
  const { at } = beats(t, TOPICS_SECONDS);
  const v = easeOut(at(0.6, 1.8));
  const top = view.topics[0];
  return {
    cardOpacity: at(0.2, 0.6),
    cardY: (1 - easeOut(at(0.2, 0.6))) * 30,
    cardScale: 0.96 + 0.04 * easeOut(at(0.2, 0.7)),
    topPct: Math.round((top?.pct ?? 0) * v),
    /** The ring: 0..1 of a turn. */
    ring: (Math.min(Math.max(0, top?.pct ?? 0), 100) / 100) * v,
    rows: view.topics.slice(1).map((x, i): TopicRow => {
      const p = easeOut(at(2.2 + i * 0.25, 2.7 + i * 0.25));
      const grow = easeOut(at(2.4 + i * 0.25, 3.3 + i * 0.25));
      return { opacity: p, x: (1 - p) * 40, grow };
    }),
  };
}

/** Each of the rest's bar, as a share of the largest of them (0..1). */
export function barShares(topics: readonly PlatformTopic[]): number[] {
  const rest = topics.slice(1);
  const max = Math.max(0, ...rest.map((x) => x.pct));
  return rest.map((x) => (max > 0 ? Math.max(0, x.pct) / max : 0));
}
