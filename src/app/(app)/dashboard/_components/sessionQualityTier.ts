import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { ProgressCircleTone } from '@/components/atoms/ProgressCircle/ProgressCircle';

/**
 * Show-up rate cutoffs (Mentor Home PRD, design TIER): at or above ON_TRACK_MIN
 * reads "On track", at or above NEEDS_ATTENTION_MIN "Needs attention", below it
 * "At risk". A UI decision: the backend defines no quality band.
 */
const ON_TRACK_MIN = 80;
const NEEDS_ATTENTION_MIN = 50;

export type QualityTier = 'good' | 'fair' | 'low';

/** Decided on the displayed (rounded) rate, so the tier never disagrees with the ring. */
export function tierOf(displayRate: number): QualityTier {
  if (displayRate >= ON_TRACK_MIN) return 'good';
  return displayRate >= NEEDS_ATTENTION_MIN ? 'fair' : 'low';
}

/** What each tier draws: the badge, the ring tone and the warning glyph. */
export const TIERS = {
  good: { badge: 'On track', badgeColor: 'green', ring: 'success', icon: 'local_fire_department' },
  fair: { badge: 'Needs attention', badgeColor: 'warning', ring: 'warning', icon: 'warning' },
  low: { badge: 'At risk', badgeColor: 'red', ring: 'danger', icon: 'error' },
} as const satisfies Record<
  QualityTier,
  {
    badge: string;
    badgeColor: 'green' | 'warning' | 'red';
    ring: ProgressCircleTone;
    icon: IconName;
  }
>;

/** The tier's CSS-module suffix: Good / Fair / Low. */
export const TIER_CLASS = { good: 'Good', fair: 'Fair', low: 'Low' } as const;
