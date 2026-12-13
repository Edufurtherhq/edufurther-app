import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { VoicesScene } from './VoicesScene';
import type { VoicesView } from './voicesFrame';

function Scene({ view, t = 1 }: { view: VoicesView; t?: number }) {
  return (
    <SceneStory ground="paper">
      <VoicesScene t={t} reduced={false} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's voices scene (PlatformWrap.dc.html s8). */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Voices',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

const QUOTES = [
  'My mentor read my statement three times and never once made me feel behind.',
  'I came in with ten schools and left with three I believe in.',
  'Honest, kind and specific. I finally knew what to do next.',
];

/** At rest: the rating, the last quote. */
export const Design: Story = {
  args: { view: { year: 2026, rating: { value: 4.7, count: 37 }, quotes: QUOTES } },
};
/** The first quote on screen. */
export const FirstQuote: Story = { args: { ...Design.args, t: 0.4 } };
/** No rating: only the words. */
export const NoRating: Story = { args: { view: { year: 2026, rating: null, quotes: QUOTES } } };
/** A long quote steps down so it stays above the pips. */
export const LongQuote: Story = {
  args: {
    view: {
      year: 2026,
      rating: { value: 4.9, count: 1186 },
      quotes: [QUOTES[0]!.repeat(3)],
    },
  },
};
