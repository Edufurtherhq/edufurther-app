import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { ShippedScene } from './ShippedScene';
import type { ShippedView } from './shippedFrame';

function Scene({ view, t = 1 }: { view: ShippedView; t?: number }) {
  return (
    <SceneStory ground="blue">
      <ShippedScene t={t} reduced={t === 1} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's shipped scene (PlatformWrap.dc.html s9). */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Shipped',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

/** The design's ten rows. */
export const Design: Story = {
  args: {
    view: {
      period: 'Aug – Nov 2026',
      items: [
        { icon: 'construction', name: 'Platform rebuild' },
        { icon: 'travel_explore', name: 'Scholarship finder v1' },
        { icon: 'person_search', name: 'Explore & mentor profiles' },
        { icon: 'join', name: 'Goal-based matching' },
        { icon: 'waving_hand', name: 'Onboarding' },
        { icon: 'event_available', name: 'Session types & booking' },
        { icon: 'videocam', name: 'Calendar & video' },
        { icon: 'chat', name: 'Messages' },
        { icon: 'card_giftcard', name: 'Invites & referrals' },
        { icon: 'install_mobile', name: 'Installable app & push' },
      ],
    },
  },
};
/** Mid-way: the rows sliding in. */
export const Sliding: Story = { args: { ...Design.args, t: 0.35 } };
