import type { WrapEdition } from '@/lib/api/data/wraps';
import { platformEditionFor, readFor } from './platformRead';

const edition = (over: Partial<WrapEdition> = {}): WrapEdition => ({
  key: 'platform_2026',
  kind: 'platform',
  year: 2026,
  designVersion: 'v1',
  entryBanner: false,
  platformWrap: true,
  platformPublicLink: false,
  hasLetter: false,
  sealed: false,
  sealedAt: null,
  bannerDismissed: false,
  banner: null,
  ...over,
});
const listed = (e: WrapEdition[]) => ({ data: e, isLoading: false, error: null });

describe('platformEditionFor', () => {
  it('finds this year’s Platform wrap, switched on', () => {
    expect(platformEditionFor([edition()], 2026)?.key).toBe('platform_2026');
    expect(platformEditionFor([edition()], 2025)).toBeNull();
    expect(platformEditionFor([edition({ platformWrap: false })], 2026)).toBeNull();
    expect(platformEditionFor([edition({ kind: 'mentor_letter' })], 2026)).toBeNull();
    expect(platformEditionFor(null, 2026)).toBeNull();
  });
});

describe('readFor', () => {
  it('waits for the viewer', () => {
    expect(readFor('loading', listed([]), 2026)).toBe('waiting');
  });
  it('a guest (or any non-member) reads the public page', () => {
    expect(readFor('guest', listed([]), 2026)).toBe('public');
    expect(readFor('unlinked', listed([]), 2026)).toBe('public');
  });
  it('a member waits for their list, then reads signed in when it is listed', () => {
    expect(readFor('member', { data: null, isLoading: true, error: null }, 2026)).toBe('waiting');
    expect(readFor('member', listed([edition()]), 2026)).toBe('member');
  });
  it('a member without it listed reads the public page', () => {
    expect(readFor('member', listed([]), 2026)).toBe('public');
  });
  it('a member whose list failed reads nothing (Try again), never the public page', () => {
    expect(
      readFor('member', { data: null, isLoading: false, error: { kind: 'server' } }, 2026),
    ).toBe('listFailed');
  });
  it('a failed refetch of a list already loaded keeps reading it', () => {
    expect(
      readFor('member', { data: [edition()], isLoading: false, error: { kind: 'server' } }, 2026),
    ).toBe('member');
  });
});
