import type { HelpRole } from '@/types/help';
import { supportMailto } from '@/lib/utils/mailto';

/**
 * Help, Feature requests and What's new ship behind one flag: on in
 * development and preview, off in production until the owner approves the
 * content (owner, 2026-12-10). Next inlines it at build: a redeploy to change.
 */
export function helpEnabled(): boolean {
  return process.env.NEXT_PUBLIC_HELP_ENABLED === 'true';
}

/** Help search: what a member may type (the hook and the route share it). */
export const HELP_SEARCH_MIN = 2;
export const HELP_SEARCH_MAX = 100;

export const TEAM_EMAIL_SUBJECT = 'Help with EduFurther';

export const TEAM_EMAIL_BODY = [
  'Hi EduFurther team,',
  '',
  'What I was trying to do:',
  '',
  '',
  'What happened:',
  '',
  '',
  'Thanks,',
].join('\n');

/** How "Message the team" reaches us, for this role. */
export type TeamContact = { kind: 'call' } | { kind: 'email'; href: string };

/**
 * The one place that decides how a member reaches the team from Help, so it
 * switches to support chat (PRD 33) in one change. Until then: mentees book
 * the free call with the team (TeamCallModal), mentors email support
 * (NEXT_PUBLIC_SUPPORT_EMAIL, else support@edufurther.org) with the subject
 * and a short template already written.
 */
export function teamContact(role: HelpRole): TeamContact {
  if (role === 'mentee') return { kind: 'call' };
  return { kind: 'email', href: supportMailto(TEAM_EMAIL_SUBJECT, TEAM_EMAIL_BODY) };
}
