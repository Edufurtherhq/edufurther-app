import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { toWrapLetter, type WrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter } from '@/lib/api/mock/wraps';
import { activeLetterV2, lightLetterV2 } from '@/lib/api/mock/wrapsV2';
import { wrapRootClassName } from '@/styles/wrap';
import { resolvePages } from '../types';
import { CarouselPage } from './CarouselPage';
import { AT_REST } from './pageMotion';
import { CAROUSEL_2026 } from './registry';

const KEYS = ['letter', 'minutes', 'reach', 'consistency', 'rhythm'];

/** A letter's pages 1 to 5 at rest, side by side on the design's 432×540 frames. */
function Pages({ letter }: { letter: WrapLetter }) {
  const pages = resolvePages(CAROUSEL_2026, KEYS, letter);
  const ctx = { first: letter.mentor.firstName, year: letter.edition.year };
  return (
    <div className={wrapRootClassName} style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
      {pages.map((p, i) => (
        <div key={p.key} style={{ position: 'relative', width: 432, height: 540 }}>
          <CarouselPage page={p} n={i + 1} of={pages.length} ctx={ctx} m={AT_REST} />
        </div>
      ))}
    </div>
  );
}

/**
 * The 2026 LinkedIn carousel's first five pages (PRD 32, CarouselV2/V3.dc.html).
 * Busy: bars, the people grid and the founding chip. First year: the
 * calendar, the fanned cards and no chip.
 */
const meta: Meta<typeof Pages> = {
  title: 'Wrap/Carousel/Pages',
  component: Pages,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const BusyYear: Story = { args: { letter: toWrapLetter(activeLetterV2()) } };
export const FirstYear: Story = { args: { letter: toWrapLetter(lightLetterV2()) } };
export const ContractV1: Story = { args: { letter: toWrapLetter(goodnessLetter()) } };
