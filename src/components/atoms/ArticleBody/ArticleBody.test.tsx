import { render, screen } from '@testing-library/react';
import { ArticleBody } from './ArticleBody';

describe('ArticleBody', () => {
  it('a link that opens a new tab says so in its name; a same-tab link does not', () => {
    render(
      <ArticleBody
        html={
          '<p><a href="https://x.example" target="_blank" rel="noopener noreferrer">Our guide</a> or <a href="/settings">Settings</a></p>'
        }
      />,
    );
    expect(screen.getByRole('link', { name: /^Our guide ?\(opens in a new tab\)$/ })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });
});
