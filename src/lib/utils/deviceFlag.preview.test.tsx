import { act, renderHook } from '@testing-library/react';
import { previewStore, resetPreviewStoreForTests } from '@/lib/api/data/previewStore';
import { useDeviceChoice, useDeviceFlag } from './deviceFlag';

const amara = {
  id: 'u-1',
  email: 'amara@example.test',
  name: 'Amara Okafor',
  firstName: 'Amara',
  initials: 'AO',
  role: 'mentee' as const,
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetPreviewStoreForTests();
});

it('in Preview as user a flag lasts for the visit and is never saved to the device', () => {
  previewStore.started('s-1', amara, { revealed: false, canReveal: false }, '/admin/mentors');
  const { result } = renderHook(() => useDeviceFlag('home-getting-started-done', 'u-1'));
  act(() => result.current[1](true));
  expect(result.current[0]).toBe(true);
  expect(localStorage.getItem('ef-home-getting-started-done-u-1')).toBeNull();
});

it('outside a preview it is saved as before', () => {
  const { result } = renderHook(() => useDeviceFlag('invite-shared', 'u-2'));
  act(() => result.current[1](true));
  expect(localStorage.getItem('ef-invite-shared-u-2')).toBe('1');
});

it('in Preview as user a device choice lasts for the visit and is never saved', () => {
  previewStore.started('s-1', amara, { revealed: false, canReveal: false }, '/admin/mentors');
  const { result } = renderHook(() =>
    useDeviceChoice('ef-wrap-layout', ['card', 'wide'] as const, 'card'),
  );
  act(() => result.current[1]('wide'));
  expect(result.current[0]).toBe('wide');
  expect(localStorage.getItem('ef-wrap-layout')).toBeNull();
});

describe('a preview value stays in its preview session', () => {
  const OPTIONS = ['card', 'wide'] as const;

  it('ending the preview brings back the device’s own choice, without a remount', () => {
    localStorage.setItem('ef-wrap-layout', 'card');
    previewStore.started('s-end', amara, { revealed: false, canReveal: false });
    const { result } = renderHook(() => useDeviceChoice('ef-wrap-layout', OPTIONS, 'card'));
    act(() => result.current[1]('wide'));
    expect(result.current[0]).toBe('wide');
    act(() => previewStore.clear());
    expect(result.current[0]).toBe('card');
    expect(localStorage.getItem('ef-wrap-layout')).toBe('card');
  });

  it('another preview session does not see it', () => {
    previewStore.started('s-a', amara, { revealed: false, canReveal: false });
    const { result } = renderHook(() => useDeviceChoice('ef-t-session', OPTIONS, 'card'));
    act(() => result.current[1]('wide'));
    expect(result.current[0]).toBe('wide');
    act(() => previewStore.started('s-b', amara, { revealed: false, canReveal: false }));
    expect(result.current[0]).toBe('card');
  });

  it('a per-account flag set in a preview is gone once it ends', () => {
    previewStore.started('s-flag', amara, { revealed: false, canReveal: false });
    const { result } = renderHook(() => useDeviceFlag('t-preview-flag', 'u-1'));
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    act(() => previewStore.clear());
    expect(result.current[0]).toBe(false);
  });
});
