'use client';

import { FloatingHelp } from '@/components/organisms/FloatingHelp/FloatingHelp';
import type { AccountMenuLeaf } from '@/components/molecules/AccountMenu/AccountMenu';
import { teamContact } from '@/lib/config/help';
import { MATCH_CALL_URL, helpOpened, helpPage, isMenteeSide, teamCallUrl } from './useAppShell';
import type { Viewer } from '@/types/mentor';

type Member = Extract<Viewer, { kind: 'member' }>;

/**
 * Where the corner Help button shows, by the route's first segment: the
 * screens with nothing of their own in that corner. Not on Help itself (the
 * design), Explore and mentee Home (their own FloatingHelp nudge), a mentor's
 * profile (the phone Book pill), Messages (the composer), admin and the
 * mentor application.
 */
const CORNER_SEGMENTS = new Set([
  'dashboard',
  'bookings',
  'calendar',
  'session-types',
  'integrations',
  'settings',
]);

export function helpCornerOn(pathname: string): boolean {
  return CORNER_SEGMENTS.has(pathname.split('/')[1] ?? '');
}

/**
 * FloatingHelp's menu (FloatingHelp.dc.html `menuItems`), in the design's
 * order: Search help, Message the team, Request a feature, then Talk to our
 * team for mentees. "Message the team" goes where teamContact says. For a
 * mentee that is the team call, which "Talk to our team" already is, so
 * the menu lists that destination once.
 */
export function helpCornerItems(member: Member | null): AccountMenuLeaf[] {
  const mentee = isMenteeSide(member);
  const contact = teamContact(mentee ? 'mentee' : 'mentor');
  const requests = helpPage('requests');
  return [
    {
      key: 'search',
      label: 'Search help',
      icon: 'search',
      href: helpPage('help').href,
      onPick: helpOpened(member, 'search'),
    },
    ...(contact.kind === 'email'
      ? [
          {
            key: 'message',
            label: 'Message the team',
            icon: 'chat' as const,
            href: contact.href,
            external: true,
            sameTab: true,
            onPick: helpOpened(member, 'message'),
          },
        ]
      : []),
    {
      key: 'request',
      label: 'Request a feature',
      icon: requests.icon,
      href: requests.href,
      onPick: helpOpened(member, 'requests'),
    },
    ...(MATCH_CALL_URL && mentee
      ? [
          {
            key: 'call',
            label: 'Talk to our team',
            icon: 'support_agent' as const,
            href: teamCallUrl(member),
            external: true,
            onPick: helpOpened(member, 'call'),
          },
        ]
      : []),
  ];
}

/** The corner Help button, for members, on the screens in `CORNER_SEGMENTS`. */
export function HelpCorner({ member, pathname }: { member: Member | null; pathname: string }) {
  return <FloatingHelp show={!!member && helpCornerOn(pathname)} menu={helpCornerItems(member)} />;
}
