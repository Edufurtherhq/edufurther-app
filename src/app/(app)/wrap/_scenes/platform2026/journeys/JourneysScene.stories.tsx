import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { JourneysScene } from './JourneysScene';
import type { JourneysView } from './journeysFrame';

function Scene({ view, reduced = true }: { view: JourneysView; reduced?: boolean }) {
  return (
    <SceneStory ground="blueDeep">
      <JourneysScene t={1} reduced={reduced} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's journeys scene (PlatformWrap.dc.html s5), at rest. */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Journeys',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

/** The design's countries and the team's line. */
export const Design: Story = {
  args: {
    view: {
      headline: 'Mentees from across Africa…',
      origins: ['Nigeria', 'Botswana', 'Ghana', 'Tanzania', 'Uganda', 'Malawi', 'Ethiopia'],
      destinations: ['United Kingdom', 'United States', 'Canada', 'Germany', 'Australia'],
    },
  },
};
/** No line from the team: the neutral headline. Fewer countries stay centred on the mark. */
export const NeutralFewCountries: Story = {
  args: {
    view: {
      headline: 'Mentees from near and far…',
      origins: ['Nigeria', 'Ghana', 'Kenya'],
      destinations: ['United Kingdom', 'Canada'],
    },
  },
};
/** Destinations only (no origin known): no paths in. */
export const DestinationsOnly: Story = {
  args: {
    view: { headline: 'Mentees from near and far…', origins: [], destinations: ['Germany'] },
  },
};
/** Mid-way, with the travelling dots. */
export const Moving: Story = {
  args: { ...Design.args, reduced: false },
  render: (a) => (
    <SceneStory ground="blueDeep">
      <JourneysScene t={0.6} reduced={false} view={a.view} ctl={ctl} />
    </SceneStory>
  ),
};
