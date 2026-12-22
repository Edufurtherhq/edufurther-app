import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '@/components/atoms/Button/Button';
import { LoadError, StateCard } from './StateCard';

// A list's empty, no-result or failed state. LoadError is the failed read with Try again.
const meta: Meta<typeof StateCard> = {
  title: 'Molecules/StateCard',
  component: StateCard,
  args: {
    illustration: 'search-results',
    title: 'No mentors match that',
    body: 'Try other topics to see more mentors.',
  },
};
export default meta;
type Story = StoryObj<typeof StateCard>;

export const EmptyWithAction: Story = {
  args: {
    actions: (
      <Button size="large" onClick={() => undefined}>
        Clear search
      </Button>
    ),
  },
};

export const Framed: Story = {
  args: {
    framed: true,
    illustration: 'task-templates',
    title: 'No session types yet',
    body: 'Create one so mentees can book you.',
  },
};

export const FailedRead: Story = {
  render: () => (
    <LoadError
      title="We couldn’t load mentors"
      body="Something went wrong on our side. Your filters are saved, so try again in a moment."
      retryLabel="Try again"
      onRetry={() => undefined}
    />
  ),
};

export const Retrying: Story = {
  render: () => (
    <LoadError
      title="We couldn’t load your profile"
      body="Check your connection and try again."
      retryLabel="Try again"
      onRetry={() => undefined}
      retrying
    />
  ),
};

/** role="alert": a screen reader says it as it replaces what the person was waiting for. */
export const Announced: Story = {
  render: () => (
    <LoadError
      live
      title="We couldn’t load your matches"
      body="Check your connection and try again."
      retryLabel="Try again"
      onRetry={() => undefined}
    />
  ),
};

export const Compact: Story = {
  render: () => (
    <LoadError
      compact
      title="We couldn’t load this session"
      body="Check your connection and try again."
      retryLabel="Try again"
      onRetry={() => undefined}
    />
  ),
};

/** Inside a card that keeps its own heading: one line, then Try again. */
export const CompactOneLine: Story = {
  render: () => (
    <LoadError
      compact
      title="We couldn’t load your next session."
      retryLabel="Try again"
      onRetry={() => undefined}
    />
  ),
};

/** On a tinted ground (the file viewer's body): the line darkens for contrast. */
export const FailedOnTint: Story = {
  render: () => (
    <div style={{ padding: 24, background: 'var(--surface-subtle)' }}>
      <LoadError
        onTint
        title="We couldn’t open this file"
        body="Something went wrong on our side."
        retryLabel="Try again"
        onRetry={() => undefined}
      />
    </div>
  ),
};
