/**
 * The Platform wrap's frame and page words (PRD 32 PR 7; PlatformWrap.dc.html).
 * The team's own lines (wins, journeys, shipped) come from the edition's
 * content; only the frame, the page and the fixed lines the design draws live
 * here. Scenes add their lines as they land.
 */
import { COPY_TEXT } from './copyText';

export const PLATFORM_WRAP_COPY = {
  /** Before launch, while a member's read loads: names nothing. */
  loadingNeutral: 'Loading',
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
  // Share (in-app only; PRD 32: not drawn, a plain Share until it is).
  share: 'Share',
  shareText: (year: number) =>
    `EduFurther’s ${year}, wrapped: the mentors, the mentees and the sessions.`,
  shareCopied: COPY_TEXT.linkCopied,
  shareFailed: COPY_TEXT.linkFailed,
  /** The public page's closing button for a visitor (PRD 32: to /explore). */
  findMentor: 'Find a mentor',
  // The link preview image (opengraph-image): figures only, never a name.
  ogAlt: 'EduFurther Wrapped: a year of mentorship in figures',
  ogEyebrow: 'EduFurther presents',
  ogFigures: (mentees: string, mentors: string, minutes: string) =>
    `${mentees} mentees, ${mentors} mentors, ${minutes} minutes of mentoring.`,
  ogFallback: 'A year of getting further, together.',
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
  menteesLineEnd: 'grad school.',
  menteesCaption: 'One conversation at a time.',
  menteesHeading: (n: string, year: number) =>
    `${n} mentees served in ${year}. Students got one step closer to grad school, one conversation at a time.`,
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
  // Minutes (scene 5). Figures arrive formatted ("6,435", "4½").
  minutesKicker: 'Time given',
  minutesUnit: 'minutes of mentoring',
  minutesHours: (hours: string, n: number) => `That’s ${hours} ${n === 1 ? 'hour' : 'hours'}.`,
  minutesDays: (days: string, n: number) =>
    n === 0.5
      ? 'Or half a day of nonstop mentoring.'
      : `Or ${days} ${n === 1 ? 'day' : 'days'} of nonstop mentoring.`,
  minutesHeading: (minutes: string, hoursLine: string, daysLine: string | null) =>
    `${minutes} minutes of mentoring given. ${hoursLine}${daysLine ? ` ${daysLine}` : ''}`,
  // Sessions (scene 6): booked sessions only (owner).
  sessionsKicker: 'Sessions',
  sessionsUnit: (year: number, n: number) =>
    `${n === 1 ? 'session' : 'sessions'} booked in ${year}.`,
  sessionsShare: 'That’s ',
  sessionsShareEnd: ' of every',
  sessionsShareLine: 'session ever booked on EduFurther.',
  sessionsAvgUnit: (n: number) => (n === 1 ? 'minute' : 'minutes'),
  sessionsAvgLine: 'in the average session.',
  sessionsCaption: 'Focused time, helping someone move their applications forward.',
  sessionsHeading: (booked: string, n: number, year: number, pct: number, avg: string) =>
    `${booked} ${n === 1 ? 'session' : 'sessions'} booked in ${year}: ${pct}% of every session ever booked on EduFurther. The average session was ${avg} minutes. Focused time, helping someone move their applications forward.`,
  // Topics (scene 7).
  topicsKicker: 'What mentees needed most',
  topicsTop: '#1 most booked',
  topicsHeading: (topics: readonly { name: string; pct: number }[]) =>
    `What mentees needed most. ${topics.map((x, i) => `${i === 0 ? 'Most booked' : `Number ${i + 1}`}: ${x.name}, ${x.pct}%.`).join(' ')}`,
  // Journeys (scene 8). The headline is the team's `journeys_line`; with
  // none, a neutral one that claims no region (origins are a floor).
  journeysNeutral: (origins: readonly string[]) =>
    origins.length === 1 ? `Mentees from ${origins[0]}…` : 'Mentees from near and far…',
  journeysEnd: '…set their sights on ',
  journeysEndItal: 'the world.',
  journeysHeading: (
    headline: string,
    origins: readonly string[],
    destinations: readonly string[],
  ) =>
    [
      origins.length > 0
        ? `${headline.replace(/…$/, '')}: ${new Intl.ListFormat('en-GB').format(origins)}.`
        : headline.replace(/…$/, '.'),
      destinations.length > 0
        ? `They set their sights on the world: ${new Intl.ListFormat('en-GB').format(destinations)}.`
        : 'They set their sights on the world.',
    ].join(' '),
  // Rhythm (scene 9). Day and month arrive as names ("Saturday", "February").
  rhythmKicker: 'Our rhythm',
  rhythmDay: (day: string) => `${day}s`,
  rhythmDayEnd: ' were for mentoring.',
  rhythmMonthLead: 'And ',
  rhythmMonthEnd: ' was our busiest month.',
  rhythmHeading: (day: string, month: string) =>
    `Our rhythm. ${day}s were for mentoring. And ${month} was our busiest month.`,
  // Wins (scene 10): counted by the team. The caption is the team's
  // `wins_line`; with none, the PRD's line with the figure.
  winsKicker: 'The ones that count',
  winsUnit: (n: number) => (n === 1 ? 'admission or scholarship ' : 'admissions & scholarships '),
  winsUnitEnd: 'won.',
  winsCaption: (wins: string, n: number) =>
    `${wins} ${n === 1 ? 'future' : 'futures'}, officially unlocked.`,
  winsStamp: (year: number) => `${year} win`,
  winsHeading: (wins: string, n: number, caption: string) =>
    `The ones that count. ${wins} ${n === 1 ? 'admission or scholarship' : 'admissions & scholarships'} won. ${caption}`,
  // Voices (scene 11): the rating, and mentees' words signed "A mentee"
  // (the PRD's public form, in-app too). The design's "— " before it is
  // dropped: no em dash reaches a user (check-copy).
  voicesKicker: 'In their words',
  voicesReviews: (count: string, n: number) =>
    `average rating · ${count} ${n === 1 ? 'review' : 'reviews'}`,
  voicesMark: '“',
  voicesBy: (year: number) => `A mentee, ${year}`,
  voicesHeading: (
    rating: { value: string; count: string; n: number } | null,
    quotes: readonly string[],
    year: number,
  ) =>
    [
      'In their words.',
      rating &&
        `An average rating of ${rating.value} out of 5, from ${rating.count} ${rating.n === 1 ? 'review' : 'reviews'}.`,
      ...quotes.map((q) => `“${q}” A mentee, ${year}.`),
    ]
      .filter(Boolean)
      .join(' '),
  // Shipped (scene 12). The period is the team's ("Aug - Nov 2026").
  shippedLead: 'And we rebuilt EduFurther ',
  shippedLeadEnd: 'from the ground up.',
  shippedList: 'What we shipped',
  // Thank you (scene 13): the mentors who held sessions, by first name.
  thanksKicker: 'The heart of EduFurther',
  thanksLead: 'To all of our ',
  thanksLeadEnd: 'mentors…',
  thanksSay: 'We say ',
  thanksSayEnd: 'thank you.',
  thanksHeading: (names: readonly string[]) =>
    `The heart of EduFurther. To all of our mentors, ${new Intl.ListFormat('en-GB').format(names)}: we say thank you.`,
  // Outro (scene 14): the next year.
  outroKicker: 'Thank you, mentors & mentees',
  outroLead: 'Here’s to',
  outroLine: 'Let’s get further, together.',
  outroHeading: (next: number) =>
    `Thank you, mentors and mentees. Here’s to ${next}. Let’s get further, together.`,
} as const;
