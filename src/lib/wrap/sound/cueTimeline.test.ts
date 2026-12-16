import {
  cuesForCrossing,
  cuesOnEnter,
  cuesOnSoundOn,
  sceneMusic,
  SCENE_KEYS,
  warpContentsTime,
} from './cueTimeline';

const names = (actions: ReturnType<typeof cuesForCrossing>) =>
  actions.map((a) => (a.kind === 'cue' ? a.cue : 'music'));

describe('cue timeline', () => {
  it('every confetti burst pops as it starts (contents, both recap bursts, goals once set)', () => {
    // contentsFrame's burst starts at tau 0: t = 0.27 * 15 / 18 on the raw clock.
    const contentsBurst = (0.27 * 15) / 18;
    expect(warpContentsTime(contentsBurst)).toBeCloseTo(0.1875, 3);
    expect(
      names(cuesForCrossing('contents', contentsBurst - 0.01, contentsBurst + 0.01)),
    ).toContain('confettiPop');
    expect(names(cuesForCrossing('recap', 0.35, 0.365))).toEqual(['confettiPop']);
    expect(names(cuesForCrossing('recap', 0.65, 0.67))).toEqual(['confettiPop']);
    expect(names(cuesForCrossing('goals', 0.15, 0.17, { done: true }))).toEqual(['confettiPop']);
    expect(names(cuesForCrossing('goals', 0.15, 0.17))).toEqual([]);
  });

  it('fires the cues whose threshold the progress crosses', () => {
    expect(names(cuesForCrossing('member_since', 0.1, 0.25))).toEqual(['softTap', 'softTap']);
    expect(cuesForCrossing('archetype', 0.46, 0.5)).toEqual([
      { kind: 'cue', cue: 'fanfareHit' },
      { kind: 'cue', cue: 'stampThump' },
    ]);
  });

  it('fires a threshold once: at the boundary, not again from it, and never going back', () => {
    expect(names(cuesForCrossing('reach', 0.4, 0.45))).toEqual(['paperFlutter']);
    expect(cuesForCrossing('reach', 0.45, 0.5)).toEqual([]);
    expect(cuesForCrossing('reach', 0.9, 0.1)).toEqual([]);
  });

  it('passes burst options through', () => {
    expect(cuesForCrossing('envelope', 0.62, 0.65, { done: true })).toEqual([
      { kind: 'cue', cue: 'typing', opts: { n: 12, dur: 0.5 } },
    ]);
  });

  it('splits the envelope into before and after opening, with the music in between', () => {
    expect(names(cuesForCrossing('envelope', 0, 1))).toEqual(['envelopeArrive']);
    expect(names(cuesForCrossing('envelope', 0, 1, { done: true }))).toEqual([
      'sealCrack',
      'flapLift',
      'paperGlide',
      'paperRustle',
      'music',
      'penStrike',
      'typing',
    ]);
  });

  it('strikes a wrong guess only', () => {
    expect(names(cuesForCrossing('rhythm', 0, 0.2, { done: true, wrong: true }))).toEqual([
      'penStrike',
      'pencilCircle',
    ]);
    expect(names(cuesForCrossing('rhythm', 0, 0.2, { done: true }))).toEqual(['pencilCircle']);
    expect(cuesForCrossing('topics', 0, 1, { done: true })).toEqual([]);
    expect(cuesForCrossing('topics', 0, 0.2)).toEqual([]);
  });

  it('plays the goals cues for the side of setting them', () => {
    expect(names(cuesForCrossing('goals', 0, 1))).toEqual(['typing', 'paperGlide']);
    expect(names(cuesForCrossing('goals', 0, 1, { done: true }))).toEqual([
      'stampThump',
      'confettiPop',
      'penScratch',
    ]);
  });

  it('reads the contents thresholds on the warped clock', () => {
    expect(warpContentsTime(0.6)).toBeCloseTo(0.5);
    expect(warpContentsTime(0.75)).toBeCloseTo(0.625);
    expect(warpContentsTime(0.76)).toBeCloseTo(0.8);
    // paperFlutter at warped 0.5 is raw 0.6, not raw 0.5.
    expect(cuesForCrossing('contents', 0.45, 0.55)).toEqual([]);
    expect(names(cuesForCrossing('contents', 0.55, 0.61))).toEqual(['paperFlutter']);
    expect(names(cuesForCrossing('contents', 0, 0.3)).filter((c) => c === 'softTap')).toHaveLength(
      6,
    );
  });

  it('plays momentum’s own cues (LetterV3 slide 6), with the shimmer on its stamp', () => {
    expect(names(cuesForCrossing('momentum', 0, 1))).toEqual([
      'pencilCircle',
      'paperGlide',
      'keyClack',
      'stampThump',
      'trophyShimmer',
      'penScratch',
    ]);
  });

  it('rings the trophy shimmer right after each stat stamp, for every tier', () => {
    expect(names(cuesForCrossing('member_since', 0.67, 0.681))).toEqual([
      'stampThump',
      'trophyShimmer',
    ]);
    expect(names(cuesForCrossing('consistency', 0.78, 0.8))).toEqual([
      'stampThump',
      'trophyShimmer',
    ]);
    expect(names(cuesForCrossing('rhythm', 0.62, 0.64, { done: true }))).toEqual([
      'stampThump',
      'trophyShimmer',
    ]);
    expect(names(cuesForCrossing('rhythm', 0.62, 0.64))).toEqual([]);
  });

  it('crowns the archetype with the fanfare and cheers the recap', () => {
    expect(names(cuesForCrossing('archetype', 0, 1))).toEqual([
      'drumroll',
      'fanfareHit',
      'stampThump',
    ]);
    expect(names(cuesForCrossing('recap', 0.3, 0.4))).toEqual(['confettiPop', 'crowdCheer']);
  });

  it('turning sound on replays the arrival only while the envelope is closed', () => {
    expect(cuesOnSoundOn('envelope')).toEqual([{ kind: 'cue', cue: 'envelopeArrive' }]);
    expect(cuesOnSoundOn('envelope', { done: true })).toEqual([]);
    expect(cuesOnSoundOn('member_since')).toEqual([]);
  });

  it('flips the page from the minutes quiz on', () => {
    expect(cuesOnEnter('contents')).toEqual([]);
    expect(cuesOnEnter('minutes')).toEqual([{ kind: 'cue', cue: 'pageFlip' }]);
  });

  it('keeps the music off on the envelope and the letter, sparse on the quiet scenes', () => {
    expect(sceneMusic('envelope').on).toBe(false);
    expect(sceneMusic('letter')).toEqual({ on: false, intensity: 0 });
    expect(sceneMusic('rating')).toEqual({ on: true, intensity: 0 });
    expect(sceneMusic('reach')).toEqual({ on: true, intensity: 1 });
  });

  it('covers every PRD scene key', () => {
    for (const key of SCENE_KEYS) expect(() => cuesForCrossing(key, 0, 1)).not.toThrow();
  });
});
