import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { helpEnabled } from '@/lib/config/help';
import { HelpScreen } from './_components/HelpScreen';

export const metadata: Metadata = {
  title: 'Help centre',
  description: 'Step-by-step how-tos, with short videos for the trickier parts.',
};

/** `/help` (Help.dc.html): behind NEXT_PUBLIC_HELP_ENABLED; off, not found. */
export default function HelpPage() {
  if (!helpEnabled()) notFound();
  // The screen reads ?q= (useSearchParams), which needs a Suspense boundary.
  return (
    <Suspense>
      <HelpScreen />
    </Suspense>
  );
}
