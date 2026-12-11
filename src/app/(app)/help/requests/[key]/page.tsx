import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { helpEnabled } from '@/lib/config/help';
import { safeDecode } from '@/lib/utils/text';
import { RequestDetailScreen } from '../_components/RequestDetailScreen';

export const metadata: Metadata = { title: 'Feature requests' };

/** `/help/requests/{key}`: one feature request and its comments. */
export default async function FeatureRequestPage({ params }: { params: Promise<{ key: string }> }) {
  if (!helpEnabled()) notFound();
  const { key: raw } = await params;
  // A malformed %-sequence must not crash the render: the route answers 404 and the page says so.
  return <RequestDetailScreen requestKey={safeDecode(raw) ?? raw} />;
}
