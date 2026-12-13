import type { WrapLetter } from '@/lib/api/data/wraps';
import type { CarouselGround } from './2026/CarouselPage';
import { CAROUSEL_2026 } from './2026/registry';
import type { CarouselRegistry } from './types';

/**
 * Each edition's `design_version` picks its carousel, as it picks its scenes
 * (_scenes/index.ts). Kept apart from the scenes so the public Platform wrap,
 * which shares them, never loads the carousel's pages.
 */
const CAROUSELS: Readonly<Record<string, CarouselRegistry<WrapLetter, CarouselGround>>> = {
  v2: CAROUSEL_2026,
  v3: CAROUSEL_2026,
};

/** The design's carousel pages, or null (no carousel: no Share button). */
export function carouselFor(designVersion: string) {
  return CAROUSELS[designVersion] ?? null;
}
