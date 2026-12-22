import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { EditableListCard, type EditableListCardProps } from './EditableListCard';

const copy: EditableListCardProps['copy'] = {
  title: 'Things',
  sub: 'What you have added.',
  add: 'Add thing',
  emptyTitle: 'No things yet',
  emptyBody: 'Add one so people can see it.',
  emptyAdd: 'Add your first thing',
  loading: 'Loading your things',
  loadError: 'We couldn’t load this.',
  loadErrorBody: 'Check your connection.',
  retry: 'Try again',
  edit: (t) => `Edit ${t}`,
  remove: (t) => `Delete ${t}`,
};

const rows = [
  { id: 'a', title: 'Alpha', meta: 'First · 2021' },
  { id: 'b', title: 'Beta', meta: null, aside: <span>Fully funded</span> },
];

const setup = (props: Partial<EditableListCardProps> = {}) => {
  const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onRetry: vi.fn() };
  const view = render(
    <EditableListCard
      status="ready"
      rows={rows}
      copy={copy}
      icon="school"
      tone="blue"
      illustration="forms"
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, ...view, user: userEvent.setup() };
};

describe('EditableListCard', () => {
  it('a list item per row: title, meta, what goes beside it, and its own Edit and Delete', async () => {
    const { user, onEdit, onDelete } = setup();
    const card = screen.getByRole('region', { name: 'Things' });
    const items = within(within(card).getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Alpha');
    expect(items[0]).toHaveTextContent('First · 2021');
    expect(items[1]).toHaveTextContent('Fully funded');
    await user.click(within(items[1]!).getByRole('button', { name: 'Edit Beta' }));
    expect(onEdit).toHaveBeenCalledWith('b');
    await user.click(within(items[0]!).getByRole('button', { name: 'Delete Alpha' }));
    expect(onDelete).toHaveBeenCalledWith('a');
  });

  it('Add sits in the header once there’s a row, and takes the page’s ref', async () => {
    const addRef = createRef<HTMLButtonElement>();
    const { user, onAdd } = setup({ addRef });
    const add = screen.getAllByRole('button', { name: 'Add thing' });
    expect(add).toHaveLength(1);
    expect(addRef.current).toBe(add[0]);
    await user.click(add[0]!);
    expect(onAdd).toHaveBeenCalledOnce();
    expect(screen.queryByText(copy.emptyTitle)).toBeNull();
  });

  it('the heading takes the page’s ref, so a deleted row’s focus has somewhere to go', () => {
    const headingRef = createRef<HTMLHeadingElement>();
    setup({ headingRef });
    expect(headingRef.current).toHaveTextContent('Things');
  });

  it('empty: says what goes here, with the one Add in its own words', async () => {
    const { user, onAdd } = setup({ rows: [] });
    expect(screen.getByRole('heading', { name: copy.emptyTitle })).toBeInTheDocument();
    expect(screen.getByText(copy.emptyBody)).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add thing' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Add your first thing' }));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('empty with no words of its own: the header’s Add words', () => {
    setup({ rows: [], copy: { ...copy, emptyAdd: undefined } });
    expect(screen.getByRole('button', { name: 'Add thing' })).toBeInTheDocument();
  });

  it('a failed read shows Try again, never the empty state, and says why in the status region', async () => {
    const { user, onRetry } = setup({ status: 'error', rows: [] });
    expect(screen.getByRole('heading', { name: copy.loadError })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'We couldn’t load this. Check your connection.',
    );
    expect(screen.queryByText(copy.emptyTitle)).toBeNull();
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('Try again shows busy while a retry is out, and keeps focus', async () => {
    const { user, rerender } = setup({ status: 'error', rows: [] });
    const retry = screen.getByRole('button', { name: 'Try again' });
    await user.click(retry);
    rerender(
      <EditableListCard
        status="error"
        rows={[]}
        copy={copy}
        icon="school"
        tone="blue"
        illustration="forms"
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onRetry={vi.fn()}
        retrying
      />,
    );
    expect(retry).toHaveAttribute('aria-busy', 'true');
    expect(retry).toBeEnabled();
    expect(retry).toHaveFocus();
  });

  it('a failure with no second line says only the first', () => {
    setup({ status: 'error', rows: [], copy: { ...copy, loadErrorBody: undefined } });
    expect(screen.getByRole('status').textContent).toBe(copy.loadError);
  });

  it('loading: the rows’ shapes, announced, no Add yet; a repeat failure is said again', () => {
    const { rerender } = setup({ status: 'loading', rows: [] });
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent(copy.loading);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Add/ })).toBeNull();
    const props: Omit<EditableListCardProps, 'status'> = {
      rows: [],
      copy,
      icon: 'school',
      tone: 'blue',
      illustration: 'forms',
      onAdd: vi.fn(),
      onEdit: vi.fn(),
      onDelete: vi.fn(),
      onRetry: vi.fn(),
    };
    rerender(<EditableListCard status="error" errorKey={1} {...props} />);
    expect(screen.getByRole('status')).toBe(region);
    const first = region.firstElementChild;
    rerender(<EditableListCard status="error" errorKey={2} {...props} />);
    expect(region.firstElementChild).not.toBe(first);
  });
});
