import type { MentorDashboard, MentorStage } from '@/lib/api/data/dashboard';

/** An idle read with nothing in it. */
export const remote = { data: null, isLoading: false, error: null, retry: vi.fn() };

/** What `useMentorDashboard` answers for a mentor at this stage. */
export function makeDashboard(
  stage: MentorStage | null,
  over: Partial<MentorDashboard> = {},
  stepsLeft = true,
): MentorDashboard {
  return {
    isLoading: false,
    error: null,
    retry: vi.fn(),
    metrics: [],
    nextSession: remote,
    upcomingCount: 0,
    stage,
    data: {
      isNew: stage !== 'active',
      firstName: 'Gbenga',
      shareUrl: 'https://edufurther.com/mentors/gbenga',
      shareName: 'Gbenga Adeyemi',
      profileHref: '/mentors/gbenga',
      listed: true,
      approvedAt: null,
      setup: {
        doneCount: 3,
        total: 4,
        pct: 75,
        next: stepsLeft
          ? {
              key: 'google',
              title: 'Connect Google Calendar',
              action: { label: 'Connect', href: '/integrations' },
            }
          : null,
      },
    },
    ...over,
  };
}
