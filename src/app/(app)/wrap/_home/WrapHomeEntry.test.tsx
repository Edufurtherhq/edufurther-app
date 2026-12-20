import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toWrapEdition, type WrapEdition } from '@/lib/api/data/wraps';
import { goodnessLetter, wrapEditionFixture } from '@/lib/api/mock/wraps';

const h = vi.hoisted(() => ({ track: vi.fn(), push: vi.fn() }));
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

  it('the banner offers only "Open your letter", as the design has it (no Remind me later)', async () => {
    render(<WrapHomeEntry editions={[letter]} now={now} />);
    const region = await screen.findByRole('region');
    expect(
      within(region)
        .getAllByRole('button')
        .map((b) => b.textContent?.replace('drafts', '')),
    ).toEqual(['Open your letter']);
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
    const { rerender } = render(
      <WrapHomeEntry editions={editions} now={now} platformPageLive={false} />,
    );
    expect(screen.queryByRole('link')).toBeNull();
    rerender(<WrapHomeEntry editions={editions} now={now} platformPageLive />);
    expect(screen.getByRole('link', { name: 'See EduFurther’s 2026 Wrapped' })).toHaveAttribute(
      'href',
      '/wrapped/2026',
    );
  });

  it('as released, the link shows while the backend lists the Platform wrap, and goes when it is switched off', () => {
    const editions = [{ ...letter, bannerDismissed: true }, platform];
    const { rerender } = render(<WrapHomeEntry editions={editions} now={now} />);
    expect(screen.getByRole('link', { name: 'See EduFurther’s 2026 Wrapped' })).toBeVisible();
    rerender(
      <WrapHomeEntry
        editions={[
          { ...letter, bannerDismissed: true },
          { ...platform, platformWrap: false },
        ]}
        now={now}
      />,
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('the envelope carries the wax seal, no archetype stamp (Main.dc.html bannerOn)', async () => {
    const guide = {
      ...letter,
      banner: { ...letter.banner!, archetypeKey: 'trusted_guide', archetypeIcon: 'handshake' },
    };
    const { container } = render(<WrapHomeEntry editions={[guide]} now={now} />);
    await screen.findByRole('region');
    await act(async () => {});
    expect(container.querySelector('[data-archetype]')).toBeNull();
    expect(screen.queryByText('handshake')).toBeNull();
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
