import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpArticleScreen } from './HelpArticleScreen';
import { h, remote, resetHarness } from '@/app/_shell/help/help.harness';
import type { HelpArticle } from '@/types/help';

vi.mock('@/app/_shell/useAppShell', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.appShell(),
);
vi.mock('@/lib/api/data/help', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.help(),
);
vi.mock('@/lib/analytics/track', async () =>
  (await import('@/app/_shell/help/help.harness')).mocks.track(),
);
vi.mock('@/app/_shell/help/HelpVideoPlayer', () => ({
  HelpVideoPlayer: ({ playbackId }: { playbackId: string }) => <p>player {playbackId}</p>,
}));

const ARTICLE: HelpArticle = {
  key: 'book1',
  title: 'Book a session',
  section: 'book',
  sectionTitle: 'Booking a session',
  body: [
    { kind: 'video', playbackId: 'abc123' },
    { kind: 'html', html: '<ol><li>Open a profile.</li><li>Pick a time.</li></ol>' },
  ],
  relatedKeys: [],
  updatedAt: null,
  draft: false,
};

beforeEach(() => {
  resetHarness();
  h.article = remote(ARTICLE);
});

describe('HelpArticleScreen (/help/articles/[key])', () => {
  it('breadcrumb, title, the body, and Related from the same topic; no lead', () => {
    render(<HelpArticleScreen articleKey="book1" />);
    const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByRole('link', { name: 'Help centre' })).toHaveAttribute(
      'href',
      '/help',
    );
    expect(within(crumbs).getByText('Booking a session')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Book a session' })).toBeVisible();
    // The index's excerpt is the body cut short: shown as a lead it repeated the body (D1).
    expect(screen.queryByText('Book a session, in short.')).toBeNull();
    const related = screen.getByRole('region', { name: 'Related articles' });
    expect(
      within(related)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual(['/help/articles/change', '/help/articles/pending', '/help/articles/expire']);
  });

  it('Related is the article’s own hand-picked list, kept to this role’s articles', () => {
    h.article = remote({ ...ARTICLE, relatedKeys: ['credits1', 'mentor1', 'noshow'] });
    render(<HelpArticleScreen articleKey="book1" />);
    const related = screen.getByRole('region', { name: 'Related articles' });
    expect(
      within(related)
        .getAllByRole('link')
        .map((a) => [a.textContent, a.getAttribute('href')]),
    ).toEqual([
      [expect.stringContaining('How credits work'), '/help/articles/credits1'],
      [expect.stringContaining('If someone doesn’t show up'), '/help/articles/noshow'],
    ]);
  });

  it('tracks the view once, with no text', () => {
    render(<HelpArticleScreen articleKey="book1" />);
    expect(h.tracked).toEqual([
      [
        'help_article_viewed',
        { article: 'book1', section: 'book', role: 'mentee', has_video: true },
      ],
    ]);
  });

  it('Play mounts the clip and is tracked; Yes and No are tracked', async () => {
    render(<HelpArticleScreen articleKey="book1" />);
    await userEvent.click(screen.getByRole('button', { name: 'Play video: Book a session' }));
    expect(screen.getByText('player abc123')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(h.tracked).toContainEqual(['help_video_played', { article: 'book1' }]);
    expect(h.tracked).toContainEqual(['help_article_rated', { article: 'book1', helpful: false }]);
  });

  it('a missing article says so and leads back', () => {
    h.article = remote<HelpArticle>(null, { error: { kind: 'notFound', message: '' } as never });
    render(<HelpArticleScreen articleKey="gone" />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'We can’t find that article' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Go to the Help centre' })).toHaveAttribute(
      'href',
      '/help',
    );
  });

  it('a failed load offers Try again (error before not found)', async () => {
    h.article = remote<HelpArticle>(null, { error: { kind: 'server', message: '' } as never });
    render(<HelpArticleScreen articleKey="book1" />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(h.article.retry).toHaveBeenCalled();
  });

  it('loading: a busy skeleton and no footer yet', () => {
    h.article = remote<HelpArticle>(null, { isLoading: true });
    render(<HelpArticleScreen articleKey="book1" />);
    expect(screen.getByRole('status', { name: 'Loading help' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'More help' })).toBeNull();
  });
});
