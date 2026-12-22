import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ExternalLink,
  followLabel,
  followLinkProps,
  newTabLabel,
  newTabProps,
} from './ExternalLink';

describe('ExternalLink', () => {
  it('opens a new tab and says so in its name', () => {
    render(<ExternalLink href="https://example.org" label="Terms of use" className="x" />);
    const link = screen.getByRole('link', { name: 'Terms of use (opens in a new tab)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveClass('x');
    expect(link).toHaveTextContent('Terms of use');
  });

  it('draws what it is given, the name staying the label', () => {
    render(
      <ExternalLink href="/settings/booking" label="Settings">
        Settings ↗
      </ExternalLink>,
    );
    expect(screen.getByRole('link', { name: 'Settings (opens in a new tab)' })).toHaveTextContent(
      'Settings ↗',
    );
  });

  it('with newTab off, a same-tab link named by its content', () => {
    render(<ExternalLink href="/home" label="Home" newTab={false} />);
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('passes the ref and click handler through: menus move focus and close with them', async () => {
    const ref = createRef<HTMLAnchorElement>();
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    render(<ExternalLink ref={ref} href="https://example.org" label="Help" onClick={onClick} />);
    expect(ref.current).toBe(screen.getByRole('link'));
    await userEvent.click(screen.getByRole('link'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('newTabProps and FollowLink', () => {
  it('a drawn ↗ is not read out', () => {
    expect(newTabProps(newTabLabel('Join session'))['aria-label']).toBe(
      'Join session (opens in a new tab)',
    );
  });

  it('a FollowLink: a new tab, told on a click and on a middle-click only', () => {
    const onFollow = vi.fn();
    render(<a {...followLinkProps({ href: '/sessions/b1/enter', onFollow }, 'Join')}>Join</a>);
    const link = screen.getByRole('link', { name: 'Join (opens in a new tab)' });
    expect(link).toHaveAttribute('target', '_blank');
    link.addEventListener('click', (e) => e.preventDefault());
    link.click();
    link.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    link.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    expect(onFollow).toHaveBeenCalledTimes(2);
  });

  it('in this window: no new tab, and no arrow on its label', () => {
    const way = { href: '/sessions/b1/enter?open=safari', sameWindow: true };
    expect(followLinkProps(way, 'Join')).not.toHaveProperty('target');
    expect(followLabel(way, 'Join')).toBe('Join');
    expect(followLabel({ href: '/x' }, 'Join')).toBe('Join ↗');
  });
});
