import { focusIfShown } from '@/lib/utils/focus';

/**
 * The save bar goes once the form is clean again (saved or discarded): focus
 * it held moves to `to`, the panel's heading, rather than falling to the page
 * (WCAG 2.4.3). Focus already elsewhere in the form stays where it is. Every
 * panel with a SaveBar calls this, so none hands focus back differently.
 */
export function focusOffSaveBar(to: () => HTMLElement | null | undefined): void {
  const at = document.activeElement;
  if (!at || at === document.body || at.closest('[data-save-bar]'))
    requestAnimationFrame(() => focusIfShown(to()));
}
