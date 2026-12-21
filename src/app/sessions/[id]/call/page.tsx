import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dailyEmbedLive } from '@/lib/config/dailyEmbed';
import { safeDecode } from '@/lib/utils/text';
import { CallScreen } from './_components/CallScreen';

export const metadata: Metadata = {
  title: 'Your call',
  description: 'Your EduFurther video call.',
};

/** `/sessions/{id}/call`: an EduFurther video call inside our page (ADR 0016). Not found while the flag is off. */
export default async function SessionCallPage({ params }: { params: Promise<{ id: string }> }) {
  if (!dailyEmbedLive()) notFound();
  const { id: raw } = await params;
  // A malformed %-sequence must not crash the render; the API answers it as not found.
  const id = safeDecode(raw) ?? raw;
  return <CallScreen key={id} id={id} />;
}
