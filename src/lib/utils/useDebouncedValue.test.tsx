import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounced, useDebouncedValue } from './useDebouncedValue';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useDebouncedValue', () => {
  it('settles once the value has held still for ms', () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
      initialProps: { v: 'a' },
    });
    rerender({ v: 'ab' });
    act(() => void vi.advanceTimersByTime(299));
    expect(result.current).toBe('a');
    rerender({ v: 'abc' });
    act(() => void vi.advanceTimersByTime(299));
    expect(result.current).toBe('a');
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current).toBe('abc');
  });
});

describe('useDebounced flush', () => {
  it('settles at once on the current value (Enter)', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounced(v, 300), {
      initialProps: { v: '' },
    });
    rerender({ v: 'law' });
    act(() => result.current[1]());
    expect(result.current[0]).toBe('law');
  });

  it('settles at once on the value given (Clear)', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounced(v, 300), {
      initialProps: { v: 'law' },
    });
    rerender({ v: '' });
    act(() => result.current[1](''));
    expect(result.current[0]).toBe('');
    // The wait already running changes nothing after.
    act(() => void vi.advanceTimersByTime(300));
    expect(result.current[0]).toBe('');
  });

  it('a wait still running on unmount is dropped', () => {
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    const { rerender, unmount } = renderHook(({ v }) => useDebounced(v, 300), {
      initialProps: { v: 'a' },
    });
    rerender({ v: 'ab' });
    const before = clear.mock.calls.length;
    unmount();
    expect(clear.mock.calls.length).toBeGreaterThan(before);
    expect(vi.getTimerCount()).toBe(0);
  });
});
