/**
 * A wrap download's file name, "EduFurther-Wrap-2026-Goodness.pdf": the
 * mentor's first name as plain letters, digits and dashes (accents folded,
 * anything else a dash), or "Mentor" when nothing is left. One rule for the
 * carousel PDF, the letter PNG and a page's PNG (`part`: its scene key,
 * "EduFurther-Wrap-2026-Goodness-minutes.png").
 */
export function wrapFileName(
  year: number,
  first: string,
  ext: 'pdf' | 'png',
  part?: string,
): string {
  const plain = (s: string) =>
    s
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const tail = part && plain(part) ? `-${plain(part)}` : '';
  return `EduFurther-Wrap-${year}-${plain(first) || 'Mentor'}${tail}.${ext}`;
}
