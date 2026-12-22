import { prefersReducedMotion } from './reducedMotion';

/**
 * How a scroll the page starts should move: 'smooth', or 'auto' (a jump)
 * under prefers-reduced-motion. Read at the moment of the scroll.
 */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}
