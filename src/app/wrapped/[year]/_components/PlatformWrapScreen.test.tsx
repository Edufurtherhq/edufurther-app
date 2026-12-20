import { act, fireEvent, render, screen } from '@testing-library/react';
import { toPlatformWrap } from '@/lib/api/data/platformWrap';
import { platformWrapFixture, publicPlatformWrapFixture } from '@/lib/api/mock/platformWrap';

type Read = {
  data: unknown;
  isLoading: boolean;
  error: unknown;
  none: boolean;
  retry: () => void;
};
const read = (over: Partial<Read> = {}): Read => ({
  data: null,
  isLoading: false,
  error: null,
  none: false,
  retry: vi.fn(),
  ...over,
});

const h = vi.hoisted(() => ({
  viewer: { kind: 'guest' } as { kind: string; id?: string; slug?: string },
  previewing: false,
  reduced: false,
  current: { data: null, isLoading: false, error: null, retry: () => {} } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
    retry: () => void;
  },
  priv: null as unknown,
  pub: null as unknown,
  privKey: undefined as string | null | undefined,
  pubYear: undefined as number | null | undefined,
  track: vi.fn(),
  push: vi.fn(),
  back: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: h.push, back: h.back, replace: vi.fn() }),
}));
vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => h.viewer }));
vi.mock('@/lib/api/data/wraps', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/wraps')>()),
  useWrapsCurrent: () => h.current,
}));
vi.mock('@/lib/api/data/platformWrap', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/platformWrap')>()),
  usePlatformWrap: (key: string | null) => {
    h.privKey = key;
    return h.priv;
  },
  usePublicPlatformWrap: (year: number | null) => {
    h.pubYear = year;
    return h.pub;
  },
}));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
// Reduced motion turns pages at once (no wipe to wait out).
vi.mock('@/lib/utils/useMediaQuery', () => ({
  useMediaQuery: (q: string) => (q.includes('reduced-motion') ? h.reduced : false),
}));
vi.mock('@/lib/api/data/previewStore', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/previewStore')>()),
  isPreviewing: () => h.previewing,
}));
vi.mock('@/styles/wrap', async (orig) => ({
  ...(await orig<typeof import('@/styles/wrap')>()),
  useWrapFontsReady: () => true,
}));
// The 404's own actions read the viewer and router; the page only picks it.
vi.mock('@/app/_shell/ErrorScreen', () => ({
  ErrorScreen: ({ type }: { type: string }) => <main>{`error page: ${type}`}</main>,
}));

const { PlatformWrapScreen } = await import('./PlatformWrapScreen');

const member = toPlatformWrap(platformWrapFixture(), 'member');
const pub = toPlatformWrap(publicPlatformWrapFixture(), 'public');
const platformEdition = {
  key: 'platform_2026',
  kind: 'platform',
  year: 2026,
  designVersion: 'v1',
  entryBanner: false,
  platformWrap: true,
  platformPublicLink: true,
  hasLetter: false,
  sealed: false,
  sealedAt: null,
  bannerDismissed: false,
  banner: null,
};

beforeEach(() => {
  h.viewer = { kind: 'guest' };
  h.current = { data: null, isLoading: false, error: null, retry: () => {} };
  h.priv = read();
  h.pub = read();
  h.previewing = false;
  h.reduced = false;
  h.track.mockReset();
  h.push.mockReset();
  h.back.mockReset();
});

describe('PlatformWrapScreen', () => {
  it('a guest reads the public page and sees the wrap, with no mentee names', () => {
    h.pub = read({ data: pub });
    render(<PlatformWrapScreen year={2026} />);
    expect(h.pubYear).toBe(2026);
    expect(h.privKey).toBeNull();
    expect(screen.getByRole('main', { name: 'EduFurther’s 2026, in pages' })).toBeInTheDocument();
    expect(h.track).toHaveBeenCalledWith('wrap_platform_viewed', {
      edition: 'platform_2026',
      surface: 'public',
    });
    expect(h.track).toHaveBeenCalledWith('wrap_public_visit', {
      edition: 'platform_2026',
      ref_present: false,
    });
  });

  it('a mentor whose list has this year reads signed in (in_app), never the public page', () => {
    h.viewer = { kind: 'member', id: 'u1' };
    h.current = { data: [platformEdition], isLoading: false, error: null, retry: () => {} };
    h.priv = read({ data: member });
    render(<PlatformWrapScreen year={2026} />);
    expect(h.privKey).toBe('platform_2026');
    expect(h.pubYear).toBeNull();
    expect(h.track).toHaveBeenCalledWith('wrap_platform_viewed', {
      edition: 'platform_2026',
      surface: 'in_app',
    });
    expect(h.track).not.toHaveBeenCalledWith('wrap_public_visit', expect.anything());
  });

  it('loading: the status card, busy, with Close', () => {
    h.pub = read({ isLoading: true });
    render(<PlatformWrapScreen year={2026} />);
    expect(screen.getByText('Opening EduFurther’s 2026…')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(h.push).toHaveBeenCalledWith('/');
  });

  it('failed: the reason and Try again', () => {
    const retry = vi.fn();
    h.pub = read({ error: { kind: 'server', message: 'x' }, retry });
    render(<PlatformWrapScreen year={2026} />);
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t open EduFurther’s 2026.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });

  it('a mentor whose own list failed: Try again asks for the list, never the public 404', () => {
    const retry = vi.fn();
    h.viewer = { kind: 'member', id: 'u1' };
    h.current = { data: null, isLoading: false, error: { kind: 'server' }, retry };
    render(<PlatformWrapScreen year={2026} />);
    expect(h.pubYear).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t open EduFurther’s 2026.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });

  it('busy (429): says when to try again, from Retry-After', () => {
    h.pub = read({ error: { kind: 'rateLimited', message: 'x', retryAfter: 180 } });
    render(<PlatformWrapScreen year={2026} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Try again in 3 minutes.');
  });

  it('switched off (404): the app’s 404, not indexed', () => {
    h.pub = read({ none: true });
    const { container } = render(<PlatformWrapScreen year={2026} />);
    expect(screen.getByText('error page: notFound')).toBeInTheDocument();
    expect(
      container.ownerDocument.querySelector('meta[name="robots"][content="noindex"]'),
    ).not.toBeNull();
    expect(h.track).not.toHaveBeenCalled();
  });

  describe('before launch (prelaunch: the public read is off)', () => {
    const named = /Wrapped|2026/;

    it('the first render (viewer unknown) names nothing', () => {
      h.viewer = { kind: 'loading' };
      const { container } = render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(container.textContent).not.toMatch(named);
      expect(container.innerHTML).not.toMatch(named);
      expect(h.pubYear).toBeNull();
    });

    it('a guest gets the 404 without a public read', () => {
      const { container } = render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(screen.getByText('error page: notFound')).toBeInTheDocument();
      expect(h.pubYear).toBeNull();
      expect(container.innerHTML).not.toMatch(named);
    });

    it('a member whose list lacks the edition gets the 404', () => {
      h.viewer = { kind: 'member', id: 'u1' };
      h.current = { data: [], isLoading: false, error: null, retry: () => {} };
      render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(screen.getByText('error page: notFound')).toBeInTheDocument();
      expect(h.pubYear).toBeNull();
    });

    it('a listed member (an admin’s Preview) loading: busy, naming nothing', () => {
      h.viewer = { kind: 'member', id: 'u1' };
      h.current = { data: [platformEdition], isLoading: false, error: null, retry: () => {} };
      h.priv = read({ isLoading: true });
      const { container } = render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
      expect(container.innerHTML).not.toMatch(named);
    });

    it('a listed member’s failed read: the generic error, naming nothing', () => {
      h.viewer = { kind: 'member', id: 'u1' };
      h.current = { data: [platformEdition], isLoading: false, error: null, retry: () => {} };
      h.priv = read({ error: { kind: 'server' } });
      const { container } = render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(screen.getByText('error page: serverError')).toBeInTheDocument();
      expect(container.innerHTML).not.toMatch(named);
    });

    it('a listed member with the wrap sees it', () => {
      h.viewer = { kind: 'member', id: 'u1' };
      h.current = { data: [platformEdition], isLoading: false, error: null, retry: () => {} };
      h.priv = read({ data: member });
      render(<PlatformWrapScreen year={2026} prelaunch />);
      expect(h.privKey).toBe('platform_2026');
      expect(screen.getByRole('main', { name: 'EduFurther’s 2026, in pages' })).toBeInTheDocument();
    });
  });

  describe('share (the in-app read) and the visitor’s call to action', () => {
    const nav = navigator as unknown as {
      share?: unknown;
      clipboard?: { writeText: (t: string) => Promise<void> };
    };
    const writeText = vi.fn(async (_t: string) => undefined);
    beforeEach(() => {
      writeText.mockClear();
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    });
    afterEach(() => {
      delete nav.share;
    });
    const asMentor = () => {
      h.viewer = { kind: 'member', id: 'u1', slug: 'ada-obi' };
      h.current = { data: [platformEdition], isLoading: false, error: null, retry: () => {} };
      h.priv = read({ data: member });
    };
    const share = async () => {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Share' }));
      });
    };

    it('copies the tagged link where there is no share sheet, says so and counts it', async () => {
      asMentor();
      render(<PlatformWrapScreen year={2026} />);
      await share();
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/wrapped/2026?ref=ada-obi&utm_source=share&utm_medium=social&utm_campaign=platform_wrap_2026`,
      );
      expect(screen.getByText('Link copied')).toBeInTheDocument();
      expect(h.track).toHaveBeenCalledWith('wrap_platform_shared', {
        edition: 'platform_2026',
        method: 'copy',
      });
    });

    it('uses the share sheet where there is one', async () => {
      asMentor();
      const sheet = vi.fn(async () => undefined);
      nav.share = sheet;
      render(<PlatformWrapScreen year={2026} />);
      await share();
      expect(sheet).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'EduFurther 2026 Wrapped' }),
      );
      expect(writeText).not.toHaveBeenCalled();
      expect(h.track).toHaveBeenCalledWith('wrap_platform_shared', {
        edition: 'platform_2026',
        method: 'share_sheet',
      });
    });

    it('counts nothing while an admin previews as the member', async () => {
      asMentor();
      h.previewing = true;
      render(<PlatformWrapScreen year={2026} />);
      await share();
      expect(writeText).toHaveBeenCalled();
      expect(h.track).not.toHaveBeenCalledWith('wrap_platform_shared', expect.anything());
    });

    it('the public read has no Share; a visitor gets “Find a mentor” on the last page only', () => {
      h.reduced = true;
      h.pub = read({ data: pub });
      render(<PlatformWrapScreen year={2026} />);
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Find a mentor' })).toBeNull();
      for (let i = 0; i < 20; i++) {
        const next = screen.getByRole('button', { name: 'Next page' });
        if ((next as HTMLButtonElement).disabled) break;
        fireEvent.click(next);
      }
      expect(screen.getByRole('link', { name: 'Find a mentor' })).toHaveAttribute(
        'href',
        '/explore',
      );
    });

    it('a signed-in member on the public read gets neither', () => {
      h.viewer = { kind: 'member', id: 'u2' };
      h.current = { data: [], isLoading: false, error: null, retry: () => {} };
      h.reduced = true;
      h.pub = read({ data: pub });
      render(<PlatformWrapScreen year={2026} />);
      for (let i = 0; i < 20; i++) {
        const next = screen.getByRole('button', { name: 'Next page' });
        if ((next as HTMLButtonElement).disabled) break;
        fireEvent.click(next);
      }
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Find a mentor' })).toBeNull();
    });
  });
});
