/**
 * Approval as a summary token: Settings' words on every screen (owner,
 * 2026-10-21). Apart from the Mentor Settings copy, so the screens that only
 * name the setting (Calendar, Mentor Home, the session wizard) don't load it.
 */
export const approvalShort = (on: boolean) =>
  on ? 'You approve each booking' : 'Confirmed straight away';
