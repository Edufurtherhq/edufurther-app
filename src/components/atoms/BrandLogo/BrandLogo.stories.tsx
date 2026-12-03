import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BrandLogo } from './BrandLogo';

const meta: Meta<typeof BrandLogo> = {
  title: 'Atoms/BrandLogo',
  component: BrandLogo,
  args: { width: 180, height: 24, alt: 'EduFurther' },
};
export default meta;
type Story = StoryObj<typeof BrandLogo>;

/** The wordmark as the app shell and focus pages draw it. */
export const Wordmark: Story = {};

/** Sign-in's larger, above-the-fold wordmark. */
export const Priority: Story = { args: { width: 210, height: 28, priority: true } };

/** The swoosh mark, decorative (inside a link that names itself). */
export const Mark: Story = { args: { variant: 'mark', width: 48, height: 20, alt: '' } };
