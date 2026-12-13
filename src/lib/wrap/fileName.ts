/**
 * A wrap download's file name, "EduFurther-Wrap-2026-Goodness.pdf": the
 * mentor's first name as plain letters, digits and dashes (accents folded,
 * anything else a dash), or "Mentor" when nothing is left. One rule for the
 * carousel PDF and the letter PNG.
 */
export function wrapFileName(year: number, first: string, ext: 'pdf' | 'png'): string {
  const safe = first
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `EduFurther-Wrap-${year}-${safe || 'Mentor'}.${ext}`;
}
