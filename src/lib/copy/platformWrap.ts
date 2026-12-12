/**
 * The Platform wrap's frame and page words (PRD 32 PR 7; PlatformWrap.dc.html).
 * The team's own lines (wins, journeys, shipped) come from the edition's
 * content; only the frame, the page and the fixed lines the design draws live
 * here. Scenes add their lines as they land.
 */
export const PLATFORM_WRAP_COPY = {
  /** The tab title and the share card's title. */
  title: (year: number) => `EduFurther ${year} Wrapped`,
  description: (year: number) =>
    `A year of mentorship on EduFurther: the mentors, the mentees and the sessions that made ${year}.`,
  /** The page's name for screen readers (one story per page). */
  label: (year: number) => `EduFurther’s ${year}, in pages`,
  page: (n: number, of: number) => `Page ${n} of ${of}`,
  prev: 'Previous page',
  next: 'Next page',
  // A toggle: one name, its state is aria-pressed.
  sound: 'Sound',
  pause: 'Pause',
  play: 'Play',
  /** The status card's Close (the story itself has none: it is a page). */
  close: 'Close',
  /** The frame's label, top right (PlatformWrap.dc.html). */
  wrapped: (year: number) => `${year} Wrapped`,
  replay: 'Replay from the start',
  // No drawn state for these (PRD 32): plain, and Close always works.
  loading: (year: number) => `Opening EduFurther’s ${year}…`,
  loadFailed: (year: number) =>
    `We couldn’t open EduFurther’s ${year}. Check your connection and try again.`,
  /** A 429: the public page is busy; `minutes` from Retry-After. */
  busy: (minutes: number | null) =>
    minutes && minutes > 1
      ? `Lots of people are reading this right now. Try again in ${minutes} minutes.`
      : 'Lots of people are reading this right now. Try again in a minute.',
  retry: 'Try again',
  // Title (scene 1).
  presents: 'EduFurther presents',
  wrappedWord: 'Wrapped.',
  tagline: 'A year of getting further, together.',
  /** The title as one heading for screen readers (the drawn pieces are hidden). */
  titleHeading: (year: number) =>
    `EduFurther presents ${year} Wrapped. A year of getting further, together.`,
  // Mentees (scene 2). Counts arrive formatted ("2,184").
  menteesKicker: (year: number) => `Mentees served in ${year}`,
  menteesLine: 'students got one step closer to ',
  menteesLineEnd: 'studying abroad.',
  menteesCaption: 'One conversation at a time.',
  menteesHeading: (n: string, year: number) =>
    `${n} mentees served in ${year}. Students got one step closer to studying abroad, one conversation at a time.`,
  // Mentors worldwide (scene 3).
  mentorsGave: 'mentors gave',
  mentorsTime: 'their time.',
  mentorsCount: (n: string) => `${n} mentors`,
  mentorsWorld: 'mentoring from all over ',
  mentorsWorldEnd: 'the world.',
  mentorsCaption: 'Different time zones. One mission.',
  /** The pill for countries the globe has no pin for. */
  moreCountries: (n: number) => `+${n} more`,
  mentorsHeading: (n: string, countries: readonly string[]) =>
    countries.length > 0
      ? `${n} mentors gave their time, mentoring from all over the world: ${new Intl.ListFormat('en-GB').format(countries)}. Different time zones. One mission.`
      : `${n} mentors gave their time. Different time zones. One mission.`,
  // Pairs (scene 4).
  pairsKicker: (mentors: string, mentees: string) => `${mentors} mentors · ${mentees} mentees`,
  pairsUnit: 'mentor–mentee',
  pairsUnitEnd: 'pairs matched.',
  pairsCaption: 'Every line, a conversation that moved someone forward.',
  pairsHeading: (pairs: string, mentors: string, mentees: string) =>
    `${pairs} mentor–mentee pairs matched, between ${mentors} mentors and ${mentees} mentees. Every line, a conversation that moved someone forward.`,
} as const;
