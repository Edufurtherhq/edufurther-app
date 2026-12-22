import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { Button } from '@/components/atoms/Button/Button';
import { IntegrationRow } from './IntegrationRow';

const meta: Meta<typeof IntegrationRow> = {
  title: 'Molecules/IntegrationRow',
  component: IntegrationRow,
  parameters: { layout: 'padded' },
};
export default meta;
type Story = StoryObj;

const Card = ({ children }: { children: React.ReactNode }) => (
  <div
    style={{
      maxWidth: 680,
      border: '1px solid var(--border-subtle)',
      borderRadius: 10,
      fontFamily: 'var(--font-ui)',
    }}
  >
    {children}
  </div>
);

/** Integrations.dc.html `g.apps`: an app on a white ringed tile. */
export const App: Story = {
  render: () => (
    <Card>
      <IntegrationRow
        icon="calendar_month"
        tone="app-blue"
        label="Google Calendar"
        description="We check when you’re busy and hide those times from your booking page."
        status={{ tone: 'good', text: 'Connected as amara@example.com' }}
        actions={<Button onClick={fn()}>Disconnect</Button>}
      />
    </Card>
  ),
};

/** SecuritySettings.dc.html: `variant="setting"`, the ink tile and a value line. */
export const Setting: Story = {
  render: () => (
    <Card>
      <IntegrationRow
        variant="setting"
        icon="mail"
        tone="neutral"
        label="Email"
        badge="Verified"
        badgeColor="green"
        value={
          <span style={{ fontSize: 'var(--text-p-sm)', color: 'var(--ink-700)' }}>
            amara@example.com
          </span>
        }
        description="To change your email, contact support."
        actions={
          <Button variant="secondary-outlined" size="medium" onClick={fn()}>
            Contact support
          </Button>
        }
      />
    </Card>
  ),
};
