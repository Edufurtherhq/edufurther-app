import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { HelpHomeView, type HelpHomeData } from './HelpHomeView';

const art = (key: string, title: string, hasVideo = false, section = 'Booking a session') => ({
  key,
  title,
  href: `/help/articles/${key}`,
  hasVideo,
  section,
});

const data: HelpHomeData = {
  popular: [art('book', 'Book a session', true), art('credits', 'How credits work')],
  topics: [
    { id: 'book', title: 'Booking a session', articles: [art('book', 'Book a session', true)] },
    {
      id: 'credits',
      title: 'Credits',
      articles: [art('credits', 'How credits work'), art('invite', 'Invite a friend')],
    },
  ],
};

const props = (over: Partial<ComponentProps<typeof HelpHomeView>> = {}) => ({
  role: 'mentee' as const,
  status: 'ready' as const,
  data,
  onRetry: vi.fn(),
  retrying: false,
  query: '',
  onQueryChange: vi.fn(),
  search: null,
  contact: { href: 'https://cal.example', newTab: true },
  onMessage: vi.fn(),
  ...over,
});

describe('HelpHomeView', () => {
  it('loading: a busy skeleton, nothing else', () => {
    render(<HelpHomeView {...props({ status: 'loading', data: undefined })} />);
    expect(screen.getByRole('status', { name: 'Loading help' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('error comes before empty, with Try again', async () => {
    const p = props({ status: 'error', data: undefined });
    render(<HelpHomeView {...p} />);
    expect(screen.getByRole('heading', { name: 'Help isn’t loading right now' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(p.onRetry).toHaveBeenCalled();
  });

  it('empty: no articles yet', () => {
    render(<HelpHomeView {...props({ data: { popular: [], topics: [] } })} />);
    expect(screen.getByRole('heading', { name: 'No articles yet' })).toBeVisible();
  });

  it('content: Popular, then topics all closed; opening one closes the other', async () => {
    render(<HelpHomeView {...props()} />);
    const popular = screen.getByRole('region', { name: 'Popular' });
    expect(within(popular).getAllByRole('link')).toHaveLength(2);
    const booking = screen.getByRole('button', { name: 'Booking a session' });
    const credits = screen.getByRole('button', { name: 'Credits' });
    expect(booking).toHaveAttribute('aria-expanded', 'false');
    expect(credits).toHaveAttribute('aria-expanded', 'false');
    expect(credits).toHaveAccessibleDescription('2 articles');
    await userEvent.click(booking);
    expect(booking).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(credits);
    expect(booking).toHaveAttribute('aria-expanded', 'false');
    expect(credits).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { level: 3, name: 'Credits' })).toBeInTheDocument();
  });

  it('a query swaps browsing for its results and announces the count', () => {
    render(
      <HelpHomeView
        {...props({
          query: 'credit',
          search: {
            status: 'ready',
            results: [art('credits', 'How credits work', false, 'Credits')],
          },
        })}
      />,
    );
    expect(screen.queryByRole('region', { name: 'Popular' })).toBeNull();
    const results = screen.getByRole('region', { name: 'Search results' });
    expect(within(results).getByRole('link', { name: /How credits work/ })).toBeInTheDocument();
    expect(screen.getAllByRole('status').some((s) => s.textContent === '1 article')).toBe(true);
  });

  it('no result: says so, and offers Request a feature and Message the team', async () => {
    const p = props({ query: 'zzz', search: { status: 'ready', results: [] } });
    render(<HelpHomeView {...p} />);
    expect(screen.getByRole('heading', { name: 'No results for “zzz”' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Request a feature' })).toHaveAttribute(
      'href',
      '/help/requests?new=1',
    );
    const message = screen.getByRole('link', { name: 'Message the team (opens in a new tab)' });
    message.addEventListener('click', (e) => e.preventDefault());
    await userEvent.click(message);
    expect(p.onMessage).toHaveBeenCalled();
  });

  it('typing reports the query; Clear empties it', async () => {
    const p = props({ query: 'cr' });
    render(<HelpHomeView {...p} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search help' }), 'e');
    expect(p.onQueryChange).toHaveBeenLastCalledWith('cre');
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(p.onQueryChange).toHaveBeenLastCalledWith('');
  });
});
