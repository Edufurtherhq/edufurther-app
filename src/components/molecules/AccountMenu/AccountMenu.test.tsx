import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountMenu, type AccountMenuItem } from './AccountMenu';

const setup = () => {
  const onLogout = vi.fn();
  render(
    <AccountMenu
      avatar={{ initials: 'E', cover: 'lilac' }}
      items={[
        { key: 'profile', label: 'View profile', icon: 'account_box', href: '/mentors/u1' },
        {
          key: 'matches',
          label: 'Talk to our team',
          icon: 'support_agent',
          href: 'https://x.test',
          external: true,
        },
        { key: 'logout', label: 'Logout', icon: 'logout', danger: true, onSelect: onLogout },
      ]}
    />,
  );
  return { onLogout, button: screen.getByRole('button', { name: 'Account menu' }) };
};

describe('AccountMenu', () => {
  it('opens with focus on the first item; arrows wrap; Escape returns focus', async () => {
    const { button } = setup();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(items[2]).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(items[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('Logout runs and closes; the external link opens in a new tab', async () => {
    const { button, onLogout } = setup();
    await userEvent.click(button);
    expect(
      screen.getByRole('menuitem', { name: 'Talk to our team (opens in a new tab)' }),
    ).toHaveAttribute('target', '_blank');
    await userEvent.click(screen.getByRole('menuitem', { name: /Logout/ }));
    expect(onLogout).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('an in-app link opens in the same tab, first in the menu, and closes it (review of #61)', async () => {
    const { button } = setup();
    await userEvent.click(button);
    const profile = screen.getByRole('menuitem', { name: /View profile/ });
    expect(profile).toHaveFocus();
    expect(profile).toHaveAttribute('href', '/mentors/u1');
    expect(profile).not.toHaveAttribute('target');
    await userEvent.click(profile);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  describe('a group (Help): the submenu', () => {
    const items: AccountMenuItem[] = [
      { key: 'profile', label: 'View profile', icon: 'account_box', href: '/mentors/u1' },
      {
        key: 'help',
        label: 'Help',
        icon: 'help',
        dot: true,
        children: [
          { key: 'helpcentre', label: 'Help centre', icon: 'menu_book', href: '/help' },
          {
            key: 'requests',
            label: 'Feature requests',
            icon: 'how_to_vote',
            href: '/help/requests',
          },
          {
            key: 'whatsnew',
            label: 'What’s new',
            icon: 'campaign',
            href: '/help/whats-new',
            dot: true,
          },
        ],
      },
      { key: 'logout', label: 'Logout', icon: 'logout', danger: true, onSelect: vi.fn() },
    ];
    const open = async () => {
      render(<AccountMenu avatar={{ initials: 'E', cover: 'lilac' }} items={items} />);
      await userEvent.click(screen.getByRole('button', { name: 'Account menu, new update' }));
      return screen.getByRole('menuitem', { name: 'Help, new update' });
    };

    it('the dot shows on the avatar too, so it is seen with the menu shut (owner 2026-12-11)', () => {
      const { rerender } = render(
        <AccountMenu avatar={{ initials: 'E', cover: 'lilac' }} items={items} />,
      );
      expect(screen.getByRole('button', { name: 'Account menu, new update' })).toBeInTheDocument();
      rerender(
        <AccountMenu
          avatar={{ initials: 'E', cover: 'lilac' }}
          items={items.map((i) => ({ ...i, dot: false }))}
        />,
      );
      expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument();
    });

    it('Right arrow opens it on its first item; Left arrow closes it back to Help, the menu stays', async () => {
      const help = await open();
      expect(help).toHaveAttribute('aria-haspopup', 'menu');
      await userEvent.keyboard('{ArrowDown}');
      expect(help).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      expect(help).toHaveAttribute('aria-expanded', 'true');
      const sub = screen.getByRole('menu', { name: 'Help' });
      expect(help).toHaveAttribute('aria-controls', sub.id);
      expect(screen.getByRole('menuitem', { name: 'Help centre' })).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(screen.getByRole('menuitem', { name: 'What’s new, new update' })).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(screen.queryByRole('menu', { name: 'Help' })).not.toBeInTheDocument();
      expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
      expect(help).toHaveFocus();
    });

    it('Enter opens it; Escape closes only the submenu, a second Escape the menu', async () => {
      const help = await open();
      help.focus();
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('menuitem', { name: 'Help centre' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(help).toHaveFocus();
      expect(screen.getByRole('menu', { name: 'Account' })).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Account menu, new update' })).toHaveFocus();
    });

    it('a click toggles it; picking a page closes everything', async () => {
      const help = await open();
      await userEvent.click(help);
      const page = screen.getByRole('menuitem', { name: 'Feature requests' });
      expect(page).toHaveAttribute('href', '/help/requests');
      await userEvent.click(page);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('hover opens it after 150 ms and leaving closes it after 300 ms', async () => {
      const help = await open();
      vi.useFakeTimers();
      try {
        fireEvent.mouseEnter(help);
        act(() => vi.advanceTimersByTime(140));
        expect(screen.queryByRole('menu', { name: 'Help' })).not.toBeInTheDocument();
        act(() => vi.advanceTimersByTime(20));
        const sub = screen.getByRole('menu', { name: 'Help' });
        // Moving onto the submenu keeps it open.
        fireEvent.mouseLeave(help);
        fireEvent.mouseEnter(sub);
        act(() => vi.advanceTimersByTime(400));
        expect(screen.getByRole('menu', { name: 'Help' })).toBeInTheDocument();
        fireEvent.mouseLeave(sub);
        act(() => vi.advanceTimersByTime(290));
        expect(screen.getByRole('menu', { name: 'Help' })).toBeInTheDocument();
        act(() => vi.advanceTimersByTime(20));
        expect(screen.queryByRole('menu', { name: 'Help' })).not.toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it('shows the photo when there is one, else the initial on the cover’s deep tone', () => {
    const { rerender } = render(
      <AccountMenu
        avatar={{ initials: 'E', cover: 'mint', src: '/p.webp', focus: { x: 0.5, y: 0.2 } }}
        items={[]}
      />,
    );
    const button = screen.getByRole('button', { name: 'Account menu' });
    const img = button.querySelector('img')!;
    expect(img).toHaveAttribute('src', '/p.webp');
    expect(img).toHaveAttribute('alt', '');
    expect(img.parentElement!.style.getPropertyValue('--avatar-y')).toBe('20.0%');
    rerender(<AccountMenu avatar={{ initials: 'E', cover: 'mint' }} items={[]} />);
    expect(button.querySelector('img')).toBeNull();
    expect(button).toHaveTextContent('E');
    expect(button.firstElementChild!.getAttribute('style')).toContain('var(--cover-mint-ink)');
  });
});
