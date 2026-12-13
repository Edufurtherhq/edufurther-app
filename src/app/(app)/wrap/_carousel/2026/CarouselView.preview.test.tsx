import { fireEvent, render, screen } from '@testing-library/react';
import { resetForTests, setBlocked, setConsent, type Sink } from '@/lib/analytics/track';
import { isPreviewing, previewStore, resetPreviewStoreForTests } from '@/lib/api/data/previewStore';
import { goodness } from '../../_scenes/2026/sceneTestKit';
import { resolvePages } from '../types';
import { CarouselView } from './CarouselView';
import { CAROUSEL_2026 } from './registry';

/** Every page drawn in turn, two frames each: longer than findBy's 1 s default. */
const SLOW = { timeout: 8000 };

/**
 * Preview as user (PRD 27): an admin looking at a mentor's carousel sends
 * nothing as them. The real track() with the app's preview guard and a sink,
 * and fetch watched: the board must make no write and count nothing.
 */
// The capture needs a real browser: its seam answers with a tiny real JPEG.
vi.mock('@/lib/vendor/screenshot', () => ({
  captureImage: async () =>
    new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x05, 0x46, 0x04, 0x38, 0x03, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0xff, 0xd9,
    ]),
}));
vi.mock('@/lib/utils/download', () => ({ downloadFile: () => {} }));
const fetchSpy = vi.fn<typeof fetch>(async () => new Response('{}'));
vi.stubGlobal('fetch', fetchSpy);
const sink: Sink = { capture: vi.fn(), identify: vi.fn(), reset: vi.fn() };

async function drive() {
  const l = goodness();
  const pages = resolvePages(CAROUSEL_2026, l.carouselPages, l);
  render(<CarouselView letter={l} pages={pages} reduced onBack={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  fireEvent.click(screen.getAllByRole('button', { name: /^Show page/ })[2]!);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Edited.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Copy post text' }));
  await screen.findByText('Post text copied');
  fireEvent.click(screen.getByRole('button', { name: 'Download carousel PDF' }));
  await screen.findByText(/Carousel saved/, undefined, SLOW);
}

beforeEach(() => {
  resetForTests();
  resetPreviewStoreForTests();
  sessionStorage.clear();
  fetchSpy.mockClear();
  vi.mocked(sink.capture).mockClear();
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} },
    configurable: true,
  });
  setBlocked(isPreviewing);
  setConsent(true, sink);
});

const writes = () =>
  fetchSpy.mock.calls.filter(([input, init]) => {
    const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
    return method.toUpperCase() !== 'GET';
  });

describe('CarouselView in a preview', () => {
  it('outside a preview, Copy is counted (the guard is what stops it below)', async () => {
    await drive();
    expect(sink.capture).toHaveBeenCalledWith('wrap_carousel_opened', {
      edition: expect.any(String),
    });
    expect(sink.capture).toHaveBeenCalledWith('wrap_post_copied', expect.any(Object));
    expect(sink.capture).toHaveBeenCalledWith('wrap_carousel_downloaded', expect.any(Object));
  });

  it('previewing: no non-GET request and no track call', async () => {
    previewStore.started(
      's-1',
      {
        id: 'u-1',
        email: 'mentor@example.com',
        name: 'Goodness Ajamu',
        firstName: 'Goodness',
        initials: 'GA',
        role: 'mentor',
      },
      { revealed: false, canReveal: false },
      '/admin/mentors',
    );
    expect(isPreviewing()).toBe(true);
    await drive();
    expect(writes()).toHaveLength(0);
    expect(sink.capture).not.toHaveBeenCalled();
  });
});
