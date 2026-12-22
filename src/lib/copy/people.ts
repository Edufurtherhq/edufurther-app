/**
 * What a person is called when there is no name to show. Kept tiny and
 * import-free: the data mappers that read it ship in nearly every page's
 * bundle, so a larger copy module here would ride along (page-review JS budget).
 */

/** A mentor card's name when the mentor has none on file (Explore, the profile). */
export const MENTOR_NAME_FALLBACK = 'EduFurther mentor';

/** A mentor the mentee has met, on Home's "Book again" list, when no name came back. */
export const MET_MENTOR_FALLBACK = 'Your mentor';
