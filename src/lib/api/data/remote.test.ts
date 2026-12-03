import { describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { remote } from './remote';

const q = (over: Partial<Parameters<typeof remote>[0]> = {}) => ({
  data: undefined,
  isPending: false,
  isError: false,
  error: null,
  ...over,
});

describe('remote', () => {
  it('a disabled query reads as loading, with no data', () => {
    const r = remote(q(), () => {}, false);
    expect(r).toMatchObject({ data: null, isLoading: true, error: null });
  });

  it('data comes through; undefined becomes null', () => {
    expect(remote(q({ data: 3 }), () => {}, true)).toMatchObject({ data: 3, isLoading: false });
    expect(remote(q(), () => {}, true).data).toBeNull();
  });

  it('an error is normalised and retry is the refetch', () => {
    const refetch = vi.fn();
    const r = remote(q({ isError: true, error: new ApiError(500) }), refetch, true);
    expect(r.error).not.toBeNull();
    r.retry();
    expect(refetch).toHaveBeenCalledOnce();
  });
});
