import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { OutroScene } from './OutroScene';

function Scene({ t = 1 }: { t?: number }) {
  return (
    <SceneStory ground="navy">
      <OutroScene t={t} reduced={t === 1} view={{ next: 2027 }} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's outro (PlatformWrap.dc.html s10). */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Outro',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

/** At rest. */
export const Design: Story = {};
/** Mid-way: the year popping up. */
export const Rising: Story = { args: { t: 0.28 } };
