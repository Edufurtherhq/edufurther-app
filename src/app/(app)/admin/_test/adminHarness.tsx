import type { Viewer } from '@/types/mentor';

/**
 * The admin screens' shared test pieces (Mentors, Credits, Emails): a
 * signed-in admin, a generated-client answer, and a render with a fresh query
 * cache. Each test file still mocks `@/lib/api/data/http` and `viewer` itself.
 */
export const admin = (over: object = {}): Viewer =>
  ({
    kind: 'member',
    id: 'admin-1',
    firstName: 'Ada',
    initials: 'AO',
    isMentee: true,
    isApprovedMentor: false,
    isMentor: false,
    completedSessions: 0,
    timeZone: 'UTC',
    isAdmin: true,
    adminRole: 'super_admin',
    ...over,
  }) as Viewer;

/** What the client returns (`test-utils/client`): `data` on success, the whole problem body as `error` on a failure. */
export { res } from '@/test-utils/client';

/** The shared render (`test-utils/query`): the cache comes back too, so a test can refetch as a window focus would. */
export { renderWithClient as renderScreen } from '@/test-utils/query';
