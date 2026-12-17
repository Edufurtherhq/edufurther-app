import type { IconName } from '@/components/atoms/Icon/iconNames';

/** Saturday or Sunday (ISO weekday 6 or 7). */
export const isWeekend = (iso: number) => iso >= 6;

/**
 * The favourite day's glyph wherever a tile names it (LetterV3 RECAP and
 * CarouselV3 META draw `weekend` for a Sunday; LetterV2 / CarouselV2
 * `event_repeat` for a Wednesday).
 */
export const dayIcon = (iso: number): IconName => (isWeekend(iso) ? 'weekend' : 'event_repeat');
