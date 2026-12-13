import type { PlatformPreviewRead } from '@/lib/api/data/platformWrapServer';
import { drawn, lastDrawn } from '@/lib/og/_test/ogHarness';

const read = vi.fn<(year: number, origin: string) => Promise<PlatformPreviewRead>>();
vi.mock('@/lib/api/data/platformWrapServer', () => ({
  readPlatformPreviewOnServer: (y: number, o: string) => read(y, o),
}));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: 'app.test' }) }));
vi.mock('next/og', async () => (await import('@/lib/og/_test/ogHarness')).nextOg);
vi.mock('@/lib/og/ogAssets', async (orig) => ({
  ...(await orig<typeof import('@/lib/og/ogAssets')>()),
  ...(await import('@/lib/og/_test/ogHarness')).assetStubs,
}));

const { default: Image } = await import('./opengraph-image');
const draw = (year: string) => Image({ params: Promise.resolve({ year }) });

describe('Platform wrap opengraph-image', () => {
  beforeEach(() => {
    read.mockReset();
    drawn.length = 0;
  });

  it('draws the year and its counts', async () => {
    read.mockResolvedValue({ kind: 'ok', figures: { mentees: 1240, mentors: 86, minutes: 52300 } });
    await draw('2026');
    expect(read).toHaveBeenCalledWith(2026, expect.any(String));
    const html = lastDrawn();
    expect(html).toContain('EduFurther presents');
    expect(html).toContain('EduFurther 2026 Wrapped');
    expect(html).toContain('1,240 mentees, 86 mentors, 52,300 minutes of mentoring.');
  });

  it('switched off: a 404, as the page is, and nothing drawn', async () => {
    read.mockResolvedValue({ kind: 'off' });
    const res = (await draw('2026')) as Response;
    expect(res.status).toBe(404);
    expect(drawn).toHaveLength(0);
  });

  it('a year that is not a year is a 404 without a read', async () => {
    const res = (await draw('20x6')) as Response;
    expect(res.status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });

  it('any other failure draws the title and the tagline', async () => {
    read.mockResolvedValue({ kind: 'failed' });
    await draw('2026');
    const html = lastDrawn();
    expect(html).toContain('EduFurther 2026 Wrapped');
    expect(html).toContain('A year of getting further, together.');
  });
});
