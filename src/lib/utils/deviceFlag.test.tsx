import { act, renderHook } from '@testing-library/react';
import { useDeviceChoice, useDeviceFlag } from './deviceFlag';

beforeEach(() => window.localStorage.clear());

describe('useDeviceFlag', () => {
  it('remembers a flag per account on this device', () => {
    const a = renderHook(() => useDeviceFlag('t-hidden', 'user-a'));
    expect(a.result.current[0]).toBe(false);
    act(() => a.result.current[1](true));
    expect(a.result.current[0]).toBe(true);
    expect(window.localStorage.getItem('ef-t-hidden-user-a')).toBe('1');
    // Another account on the same device is its own.
    const b = renderHook(() => useDeviceFlag('t-hidden', 'user-b'));
    expect(b.result.current[0]).toBe(false);
    act(() => a.result.current[1](false));
    expect(window.localStorage.getItem('ef-t-hidden-user-a')).toBeNull();
  });

  it('without an account it reads false and setting it does nothing', () => {
    const { result } = renderHook(() => useDeviceFlag('t-x', null));
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(false);
  });

  it('when storage throws, the flag lasts for the visit', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useDeviceFlag('t-throw', 'user-c'));
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    set.mockRestore();
  });
});

describe('useDeviceChoice', () => {
  const OPTIONS = ['card', 'wide'] as const;

  it('reads the fallback until chosen, then saves the choice for the device', () => {
    const { result } = renderHook(() => useDeviceChoice('ef-t-layout', OPTIONS, 'card'));
    expect(result.current[0]).toBe('card');
    act(() => result.current[1]('wide'));
    expect(result.current[0]).toBe('wide');
    expect(window.localStorage.getItem('ef-t-layout')).toBe('wide');
    // A fresh read (the next visit) finds it.
    const again = renderHook(() => useDeviceChoice('ef-t-layout', OPTIONS, 'card'));
    expect(again.result.current[0]).toBe('wide');
  });

  it('a stored value outside the options reads as the fallback', () => {
    window.localStorage.setItem('ef-t-bad', 'giant');
    const { result } = renderHook(() => useDeviceChoice('ef-t-bad', OPTIONS, 'card'));
    expect(result.current[0]).toBe('card');
  });

  it('when storage throws on read, it reads the fallback', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useDeviceChoice('ef-t-read', OPTIONS, 'card'));
    expect(result.current[0]).toBe('card');
    get.mockRestore();
  });
});
