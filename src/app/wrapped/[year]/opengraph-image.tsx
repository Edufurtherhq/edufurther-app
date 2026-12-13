import { ImageResponse } from 'next/og';
import { readPlatformPreviewOnServer } from '@/lib/api/data/platformWrapServer';
import { mockOrigin } from '@/lib/api/data/serverBackend';
import { PLATFORM_WRAP_COPY as C } from '@/lib/copy/platformWrap';
import { OG_SIZE, ogAssets } from '@/lib/og/ogAssets';
import { OG_STACK, OgFrame, OgLines } from '@/lib/og/OgParts';
import { formatCount } from '@/lib/utils/format';

export const alt = C.ogAlt;
export const size = OG_SIZE;
export const contentType = 'image/png';
// Redrawn at most every 30 min, never per crawler hit (Vercel cost rules).
export const revalidate = 1800;
// Nothing is drawn at build: each year on its first request, then cached.
export function generateStaticParams() {
  return [];
}

/**
 * The Platform wrap link's preview (PRD 32; not drawn: the shared preview
 * frame): "EduFurther presents", "EduFurther {year} Wrapped" and the year's
 * mentees, mentors and minutes. Counts only: no name, no photo, nothing
 * fetched but the public read. While the switch is off it is a 404, as the
 * page is; any other failure draws the year's title and the tagline alone.
 */
export default async function Image({ params }: { params: Promise<{ year: string }> }) {
  const raw = (await params).year;
  if (!/^\d{4}$/.test(raw)) return new Response(null, { status: 404 });
  const year = Number(raw);
  const read = await readPlatformPreviewOnServer(year, await mockOrigin());
  if (read.kind === 'off') return new Response(null, { status: 404 });
  const assets = await ogAssets();
  const body =
    read.kind === 'ok'
      ? C.ogFigures(
          formatCount(read.figures.mentees),
          formatCount(read.figures.mentors),
          formatCount(read.figures.minutes),
        )
      : C.ogFallback;

  return new ImageResponse(
    <OgFrame logo={assets.logo} fontFamily={assets.fontFamily}>
      <div style={OG_STACK}>
        <OgLines eyebrow={{ lead: C.ogEyebrow }} title={C.title(year)} body={body} />
      </div>
    </OgFrame>,
    { ...OG_SIZE, fonts: assets.fonts },
  );
}
