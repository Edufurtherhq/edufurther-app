import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { wrapRootClassName } from '@/styles/wrap';
import { resolvePages } from '../types';
import { CarouselView } from './CarouselView';
import { designV2Letter, designV3Letter } from './carouselDesignFixtures';
import { CAROUSEL_2026 } from './registry';

/** The board as the letter dialog lays it out: the window, its content at the top. */
function Board({ letter }: { letter: WrapLetter }) {
  const pages = resolvePages(CAROUSEL_2026, letter.carouselPages, letter);
  return (
    <div
      className={wrapRootClassName}
      style={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        overflow: 'auto',
      }}
    >
      <CarouselView letter={letter} pages={pages} reduced={false} onBack={() => {}} />
    </div>
  );
}

/**
 * The LinkedIn carousel board (PRD 32 PR 6c, CarouselV2/V3.dc.html): what
 * Share shows in the letter dialog. V2 and V3 carry the designs' numbers,
 * for the fidelity check.
 */
const meta: Meta<typeof Board> = {
  title: 'Wrap/Carousel/Board',
  component: Board,
  parameters: { layout: 'fullscreen' },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const DesignV2: Story = { args: { letter: designV2Letter() } };
export const DesignV3: Story = { args: { letter: designV3Letter() } };

const downloadOff = (l: WrapLetter): WrapLetter => ({
  ...l,
  edition: { ...l.edition, flags: { ...l.edition.flags, carouselDownload: false } },
});
/** `carousel_download` off: the post text to read, no Copy. */
export const DownloadOff: Story = { args: { letter: downloadOff(designV2Letter()) } };
