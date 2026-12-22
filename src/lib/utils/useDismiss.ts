'use client';

import { useCallback, useEffect, type KeyboardEvent, type RefObject } from 'react';
import { stopEscape } from './focus';
import { useLatest } from './useLatest';

/** What closed it: the caller hands focus back on Escape, never after a press elsewhere. */
export type DismissReason = 'outside' | 'escape';

/**
 * A popup (menu, picker, popover) closing on a press outside it and on Escape,
 * the same way everywhere. The press is `pointerdown` in the capture phase:
 * before the press focuses or clicks anything, so touch, pen and Safari (which
 * doesn't focus a clicked button) behave as a mouse does.
 *
 * `inside` is everything that counts as the popup: its panel and its trigger
 * (a press on the trigger is the trigger's own toggle). Returns the Escape
 * handler for the popup's `onKeyDown`: it closes only this popup, not a
 * dialog around it (`stopEscape`), and says whether it took the key.
 */
export function useDismiss(
  open: boolean,
  inside: readonly RefObject<HTMLElement | null>[],
  onDismiss: (why: DismissReason) => void,
): (e: KeyboardEvent) => boolean {
  // Read through refs: a new array or callback each render doesn't rebind.
  const dismiss = useLatest(onDismiss);
  const refs = useLatest(inside);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target;
      if (!(t instanceof Node) || refs.current.some((r) => r.current?.contains(t))) return;
      dismiss.current('outside');
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open, dismiss, refs]);
  return useCallback(
    (e: KeyboardEvent) => {
      if (!open || e.key !== 'Escape') return false;
      stopEscape(e);
      dismiss.current('escape');
      return true;
    },
    [open, dismiss],
  );
}
