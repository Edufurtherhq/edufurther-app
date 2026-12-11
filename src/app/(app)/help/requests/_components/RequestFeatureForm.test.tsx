import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RequestFeatureForm } from './RequestFeatureForm';
import { REQUESTS } from './requests.fixtures';

const base = () => ({
  role: 'mentee' as const,
  similar: [],
  voted: new Set<string>(),
  onVote: vi.fn(),
  onTitleChange: vi.fn(),
  onSubmit: vi.fn(async () => true),
  onClose: vi.fn(),
  contact: { href: 'https://cal.example/team', newTab: true },
  onMessage: vi.fn(),
});

describe('RequestFeatureForm', () => {
  it('a dialog named Request a feature, with the privacy note', () => {
    render(<RequestFeatureForm {...base()} />);
    expect(screen.getByRole('dialog', { name: 'Request a feature' })).toBeVisible();
    expect(
      screen.getByText('Other members can see your request, your first name and your comments.'),
    ).toBeVisible();
  });

  it('Send with no title: the form line and the field error, focus on the title, nothing sent', async () => {
    const p = base();
    render(<RequestFeatureForm {...p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(screen.getByText('Fill in the required fields to continue.')).toBeVisible();
    expect(screen.getByText('Add a short line about what you’d like.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'What would you like?' })).toHaveFocus();
    expect(p.onSubmit).not.toHaveBeenCalled();
  });

  it('typing reports the title; Send sends it trimmed, with the details', async () => {
    const p = base();
    render(<RequestFeatureForm {...p} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'What would you like?' }), ' Dark ');
    expect(p.onTitleChange).toHaveBeenLastCalledWith(' Dark ');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Tell us more (optional)' }),
      'At night',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(p.onSubmit).toHaveBeenCalledWith({
      title: 'Dark',
      details: 'At night',
      type: 'New feature',
      area: 'App',
    });
  });

  it('type and area start on New feature and the whole app, and send what is picked', async () => {
    const p = base();
    render(<RequestFeatureForm {...p} />);
    const type = screen.getByRole('combobox', { name: 'Type' });
    const area = screen.getByRole('combobox', { name: 'Part of the app' });
    expect(type).toHaveTextContent('New feature');
    expect(area).toHaveTextContent('The whole app');
    await userEvent.click(type);
    await userEvent.click(screen.getByRole('option', { name: 'Bug' }));
    await userEvent.click(area);
    await userEvent.click(screen.getByRole('option', { name: 'Credits' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What would you like?' }), 'Refunds');
    await userEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(p.onSubmit).toHaveBeenCalledWith({
      title: 'Refunds',
      details: '',
      type: 'Bug',
      area: 'Credits',
    });
  });

  it('the areas follow the role: a mentor’s nav, not a mentee’s', async () => {
    render(<RequestFeatureForm {...base()} role="mentor" />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Part of the app' }));
    const names = screen
      .getAllByRole('option')
      .map((o) => o.textContent?.replace('check_circle', ''));
    expect(names).toEqual([
      'The whole app',
      'Home',
      'Bookings',
      'Sessions',
      'Calendar',
      'Session types',
      'Integrations',
      'Messages',
      'Profile',
      'Settings',
    ]);
  });

  it('similar requests: each with its votes and a Vote toggle', async () => {
    const p = { ...base(), similar: REQUESTS.slice(0, 2), voted: new Set(['dark-mode']) };
    render(<RequestFeatureForm {...p} />);
    const box = screen.getByRole('region', { name: 'Someone may have asked for this already' });
    const vote = within(box).getByRole('button', { name: 'Vote: Remind me by WhatsApp' });
    expect(vote).toHaveAttribute('aria-pressed', 'false');
    expect(within(box).getByRole('button', { name: 'Voted: Dark mode' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(vote);
    expect(p.onVote).toHaveBeenCalledWith(REQUESTS[0]);
  });

  it('Something not working? leads to the team', async () => {
    const p = base();
    render(<RequestFeatureForm {...p} />);
    const link = screen.getByRole('link', { name: 'Message the team (opens in a new tab)' });
    expect(link).toHaveAttribute('href', 'https://cal.example/team');
  });

  it('Cancel closes', async () => {
    const p = base();
    render(<RequestFeatureForm {...p} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(p.onClose).toHaveBeenCalled();
  });
});
