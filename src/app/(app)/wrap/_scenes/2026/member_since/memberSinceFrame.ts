import { easeInOut, easeOut, segment } from '../../../_engine/timeline';
import { stampDrop, type StampDrop } from '../frame';

/**
 * Member since at a moment (LetterV2.dc.html scene 2, its maths as drawn).
 * 15 s: the date and the all-time figures count in on the pale ground; at
 * 0.47 a deep-blue circle opens over them, and stamp 1 drops in with its
 * captions. The frame's ground turns deep blue at 0.55 (registry).
 */
export type MemberSinceFrame = {
  /** The figures block. */
  introOpacity: number;
  introY: number;
  kicker: number;
  headline: number;
  headlineY: number;
  sub: number;
  /** The three figures: count-up progress (countUp eases it) and fade. */
  stats: { p: number; opacity: number }[];
  stillCounting: number;
  /** The deep-blue circle opening, 0..1 of its full size. */
  wipe: number;
  /** The stamp half. */
  stampOn: number;
  line: number;
  lineY: number;
  /** "Stamp 1 of 3" typed in, 0..1. */
  label: number;
  stamp: StampDrop;
  caption1: number;
  caption2: number;
};

/** When the ground turns deep blue (LetterV2: bg #0047b5 at t ≥ .55). */
export const MEMBER_SINCE_TURN = 0.55;

export function memberSinceFrame(t: number): MemberSinceFrame {
  const sg = (a: number, b: number) => segment(t, a, b);
  const stat = (a: number) => ({ p: sg(a, a + 0.08), opacity: sg(a, a + 0.02) });
  return {
    introOpacity: 1 - sg(0.5, 0.56),
    introY: -easeOut(sg(0.47, 0.55)) * 36,
    kicker: sg(0, 0.03),
    headline: sg(0.02, 0.07),
    headlineY: (1 - sg(0.02, 0.07)) * 14,
    sub: sg(0.08, 0.12),
    stats: [stat(0.13), stat(0.2), stat(0.27)],
    stillCounting: sg(0.37, 0.41),
    wipe: easeInOut(sg(0.47, 0.55)),
    stampOn: sg(0.53, 0.56),
    line: sg(0.54, 0.58),
    lineY: (1 - easeOut(sg(0.54, 0.58))) * 16,
    label: sg(0.585, 0.615),
    stamp: stampDrop(sg(0.625, 0.7)),
    caption1: sg(0.73, 0.77),
    caption2: sg(0.77, 0.81),
  };
}
