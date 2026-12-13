import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { PlatformWrapScreen } from './_components/PlatformWrapScreen';

type Params = { params: Promise<{ year: string }> };

/** A year as the address has it: four digits, nothing else. */
const yearOf = (v: string) => (/^\d{4}$/.test(v) ? Number(v) : null);

/**
 * The share card's words. The words are the same for every visitor and name
 * no one; the picture is opengraph-image.tsx (figures only).
 */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const year = yearOf((await params).year);
  if (year === null) return {};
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
 * app shell. While the backend's switch is off the page is the 404.
 */
export default async function WrappedPage({ params }: Params) {
  const year = yearOf((await params).year);
  if (year === null) notFound();
  return <PlatformWrapScreen year={year} />;
}
