import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { STORY_CTL as ctl, SceneStory } from '../SceneStory';
import { ThanksScene } from './ThanksScene';
import type { ThanksView } from './thanksFrame';

function Scene({ view, t = 1 }: { view: ThanksView; t?: number }) {
  return (
    <SceneStory ground="page">
      <ThanksScene t={t} reduced={false} view={view} ctl={ctl} />
    </SceneStory>
  );
}

/** The Platform wrap's thank-you scene (PlatformWrap.dc.html s9b). */
const meta: Meta<typeof Scene> = {
  title: 'Wrap/Platform/Thanks',
  component: Scene,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj<typeof meta>;

const NAMES = ['Comfort', 'Joan', 'Oluwakemi', 'Amarachi', 'Mikail', 'Semiat', 'Bukola', 'Olasile'];
const faces = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ firstName: NAMES[i % NAMES.length]!, avatarUrl: null }));

/** Sixteen mentors, initials (no photos in stories), "We say thank you." */
export const Design: Story = { args: { view: { faces: faces(16) } } };
/** The first line, the faces in. */
export const FirstLine: Story = { args: { ...Design.args, t: 0.45 } };
/** A handful of mentors: the first slots of the grid. */
export const Few: Story = { args: { view: { faces: faces(5) } } };
