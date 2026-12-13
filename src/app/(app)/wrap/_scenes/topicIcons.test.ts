import { topicIcon } from './topicIcons';

describe('topicIcon', () => {
  it('draws each help area with its glyph', () => {
    expect(topicIcon('document-preparation')).toBe('description');
    expect(topicIcon('scholarships-financial-aid')).toBe('payments');
  });

  it('falls back to a generic glyph for a slug it does not know', () => {
    expect(topicIcon('something-new')).toBe('lightbulb');
    expect(topicIcon('')).toBe('lightbulb');
  });
});
