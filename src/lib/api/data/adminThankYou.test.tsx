import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  clipLength,
  isHostFailed,
  isNotReviewable,
  isRemindersOff,
  remindFailure,
  REMIND_BATCH,
  REMIND_CATCH_UP_MS,
  RemindStopped,
  isVideoGone,
  REMIND_TIMEOUT_MS,
  RemindTimeout,
  toThankYouVideo,
  useThankYouAction,
  useThankYouPlayback,
  useThankYouRemind,
  useThankYouVideo,
  useThankYouVideos,
  type ThankYouTab,
} from './adminThankYou';
import { ApiError } from './errors';
import { keys } from './keys';
import type { components } from '@/lib/api/generated/schema';

type WireAdminThankYouVideo = components['schemas']['AdminThankYouVideoRead'];
import { previewStore, resetPreviewStoreForTests } from './previewStore';

const GET = vi.fn();
const POST = vi.fn();
vi.mock('./http', () => ({
  api: {
    GET: (...args: unknown[]) => GET(...args),
    POST: (...args: unknown[]) => POST(...args),
  },
}));

const okRes = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) });
const failRes = (status: number, error: unknown = {}) => ({
  data: undefined,
  error,
  response: new Response(null, { status }),
});

const wire = (over: Partial<WireAdminThankYouVideo> = {}): WireAdminThankYouVideo => ({
  id: 'v1',
  campaign: 'thank-you-2026',
  status: 'uploaded',
  mentee_first_name: 'Chiamaka',
  mentee_last_name: 'Okafor',
  mentee_id: 'u1',
  mentor_id: 'm1',
  mentor_first_name: 'Ada',
  mentor_last_name: 'Eze',
  consent_at: '2026-12-02T10:00:00Z',
  consent_version: '2026-11',
  duration_seconds: 48,
  has_clip: true,
  created_at: '2026-12-02T10:00:00Z',
  updated_at: '2026-12-02T10:00:00Z',
  reviewed_by: null,
  reviewed_at: null,
  review_reason: null,
  last_reminded_at: null,
  ...over,
});

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

beforeEach(() => {
  GET.mockReset();
  POST.mockReset();
});

describe('toThankYouVideo', () => {
  it('names the mentee "First L." with initials, the mentor by first name, the clip as m:ss', () => {
    expect(toThankYouVideo(wire())).toEqual({
      id: 'v1',
      status: 'uploaded',
      mentee: 'Chiamaka O.',
      menteeFirst: 'Chiamaka',
      menteeId: 'u1',
      menteeInitials: 'CO',
      mentor: 'Ada',
      hasClip: true,
      length: '0:48',
      sentAt: '2026-12-02T10:00:00Z',
      reason: null,
      lastRemindedAt: null,
    });
    expect(
      toThankYouVideo({ ...wire(), last_reminded_at: '2026-12-01T09:00:00Z' }).lastRemindedAt,
    ).toBe('2026-12-01T09:00:00Z');
  });
  it('no clip while waiting or once deleted, whatever has_clip says; a blank reason is none', () => {
    expect(toThankYouVideo(wire({ status: 'invited', has_clip: true })).hasClip).toBe(false);
    expect(toThankYouVideo(wire({ status: 'withdrawn', has_clip: true })).hasClip).toBe(false);
    expect(toThankYouVideo(wire({ review_reason: '  ' })).reason).toBeNull();
    expect(
      toThankYouVideo(wire({ mentee_first_name: null, mentor_first_name: null })),
    ).toMatchObject({ mentee: '', mentor: '' });
  });
  it('a deleted mentee account has no id: there is nobody to give credits to', () => {
    expect(toThankYouVideo(wire({ mentee_id: null })).menteeId).toBeNull();
  });
  it('clipLength: minutes unpadded, seconds padded, null without one', () => {
    expect(clipLength(5)).toBe('0:05');
    expect(clipLength(90)).toBe('1:30');
    expect(clipLength(null)).toBeNull();
  });
});

describe('useThankYouVideos', () => {
  it.each<[ThankYouTab, string | undefined]>([
    ['review', 'uploaded'],
    ['approved', 'approved'],
    ['rejected', 'rejected'],
    ['waiting', 'invited'],
    ['deleted', 'withdrawn'],
    ['all', undefined],
  ])('%s asks for status=%s, 20 a page', async (tab, status) => {
    GET.mockResolvedValue(okRes({ data: [wire()], next_cursor: null }));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouVideos('a1', tab), { wrapper });
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    const [path, init] = GET.mock.calls[0]!;
    expect(path).toBe('/api/v1/admin/thank-you-videos');
    expect(init.params.query).toEqual(status ? { limit: 20, status } : { limit: 20 });
  });

  it('Show more sends the cursor and appends the next page', async () => {
    GET.mockResolvedValueOnce(okRes({ data: [wire()], next_cursor: 'c2' })).mockResolvedValueOnce(
      okRes({ data: [wire({ id: 'v2' })], next_cursor: null }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouVideos('a1', 'review'), { wrapper });
    await waitFor(() => expect(result.current.more.hasMore).toBe(true));
    act(() => result.current.more.loadMore());
    await waitFor(() => expect(result.current.rows?.map((r) => r.id)).toEqual(['v1', 'v2']));
    expect(GET.mock.calls[1]![1].params.query).toMatchObject({ cursor: 'c2' });
    expect(result.current.more.hasMore).toBe(false);
  });

  it('a cursor the server no longer takes (422) starts the list again from page 1', async () => {
    GET.mockResolvedValueOnce(okRes({ data: [wire()], next_cursor: 'stale' }))
      .mockResolvedValueOnce(failRes(422))
      .mockResolvedValueOnce(okRes({ data: [wire({ id: 'v3' })], next_cursor: null }));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouVideos('a1', 'review'), { wrapper });
    await waitFor(() => expect(result.current.more.hasMore).toBe(true));
    act(() => result.current.more.loadMore());
    await waitFor(() => expect(result.current.rows?.map((r) => r.id)).toEqual(['v3']));
    expect(GET).toHaveBeenCalledTimes(3);
    expect(GET.mock.calls[2]![1].params.query).toEqual({ limit: 20, status: 'uploaded' });
    expect(result.current.more.loadMoreFailed).toBe(false);
  });

  it('no admin yet: no call', () => {
    const { wrapper } = setup();
    renderHook(() => useThankYouVideos(null, 'review'), { wrapper });
    expect(GET).not.toHaveBeenCalled();
  });
});

describe('useThankYouPlayback', () => {
  it('maps the signed playback and drops it from the cache once nobody watches', async () => {
    const expires = new Date(Date.now() + 10 * 60_000).toISOString();
    GET.mockResolvedValue(okRes({ playback_id: 'p1', token: 'secret-jwt', expires_at: expires }));
    const { wrapper, qc } = setup();
    const { result, unmount } = renderHook(() => useThankYouPlayback('a1', 'v1'), { wrapper });
    await waitFor(() =>
      expect(result.current.data).toEqual({
        playbackId: 'p1',
        token: 'secret-jwt',
        expiresAt: expires,
      }),
    );
    expect(GET.mock.calls[0]![0]).toBe('/api/v1/admin/thank-you-videos/{invite_id}/playback');
    expect(GET.mock.calls[0]![1].params.path).toEqual({ invite_id: 'v1' });
    unmount();
    // gcTime 0: the token leaves memory as soon as the dialog closes.
    await waitFor(() =>
      expect(qc.getQueryData(keys.admin.thankYouPlayback('a1', 'v1'))).toBeUndefined(),
    );
  });

  it('asks again a minute before the token expires', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const soon = () => new Date(Date.now() + 2 * 60_000).toISOString();
      GET.mockImplementation(async () =>
        okRes({ playback_id: 'p1', token: 't', expires_at: soon() }),
      );
      const { wrapper } = setup();
      renderHook(() => useThankYouPlayback('a1', 'v1'), { wrapper });
      await waitFor(() => expect(GET).toHaveBeenCalledTimes(1));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(59_000);
      });
      expect(GET).toHaveBeenCalledTimes(1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
      expect(GET).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('no clip open: no call', () => {
    const { wrapper } = setup();
    renderHook(() => useThankYouPlayback('a1', null), { wrapper });
    expect(GET).not.toHaveBeenCalled();
  });
});

describe('useThankYouVideo (a deep link)', () => {
  it('fetches the one row by id; a 404 is a video that is gone', async () => {
    GET.mockResolvedValueOnce(okRes(wire({ id: 'v7' }))).mockResolvedValueOnce(failRes(404));
    const { wrapper } = setup();
    const { result, rerender } = renderHook(({ id }) => useThankYouVideo('a1', id), {
      wrapper,
      initialProps: { id: 'v7' as string | null },
    });
    await waitFor(() => expect(result.current.data?.id).toBe('v7'));
    expect(GET.mock.calls[0]![0]).toBe('/api/v1/admin/thank-you-videos/{invite_id}');
    expect(GET.mock.calls[0]![1].params.path).toEqual({ invite_id: 'v7' });
    rerender({ id: 'gone' });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(isVideoGone(result.current.error)).toBe(true);
    // A 4xx isn't retried.
    expect(GET).toHaveBeenCalledTimes(2);
  });

  it('no id: no call', () => {
    const { wrapper } = setup();
    renderHook(() => useThankYouVideo('a1', null), { wrapper });
    expect(GET).not.toHaveBeenCalled();
  });
});

describe('useThankYouAction', () => {
  it('approve with no reason sends no body; every tab refetches', async () => {
    POST.mockResolvedValue(okRes(wire({ status: 'approved' })));
    const { wrapper, qc } = setup();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => useThankYouAction('a1'), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'v1', action: 'approve', reason: '  ' }));
    expect(POST).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/{invite_id}/approve', {
      params: { path: { invite_id: 'v1' } },
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: keys.admin.thankYouLists('a1') });
  });

  it('reject sends the reason trimmed, never over 1000 characters', async () => {
    POST.mockResolvedValue(okRes(wire({ status: 'rejected' })));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouAction('a1'), { wrapper });
    await act(() =>
      result.current.mutateAsync({ id: 'v1', action: 'reject', reason: '  Too quiet  ' }),
    );
    expect(POST.mock.calls[0]![1].body).toEqual({ reason: 'Too quiet' });
    await act(() =>
      result.current.mutateAsync({ id: 'v1', action: 'reject', reason: 'x'.repeat(1200) }),
    );
    expect(POST.mock.calls[1]![1].body.reason).toHaveLength(1000);
  });

  it('delete is the withdraw call, with no body', async () => {
    POST.mockResolvedValue(okRes(wire({ status: 'withdrawn', has_clip: false })));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouAction('a1'), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'v1', action: 'withdraw', reason: 'x' }));
    expect(POST).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/{invite_id}/withdraw', {
      params: { path: { invite_id: 'v1' } },
    });
  });

  it('409 not-reviewable and 502 are told apart; the lists refetch after a failure too', async () => {
    POST.mockResolvedValueOnce(
      failRes(409, { type: '/problems/video-not-reviewable', title: 'Not reviewable' }),
    ).mockResolvedValueOnce(failRes(502));
    const { wrapper, qc } = setup();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => useThankYouAction('a1'), { wrapper });
    const first = await result.current
      .mutateAsync({ id: 'v1', action: 'approve' })
      .catch((e: unknown) => e);
    expect(isNotReviewable(first)).toBe(true);
    expect(isHostFailed(first)).toBe(false);
    const second = await result.current
      .mutateAsync({ id: 'v1', action: 'withdraw' })
      .catch((e: unknown) => e);
    expect(isHostFailed(second)).toBe(true);
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
  });

  describe('Preview as user', () => {
    beforeEach(() => {
      previewStore.started(
        's-1',
        {
          id: 'u1',
          email: 'amara@example.com',
          name: 'Amara Okafor',
          firstName: 'Amara',
          initials: 'AO',
          role: 'mentee',
        },
        { revealed: false, canReveal: false },
      );
    });
    afterEach(() => {
      sessionStorage.clear();
      resetPreviewStoreForTests();
    });

    it('refuses a reminder in the browser too: nothing is sent', async () => {
      const { wrapper } = setup();
      const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
      const e = await result.current.mutateAsync(['v1']).catch((x: unknown) => x);
      expect((e as ApiError).status).toBe(403);
      expect(POST).not.toHaveBeenCalled();
    });

    it('refuses every write in the browser: nothing is sent', async () => {
      const { wrapper } = setup();
      const { result } = renderHook(() => useThankYouAction('a1'), { wrapper });
      for (const action of ['approve', 'reject', 'withdraw'] as const) {
        const e = await result.current.mutateAsync({ id: 'v1', action }).catch((x: unknown) => x);
        expect(e).toBeInstanceOf(ApiError);
        expect((e as ApiError).status).toBe(403);
      }
      expect(POST).not.toHaveBeenCalled();
    });
  });
});

describe('useThankYouRemind', () => {
  it('sends the ids; maps sent and skipped; every tab refetches', async () => {
    POST.mockResolvedValue(okRes({ sent: ['v1'], skipped: [{ id: 'v2', reason: 'opted_out' }] }));
    const { qc, wrapper } = setup();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
    const out = await act(() => result.current.mutateAsync(['v1', 'v2']));
    expect(POST).toHaveBeenCalledWith('/api/v1/admin/thank-you-videos/remind', {
      body: { invite_ids: ['v1', 'v2'] },
    });
    expect(out).toEqual({ sent: ['v1'], skipped: [{ id: 'v2', reason: 'opted_out' }] });
    expect(spy).toHaveBeenCalledWith({ queryKey: keys.admin.thankYouLists('a1') });
  });

  it('503 reminders-unavailable is reminders switched off; an untyped 503 is not', async () => {
    POST.mockResolvedValue(failRes(503, { type: '/problems/reminders-unavailable' }));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
    const e = await result.current.mutateAsync(['v1']).catch((x: unknown) => x);
    expect(isRemindersOff(e)).toBe(true);
    expect(remindFailure(e)).toBe('off');
    expect(isRemindersOff(new ApiError(503))).toBe(false);
    expect(remindFailure(new ApiError(503))).toBe('unknown');
    expect(isRemindersOff(new ApiError(500))).toBe(false);
  });

  it('a refusal (4xx, 500) changed nothing; a gateway, network or other failure is unknown', () => {
    expect(remindFailure(new ApiError(403))).toBe('failed');
    expect(remindFailure(new ApiError(422))).toBe('failed');
    expect(remindFailure(new ApiError(500))).toBe('failed');
    expect(remindFailure(new ApiError(502))).toBe('unknown');
    expect(remindFailure(new ApiError(504))).toBe('unknown');
    expect(remindFailure(new ApiError(0))).toBe('unknown');
    expect(remindFailure(new TypeError('Failed to fetch'))).toBe('unknown');
    expect(remindFailure(new RemindTimeout())).toBe('unknown');
    expect(remindFailure('boom')).toBe('unknown');
  });

  it('a missing sent or skipped list is empty', async () => {
    POST.mockResolvedValue(okRes({}));
    const { wrapper } = setup();
    const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
    expect(await act(() => result.current.mutateAsync(['v1']))).toEqual({ sent: [], skipped: [] });
  });

  it('an unknown outcome refetches the lists once more a minute later; unmount cancels it', async () => {
    vi.useFakeTimers();
    try {
      POST.mockRejectedValue(new TypeError('Failed to fetch'));
      const { qc, wrapper } = setup();
      const spy = vi.spyOn(qc, 'invalidateQueries');
      const { result, unmount } = renderHook(() => useThankYouRemind('a1'), { wrapper });
      await result.current.mutateAsync(['v1']).catch(() => {});
      const settled = spy.mock.calls.length;
      await vi.advanceTimersByTimeAsync(REMIND_CATCH_UP_MS);
      expect(spy.mock.calls.length).toBe(settled + 1);
      await result.current.mutateAsync(['v1']).catch(() => {});
      const again = spy.mock.calls.length;
      unmount();
      await vi.advanceTimersByTimeAsync(REMIND_CATCH_UP_MS);
      expect(spy.mock.calls.length).toBe(again);
    } finally {
      vi.useRealTimers();
    }
  });

  it('no answer in 90 seconds is a timeout: the outcome is unknown', async () => {
    vi.useFakeTimers();
    try {
      POST.mockReturnValue(new Promise(() => {}));
      const { wrapper } = setup();
      const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
      const done = result.current.mutateAsync(['v1']).catch((x: unknown) => x);
      await vi.advanceTimersByTimeAsync(REMIND_TIMEOUT_MS - 1);
      let settled = false;
      void done.then(() => (settled = true));
      await vi.advanceTimersByTimeAsync(0);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(await done).toBeInstanceOf(RemindTimeout);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('in batches of 25', () => {
    const ids = Array.from({ length: 60 }, (_, i) => `v${i}`);
    const answerSent = () =>
      POST.mockImplementation(async (_p: string, init: { body: { invite_ids: string[] } }) =>
        okRes({
          sent: init.body.invite_ids.slice(1),
          skipped: [{ id: init.body.invite_ids[0], reason: 'opted_out' }],
        }),
      );

    it('60 ids go as 3 requests, one after another; the answers merge; progress counts', async () => {
      answerSent();
      const progress = vi.fn();
      const { wrapper } = setup();
      const { result } = renderHook(() => useThankYouRemind('a1', progress), { wrapper });
      const out = await act(() => result.current.mutateAsync(ids));
      expect(REMIND_BATCH).toBe(25);
      expect(POST.mock.calls.map(([, i]) => i.body.invite_ids.length)).toEqual([25, 25, 10]);
      expect(POST.mock.calls.flatMap(([, i]) => i.body.invite_ids)).toEqual(ids);
      expect(out.sent).toHaveLength(57);
      expect(out.skipped).toHaveLength(3);
      expect(progress.mock.calls).toEqual([
        [0, 60],
        [25, 60],
        [50, 60],
        [60, 60],
      ]);
    });

    it('a failure in batch 2 stops batch 3; the error carries what went out', async () => {
      answerSent();
      POST.mockImplementationOnce(async (_p: string, init: { body: { invite_ids: string[] } }) =>
        okRes({ sent: init.body.invite_ids, skipped: [] }),
      ).mockImplementationOnce(async () => failRes(502));
      const { wrapper } = setup();
      const { result } = renderHook(() => useThankYouRemind('a1'), { wrapper });
      const e = await result.current.mutateAsync(ids).catch((x: unknown) => x);
      expect(POST).toHaveBeenCalledTimes(2);
      expect(e).toBeInstanceOf(RemindStopped);
      expect((e as RemindStopped).done.sent).toHaveLength(25);
      expect(remindFailure(e)).toBe('unknown');
    });
  });
});
