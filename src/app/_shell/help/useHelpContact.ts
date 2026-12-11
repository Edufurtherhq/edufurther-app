'use client';

import { teamCallUrl, useAppShell } from '@/app/_shell/useAppShell';
import { track } from '@/lib/analytics/track';
import type { HelpContactPlace } from '@/lib/analytics/events';
import { viewerRole } from '@/lib/utils/access';
import { helpContact } from './helpContact';

/**
 * The viewer's Help role (null while /me loads: no role's help is fetched or
 * shown before it is known) and where "Message the team" goes for them, for
 * the Help pages and the "How this works" panel alike.
 */
export function useHelpContact() {
  const { viewer, member } = useAppShell();
  const role = member ? viewerRole(member) : null;
  const contact = helpContact(role ?? 'mentee', teamCallUrl(member));
  const messaged = (where: HelpContactPlace) => track('help_contact_from_help', { where });
  return { viewer, member, role, contact, messaged };
}
