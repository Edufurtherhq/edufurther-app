import { fireEvent, render, screen } from '@testing-library/react';
import { goodnessLetter, wrapEditionFixture } from '@/lib/api/mock/wraps';
import {
  toWrapEdition,
  toWrapLetter,
  type WrapEdition,
  type WrapLetter,
} from '@/lib/api/data/wraps';

// The wraps hooks, per test: what /wraps/current and /wraps/{key}/me answered.
const h = vi.hoisted(() => ({
  current: { data: null, isLoading: true, error: null, retry: vi.fn() } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
    retry: () => void;
  },
  letter: { data: null, isLoading: false, error: null, retry: vi.fn(), none: false } as {
    data: unknown;
    isLoading: boolean;
    error: unknown;
    retry: () => void;
    none: boolean;
  },
  mutate: vi.fn(),
  putGoals: vi.fn(),
  seal: vi.fn(),
  track: vi.fn(),
  firstTap: vi.fn(),
}));
vi.mock('@/lib/api/data/wraps', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/wraps')>()),
  useWrapsCurrent: () => h.current,
  useWrapLetter: () => h.letter,
  usePatchWrapState: () => ({ mutate: h.mutate }),
  usePutWrapGoals: () => ({ mutateAsync: h.putGoals }),
  useSealWrapLetter: () => ({ mutateAsync: h.seal }),
}));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
// Silent: no audio context in jsdom; only the first tap is checked.
vi.mock('@/lib/wrap/sound', async (orig) => {
  const real = await orig<typeof import('@/lib/wrap/sound')>();
  const sound = {
    on: false,
    toggle: () => {},
    firstTap: h.firstTap,
    play: () => {},
    music: () => {},
    intensity: () => {},
    release: () => {},
    loadPack: () => {},
  };
  return { ...real, useWrapSound: () => sound };
});

const { WrapLetterDialog } = await import('./WrapLetterDialog');

const wire = goodnessLetter();
const letter: WrapLetter = toWrapLetter(wire);
const edition: WrapEdition = toWrapEdition(wrapEditionFixture(wire));

function open(onClose = vi.fn()) {
  render(<WrapLetterDialog userId="u1" year={2026} entry="email" onClose={onClose} />);
  return onClose;
}

beforeEach(() => {
  h.current = { data: [edition], isLoading: false, error: null, retry: vi.fn() };
  h.letter = { data: letter, isLoading: false, error: null, retry: vi.fn(), none: false };
  h.mutate.mockClear();
  h.track.mockClear();
  h.firstTap.mockClear();
});

describe('WrapLetterDialog (PRD 32, the letter over Home)', () => {
  it('loading: its own dialog says so, and Close works', () => {
    h.current = { data: null, isLoading: true, error: null, retry: vi.fn() };
    h.letter = { ...h.letter, data: null, isLoading: true };
    const onClose = open();
    expect(screen.getByRole('dialog')).toHaveTextContent('Opening your letter…');
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('failed: says so, before anything else, and Try again retries', () => {
    h.letter = { ...h.letter, data: null, error: new Error('x') };
    open();
    expect(screen.getByRole('dialog')).toHaveTextContent("We couldn't open your letter.");
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(h.letter.retry).toHaveBeenCalled();
  });

  it('a background refetch that fails mid-read keeps the letter on screen', () => {
    h.letter = { ...h.letter, error: new Error('refetch') };
    open();
    expect(screen.getByRole('dialog', { name: 'Your 2026 mentor letter' })).toBeInTheDocument();
  });

  it('no letter for that year: closes quietly, as if the link had no ?wrap', () => {
    h.current = { data: [], isLoading: false, error: null, retry: vi.fn() };
    h.letter = { ...h.letter, data: null };
    const onClose = open();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onClose).toHaveBeenCalled();
  });

  it('the letter: the envelope, named for the mentor; opened, seen and placed once', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'Your 2026 mentor letter' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Goodness, you've got mail\./ }),
    ).toBeInTheDocument();
    const key = letter.edition.key;
    expect(h.track).toHaveBeenCalledWith('wrap_letter_opened', { edition: key });
    expect(h.track).toHaveBeenCalledWith('wrap_entry_viewed', { edition: key, entry: 'email' });
    expect(h.track).toHaveBeenCalledWith('wrap_scene_viewed', {
      edition: key,
      scene_key: 'envelope',
      position: 1,
    });
    expect(h.mutate).toHaveBeenCalledWith({ lastSceneKey: 'envelope' }, expect.anything());
  });

  it('opening the envelope wakes the sound (the first tap); the button goes', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /Open my envelope/ }));
    expect(h.firstTap).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Open my envelope/ })).toBeNull();
  });

  it('Escape closes the letter', () => {
    const onClose = open();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('choosing Wide on a large screen sends wrap_layout_changed with the edition', () => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', { value: 1440, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 900, configurable: true });
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Wide' }));
    expect(h.track).toHaveBeenCalledWith('wrap_layout_changed', {
      edition: letter.edition.key,
      layout: 'wide',
    });
    localStorage.clear();
  });
});

describe('Share: the LinkedIn carousel in the letter (PRD 32 PR 6c)', () => {
  // Reduced motion: pages turn at once, with no wipe to wait out.
  const realMatch = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = (query: string) =>
      ({
        ...realMatch(query),
        matches: query.includes('reduce'),
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as MediaQueryList;
  });
  afterEach(() => {
    window.matchMedia = realMatch;
  });

  /** Through the envelope to the first page with the bottom bar. */
  function toTheBar() {
    fireEvent.click(screen.getByRole('button', { name: /Open my envelope/ }));
    for (let i = 0; i < 20 && !screen.queryByRole('button', { name: 'Share your letter' }); i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  }
  const noShare = () =>
    expect(screen.queryByRole('button', { name: 'Share your letter' })).toBeNull();

  it('loading and failed: no Share (the letter is not there yet)', () => {
    h.letter = { ...h.letter, data: null, isLoading: true };
    const { unmount } = render(
      <WrapLetterDialog userId="u1" year={2026} entry="email" onClose={vi.fn()} />,
    );
    noShare();
    unmount();
    h.letter = { ...h.letter, data: null, isLoading: false, error: new Error('x') };
    open();
    noShare();
  });

  it('no page this letter can draw: no Share button', () => {
    h.letter = { ...h.letter, data: { ...letter, carouselPages: [] } };
    open();
    fireEvent.click(screen.getByRole('button', { name: /Open my envelope/ }));
    for (let i = 0; i < 20 && !screen.queryByRole('button', { name: /download/i }); i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    // The bar is up (Download is on it), and Share is not.
    expect(screen.getByRole('button', { name: /download/i })).toBeInTheDocument();
    noShare();
  });

  it('the carousel opens in place of the letter; Escape comes back to Share, not out', () => {
    const onClose = open();
    toTheBar();
    fireEvent.click(screen.getByRole('button', { name: 'Share your letter' }));
    expect(screen.getByRole('heading', { name: "Goodness's 2026, page by page." })).toHaveFocus();
    expect(screen.getByRole('group', { name: /^Page 1 of \d+: Letter$/ })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Share your letter' })).toHaveFocus();
  });
});

describe('writeOutcome', () => {
  it('reads the write answers the scenes act on', async () => {
    const { writeOutcome } = await import('./WrapLetterDialog');
    const { ApiError } = await import('@/lib/api/data/errors');
    expect(writeOutcome(new ApiError(409, 'Sealed', '/problems/wrap-letter-sealed'))).toBe(
      'sealed',
    );
    expect(writeOutcome(new ApiError(422))).toBe('invalid');
    expect(writeOutcome(new ApiError(404))).toBe('off');
    expect(writeOutcome(new ApiError(500))).toBe('failed');
    expect(writeOutcome(new Error('offline'))).toBe('failed');
  });
});
