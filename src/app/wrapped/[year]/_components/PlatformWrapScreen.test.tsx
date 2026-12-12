import { fireEvent, render, screen } from '@testing-library/react';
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
  viewer: { kind: 'guest' } as { kind: string; id?: string },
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
});
