import { offsetPage } from './paging';

const rows = [1, 2, 3, 4, 5];

describe('offsetPage', () => {
  it('pages by offset, with a cursor until the last page', () => {
    expect(offsetPage(rows, 2, null)).toEqual({ data: [1, 2], next_cursor: '2' });
    expect(offsetPage(rows, 2, '4')).toEqual({ data: [5], next_cursor: null });
  });

  it('a tagged cursor is refused under another tag, and a malformed one always', () => {
    const first = offsetPage(rows, 2, null, 'newest')!;
    expect(first.next_cursor).toBe('newest.2');
    expect(offsetPage(rows, 2, 'newest.2', 'newest')?.data).toEqual([3, 4]);
    expect(offsetPage(rows, 2, 'newest.2', 'oldest')).toBeNull();
    expect(offsetPage(rows, 2, 'abc')).toBeNull();
  });
});
