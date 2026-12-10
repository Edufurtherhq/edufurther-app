import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelpFooter } from './HelpFooter';

const call = { href: 'https://cal.example/team-call', newTab: true };

describe('HelpFooter', () => {
  it('links to the other two pages, never the one it sits on, then Message the team', () => {
    render(<HelpFooter current="help" contact={call} />);
    const nav = screen.getByRole('navigation', { name: 'More help' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual([
      '/help/requests',
      '/help/whats-new',
      call.href,
    ]);
    expect(within(nav).queryByRole('link', { name: /Help centre/ })).toBeNull();
  });

  it('says the team call opens a new tab', () => {
    render(<HelpFooter current="requests" contact={call} />);
    const message = screen.getByRole('link', { name: 'Message the team (opens in a new tab)' });
    expect(message).toHaveAttribute('target', '_blank');
    expect(message).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: /Help centre/ })).toHaveAttribute('href', '/help');
  });

  it('opens a mailto in the same window and reports the press', async () => {
    const onMessage = vi.fn();
    render(
      <HelpFooter
        current="whatsnew"
        contact={{ href: 'mailto:support@example.org', newTab: false }}
        onMessage={onMessage}
      />,
    );
    const message = screen.getByRole('link', { name: /Message the team/ });
    expect(message).not.toHaveAttribute('target');
    message.addEventListener('click', (e) => e.preventDefault());
    await userEvent.click(message);
    expect(onMessage).toHaveBeenCalledTimes(1);
  });
});
