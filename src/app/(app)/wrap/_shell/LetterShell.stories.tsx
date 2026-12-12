import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { toWrapLetter } from '@/lib/api/data/wraps';
import { goodnessLetter } from '@/lib/api/mock/wraps';
import { SILENT } from '../_engine/types';
import { designFor, resolveScenes } from '../_scenes';
import { LetterShell } from './LetterShell';

const letter = toWrapLetter(goodnessLetter());
const design = designFor(letter.edition.designVersion)!;
const scenes = resolveScenes(design.registry, letter.scenes);

/**
 * The mentor letter's frame with the 2026 design's built scenes (PRD 32,
 * LetterV2.dc.html), on Goodness's fixture. Silent: the sound port is a no-op
 * here. Loading and failed are LetterStatus's own stories.
 */
const meta: Meta<typeof LetterShell<typeof letter>> = {
  title: 'Wrap/LetterShell',
  component: LetterShell,
  parameters: { layout: 'fullscreen' },
  args: {
    letter,
    year: letter.edition.year,
    scenes,
    slideSeconds: letter.edition.flags.slideSeconds,
    autoAdvance: letter.edition.flags.autoAdvance,
    reduced: false,
    barFrom: design.barFrom,
    sealed: false,
    sound: SILENT,
    onClose: fn(),
    onSceneEnter: fn(),
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Envelope: Story = {};

/** prefers-reduced-motion: drawn at rest, no wipes, the note written in full. */
export const ReducedMotion: Story = { args: { reduced: true } };

/** A phone: the letter alone, no side arrows. */
export const Phone: Story = { globals: { viewport: { value: 'mobile2', isRotated: false } } };
