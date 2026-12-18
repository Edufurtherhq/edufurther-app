import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SESSIONS_PAGE } from '@/lib/copy/adminSessions';
import { AdminSessionsScreen } from './_components/AdminSessionsScreen';

export const metadata: Metadata = { title: SESSIONS_PAGE.title };

export default function AdminSessionsPage() {
  // The screen reads ?session= (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <AdminSessionsScreen />
    </Suspense>
  );
}
