import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { toWrapLetter, type WrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter, muhammadLetter } from '@/lib/api/mock/wraps';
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

/** Goodness's letter carries CarouselV2's numbers as they are: the fidelity check's V2. */
export const DesignV2: Story = { args: { letter: toWrapLetter(goodnessLetter()) } };

/**
 * Muhammad's letter patched to CarouselV3's numbers (150 minutes, 3 class
 * periods, 5 mentees as cards, a founding mentor, Sunday): the fidelity check's V3.
 */
function designV3(): WrapLetter {
  const l = toWrapLetter(muhammadLetter());
  return {
    ...l,
    rules: l.rules && { ...l.rules, menteesView: 'cards' },
    figures: {
      ...l.figures,
      minutes: 150,
      mentees: 5,
      favouriteDay: 7,
      favouriteDayPct: 45,
      weekdays: [0, 1, 0, 1, 0, 1, 3],
    },
    content: {
      ...l.content,
      comparison: { ...l.content.comparison, count: 3 },
      stamps: l.content.stamps.map((s) =>
        s.slot === 1
          ? { ...s, key: 'founding_mentor', name: 'Founding mentor', sub: 'since 2024' }
          : s.slot === 3
            ? { ...s, name: 'Weekend Hero', sub: 'Sundays · 2026' }
            : s,
      ),
    },
  };
}
export const DesignV3: Story = { args: { letter: designV3() } };
