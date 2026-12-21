/**
 * The Daily call inside our page (ADR 0016), off by default. On, Join for an
 * EduFurther video session opens `/sessions/{id}/call`; off, the entry route
 * sends the browser to the Daily room as before, and the call page is not
 * found. Read per call so the route's tests can switch it; the build still
 * folds the literal `process.env.NEXT_PUBLIC_*`.
 */
export function dailyEmbedLive(): boolean {
  return process.env.NEXT_PUBLIC_DAILY_EMBED_LIVE === 'true';
}
