import type { WrapContent } from '@/lib/api/data/wraps';
import { active, goodness, light, muhammad } from '../sceneTestKit';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import {
  isClose,
  minutesFrame,
  selectMinutes,
  sliderTicks,
  ticketUnit,
  unitCell,
} from './minutesFrame';

describe('selectMinutes', () => {
  it('takes the minutes, the quiz range and, in an old letter, the comparison as written', () => {
    const v = selectMinutes(goodness());
    expect(v.minutes).toBe(2160);
    expect(v.quiz).toEqual({ min: 0, max: 2880, step: 30, start: 1200, tolerance: 120 });
    expect(v.ticket).toMatchObject({
      unitLabel: 'university lectures',
      unitMinutes: 90,
      count: 24,
      cards: false,
    });
    expect(selectMinutes(muhammad()).ticket).toMatchObject({
      unitLabel: 'class periods',
      cards: true,
    });
  });

  it('an old letter under one whole unit shows the minutes alone, no closing', () => {
    const l = muhammad();
    const short = { ...l, figures: { ...l.figures, minutes: 30 } };
    expect(selectMinutes(short).ticket).toBeNull();
  });
});

/** A v2 letter of either year, with the minutes and the server's comparison set. */
function v2(
  tier: 'active' | 'light',
  minutes: number,
  comparison?: Partial<WrapContent['comparison']>,
) {
  const l = tier === 'active' ? active() : light();
  return selectMinutes({
    ...l,
    figures: { ...l.figures, minutes },
    content: { ...l.content, comparison: { ...l.content.comparison, ...comparison } },
  });
}

describe('the ticket by year (LetterV2 lectures, LetterV3 class periods)', () => {
  it('a busy year: 90-minute lectures as blocks, the server comparison kept when it is that unit', () => {
    const t = v2('active', 2160)!.ticket;
    expect(t).toEqual({
      headUnit: 'university lectures',
      unitLabel: 'university lectures',
      unitMinutes: 90,
      count: 24,
      closing:
        'Time you could have spent in 24 lectures of your own, you gave to someone else’s future.',
      cards: false,
    });
  });

  it('a busy year whose server comparison is another unit: the design’s, counted here', () => {
    const t = v2('active', 900, { unitLabel: 'class periods', unitMinutes: 45, count: 20 }).ticket;
    expect(t).toMatchObject({
      unitLabel: 'university lectures',
      unitMinutes: 90,
      count: 10,
      cards: false,
    });
    expect(t?.closing).toBe(
      "Time you could have spent in 10 lectures of your own, you gave to someone else's future.",
    );
  });

  it('a lighter year: 50-minute class periods as numbered cards (150 min: 3, as drawn)', () => {
    const t = v2('light', 150).ticket;
    expect(t).toEqual({
      headUnit: 'class periods',
      unitLabel: 'class periods',
      unitMinutes: 50,
      count: 3,
      closing:
        "Time you could have spent in 3 classes of your own, you gave to someone else's future.",
      cards: true,
    });
  });

  it('one unit is said in the singular; under one whole unit is no ticket', () => {
    expect(v2('light', 50).ticket).toMatchObject({ unitLabel: 'class period', count: 1 });
    expect(v2('light', 50).ticket?.closing).toMatch(/in 1 class of your own/);
    expect(v2('light', 30).ticket).toBeNull();
    expect(v2('light', 49).ticket).toBeNull();
    expect(v2('active', 89).ticket).toBeNull();
    expect(v2('light', 75).ticket?.count).toBe(2);
    expect(v2('light', 0).ticket).toBeNull();
    expect(v2('active', 0).ticket).toBeNull();
  });

  it('a lighter year keeps one row of cards up to eight periods, blocks past that', () => {
    expect(v2('light', 150).ticket).toMatchObject({ count: 3, cards: true });
    expect(v2('light', 175).ticket).toMatchObject({ count: 4, cards: true });
    expect(v2('light', 350).ticket).toMatchObject({ count: 7, cards: true });
    expect(v2('light', 400).ticket).toMatchObject({ count: 8, cards: true });
    expect(v2('light', 450).ticket).toMatchObject({ count: 9, cards: false });
    // A busy year stays blocks at any count.
    expect(v2('active', 360).ticket).toMatchObject({ count: 4, cards: false });
  });
});

describe('minutesFrame', () => {
  it('types the question, then shows the controls, before a guess', () => {
    expect(minutesFrame(0.27, false).question).toBeCloseTo(0.5, 5);
    expect(minutesFrame(0.27, false).controls).toBe(0);
    const end = minutesFrame(1, false);
    expect(end).toMatchObject({ question: 1, controls: 1, askCaret: false, count: 0 });
  });

  it('after the guess: counts in, underlines, fills the units, then the closing line', () => {
    expect(minutesFrame(0.15, true).count).toBe(1);
    expect(minutesFrame(0.43, true).units).toBeCloseTo(0.5, 5);
    expect(minutesFrame(1, true)).toMatchObject({
      underline: 1,
      ticket: 1,
      ticketY: 0,
      units: 1,
      caption: 1,
    });
  });
});

describe('unitCell', () => {
  it('fills each unit in turn, popping while it fills', () => {
    expect(unitCell(0, 0, 24)).toEqual({ filled: false, scale: 1 });
    expect(unitCell(1 / 48, 0, 24).filled).toBe(false);
    expect(unitCell(1 / 24, 0, 24)).toEqual({ filled: true, scale: 1 });
    expect(unitCell(0.75 / 24, 0, 24).scale).toBeGreaterThan(1);
  });
});

describe('sliderTicks and isClose', () => {
  it('marks thirds for V2 and quarters for V3, as drawn', () => {
    expect(sliderTicks(0, 2880)).toEqual([0, 960, 1920, 2880]);
    expect(sliderTicks(0, 400)).toEqual([0, 100, 200, 300, 400]);
  });

  it('is close within the tolerance, either side', () => {
    expect(isClose(2040, 2160, 120)).toBe(true);
    expect(isClose(2290, 2160, 120)).toBe(false);
  });
});

describe('ticketUnit', () => {
  it('names the whole unit when the head fits one line, its last word when not', () => {
    expect(ticketUnit(C.sameTimeIn, 'university lectures', '2,160 min')).toBe('lectures');
    expect(ticketUnit(C.sameTimeIn, 'class periods', '240 min')).toBe('class periods');
  });
});
