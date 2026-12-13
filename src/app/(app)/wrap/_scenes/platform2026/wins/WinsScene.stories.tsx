import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { WinsScene } from './WinsScene';
import type { WinsView } from './winsFrame';

function Scene({ view, t = 1 }: { view: WinsView; t?: number }) {
  return (
    <SceneStory ground="green">
      <WinsScene t={t} reduced={t === 1} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's wins scene (PlatformWrap.dc.html s7), at rest. */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Wins',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

/** The design's eight and the team's caption. */
export const Design: Story = {
  args: { view: { wins: 8, line: 'Eight futures, officially unlocked.', year: 2026 } },
};
/** Many wins: still eight stamps, the count shrunk to its width; no caption from the team. */
export const Many: Story = { args: { view: { wins: 318, line: null, year: 2026 } } };
/** One win: one stamp, said in the singular. */
export const One: Story = { args: { view: { wins: 1, line: null, year: 2026 } } };
/** Mid-way: the stamps dropping in. */
export const Dropping: Story = { args: { ...Design.args, t: 0.4 } };
