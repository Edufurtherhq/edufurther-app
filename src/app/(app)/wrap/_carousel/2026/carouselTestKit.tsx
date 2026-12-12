import { render } from '@testing-library/react';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { resolvePages, type PageContext } from '../types';
import { CarouselPage } from './CarouselPage';
import { AT_REST } from './pageMotion';
import { CAROUSEL_2026 } from './registry';

/** Carousel tests only: what every page knows besides its view. */
export const ctxOf = (l: WrapLetter): PageContext => ({
  first: l.mentor.firstName,
  year: l.edition.year,
});

/** Every key the 2026 carousel draws (consistency and momentum share a page). */
export const ALL_KEYS = Object.keys(CAROUSEL_2026).filter((k) => k !== 'momentum');

/** Every page this letter draws, at rest, as the carousel lays them out. */
export function renderPages(l: WrapLetter, keys: readonly string[] = l.carouselPages) {
  const pages = resolvePages(CAROUSEL_2026, keys, l);
  return render(
    <div>
      {pages.map((p, i) => (
        <CarouselPage key={p.key} page={p} n={i + 1} of={pages.length} ctx={ctxOf(l)} m={AT_REST} />
      ))}
    </div>,
  );
}
