import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SupportLine } from './SupportLine';

describe('SupportLine', () => {
  it('says the lead and links to the given mail', () => {
    render(
      <SupportLine lead="Having a problem?" linkLabel="Contact support" href="mailto:a@b.c" />,
    );
    expect(screen.getByText(/Having a problem\?/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute(
      'href',
      'mailto:a@b.c',
    );
  });

  it('stacked: the lead, a FollowLink to a new tab, the caption, on a divider', () => {
    const onFollow = vi.fn((e?: { preventDefault: () => void }) => e?.preventDefault());
    const { container } = render(
      <SupportLine
        variant="stacked"
        divider="warning"
        lead="Still not opening?"
        linkLabel="Move to Google Meet ↗"
        follow={{ href: '/sessions/b1/meet', onFollow }}
        caption="Opens Google Meet in a new tab."
      />,
    );
    const link = screen.getByRole('link', { name: 'Move to Google Meet (opens in a new tab)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveTextContent('Move to Google Meet ↗');
    expect(screen.getByText('Opens Google Meet in a new tab.')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('stacked', 'warning');
    link.click();
    link.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(onFollow).toHaveBeenCalledTimes(2);
  });

  it('stacked on the call’s dark ground, in this window, with no divider', () => {
    const { container } = render(
      <SupportLine
        variant="stacked"
        tone="dark"
        linkLabel="Move to Google Meet"
        follow={{ href: '/sessions/b1/meet', sameWindow: true }}
        caption="Opens Google Meet in Safari, where you’re signed in."
      />,
    );
    const link = screen.getByRole('link', { name: 'Move to Google Meet' });
    expect(link).not.toHaveAttribute('target');
    expect(container.firstElementChild).toHaveClass('stacked', 'dark');
    expect(container.firstElementChild).not.toHaveClass('warning');
  });

  it('stacked with no link: just the small print', () => {
    render(<SupportLine variant="stacked" caption="Opens Google Meet in a new tab." />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Opens Google Meet in a new tab.')).toBeInTheDocument();
  });

  it('with no lead, is the link alone', () => {
    const { container } = render(<SupportLine linkLabel="Contact support" href="mailto:a@b.c" />);
    expect(container.querySelector('p')).toHaveTextContent(/^Contact support$/);
  });
});
