import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HelpArticle } from '@/types/help';
import type { Viewer } from '@/types/mentor';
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

const { HowThisWorks, showHowThisWorks } = await import('./HowThisWorks');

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
  it('shows only with Help on, for a member of the article’s role', () => {
    const mentee = member(false) as Extract<Viewer, { kind: 'member' }>;
    const mentor = member(true) as Extract<Viewer, { kind: 'member' }>;
    expect(showHowThisWorks('booking', mentee)).toBe(true);
    expect(showHowThisWorks('calendar', mentor)).toBe(true);
    // The wrong role, and a guest (no member).
    expect(showHowThisWorks('booking', mentor)).toBe(false);
    expect(showHowThisWorks('integrations', mentee)).toBe(false);
    expect(showHowThisWorks('booking', null)).toBe(false);
    flag.on = false;
    expect(showHowThisWorks('booking', mentee)).toBe(false);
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
    // No lead from the index's excerpt: it is the body cut short (staging D1).
    expect(screen.queryByText('Book a session, in short.')).toBeNull();
    await userEvent.click(screen.getByRole('link', { name: /Change or cancel a booking/ }));
    expect(h.asked).toEqual(['RXb64q', 'change']);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('a hand-picked Related article (from the body’s list) opens in place too', async () => {
    h.article = remote({ ...ARTICLE, relatedKeys: ['credits1'] });
    render(<HowThisWorks place="booking" />);
    await userEvent.click(screen.getByRole('button', { name: 'How this works' }));
    await userEvent.click(screen.getByRole('link', { name: /How credits work/ }));
    expect(h.asked).toEqual(['RXb64q', 'credits1']);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('a label names the article instead of "How this works"; the mentor criteria is for mentors', async () => {
    const mentor = member(true) as Extract<Viewer, { kind: 'member' }>;
    const mentee = member(false) as Extract<Viewer, { kind: 'member' }>;
    expect(showHowThisWorks('mentorApplication', mentor)).toBe(true);
    expect(showHowThisWorks('mentorApplication', mentee)).toBe(false);
    h.article = remote(ARTICLE);
    render(<HowThisWorks place="mentorApplication" label="Who can mentor on EduFurther" />);
    await userEvent.click(screen.getByRole('button', { name: 'Who can mentor on EduFurther' }));
    expect(h.asked).toEqual(['Fux7Pn']);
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
