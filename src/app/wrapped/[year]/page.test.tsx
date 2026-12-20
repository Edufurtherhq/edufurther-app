import type { PlatformPreviewRead } from '@/lib/api/data/platformWrapServer';

const read = vi.fn<(year: number, origin: string) => Promise<PlatformPreviewRead>>();
vi.mock('@/lib/api/data/platformWrapServer', () => ({
  readPlatformPreviewOnServer: (y: number, o: string) => read(y, o),
}));
vi.mock('@/lib/api/data/serverBackend', () => ({ mockOrigin: async () => 'https://app.test' }));
const notFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
vi.mock('next/navigation', () => ({ notFound: () => notFound() }));
vi.mock('./_components/PlatformWrapScreen', () => ({ PlatformWrapScreen: () => null }));

const page = await import('./page');
const { default: WrappedPage, generateMetadata } = page;
const params = (year: string) => ({ params: Promise.resolve({ year }) });

describe('/wrapped/[year] while the switch is off', () => {
  beforeEach(() => {
    read.mockReset();
    notFound.mockClear();
  });

  it('still renders the screen, so a member who can read it (Preview as user) sees it', async () => {
    read.mockResolvedValue({ kind: 'off' });
    await expect(WrappedPage(params('2026'))).resolves.toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });

  it('a year with no possible edition stays a real 404', async () => {
    read.mockResolvedValue({ kind: 'off' });
    await expect(WrappedPage(params('1999'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('says nothing about the wrap and is not indexed', async () => {
    read.mockResolvedValue({ kind: 'off' });
    const meta = await generateMetadata(params('2026'));
    expect(meta).toEqual({ robots: { index: false, follow: false } });
    expect(JSON.stringify(meta)).not.toMatch(/Wrapped|2026/);
  });

  it('switched on: the page and its share card', async () => {
    read.mockResolvedValue({ kind: 'ok', figures: { mentees: 1, mentors: 1, minutes: 1 } });
    await expect(WrappedPage(params('2026'))).resolves.toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
    const meta = await generateMetadata(params('2026'));
    expect(meta.title).toEqual({ absolute: 'EduFurther 2026 Wrapped' });
  });

  it('a failed read renders nothing and names nothing, so nothing is cached', async () => {
    read.mockResolvedValue({ kind: 'failed' });
    await expect(WrappedPage(params('2026'))).rejects.toThrow('Platform wrap read failed');
    expect(await generateMetadata(params('2026'))).toEqual({});
  });

  it('a year that is not a year is a 404 without a read', async () => {
    await expect(WrappedPage(params('20x6'))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(read).not.toHaveBeenCalled();
  });

  it('renders per request: never asks for a static or cached page', () => {
    // The root layout reads headers, so ISR fails in production (DYNAMIC_SERVER_USAGE).
    expect(page).not.toHaveProperty('revalidate');
    expect(page).not.toHaveProperty('generateStaticParams');
    expect(page).not.toHaveProperty('dynamic');
  });
});
