import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { toWrapEdition, type WrapEdition } from '@/lib/api/data/wraps';
import { goodnessLetter, wrapEditionFixture } from '@/lib/api/mock/wraps';
import { WrapHomeEntry } from './WrapHomeEntry';

const letter = toWrapEdition(wrapEditionFixture(goodnessLetter()));
const now = new Date('2026-12-20T12:00:00Z');
const platform: WrapEdition = {
  ...letter,
  key: 'platform_2026',
  kind: 'platform',
  hasLetter: false,
  platformWrap: true,
  banner: null,
};

/**
 * Mentor Home's way into the year-end letter (PRD 32, Main.dc.html), on
 * Goodness's fixture: the banner, the slim bar, and nothing. Loading and an
 * error render nothing by design (an extra on Home), as None does.
 */
const meta: Meta<typeof WrapHomeEntry> = {
  title: 'Wrap/HomeEntry',
  component: WrapHomeEntry,
  args: { editions: [letter], now },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 1080, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Banner: Story = {};

export const LongName: Story = {
  args: {
    editions: [
      {
        ...letter,
        banner: { ...letter.banner!, firstName: 'Oluwadamilareoluwa-Chukwuemeka' },
      },
    ],
  },
};

export const Slim: Story = { args: { editions: [{ ...letter, bannerDismissed: true }] } };

export const SlimAfterSeal: Story = {
  args: { editions: [{ ...letter, sealed: true, sealedAt: '2026-12-15T09:00:00Z' }] },
};

export const WithPlatformLink: Story = {
  args: { editions: [{ ...letter, bannerDismissed: true }, platform], platformPageLive: true },
};

/** The switch off ([]), loading or an error (null), or 14 days after the seal. */
export const None: Story = { args: { editions: [] } };
