import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ADMIN_THANK_YOU_LIVE } from '@/lib/config/adminThankYou';
import { ADMIN_PAGES } from '@/lib/copy/admin';
import { ThankYouScreen } from './_components/ThankYouScreen';

export const metadata: Metadata = { title: ADMIN_PAGES.thankYou.title };

/** Behind ADMIN_THANK_YOU_LIVE until the backend routes are in the spec and live; off, not found. */
export default function AdminThankYouPage() {
  if (!ADMIN_THANK_YOU_LIVE) notFound();
  return <ThankYouScreen />;
}
