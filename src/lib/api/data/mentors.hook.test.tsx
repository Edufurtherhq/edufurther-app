import { act, renderHook, waitFor } from '@testing-library/react';
import { queryWrapper } from '@/test-utils/query';

const get = vi.fn();
vi.mock('./http', () => ({ api: { GET: (...a: unknown[]) => get(...a) } }));
vi.mock('./session', () => ({
  useSession: () => ({ status: 'none' }),
  sessionKey: () => 'guest',
}));

const { useMentors } = await import('./mentors');

const wrapper = queryWrapper();

const row = (n: number) => ({
  id: `m${n}`,
  slug: `mentor-${n}`,
  first_name: `Mentor${n}`,
  last_name: 'Okafor',
  cover_art: 'none',
  degree: 'MSc',
  study_course: null,
  institution: 'University of Toronto',
  taking_bookings: true,
  completed_sessions: 4,
  review_count: 0,
  session_value: null,
  next_available_state: 'open',
  next_available_at: '2026-10-23T09:00:00Z',
  joined_at: '2026-09-01T12:00:00Z',
});
const page = (next: string | null) => ({
  data: { data: [row(1)], next_cursor: next, total: 2 },
  response: { status: 200 },
});
type Init = { params: { query: { cursor?: string; country?: string[] } } };
const cursors = () => get.mock.calls.map(([, init]) => (init as Init).params.query.cursor);

describe('useMentors: a stale cursor', () => {
  beforeEach(() => get.mockReset());

  it('a 422 on the next page restarts from page 1 and says so, with no load-more error', async () => {
    get.mockResolvedValueOnce(page('c2'));
    get.mockResolvedValueOnce({ data: undefined, response: { status: 422 } });
    get.mockResolvedValue(page(null));
    const filters = { q: '', offerings: [], country: null };
    const { result } = renderHook(() => useMentors(filters), { wrapper });
    await waitFor(() => expect(result.current.mentors).toHaveLength(1));
    expect(result.current.hasMore).toBe(true);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.restarted).toBe(true));
    // Page 1 again, asked with no cursor.
    await waitFor(() => expect(cursors()).toEqual([undefined, 'c2', undefined]));
    await waitFor(() => expect(result.current.hasMore).toBe(false));
    expect(result.current.loadMoreError).toBeNull();
  });
});

describe('useMentors: the country filter', () => {
  beforeEach(() => get.mockReset());

  it('asks for nothing until enabled, then sends the code', async () => {
    get.mockResolvedValue(page(null));
    const { result, rerender } = renderHook(
      ({ on, country }: { on: boolean; country: string | null }) =>
        useMentors({ q: '', offerings: [], country }, on),
      { wrapper, initialProps: { on: false, country: null as string | null } },
    );
    expect(result.current.isLoading).toBe(true);
    expect(get).not.toHaveBeenCalled();
    rerender({ on: true, country: 'GB' });
    await waitFor(() => expect(result.current.mentors).toHaveLength(1));
    expect(get).toHaveBeenCalledTimes(1);
    expect((get.mock.calls[0]![1] as Init).params.query.country).toEqual(['GB']);
  });
});
