/**
 * Year-end wrap copy (PRD 32; LetterV2.dc.html chrome). The letter's own words
 * (paragraphs, stamps, archetype) come from the edition's content file; only
 * the frame and the few fixed lines the design draws live here.
 */
export const WRAP_COPY = {
  dialog: (year: number) => `Your ${year} mentor letter`,
  page: (n: number, of: number) => `Page ${n} of ${of}`,
  prev: 'Previous page',
  next: 'Next page',
  // A toggle: one name, its state is aria-pressed.
  sound: 'Sound',
  pause: 'Pause',
  play: 'Play',
  close: 'Close letter',
  download: 'Download your letter',
  share: 'Share your letter',
  saved: 'Letter saved to your device',
  downloadFailed: "Couldn't save your letter. Try again.",
  // No drawn state for these (PRD 32): plain, and Close always works.
  loading: 'Opening your letter…',
  loadFailed: "We couldn't open your letter. Check your connection and try again.",
  retry: 'Try again',
  // Envelope (scene 0).
  gotMail: (first: string) => `${first}, you've got `,
  mail: 'mail.',
  arrived: (year: number) => `A letter about your ${year} just arrived.`,
  concern: 'To whom it may concern,',
  dear: (first: string) => `Dear ${first},`,
  envelopeBody: "You've been part of so many stories this year. It's time we told yours.",
  sealRing: (year: number) => `EDUFURTHER MENTOR WRAP ${year} ·`,
  open: 'Open my envelope',
  letterhead: 'EduFurther',
} as const;
