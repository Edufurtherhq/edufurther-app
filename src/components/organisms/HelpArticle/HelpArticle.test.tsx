import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { HelpArticle } from './HelpArticle';

const base: ComponentProps<typeof HelpArticle> = {
  title: 'Book a session',
  lead: 'Pick a mentor and a time.',
  body: [{ kind: 'html', html: '<ol><li>Open a profile.</li><li>Pick a time.</li></ol>' }],
  related: [{ key: 'join', title: 'Join a session', href: '/help/articles/join' }],
  contact: { href: 'mailto:support@example.org', newTab: false },
};

describe('HelpArticle', () => {
  it('renders the written steps and the related links', () => {
    render(<HelpArticle {...base} />);
    // The icon glyph is the ligature's text, hidden from assistive tech.
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Open a profile.',
      'Pick a time.',
      'articleJoin a session',
    ]);
    expect(screen.getByRole('region', { name: 'Related articles' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join a session' })).toHaveAttribute(
      'href',
      '/help/articles/join',
    );
    // The lead is the page's, under the h1: only the panel shows it here.
    expect(screen.queryByText('Pick a mentor and a time.')).toBeNull();
  });

  it('shows the lead when asked (the panel)', () => {
    render(<HelpArticle {...base} showLead />);
    expect(screen.getByText('Pick a mentor and a time.')).toBeInTheDocument();
  });

  it('mounts the player only once Play is pressed', async () => {
    const onVideoPlay = vi.fn();
    render(
      <HelpArticle
        {...base}
        body={[{ kind: 'video', length: '0:48', player: () => <p>the player</p> }, ...base.body]}
        onVideoPlay={onVideoPlay}
      />,
    );
    expect(screen.queryByText('the player')).toBeNull();
    expect(
      screen.getByText('Captions on. No sound needed. The same steps are written below.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Play video: Book a session, 0:48' }));
    expect(screen.getByText('the player')).toBeInTheDocument();
    expect(onVideoPlay).toHaveBeenCalledTimes(1);
  });

  it('Yes thanks them and keeps focus in the group', async () => {
    const onRated = vi.fn();
    render(<HelpArticle {...base} onRated={onRated} />);
    await userEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(onRated).toHaveBeenCalledWith(true);
    expect(screen.getByRole('status')).toHaveTextContent('Thanks for telling us.');
    expect(screen.getByRole('group', { name: 'Was this helpful?' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'No' })).toBeNull();
  });

  it('No offers Message the team in place', async () => {
    const onRated = vi.fn();
    const onMessage = vi.fn();
    render(<HelpArticle {...base} onRated={onRated} onMessage={onMessage} />);
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(onRated).toHaveBeenCalledWith(false);
    expect(screen.getByRole('status')).toHaveTextContent('Want help now?');
    const message = screen.getByRole('link', { name: 'Message the team' });
    expect(message).toHaveAttribute('href', 'mailto:support@example.org');
    message.addEventListener('click', (e) => e.preventDefault());
    await userEvent.click(message);
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it('a video with no written part says only that captions are on', () => {
    render(<HelpArticle {...base} body={[{ kind: 'video', length: null, player: () => null }]} />);
    expect(screen.getByText('Captions on. No sound needed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play video: Book a session' })).toBeInTheDocument();
  });

  it('a new-tab contact says so', async () => {
    render(<HelpArticle {...base} contact={{ href: 'https://cal.example', newTab: true }} />);
    await userEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(
      screen.getByRole('link', { name: 'Message the team (opens in a new tab)' }),
    ).toHaveAttribute('target', '_blank');
  });
});
