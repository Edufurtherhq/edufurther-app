/**
 * The words mentee and mentor onboarding (and the mentor application's status
 * page) say the same way. Each flow's own lines stay in its copy file.
 */
import { FILL_REQUIRED } from './common';

export const stepLabel = (n: number, total: number) => `Step ${n} of ${total}`;

export const ONBOARDING_FLOW_COPY = {
  back: 'Back',
  continue: 'Continue',
  fillRequired: FILL_REQUIRED,
  resume: 'Welcome back. We kept your answers, so you can pick up here.',
  startOver: 'Start over',
  retry: 'Try again',
} as const;

/** The mentor application loading, or failing to load (onboarding and the status page). */
export const APPLICATION_LOAD_COPY = {
  loading: 'Loading your application…',
  loadErrorTitle: 'We couldn’t load your application',
} as const;

/** The school search failed; the list's last row is Use "{typed}". */
export const SCHOOL_SEARCH_FAILED =
  'We couldn’t search schools. You can still use the name as you typed it.';

/** No country of origin picked. */
export const ORIGIN_MISSING = 'Select where you’re from.';

/** No help area picked. */
export const PICK_ONE_AREA = 'Pick at least one area.';
