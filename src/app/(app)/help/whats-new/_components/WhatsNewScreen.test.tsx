import { render, screen, within } from '@testing-library/react';
import type { WhatsNew } from '@/types/help';
import { WHATS_NEW } from './whatsNewFixtures';

const h = vi.hoisted(() => ({
  viewer: { kind: 'loading', signedIn: true } as Record<string, unknown>,
  data: null as WhatsNew | null,
  error: null as { kind: string } | null,
  roles: [] as (string | null)[],
  retry: vi.fn(),
  markSeen: vi.fn(),
  track: vi.fn(),
  from: null as string | null,
}));

vi.mock('@/lib/api/data/viewer', () => ({ useViewer: () => h.viewer }));
vi.mock('@/app/_shell/useAppShell', () => ({
  teamCallUrl: () => 'https://cal.example/team',
  useAppShell: () => ({ viewer: h.viewer, member: h.viewer.kind === 'member' ? h.viewer : null }),
}));
vi.mock('@/lib/api/data/help', () => ({
  useWhatsNew: (role: string | null) => {
    h.roles.push(role);
    return role
      ? { data: h.data, error: h.error, isLoading: !h.data && !h.error, retry: h.retry }
      : { data: null, error: null, isLoading: false, retry: h.retry };
  },
}));
vi.mock('@/lib/api/data/seenItems', () => ({
  useMarkSeen: () => h.markSeen,
  useSeenHere: () => new Set<string>(),
}));
vi.mock('@/lib/analytics/track', () => ({ track: h.track }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(h.from ? { from: h.from } : {}),
}));

const { WhatsNewScreen } = await import('./WhatsNewScreen');

/** The last visit marked Dec 1: Dec 3 is new, the rest isn't. */
const SEEN_DEC_1 = `help-updates:${Date.parse('2026-12-01T10:00:00Z') / 1000}`;
const member = (isMentor: boolean, seenItems: string[] = [SEEN_DEC_1]) => ({
  kind: 'member',
  id: 'u-1',
  fullName: 'Ada Okeke',
  email: 'ada@example.org',
  isMentor,
  seenItems,
  timeZone: 'UTC',
});

beforeEach(() => {
  h.viewer = { kind: 'loading', signedIn: true };
  h.data = WHATS_NEW;
  h.error = null;
  h.roles = [];
  h.from = null;
  h.retry.mockReset();
  h.markSeen.mockReset();
  h.track.mockReset();
});

describe('WhatsNewScreen', () => {
  it('waits for the viewer: no role asked, no list, nothing marked or tracked', () => {
    render(<WhatsNewScreen />);
    expect(h.roles.every((r) => r === null)).toBe(true);
    expect(screen.getByRole('status', { name: 'Loading updates' })).toBeInTheDocument();
    expect(h.markSeen).not.toHaveBeenCalled();
    expect(h.track).not.toHaveBeenCalled();
  });

  it('a guest is asked to log in, back to this page; nothing is fetched', () => {
    h.viewer = { kind: 'guest' };
    render(<WhatsNewScreen />);
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      `/login?next=${encodeURIComponent('/help/whats-new')}`,
    );
    expect(h.roles.every((r) => r === null)).toBe(true);
  });

  it('asks for the viewer’s role', () => {
    h.viewer = member(true);
    render(<WhatsNewScreen />);
    expect(h.roles).toContain('mentor');
    expect(h.roles).not.toContain('mentee');
  });

  it('new since the last visit says "New for you"; the visit is marked once; viewed is tracked once', () => {
    h.viewer = member(false);
    h.from = 'menu';
    const { rerender } = render(<WhatsNewScreen />);
    const rows = within(screen.getByRole('region', { name: 'Latest updates' })).getAllByRole(
      'listitem',
    );
    expect(rows.map((r) => !!within(r).queryByText('New for you'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
    expect(h.markSeen).toHaveBeenCalledTimes(1);
    expect(h.markSeen).toHaveBeenCalledWith(
      `help-updates:${Date.parse('2026-12-03T09:00:00Z') / 1000}`,
    );
    rerender(<WhatsNewScreen />);
    expect(h.markSeen).toHaveBeenCalledTimes(1);
    expect(h.track).toHaveBeenCalledTimes(1);
    expect(h.track).toHaveBeenCalledWith('whats_new_viewed', {
      entry_point: 'menu',
      role: 'mentee',
      new_count: 1,
    });
  });

  it('the tint stays while they read, though the seen list now has the mark', () => {
    h.viewer = member(false);
    const { rerender } = render(<WhatsNewScreen />);
    h.viewer = member(false, [SEEN_DEC_1, h.markSeen.mock.calls[0]![0] as string]);
    rerender(<WhatsNewScreen />);
    expect(screen.getAllByText('New for you')).toHaveLength(1);
  });

  it('nothing newer than the mark: nothing written', () => {
    h.viewer = member(false, [`help-updates:${Date.parse('2026-12-03T09:00:00Z') / 1000}`]);
    render(<WhatsNewScreen />);
    expect(screen.queryByText('New for you')).toBeNull();
    expect(h.markSeen).not.toHaveBeenCalled();
  });

  it('an unknown ?from= is counted as direct', () => {
    h.viewer = member(true);
    h.from = 'https://evil.example';
    render(<WhatsNewScreen />);
    expect(h.track).toHaveBeenCalledWith(
      'whats_new_viewed',
      expect.objectContaining({ entry_point: 'direct', role: 'mentor' }),
    );
  });

  it('failed: the error state with Try again; nothing marked or tracked', () => {
    h.viewer = member(false);
    h.data = null;
    h.error = { kind: 'server' };
    render(<WhatsNewScreen />);
    expect(screen.getByRole('heading', { name: 'We couldn’t load updates' })).toBeInTheDocument();
    screen.getByRole('button', { name: 'Try again' }).click();
    expect(h.retry).toHaveBeenCalled();
    expect(h.markSeen).not.toHaveBeenCalled();
    expect(h.track).not.toHaveBeenCalled();
  });

  it('the footer links to the other two Help pages and a person, never this page', async () => {
    h.viewer = member(false);
    render(<WhatsNewScreen />);
    const footer = screen.getByRole('navigation', { name: 'More help' });
    expect(within(footer).getByRole('link', { name: /Help centre/ })).toHaveAttribute(
      'href',
      '/help',
    );
    expect(within(footer).getByRole('link', { name: /Feature requests/ })).toHaveAttribute(
      'href',
      '/help/requests',
    );
    expect(within(footer).queryByRole('link', { name: /What’s new/ })).toBeNull();
    within(footer)
      .getByRole('link', { name: /Message the team/ })
      .click();
    expect(h.track).toHaveBeenCalledWith('help_contact_from_help', { where: 'footer' });
  });

  it.each([true, false])('Message the team emails support (mentor: %s)', (isMentor) => {
    h.viewer = member(isMentor);
    render(<WhatsNewScreen />);
    const link = within(screen.getByRole('navigation', { name: 'More help' })).getByRole('link', {
      name: /Message the team/,
    });
    expect(link.getAttribute('href')).toMatch(/^mailto:/);
  });
});
