import { act, renderHook } from '@testing-library/react';
import type { FocusEvent, MouseEvent } from 'react';
import { useKeptHighlight } from './useKeptHighlight';

const click = (detail: number) => ({ detail }) as MouseEvent;
const blurTo = (el: Element | null) => ({ relatedTarget: el }) as FocusEvent;
const row = { value: 'u1', label: 'Unilag' };

describe('useKeptHighlight', () => {
  it('keeps the row across the closing null that Add’s own press causes', () => {
    const { result } = renderHook(() => useKeptHighlight({ current: null }));
    act(() => {
      result.current.onHighlight(row, true);
      result.current.onHighlight(null, false); // the list closes as Add is pressed
    });
    expect(result.current.takeRow(click(0))).toBe('u1');
  });

  it('a click reads the row as the press starts', () => {
    const { result } = renderHook(() => useKeptHighlight({ current: null }));
    result.current.onHighlight(row, true);
    result.current.onAddPointerDown();
    result.current.forget(); // anything after the press starts doesn't matter
    expect(result.current.takeRow(click(1))).toBe('u1');
    // Taken once.
    expect(result.current.takeRow(click(1))).toBeNull();
  });

  it('a null while the list is open, typing, Escape or leaving forget it', () => {
    const { result } = renderHook(() => useKeptHighlight({ current: null }));
    result.current.onHighlight(row, true);
    result.current.onHighlight(null, true);
    expect(result.current.takeRow(click(0))).toBeNull();

    result.current.onHighlight(row, true);
    result.current.forget();
    expect(result.current.takeRow(click(0))).toBeNull();

    result.current.onHighlight(row, true);
    result.current.onBlurCapture(blurTo(document.body));
    expect(result.current.takeRow(click(0))).toBeNull();
  });

  it('focus moving to Add keeps the row', () => {
    const add = document.createElement('button');
    const { result } = renderHook(() => useKeptHighlight({ current: add }));
    result.current.onHighlight(row, true);
    result.current.onBlurCapture(blurTo(add));
    expect(result.current.takeRow(click(0))).toBe('u1');
  });
});
