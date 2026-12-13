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
  envelopeBody: "You've been part of so many stories this year. It's time we told yours.",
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
  topicsAsk: 'What do you think people needed your help with most this year?',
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
  // Archetype (scene 10).
  tileArchetype: 'Your archetype',
  // The archetype stamp (Main.dc.html option A): its mono top line, and the
  // short italic word at its foot, by archetype key. A key not here shows the
  // name without "The".
  stampLine: (year: number) => `EduFurther ${year}`,
  stampWord: {
    anchor: 'Anchor',
    trusted_guide: 'Guide',
    steady_hand: 'Steady',
    all_rounder: 'All-Rounder',
    wordsmith: 'Wordsmith',
    pathfinder: 'Pathfinder',
  } as Record<string, string | undefined>,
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
    `${n} mentee ${n === 1 ? 'card' : 'cards'}, Future 01 to Future ${String(n).padStart(2, '0')}`,
  future: 'Future',
  // Consistency.
  consistencyKicker: 'Monthly consistency',
  showedUp: (n: number) => `you showed up in ${n} ${n === 1 ? 'month' : 'months'} of the year.`,
  busiestMonth: (month: string) => `And ${month} was your busiest month.`,
  // Which stretch of the year was busiest: the line before the stamp.
  stretch: {
    early: 'That early rush in the year',
    late: 'That late surge',
    middle: 'That busy stretch',
  },
  monthsChart: (parts: string) => `Sessions by month: ${parts}.`,
  monthPart: (month: string, n: number) => `${month} ${n}`,
  // Momentum (V3).
  momentumKicker: 'Your momentum',
  builtUpTo: (year: number) => `Your ${year} built up to`,
  // A strong finish only when the busiest month came late in the year.
  momentumSub: {
    late: 'Your busiest month, and you finished the year stronger than you started it.',
    other: 'Your busiest month of the year.',
  },
  busiestNode: (month: string) => `${month} · busiest`,
  momentumChart: (parts: string) => `Your year building up: ${parts}.`,
  // Rhythm.
  rhythmKicker: 'Your mentoring rhythm',
  dayAsk: 'One more guess. Which day did you mentor the most?',
  tapDay: 'Tap a day',
  dayRight: 'You guessed it. Of course you did.',
  dayWrong: (day: string) => `You guessed ${day}. Close, but…`,
  // "A third of your sessions (33%) happened on a Wednesday."
  dayShare: (fraction: string | null, pct: number, day: string) =>
    fraction
      ? { lead: `${fraction} of your sessions `, pct: `(${pct}%)`, rest: ` happened on a ${day}.` }
      : { lead: '', pct: `${pct}%`, rest: ` of your sessions happened on a ${day}.` },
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
  tileMinutes: 'minutes given',
  tileMentees: 'mentees mentored',
  tileMonths: 'months you showed up',
  tileBusiestMonth: 'your busiest month',
  tileSignature: 'your mentor signature',
  tileDay: (pct: number) => `busiest day · ${pct}%`,
  recapShare: 'of all mentoring time',
  tileStamps: 'stamps earned',
  tileSessions: 'sessions this year',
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
  /*
   * The letter's closing paragraphs as LetterV2/V3 write them (scene 11),
   * by name where the design says "she"/"he" (no pronouns on the wire).
   * Added only when the server's letter doesn't already say them (letterLayout).
   */
  letterFiveStars: (first: string, count: number) =>
    count === 1
      ? `The review ${first} received this year was five stars.`
      : `Every review ${first} received this year was five stars.`,
  /** V3: the one review, quoted where the design names "exactly what makes him valuable". */
  letterOneReview: (first: string, text: string) =>
    `The review ${first} received this year was five stars, and it named exactly what makes ${first} valuable: “${text}”`,
  /** V3, for the Momentum Maker stamp: "He saved his strongest months for last…". */
  letterMomentum: (first: string) =>
    `${first} saved the strongest months for last, building momentum as the year moved towards its close.`,
  /** "One in every three minutes of mentoring on EduFurther this year was Goodness's, placing…". */
  letterShare: (inEvery: string, first: string, topPct: number | null) =>
    `One in every ${inEvery} minutes of mentoring on EduFurther this year was ${first}’s${
      topPct === null ? '' : `, placing ${first} in the top ${topPct}% of our mentors`
    }.`,
  /** V2, when the top topic is document preparation: "She helped them put into words…". */
  letterPutIntoWords: (first: string) =>
    `${first} helped them put into words who they are and where they’re going.`,
  /** V2, for the Anchor: "Our community leans on her, and so do the students…". */
  letterAnchor: (first: string) =>
    `Our community leans on ${first}, and so do the students whose next chapter began in a conversation with ${first}.`,
  /** "We call Goodness the Anchor, and we recommend Goodness without reservation." */
  letterClose: (first: string, archetype: string) =>
    `We call ${first} ${archetype}, and we recommend ${first} without reservation.`,
  /** The design spells a small share out ("one in every three"). */
  numberWords: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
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
  minutesAsk: 'Before I continue: how many minutes do you think you gave this year?',
  iGave: 'I gave about',
  minutesWord: 'minutes.',
  minutesValue: (n: string) => `${n} minutes`,
  letsSee: "Let's see",
  guessedClose: (n: string) => `You guessed ${n}. Almost exactly right.`,
  guessedOff: (n: string) => `You guessed ${n}. The real number:`,
  minutesSpent: 'minutes spent helping someone get closer to their study-abroad goals.',
  sameTimeIn: (unit: string) => `The same time, in ${unit}`,
  unitMin: (n: string) => `${n} min`,
  eachUnit: (n: string) => `${n} minutes each`,
  // ---- Contract v2 (the engineering handoff, 12 Dec) ------------------------
  // Plain words. Never "only" or "just", no comparisons with other mentors, and
  // never the words active, light or tier.

  // Minutes: what the time would fly (rules.travel), in the lecture ticket's place.
  travelHead: 'The same time, in flights',
  travelRoute: {
    lagos_accra: 'Lagos to Accra',
    lagos_london: 'Lagos to London',
    round_trip: 'Lagos to London, return',
  },
  travelEach: {
    lagos_accra: 'about 1 hour each way',
    lagos_london: 'about 6½ hours each way',
    round_trip: 'about 13 hours each',
  },
  travelLine: (
    route: 'lagos_accra' | 'lagos_london' | 'round_trip',
    n: number,
    almost: boolean,
  ) => {
    const about = almost ? 'almost ' : '';
    if (route === 'round_trip')
      return `That's ${about}${n} ${n === 1 ? 'round trip' : 'round trips'} between Lagos and London.`;
    const to = route === 'lagos_accra' ? 'Accra' : 'London';
    return `That's ${about}${n} ${n === 1 ? 'flight' : 'flights'} from Lagos to ${to}.`;
  },
  minutesSaid: (n: string) => `You gave ${n} minutes of mentoring this year.`,

  // Member since, when the all-time figures are hidden: the first session's date.
  firstSession: 'Your first session',
  firstSessionOn: (weekday: string, date: string) => `${weekday}, ${date}.`,
  firstSessionSub: 'The day your story on EduFurther started.',
  memberSinceSaid: (monthYear: string) => `You have been on EduFurther since ${monthYear}.`,
  firstSessionSaid: (date: string) => `Your first session on EduFurther was on ${date}.`,

  // Reach.
  reachSaid: (n: number) =>
    `${n} ${n === 1 ? 'mentee' : 'mentees'} trusted you with their academic goals.`,

  returningKicker: 'Came back for more',
  returningSub: (n: number) =>
    n === 1
      ? 'mentee came back for more sessions with you.'
      : 'mentees came back for more sessions with you.',
  returningSaid: (n: number) =>
    `${n} ${n === 1 ? 'mentee' : 'mentees'} came back for more sessions with you.`,

  // Consistency as a calendar (rules.month_view 'calendar').
  calendarMonth: (month: string, days: string) =>
    days ? `${month}: sessions on ${days}` : `${month}: no dates`,
  calendarChart: (parts: string) => `Your sessions by date. ${parts}.`,
  consistencySaid: (n: number, busiest: string) =>
    `You showed up in ${n} ${n === 1 ? 'month' : 'months'} of the year, and ${busiest} was your busiest.`,

  // Rhythm with no guess (rules.day_guess false).
  dayLead: 'The day you mentored most:',
  rhythmSaid: (day: string) => `You mentored most on ${day}.`,

  // Topics (v2): the top topic and its sessions.
  topicSessions: (n: number) => `${n} ${n === 1 ? 'session' : 'sessions'}`,
  topicsSaid: (topic: string, n: number) =>
    `People needed your help most with ${topic}: ${n} ${n === 1 ? 'session' : 'sessions'}.`,
  tileTopTopic: (topic: string) => `sessions on ${topic.toLowerCase()}`,

  // Archetype.
  archetypeSaid: (article: string, word: string, line: string) =>
    `Your mentor signature: ${article ? `${article} ` : ''}${word}. ${line}`,

  // Reviews (v2, in rating's place): stars and a date, never a name.
  tileReviews: 'Reviews',
  reviewStars: (n: number) => `Rated ${n} out of 5`,
  reviewsSaid: (n: number) =>
    n === 1 ? 'A mentee wrote you a review.' : `${n} mentees wrote you reviews.`,

  // Stamps on the envelope, before the archetype.
  stampsKicker: 'Your stamps',
  stampsLead: 'Your year, ',
  stampsEm: 'stamped.',
  stampsSub: 'Every stamp you earned, on one envelope.',
  stampsSaid: (names: string) => `Your stamps: ${names}.`,
} as const;
