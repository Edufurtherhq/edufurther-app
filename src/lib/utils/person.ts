import type { CSSProperties } from 'react';
import { coverFor, type CoverKey } from './cover';

/**
 * One rule for how a person looks wherever a face or initials appear (owner,
 * 2026-10-20): the same initials, the same crop and the same colour for the
 * same person on every screen and for every role.
 */

/** Where the face is in the photo, 0–1 each way (backend `avatar_focus`). */
export type PhotoFocus = { x: number; y: number };

/** avatar_focus → a clamped 0–1 point, or null when absent or malformed. */
export function clampFocus(f: { x: number; y: number } | null | undefined): PhotoFocus | null {
  if (!f || !Number.isFinite(f.x) || !Number.isFinite(f.y)) return null;
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  return { x: clamp(f.x), y: clamp(f.y) };
}

/** The crop as the CSS variables every photo reads (`--avatar-x` / `--avatar-y`). */
export function focusVars(focus: PhotoFocus | null | undefined): CSSProperties {
  if (!focus) return {};
  return {
    '--avatar-x': `${(focus.x * 100).toFixed(1)}%`,
    '--avatar-y': `${(focus.y * 100).toFixed(1)}%`,
  } as CSSProperties;
}

/**
 * Two letters, first and last name ("GE"); with only one name, its first
 * letter; with neither, the fallback's first letter (an email, a display
 * name), else "".
 */
export function personInitials(
  first: string | null | undefined,
  last: string | null | undefined,
  fallback?: string | null,
): string {
  const f = first?.trim() ?? '';
  const l = last?.trim() ?? '';
  const two = `${f[0] ?? ''}${l[0] ?? ''}`.toUpperCase();
  if (two) return two;
  return (fallback?.trim()[0] ?? '').toUpperCase();
}

/**
 * The full name as one string ("Kemi Okafor"): each part trimmed, empty parts
 * dropped, one space between; '' with neither. Every mapper names a person
 * through this, so no screen shows a double or trailing space.
 */
export function fullName(
  first: string | null | undefined,
  last: string | null | undefined,
): string {
  return [first, last]
    .map((p) => p?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
}

/**
 * One full-name string as first and last: the first word, then the rest. The
 * same split as `splitFullName` (lib/utils/name), which saves a typed name;
 * that one also NFC-normalises and drops invisible characters, which only a
 * saved value needs, so a displayed name is split here without changing it.
 */
function splitName(name: string | null | undefined): { first: string; last: string } {
  const [first = '', ...rest] = name?.trim().split(/\s+/) ?? [];
  return { first, last: rest.join(' ') };
}

/**
 * Initials from one full-name string, by the same rule as a saved name
 * ("Chiamaka Ngozi Obi" → "CN", as every avatar shows the saved names).
 */
export function nameInitials(name: string | null | undefined, fallback?: string | null): string {
  const { first, last } = splitName(name);
  return personInitials(first, last, fallback);
}

/** A typed full name shortened as the saved names are ("Kemi Ngozi Okafor" → "Kemi N."). */
export function nameShort(name: string | null | undefined): string {
  const { first, last } = splitName(name);
  return shortName(first, last);
}

/** The first word of a full name ("Kemi Okafor" → "Kemi"); '' for a blank one. */
export function firstNameOf(name: string | null | undefined): string {
  return splitName(name).first;
}

/**
 * The person's colour: their chosen cover, else the one derived from their id
 * (the same hash and order as the profile cover). Initials sit on its deep tone.
 */
export function personCover(id: string, chosen?: CoverKey | null): CoverKey {
  return chosen ?? coverFor(id);
}

/**
 * First name and last initial ("Chiamaka O."), as an admin list names a
 * mentee; just the first name without a last one; '' with no first name.
 */
export function shortName(first: string | null | undefined, last: string | null | undefined) {
  const f = first?.trim() ?? '';
  const l = last?.trim() ?? '';
  if (!f) return '';
  return l ? `${f} ${l[0]!.toUpperCase()}.` : f;
}
