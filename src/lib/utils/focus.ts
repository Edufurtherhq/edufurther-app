import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';

/**
 * Focus, unless the element is inside something hidden: a tab panel kept in
 * the page behind another tab (`TabPanel keepMounted`), where a browser
 * ignores focus but a test runner doesn't. Returns whether it was focused.
 */
export function focusIfShown(el: HTMLElement | null | undefined): boolean {
  if (!el || el.closest('[hidden]')) return false;
  el.focus();
  return true;
}

/**
 * A component that draws a different tree per breakpoint unmounts the focused
 * control when the width crosses it, and focus falls to the page. Put the
 * returned ref on the element that swaps (or its tree's root): when `layout`
 * changes after it held focus, `target` in the new tree takes focus back.
 */
export function useFocusAcrossLayouts<T extends HTMLElement>(
  layout: unknown,
  target: (el: T) => HTMLElement | null = (el) => el,
) {
  const node = useRef<T | null>(null);
  const had = useRef(false);
  useLayoutEffect(() => {
    if (!had.current) return;
    had.current = false;
    const now = document.activeElement;
    if (node.current && (!now || now === document.body)) focusIfShown(target(node.current));
    // Only a change of layout moves focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);
  return useCallback((el: T | null) => {
    if (el) {
      node.current = el;
      return;
    }
    // React detaches a ref before it removes the node, so focus is still there.
    had.current = !!node.current?.contains(document.activeElement);
    node.current = null;
  }, []);
}

/**
 * A WAI-ARIA menu's own keys, shared by every menu (AccountMenu, its Help
 * submenu, RowMenu, FloatingHelp's menu): ArrowDown / ArrowUp move and wrap,
 * Home / End jump. Returns true when the key was one of these (and handled).
 */
export function moveMenuFocus(e: KeyboardEvent, items: readonly HTMLElement[]): boolean {
  const moves: Record<string, (i: number) => number> = {
    ArrowDown: (i) => i + 1,
    ArrowUp: (i) => i - 1,
    Home: () => 0,
    End: () => items.length - 1,
  };
  const move = moves[e.key];
  if (!move || items.length === 0) return false;
  e.preventDefault();
  const at = move(items.indexOf(document.activeElement as HTMLElement));
  items[(at + items.length) % items.length]!.focus();
  return true;
}

/**
 * A WAI-ARIA radio group's keys (RadioChips, SegmentedControl, ChoiceScale,
 * the pickers): Right / Down go to the next option, Left / Up to the previous,
 * both wrapping; Home / End jump to the ends. Returns the index to move to and
 * choose, or null for any other key. `upIsNext` reads Up as more, as a star
 * rating does.
 */
export function radioKeyTarget(
  key: string,
  at: number,
  count: number,
  { upIsNext = false }: { upIsNext?: boolean } = {},
): number | null {
  if (count === 0) return null;
  const step: Record<string, number> = {
    ArrowRight: 1,
    ArrowDown: upIsNext ? -1 : 1,
    ArrowLeft: -1,
    ArrowUp: upIsNext ? 1 : -1,
  };
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const s = step[key];
  return s === undefined ? null : (((at + s) % count) + count) % count;
}

/**
 * A stepped flow (onboarding): each step change scrolls to the top and puts
 * focus on the step's heading, so a screen reader hears where it is. Never on
 * the first render, which would pull focus from the page's own start. `step`
 * null (the form not loaded yet) is not a step. Put the ref on the heading.
 */
export function useStepHeadingFocus<T extends HTMLElement = HTMLHeadingElement>(
  step: string | null,
) {
  const heading = useRef<T>(null);
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (step === null) return;
    if (shown.current !== null && shown.current !== step) {
      window.scrollTo({ top: 0 });
      heading.current?.focus({ preventScroll: true });
    }
    shown.current = step;
  }, [step]);
  return heading;
}

/**
 * Escape that closes a popup list closes only the list, not the dialog around
 * it: useFocusTrap listens on document. Select and TokenField share this.
 */
export function stopEscape(e: KeyboardEvent) {
  e.preventDefault();
  e.stopPropagation();
  e.nativeEvent.stopImmediatePropagation();
}
