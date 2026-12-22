import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { remoteStatus, toRemote, viewStatus } from './queryStatus';

const q = (over: Partial<Parameters<typeof toRemote<number>>[0]> = {}) => ({
  data: undefined as number | undefined,
  isPending: true,
  error: null as unknown,
  refetch: vi.fn(),
  ...over,
});

describe('toRemote', () => {
  it('loading: pending and on', () => {
    expect(toRemote(q(), true)).toMatchObject({ data: null, isLoading: true, error: null });
  });

  it('data: comes through, and nothing is loading', () => {
    expect(toRemote(q({ data: 3, isPending: false }), true)).toMatchObject({
      data: 3,
      isLoading: false,
      error: null,
    });
    // A falsy answer is still an answer.
    expect(toRemote(q({ data: 0, isPending: false }), true).data).toBe(0);
  });

  it('error: normalised, and retry is the refetch', () => {
    const query = q({ isPending: false, error: new ApiError(500) });
    const r = toRemote(query, true);
    expect(r.error).toMatchObject({ kind: 'server' });
    expect(r.isLoading).toBe(false);
    r.retry();
    expect(query.refetch).toHaveBeenCalledOnce();
  });

  it('disabled: not loading by default, loading when the read waits on its gate', () => {
    expect(toRemote(q(), false)).toMatchObject({ data: null, isLoading: false, error: null });
    expect(toRemote(q(), false, 'loading').isLoading).toBe(true);
    // On, the gate changes nothing: pending is the answer.
    expect(toRemote(q({ data: 1, isPending: false }), true, 'loading').isLoading).toBe(false);
  });
});

describe('viewStatus', () => {
  it('data wins over a failed refetch; error comes before loading', () => {
    expect(viewStatus({ data: [], isError: true })).toBe('ready');
    expect(viewStatus({ data: undefined, isError: true })).toBe('error');
    expect(viewStatus({ data: undefined, isError: false })).toBe('loading');
  });
});

describe('remoteStatus', () => {
  it('reads a Remote: null is not loaded yet', () => {
    const error = { kind: 'server', message: 'x' };
    expect(remoteStatus({ data: { a: 1 }, error })).toBe('ready');
    expect(remoteStatus({ data: null, error })).toBe('error');
    expect(remoteStatus({ data: null, error: null })).toBe('loading');
  });
});
