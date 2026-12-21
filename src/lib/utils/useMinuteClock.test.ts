import { act, renderHook } from '@testing-library/react';
import { useMinuteClock } from './useMinuteClock';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-04T17:00:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('useMinuteClock', () => {
  it('moves on once a minute, not in between', () => {
    const { result } = renderHook(() => useMinuteClock());
    const first = result.current;
    expect(first.toISOString()).toBe('2026-10-04T17:00:00.000Z');
    act(() => vi.advanceTimersByTime(59_000));
    expect(result.current).toBe(first);
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current.toISOString()).toBe('2026-10-04T17:01:00.000Z');
  });
});
