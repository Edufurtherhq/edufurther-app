import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpScreen } from './HelpScreen';
import { h, member, remote, resetHarness, summary } from '@/app/_shell/help/help.harness';
import type { HelpIndex } from '@/types/help';

vi.mock('@/app/_shell/useAppShell', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.appShell(),
);
vi.mock('next/navigation', async (orig) =>
  (await import('@/app/_shell/help/help.harness')).mocks.navigation(orig),
);
vi.mock('@/lib/api/data/help', async () => (await import('@/app/_shell/help/help.harness')).mocks.help());
vi.mock('@/lib/analytics/track', async () => (await import('@/app/_shell/help/help.harness')).mocks.track());

beforeEach(() => {
  resetHarness();
  window.history.replaceState(null, '', '/help');
});

describe('HelpScreen (/help)', () => {
  it('a failed refetch keeps the loaded page (data wins over a later error)', () => {
    h.index = { ...h.index, error: { kind: 'server', message: 'x' } as never };
    render(<HelpScreen />);
    expect(screen.getByRole('region', { name: 'Popular' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('a failed search says so, with Try again and a person (never "no results")', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    h.search = remote<never>(null, { error: { kind: 'server', message: 'x' } as never });
    render(<HelpScreen />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search help' }), 'credit');
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('heading', { name: 'Search isn’t working right now' })).toBeVisible();
    expect(screen.queryByText(/No results/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(h.search.retry).toHaveBeenCalled();
    expect(screen.getAllByRole('link', { name: /Message the team/ }).length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  it('the words live in ?q=, so Back from an article finds the results again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    window.history.replaceState(null, '', '/help?q=credit');
    h.search = remote({
      query: 'credit',
      results: [summary('credits1', 'How credits work', 'credits')],
    });
    render(<HelpScreen />);
    expect(screen.getByRole('searchbox', { name: 'Search help' })).toHaveValue('credit');
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('link', { name: /How credits work/ })).toBeInTheDocument();
    await userEvent.clear(screen.getByRole('searchbox', { name: 'Search help' }));
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(window.location.search).toBe('');
    vi.useRealTimers();
  });

  it('a guest is asked to log in, and nothing is fetched for a role', () => {
    h.viewer = { kind: 'guest' };
    render(<HelpScreen />);
    expect(screen.getByRole('heading', { name: 'Log in to see the Help centre' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?next=%2Fhelp',
    );
  });

  it('while /me loads: the title and a skeleton, no role’s help', () => {
    h.viewer = { kind: 'loading', signedIn: true } as never;
    render(<HelpScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'Help centre' })).toBeVisible();
    expect(screen.getByRole('status', { name: 'Loading help' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'More help' })).toBeNull();
  });

  it('error: Try again retries the index; the footer still offers a person', async () => {
    h.index = remote<HelpIndex>(null, { error: { kind: 'server', message: 'x' } as never });
    render(<HelpScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(h.index.retry).toHaveBeenCalled();
    expect(
      screen.getByRole('link', { name: 'Message the team (opens in a new tab)' }),
    ).toHaveAttribute('href', 'https://cal.example/team?name=Ada');
  });

  it('content: Popular is the four most opened; topics with no articles are left out', () => {
    render(<HelpScreen />);
    const popular = screen.getByRole('region', { name: 'Popular' });
    expect(
      within(popular)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual([
      'articleBook a session',
      'articleHow credits work',
      'articleChange or cancel a booking',
      'articleWhat Pending means',
    ]);
    expect(screen.getByRole('button', { name: 'Booking a session' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Troubleshooting' })).toBeNull();
    const footer = screen.getByRole('navigation', { name: 'More help' });
    expect(within(footer).queryByRole('link', { name: /Help centre/ })).toBeNull();
  });

  it('a mentor messages the team by email', () => {
    h.viewer = member(true);
    render(<HelpScreen />);
    const message = screen.getByRole('link', { name: /Message the team/ });
    expect(message.getAttribute('href')).toMatch(/^mailto:/);
    expect(message).not.toHaveAttribute('target');
  });

  it('search: asks once typing settles, shows results, and tracks length and count only', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    h.search = remote({
      query: 'credit',
      results: [summary('credits1', 'How credits work', 'credits')],
    });
    render(<HelpScreen />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search help' }), 'credit');
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    const results = screen.getByRole('region', { name: 'Search results' });
    expect(within(results).getByRole('link', { name: /How credits work/ })).toHaveAttribute(
      'href',
      '/help/articles/credits1',
    );
    expect(within(results).getByText('Credits')).toBeInTheDocument();
    expect(h.searched.at(-1)).toEqual({ q: 'credit', role: 'mentee' });
    expect(h.tracked).toContainEqual(['help_searched', { query_length: 6, result_count: 1 }]);
    expect(JSON.stringify(h.tracked)).not.toContain('credit"');
    vi.useRealTimers();
  });

  it('one letter keeps browsing; a search with no result offers a way on', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    h.search = remote({ query: 'zz', results: [] });
    render(<HelpScreen />);
    const box = screen.getByRole('searchbox', { name: 'Search help' });
    await userEvent.type(box, 'z');
    expect(screen.getByRole('region', { name: 'Popular' })).toBeInTheDocument();
    await userEvent.type(box, 'z');
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole('heading', { name: 'No results for “zz”' })).toBeVisible();
    expect(h.tracked).toContainEqual(['help_searched', { query_length: 2, result_count: 0 }]);
    const message = screen.getAllByRole('link', { name: /Message the team/ })[0]!;
    message.addEventListener('click', (e) => e.preventDefault());
    await userEvent.click(message);
    expect(h.tracked).toContainEqual(['help_contact_from_help', { where: 'empty_search' }]);
    vi.useRealTimers();
  });
});
