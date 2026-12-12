'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { usePreview } from '@/lib/api/data/preview';
import { replaceQuery } from '@/lib/utils/replaceQuery';
import { useViewport } from './useFit';
import {
  LAYOUT_PARAM,
  canOverrideLayout,
  decideLayout,
  isProductionBuild,
  layoutSetting,
  showLayoutToggle,
  type WrapLayout,
} from './wrapLayout';

export type WrapLayoutState = {
  layout: WrapLayout;
  /** The Layout toggle shows: staging, dev, or an admin in Preview as user, on a wide window. */
  canSwitch: boolean;
  /** Sets ?wrapLayout= (only where it may be overridden). */
  choose: (layout: WrapLayout) => void;
};

/**
 * The letter's layout for this window (TEMPORARY, see wrapLayout.ts): the
 * team's setting, or ?wrapLayout=card|wide|auto where it may be overridden.
 */
export function useWrapLayout(): WrapLayoutState {
  const { w, h } = useViewport();
  // Null outside the app router (Storybook, unit tests): no override.
  const params = useSearchParams();
  const pathname = usePathname();
  const previewing = usePreview().sessionId !== null;
  const canOverride = canOverrideLayout(isProductionBuild(), previewing);
  const layout = decideLayout(layoutSetting(params?.get(LAYOUT_PARAM) ?? null, canOverride), w, h);
  const canSwitch = showLayoutToggle(canOverride, w, h);
  const choose = useCallback(
    (next: WrapLayout) => {
      const q = new URLSearchParams(window.location.search);
      q.set(LAYOUT_PARAM, next);
      replaceQuery(`${pathname ?? window.location.pathname}?${q.toString()}`);
    },
    [pathname],
  );
  return { layout, canSwitch, choose };
}
