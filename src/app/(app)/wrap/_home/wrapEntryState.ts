import type { WrapEdition } from '@/lib/api/data/wraps';

/** The slim bar stays this many days after the letter is sealed, then goes (PRD 32). */
export const SLIM_BAR_DAYS_AFTER_SEAL = 14;
const DAY_MS = 86_400_000;

/** What Mentor Home shows for a letter edition. */
export type WrapEntryState = 'banner' | 'slim' | 'none';

/**
 * The full banner until "Remind me later" or the seal; then the slim bar,
 * until SLIM_BAR_DAYS_AFTER_SEAL days after sealing. Nothing for an edition
 * with no letter for this mentor or with the entry banner switched off. A
 * sealed letter with no seal date keeps the slim bar: there's no day to count from.
 */
export function wrapEntryState(edition: WrapEdition | null, now: Date): WrapEntryState {
  if (!edition || edition.kind !== 'mentor_letter' || !edition.hasLetter || !edition.entryBanner)
    return 'none';
  if (!edition.bannerDismissed && !edition.sealed) return 'banner';
  if (edition.sealed && edition.sealedAt) {
    const sealed = Date.parse(edition.sealedAt);
    if (Number.isFinite(sealed) && now.getTime() - sealed >= SLIM_BAR_DAYS_AFTER_SEAL * DAY_MS)
      return 'none';
  }
  return 'slim';
}

/** The letter Home offers: this mentor's, the latest year if more than one is listed. */
export function homeLetterEdition(editions: readonly WrapEdition[] | null): WrapEdition | null {
  const letters = (editions ?? []).filter((e) => e.kind === 'mentor_letter' && e.hasLetter);
  return letters.reduce<WrapEdition | null>((a, e) => (!a || e.year > a.year ? e : a), null);
}

/** The Platform wrap Home links to, when one is listed and switched on. */
export function platformEdition(editions: readonly WrapEdition[] | null): WrapEdition | null {
  const on = (editions ?? []).filter((e) => e.kind === 'platform' && e.platformWrap);
  return on.reduce<WrapEdition | null>((a, e) => (!a || e.year > a.year ? e : a), null);
}
