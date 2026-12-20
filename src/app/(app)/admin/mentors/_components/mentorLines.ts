import type { ShowUpTier } from '@/lib/api/data/adminMentors';
import { MENTOR_TABLE, SHOW_UP } from '@/lib/copy/adminMentors';
import { PAUSE_REASON_COPY, pauseReasonAdminLabel } from '@/lib/copy/pauseReasons';
import { formatShortDate } from '@/lib/utils/format';
import { waitTone } from './mentorList';

/** "90% · On track", or "No sessions yet" when the API names no tier. */
export function tierLine(rate: number | null, tier: ShowUpTier | null): string {
  return tier && rate != null ? SHOW_UP.pill(rate, SHOW_UP[tier]) : SHOW_UP.none;
}

/** The tier alone, for the drawer's pill under the rate ("On track"). */
export const tierWord = (tier: ShowUpTier | null) => (tier ? SHOW_UP[tier] : SHOW_UP.none);

/** "Waiting 7 days" in its colour (amber from 3, red from 5). */
export const waitLine = (days: number) => ({
  text: MENTOR_TABLE.waiting(days),
  tone: waitTone(days),
});

/** A YYYY-MM-DD return date as the admin pages write dates: "Jan 4". */
export const returnDay = (ymd: string) => formatShortDate(`${ymd}T12:00:00Z`, 'UTC');

/**
 * The Inactive tab's Reason cell for a mentor's own pause: the reason (Other
 * with their words), or that they paused before we asked; under it, the
 * return date and that only they can resume.
 */
export function selfPauseLines(
  reason: string | null,
  note: string | null,
  returnOn: string | null,
): { text: string; sub: string; given: boolean } {
  const label = pauseReasonAdminLabel(reason);
  const text = !label
    ? PAUSE_REASON_COPY.none
    : reason === 'other' && note
      ? MENTOR_TABLE.otherNote(note)
      : label;
  const back = returnOn ? MENTOR_TABLE.backOn(returnDay(returnOn)) : MENTOR_TABLE.backUnsure;
  return { text, sub: `${back} · ${MENTOR_TABLE.onlyTheyResume}`, given: !!label };
}
