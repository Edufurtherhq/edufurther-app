import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { helpEnabled } from '@/lib/config/help';
import { WhatsNewScreen } from './_components/WhatsNewScreen';

export const metadata: Metadata = {
  title: 'What’s new',
  description: 'Updates to EduFurther and what we’re working on.',
};

/** `/help/whats-new` (Whats new.dc.html): behind the Help flag; off, not found. */
export default function WhatsNewPage() {
  if (!helpEnabled()) notFound();
  // The screen reads ?from= (useSearchParams): inside a boundary.
  return (
    <Suspense>
      <WhatsNewScreen />
    </Suspense>
  );
}
