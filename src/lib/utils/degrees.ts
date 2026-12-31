/** The degree list the education form offers (ProfileItemModal.dc.html). */
export const DEGREES = ['PhD', 'MSc', 'MA', 'MBA', 'MPH', 'MEng', 'BSc', 'BA', 'Other'] as const;

/** The live catalog's degree level codes (GET /catalog/degree-levels), stated once: a wrong one won't compile. */
export type DegreeLevelCode = 'diploma' | 'bachelors' | 'masters' | 'doctorate';

/**
 * The catalog degree level each one sits under (backend reply: the label is
 * the degree abbreviation; the level is derived). "Other": neither is said.
 */
const LEVEL: Record<string, DegreeLevelCode | null> = {
  PhD: 'doctorate',
  MSc: 'masters',
  MA: 'masters',
  MPH: 'masters',
  MEng: 'masters',
  MBA: 'masters',
  BSc: 'bachelors',
  BA: 'bachelors',
  Other: null,
};

/** The level code for a degree the form offers; undefined for one it doesn't. */
export const levelCodeFor = (degree: string): DegreeLevelCode | null | undefined => LEVEL[degree];

/** The form's degree for a saved abbreviation: as saved, or "Other" when there's none. */
export const degreeFromSaved = (abbreviation: string | null | undefined) =>
  abbreviation?.trim() || 'Other';

/**
 * A year as the API's date. The form only asks for years (backend: send
 * YYYY-01-01); a saved date keeps its month and day while its year is unchanged.
 */
export function yearToDate(year: number, saved: string | null): string {
  if (saved && Number(saved.slice(0, 4)) === year) return saved;
  return `${year}-01-01`;
}

type DegreeFields = { degree_abbreviation: string | null; degree_level_id: string | null };

/**
 * What an edit sends: only the fields that changed, and a changed degree always
 * with its level. Left out, the server reads the level from the abbreviation,
 * and one its list doesn't hold ("MPH", "Master’s") would clear it.
 */
export function educationPatch<T extends DegreeFields>(before: T, after: T): Partial<T> {
  const patch = Object.fromEntries(
    Object.entries(after).filter(([k, v]) => v !== before[k as keyof T]),
  ) as Partial<T>;
  if ('degree_abbreviation' in patch) patch.degree_level_id = after.degree_level_id;
  return patch;
}
