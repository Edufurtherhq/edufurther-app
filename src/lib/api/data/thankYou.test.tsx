import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { VideoUploadError } from '@/lib/vendor/mux/directUpload';
import { ApiError } from './errors';
import {
  sendThankYouVideo,
  thankYouProblem,
  toThankYouInvite,
  useSendThankYouVideo,
  useThankYouInvite,
} from './thankYou';

const get = vi.fn();
const post = vi.fn();
vi.mock('./http', () => ({
  api: {
    GET: (...a: unknown[]) => get(...a),
    POST: (...a: unknown[]) => post(...a),
  },
}));
const put = vi.fn();
vi.mock('@/lib/vendor/mux/directUpload', async (orig) => ({
  ...(await orig<typeof import('@/lib/vendor/mux/directUpload')>()),
  putVideo: (...a: unknown[]) => put(...a),
}));

const resp = (status: number, data: unknown, error: unknown = {}, headers = new Headers()) => ({
  data,
  error: status >= 400 ? error : undefined,
  response: { ok: status < 400, status, headers },
});

const wire = {
  mentee_first_name: 'Chiamaka',
  mentor_first_name: 'Mariam',
  status: 'invited',
  max_seconds: 90,
};

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  put.mockReset();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } });
});

describe('toThankYouInvite', () => {
  it('maps the wire shape; the fields coming later are null while absent', () => {
    expect(toThankYouInvite(wire as never)).toEqual({
      menteeFirstName: 'Chiamaka',
      mentorFirstName: 'Mariam',
      status: 'invited',
      maxSeconds: 90,
      mentorSlug: null,
      sendBy: null,
      refusal: null,
    });
  });

  it('a refused clip: too long, or failed (any reason this build does not know reads as failed)', () => {
    expect(toThankYouInvite({ ...wire, upload_refusal: 'too_long' } as never).refusal).toBe(
      'tooLong',
    );
    expect(toThankYouInvite({ ...wire, upload_refusal: 'failed' } as never).refusal).toBe('failed');
    expect(toThankYouInvite({ ...wire, upload_refusal: 'new_reason' } as never).refusal).toBe(
      'failed',
    );
    expect(toThankYouInvite({ ...wire, upload_refusal: null } as never).refusal).toBeNull();
  });

  it('a blank name is no name', () => {
    const r = toThankYouInvite({ ...wire, mentee_first_name: '  ', mentor_slug: 'm-a' } as never);
    expect(r.menteeFirstName).toBeNull();
    expect(r.mentorSlug).toBe('m-a');
  });
});

describe('thankYouProblem: every failure as the page words it', () => {
  it('404 is the expired page, whatever the reason', () => {
    expect(thankYouProblem(new ApiError(404))).toEqual({ kind: 'expired' });
  });
  it('409 video-already-received; another 409 is a plain failure', () => {
    expect(
      thankYouProblem(new ApiError(409, undefined, '/problems/video-already-received')),
    ).toEqual({ kind: 'alreadyReceived' });
    expect(thankYouProblem(new ApiError(409))).toEqual({ kind: 'failed' });
  });
  it('429 says how many minutes, from Retry-After', () => {
    expect(thankYouProblem(new ApiError(429, undefined, '/problems/rate-limited', 600))).toEqual({
      kind: 'rateLimited',
      minutes: 10,
    });
    expect(thankYouProblem(new ApiError(429))).toEqual({ kind: 'rateLimited', minutes: null });
  });
  it('502 host failed, 503 unavailable, other statuses failed', () => {
    expect(thankYouProblem(new ApiError(502))).toEqual({ kind: 'hostFailed' });
    expect(thankYouProblem(new ApiError(503))).toEqual({ kind: 'unavailable' });
    expect(thankYouProblem(new ApiError(500))).toEqual({ kind: 'failed' });
  });
  it('the PUT: cancelled, or a failure to try again', () => {
    expect(thankYouProblem(new VideoUploadError('aborted'))).toEqual({ kind: 'cancelled' });
    expect(thankYouProblem(new VideoUploadError('refused', 400))).toEqual({ kind: 'failed' });
    expect(thankYouProblem(new VideoUploadError('network'))).toEqual({ kind: 'failed' });
  });
  it('an unreachable network is offline', () => {
    expect(thankYouProblem(new TypeError('Failed to fetch'))).toEqual({ kind: 'offline' });
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(thankYouProblem(new VideoUploadError('network'))).toEqual({ kind: 'offline' });
    online.mockRestore();
  });
});

describe('useThankYouInvite', () => {
  it('reads the invite for the token', async () => {
    get.mockResolvedValue(resp(200, wire));
    const { result } = renderHook(() => useThankYouInvite('tok-1'), { wrapper });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data?.mentorFirstName).toBe('Mariam'));
    expect(get).toHaveBeenCalledWith('/api/v1/thank-you-videos/invites/{token}', {
      params: { path: { token: 'tok-1' } },
      signal: expect.any(AbortSignal),
    });
    expect(result.current.problem).toBeNull();
  });

  it('a 404 is the expired problem', async () => {
    get.mockResolvedValue(resp(404, undefined));
    const { result } = renderHook(() => useThankYouInvite('gone'), { wrapper });
    await waitFor(() => expect(result.current.problem).toEqual({ kind: 'expired' }));
    expect(result.current.data).toBeNull();
  });

  it('no token: asks nothing', () => {
    const { result } = renderHook(() => useThankYouInvite(null), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(get).not.toHaveBeenCalled();
  });

  it('poll: asks again every 3 seconds until told to stop', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      get.mockResolvedValue(resp(200, wire));
      const { result, rerender } = renderHook(({ poll }) => useThankYouInvite('tok-1', { poll }), {
        wrapper,
        initialProps: { poll: true },
      });
      await waitFor(() => expect(result.current.data).not.toBeNull());
      const first = get.mock.calls.length;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(get.mock.calls.length).toBe(first + 1);
      rerender({ poll: false });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(9000);
      });
      expect(get.mock.calls.length).toBe(first + 1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('useThankYouInvite polling stops by itself', () => {
  afterEach(() => vi.useRealTimers());
  async function settle(ms: number) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  }

  it('once the invite is no longer invited', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(resp(200, { ...wire, status: 'uploaded' }));
    const { result } = renderHook(() => useThankYouInvite('tok-1', { poll: true }), { wrapper });
    await waitFor(() => expect(result.current.data?.status).toBe('uploaded'));
    const calls = get.mock.calls.length;
    await settle(9000);
    expect(get.mock.calls.length).toBe(calls);
  });

  it('once the clip is refused (still invited)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(resp(200, wire));
    const { result } = renderHook(() => useThankYouInvite('tok-1', { poll: true }), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    get.mockResolvedValue(resp(200, { ...wire, upload_refusal: 'too_long' }));
    await settle(3000);
    await waitFor(() => expect(result.current.data?.refusal).toBe('tooLong'));
    expect(result.current.data?.status).toBe('invited');
    const calls = get.mock.calls.length;
    await settle(12_000);
    expect(get.mock.calls.length).toBe(calls);
  });

  it('a 404 while polling stops polling', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(resp(200, wire));
    const { result } = renderHook(() => useThankYouInvite('tok-1', { poll: true }), { wrapper });
    await waitFor(() => expect(result.current.data).not.toBeNull());
    get.mockResolvedValue(resp(404, undefined));
    await settle(3000);
    await waitFor(() => expect(result.current.problem).toEqual({ kind: 'expired' }));
    const calls = get.mock.calls.length;
    await settle(12_000);
    expect(get.mock.calls.length).toBe(calls);
  });
});

describe('sendThankYouVideo', () => {
  const file = new File(['v'], 'a.mp4', { type: 'video/mp4' });

  it('asks for the URL with the consent and its version, then PUTs the file there', async () => {
    post.mockResolvedValue(resp(200, { upload_url: 'https://host.test/u/abc' }));
    put.mockResolvedValue(undefined);
    const onProgress = vi.fn();
    const signal = new AbortController().signal;
    await sendThankYouVideo('tok-1', { file, onProgress, signal });
    expect(post).toHaveBeenCalledWith('/api/v1/thank-you-videos/invites/{token}/upload', {
      params: { path: { token: 'tok-1' } },
      body: { consent: true, consent_version: 'thank-you-2026-v1' },
      signal,
    });
    expect(put).toHaveBeenCalledWith('https://host.test/u/abc', file, onProgress, signal);
  });

  it('a refused start never PUTs, and rejects with what thankYouProblem reads', async () => {
    post.mockResolvedValue(
      resp(
        429,
        undefined,
        { type: '/problems/rate-limited' },
        new Headers({ 'Retry-After': '120' }),
      ),
    );
    const e = await sendThankYouVideo('tok-1', {
      file,
      onProgress: vi.fn(),
      signal: new AbortController().signal,
    }).catch((x: unknown) => x);
    expect(thankYouProblem(e)).toEqual({ kind: 'rateLimited', minutes: 2 });
    expect(put).not.toHaveBeenCalled();
  });

  it('the hook asks for the invite again once the video is sent', async () => {
    post.mockResolvedValue(resp(200, { upload_url: 'https://host.test/u/abc' }));
    put.mockResolvedValue(undefined);
    const spy = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useSendThankYouVideo('tok-1'), { wrapper });
    await act(() =>
      result.current.mutateAsync({
        file,
        onProgress: vi.fn(),
        signal: new AbortController().signal,
      }),
    );
    expect(spy).toHaveBeenCalledWith({ queryKey: ['thank-you', 'invite', 'tok-1'] });
  });

  it('a new upload drops the last refusal from the cache, even if the re-read fails', async () => {
    const key = ['thank-you', 'invite', 'tok-1'];
    client.setQueryData(key, toThankYouInvite({ ...wire, upload_refusal: 'failed' } as never));
    post.mockResolvedValue(resp(200, { upload_url: 'https://host.test/u/abc' }));
    put.mockResolvedValue(undefined);
    vi.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
    const { result } = renderHook(() => useSendThankYouVideo('tok-1'), { wrapper });
    await act(() =>
      result.current.mutateAsync({
        file,
        onProgress: vi.fn(),
        signal: new AbortController().signal,
      }),
    );
    expect(client.getQueryData<{ refusal: unknown }>(key)?.refusal).toBeNull();
  });
});
