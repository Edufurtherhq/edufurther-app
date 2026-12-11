import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpPanel, type HelpPanelArticle } from './HelpPanel';

const article: HelpPanelArticle = {
  key: 'gcal',
  title: 'Connect Google Calendar',
  lead: 'Busy times block your hours.',
  body: [{ kind: 'html', html: '<p>Open Integrations.</p>' }],
  related: [{ key: 'hours', title: 'Set your weekly hours', href: '/help/articles/hours' }],
};
const base = {
  fullHref: '/help/articles/gcal',
  contact: { href: 'mailto:team@example.com', newTab: false },
  onRetry: vi.fn(),
};

describe('HelpPanel', () => {
  it('content: the article is the dialog, its lead shown, and Open in Help centre', () => {
    render(<HelpPanel {...base} status="ready" article={article} onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'Connect Google Calendar' })).toBeInTheDocument();
    expect(screen.getByText('Busy times block your hours.')).toBeInTheDocument();
    expect(screen.getByText('Open Integrations.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open in Help centre' })).toHaveAttribute(
      'href',
      '/help/articles/gcal',
    );
  });

  it('loading: a busy status under "How this works", no link yet', () => {
    render(<HelpPanel {...base} status="loading" article={undefined} onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: 'How this works' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading help' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('link', { name: 'Open in Help centre' })).toBeNull();
  });

  it('error: says so and retries', async () => {
    const onRetry = vi.fn();
    render(
      <HelpPanel
        {...base}
        onRetry={onRetry}
        status="error"
        article={undefined}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('This article isn’t loading right now')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    // Its copy says "message the team below".
    expect(screen.getByRole('link', { name: 'Message the team' })).toHaveAttribute(
      'href',
      'mailto:team@example.com',
    );
  });

  it('not found: says so; Open in Help centre leads on and closes the panel', async () => {
    const onClose = vi.fn();
    render(<HelpPanel {...base} status="notFound" article={undefined} onClose={onClose} />);
    expect(screen.getByText('We can’t find that article')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Message the team' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Open in Help centre' }));
    expect(onClose).toHaveBeenCalled();
  });
});
