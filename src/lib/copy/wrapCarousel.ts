/**
 * The mentor's LinkedIn carousel (PRD 32, CarouselV2/V3.dc.html). Its pages
 * speak about the mentor to the people they share it with, so every line
 * names them: the design's pronoun slots are written name-only (PRD item 103).
 * Every number comes from the letter; the content file's own words (stamps,
 * archetype, the post text) come from the edition, never from here.
 */

/** "Goodness" → "Goodness's"; the house style adds 's after every name. */
export const possessive = (name: string) => `${name}'s`;

/** "a Midweek MVP", "an Early Believer": the article for a stamp's name. */
export const articleFor = (word: string) => (/^[aeiou]/i.test(word.trim()) ? 'an' : 'a');

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const WRAP_CAROUSEL_COPY = {
  /** Every page's footer: "Goodness · 2026 · 3/9". */
  footer: (first: string, year: number, n: number, of: number) => `${first} · ${year} · ${n}/${of}`,
  logo: 'EduFurther',
  /** Each page's name, for a screen reader: "Page 2 of 9: Minutes". */
  pageOf: (n: number, of: number, label: string) => `Page ${n} of ${of}: ${label}`,
  label: {
    letter: 'Letter',
    minutes: 'Minutes',
    reach: 'Mentees',
    consistency: 'Consistency',
    rhythm: 'Rhythm',
    share: 'Share',
    topics: 'Topics',
    rating: 'Rating',
    archetype: 'Signature',
    ps: 'P.S.',
  },

  // Page 1, the letter.
  letterKicker: (year: number) => `EduFurther · Mentor Wrap ${year}`,
  recommend: 'It is my privilege to recommend ',
  /** The founding chip: the slot-1 stamp's own name and line. */
  chip: (name: string, sub: string) => `${name} · ${sub}`,
  swipe: 'Swipe →',

  // Page 2, minutes.
  minutesGiven: 'minutes given to students applying to grad school.',
  /** Under the blocks: "university lectures, 90 minutes each." */
  unitsEach: (label: string, minutes: string) => `${label}, ${minutes} minutes each.`,
  /** Under the cards: "3 class periods of Muhammad's own, given to someone else's future." */
  unitsOwn: (n: string, label: string, first: string) =>
    `${n} ${label} of ${possessive(first)} own, given to someone else's future.`,
  unitsChart: (n: string, label: string) => `The same time as ${n} ${label}`,

  // Page 3, mentees.
  trusted: (n: number, first: string) =>
    `${plural(n, 'mentee', 'mentees')} trusted ${first} with their academic goals.`,
  cameBackRest: ' for more sessions.',

  // Page 4, consistency.
  showedUp: (n: number, first: string) =>
    `${plural(n, 'month', 'months')} of the year, ${first} showed up.`,
  monthsChart: (first: string, parts: string) =>
    `${possessive(first)} sessions by month: ${parts}.`,
  calendarChart: (first: string, parts: string) =>
    `${possessive(first)} sessions by date. ${parts}.`,
  busiest: (month: string, first: string) => `${month} was ${possessive(first)} busiest month.`,
  busiestMonths: (months: string, first: string) =>
    `${months} were ${possessive(first)} busiest months.`,
  steadyPace: (n: number, first: string) =>
    `${first} kept a steady pace: ${n} ${n === 1 ? 'session' : 'sessions'} every active month.`,
  steadyMonths: (n: number, months: number, first: string) =>
    `${first} kept a steady pace: ${n} ${n === 1 ? 'session' : 'sessions'} a month, in ${months} different months.`,

  // Page 5, rhythm.
  rhythmKicker: 'Mentoring rhythm',
  favouriteAsk: (first: string) => `${possessive(first)} favourite day to mentor?`,
  /** "A third of Goodness's sessions (33%) happened on Wednesdays." */
  dayShare: (fraction: string | null, pct: number, day: string, first: string) =>
    fraction
      ? {
          lead: `${fraction} of ${possessive(first)} sessions `,
          pct: `(${pct}%)`,
          rest: ` happened on ${day}s.`,
        }
      : {
          lead: '',
          pct: `${pct}%`,
          rest: ` of ${possessive(first)} sessions happened on ${day}s.`,
        },
  /** One session in the year: the day, with no count or share (owner, 17 Dec). */
  daySingle: (day: string, first: string) =>
    `${possessive(first)} session this year was on a ${day}.`,
  /** "That makes Goodness a " + the stamp's name in italic. */
  makes: (first: string, stamp: string) => `That makes ${first} ${articleFor(stamp)} `,

  // Page 6, share (v1 and active v2 mentors).
  shareKicker: 'Share of all mentoring',
  shareOf: (first: string) => `of all mentoring time on EduFurther was ${possessive(first)}.`,
  sharePie: (pct: string, first: string) =>
    `Pie chart: ${possessive(first)} slice is ${pct}% of all mentoring time`,
  /** "1 in every 3" (marked) + " minutes of mentoring.": the letter's shareMeans, split where the design marks it. */
  oneInEvery: (n: number) => `1 in every ${n}`,
  shareMeansTail: ' minutes of mentoring.',
  topOf: (pct: number) => `Top ${pct}% of mentors`,

  // Page 6, topics (when the backend sends topics in share's place).
  topicsKicker: 'What mentees needed most',
  /** v1: "80%" then "of Muhammad's sessions were on document preparation." */
  topicsPct: (first: string, topic: string) => `of ${possessive(first)} sessions were on ${topic}.`,
  /** v2: the top topic's sessions, never a percentage: "15" then "of Adaeze's sessions were on…". */
  topicsCount: (n: number, first: string, topic: string) =>
    `of ${possessive(first)} sessions ${n === 1 ? 'was' : 'were'} on ${topic}.`,
  topicsChart: (parts: string) => `Sessions by topic: ${parts}.`,
  topicPart: (topic: string, pct: number) => `${topic} ${pct}%`,

  // Page 7, rating. Year-neutral (owner, 12 Dec): reviews count from any year.
  ratingKicker: 'In their words',

  // Page 8, the archetype.
  signature: (first: string, year: number) =>
    `${possessive(first)} EduFurther ${year} mentor signature`,

  // Page 9, the P.S.
  psAsk: (year: number) => `Applying to fully funded grad school abroad in ${year}?`,
  psBook: 'I mentor on EduFurther. Book a session with me.',
} as const;

/** The carousel board in the letter dialog (CarouselV2/V3.dc.html, around the pages). */
export const WRAP_BOARD_COPY = {
  back: 'Back to your letter',
  kicker: 'LinkedIn carousel',
  /** "Goodness's 2026, page by page." */
  title: (first: string, year: number) => ({
    lead: `${possessive(first)} ${year}, `,
    ital: 'page by page.',
  }),
  /** The carousel as a whole, for a screen reader. */
  region: (first: string) => `${possessive(first)} LinkedIn carousel`,
  counter: (n: number) => `${n} ${plural(n, 'page', 'pages')} · 1080 × 1350 px.`,
  /** After the counter, when they can download. */
  counterDownload: ' Download the PDF and post it on LinkedIn as a document.',
  download: 'Download carousel PDF',
  preparing: (n: number, of: number) => `Preparing page ${n} of ${of}`,
  saved: (n: number) => `Carousel saved · ${n} ${plural(n, 'page', 'pages')}, 1080 × 1350 PDF`,
  downloadFailed: "Couldn't make the PDF. Try again.",
  howTo: 'On LinkedIn: Start a post → Add a document → upload the PDF → paste the text.',
  prev: 'Previous page',
  next: 'Next page',
  allPages: 'All pages',
  showPage: (n: number, label: string) => `Show page ${n}: ${label}`,
  postLabel: 'Post text · edit before posting',
  copy: 'Copy post text',
  copied: 'Post text copied',
  /** The clipboard said no: the text is selected for them instead. */
  copyFailed: "Couldn't copy. The text is selected, so press Ctrl+C (⌘C on a Mac).",
} as const;

/**
 * The archetype's line as the carousel says it (CarouselV2/V3): the
 * server's line speaks to the mentor ("you were already there"); a public
 * page speaks about them, by name. Keyed by the archetype's key; an unknown
 * key keeps only the server line's sentences that don't say "you".
 */
const ARCHETYPE_LINES: Readonly<Record<string, (first: string) => string>> = {
  anchor: () => 'The steady presence the whole community leans on.',
  trusted_guide: () =>
    'The mentor students come back to, because the first conversation was only the beginning.',
  steady_hand: (first) => `Month after month, ${first} kept showing up.`,
  all_rounder: (first) =>
    `The essay, the school, the funding: whatever the question, ${first} found a way through.`,
  wordsmith: () => 'Helping students find the right words when the words matter most.',
  pathfinder: () => 'Helping students see where they could go, and how to get there.',
};

export function archetypeLine(key: string | null, serverLine: string, first: string): string {
  const own = key ? ARCHETYPE_LINES[key] : undefined;
  if (own) return own(first);
  return (serverLine.match(/[^.!?]+[.!?]*/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => s && !/\byou(r|rs)?\b/i.test(s))
    .join(' ');
}
