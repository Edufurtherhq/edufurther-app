import { render, screen } from '@testing-library/react';
import { IntegrationRow } from './IntegrationRow';

describe('IntegrationRow', () => {
  it('an app: label, its badge, what it does, its status and the caller’s actions', () => {
    const { container } = render(
      <IntegrationRow
        icon="videocam"
        tone="blue"
        label="Zoom"
        badge="Coming soon"
        description="Meet over Zoom."
        status={{ tone: 'good', text: 'Connected' }}
        actions={<button type="button">Connect</button>}
      />,
    );
    expect(screen.getByText('Zoom')).toHaveTextContent('ZoomComing soon');
    expect(screen.getByText('Meet over Zoom.')).toBeInTheDocument();
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Connect' })).toBeInTheDocument();
    const row = container.firstElementChild!;
    expect(row).not.toHaveClass('setting');
    expect(row.querySelector('.tile')).toHaveClass('blue');
    expect(screen.getByText('videocam')).toHaveStyle({ '--icon-size': '22px' });
  });

  it('a setting: the ink tile, a 20px glyph, a value line under the label, a green badge', () => {
    const { container } = render(
      <IntegrationRow
        variant="setting"
        className="divided"
        icon="mail"
        tone="ink"
        label="Email"
        badge="Verified"
        badgeColor="green"
        value={<span>amara@example.com</span>}
        description="Changed through support."
      />,
    );
    const row = container.firstElementChild!;
    expect(row).toHaveClass('setting', 'divided');
    expect(row.querySelector('.tile')).toHaveClass('ink');
    expect(screen.getByText('mail')).toHaveStyle({ '--icon-size': '20px' });
    // The value sits between the label and the description.
    const value = screen.getByText('amara@example.com');
    expect(value.previousElementSibling).toHaveTextContent('Email');
    expect(value.nextElementSibling).toHaveTextContent('Changed through support.');
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('no description and no actions: neither is drawn', () => {
    const { container } = render(
      <IntegrationRow variant="setting" icon="key" tone="ink" label="How you log in" />,
    );
    expect(container.querySelector('.description')).toBeNull();
    expect(container.querySelector('.actions')).toBeNull();
  });
});
