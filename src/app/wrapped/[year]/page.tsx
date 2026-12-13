import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { readPlatformPreviewOnServer } from '@/lib/api/data/platformWrapServer';
import { mockOrigin } from '@/lib/api/data/serverBackend';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { PlatformWrapScreen } from './_components/PlatformWrapScreen';

type Params = { params: Promise<{ year: string }> };

/**
 * Re-read at most every 5 minutes: the switch flipping on (launch) or off
 * reaches visitors and link previews within minutes, while a crawler burst
 * still costs one backend read (Vercel cost rules). Never cached forever.
 */
export const revalidate = 300;
// Nothing is rendered at build: each year on its first request.
export function generateStaticParams() {
  return [];
}

/** A year as the address has it: four digits, nothing else. */
const yearOf = (v: string) => (/^\d{4}$/.test(v) ? Number(v) : null);

/**
 * The public read for `year`, once per request, shared by the metadata and the
 * page: `ok` (switched on), `off` (the server's 404) or `failed`.
 */
const readSwitch = cache(
  async (year: number) => (await readPlatformPreviewOnServer(year, await mockOrigin())).kind,
);

/**
 * The share card's words. The words are the same for every visitor and name
 * no one; the picture is opengraph-image.tsx (figures only). While the switch
 * is off, or the read fails, there are none: the wrap's name must not show before it goes live.
 */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const year = yearOf((await params).year);
  if (year === null || (await readSwitch(year)) !== 'ok') return {};
  const title = C.title(year);
  const description = C.description(year);
  return {
    // Absolute: the name already says EduFurther (no "· EduFurther" after it).
    title: { absolute: title },
    description,
    openGraph: { title, description, type: 'website', url: `/wrapped/${year}` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/**
 * The Platform wrap (PRD 32 PR 7): EduFurther's year, at one address for
 * everyone, signed in or not (loginRequired's public pages). Standalone: no
 * app shell. While the backend's switch is off the page is a real 404 (status
 * and all), so nothing about the wrap reaches a visitor or a link preview.
 */
export default async function WrappedPage({ params }: Params) {
  const year = yearOf((await params).year);
  if (year === null) notFound();
  const state = await readSwitch(year);
  if (state === 'off') notFound();
  // A failed read proves nothing either way: throw rather than render, so the
  // cache keeps the last good page (or the visitor gets the error page) and a
  // switched-off wrap's name is never cached from a backend hiccup.
  if (state === 'failed') throw new Error('Platform wrap read failed');
  return <PlatformWrapScreen year={year} />;
}
