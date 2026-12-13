import { fireEvent, render, screen } from '@testing-library/react';
import { resetForTests, setBlocked, setConsent, type Sink } from '@/lib/analytics/track';
import { isPreviewing, previewStore, resetPreviewStoreForTests } from '@/lib/api/data/previewStore';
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
// A spy that calls through: the real track() keeps its preview guard.
vi.mock('@/lib/analytics/track', async (orig) => {
  const real = await orig<typeof import('@/lib/analytics/track')>();
  h.track.mockImplementation(real.track);
  return { ...real, track: h.track };
});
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

/** Reduced motion for a describe: pages turn at once, with no wipe to wait out. */
function reduceMotion() {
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
}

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
  reduceMotion();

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

  it('opening the board is counted, each time Share opens it', () => {
    open();
    toTheBar();
    const opened = () => h.track.mock.calls.filter(([name]) => name === 'wrap_carousel_opened');
    expect(opened()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Share your letter' }));
    expect(opened()).toEqual([['wrap_carousel_opened', { edition: letter.edition.key }]]);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Share your letter' }));
    expect(opened()).toHaveLength(2);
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

describe('quiz answers are counted (wrap_quiz_answered)', () => {
  reduceMotion();

  /** Through the envelope to the rhythm quiz, which asks the favourite day. */
  function toRhythm() {
    fireEvent.click(screen.getByRole('button', { name: /Open my envelope/ }));
    for (let i = 0; i < 30 && !screen.queryByRole('button', { name: 'Wednesday' }); i++) {
      // The minutes quiz comes first: answered here, it is counted too (filtered below).
      const see = screen.queryByRole('button', { name: "Let's see" });
      fireEvent.click(see ?? screen.getByRole('button', { name: 'Next page' }));
    }
  }
  const answered = () =>
    h.track.mock.calls.filter(
      ([name, p]) => name === 'wrap_quiz_answered' && p.scene_key === 'rhythm',
    );

  it('a right answer: once, with the edition, the scene and correct', () => {
    open();
    toRhythm();
    fireEvent.click(screen.getByRole('button', { name: 'Wednesday' }));
    expect(answered()).toEqual([
      ['wrap_quiz_answered', { edition: letter.edition.key, scene_key: 'rhythm', correct: true }],
    ]);
    // The answer is still kept for metrics, as before.
    expect(h.mutate).toHaveBeenCalledWith(
      { quizAnswer: { sceneKey: 'rhythm', answer: 3 } },
      expect.any(Object),
    );
  });

  it('a wrong answer: correct false', () => {
    open();
    toRhythm();
    fireEvent.click(screen.getByRole('button', { name: 'Monday' }));
    expect(answered()).toEqual([
      ['wrap_quiz_answered', { edition: letter.edition.key, scene_key: 'rhythm', correct: false }],
    ]);
  });
});

describe('Preview as user: the quiz and the board count nothing (PRD 27)', () => {
  reduceMotion();
  const sink: Sink = { capture: vi.fn(), identify: vi.fn(), reset: vi.fn() };
  beforeEach(() => {
    resetForTests();
    resetPreviewStoreForTests();
    sessionStorage.clear();
    vi.mocked(sink.capture).mockClear();
    setBlocked(isPreviewing);
    setConsent(true, sink);
  });
  afterEach(() => resetPreviewStoreForTests());

  function drive() {
    open();
    fireEvent.click(screen.getByRole('button', { name: /Open my envelope/ }));
    for (let i = 0; i < 30 && !screen.queryByRole('button', { name: 'Wednesday' }); i++) {
      const see = screen.queryByRole('button', { name: "Let's see" });
      fireEvent.click(see ?? screen.getByRole('button', { name: 'Next page' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Wednesday' }));
    for (let i = 0; i < 20 && !screen.queryByRole('button', { name: 'Share your letter' }); i++)
      fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    fireEvent.click(screen.getByRole('button', { name: 'Share your letter' }));
  }
  const counted = (name: string) =>
    vi.mocked(sink.capture).mock.calls.some(([event]) => event === name);

  it('outside a preview both are counted (the guard is what stops them below)', () => {
    drive();
    expect(counted('wrap_quiz_answered')).toBe(true);
    expect(counted('wrap_carousel_opened')).toBe(true);
  });

  it('previewing: neither is counted', () => {
    previewStore.started(
      's-1',
      {
        id: 'u-1',
        email: 'mentor@example.com',
        name: 'Goodness Ajamu',
        firstName: 'Goodness',
        initials: 'GA',
        role: 'mentor',
      },
      { revealed: false, canReveal: false },
      '/admin/mentors',
    );
    drive();
    expect(counted('wrap_quiz_answered')).toBe(false);
    expect(counted('wrap_carousel_opened')).toBe(false);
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
