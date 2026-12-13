import {
  MOCK_WRAP_KEY,
  goodnessLetter,
  mockGoalsBody,
  mockPatchWrapState,
  mockSealWrap,
  mockWrapLetterFor,
  muhammadLetter,
} from './wraps';
import { activeLetterV2, lightLetterV2 } from './wrapsV2';

afterEach(() => vi.unstubAllEnvs());

describe('wrap fixtures', () => {
  it('play exactly one of Consistency and Momentum', () => {
    for (const l of [goodnessLetter(), muhammadLetter()]) {
      const has = (k: string) => l.scenes.includes(k);
      expect(has('consistency') !== has('momentum')).toBe(true);
      expect(l.scenes.at(0)).toBe('envelope');
      expect(l.scenes.at(-1)).toBe('letter');
      expect(l.figures.months).toHaveLength(12);
      expect(l.figures.weekdays).toHaveLength(7);
    }
  });

  it('are fresh objects on every call', () => {
    const a = goodnessLetter();
    a.figures.months[0] = 99;
    expect(goodnessLetter().figures.months[0]).toBe(3);
  });
});

describe('the phase A wrap mock', () => {
  it('serves Goodness by default, Muhammad or nothing on MOCK_WRAP', () => {
    expect(mockWrapLetterFor(MOCK_WRAP_KEY)?.edition.design_version).toBe('v2');
    vi.stubEnv('MOCK_WRAP', 'muhammad');
    expect(mockWrapLetterFor(MOCK_WRAP_KEY)?.edition.design_version).toBe('v3');
    vi.stubEnv('MOCK_WRAP', 'off');
    expect(mockWrapLetterFor(MOCK_WRAP_KEY)).toBeNull();
  });

  it('answers 404 for an unknown key', () => {
    expect(mockWrapLetterFor('mentor_1999')).toBeNull();
  });

  it('keeps the state the writes return', () => {
    expect(mockPatchWrapState({ last_scene_key: 'reach' }).first_opened_at).not.toBeNull();
    const sealed = mockSealWrap().sealed_at;
    expect(mockSealWrap().sealed_at).toBe(sealed);
    expect(mockWrapLetterFor(MOCK_WRAP_KEY)?.state.last_scene_key).toBe('reach');
  });

  it('refuses goals outside the contract limits', () => {
    expect(mockGoalsBody({ mentees: 25, hours: 40, sessions: 40 })).toEqual({
      mentees: 25,
      hours: 40,
      sessions: 40,
    });
    expect(mockGoalsBody({ mentees: 0, hours: 40, sessions: 40 })).toBeNull();
    expect(mockGoalsBody({ mentees: 25, hours: 501, sessions: 40 })).toBeNull();
    expect(mockGoalsBody({ mentees: 25, hours: 40 })).toBeNull();
    expect(mockGoalsBody(null)).toBeNull();
  });
});

describe('the v2 mentors (demo letters)', () => {
  it('name their own mentor everywhere, never the v1 fixture they are built on', () => {
    for (const [letter, name, base] of [
      [activeLetterV2(), 'Adaeze', 'Goodness'],
      [lightLetterV2(), 'Tolu', 'Muhammad'],
    ] as const) {
      const words = JSON.stringify({ mentor: letter.mentor, content: letter.content });
      expect(words).not.toContain(base);
      expect(words.toLowerCase()).not.toContain(base.toLowerCase());
      expect(letter.content.letter[1]).toContain(name);
      expect(letter.content.banner_body).toBe(`${name}, your 2026 letter has arrived.`);
      expect(letter.content.carousel_post).toContain(letter.mentor.handle);
      expect(letter.mentor.profile_url).toContain(letter.mentor.handle);
    }
  });
});
