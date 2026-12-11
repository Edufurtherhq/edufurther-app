import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { helpEnabled } from '@/lib/config/help';
import { FeatureRequestsScreen } from './_components/FeatureRequestsScreen';

export const metadata: Metadata = {
  title: 'Feature requests',
  description: 'Vote for what you want next, or ask for something new.',
};

/**
 * `/help/requests` (Feature requests.dc.html): behind NEXT_PUBLIC_HELP_ENABLED;
 * off, not found. `?new=1` (Help's "Request a feature") opens the form.
 */
export default async function FeatureRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string | string[] }>;
}) {
  if (!helpEnabled()) notFound();
  const { new: asked } = await searchParams;
  return <FeatureRequestsScreen startWithForm={asked === '1'} />;
}
