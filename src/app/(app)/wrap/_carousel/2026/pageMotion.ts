import { easeBack, easeOut, segment } from '../../_engine/timeline';
import type { PageMotion, Rise } from '../types';

/** A page's entrance lasts 1.1 s (CarouselV2 anim()). */
export const PAGE_IN_MS = 1100;

const rise = (t: number, a: number, b: number): Rise => {
  const p = segment(t, a, b);
  return { opacity: p, y: (1 - easeOut(p)) * 18 };
};

/**
 * The 2026 carousel's entrance (CarouselV2/V3.dc.html renderVals): three
 * rises 18px up, staggered, and the seal or stamp springing from half size.
 * `t` 0..1 over PAGE_IN_MS; 1 is the page at rest (the PDF, reduced motion).
 */
export function pageMotion(t: number): PageMotion {
  return {
    e1: rise(t, 0, 0.45),
    e2: rise(t, 0.2, 0.65),
    e3: rise(t, 0.4, 0.85),
    seal: 0.5 + 0.5 * easeBack(segment(t, 0.25, 0.75), 1.5),
  };
}

/** The page at rest. */
export const AT_REST: PageMotion = pageMotion(1);

/** A rise as inline style. */
export const riseStyle = (r: Rise) => ({
  opacity: r.opacity,
  transform: `translateY(${r.y.toFixed(1)}px)`,
});
