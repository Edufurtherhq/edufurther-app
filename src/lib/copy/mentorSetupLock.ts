/**
 * Mentor onboarding's steps and the setup lock's line for a mentor who hasn't
 * sent their application (lib/utils/access). Apart from the onboarding copy:
 * the shell reads this on every page, and must not load the flow's words.
 */
import type { MentorStep } from '@/types/mentorOnboarding';

export const STEP_ORDER: MentorStep[] = ['help', 'education', 'about', 'hours'];

/** The mentee's lock words with this body. Ours, not designed. */
export const SETUP_LOCK_COPY = {
  mentorBody: `Tell us how you can help mentees and when you’re free. It’s ${STEP_ORDER.length} short steps, then we review your application.`,
} as const;
