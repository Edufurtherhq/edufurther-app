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
  },

  // Page 1, the letter.
  letterKicker: (year: number) => `EduFurther · Mentor Wrap ${year}`,
  recommend: 'It is my privilege to recommend ',
  /** The founding chip: the slot-1 stamp's own name and line. */
  chip: (name: string, sub: string) => `${name} · ${sub}`,
  swipe: 'Swipe →',

  // Page 2, minutes.
  minutesGiven: 'minutes given to students preparing to study abroad.',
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

  // Page 5, rhythm.
  rhythmKicker: 'Mentoring rhythm',
  favouriteAsk: (first: string) => `${possessive(first)} favourite day to mentor?`,
  /** "A third of Goodness's sessions (33%) happened on a Wednesday." */
  dayShare: (fraction: string | null, pct: number, day: string, first: string) =>
    fraction
      ? {
          lead: `${fraction} of ${possessive(first)} sessions `,
          pct: `(${pct}%)`,
          rest: ` happened on a ${day}.`,
        }
      : {
          lead: '',
          pct: `${pct}%`,
          rest: ` of ${possessive(first)} sessions happened on a ${day}.`,
        },
  /** "That makes Goodness a " + the stamp's name in italic. */
  makes: (first: string, stamp: string) => `That makes ${first} ${articleFor(stamp)} `,
} as const;
