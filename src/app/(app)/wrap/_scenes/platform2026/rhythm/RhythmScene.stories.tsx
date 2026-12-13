import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { RhythmScene } from './RhythmScene';
import type { RhythmView } from './rhythmFrame';

function Scene({ view, t = 1 }: { view: RhythmView; t?: number }) {
  return (
    <SceneStory ground="violet">
      <RhythmScene t={t} reduced={t === 1} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's rhythm scene (PlatformWrap.dc.html s6), at rest. */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Rhythm',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

/** The design's week (Saturday) and February. */
export const Design: Story = {
  args: { view: { weekdays: [42, 38, 50, 44, 36, 100, 60], favouriteDay: 6, busiestMonth: 2 } },
};
/** The mock year: Monday and November, the days close together. */
export const EvenWeek: Story = {
  args: {
    view: { weekdays: [712, 688, 655, 640, 571, 612, 534], favouriteDay: 1, busiestMonth: 11 },
  },
};
/** One session all year: one bar, the rest empty. */
export const OneSession: Story = {
  args: { view: { weekdays: [0, 0, 1, 0, 0, 0, 0], favouriteDay: 3, busiestMonth: 9 } },
};
/** Mid-way: the bars growing, the month line not in yet. */
export const Growing: Story = { args: { ...Design.args, t: 0.25 } };
