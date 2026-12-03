import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ThankYouUpload } from './ThankYouUpload';

/** Thank You Video.dc.html: every step the page draws (the preview has no file in isolation). */
const meta = {
  title: 'Organisms/ThankYouUpload',
  component: ThankYouUpload,
  parameters: { layout: 'fullscreen' },
  args: {
    step: { kind: 'ask', refusal: null },
    people: {
      mentee: 'Chiamaka',
      mentor: 'Mariam',
      mentorSlug: 'mariam-alamata',
      sendBy: '2026-12-20',
    },
    onFile: () => {},
    onConsent: () => {},
    onSend: () => {},
    onCancel: () => {},
  },
} satisfies Meta<typeof ThankYouUpload>;
export default meta;
type Story = StoryObj<typeof meta>;

const video = { url: null, seconds: 48, problem: null, checking: false };

export const Loading: Story = { args: { step: { kind: 'loading' } } };
export const Ask: Story = {};
export const AskNoNames: Story = {
  args: { people: { mentee: null, mentor: null, mentorSlug: null, sendBy: null } },
};
/** The host refused the last clip (`upload_refusal`): the reason above the button. */
export const RefusedTooLong: Story = { args: { step: { kind: 'ask', refusal: 'tooLong' } } };
export const RefusedFailed: Story = { args: { step: { kind: 'ask', refusal: 'failed' } } };
export const Review: Story = {
  args: { step: { kind: 'review', video, consent: false, consentMissing: false, problem: null } },
};
export const ConsentMissing: Story = {
  args: { step: { kind: 'review', video, consent: false, consentMissing: true, problem: null } },
};
export const TooLong: Story = {
  args: {
    step: {
      kind: 'review',
      video: { url: null, seconds: 102, problem: 'tooLong', checking: false },
      consent: false,
      consentMissing: false,
      problem: null,
    },
  },
};
export const SendFailed: Story = {
  args: {
    step: {
      kind: 'review',
      video,
      consent: true,
      consentMissing: false,
      problem: { kind: 'failed' },
    },
  },
};
export const RateLimited: Story = {
  args: {
    step: {
      kind: 'review',
      video,
      consent: true,
      consentMissing: false,
      problem: { kind: 'rateLimited', minutes: 10 },
    },
  },
};
export const Uploading: Story = { args: { step: { kind: 'uploading', video, pct: 42 } } };
export const Processing: Story = { args: { step: { kind: 'processing', slow: false } } };
export const ProcessingSlow: Story = { args: { step: { kind: 'processing', slow: true } } };
export const Done: Story = { args: { step: { kind: 'done' } } };
export const Already: Story = { args: { step: { kind: 'already' } } };
