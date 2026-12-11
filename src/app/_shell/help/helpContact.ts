import type { HelpContact } from '@/lib/copy/help';
import { teamContact } from '@/lib/config/help';

/**
 * Where "Message the team" goes (teamContact decides): the support email, in
 * the mail app, for every member until support chat ships.
 */
export function helpContact(): HelpContact {
  return { href: teamContact().href, newTab: false };
}
