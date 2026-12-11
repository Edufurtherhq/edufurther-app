import type { HelpContact } from '@/lib/copy/help';
import { TEAM_EMAIL_BODY, TEAM_EMAIL_SUBJECT, teamContact } from '@/lib/config/help';
import { supportMailto } from '@/lib/utils/mailto';
import type { HelpRole } from '@/types/help';

/**
 * Where "Message the team" goes (teamContact decides by role). The team call
 * opens in a new tab, as the account menu's "Talk to our team"; with no call
 * link configured, a mentee gets the support email too.
 */
export function helpContact(role: HelpRole, callUrl: string): HelpContact {
  const c = teamContact(role);
  if (c.kind === 'email') return { href: c.href, newTab: false };
  if (callUrl) return { href: callUrl, newTab: true };
  return { href: supportMailto(TEAM_EMAIL_SUBJECT, TEAM_EMAIL_BODY), newTab: false };
}
