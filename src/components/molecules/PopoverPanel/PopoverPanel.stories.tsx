import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '@/components/atoms/Button/Button';
import { PopoverPanel } from './PopoverPanel';

function Live({ fill }: { fill?: boolean }) {
  const [open, setOpen] = useState(true);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div style={{ position: 'relative', width: 300, minHeight: 200 }}>
      <Button ref={trigger} size="small" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        +3
      </Button>
      {open && (
        <PopoverPanel
          title="Ada can help with"
          id="panel"
          triggerRef={trigger}
          onClose={() => setOpen(false)}
          fill={fill}
        >
          <p style={{ margin: 0, padding: 16 }}>School selection, scholarships and interviews.</p>
        </PopoverPanel>
      )}
    </div>
  );
}

const meta: Meta<typeof PopoverPanel> = {
  title: 'Molecules/PopoverPanel',
  component: PopoverPanel,
};
export default meta;
type Story = StoryObj;

export const Default: Story = { render: () => <Live /> };
/** As wide as the card it opens in (MentorCard's "+N"). */
export const Fill: Story = { render: () => <Live fill /> };
