/** The media query for "this visitor asked for less motion". */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Whether the visitor asked for less motion, read now: false on the server,
 * where matchMedia is missing, or when it throws. A component that redraws on
 * a change reads `useMediaQuery(REDUCED_MOTION_QUERY)` instead.
 */
export function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' && window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches === true
    );
  } catch {
    return false;
  }
}
