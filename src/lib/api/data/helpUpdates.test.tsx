import { renderHook } from '@testing-library/react';
import type { WhatsNew } from '@/types/help';

const h = vi.hoisted(() => ({
  viewer: { kind: 'loading', signedIn: true } as Record<string, unknown>,
  data: null as WhatsNew | null,
  roles: [] as (string | null)[],
  here: new Set<string>(),
}));

vi.mock('./viewer', () => ({ useViewer: () => h.viewer }));
vi.mock('./help', () => ({
  useWhatsNew: (role: string | null) => {
    h.roles.push(role);
    return { data: role ? h.data : null, error: null, isLoading: false, retry: () => {} };
  },
}));
vi.mock('./seenItems', () => ({ useMarkSeen: () => () => {}, useSeenHere: () => h.here }));

const { useHasUnseenUpdates } = await import('./helpUpdates');

const update = (key: string, date: string) => ({
  key,
  title: key,
  summary: '',
  tag: 'new' as const,
  tagTone: 'progress' as const,
  tagLabel: 'New',
  date,
});
const mark = (iso: string) => `help-updates:${Date.parse(iso) / 1000}`;

beforeEach(() => {
  h.viewer = { kind: 'loading', signedIn: true };
  h.data = { updates: [update('a', '2026-12-03T09:00:00Z')], lanes: [] };
  h.roles = [];
  h.here = new Set();
});

describe('useHasUnseenUpdates (the Help menu dot)', () => {
  it('false while the viewer is unknown, and nothing is fetched', () => {
    const { result } = renderHook(() => useHasUnseenUpdates('mentee'));
    expect(result.current).toBe(false);
    expect(h.roles.every((r) => r === null)).toBe(true);
  });

  it('true when an update is newer than the last visit; false once it is seen', () => {
    h.viewer = { kind: 'member', id: 'u-1', seenItems: [mark('2026-12-01T00:00:00Z')] };
    expect(renderHook(() => useHasUnseenUpdates('mentee')).result.current).toBe(true);
    h.viewer = { kind: 'member', id: 'u-1', seenItems: [mark('2026-12-03T09:00:00Z')] };
    expect(renderHook(() => useHasUnseenUpdates('mentee')).result.current).toBe(false);
  });

  it('a mark made in this tab counts before /me has it', () => {
    h.viewer = { kind: 'member', id: 'u-1', seenItems: [] };
    h.here = new Set([mark('2026-12-03T09:00:00Z')]);
    expect(renderHook(() => useHasUnseenUpdates('mentor')).result.current).toBe(false);
  });

  it('off (the flag) or no role: false, and nothing is fetched', () => {
    h.viewer = { kind: 'member', id: 'u-1', seenItems: [] };
    expect(renderHook(() => useHasUnseenUpdates('mentee', false)).result.current).toBe(false);
    expect(renderHook(() => useHasUnseenUpdates(null)).result.current).toBe(false);
    expect(h.roles.every((r) => r === null)).toBe(true);
  });
});
