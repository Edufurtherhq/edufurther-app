import { act, renderHook } from '@testing-library/react';
import { BOUNCE_MS, useJoinBounce } from './useJoinBounce';

// The call's tab closing by itself (11 Dec incident): this page hidden by the
// new tab, then visible again.
let visibility: DocumentVisibilityState = 'visible';
function show(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  vi.useFakeTimers();
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Join pressed, the new tab takes over, and this page is back after `ms`. */
function bounceAfter(result: { current: ReturnType<typeof useJoinBounce> }, ms: number) {
  act(() => result.current.pressed());
  act(() => show('hidden'));
  act(() => void vi.advanceTimersByTime(ms));
  act(() => show('visible'));
}

describe('useJoinBounce', () => {
  it('back within 5 s of the press is a bounce, counted each time', () => {
    const { result } = renderHook(() => useJoinBounce());
    expect(result.current.bounces).toBe(0);
    bounceAfter(result, 1400);
    expect(result.current.bounces).toBe(1);
    bounceAfter(result, BOUNCE_MS - 1);
    expect(result.current.bounces).toBe(2);
    bounceAfter(result, 3000);
    expect(result.current.bounces).toBe(3);
  });

  it('back later than 5 s (after the call) is no bounce, and clears the count', () => {
    const { result } = renderHook(() => useJoinBounce());
    bounceAfter(result, 2000);
    expect(result.current.bounces).toBe(1);
    bounceAfter(result, BOUNCE_MS + 60_000);
    expect(result.current.bounces).toBe(0);
  });

  it('no return within 5 s: the call opened, so the count clears', () => {
    const { result } = renderHook(() => useJoinBounce());
    bounceAfter(result, 2000);
    expect(result.current.bounces).toBe(1);
    act(() => result.current.pressed());
    act(() => show('hidden'));
    act(() => void vi.advanceTimersByTime(BOUNCE_MS));
    expect(result.current.bounces).toBe(0);
    // Coming back much later says nothing either.
    act(() => show('visible'));
    expect(result.current.bounces).toBe(0);
  });

  it('a hidden tab whose timer was frozen still judges by the press time', () => {
    const { result } = renderHook(() => useJoinBounce());
    bounceAfter(result, 1000);
    act(() => result.current.pressed());
    act(() => show('hidden'));
    // The clock moves on while the timer doesn't get to run.
    vi.setSystemTime(Date.now() + BOUNCE_MS + 1000);
    act(() => show('visible'));
    expect(result.current.bounces).toBe(0);
  });

  it('tells the page the call opened, with the press time, and never on a bounce', () => {
    const opened = vi.fn();
    const { result } = renderHook(() => useJoinBounce(opened));
    bounceAfter(result, 1000);
    expect(opened).not.toHaveBeenCalled();
    const t = Date.now();
    act(() => result.current.pressed());
    act(() => void vi.advanceTimersByTime(BOUNCE_MS));
    expect(opened).toHaveBeenCalledWith(t);
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('nothing without a press: switching tabs is not a bounce', () => {
    const { result } = renderHook(() => useJoinBounce());
    act(() => show('hidden'));
    act(() => show('visible'));
    expect(result.current.bounces).toBe(0);
  });

  it('one press counts once, however often the page is shown after', () => {
    const { result } = renderHook(() => useJoinBounce());
    bounceAfter(result, 500);
    act(() => show('hidden'));
    act(() => show('visible'));
    expect(result.current.bounces).toBe(1);
  });

  it('stops listening once the page goes', () => {
    const { result, unmount } = renderHook(() => useJoinBounce());
    act(() => result.current.pressed());
    unmount();
    expect(() => act(() => show('visible'))).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
  });
});
