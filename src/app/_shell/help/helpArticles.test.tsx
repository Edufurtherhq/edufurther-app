import { articleContext } from './helpArticles';
import { INDEX } from './help.harness';

const keys = (picked?: string[], key = 'book1') =>
  articleContext(INDEX, key, picked).related.map((r) => r.key);

describe('articleContext: Related under an article', () => {
  it('the article’s hand-picked list first, in its order, with the index’s titles', () => {
    expect(articleContext(INDEX, 'book1', ['credits1', 'noshow']).related).toEqual([
      { key: 'credits1', title: 'How credits work', href: '/help/articles/credits1' },
      { key: 'noshow', title: 'If someone doesn’t show up', href: '/help/articles/noshow' },
    ]);
  });

  it('keeps only what this role’s index has, never the article itself', () => {
    // mentor1 is another role's (not in this index); book1 is the article.
    expect(keys(['mentor1', 'book1', 'expire'])).toEqual(['expire']);
  });

  it('at most three', () => {
    expect(keys(['noshow', 'expire', 'pending', 'change', 'credits1'])).toEqual([
      'noshow',
      'expire',
      'pending',
    ]);
  });

  it('no list, or none of it this role’s: the topic’s other articles', () => {
    const topic = ['change', 'pending', 'expire'];
    expect(keys()).toEqual(topic);
    expect(keys([])).toEqual(topic);
    expect(keys(['mentor1', 'gone12'])).toEqual(topic);
  });

  it('no index yet: nothing', () => {
    expect(articleContext(null, 'book1', ['credits1']).related).toEqual([]);
  });
});
