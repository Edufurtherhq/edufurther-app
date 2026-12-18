import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { mockSessionDetail, mockSessionRows } from '@/lib/api/mock/adminSessions';
import {
  isSessionMissing,
  toSessionDetail,
  toSessionRow,
  useAdminSession,
  useAdminSessions,
  useAdminSessionsSummary,
  type SessionListQuery,
} from './adminSessions';

const GET = vi.fn();
vi.mock('./http', () => ({ api: { GET: (...args: unknown[]) => GET(...args) } }));

const okRes = (data: unknown) => ({ data, response: new Response(null, { status: 200 }) });
const failRes = (status: number) => ({
  data: undefined,
  error: {},
  response: new Response(null, { status }),
});

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return Wrapper;
}

const NOW = new Date('2026-12-15T12:00:00Z');
const rows = mockSessionRows(NOW);
const LIST: SessionListQuery = {
  q: '',
  dateFrom: '2026-12-15T00:00:00.000+01:00',
  dateTo: '2026-12-21T23:59:59.999+01:00',
  status: null,
  sort: 'newest_booking',
};
const queryOf = (call: number) =>
  (GET.mock.calls[call]![1] as { params: { query: Record<string, unknown> } }).params.query;

beforeEach(() => GET.mockReset());

describe('the wire mapping', () => {
  it('a row reads its people through the members’ party mapper, plus their email', () => {
    const r = toSessionRow(rows[0]!);
    expect(r.status).toBe('pending');
    expect(r.mentee).toMatchObject({
      name: 'Amara Okafor',
      initials: 'AO',
      email: 'amara.okafor@example.com',
      attendance: 'pending',
    });
    expect(r.mentor.timeZone).toBe('Europe/London');
  });

  it('a deleted account loses its name and email; a deleted type reads null', () => {
    const gone = rows.find((r) => r.mentee.deleted)!;
    const r = toSessionRow({ ...gone, session_type: null });
    expect(r.mentee).toMatchObject({ name: 'Deleted user', email: null, initials: '' });
    expect(r.typeName).toBeNull();
  });

  it('cancelled_by is kept only on a cancelled session', () => {
    expect(toSessionRow({ ...rows[0]!, cancelled_by: 'admin' }).cancelledBy).toBeNull();
    const c = rows.find((r) => r.status === 'cancelled' && r.cancelled_by === 'admin')!;
    expect(toSessionRow(c).cancelledBy).toBe('admin');
  });

  it('the detail maps its stays, missed reason, answers and events', () => {
    const d = toSessionDetail(
      mockSessionDetail(rows.find((r) => r.status === 'no_show')!.id, NOW)!,
    );
    expect(d.status).toBe('noShow');
    expect(d.mentee).toMatchObject({ name: expect.any(String), attendance: 'attended' });
    expect(d.mentee.joinedAt).not.toBeNull();
    expect(d.mentee.minutesInRoom).toBe(42);
    expect(d.mentor.missedReason).toMatchObject({
      code: 'technical',
      note: 'My power went out and my phone died.',
    });
    expect(d.events.map((e) => e.kind)).toContain('settled_no_show');
    const asked = toSessionDetail(mockSessionDetail(rows[0]!.id, NOW)!);
    expect(asked.answers.map((a) => a.text)).toEqual([
      'Which of my two offers fits a career in public health.',
      'School selection',
    ]);
  });

  it('a deleted party keeps no missed-reason note', () => {
    const w = mockSessionDetail(rows.find((r) => r.status === 'no_show')!.id, NOW)!;
    const d = toSessionDetail({ ...w, mentor: { ...w.mentor, deleted: true } });
    expect(d.mentor.missedReason).toBeNull();
    expect(d.mentor.email).toBeNull();
  });
});

describe('useAdminSessionsSummary', () => {
  it('sends q and the dates with their offsets, and maps the counts to our statuses', async () => {
    GET.mockResolvedValue(
      okRes({
        counts: {
          pending_mentor_approval: 2,
          confirmed: 3,
          completed: 4,
          cancelled: 0,
          declined: 1,
          expired: 0,
          no_show: 5,
          withdrawn: 0,
        },
        total: 15,
        respond_soon: 1,
        starting_soon: 2,
      }),
    );
    const { result } = renderHook(() => useAdminSessionsSummary('a1', { ...LIST, q: 'amara' }), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(GET.mock.calls[0]![0]).toBe('/api/v1/admin/sessions/summary');
    expect(queryOf(0)).toEqual({
      q: 'amara',
      date_from: '2026-12-15T00:00:00.000+01:00',
      date_to: '2026-12-21T23:59:59.999+01:00',
    });
    expect(result.current.data).toMatchObject({
      total: 15,
      respondSoon: 1,
      startingSoon: 2,
      counts: { pending: 2, noShow: 5, confirmed: 3 },
    });
  });
});

describe('useAdminSessions', () => {
  it('asks 25 a page with the wire status and sort, then the next page by its cursor', async () => {
    GET.mockResolvedValueOnce(okRes({ data: rows.slice(0, 2), next_cursor: 'waiting_longest.25' }));
    GET.mockResolvedValueOnce(okRes({ data: rows.slice(2, 3), next_cursor: null }));
    const l: SessionListQuery = { ...LIST, status: 'pending', sort: 'waiting_longest' };
    const { result } = renderHook(() => useAdminSessions('a1', l), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.rows).toHaveLength(2));
    expect(queryOf(0)).toMatchObject({
      status: 'pending_mentor_approval',
      sort: 'waiting_longest',
      limit: 25,
      cursor: undefined,
    });
    expect(result.current.more.hasMore).toBe(true);
    act(() => result.current.more.loadMore());
    await waitFor(() => expect(result.current.rows).toHaveLength(3));
    expect(queryOf(1)).toMatchObject({ cursor: 'waiting_longest.25' });
    expect(result.current.more.hasMore).toBe(false);
  });

  it('a new sort starts from page 1, with no cursor', async () => {
    GET.mockResolvedValue(okRes({ data: rows.slice(0, 1), next_cursor: 'newest_booking.25' }));
    const { result, rerender } = renderHook((l: SessionListQuery) => useAdminSessions('a1', l), {
      wrapper: wrapper(),
      initialProps: LIST,
    });
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    act(() => result.current.more.loadMore());
    await waitFor(() => expect(GET).toHaveBeenCalledTimes(2));
    rerender({ ...LIST, sort: 'starts_soonest' });
    await waitFor(() => expect(GET).toHaveBeenCalledTimes(3));
    expect(queryOf(2)).toMatchObject({ sort: 'starts_soonest', cursor: undefined });
  });

  it('a cursor the server refuses (422) starts the list again from page 1', async () => {
    GET.mockResolvedValueOnce(okRes({ data: rows.slice(0, 1), next_cursor: 'stale' }))
      .mockResolvedValueOnce(failRes(422))
      .mockResolvedValue(okRes({ data: rows.slice(0, 1), next_cursor: null }));
    const { result } = renderHook(() => useAdminSessions('a1', LIST), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    act(() => result.current.more.loadMore());
    await waitFor(() => expect(GET).toHaveBeenCalledTimes(3));
    expect(queryOf(2).cursor).toBeUndefined();
  });

  it('asks nothing until the admin is known', () => {
    renderHook(() => useAdminSessions(null, LIST), { wrapper: wrapper() });
    expect(GET).not.toHaveBeenCalled();
  });
});

describe('useAdminSession', () => {
  it('reads one session by its id', async () => {
    const id = rows[2]!.id;
    GET.mockResolvedValue(okRes(mockSessionDetail(id, NOW)));
    const { result } = renderHook(() => useAdminSession('a1', id), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.data?.id).toBe(id));
    expect(GET.mock.calls[0]![0]).toBe('/api/v1/admin/sessions/{session_id}');
    expect(GET.mock.calls[0]![1]).toMatchObject({ params: { path: { session_id: id } } });
  });

  it('a 404 is “missing”, and isn’t asked again', async () => {
    GET.mockResolvedValue(failRes(404));
    const { result } = renderHook(() => useAdminSession('a1', 'c1a5e000-0000-4000-8000-999'), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(isSessionMissing(result.current.error)).toBe(true);
    expect(GET).toHaveBeenCalledTimes(1);
  });
});
