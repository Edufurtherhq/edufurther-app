'use client';

import { useEffect, useRef } from 'react';

/**
 * The tab's title, set from the page once its data is in: `title`, or the
 * route's own (its metadata) when null, with `prefix` before it ("Moved to
 * Google Meet · ", decision 392). The route's own title is read once, on the
 * first run, so dropping the prefix puts it back as it was.
 */
export function useTabTitle(title: string | null, prefix = ''): void {
  const own = useRef<string | null>(null);
  useEffect(() => {
    if (own.current === null) own.current = document.title;
    // Nothing of ours to say yet: leave the route's title alone.
    if (title === null && !prefix) {
      document.title = own.current;
      return;
    }
    document.title = `${prefix}${title ?? own.current}`;
  }, [title, prefix]);
}
