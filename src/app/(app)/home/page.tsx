import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MenteeHomeGate } from './_components/MenteeHomeGate';

export const metadata: Metadata = {
  title: 'Home',
  description: 'Your next session and your progress on your grad school applications.',
};

export default function HomePage() {
  // Home reads ?invite=open (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <MenteeHomeGate />
    </Suspense>
  );
}
