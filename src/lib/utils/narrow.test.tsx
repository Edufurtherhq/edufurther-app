import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NARROW_QUERY, useIsNarrow } from './narrow';
import { PHONE_QUERY } from './useMediaQuery';

/** A matchMedia whose answer the test sets and changes. */
function stubMedia(matches: (q: string) => boolean) {
  const listeners = new Set<() => void>();
  let answer = matches;
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        media: query,
        get matches() {
          return answer(query);
        },
        addEventListener: (_: string, cb: () => void) => listeners.add(cb),
        removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      }) as unknown as MediaQueryList,
  );
  return (next: (q: string) => boolean) => {
    answer = next;
    listeners.forEach((cb) => cb());
  };
}

afterEach(() => vi.restoreAllMocks());

describe('useIsNarrow', () => {
  it('asks the 768px breakpoint by width alone, not the phone query', () => {
    expect(NARROW_QUERY).toBe('(max-width: 767px)');
    expect(PHONE_QUERY).not.toBe(NARROW_QUERY);
    stubMedia((q) => q === NARROW_QUERY);
    expect(renderHook(() => useIsNarrow()).result.current).toBe(true);
  });

  it('follows the viewport as it crosses the breakpoint', () => {
    const change = stubMedia(() => false);
    const { result } = renderHook(() => useIsNarrow());
    expect(result.current).toBe(false);
    act(() => change((q) => q === NARROW_QUERY));
    expect(result.current).toBe(true);
  });
});
