import type { WrapEdition } from '@/lib/api/data/wraps';
import {
  SLIM_BAR_DAYS_AFTER_SEAL,
  homeLetterEdition,
  platformEdition,
  wrapEntryState,
} from './wrapEntryState';

const edition = (over: Partial<WrapEdition> = {}): WrapEdition => ({
  key: 'mentor_2026',
  kind: 'mentor_letter',
  year: 2026,
  designVersion: 'airmail-2026',
  entryBanner: true,
  platformWrap: false,
  platformPublicLink: false,
  hasLetter: true,
  sealed: false,
  sealedAt: null,
  bannerDismissed: false,
  banner: {
    firstName: 'Goodness',
    archetypeKey: 'anchor',
    archetypeIcon: 'anchor',
    body: 'A letter.',
  },
  ...over,
});

const now = new Date('2026-12-20T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

describe('wrapEntryState (PRD 32, Mentor Home)', () => {
  it('the banner while unread and not put off', () => {
    expect(wrapEntryState(edition(), now)).toBe('banner');
  });

  it('the slim bar after Remind me later', () => {
    expect(wrapEntryState(edition({ bannerDismissed: true }), now)).toBe('slim');
  });

  it('the slim bar once sealed, until 14 days after sealing', () => {
    expect(SLIM_BAR_DAYS_AFTER_SEAL).toBe(14);
    const sealed = (d: number) => edition({ sealed: true, sealedAt: daysAgo(d) });
    expect(wrapEntryState(sealed(0), now)).toBe('slim');
    expect(wrapEntryState(sealed(13.99), now)).toBe('slim');
    expect(wrapEntryState(sealed(14), now)).toBe('none');
    expect(wrapEntryState(sealed(30), now)).toBe('none');
  });

  it('a seal with no date keeps the slim bar', () => {
    expect(wrapEntryState(edition({ sealed: true, sealedAt: null }), now)).toBe('slim');
  });

  it('nothing with no letter, the banner switched off, or a platform edition', () => {
    expect(wrapEntryState(null, now)).toBe('none');
    expect(wrapEntryState(edition({ hasLetter: false }), now)).toBe('none');
    expect(wrapEntryState(edition({ entryBanner: false }), now)).toBe('none');
    expect(wrapEntryState(edition({ kind: 'platform' }), now)).toBe('none');
  });
});

describe('which editions Home uses', () => {
  it('the latest letter this mentor has; none from []', () => {
    const a = edition({ key: 'mentor_2025', year: 2025 });
    const b = edition();
    expect(homeLetterEdition([a, b])?.key).toBe('mentor_2026');
    expect(homeLetterEdition([edition({ hasLetter: false })])).toBeNull();
    expect(homeLetterEdition([])).toBeNull();
    expect(homeLetterEdition(null)).toBeNull();
  });

  it('a platform edition only when its wrap is on', () => {
    const p = edition({ key: 'platform_2026', kind: 'platform', platformWrap: true });
    expect(platformEdition([edition(), p])?.key).toBe('platform_2026');
    expect(platformEdition([{ ...p, platformWrap: false }])).toBeNull();
  });
});
