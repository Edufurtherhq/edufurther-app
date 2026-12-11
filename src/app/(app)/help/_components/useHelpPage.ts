'use client';

import { HELP_GATE, memberGate, type MemberGateCopy } from '@/app/_shell/MentorGate';
import { teamCallUrl, useAppShell } from '@/app/_shell/useAppShell';
import { track } from '@/lib/analytics/track';
import type { HelpContactPlace } from '@/lib/analytics/events';
import { viewerRole } from '@/lib/utils/access';
import { helpContact } from './helpModel';

/**
 * What both Help pages share: the member gate, the viewer's role (null while
 * /me loads: no role's help is fetched or shown before it is known), and
 * where "Message the team" goes for them. `gateCopy` is the page's own guest
 * gate (What's new has its own).
 */
export function useHelpPage(returnTo: string, gateCopy: MemberGateCopy = HELP_GATE) {
  const { viewer, member } = useAppShell();
  const gate = memberGate(viewer, returnTo, gateCopy);
  const role = member ? viewerRole(member) : null;
  const contact = helpContact(role ?? 'mentee', teamCallUrl(member));
  const messaged = (where: HelpContactPlace) => track('help_contact_from_help', { where });
  return { viewer, gate, role, contact, messaged };
}
