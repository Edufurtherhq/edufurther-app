'use client';

import { HELP_GATE, memberGate } from '@/app/_shell/MentorGate';
import { teamCallUrl, useAppShell } from '@/app/_shell/useAppShell';
import { track } from '@/lib/analytics/track';
import type { HelpContactPlace } from '@/lib/analytics/events';
import { viewerRole } from '@/lib/utils/access';
import { helpContact } from './helpModel';

/**
 * What both Help pages share: the member gate, the viewer's role (null while
 * /me loads: no role's help is fetched or shown before it is known), and
 * where "Message the team" goes for them.
 */
export function useHelpPage(returnTo: string) {
  const { viewer, member } = useAppShell();
  const gate = memberGate(viewer, returnTo, HELP_GATE);
  const role = member ? viewerRole(member) : null;
  const contact = helpContact(role ?? 'mentee', teamCallUrl(member));
  const messaged = (where: HelpContactPlace) => track('help_contact_from_help', { where });
  return { gate, role, contact, messaged };
}
