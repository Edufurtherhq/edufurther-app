import { goodness, muhammad } from '../sceneTestKit';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { isClose, minutesFrame, selectMinutes, sliderTicks, ticketUnit, unitCell } from './minutesFrame';

describe('selectMinutes', () => {
  it('takes the minutes, the quiz range and the comparison from the letter', () => {
    const v = selectMinutes(goodness());
    expect(v.minutes).toBe(2160);
    expect(v.quiz).toEqual({ min: 0, max: 2880, step: 30, start: 1200, tolerance: 120 });
    expect(v.comparison).toMatchObject({ unitLabel: 'university lectures', unitMinutes: 90, count: 24 });
    expect(selectMinutes(muhammad()).comparison.unitLabel).toBe('class periods');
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
    expect(minutesFrame(1, true)).toMatchObject({ underline: 1, ticket: 1, ticketY: 0, units: 1, caption: 1 });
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
