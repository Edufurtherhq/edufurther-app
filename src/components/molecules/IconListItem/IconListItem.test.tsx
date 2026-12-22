import { render, screen } from '@testing-library/react';
import { IconListItem } from './IconListItem';

describe('IconListItem', () => {
  it('a title and a meta line; no meta line when there is none', () => {
    const { rerender } = render(<IconListItem icon="school" tone="blue" title="MSc" meta="UCL" />);
    expect(screen.getByText('MSc')).toBeInTheDocument();
    expect(screen.getByText('UCL')).toBeInTheDocument();
    // The profile row by default: a 20px glyph, no variant class.
    expect(screen.getByText('MSc').closest('div')).not.toHaveClass('setting');
    expect(screen.getByText('school')).toHaveStyle({ '--icon-size': '20px' });
    rerender(<IconListItem icon="school" tone="blue" title="MSc" meta={null} />);
    expect(screen.queryByText('UCL')).toBeNull();
  });

  it('as a list item, with what goes under the meta and after the text', () => {
    render(
      <ul>
        <IconListItem
          as="li"
          variant="setting"
          className="divider"
          icon="workspace_premium"
          tone="gold"
          title="Chevening"
          meta="UK government · 2021"
          under={<span>Under</span>}
          trailing={<button type="button">Edit Chevening</button>}
        />
      </ul>,
    );
    const item = screen.getByRole('listitem');
    expect(item).toHaveClass('divider');
    // Settings rows: their own padding and meta ink, and a 22px glyph.
    expect(item).toHaveClass('setting');
    expect(screen.getByText('workspace_premium')).toHaveStyle({ '--icon-size': '22px' });
    expect(item).toHaveTextContent('Chevening');
    // Under sits in the text column, after the meta.
    expect(screen.getByText('UK government · 2021').nextElementSibling).toHaveTextContent('Under');
    expect(screen.getByRole('button', { name: 'Edit Chevening' }).parentElement).toBe(item);
  });
});
