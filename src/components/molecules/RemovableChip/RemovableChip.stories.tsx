import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { RemovableChip } from './RemovableChip';

const meta: Meta<typeof RemovableChip> = {
  title: 'Molecules/RemovableChip',
  component: RemovableChip,
  args: { onRemove: () => {} },
};
export default meta;
type Story = StoryObj<typeof RemovableChip>;

/** SchoolChips: 32px, blue-50. */
export const Large: Story = {
  args: { children: 'Lagos Business School', removeLabel: 'Remove Lagos Business School' },
};
/** BlockedDatesPanel: 28px, white on the blue-50 panel. */
export const MediumOutline: Story = {
  args: { size: 'md', tone: 'outline', children: 'Mon 3 Nov', removeLabel: 'Unblock Mon 3 Nov' },
};
/** LanguagePicker: 24px, inside the field's box. */
export const Small: Story = {
  args: { size: 'sm', children: 'French', removeLabel: 'Remove French' },
};
/** A save is running: the × waits. */
export const Busy: Story = {
  args: {
    size: 'md',
    tone: 'outline',
    busy: true,
    children: 'Mon 3 Nov',
    removeLabel: 'Unblock Mon 3 Nov',
  },
};
/** A long typed name stays on one line, cut short. */
export const LongLabel: Story = {
  render: (args) => (
    <div style={{ width: 200 }}>
      <RemovableChip {...args} />
    </div>
  ),
  args: {
    children: 'The University of Lagos Graduate School of Advanced Studies',
    removeLabel: 'Remove The University of Lagos Graduate School of Advanced Studies',
  },
};
