import { formatClipLength, readVideoDuration } from './videoDuration';

describe('readVideoDuration: the length from the file’s own metadata', () => {
  let made: HTMLVideoElement[];
  const create = URL.createObjectURL;
  const revoke = URL.revokeObjectURL;

  beforeEach(() => {
    made = [];
    URL.createObjectURL = vi.fn(() => 'blob:local/1');
    URL.revokeObjectURL = vi.fn();
    const real = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = real(tag);
      if (tag === 'video') {
        // jsdom has no media loading.
        vi.spyOn(el as HTMLVideoElement, 'load').mockImplementation(() => {});
        made.push(el as HTMLVideoElement);
      }
      return el;
    });
  });
  afterEach(() => {
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const file = new File(['x'], 'a.mp4', { type: 'video/mp4' });
  const loaded = (seconds: number) => {
    Object.defineProperty(made[0], 'duration', { value: seconds });
    made[0]!.onloadedmetadata?.(new Event('loadedmetadata'));
  };

  it('reads the seconds, and revokes the URL', async () => {
    const p = readVideoDuration(file);
    loaded(48.2);
    await expect(p).resolves.toBe(48.2);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local/1');
    // Unloaded, so the browser lets go of the file's decoder at once.
    expect(made[0]!.hasAttribute('src')).toBe(false);
    expect(made[0]!.load).toHaveBeenCalled();
  });

  it('a length the browser reports as Infinity is unknown', async () => {
    const p = readVideoDuration(file);
    loaded(Infinity);
    await expect(p).resolves.toBeNull();
  });

  it('a file the browser can’t read is unknown, and still revoked', async () => {
    const p = readVideoDuration(file);
    made[0]!.onerror?.(new Event('error'));
    await expect(p).resolves.toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  });

  it('no answer in time is unknown', async () => {
    vi.useFakeTimers();
    const p = readVideoDuration(file, 500);
    vi.advanceTimersByTime(500);
    await expect(p).resolves.toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});

describe('formatClipLength', () => {
  it('minutes and two-digit seconds', () => {
    expect(formatClipLength(48)).toBe('0:48');
    expect(formatClipLength(102)).toBe('1:42');
    expect(formatClipLength(59.6)).toBe('1:00');
    expect(formatClipLength(-3)).toBe('0:00');
  });
});
