'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import { replaceQuery } from '@/lib/utils/replaceQuery';
import { withoutWrapQuery, wrapEntry, wrapYear } from '@/lib/utils/wrapQuery';

// The letter, its scenes, fonts and sound load only when it opens: a Home
// visit without ?wrap downloads none of it (ADR 0015, performance budget).
const WrapLetterDialog = lazyPart(
  () => import('./_shell/WrapLetterDialog').then((m) => m.WrapLetterDialog),
  { close: (p) => p.onClose(), onDemand: true },
);

/**
 * Opens the year-end letter over Mentor Home when the URL asks for it
 * (/dashboard?wrap=2026, PRD 32). Closing takes the query off, so Back and a
 * reload don't reopen it. Reads the query: render it inside a Suspense boundary.
 */
export function WrapLetterFromUrl({ userId }: { userId: string }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const year = wrapYear(params);
  if (year === null) return null;
  return (
    <WrapLetterDialog
      userId={userId}
      year={year}
      entry={wrapEntry(params)}
      onClose={() =>
        replaceQuery(withoutWrapQuery(pathname, new URLSearchParams(window.location.search)))
      }
    />
  );
}
