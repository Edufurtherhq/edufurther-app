import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { addDays, dayKey } from '@/lib/utils/slots';
import { slotsQuery } from './booking';
import { keys } from './keys';
import { useOpenTimesCount } from './openTimes';

const GET = vi.fn();
vi.mock('./http', () => ({ api: { GET: (...a: unknown[]) => GET(...a) } }));
vi.mock('@/lib/pwa/installPrompt', () => ({ noteInstallMoment: vi.fn() }));
vi.mock('./sessionTypes', () => ({
  useOwnSessionTypes: () => ({
    data: [{ id: 't1', isLive: true, pendingDeletion: null }],
    isLoading: false,
    error: null,
    retry: vi.fn(),
  }),
}));

const ZONE = 'Africa/Lagos';
const today = () => dayKey(new Date().toISOString(), ZONE);
const openWindow = () => ({ start: today(), end: addDays(today(), 14) });
const START = '2026-10-27T09:00:00Z';
const slotsBody = {
  data: { data: [{ start: START }], next_after_window_at: null, bookable_from: null },
  error: undefined,
  response: new Response(null, { status: 200 }),
};

let qc: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={qc}>{children}</QueryClientProvider>
);
beforeEach(() => {
  GET.mockReset();
  GET.mockResolvedValue(slotsBody);
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

describe('the slots keys', () => {
  it('one offering and window is one key, under the mentor’s prefix', () => {
    const w = { start: '2026-10-01', end: '2026-10-15' };
    const key = slotsQuery('m1', 't1', w).queryKey;
    expect(key).toEqual(keys.booking.slotsIn('m1', 't1', w));
    // A booking's invalidation (slotsFor, slotsAll) still reaches it.
    expect(key.slice(0, 3)).toEqual([...keys.booking.slotsFor('m1')]);
    expect(key.slice(0, 2)).toEqual([...keys.booking.slotsAll]);
    // Another window, type or mentor is another entry.
    expect(slotsQuery('m1', 't1', { ...w, end: '2026-10-16' }).queryKey).not.toEqual(key);
    expect(slotsQuery('m1', 't2', w).queryKey).not.toEqual(key);
    expect(slotsQuery('m2', 't1', w).queryKey).not.toEqual(key);
  });

  it('the open-times count caches the picker’s shape, never the starts alone', async () => {
    const { result } = renderHook(() => useOpenTimesCount('m1', ZONE), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(1));
    expect(qc.getQueryData(keys.booking.slotsIn('m1', 't1', openWindow()))).toEqual({
      starts: [START],
      nextAfterWindow: null,
    });
  });

  it('a window the picker already read is counted from its entry, with no request', async () => {
    await qc.prefetchQuery(slotsQuery('m1', 't1', openWindow()));
    expect(GET).toHaveBeenCalledOnce();
    const { result } = renderHook(() => useOpenTimesCount('m1', ZONE), { wrapper });
    await waitFor(() => expect(result.current.data).toBe(1));
    expect(GET).toHaveBeenCalledOnce();
  });
});
