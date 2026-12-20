import type { HelpRole } from '@/types/help';

/**
 * The Help article each screen's "How this works" opens (HelpPanel), by its
 * ProductLift post key, and the role it is written for (the button shows only
 * to that role). One map so a screen never hard-codes a key; an article not
 * yet published shows the panel's not-found state.
 */
export const HOW_THIS_WORKS = {
  /** "Set your weekly availability" */
  calendar: { key: 'Y2K4Mg', role: 'mentor' },
  /** "Connect Google Calendar" */
  integrations: { key: 'inxmMH', role: 'mentor' },
  /** "Book a session": the mentee booking modal. */
  booking: { key: 'RXb64q', role: 'mentee' },
  /** "Who can mentor on EduFurther": the not-approved screen of /mentor-application. */
  mentorApplication: { key: 'Fux7Pn', role: 'mentor' },
} as const satisfies Record<string, { key: string; role: HelpRole }>;

export type HowThisWorksPlace = keyof typeof HOW_THIS_WORKS;
