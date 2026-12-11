import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WhatsNewView } from './WhatsNewView';
import { WHATS_NEW } from './whatsNewFixtures';

const FOOTER = <nav aria-label="More help">footer</nav>;
const NONE: ReadonlySet<string> = new Set();

function view(props: Partial<Parameters<typeof WhatsNewView>[0]> = {}) {
  const onRetry = vi.fn();
  render(
    <WhatsNewView
      status="ready"
      data={WHATS_NEW}
      newForYou={NONE}
      timeZone="UTC"
      onRetry={onRetry}
      requestsHref="/help/requests"
      footer={FOOTER}
      {...props}
    />,
  );
  return { onRetry };
}

describe('WhatsNewView', () => {
  it('content: Latest updates first, newest first, then Coming next with its lanes', () => {
    view({ newForYou: new Set(['u1']) });
    expect(screen.getByRole('heading', { level: 1, name: 'What’s new' })).toBeInTheDocument();
    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(h2s).toEqual(['Latest updates', 'Coming next']);

    const latest = screen.getByRole('region', { name: 'Latest updates' });
    const rows = within(latest).getAllByRole('listitem');
    expect(rows).toHaveLength(4);
    expect(within(rows[0]!).getByText('Dec 3')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('New for you')).toBeInTheDocument();
    expect(within(rows[1]!).queryByText('New for you')).toBeNull();
    expect(within(rows[1]!).getByText('Improved')).toHaveClass('success');
    expect(within(rows[3]!).getByText('Fixed')).toHaveClass('pending');

    const coming = screen.getByRole('region', { name: 'Coming next' });
    expect(
      within(coming)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['In progress', 'Planned', 'Shipped recently']);
    expect(within(coming).getByRole('link', { name: 'See feature requests' })).toHaveAttribute(
      'href',
      '/help/requests',
    );
    expect(screen.getByRole('navigation', { name: 'More help' })).toBeInTheDocument();
  });

  it('dates read in the viewer’s zone', () => {
    view({
      data: { ...WHATS_NEW, updates: [{ ...WHATS_NEW.updates[0]!, date: '2026-12-03T23:30:00Z' }] },
      timeZone: 'Africa/Lagos',
    });
    expect(screen.getByText('Dec 4')).toBeInTheDocument();
  });

  it('loading: a busy skeleton, no content, no footer', () => {
    view({ status: 'loading', data: undefined });
    expect(screen.getByRole('status', { name: 'Loading updates' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('error: says so, Try again retries, and the footer stays for Message the team', async () => {
    const { onRetry } = view({ status: 'error', data: undefined });
    expect(screen.getByRole('heading', { name: 'We couldn’t load updates' })).toBeInTheDocument();
    expect(screen.getByText(/You can still message the team below/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('navigation', { name: 'More help' })).toBeInTheDocument();
    expect(screen.queryByText('Nothing new yet')).toBeNull();
  });

  it('empty: no updates and no lane with items is "Nothing new yet"', () => {
    view({
      data: { updates: [], lanes: WHATS_NEW.lanes.map((l) => ({ ...l, items: [] })) },
    });
    expect(screen.getByRole('heading', { name: 'Nothing new yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region')).toBeNull();
    expect(screen.getByRole('navigation', { name: 'More help' })).toBeInTheDocument();
  });

  it('a lane with nothing in it is left out; no updates leaves only Coming next', () => {
    view({
      data: {
        updates: [],
        lanes: WHATS_NEW.lanes.map((l) => (l.id === 'planned' ? { ...l, items: [] } : l)),
      },
    });
    expect(screen.queryByRole('region', { name: 'Latest updates' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Planned' })).toBeNull();
    expect(screen.getByRole('region', { name: 'In progress' })).toBeInTheDocument();
  });
});
