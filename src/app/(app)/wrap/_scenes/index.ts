import type { PlatformWrap } from '@/lib/api/data/platformWrap';
import type { WrapLetter } from '@/lib/api/data/wraps';
import type { MountOffscreen, SceneEntry, SceneRegistry } from '../_engine/types';
import { BAR_FROM_2026, REGISTRY_2026 } from './2026/registry';
import { PLATFORM_2026 } from './platform2026/registry';

type Design = {
  registry: SceneRegistry<WrapLetter>;
  barFrom: string;
  /** Saves the final letter page as an image (the Download button). */
  saveLetter?: (letter: WrapLetter, mount: MountOffscreen) => Promise<void>;
  /**
   * The pages whose Share and Download send that page alone (owner,
   * 2026-12-13). Any other page with the bar (the goals, the last page)
   * keeps the whole letter's: the letter PNG and the carousel.
   */
  sharePages: ReadonlySet<string>;
};

/** The 2026 letter's PNG: its drawing code loads only when Download is pressed. */
const saveLetter2026 = (l: WrapLetter, mount: MountOffscreen) =>
  import('./2026/letter/letterImage').then((m) => m.downloadLetterPng(l, mount));

/**
 * The 2026 scenes with a wide arrangement (wide-screen PRs 1 to 3). Kept
 * here, not in the registry, while scenes are being changed elsewhere. Not
 * wide: momentum and rating (the server no longer sends them); they show
 * their phone drawing, centred (_shell/wrapLayout.ts).
 */
export const WIDE_2026: ReadonlySet<string> = new Set([
  'envelope',
  'member_since',
  'contents',
  'minutes',
  'share',
  'reach',
  'returning',
  'consistency',
  'rhythm',
  'topics',
  'reviews',
  'stamps',
  'archetype',
  'recap',
  'goals',
  'letter',
]);

export function withWide<L>(registry: SceneRegistry<L>, wide: ReadonlySet<string>) {
  return Object.fromEntries(
    Object.entries(registry).map(([k, s]) => [k, wide.has(k) ? { ...s, wide: true } : s]),
  ) as SceneRegistry<L>;
}

const WIDE_REGISTRY_2026 = withWide(REGISTRY_2026, WIDE_2026);

/** The 2026 pages a mentor can share on their own: the year's figures, not the goals form or the letter. */
export const SHARE_PAGES_2026: ReadonlySet<string> = new Set([
  'minutes',
  'share',
  'topics',
  'rating',
  'reviews',
  'stamps',
  'archetype',
  'reach',
  'returning',
  'consistency',
  'momentum',
  'rhythm',
  'recap',
]);

/**
 * Each edition's `design_version` picks its design (PRD 32: "chosen by the
 * edition's design_version"). A 2027 design adds its folder and a row here;
 * 2026 stays as it is for its archive.
 */
const DESIGNS: Readonly<Record<string, Design>> = {
  v2: {
    registry: WIDE_REGISTRY_2026,
    barFrom: BAR_FROM_2026,
    saveLetter: saveLetter2026,
    sharePages: SHARE_PAGES_2026,
  },
  v3: {
    registry: WIDE_REGISTRY_2026,
    barFrom: BAR_FROM_2026,
    saveLetter: saveLetter2026,
    sharePages: SHARE_PAGES_2026,
  },
};

export function designFor(version: string): Design | null {
  return DESIGNS[version] ?? null;
}

/**
 * The scenes to play: the backend's list, in its order (it has applied every
 * switch, override and show rule), keeping only scenes this design has.
 */
export function resolveScenes(
  registry: SceneRegistry<WrapLetter>,
  keys: readonly string[],
): SceneEntry<WrapLetter>[] {
  return keys.flatMap((k) => (registry[k] ? [registry[k]] : []));
}

// ---- The Platform wrap (PRD 32 PR 7) ----------------------------------------

/**
 * A Platform wrap design: its scenes by key, and the order it plays them in
 * (the platform payload has no scene list; the design decides). `shows` drops
 * a scene the year has nothing for (no quotes, no rating).
 */
export type PlatformDesign = {
  registry: SceneRegistry<PlatformWrap>;
  order: readonly string[];
  shows?: (key: string, wrap: PlatformWrap) => boolean;
};

/**
 * The 2026 Platform scenes with a wide arrangement (PR 7f, the letter's Wide
 * pattern: words left, the picture right). Not wide: the outro, one sentence
 * read top to bottom inside its airmail border; it shows its card drawing,
 * centred.
 */
export const WIDE_PLATFORM_2026: ReadonlySet<string> = new Set([
  'title',
  'mentees',
  'mentors',
  'pairs',
  'minutes',
  'sessions',
  'topics',
  'journeys',
  'rhythm',
  'wins',
  'voices',
  'shipped',
  'thanks',
]);

const WIDE_PLATFORM_DESIGN_2026: PlatformDesign = {
  ...PLATFORM_2026,
  registry: withWide(PLATFORM_2026.registry, WIDE_PLATFORM_2026),
};

/**
 * 2026 has one Platform design (PlatformWrap.dc.html). The platform edition's
 * design_version is the team's to set, so the versions the letters use pick
 * it too; a 2027 design adds its folder and its own versions here.
 */
const PLATFORM_DESIGNS: Readonly<Record<string, PlatformDesign>> = {
  v1: WIDE_PLATFORM_DESIGN_2026,
  v2: WIDE_PLATFORM_DESIGN_2026,
  v3: WIDE_PLATFORM_DESIGN_2026,
};

export function platformDesignFor(version: string): PlatformDesign | null {
  return PLATFORM_DESIGNS[version] ?? null;
}

/** The design's scenes in its order, without the ones this year has nothing for. */
export function resolvePlatformScenes(
  design: PlatformDesign,
  wrap: PlatformWrap,
): SceneEntry<PlatformWrap>[] {
  return design.order.flatMap((k) => {
    const s = design.registry[k];
    return s && (design.shows?.(k, wrap) ?? true) ? [s] : [];
  });
}
