'use client';

import { useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { patchQuery, type QueryPatch } from '@/lib/utils/queryParams';

/**
 * `/messages?with={personId}` is the open chat and `?settings=1` opens Message
 * emails (the emails' "Turn off these emails" link). Every other param (the dev
 * `mockViewer`, for one) is kept as it is.
 */
export function useMessagesUrl() {
  const pathname = usePathname();
  const params = useSearchParams();
  const withId = params.get('with') || null;
  const settings = params.get('settings') === '1';

  const go = useCallback(
    (patch: QueryPatch, how: 'push' | 'replace') => patchQuery(pathname, params, patch, how),
    [params, pathname],
  );

  return {
    withId,
    settings,
    /**
     * Opens a chat. On phones it is a step forward (Back returns to the list),
     * so it's pushed; on desktop switching chats replaces.
     */
    openChat: useCallback(
      (id: string, push: boolean) => go({ with: id }, push ? 'push' : 'replace'),
      [go],
    ),
    closeChat: useCallback(() => go({ with: null }, 'replace'), [go]),
    dropSettings: useCallback(() => go({ settings: null }, 'replace'), [go]),
  };
}
