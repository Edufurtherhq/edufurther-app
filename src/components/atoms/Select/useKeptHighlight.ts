import { useRef, type FocusEvent, type MouseEvent, type RefObject } from 'react';
import type { SelectOption } from './Select';

/**
 * The row a searchable Select last highlighted, kept for an "Add" button
 * beside it (SchoolChips, LanguageChips). Pressing Add closes the list first
 * (its closing null arrives before Add's own events), so that null is not
 * taken: typing, Escape and leaving the field for anything but Add forget the
 * row instead. A click reads it as the press starts (Safari doesn't focus a
 * clicked button); Enter or Space after Tab reads it as kept. `addRef` is the
 * Add button's ref.
 */
export function useKeptHighlight(addRef: RefObject<HTMLButtonElement | null>) {
  const highlight = useRef<string | null>(null);
  const pressed = useRef<string | null>(null);
  return {
    /** Typing, Escape, or a pick: the row no longer stands. */
    forget: () => {
      highlight.current = null;
    },
    /** The Select's `onHighlight`. */
    onHighlight: (option: SelectOption | null, open: boolean) => {
      // A null as the list closes is Add's own press: keep the row.
      if (option || open) highlight.current = option?.value ?? null;
    },
    /** On the field and its buttons: focus leaving for anything but Add forgets the row. */
    onBlurCapture: (e: FocusEvent) => {
      if (e.relatedTarget !== addRef.current) highlight.current = null;
    },
    /** Add's `onPointerDown`. */
    onAddPointerDown: () => {
      pressed.current = highlight.current;
    },
    /** In Add's `onClick`: the row's value to add, if one stood. */
    takeRow: (e: MouseEvent) => {
      const row = e.detail > 0 ? pressed.current : highlight.current;
      pressed.current = null;
      return row;
    },
  };
}
