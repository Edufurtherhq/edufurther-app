import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { readPlatformPreviewOnServer } from '@/lib/api/data/platformWrapServer';
import { mockOrigin } from '@/lib/api/data/serverBackend';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { PlatformWrapScreen } from './_components/PlatformWrapScreen';

type Params = { params: Promise<{ year: string }> };

/*
 * No `revalidate` and no `generateStaticParams`: the root layout reads the
 * request's headers, so every page here renders per request. Each visit reads
 * the switch afresh: a flip reaches visitors at once and nothing about the
 * wrap is ever cached. (Asking for ISR here fails as DYNAMIC_SERVER_USAGE.)
 */

/** The first Platform wrap is 2026; next year's may be previewed before launch. */
const FIRST_WRAP_YEAR = 2026;
const maybeEdition = (year: number) =>
  year >= FIRST_WRAP_YEAR && year <= new Date().getUTCFullYear() + 1;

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
  if (year === null) return {};
  const state = await readSwitch(year);
  // Off: no words about the wrap, and not indexed (the page may still open
  // for a member who can read it, such as an admin's Preview as user).
  if (state === 'off') return { robots: { index: false, follow: false } };
  if (state !== 'ok') return {};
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
 * app shell. While the public read is off (before launch), the server can't
 * tell who is asking: an admin's Preview as user lives in the tab, not the
 * request. So the page still renders, and the screen reads as the viewer: a
 * member whose /wraps/current lists the edition (a preview before launch)
 * sees it; everyone else gets the screen's not-found, noindex, with no words
 * about the wrap in the page or its metadata.
 */
export default async function WrappedPage({ params }: Params) {
  const year = yearOf((await params).year);
  if (year === null) notFound();
  const state = await readSwitch(year);
  // A failed read proves nothing either way: throw rather than render, so the
  // cache keeps the last good page (or the visitor gets the error page) and a
  // switched-off wrap's name is never cached from a backend hiccup.
  if (state === 'failed') throw new Error('Platform wrap read failed');
  // Off: only a year that can have an edition opens (for an admin's Preview);
  // any other year stays a real 404.
  if (state === 'off' && !maybeEdition(year)) notFound();
  return <PlatformWrapScreen year={year} prelaunch={state === 'off'} />;
}
