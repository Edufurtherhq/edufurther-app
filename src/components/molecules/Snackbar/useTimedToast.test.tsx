import { act, renderHook } from '@testing-library/react';
import { useTimedToast } from './useTimedToast';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

it('goes after its time', () => {
  const { result } = renderHook(() => useTimedToast<string>(1000));
  act(() => result.current[1]('Saved'));
  expect(result.current[0]).toBe('Saved');
  act(() => vi.advanceTimersByTime(999));
  expect(result.current[0]).toBe('Saved');
  act(() => vi.advanceTimersByTime(1));
  expect(result.current[0]).toBeNull();
});

it('waits while it has focus, then goes once focus leaves', () => {
  const region = document.createElement('div');
  region.setAttribute('role', 'status');
  const button = document.createElement('button');
  region.append(button);
  document.body.append(region);
  const { result } = renderHook(() => useTimedToast<string>(1000));
  act(() => result.current[1]('Saved'));
  button.focus();
  act(() => vi.advanceTimersByTime(3000));
  expect(result.current[0]).toBe('Saved');
  button.blur();
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current[0]).toBeNull();
});

it('a new toast restarts the time', () => {
  const { result } = renderHook(() => useTimedToast<string>(1000));
  act(() => result.current[1]('One'));
  act(() => vi.advanceTimersByTime(800));
  act(() => result.current[1]('Two'));
  act(() => vi.advanceTimersByTime(800));
  expect(result.current[0]).toBe('Two');
});

it('the time can depend on the toast (an ask stays longer than an outcome)', () => {
  type T = { text: string; ask: boolean };
  const { result } = renderHook(() => useTimedToast<T>((t) => (t.ask ? 3000 : 1000)));
  act(() => result.current[1]({ text: 'Turn on?', ask: true }));
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current[0]).not.toBeNull();
  act(() => vi.advanceTimersByTime(2000));
  expect(result.current[0]).toBeNull();
});

it('onExpire runs when the time takes it, not when the caller clears it', () => {
  const onExpire = vi.fn();
  const { result } = renderHook(() => useTimedToast<string>(1000, onExpire));
  act(() => result.current[1]('Cleared'));
  act(() => result.current[1](null));
  act(() => vi.advanceTimersByTime(2000));
  expect(onExpire).not.toHaveBeenCalled();
  act(() => result.current[1]('Timed'));
  act(() => vi.advanceTimersByTime(1000));
  expect(onExpire).toHaveBeenCalledTimes(1);
  expect(onExpire).toHaveBeenCalledWith('Timed');
});

it('unmounting drops the time: nothing fires after', () => {
  const onExpire = vi.fn();
  const { result, unmount } = renderHook(() => useTimedToast<string>(1000, onExpire));
  act(() => result.current[1]('Saved'));
  unmount();
  act(() => vi.advanceTimersByTime(2000));
  expect(onExpire).not.toHaveBeenCalled();
});
