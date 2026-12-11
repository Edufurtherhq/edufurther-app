import { render, screen } from '@testing-library/react';
import { ArticleBody, nameNewTabLinks } from './ArticleBody';

describe('ArticleBody', () => {
  it('a link that opens a new tab says so in its name; a same-tab link does not', () => {
    render(
      <ArticleBody
        html={
          '<p><a href="https://x.example" target="_blank" rel="noopener noreferrer"><strong>Our</strong> guide</a> or <a href="/settings">Settings</a></p>'
        }
      />,
    );
    expect(screen.getByRole('link', { name: 'Our guide (opens in a new tab)' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('any quoting or case of target; a quote in the text cannot leave the attribute', () => {
    expect(nameNewTabLinks("<a href='https://x' TARGET='_blank'>Go</a>")).toContain(
      'aria-label="Go (opens in a new tab)"',
    );
    expect(nameNewTabLinks('<a href="https://x" target=_blank>Say "hi"</a>')).toBe(
      '<a href="https://x" target=_blank aria-label="Say &quot;hi&quot; (opens in a new tab)">Say "hi"</a>',
    );
  });
});
