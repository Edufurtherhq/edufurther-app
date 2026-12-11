import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Viewer } from '@/types/mentor';

vi.mock('@/lib/analytics/track', () => ({ track: vi.fn() }));

type Member = Extract<Viewer, { kind: 'member' }>;
const member = (over: Partial<Member> = {}): Member => ({
  kind: 'member',
  id: 'u1',
  firstName: 'Ada',
  initials: 'A',
  isMentee: true,
  isApprovedMentor: false,
  isMentor: false,
  completedSessions: 0,
  credits: null,
  ...over,
});

const load = async () => {
  vi.stubEnv('NEXT_PUBLIC_MATCH_CALL_URL', 'https://cal.example/match');
  vi.resetModules();
  return import('./HelpCorner');
};

describe('HelpCorner (FloatingHelp menu, both roles)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('mentees: Search help, Request a feature, then Talk to our team', async () => {
    const { helpCornerItems } = await load();
    expect(helpCornerItems(member()).map((i) => [i.label, i.href])).toEqual([
      ['Search help', '/help'],
      ['Request a feature', '/help/requests'],
      ['Talk to our team', 'https://cal.example/match'],
    ]);
  });

  it('mentors: Message the team emails support in this tab (teamContact); no call', async () => {
    const { helpCornerItems } = await load();
    const items = helpCornerItems(member({ isMentor: true, isMentee: false }));
    expect(items.map((i) => i.label)).toEqual([
      'Search help',
      'Message the team',
      'Request a feature',
    ]);
    expect(items[1]).toMatchObject({ external: true, sameTab: true });
    expect(items[1]!.href).toMatch(/^mailto:/);
  });

  it('mentees: Message the team would be the call again, so the call is listed once', async () => {
    const { helpCornerItems } = await load();
    expect(helpCornerItems(member()).map((i) => i.label)).not.toContain('Message the team');
  });

  it('a pick records help_opened: where from, what, and the role', async () => {
    const { HelpCorner } = await load();
    const { track } = await import('@/lib/analytics/track');
    render(<HelpCorner member={member()} pathname="/bookings" />);
    await userEvent.click(screen.getByRole('button', { name: 'Help' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Request a feature' }));
    expect(track).toHaveBeenCalledWith('help_opened', {
      from: 'corner',
      to: 'requests',
      role: 'mentee',
    });
  });

  it('shows on the screens with a free corner only: not Help, Explore, mentee Home, a profile, Messages', async () => {
    const { helpCornerOn } = await load();
    for (const p of [
      '/dashboard',
      '/bookings',
      '/calendar',
      '/session-types',
      '/integrations',
      '/settings',
    ])
      expect(helpCornerOn(p)).toBe(true);
    for (const p of [
      '/help',
      '/help/requests',
      '/explore',
      '/home',
      '/mentors/ada',
      '/messages',
      '/admin/mentors',
    ])
      expect(helpCornerOn(p)).toBe(false);
  });

  it('renders the button for a member on a corner screen, nothing without a member', async () => {
    const { HelpCorner } = await load();
    const { rerender } = render(<HelpCorner member={member()} pathname="/bookings" />);
    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
    rerender(<HelpCorner member={null} pathname="/bookings" />);
    expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
  });
});
