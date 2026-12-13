/**
 * Mentor Home's way into the letter (PRD 32, Main.dc.html): the banner, the
 * slim bar after "Remind me later", and the plain Platform wrap link. The
 * banner's body comes from the edition (`banner.body`), never from here.
 *
 * Its own module, apart from WRAP_COPY: Home loads it eagerly, and a shared
 * module would put the whole letter's copy in Home's first load.
 */
export const WRAP_HOME_COPY = {
  badge: 'New',
  eyebrow: (year: number) => `EduFurther Mentor Wrap ${year}`,
  gotMail: (first: string) => `${first}, you’ve got `,
  mail: 'mail.',
  open: 'Open your letter',
  later: 'Remind me later',
  to: 'To',
  slimTitle: (year: number) => `Your ${year} letter is waiting.`,
  slimBody: 'Open it whenever you’re ready.',
  platform: (year: number) => `See EduFurther’s ${year} Wrapped`,
} as const;
