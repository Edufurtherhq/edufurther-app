import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BrandIcon } from '../BrandIcon/BrandIcon';
import { GoogleMark } from '../GoogleMark/GoogleMark';
import { Icon } from '../Icon/Icon';
import { IconTile, type IconTileTone } from './IconTile';

const meta: Meta<typeof IconTile> = { title: 'Atoms/IconTile', component: IconTile };
export default meta;
type Story = StoryObj;

const row = { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' } as const;
const col = { display: 'flex', flexDirection: 'column', gap: 16 } as const;
const TONES: IconTileTone[] = [
  'blue',
  'gold',
  'green',
  'guide',
  'neutral',
  'muted',
  'mark',
  'app-blue',
  'app-green',
  'success',
];
const SIZES = [24, 32, 36, 40, 48] as const;
const GLYPH = { 24: 14, 32: 18, 36: 20, 40: 20, 48: 26 } as const;

/** Every tone on its tint, as a rounded square and as a disc. */
export const Tones: Story = {
  render: () => (
    <div style={col}>
      {(['lg', 'full'] as const).map((shape) => (
        <div key={shape} style={row}>
          {TONES.map((tone) => (
            <IconTile key={tone} tone={tone} shape={shape}>
              <Icon name="school" />
            </IconTile>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Every size, with the glyph size its designs pair it with. */
export const Sizes: Story = {
  render: () => (
    <div style={col}>
      {(['md', 'lg', 'full'] as const).map((shape) => (
        <div key={shape} style={row}>
          {SIZES.map((size) => (
            <IconTile key={size} size={size} shape={shape}>
              <Icon name="calendar_month" size={GLYPH[size]} />
            </IconTile>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** White grounds: apps' ringed tiles (Integrations), tiles on a success card, a chosen card's tile, a mark with no ground. */
export const Grounds: Story = {
  render: () => (
    <div style={{ ...row, padding: 16, background: 'var(--green-50)' }}>
      <IconTile tone="app-blue">
        <Icon name="calendar_month" size={22} />
      </IconTile>
      <IconTile tone="app-green" size={48}>
        <Icon name="videocam" size={26} />
      </IconTile>
      <IconTile tone="success" ring shape="full">
        <Icon name="handshake" size={22} />
      </IconTile>
      <IconTile tone="success" shape="full">
        <Icon name="route" size={22} />
      </IconTile>
      <IconTile tone="guide" ground="card" size={36} shape="md">
        <Icon name="school" size={20} />
      </IconTile>
      <IconTile ground="none" ring>
        <span style={{ display: 'flex', width: 20, height: 20 }}>
          <GoogleMark />
        </span>
      </IconTile>
      <IconTile tone="mark" shape="full" size={36}>
        <BrandIcon mark="linkedin" size={18} />
      </IconTile>
    </div>
  ),
};
