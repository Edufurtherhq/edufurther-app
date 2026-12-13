'use client';

import { useCallback } from 'react';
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
};

/**
 * The letter's layout for this window: the device's saved choice on a large
 * screen, the card everywhere else. In Preview as user the choice lasts for
 * the visit (useDeviceChoice writes nothing) and is not reported, so an
 * admin's choice never lands on the previewed mentor or in their metrics.
 */
export function useWrapLayout(onChange?: (layout: WrapLayout) => void): WrapLayoutState {
  const { w, h } = useViewport();
  const [saved, save] = useDeviceChoice(LAYOUT_STORAGE_KEY, WRAP_LAYOUTS, DEFAULT_LAYOUT);
  const previewing = usePreview().sessionId !== null;
  const layout = decideLayout(saved, w, h);
  const choose = useCallback(
    (next: WrapLayout) => {
      if (next === saved) return;
      save(next);
      if (!previewing) onChange?.(next);
    },
    [saved, save, previewing, onChange],
  );
  return { layout, canSwitch: isWideWindow(w, h), choose };
}
