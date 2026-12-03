import { render, screen, within } from '@testing-library/react';
import type { ThankYouVideo } from '@/lib/api/data/adminThankYou';

// The real next/dynamic (vitest.setup makes it eager), and a player whose
// code never arrives: lazyPart's loading stand-in is what shows.
vi.mock('next/dynamic', async () => {
  const mod = (await import('next/dist/shared/lib/app-dynamic')) as { default: unknown };
  return { default: mod.default };
});
vi.mock('@/lib/vendor/mux/VideoPlayer', () => new Promise(() => {}));

const { ReviewDialog } = await import('./ReviewDialog');

const video = {
  id: '0a1b2c3d-0000-4000-8000-000000000001',
  status: 'uploaded',
  hasClip: true,
  mentee: 'Chiamaka O.',
  reason: null,
} as unknown as ThankYouVideo;

it('while the player’s code loads, the spinner is a named status, like the token’s', async () => {
  render(
    <ReviewDialog
      video={video}
      title="Chiamaka O. to Ada"
      subtitle="To review"
      playback={{
        data: { playbackId: 'pb', token: 'eyJ.t', expiresAt: '2099-01-01T00:00:00Z' },
        failed: false,
        onRetry: vi.fn(),
      }}
      pending={null}
      error={null}
      settled={false}
      onApprove={vi.fn()}
      onReject={vi.fn()}
      onDelete={vi.fn()}
      onClose={vi.fn()}
    />,
  );
  const status = await screen.findByRole('status');
  expect(within(status).getByText('Loading the video')).toHaveClass('sr-only');
});
