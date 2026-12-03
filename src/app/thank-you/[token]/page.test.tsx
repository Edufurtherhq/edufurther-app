import type { Metadata } from 'next';

const notFound = vi.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
vi.mock('next/navigation', () => ({ notFound: () => notFound() }));
vi.mock('./_components/ThankYouScreen', () => ({ ThankYouScreen: () => null }));

async function load(flag: string | undefined) {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_THANK_YOU_UPLOAD_ENABLED', flag ?? '');
  return import('./page');
}

afterEach(() => {
  vi.unstubAllEnvs();
  notFound.mockClear();
});

describe('/thank-you/[token] page', () => {
  it('flag off: not found', async () => {
    const { default: Page } = await load(undefined);
    await expect(Page({ params: Promise.resolve({ token: 't' }) })).rejects.toThrow(
      'NEXT_NOT_FOUND',
    );
  });

  it('flag on: the screen, given the token', async () => {
    const { default: Page } = await load('true');
    const el = await Page({ params: Promise.resolve({ token: 't-1' }) });
    expect(notFound).not.toHaveBeenCalled();
    expect(el.props).toEqual({ token: 't-1' });
  });

  it('never indexed, and sends no Referer (the path is the credential)', async () => {
    const { metadata } = (await load('true')) as { metadata: Metadata };
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.referrer).toBe('no-referrer');
  });
});
