import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HelpArticle } from '@/types/help';
import { INDEX, h, member, remote, resetHarness, summary } from './help.harness';

const flag = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/config/help', async (orig) => ({
  ...(await orig<object>()),
  helpEnabled: () => flag.on,
}));
vi.mock('@/app/_shell/useAppShell', async () => (await import('./help.harness')).mocks.appShell());
vi.mock('@/lib/api/data/help', async () => (await import('./help.harness')).mocks.help());
vi.mock('@/lib/analytics/track', async () => (await import('./help.harness')).mocks.track());
vi.mock('./HelpVideoPlayer', () => ({
  HelpVideoPlayer: ({ playbackId }: { playbackId: string }) => <p>player {playbackId}</p>,
}));

const { HowThisWorks } = await import('./HowThisWorks');

const ARTICLE: HelpArticle = {
  key: 'RXb64q',
  title: 'Book a session',
  section: 'book',
  sectionTitle: 'Booking a session',
  body: [{ kind: 'html', html: '<p>Pick a time.</p>' }],
} as HelpArticle;

beforeEach(() => {
  resetHarness();
  flag.on = true;
});

describe('HowThisWorks', () => {
  it('Help off: nothing', () => {
    flag.on = false;
    const { container } = render(<HowThisWorks place="booking" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('only for the role the article is written for', () => {
    h.viewer = member(true);
    const { container } = render(<HowThisWorks place="booking" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('opens the screen’s article in the panel and records help_opened', async () => {
    h.article = remote(ARTICLE);
    render(<HowThisWorks place="booking" />);
    await userEvent.click(screen.getByRole('button', { name: 'How this works' }));
    expect(screen.getByRole('dialog', { name: 'Book a session' })).toBeInTheDocument();
    expect(screen.getByText('Pick a time.')).toBeInTheDocument();
    expect(h.asked).toEqual(['RXb64q']);
    expect(h.tracked).toContainEqual([
      'help_opened',
      { from: 'how_this_works', to: 'article', role: 'mentee', article: 'RXb64q' },
    ]);
    expect(screen.getByRole('link', { name: 'Open in Help centre' })).toHaveAttribute(
      'href',
      '/help/articles/RXb64q',
    );
  });

  it('a Related article opens in place', async () => {
    h.article = remote(ARTICLE);
    const [book, ...rest] = INDEX.sections;
    h.index = remote({
      ...INDEX,
      sections: [
        { ...book!, articles: [summary('RXb64q', 'Book a session', 'book'), ...book!.articles] },
        ...rest,
      ],
    });
    render(<HowThisWorks place="booking" />);
    await userEvent.click(screen.getByRole('button', { name: 'How this works' }));
    await userEvent.click(screen.getByRole('link', { name: /Change or cancel a booking/ }));
    expect(h.asked).toEqual(['RXb64q', 'change']);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('an unpublished article: the not-found state, and Close shuts it', async () => {
    h.article = remote<HelpArticle>(null, { error: { kind: 'notFound', message: '' } as never });
    render(<HowThisWorks place="booking" />);
    await userEvent.click(screen.getByRole('button', { name: 'How this works' }));
    expect(screen.getByText('We can’t find that article')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
