'use client';

import { useMediaQuery } from './useMediaQuery';

/**
 * The app's 768px breakpoint by width alone: a layout that changes below it,
 * whatever the pointer (a narrow desktop window included). Not PHONE_QUERY,
 * which also asks for a touch screen. Its own module, so a test that mocks
 * useMediaQuery still answers this.
 */
export const NARROW_QUERY = '(max-width: 767px)';

/** Whether the viewport is under the 768px breakpoint (NARROW_QUERY). */
export function useIsNarrow(): boolean {
  return useMediaQuery(NARROW_QUERY);
}
