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
  // The Card/Wide choice on a large screen.
  layoutSwitch: { label: 'Layout', card: 'Card', wide: 'Wide' },
  saved: 'Letter saved to your device',
  // One page shared on its own (owner, 2026-12-13); the last page shares the whole letter.
  sharePage: 'Share this page',
  downloadPage: 'Download this page',
  pageSavedCopied: 'Image saved and link copied',
  pageSaved: 'Image saved to your device',
  pageReady: 'Your image is ready. Tap Share again to send it.',
  pageFailed: "Couldn't make your image. Tap Share to try again.",
  pageDownloadFailed: "Couldn't save your image. Try again.",
  // Preview as user: an admin's tap saves the image here, it never goes out as the mentor.
  pagePreview: 'Preview: image saved here, not shared',
  pageShareTitle: (year: number) => `My ${year} on EduFurther`,
  pageShareText: (year: number) => `My ${year} as a mentor on EduFurther. Book a session with me:`,
  pageImageLead: (first: string) => `Book a session with ${first}`,
  downloadFailed: "Couldn't save your letter. Try again.",
  // No drawn state for these (PRD 32): plain, and Close always works.
  loading: 'Opening your letter…',
  loadFailed: "We couldn't open your letter. Check your connection and try again.",
  retry: 'Try again',
  // Envelope (scene 0).
  gotMail: (first: string) => `${first}, you've got `,
  mail: 'mail.',
  arrived: (year: number) => `A letter about your ${year} in mentoring just arrived.`,
  concern: 'To whom it may concern,',
  dear: (first: string) => `Dear ${first},`,
  envelopeBody: "You've been part of so many stories this year. This one is yours.",
  sealRing: (year: number) => `EDUFURTHER MENTOR WRAP ${year} ·`,
  open: 'Open my envelope',
  letterhead: 'EduFurther',
  // Your share (scene 7, LetterV2).
  tileShare: 'Your share',
  shareKicker: 'Your share',
  shareAskLead: "Do you know how much of EduFurther's mentoring time came from ",
  shareAskYou: 'you',
  shareAskTail: ' this year?',
  shareCard: (year: number) => `Your share of ${year}`,
  scratchHint: 'Scratch to reveal',
  scratchHere: 'Scratch here',
  oneIn: (n: number) => `1 in ${n}`,
  oneInSub: 'minutes of mentoring were yours',
  scratchOr: 'Scratch the card to find out, or ',
  reveal: 'tap to reveal',
  shareOfAll: 'of all mentoring time',
  sharePie: (pct: string) => `Pie chart: your slice is ${pct}% of all mentoring time`,
  pieYou: 'you',
  shareMeansLead: 'That means ',
  shareMeans: (n: number) => `1 in every ${n} minutes`,
  shareMeansTail: ' of mentoring on EduFurther came from you.',
  // Mentoring goal (scene 8, the topics quiz).
  tileTopics: 'Mentoring goal',
  topicsKicker: 'Mentoring goal',
  topicsAsk: 'Last guess. What do you think people needed your help with most this year?',
  topicsRight: 'You knew it.',
  topicsWrong: (topic: string) => `Not quite. You guessed ${topic}.`,
  topicsLead: "Here's what people needed your help with most.",
  topicsTop: '#1 topic',
  yourGuess: 'Your guess',
  // Rating (scene 9).
  tileRating: 'Rating',
  ratingKicker: 'Rating',
  ratingLabel: 'average rating',
  ratingStars: (value: string, count: number) =>
    `Rated ${value} out of 5 from ${count} ${count === 1 ? 'review' : 'reviews'}`,
  ratingNumbers: "But numbers alone can't tell the whole story.",
  kindLead: (many: boolean) => (many ? 'Your mentees had ' : 'Your mentee had '),
  kindWords: 'kind words',
  kindTail: ' for you.',
  tapNote: 'Tap a note to read it in full',
  recommends: (score: number) => `Recommends ${score}/10`,
  // Year-neutral: a quote can come from a review written before this edition (owner, 12 Dec).
  menteeReview: 'Mentee review',
  // A single written review (V3): its own year, from the date it was written.
  menteeReviewIn: (year: string) => `Mentee review · ${year}`,
  // Archetype (scene 10).
  tileArchetype: 'Your archetype',
  callLead: 'We call mentors ',
  callLikeYou: 'like you…',
  drumroll: 'Drumroll, please…',
  signature: (year: number) => `Your EduFurther ${year} mentor signature`,
  // The stamps (consistency or momentum, rhythm; member since has the first).
  stampOf: (n: number, of: number) => `Stamp ${n} of ${of}`,
  earned: ' earned you ',
  something: 'something.',
  // Reach and returning.
  reachKicker: 'Mentees mentored',
  reachSub: (n: number) =>
    n === 1
      ? 'mentee who trusted you with their academic goals.'
      : 'mentees who trusted you with their academic goals.',
  cameBack: (n: number) => `${n} came back`,
  cameBackRest: ' for more sessions with you.',
  reachCaption: "People don't book a second and third session unless the first one helped.",
  reachDots: (mentees: number, returning: number) =>
    returning > 0
      ? `${mentees} ${mentees === 1 ? 'mentee' : 'mentees'}, ${returning} of whom came back`
      : `${mentees} ${mentees === 1 ? 'mentee' : 'mentees'}`,
  reachCards: (n: number) =>
    `${n} mentee ${n === 1 ? 'card' : 'cards'}, Mentee 01 to Mentee ${String(n).padStart(2, '0')}`,
  // The design says "Future"; the owner chose plain "Mentee" (15 Dec).
  cardLabel: 'Mentee',
  // Consistency.
  consistencyKicker: 'Monthly consistency',
  showedUp: (n: number) => `you showed up in ${n} ${n === 1 ? 'month' : 'months'} of the year.`,
  // Ties (owner, 15 Dec): every tied month is named; all months equal, a steady pace.
  busiestMonth: (months: string) => `And ${months} was your busiest month.`,
  busiestMonths: (months: string) => `And ${months} were your busiest months.`,
  steadyPace: (n: number) =>
    `You kept a steady pace: ${n} ${n === 1 ? 'session' : 'sessions'} every month you showed up.`,
  // Four or more months tied at the top, others lower: true without "every".
  steadyMonths: (n: number, months: number) =>
    `You kept a steady pace: ${n} ${n === 1 ? 'session' : 'sessions'} a month, in ${months} different months.`,
  // Which stretch of the year was busiest: the line before the stamp.
  stretch: {
    early: 'That early rush in the year',
    late: 'That late surge',
    middle: 'That busy stretch',
  },
  monthsChart: (parts: string) => `Sessions by month: ${parts}.`,
  monthPart: (month: string, n: number) => `${month} ${n}`,
  // Momentum (V3, the light tier). The design's "Your 2026 built up to
  // November." reads true only for a late peak (owner, 15 Dec): the heading
  // names the busiest month wherever it fell.
  momentumKicker: 'Your momentum',
  busiestWas: 'Your busiest month was',
  // A strong finish only when the second half of the year was the busier one.
  // A steady year (owner, 15 Dec): no month crowned.
  steadyLead: 'You kept a steady pace,',
  steadyEach: (n: number) => `${n} a month.`,
  momentumSub: {
    steady: 'The same every month you showed up.',
    steadyMonths: (n: number) => `The same in ${n} different months.`,
    stronger: 'You finished the year stronger than you started it.',
    other: (n: number) =>
      `${n} ${n === 1 ? 'session' : 'sessions'} that month, your most all year.`,
  },
  busiestNode: (month: string) => `${month} · busiest`,
  // The stamp line: a late surge only when the busiest month is September to December.
  momentumLine: { late: 'That late surge', other: 'That busy month', steady: 'That steady pace' },
  // Rhythm.
  rhythmKicker: 'Your mentoring rhythm',
  // Guess two of three: the topics ask is the last (owner, 15 Dec).
  dayAsk: 'Another guess. Which day did you mentor the most?',
  tapDay: 'Tap a day',
  dayRight: 'You guessed it. Of course you did.',
  dayWrong: (day: string) => `You guessed ${day}. Close, but…`,
  // "A third of your sessions (33%) happened on Wednesdays." A habit across the
  // year reads as the plural day (owner, 15 Dec), never "on a Wednesday".
  dayShare: (fraction: string | null, pct: number, day: string) =>
    fraction
      ? { lead: `${fraction} of your sessions `, pct: `(${pct}%)`, rest: ` happened on ${day}s.` }
      : { lead: '', pct: `${pct}%`, rest: ` of your sessions happened on ${day}s.` },
  // One session in the year: said without the number (owner, 17 Dec).
  daySingle: (day: string) => `Your session this year was on a ${day}.`,
  // A tie at the top: the days, then why the named one takes the stamp. The
  // server names the tied day with the most recent session (owner, 17 Dec).
  dayTie: (days: string[], n: number) =>
    `${new Intl.ListFormat('en-GB').format(days)} tied for your top day, with ${n === 1 ? 'one session' : `${n} sessions`} each.`,
  dayRecent: (day: string, stamped: boolean) =>
    stamped ? `${day} came most recently, so it takes your stamp.` : `${day} came most recently.`,
  weekChart: (parts: string) => `Your sessions by weekday. ${parts}.`,
  makesYou: 'That makes you a…',

  // Recap (the year at a glance).
  recapKicker: (year: number) => `${year} in review`,
  recapTitle: (year: number) => `Your ${year}, `,
  recapTitleEm: 'at a glance.',
  recapList: (year: number) => `Your ${year} at a glance`,
  recapPoster: (year: number) => `EduFurther · Mentor Wrap ${year}`,
  mentorSince: (monthYear: string) => `Mentor since ${monthYear}`,
  recapCaption: ['This was ', 'your', ' '] as const,
  tileMemberSince: 'member since',
  tileMinutes: (n: number) => (n === 1 ? 'minute given' : 'minutes given'),
  tileMentees: (n: number) => (n === 1 ? 'mentee mentored' : 'mentees mentored'),
  tileMonths: (n: number) => (n === 1 ? 'month you showed up' : 'months you showed up'),
  tileBusiestMonth: 'your busiest month',
  tileBusiestMonths: 'your busiest months',
  tileTiedMonths: 'tied as your busiest',
  tileMonthsCount: (n: number) => `${n} months`,
  tileSteadyStat: 'Steady',
  tileSteady: (n: number) => `${n} ${n === 1 ? 'session' : 'sessions'} every month you showed up`,
  tileSteadyMonths: (n: number, months: number) =>
    `${n} ${n === 1 ? 'session' : 'sessions'} a month, in ${months} months`,
  tileSignature: 'your mentor signature',
  tileDay: (pct: number) => `busiest day · ${pct}%`,
  // One session: the day, with no count or share (owner, 17 Dec).
  tileDaySingle: 'the day of your session',
  recapShare: 'of all mentoring time',
  tileStamps: (n: number) => (n === 1 ? 'stamp earned' : 'stamps earned'),
  tileSessions: (n: number) => (n === 1 ? 'session this year' : 'sessions this year'),
  tileReturning: 'came back for more',

  // Goals (next year's three goals).
  goalsKicker: 'One more thing…',
  goalsTitle: ['Your ', ' starts ', 'now.'] as const,
  goalsSub: 'Set three goals for next year. Just tap − / + to adjust.',
  goalMentees: 'Mentees to mentor',
  goalHours: 'Mentoring hours',
  goalSessions: 'Mentoring sessions',
  goalUnit: { mentees: 'mentees', hours: 'hours', sessions: 'sessions' },
  goalLast: (year: number, value: string) => `${year}: ${value}`,
  goalNew: 'New goal',
  goalValue: (value: string, unit: string) => `${value} ${unit}`,
  goalFewer: (unit: string, value: string) => `Fewer ${unit}, now ${value}`,
  goalMore: (unit: string, value: string) => `More ${unit}, now ${value}`,
  setGoals: (year: number) => `Set my ${year} goals`,
  skipGoals: 'Skip for now',
  goalsFor: 'My goals for',
  lockedIn: ['Locked ', 'in.'] as const,
  cheering: "We'll be cheering you on all year.",
  goalsSealed: 'Your letter is sealed, so your goals stay as they are.',
  goalsInvalid: "Those goals can't be saved. Adjust them and try again.",
  goalsFailed: "Couldn't save your goals. Try again.",
  goalsOff: "Goals aren't available right now. You can skip this page.",
  goalsLockedSaid: (a: string, b: string, c: string) =>
    `Your goals are locked in: ${a}, ${b}, ${c}.`,

  // The final letter.
  letterTile: 'Your letter',
  letterLabel: 'Letter of recommendation',
  withGratitude: 'With gratitude,',
  signedBy: 'The EduFurther team',
  thanksFrom: (n: number) => `With thanks from ${n} ${n === 1 ? 'mentee' : 'mentees'}`,
  ps: 'P.S.',
  sealHint: 'Press and hold the seal to make it official.',
  sealAction: 'Press and hold to seal your letter',
  sealDone: 'Letter sealed',
  sealFailed: "Couldn't seal your letter. Try again.",
  // Member since (scene 2): the date, the all-time figures, stamp 1.
  memberSince: 'Member since',
  storyStarted: (weekday: string) => `Our story started on a ${weekday} in `,
  storyMonth: (monthYear: string) => `${monthYear}.`,
  knowYou: 'Long enough to know exactly what kind of mentor you are.',
  allTimeMonths: 'months on EduFurther',
  allTimeMentees: 'mentees mentored so far',
  allTimeSessions: 'sessions so far',
  stillCounting: '…and still counting.',
  belongs: 'So this belongs ',
  toYou: 'to you.',
  // Contents (scene 3): the break, then the grid of what's inside.
  beforeWeBegin: 'Before we begin',
  /** The break's lines, as drawn; the year follows. */
  breakLines: ["Now let's take", 'a moment to', 'celebrate', 'what you made', 'possible in'],
  breakYear: (year: number) => `${year}.`,
  shallWe: 'SHALL WE? · SHALL WE? · SHALL WE? ·',
  insideLetter: 'Inside your letter',
  worthLooking: 'A few things worth ',
  lookingBack: 'looking back on',
  goTo: (label: string) => `Go to ${label}`,
  rhythmTile: 'Mentoring rhythm',
  // Minutes (scene 4): the guess, then the answer.
  minutesKicker: 'Mentoring minutes',
  minutesAsk: 'Before we continue: how many minutes do you think you gave this year?',
  iGave: 'I gave about',
  minutesWord: 'minutes.',
  minutesValue: (n: string) => `${n} minutes`,
  letsSee: "Let's see",
  guessedClose: (n: string) => `You guessed ${n}. Almost exactly right.`,
  guessedOff: (n: string) => `You guessed ${n}. The real number:`,
  minutesSpent: 'minutes spent helping someone with their grad school applications.',
  sameTimeIn: (unit: string) => `The same time, in ${unit}`,
  unitMin: (n: string) => `${n} min`,
  eachUnit: (n: string) => `${n} minutes each`,
  // ---- Contract v2 (the engineering handoff, 12 Dec) ------------------------
  // Plain words. Never "only" or "just", no comparisons with other mentors, and
  // never the words active, light or tier.

  // Minutes: the ticket's unit by the mentor's year, as drawn (LetterV2
  // lectures, LetterV3 class periods), when the server's comparison is not that unit.
  tierUnit: {
    active: (n: number) => (n === 1 ? 'university lecture' : 'university lectures'),
    light: (n: number) => (n === 1 ? 'class period' : 'class periods'),
  },
  tierClosing: {
    active: (n: number, count: string) =>
      `Time you could have spent in ${count} ${n === 1 ? 'lecture' : 'lectures'} of your own, you gave to someone else's future.`,
    light: (n: number, count: string) =>
      `Time you could have spent in ${count} ${n === 1 ? 'class' : 'classes'} of your own, you gave to someone else's future.`,
  },
  minutesSaid: (n: string) => `You gave ${n} minutes of mentoring this year.`,

  // Member since, said whole for a screen reader.
  memberSinceSaid: (monthYear: string) => `You have been on EduFurther since ${monthYear}.`,

  // Reach.
  reachSaid: (n: number) =>
    `${n} ${n === 1 ? 'mentee' : 'mentees'} trusted you with their academic goals.`,

  // Consistency as a calendar (rules.month_view 'calendar').
  calendarMonth: (month: string, days: string) =>
    days ? `${month}: sessions on ${days}` : `${month}: no dates`,
  calendarChart: (parts: string) => `Your sessions by date. ${parts}.`,
  consistencySaid: (n: number, rest: string) =>
    `You showed up in ${n} ${n === 1 ? 'month' : 'months'} of the year. ${rest}`,

  // Rhythm with no guess (rules.day_guess false).
  dayLead: 'The day you mentored most:',
  rhythmSaid: (day: string) => `You mentored most on ${day}s.`,

  // Recap tile (v2): the top topic and its sessions.
  tileTopTopic: (n: number, topic: string) =>
    `${n === 1 ? 'session' : 'sessions'} on ${topic.toLowerCase()}`,

  // Archetype.
  archetypeSaid: (article: string, word: string, line: string) =>
    `Your mentor signature: ${article ? `${article} ` : ''}${word}. ${line}`,

  // Reviews (v2, in rating's place): stars and a date, never a name.
  tileReviews: 'Reviews',
  reviewStars: (n: number) => `Rated ${n} out of 5`,
  reviewsSaid: (n: number) =>
    n === 1 ? 'A mentee wrote you a review.' : `${n} mentees wrote you reviews.`,
} as const;
