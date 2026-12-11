'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { keepMockViewer } from '@/lib/utils/mockViewerParam';
import { keepWrapQuery } from '@/lib/utils/wrapQuery';

/**
 * Replaces the URL with `to` once it is set (null: stay). Every redirect a
 * page makes on the viewer's behalf (the role redirect, the setup detour)
 * goes through here, so a dev `?mockViewer=` survives it, and so does the
 * year-end letter's `?wrap=` (its link may land on the other role's home).
 */
export function useReplaceTo(to: string | null): void {
  const router = useRouter();
  useEffect(() => {
    if (!to) return;
    const here = new URLSearchParams(window.location.search);
    router.replace(keepMockViewer(keepWrapQuery(to, here)));
  }, [to, router]);
}
