// Resting distance from the bottom: 16px above the bottom chrome on phones
// (--bottom-chrome-h, as the profile's Book pill), a 24px gutter on desktop.
// A consumer that puts content behind the pill reserves matching bottom clearance
// (see MenteeHomeScreen.module.css `.page[data-help]`); keep the two in sync.
export const MOBILE_BASE = 'calc(var(--bottom-chrome-h) + var(--space-4))';
export const DESKTOP_BASE = 'calc(var(--space-6) + env(safe-area-inset-bottom))';
export const PHONE = '(max-width: 767px)';
/** The right edge: a 24px gutter inside the app frame. */
export const EDGE_RIGHT = 'calc(var(--space-6) + var(--fixed-edge-gap))';
/** The sheet sits 56px above the corner button's foot (FloatingHelp.dc.html `popBottom`). */
export const sheetBottom = (base: string) => `calc(${base} + var(--space-14))`;
