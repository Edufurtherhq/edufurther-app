import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FloatingHelp } from './FloatingHelp';

const base = {
  title: 'Not sure which mentor to choose?',
  label: 'Talk to us',
  sheetLabel: 'Book a free call',
  body: 'Book a free 15-min call with our team.',
  onAction: () => {},
};

describe('FloatingHelp', () => {
  it('renders nothing when not shown', () => {
    render(<FloatingHelp {...base} show={false} />);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('shows the pill with the title and action, and fires onAction', async () => {
    const onAction = vi.fn();
    render(<FloatingHelp {...base} show onAction={onAction} />);
    expect(screen.getByRole('complementary', { name: base.title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Talk to us' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('collapses to an icon when dismissed (focus follows), then reopens', async () => {
    render(<FloatingHelp {...base} show />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    // The full pill is gone; a mini button offers to show it again — and focus
    // moves to it, not to <body>.
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    const mini = screen.getByRole('button', { name: /Show/ });
    expect(mini).toHaveFocus();
    await userEvent.click(mini);
    expect(screen.getByRole('complementary', { name: base.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Talk to us' })).toHaveFocus();
  });

  it('on mobile the icon opens a disclosure sheet, and its action fires', async () => {
    const onAction = vi.fn();
    render(<FloatingHelp {...base} show mobile onAction={onAction} />);
    // On mobile the full pill shows at rest; dismiss to the icon.
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    const mini = screen.getByRole('button', { name: base.title });
    expect(mini).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(mini);
    expect(mini).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(base.body)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Book a free call' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('Escape closes the sheet', async () => {
    render(<FloatingHelp {...base} show mobile />);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await userEvent.click(screen.getByRole('button', { name: base.title }));
    expect(screen.getByText(base.body)).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText(base.body)).not.toBeInTheDocument();
  });
});

describe('FloatingHelp menu (the corner Help button)', () => {
  const menu = [
    { key: 'search', label: 'Search help', icon: 'search' as const, href: '/help' },
    {
      key: 'request',
      label: 'Request a feature',
      icon: 'how_to_vote' as const,
      href: '/help/requests',
    },
    {
      key: 'call',
      label: 'Talk to our team',
      icon: 'support_agent' as const,
      href: 'https://cal.example/x',
      external: true,
    },
  ];

  it('is a Help button that opens its menu on its first item; arrows move; Escape gives focus back', async () => {
    render(<FloatingHelp show menu={menu} />);
    const button = screen.getByRole('button', { name: 'Help' });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('data-help-corner');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('menu', { name: 'Help' });
    expect(button).toHaveAttribute('aria-controls', list.id);
    expect(screen.getByRole('menuitem', { name: 'Search help' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Request a feature' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(
      screen.getByRole('menuitem', { name: 'Talk to our team (opens in a new tab)' }),
    ).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('Request a feature goes to Feature requests and closes the menu', async () => {
    render(<FloatingHelp show menu={menu} />);
    await userEvent.click(screen.getByRole('button', { name: 'Help' }));
    const request = screen.getByRole('menuitem', { name: 'Request a feature' });
    expect(request).toHaveAttribute('href', '/help/requests');
    await userEvent.click(request);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('renders nothing when not shown', () => {
    render(<FloatingHelp show={false} menu={menu} />);
    expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
  });
});
