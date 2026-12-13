import { createElement, type ComponentType, type ReactNode } from 'react';
import type { IconName } from '@/components/atoms/Icon/iconNames';

/**
 * The LinkedIn carousel's page vocabulary (PRD 32): a design registers each
 * page it draws by its `carousel_pages` key, as the letter registers scenes.
 * A page reads the letter once (`select`) and draws from that view at any
 * moment of its entrance (`motion`), so the preview can play it in and the
 * PDF can take it at rest with the same drawing.
 */

/** One element rising into place: its opacity and how far below it still is (px). */
export type Rise = { opacity: number; y: number };

/** A page's entrance at a moment: three staggered rises and the seal's scale. */
export type PageMotion = { e1: Rise; e2: Rise; e3: Rise; seal: number };

/**
 * What every page knows besides its own view. `still`: drawn for the PDF, so
 * nothing that loops (the archetype's rays and twinkles) moves under the capture.
 */
export type PageContext = { first: string; year: number; still?: boolean };

export type PageProps<V> = { view: V; m: PageMotion; ctx: PageContext };

/** A page as the carousel holds it: its key, ground and label, and its drawing. */
export type CarouselPageDef<L, G extends string = string> = {
  key: string;
  ground: G;
  /** Its short name ("Minutes"): the thumbnails and "Page 2 of 9: Minutes". */
  label: string;
  /** Its thumbnail's glyph (the design's META icon), or the letter's own (the archetype's). */
  icon: IconName | ((letter: L) => IconName);
  /** Selects this letter's view and returns its drawing, or null when the letter can't draw it. */
  prepare: (letter: L) => ((m: PageMotion, ctx: PageContext) => ReactNode) | null;
};

export type CarouselRegistry<L, G extends string = string> = Readonly<
  Record<string, CarouselPageDef<L, G>>
>;

/** Register a page: its view is selected once per letter, not every frame. */
export function definePage<L, V, G extends string>(def: {
  key: string;
  ground: G;
  label: string;
  icon: IconName | ((letter: L) => IconName);
  /** Null: nothing to draw for this letter (the page is skipped and the rest renumber). */
  select: (letter: L) => V | null;
  Component: ComponentType<PageProps<V>>;
}): CarouselPageDef<L, G> {
  const { key, ground, label, icon, select, Component } = def;
  return {
    key,
    ground,
    label,
    icon,
    prepare: (letter) => {
      const view = select(letter);
      if (view === null) return null;
      return (m, ctx) => createElement(Component, { view, m, ctx });
    },
  };
}

/** A page ready to draw: in the backend's order, numbered among the drawable ones. */
export type ResolvedPage<G extends string = string> = {
  key: string;
  ground: G;
  label: string;
  icon: IconName;
  draw: (m: PageMotion, ctx: PageContext) => ReactNode;
};

const glyph = <L>(icon: IconName | ((letter: L) => IconName), letter: L) =>
  typeof icon === 'function' ? icon(letter) : icon;

/**
 * The pages to draw: the backend's list in its order (it has applied every
 * rule), keeping those this design has and this letter can draw. A key a
 * newer backend adds before this build knows it is skipped, never drawn blank.
 */
export function resolvePages<L, G extends string>(
  registry: CarouselRegistry<L, G>,
  keys: readonly string[],
  letter: L,
): ResolvedPage<G>[] {
  return keys.flatMap((k) => {
    const def = registry[k];
    const draw = def?.prepare(letter);
    return def && draw
      ? [{ key: k, ground: def.ground, label: def.label, icon: glyph(def.icon, letter), draw }]
      : [];
  });
}
