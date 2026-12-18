/**
 * One page of a mock list by offset cursor, as the API pages (`data`,
 * `next_cursor`). `tag` stamps the cursor with what it was made for (a sort),
 * so a cursor from another one is refused as the API refuses it. A bad cursor
 * is null: the route answers 422.
 */
export function offsetPage<T>(
  rows: readonly T[],
  limit: number,
  cursor: string | null,
  tag = '',
): { data: T[]; next_cursor: string | null } | null {
  const prefix = tag ? `${tag}.` : '';
  let from = 0;
  if (cursor !== null) {
    const n = cursor.startsWith(prefix) ? cursor.slice(prefix.length) : '';
    if (!/^\d+$/.test(n)) return null;
    from = Number(n);
  }
  return {
    data: rows.slice(from, from + limit),
    next_cursor: from + limit < rows.length ? `${prefix}${from + limit}` : null,
  };
}
