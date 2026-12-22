import { supportEmail } from '@/lib/config/support';
import { firstNameOf } from './person';

/** A mail to support, with the subject and body prefilled when given. */
export function supportMailto(subject?: string, body?: string): string {
  const q = [
    subject && `subject=${encodeURIComponent(subject)}`,
    body && `body=${encodeURIComponent(body)}`,
  ].filter(Boolean);
  return `mailto:${supportEmail()}${q.length ? `?${q.join('&')}` : ''}`;
}

export type SupportPerson = { name: string; firstName: string; email: string; mentor: boolean };

/**
 * Every prefilled mail to support, in one shape: the greeting, the request's
 * own lines, the details support needs, and the sign-off with the sender's
 * first name when there is one to sign with. CRLF line breaks (RFC 6068).
 */
export function supportMailBody(
  intro: readonly string[],
  fields: readonly string[] = [],
  p?: Pick<SupportPerson, 'firstName'>,
): string {
  return [
    'Hi EduFurther team,',
    '',
    ...intro,
    '',
    ...(fields.length ? [...fields, ''] : []),
    'Thanks,',
    ...(p ? [p.firstName] : []),
  ].join('\r\n');
}

/** "Mentor" or "Mentee", as a support mail's Role line says it. */
export const roleWord = (mentor: boolean) => (mentor ? 'Mentor' : 'Mentee');

/**
 * A request to support from a signed-in person, subject and body prefilled in
 * the request's own words (Settings' email change). Falls back to the email when there's no name.
 */
export function supportHref(
  p: { name: string; email: string; mentor: boolean },
  request: { subject: (name: string) => string; body: (p: SupportPerson) => string },
): string {
  const name = p.name.trim() || p.email;
  const firstName = firstNameOf(name) || name;
  return supportMailto(
    request.subject(name),
    request.body({ name, firstName, email: p.email, mentor: p.mentor }),
  );
}

/**
 * A mail to one person. The local part is encoded, so an address that
 * carries `?` or `&` can't add a subject, body or recipients of its own.
 */
export function mailtoHref(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return `mailto:${encodeURIComponent(email)}`;
  return `mailto:${encodeURIComponent(email.slice(0, at))}@${encodeURIComponent(email.slice(at + 1))}`;
}
