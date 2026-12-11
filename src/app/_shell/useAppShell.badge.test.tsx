import { renderHook } from '@testing-library/react';
import { resetPreviewStoreForTests, previewStore } from '@/lib/api/data/previewStore';
import type { Viewer } from '@/types/mentor';

const h = vi.hoisted(() => ({
  unread: null as number | null,
  viewer: { kind: 'guest' } as Viewer,
  helpOn: false,
  unseen: false,
  unseenAsked: [] as [string | null, boolean][],
}));
const setAppBadge = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ usePathname: () => '/messages' }));
vi.mock('./useCreditLadder', () => ({
  useCreditLadder: () => ({
    progress: { attended: null, friendJoined: null },
    onOpen: () => {},
    host: null,
  }),
}));
vi.mock('@/lib/api/data/auth', () => ({ useSignOut: () => vi.fn() }));
vi.mock('@/lib/api/data/messages', () => ({ useUnreadChats: () => h.unread }));
vi.mock('@/lib/api/data/helpUpdates', () => ({
  useHasUnseenUpdates: (role: string | null, enabled: boolean) => {
    h.unseenAsked.push([role, enabled]);
    return enabled && h.unseen;
  },
}));
vi.mock('@/lib/config/help', async (orig) => ({
  ...(await orig<object>()),
  helpEnabled: () => h.helpOn,
}));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => h.viewer }));
vi.mock('@/lib/api/data/admin', () => ({ useAdminSummary: () => ({ data: undefined }) }));
vi.mock('@/lib/api/data/http', () => ({ api: {} }));
vi.mock('@/lib/utils/push', () => ({ setAppBadge: (n: number) => setAppBadge(n) }));
const { useAppShell } = await import('./useAppShell');

beforeEach(() => {
  setAppBadge.mockReset();
  sessionStorage.clear();
  resetPreviewStoreForTests();
  h.viewer = { kind: 'member', id: 'u1', isMentor: false, firstName: 'A', initials: 'A' } as Viewer;
  h.helpOn = false;
  h.unseen = false;
  h.unseenAsked = [];
});

describe('useAppShell: the app icon badge', () => {
  it('follows the unread chats count', () => {
    h.unread = 4;
    const { rerender } = renderHook(() => useAppShell());
    expect(setAppBadge).toHaveBeenLastCalledWith(4);
    h.unread = 0;
    rerender();
    expect(setAppBadge).toHaveBeenLastCalledWith(0);
  });

  it('nothing while the count is unknown', () => {
    h.unread = null;
    renderHook(() => useAppShell());
    expect(setAppBadge).not.toHaveBeenCalled();
  });

  it("never a previewed person's count on the admin's device", () => {
    h.unread = 7;
    previewStore.started(
      's-1',
      { id: 'u-2', email: 'b@example.com', name: 'B', role: 'mentee' } as never,
      { revealed: false, canReveal: false },
    );
    renderHook(() => useAppShell());
    expect(setAppBadge).not.toHaveBeenCalled();
  });
});

describe('useAppShell: Help’s "new" dot (What’s new)', () => {
  const help = (
    items: { key: string; dot?: boolean; children?: { key: string; dot?: boolean }[] }[],
  ) => items.find((i) => i.key === 'help');

  it('on while What’s new has an update this member hasn’t seen', () => {
    h.helpOn = true;
    h.unseen = true;
    const { result } = renderHook(() => useAppShell());
    const group = help(result.current.account!.items as never);
    expect(group?.dot).toBe(true);
    expect(group?.children?.find((c) => c.key === 'whatsnew')?.dot).toBe(true);
    expect(h.unseenAsked.at(-1)).toEqual(['mentee', true]);
  });

  it('off once they have seen them', () => {
    h.helpOn = true;
    const { result } = renderHook(() => useAppShell());
    expect(help(result.current.account!.items as never)?.dot).toBe(false);
  });

  it('Help off: nothing is asked and there is no Help item', () => {
    h.unseen = true;
    const { result } = renderHook(() => useAppShell());
    expect(h.unseenAsked.every(([, enabled]) => !enabled)).toBe(true);
    expect(help(result.current.account!.items as never)).toBeUndefined();
  });
});
