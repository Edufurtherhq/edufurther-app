import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { THANK_YOU_UPLOAD_LIVE } from '@/lib/config/thankYou';
import { THANK_YOU_COPY } from '@/lib/copy/thankYou';
import { ThankYouScreen } from './_components/ThankYouScreen';

/**
 * noindex, and no Referer at all from this page: the path holds the token
 * (the credential), and every call it makes, to our API or the video host,
 * would otherwise carry it in the header.
 */
export const metadata: Metadata = {
  title: THANK_YOU_COPY.pageTitle,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * The thank-you video upload (decision 372; Thank You Video.dc.html): the
 * link in the mentee's email. Public (the token is the credential), standalone
 * (no app shell), behind THANK_YOU_UPLOAD_LIVE. The token is never rendered.
 */
export default async function ThankYouPage({ params }: { params: Promise<{ token: string }> }) {
  if (!THANK_YOU_UPLOAD_LIVE) notFound();
  const { token } = await params;
  return <ThankYouScreen token={token} />;
}
