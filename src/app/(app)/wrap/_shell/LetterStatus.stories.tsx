import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { LetterStatus } from './LetterStatus';

/** The letter's loading and failed states (PRD 32: plain, Close always works). */
const meta: Meta<typeof LetterStatus> = {
  title: 'Wrap/LetterStatus',
  component: LetterStatus,
  parameters: { layout: 'fullscreen' },
  args: { year: 2026, onClose: fn() },
};
export default meta;
type Story = StoryObj<typeof LetterStatus>;

export const Loading: Story = {};

/** /wraps failed: the reason, Try again, and Close. */
export const Failed: Story = { args: { error: { message: C.loadFailed, retry: fn() } } };
