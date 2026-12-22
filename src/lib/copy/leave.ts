/**
 * The leave dialog for a form that can save itself (Mentee Settings.dc.html
 * `leaveGuard` confirm; `SaveChangesDialog`). App-wide, so not in one
 * screen's copy file.
 */
export const LEAVE_COPY = {
  title: 'Save your changes?',
  sub: (where: string) => `Your changes on ${where} haven’t been saved yet.`,
  discard: 'Discard',
  save: 'Save and continue',
  keep: 'Keep editing',
  /** A form that can't save itself: the design-confirmed discard confirm (design reply 2026-09-29, #5). */
  discardTitle: 'Discard your changes?',
  discardSub: (what: string) => `Your changes to ${what} won’t be saved.`,
  // Leaving by Logout: each choice says it logs out too.
  discardLogout: 'Discard and log out',
  saveLogout: 'Save and log out',
} as const;
