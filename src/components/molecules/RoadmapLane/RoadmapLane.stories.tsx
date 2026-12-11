import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { RoadmapLane } from './RoadmapLane';

const meta: Meta<typeof RoadmapLane> = { title: 'Molecules/RoadmapLane', component: RoadmapLane };
export default meta;
type Story = StoryObj;

/** Whats new.dc.html Coming next: three lanes in an auto-fit grid. */
export const Lanes: Story = {
  render: () => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
        gap: 'var(--space-4)',
        maxWidth: 1080,
      }}
    >
      <RoadmapLane
        label="In progress"
        tone="success"
        items={[
          {
            key: 'a',
            title: 'Help centre',
            summary: 'How-tos with short videos, feature requests and updates.',
          },
          {
            key: 'b',
            title: 'Support chat',
            summary: 'Message the EduFurther team from anywhere in the app.',
          },
        ]}
      />
      <RoadmapLane
        label="Planned"
        tone="progress"
        items={[
          { key: 'c', title: 'WhatsApp reminders', summary: 'A reminder before each session.' },
        ]}
      />
      <RoadmapLane
        label="Shipped recently"
        tone="success"
        items={[
          {
            key: 'd',
            title: 'Starts in, Live now',
            summary: 'Your next session shows when it starts.',
          },
        ]}
      />
    </div>
  ),
};
