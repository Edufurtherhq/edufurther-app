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

/** How "Message the team" reaches us. */
export type TeamContact = { kind: 'email'; href: string };

/**
 * The one place that decides how a member reaches the team from Help, so it
 * switches to support chat (PRD 33) in one change. Until then every member,
 * mentor or mentee, emails support (NEXT_PUBLIC_SUPPORT_EMAIL, else
 * support@edufurther.org) with the subject and a short template already
 * written (owner, 2026-12-11). Mentees' free team call stays its own option,
 * "Talk to our team".
 */
export function teamContact(): TeamContact {
  return { kind: 'email', href: supportMailto(TEAM_EMAIL_SUBJECT, TEAM_EMAIL_BODY) };
}

/**
 * "Request a feature": what kind of request it is, and the part of the app it
 * is about (owner, 2026-12-11). The form offers these and the create route
 * refuses anything else. Areas follow each role's own nav; "App" means no
 * one part in particular.
 */
export const REQUEST_TYPES = ['Bug', 'Improvement', 'New feature', 'Other'] as const;
export type RequestType = (typeof REQUEST_TYPES)[number];
export const DEFAULT_REQUEST_TYPE: RequestType = 'New feature';

export const REQUEST_AREAS = [
  'App',
  'Home',
  'Explore',
  'Bookings',
  'Sessions',
  'Calendar',
  'Session types',
  'Integrations',
  'Messages',
  'Profile',
  'Credits',
  'Settings',
] as const;
export type RequestArea = (typeof REQUEST_AREAS)[number];
export const DEFAULT_REQUEST_AREA: RequestArea = 'App';

export const REQUEST_AREAS_FOR: Readonly<Record<HelpRole, readonly RequestArea[]>> = {
  mentee: [
    'App',
    'Home',
    'Explore',
    'Bookings',
    'Sessions',
    'Messages',
    'Profile',
    'Credits',
    'Settings',
  ],
  mentor: [
    'App',
    'Home',
    'Bookings',
    'Sessions',
    'Calendar',
    'Session types',
    'Integrations',
    'Messages',
    'Profile',
    'Settings',
  ],
};

/** A type and area this role may send, or null (the create route's check). */
export function requestChoice(
  role: HelpRole,
  type: unknown,
  area: unknown,
): { type: RequestType; area: RequestArea } | null {
  const t = REQUEST_TYPES.find((x) => x === type);
  const a = REQUEST_AREAS_FOR[role].find((x) => x === area);
  return t && a ? { type: t, area: a } : null;
}
