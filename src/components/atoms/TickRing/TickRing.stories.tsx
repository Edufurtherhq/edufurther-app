import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TickRing } from './TickRing';

const meta: Meta<typeof TickRing> = { title: 'Atoms/TickRing', component: TickRing };
export default meta;
type Story = StoryObj<typeof TickRing>;

export const Todo: Story = { args: { done: false } };
export const Done: Story = { args: { done: true } };
export const SmallDone: Story = { args: { done: true, size: 'sm' } };
