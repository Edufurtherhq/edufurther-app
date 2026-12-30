import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExploreScreen } from './_components/ExploreScreen';

export const metadata: Metadata = {
  title: 'Find a mentor',
  description: 'Find a mentor who has been through grad school applications.',
};

export default function ExplorePage() {
  // The screen reads ?q= and ?country= (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <ExploreScreen />
    </Suspense>
  );
}
