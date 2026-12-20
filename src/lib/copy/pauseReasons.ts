/**
 * Why a mentor pauses (decision 390, design "Pause reasons" option A, owner
 * 20 Dec 2026): required, picked in "When will you be back?", read only by
 * the EduFurther team. The codes are the backend's; the labels are ours.
 */

export type PauseReason =
  | 'work_or_study'
  | 'travel_or_time_off'
  | 'too_many_requests'
  | 'too_few_requests'
  | 'taking_a_break'
  | 'other';

/** In the backend's order (#859). */
export const PAUSE_REASONS: { value: PauseReason; label: string }[] = [
  { value: 'work_or_study', label: 'Work or study commitments' },
  { value: 'travel_or_time_off', label: 'Travel or time off' },
  { value: 'too_many_requests', label: 'More requests than I can take on' },
  { value: 'too_few_requests', label: 'Fewer requests than I hoped for' },
  { value: 'taking_a_break', label: 'Taking a break from mentoring' },
  { value: 'other', label: 'Other' },
];

const LABELS = Object.fromEntries(PAUSE_REASONS.map((r) => [r.value, r.label])) as Record<
  PauseReason,
  string
>;

/** A code the backend sent, as its label; an unknown or missing code is null. */
export const pauseReasonLabel = (code: string | null | undefined): string | null =>
  code && code in LABELS ? LABELS[code as PauseReason] : null;

/** As admins read them: the two first-person labels said about the mentor. */
export const PAUSE_REASON_ADMIN_LABELS: Record<PauseReason, string> = {
  ...LABELS,
  too_many_requests: 'More requests than they can take on',
  too_few_requests: 'Fewer requests than they hoped for',
};

/** The admin label for a code; an unknown or missing code is null. */
export const pauseReasonAdminLabel = (code: string | null | undefined): string | null =>
  code && code in PAUSE_REASON_ADMIN_LABELS ? PAUSE_REASON_ADMIN_LABELS[code as PauseReason] : null;

/** The longest note the backend takes (#859). */
export const PAUSE_NOTE_MAX = 280;

export const PAUSE_REASON_COPY = {
  question: 'What’s taking you away?',
  /** Under the chips, picked or not: who reads it. */
  privacy: 'Only the EduFurther team sees this. Mentees never do.',
  noteLabel: 'Tell us a little more',
  notePlaceholder: 'A few words is enough.',
  /** The folded reason while changing the date (owner: "Reason shared"). */
  shared: 'Reason shared:',
  change: 'Change',
  /** Read with a disabled Set as busy / Save: what it waits for. */
  waits: 'Pick a return date and a reason',
  /** Admin: a pause from before reasons were asked (the backend reads null). */
  none: 'No reason: paused before we asked',
  /** Admin: the drawer's row label. */
  adminLabel: 'Their reason (only EduFurther sees this)',
} as const;
