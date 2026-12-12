import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toWrapEdition, type WrapEdition } from '@/lib/api/data/wraps';
import { goodnessLetter, wrapEditionFixture } from '@/lib/api/mock/wraps';

const h = vi.hoisted(() => ({ mutate: vi.fn(), track: vi.fn(), push: vi.fn() }));
vi.mock('@/lib/api/data/wraps', async (orig) => ({
  ...(await orig<typeof import('@/lib/api/data/wraps')>()),
  usePatchWrapState: () => ({ mutate: h.mutate }),
}));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
vi.mock('@/lib/utils/replaceQuery', () => ({ pushQuery: h.push, replaceQuery: vi.fn() }));

const { WrapHomeEntry, WRAP_HOME_WAIT_MS, useWrapHomeReady } = await import('./WrapHomeEntry');

const letter = toWrapEdition(wrapEditionFixture(goodnessLetter()));
const now = new Date('2026-12-20T12:00:00Z');
const platform: WrapEdition = {
  ...letter,
  key: 'platform_2026',
  kind: 'platform',
  hasLetter: false,
  platformWrap: true,
  banner: null,
};

beforeEach(() => {
  h.mutate.mockClear();
  h.track.mockClear();
  h.push.mockClear();
  window.history.replaceState(null, '', '/dashboard?tab=2');
});
afterAll(() => window.history.replaceState(null, '', '/'));

describe('WrapHomeEntry (PRD 32, Mentor Home)', () => {
  it('nothing while loading or on an error (null), or with the switch off ([])', () => {
    const { container, rerender } = render(<WrapHomeEntry editions={null} now={now} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<WrapHomeEntry editions={[]} now={now} />);
    expect(container).toBeEmptyDOMElement();
    expect(h.track).not.toHaveBeenCalled();
  });

  it("the banner: the edition's name and body, seen once", async () => {
    const { rerender } = render(<WrapHomeEntry editions={[letter]} now={now} />);
    const region = await screen.findByRole('region', { name: /Goodness, you’ve got mail\./ });
    expect(region).toHaveTextContent(letter.banner!.body);
    rerender(<WrapHomeEntry editions={[{ ...letter }]} now={now} />);
    expect(h.track).toHaveBeenCalledTimes(1);
    expect(h.track).toHaveBeenCalledWith('wrap_entry_viewed', {
      edition: letter.key,
      entry: 'banner',
    });
  });

  it('Open your letter puts ?wrap=2026 on the URL, as a new entry', async () => {
    render(<WrapHomeEntry editions={[letter]} now={now} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Open your letter' }));
    expect(h.push).toHaveBeenCalledWith('/dashboard?tab=2&wrap=2026&from=banner');
    expect(h.track).toHaveBeenCalledWith('wrap_banner_clicked', {
      edition: letter.key,
      surface: 'banner',
      action: 'open',
    });
  });

  it('Remind me later saves the dismissal and shows the slim bar at once, focused', async () => {
    render(<WrapHomeEntry editions={[letter]} now={now} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Remind me later' }));
    expect(h.mutate).toHaveBeenCalledWith({ bannerDismissed: true }, expect.anything());
    expect(h.track).toHaveBeenCalledWith('wrap_banner_clicked', {
      edition: letter.key,
      surface: 'banner',
      action: 'remind_later',
    });
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.getByText('Your 2026 letter is waiting.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open your letter' })).toHaveFocus();
  });

  it('the slim bar opens the letter from the Home link', async () => {
    render(<WrapHomeEntry editions={[{ ...letter, bannerDismissed: true }]} now={now} />);
    expect(screen.queryByRole('region')).toBeNull();
    const open = screen.getByRole('button', { name: 'Open your letter' });
    expect(open).not.toHaveFocus();
    await userEvent.click(open);
    expect(h.push).toHaveBeenCalledWith('/dashboard?tab=2&wrap=2026&from=home_link');
    expect(h.track).not.toHaveBeenCalledWith('wrap_entry_viewed', expect.anything());
  });

  it('nothing 14 days after the seal', () => {
    const sealed = { ...letter, sealed: true, sealedAt: '2026-12-01T00:00:00Z' };
    const { container } = render(<WrapHomeEntry editions={[sealed]} now={now} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('the Platform wrap link only once its page exists', () => {
    const editions = [{ ...letter, bannerDismissed: true }, platform];
    const { rerender } = render(<WrapHomeEntry editions={editions} now={now} />);
    expect(screen.queryByRole('link')).toBeNull();
    rerender(<WrapHomeEntry editions={editions} now={now} platformPageLive />);
    expect(screen.getByRole('link', { name: 'See EduFurther’s 2026 Wrapped' })).toHaveAttribute(
      'href',
      '/wrapped/2026',
    );
  });

  it('an archetype icon the font lacks falls back to the letter', async () => {
    const odd = { ...letter, banner: { ...letter.banner!, archetypeIcon: 'not_an_icon' } };
    render(<WrapHomeEntry editions={[odd]} now={now} />);
    await screen.findByRole('region');
    await act(async () => {});
    expect(screen.queryByText('not_an_icon')).toBeNull();
  });

  it("no archetype (a null key and icon, contract v2): the stamp shows the letter in the Anchor's colours, never a blank", async () => {
    const none = {
      ...letter,
      banner: { ...letter.banner!, archetypeKey: null, archetypeIcon: null },
    };
    const { container } = render(<WrapHomeEntry editions={[none]} now={now} />);
    await screen.findByRole('region');
    await act(async () => {});
    expect(screen.getByText('mail')).toBeInTheDocument();
    expect(screen.queryByText('null')).toBeNull();
    expect(container.querySelector('[data-archetype]')).toHaveAttribute('data-archetype', 'anchor');
  });

  it('the stamp takes its colours from the archetype key (backend #794)', async () => {
    const guide = {
      ...letter,
      banner: { ...letter.banner!, archetypeKey: 'trusted_guide', archetypeIcon: 'handshake' },
    };
    const { container } = render(<WrapHomeEntry editions={[guide]} now={now} />);
    await screen.findByRole('region');
    await act(async () => {});
    expect(container.querySelector('[data-archetype]')).toHaveAttribute(
      'data-archetype',
      'trusted_guide',
    );
    expect(screen.getByText('handshake')).toBeInTheDocument();
  });

  it('with no key (an older server) or an unknown one, the stamp goes by the icon', async () => {
    for (const archetypeKey of [null, 'bridge_builder']) {
      const v = {
        ...letter,
        banner: { ...letter.banner!, archetypeKey, archetypeIcon: 'edit_note' },
      };
      const { container, unmount } = render(<WrapHomeEntry editions={[v]} now={now} />);
      await screen.findByRole('region');
      await act(async () => {});
      expect(container.querySelector('[data-archetype]')).toHaveAttribute(
        'data-archetype',
        'wordsmith',
      );
      unmount();
    }
  });
});

describe('useWrapHomeReady (Home holds its skeleton, so the banner never pushes it down)', () => {
  const read = (data: WrapEdition[] | null, isLoading = false, error: unknown = null) => ({
    data,
    isLoading,
    error,
  });

  it('not while /wraps/current loads; ready with nothing to show or on an error', () => {
    const { result, rerender } = renderHook(({ c }) => useWrapHomeReady(c, now), {
      initialProps: { c: read(null, true) },
    });
    expect(result.current).toBe(false);
    rerender({ c: read([]) });
    expect(result.current).toBe(true);
    rerender({ c: read(null, false, new Error('x')) });
    expect(result.current).toBe(true);
  });

  it('a banner: once its code is in', async () => {
    const { result } = renderHook(() => useWrapHomeReady(read([letter]), now));
    await vi.waitFor(() => expect(result.current).toBe(true));
  });

  it('never longer than the cap', () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useWrapHomeReady(read(null, true), now));
      expect(result.current).toBe(false);
      act(() => vi.advanceTimersByTime(WRAP_HOME_WAIT_MS));
      expect(result.current).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
