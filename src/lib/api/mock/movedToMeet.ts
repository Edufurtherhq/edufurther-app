/**
 * The mock's sessions moved to Google Meet (decision 392), by session, with
 * when: `moved_to_meet_at`, seen by both parties, kept for the dev server's
 * life. ENABLE_MOCK_API=1 only.
 */
const moved = new Map<string, string>();

export const mockMovedToMeet = {
  get: (sessionId: string) => moved.get(sessionId) ?? null,
  /** Once: a second move keeps the first time, as the backend does. */
  move: (sessionId: string) => {
    if (!moved.has(sessionId)) moved.set(sessionId, new Date().toISOString());
  },
  /** Its Meet: a meet.google.com link, the only kind the move route follows. */
  link: (sessionId: string) => `https://meet.google.com/mock-${encodeURIComponent(sessionId)}`,
};
