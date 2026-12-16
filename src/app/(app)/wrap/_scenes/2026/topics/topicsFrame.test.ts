import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { active, goodness, light, muhammad } from '../sceneTestKit';
import {
  answerFrame,
  askFrame,
  isRightPick,
  isTopic,
  leadWith,
  optionOrder,
  selectTopics,
} from './topicsFrame';

describe('topics scene maths', () => {
  it('selects the topics in the backend order', () => {
    expect(selectTopics(goodness()).topics.map((x) => x.pct)).toEqual([42, 23, 17, 11, 7]);
    expect(selectTopics(muhammad()).topics).toHaveLength(2);
  });

  it('offers the options A to Z, so the top topic is not always first', () => {
    const { topics } = selectTopics(goodness());
    const order = optionOrder(topics);
    expect(order.map((k) => topics[k]!.displayName)).toEqual([
      'Document preparation',
      'Interview prep',
      'Scholarships & funding',
      'School & program selection',
      'Test prep',
    ]);
    // Muhammad's top topic (School & program selection) comes second.
    const m = selectTopics(muhammad()).topics;
    expect(optionOrder(m)[0]).not.toBe(0);
  });

  it('types the question in, then shows the options', () => {
    expect(askFrame(0)).toMatchObject({ question: '', caret: true, optionsOpacity: 0 });
    expect(askFrame(1)).toMatchObject({ question: C.topicsAsk, caret: false, optionsOpacity: 1 });
  });

  it('fills the ranking, each bar against the top topic', () => {
    const { topics } = selectTopics(goodness());
    const end = answerFrame(1, topics);
    expect(end.topPct).toBe(42);
    expect(end.rest[0]).toEqual({ pct: 23, width: (23 / 42) * 100 });
    expect(answerFrame(0, topics).rest[0]!.width).toBe(0);
  });

  it('v2 ranks figures.topics for both tiers, at most five', () => {
    expect(selectTopics(active()).topics.map((x) => x.pct)).toEqual([42, 23, 17, 11, 7]);
    expect(selectTopics(light()).topics.map((x) => x.pct)).toEqual([75, 25]);
    const l = active();
    l.figures.topics = [...l.figures.topics, { slug: 'x', displayName: 'X', pct: 1 }];
    expect(selectTopics(l).topics).toHaveLength(5);
  });

  it('on a tie, the top topic heads the ranking', () => {
    const l = light();
    l.figures.topTopic = { key: 'school-program-selection', displayName: 'S', sessions: 2 };
    l.figures.topics = [
      { slug: 'document-preparation', displayName: 'Document preparation', pct: 50 },
      { slug: 'school-selection', displayName: 'School & program selection', pct: 50 },
    ];
    expect(selectTopics(l).topics.map((x) => x.slug)).toEqual([
      'school-selection',
      'document-preparation',
    ]);
    // No tie: the server's order stands.
    l.figures.topics[1]!.pct = 40;
    expect(selectTopics(l).topics[0]!.slug).toBe('document-preparation');
  });

  it('matches an offering slug to its canonical topic', () => {
    expect(isTopic('school-selection', 'school-program-selection')).toBe(true);
    expect(isTopic('program-selection', 'school-program-selection')).toBe(true);
    expect(isTopic('school-selection', 'school-selection')).toBe(true);
    expect(isTopic('test-preparation', 'document-preparation')).toBe(false);
  });

  it('no top topic: nothing ranked', () => {
    const l = light();
    l.figures.topTopic = null;
    expect(selectTopics(l)).toMatchObject({ top: null, topics: [] });
  });
});

describe('isRightPick', () => {
  const topics = [
    { slug: 'scholarships', displayName: 'Scholarships', pct: 30 },
    { slug: 'document_preparation', displayName: 'Document preparation', pct: 30 },
    { slug: 'interviews', displayName: 'Interviews', pct: 20 },
  ];
  it('the answer, or a topic tied with it at the top, is right', () => {
    expect(isRightPick(topics, 'scholarships', 'scholarships')).toBe(true);
    expect(isRightPick(topics, 'scholarships', 'document_preparation')).toBe(true);
    expect(isRightPick(topics, 'scholarships', 'interviews')).toBe(false);
  });
  it('a tied pick can head the ranking', () => {
    expect(leadWith(topics, 'document_preparation')[0]!.slug).toBe('document_preparation');
    expect(leadWith(topics, 'interviews')[0]!.slug).toBe('scholarships');
  });
});
