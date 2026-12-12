import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { goodness, muhammad } from '../sceneTestKit';
import { answerFrame, askFrame, optionOrder, selectTopics, topicIcon } from './topicsFrame';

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

  it('draws each help area with its glyph, and an unknown one with the scene glyph', () => {
    expect(topicIcon('document-preparation')).toBe('description');
    expect(topicIcon('something-new')).toBe('lightbulb');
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
});
