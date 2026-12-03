import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ADMIN_THANK_YOU_LIVE } from '@/lib/config/adminThankYou';
import { ADMIN_PAGES } from '@/lib/copy/admin';
import { ThankYouScreen } from '../_components/ThankYouScreen';

export const metadata: Metadata = { title: ADMIN_PAGES.thankYou.title };

/**
 * /admin/thank-you-videos/{id}: the same screen with that video's review open
 * (the review team's emails link here). The screen reads the id from the
 * address, so opening and closing a review never reloads the page.
 */
export default function AdminThankYouVideoPage() {
  if (!ADMIN_THANK_YOU_LIVE) notFound();
  return <ThankYouScreen />;
}
