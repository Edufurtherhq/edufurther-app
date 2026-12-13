'use client';

import { useCallback, useRef } from 'react';
import { usePreview } from '@/lib/api/data/preview';
import { useDeviceChoice } from '@/lib/utils/deviceFlag';
import { useViewport } from './useFit';
import {
  DEFAULT_LAYOUT,
  LAYOUT_STORAGE_KEY,
  WRAP_LAYOUTS,
  decideLayout,
  isWideWindow,
  type WrapLayout,
} from './wrapLayout';

export type WrapLayoutState = {
  layout: WrapLayout;
  /** The Card/Wide choice shows: a large screen only. */
  canSwitch: boolean;
  /** Saves the choice on this device and reports it. */
  choose: (layout: WrapLayout) => void;
  /**
   * True once after a choice changed the layout: the switch moves with it
   * (top-left on the card, in Wide's bottom bar), so the new one takes the
   * focus the chosen button had (LayoutSwitch `claimFocus`).
   */
  claimFocus: () => boolean;
};

/**
 * A wrap's layout for this window (the mentor letter and the Platform wrap):
 * the device's saved choice on a large screen, the card everywhere else. One
 * choice for both: it says how this screen likes a wrap drawn, and holds a
 * layout name only, so a signed-out visitor's is as safe as a mentor's. In Preview as user the choice lasts for
 * the visit (useDeviceChoice writes nothing) and is not reported, so an
 * admin's choice never lands on the previewed mentor or in their metrics.
 */
export function useWrapLayout(onChange?: (layout: WrapLayout) => void): WrapLayoutState {
  const { w, h } = useViewport();
  const [saved, save] = useDeviceChoice(LAYOUT_STORAGE_KEY, WRAP_LAYOUTS, DEFAULT_LAYOUT);
  const previewing = usePreview().sessionId !== null;
  const layout = decideLayout(saved, w, h);
  const refocus = useRef(false);
  const choose = useCallback(
    (next: WrapLayout) => {
      if (next !== layout) refocus.current = true;
      if (next === saved) return;
      save(next);
      if (!previewing) onChange?.(next);
    },
    [layout, saved, save, previewing, onChange],
  );
  const claimFocus = useCallback(() => {
    const claim = refocus.current;
    refocus.current = false;
    return claim;
  }, []);
  return { layout, canSwitch: isWideWindow(w, h), choose, claimFocus };
}
