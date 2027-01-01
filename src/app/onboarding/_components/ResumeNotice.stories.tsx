import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { ResumeNotice } from './ResumeNotice';

const meta: Meta<typeof ResumeNotice> = {
  title: 'Onboarding/ResumeNotice',
  component: ResumeNotice,
  args: { onStartOver: fn(), disabled: false },
};
export default meta;

export const Default: StoryObj<typeof ResumeNotice> = {};
