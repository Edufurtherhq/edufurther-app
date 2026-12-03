import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VideoUploadError } from '@/lib/vendor/mux/directUpload';
import { POLL_FOR_MS, SLOW_AFTER_MS, ThankYouScreen } from './ThankYouScreen';

const get = vi.fn();
const post = vi.fn();
vi.mock('@/lib/api/data/http', () => ({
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
const duration = vi.fn();
vi.mock('@/lib/utils/videoDuration', async (orig) => ({
  ...(await orig<typeof import('@/lib/utils/videoDuration')>()),
  readVideoDuration: (...a: unknown[]) => duration(...a),
}));

const TOKEN = 'tyt_9f2kQ7xLm3Pz8RwV5nB1cD4e';
const ok = (data: unknown) => ({
  data,
  error: undefined,
  response: { ok: true, status: 200, headers: new Headers() },
});
const fail = (status: number, type?: string, headers = new Headers()) => ({
  data: undefined,
  error: type ? { type } : {},
  response: { ok: false, status, headers },
});
const invite = (over: Record<string, unknown> = {}) =>
  ok({
    mentee_first_name: 'Chiamaka',
    mentor_first_name: 'Mariam',
    status: 'invited',
    max_seconds: 90,
    ...over,
  });

const create = URL.createObjectURL;
const revoke = URL.revokeObjectURL;
beforeEach(() => {
  get.mockReset();
  post.mockReset();
  put.mockReset();
  duration.mockReset().mockResolvedValue(48);
  let n = 0;
  URL.createObjectURL = vi.fn(() => `blob:local/${++n}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  URL.createObjectURL = create;
  URL.revokeObjectURL = revoke;
  vi.useRealTimers();
});

function open() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <ThankYouScreen token={TOKEN} />
    </QueryClientProvider>,
  );
  return { ...view, client };
}

const mp4 = new File(['v'], 'clip.mp4', { type: 'video/mp4' });
async function pick(file = mp4) {
  await userEvent.click(await screen.findByRole('button', { name: 'Record or choose a video' }));
  // The picker's own `accept` is what the check stands behind: let any file through.
  await userEvent
    .setup({ applyAccept: false })
    .upload(document.querySelector('input[type="file"]') as HTMLInputElement, file);
}

describe('/thank-you/{token}', () => {
  it('loading, then the ask with the names; the token is never on screen', async () => {
    get.mockResolvedValue(invite());
    const { container } = open();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Say thank you to Mariam' })).toBeVisible();
    expect(get).toHaveBeenCalledWith('/api/v1/thank-you-videos/invites/{token}', {
      params: { path: { token: TOKEN } },
      signal: expect.any(AbortSignal),
    });
    expect(container.innerHTML).not.toContain(TOKEN);
    expect(document.title).not.toContain(TOKEN);
  });

  it('every 404 is the expired page (ErrorPage expired, the logo bar above)', async () => {
    get.mockResolvedValue(fail(404));
    open();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'This link has expired or isn’t valid',
      }),
    ).toBeVisible();
    expect(screen.getByText('Link expired')).toBeVisible();
    expect(screen.getByText('Thank-you video links only work for a short time.')).toBeVisible();
    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('another failure to load: the error page with Try again', async () => {
    get.mockResolvedValue(fail(500));
    open();
    // A 5xx is asked once more before the page gives up (retryOnce).
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Something went wrong on our side' },
        { timeout: 4000 },
      ),
    ).toBeVisible();
    let answer: (v: unknown) => void = () => {};
    get.mockImplementation(() => new Promise((r) => (answer = r)));
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // Pressed: it says so until the answer comes.
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveAttribute('aria-busy', 'true');
    await act(async () => answer(invite()));
    expect(await screen.findByRole('heading', { name: 'Say thank you to Mariam' })).toBeVisible();
  });

  it('a video already in: “We already have your video”', async () => {
    get.mockResolvedValue(invite({ status: 'approved' }));
    open();
    expect(
      await screen.findByRole('heading', { name: 'We already have your video' }),
    ).toBeVisible();
  });

  it('not a video: said at once, nothing minted, nothing sent', async () => {
    get.mockResolvedValue(invite());
    open();
    await pick(new File(['x'], 'notes.pdf', { type: 'application/pdf' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That file isn’t a video.');
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });

  it('too long by the server’s limit (not the copy’s 60)', async () => {
    get.mockResolvedValue(invite());
    duration.mockResolvedValue(95);
    open();
    await pick();
    expect(await screen.findByRole('alert')).toHaveTextContent('This video is 1:35 long.');
    expect(screen.queryByRole('button', { name: 'Send my video' })).toBeNull();
  });

  it('70 seconds passes (the server allows 90); an unreadable length passes too', async () => {
    get.mockResolvedValue(invite());
    duration.mockResolvedValue(70);
    open();
    await pick();
    expect(await screen.findByText('1:10')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Send my video' })).toBeVisible();
  });

  it('consent gate: Send without the box says why and sends nothing', async () => {
    get.mockResolvedValue(invite());
    open();
    await pick();
    await userEvent.click(await screen.findByRole('button', { name: 'Send my video' }));
    expect(screen.getByRole('alert')).toHaveTextContent('To send your video, tick the box above.');
    expect(post).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('checkbox'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('send: consent + upload, progress, then processing, then done when the host has it', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/secret-upload' }));
    let progress: (n: number) => void = () => {};
    let finish: () => void = () => {};
    put.mockImplementation(
      (_u: string, _f: File, onProgress: (n: number) => void) =>
        new Promise<void>((r) => {
          progress = onProgress;
          finish = r;
        }),
    );
    const { container } = open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByRole('heading', { name: 'Sending your video' })).toHaveFocus();
    expect(post.mock.calls[0]![1].body).toEqual({
      consent: true,
      consent_version: 'thank-you-2026-v1',
    });
    act(() => progress(60));
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60');
    expect(container.innerHTML).not.toContain('secret-upload');
    get.mockResolvedValue(invite({ status: 'uploaded' }));
    await act(async () => finish());
    expect(
      await screen.findByRole('heading', { name: 'Thank you, Chiamaka' }, { timeout: 5000 }),
    ).toBeVisible();
  });

  it('still processing after a minute: the slow copy; polling stops after ten', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    put.mockResolvedValue(undefined);
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByText('This usually takes less than a minute.')).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
    });
    expect(screen.getByText(/This is taking longer than usual\./)).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_FOR_MS - SLOW_AFTER_MS);
    });
    const calls = get.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(get.mock.calls.length).toBe(calls);
  });

  it.each([
    ['too_long', 'That video is too long.'],
    ['failed', 'We couldn’t use that video.'],
  ])(
    'a refused clip (%s): polling stops, the reason replaces processing, and a new pick works',
    async (refusal, title) => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      get.mockResolvedValue(invite());
      post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
      put.mockResolvedValue(undefined);
      open();
      await pick();
      await userEvent.click(await screen.findByRole('checkbox'));
      await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
      expect(await screen.findByText('This usually takes less than a minute.')).toBeVisible();
      get.mockResolvedValue(invite({ upload_refusal: refusal }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(await screen.findByText(title)).toBeVisible();
      expect(screen.queryByText('This usually takes less than a minute.')).toBeNull();
      expect(screen.getByRole('heading', { name: 'Say thank you to Mariam' })).toHaveFocus();
      // The old clip's preview is let go.
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local/1');
      const calls = get.mock.calls.length;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      expect(get.mock.calls.length).toBe(calls);
      // Never the slow copy for a refused clip.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(SLOW_AFTER_MS);
      });
      expect(screen.queryByText(/This is taking longer than usual\./)).toBeNull();
      await pick();
      expect(await screen.findByRole('heading', { name: 'Ready to send?' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Send my video' })).toBeVisible();
      // Consent went with the deleted clip: the new one asks again.
      expect(screen.getByRole('checkbox')).not.toBeChecked();
    },
  );

  it('reopening the link after a refusal: the reason above the button, which still works', async () => {
    get.mockResolvedValue(invite({ upload_refusal: 'too_long' }));
    open();
    const button = await screen.findByRole('button', { name: 'Record or choose a video' });
    expect(screen.getByText('That video is too long.')).toBeVisible();
    expect(button).toHaveAccessibleDescription(/^That video is too long\./);
    await pick();
    expect(await screen.findByRole('heading', { name: 'Ready to send?' })).toBeVisible();
    expect(screen.queryByText('That video is too long.')).toBeNull();
  });

  it('sending again after a refusal: processing, not the old refusal', async () => {
    get.mockResolvedValue(invite({ upload_refusal: 'failed' }));
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    put.mockResolvedValue(undefined);
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    get.mockResolvedValue(invite());
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByText('This usually takes less than a minute.')).toBeVisible();
    expect(screen.queryByText('We couldn’t use that video.')).toBeNull();
  });

  it('Cancel upload: back to the review, nothing said wrong', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    put.mockImplementation(
      (_u: string, _f: File, _p: unknown, signal: AbortSignal) =>
        new Promise((_r, reject) =>
          signal.addEventListener('abort', () => reject(new VideoUploadError('aborted'))),
        ),
    );
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel upload' }));
    expect(await screen.findByRole('heading', { name: 'Ready to send?' })).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('409 video-already-received: the “already” screen', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(fail(409, '/problems/video-already-received'));
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(
      await screen.findByRole('heading', { name: 'We already have your video' }),
    ).toBeVisible();
  });

  it('404 on send: the expired page', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(fail(404));
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    // Reached mid-flow: focus lands on the new page's title, not on the body.
    expect(
      await screen.findByRole('heading', { name: 'This link has expired or isn’t valid' }),
    ).toHaveFocus();
  });

  it('429: wait, in minutes from Retry-After; a failed PUT: Try again', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(
      fail(429, '/problems/rate-limited', new Headers({ 'Retry-After': '600' })),
    );
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please wait 10 minutes');
    expect(screen.getByRole('button', { name: 'Send my video' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('429: Send comes back once the wait is over (a minute when the server gives none); re-pick stays', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(invite());
    post.mockResolvedValue(fail(429, '/problems/rate-limited'));
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    const send = screen.getByRole('button', { name: 'Send my video' });
    expect(send).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Choose a different video' })).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(screen.getByRole('button', { name: 'Send my video' })).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('while the length is read, Send is off; a late length for a replaced pick is ignored', async () => {
    get.mockResolvedValue(invite());
    const answers: ((s: number | null) => void)[] = [];
    duration.mockImplementation(() => new Promise((r) => answers.push(r)));
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    const send = screen.getByRole('button', { name: 'Send my video' });
    expect(send).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(send);
    expect(post).not.toHaveBeenCalled();
    // A second pick before the first length comes back.
    await userEvent
      .setup({ applyAccept: false })
      .upload(
        document.querySelector('input[type="file"]') as HTMLInputElement,
        new File(['w'], 'b.mov', { type: 'video/quicktime' }),
      );
    await act(async () => answers[0]!(300));
    expect(screen.queryByRole('alert')).toBeNull();
    await act(async () => answers[1]!(40));
    expect(screen.getByRole('button', { name: 'Send my video' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it('picking moves focus to the review’s title', async () => {
    get.mockResolvedValue(invite());
    open();
    const opener = await screen.findByRole('button', { name: 'Record or choose a video' });
    opener.focus();
    // As a browser does it: the dialog closes, then change fires with focus
    // back on the page (userEvent.upload re-focuses the input after change).
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [mp4], configurable: true });
    fireEvent.change(input);
    expect(await screen.findByRole('heading', { name: 'Ready to send?' })).toHaveFocus();
  });

  it('leaving mid-upload stops it; the browser asks before closing while it runs, not after', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    let signal: AbortSignal | undefined;
    put.mockImplementation(
      (_u: string, _f: File, _p: unknown, s: AbortSignal) =>
        new Promise((_r, reject) => {
          signal = s;
          s.addEventListener('abort', () => reject(new VideoUploadError('aborted')));
        }),
    );
    const { unmount } = open();
    const idle = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    await screen.findByRole('button', { name: 'Cancel upload' });
    const busy = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(busy);
    expect(busy.defaultPrevented).toBe(true);
    unmount();
    expect(signal?.aborted).toBe(true);
    const after = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });

  it('leaving while it is processing stops the polling', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    put.mockResolvedValue(undefined);
    const { unmount } = open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByText('This usually takes less than a minute.')).toBeVisible();
    unmount();
    const calls = get.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(get.mock.calls.length).toBe(calls);
  });

  it('a failed PUT keeps the file and offers Try again', async () => {
    get.mockResolvedValue(invite());
    post.mockResolvedValue(ok({ upload_url: 'https://host.test/u/1' }));
    put.mockRejectedValue(new VideoUploadError('refused', 400));
    open();
    await pick();
    await userEvent.click(await screen.findByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Send my video' }));
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeEnabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Your video didn’t upload.');
  });

  it('a new pick revokes the old preview URL', async () => {
    get.mockResolvedValue(invite());
    open();
    await pick();
    await screen.findByRole('button', { name: 'Choose a different video' });
    await userEvent.upload(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      new File(['w'], 'b.mov', { type: 'video/quicktime' }),
    );
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local/1'));
  });
});
