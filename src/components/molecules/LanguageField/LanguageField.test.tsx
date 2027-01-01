import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { LanguageSearch } from '@/types/language';
import { LanguageField } from './LanguageField';

const en = { id: 'en', label: 'English' };
const fr = { id: 'fr', label: 'French' };
const languages: LanguageSearch = {
  common: [en, fr],
  query: '',
  onQueryChange: vi.fn(),
  results: [],
  status: 'ready',
};

function field(over: Partial<LanguageSearch> = {}) {
  const onChange = vi.fn();
  render(
    <LanguageField
      label="Languages you speak"
      hint="So mentors know."
      value={[en]}
      onChange={onChange}
      languages={{ ...languages, ...over }}
    />,
  );
  return onChange;
}

describe('LanguageField', () => {
  it('a chip adds a language, and pressing a picked one takes it off', async () => {
    const onChange = field();
    await userEvent.click(screen.getByRole('button', { name: 'French' }));
    expect(onChange).toHaveBeenLastCalledWith([en, fr]);
    await userEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it('is a group named by its label and described by its hint', () => {
    field();
    expect(screen.getByRole('group', { name: 'Languages you speak' })).toHaveAccessibleDescription(
      'So mentors know.',
    );
  });

  it('taking off a language that is not a common one keeps focus in the field', async () => {
    const twi = { id: 'tw', label: 'Twi' };
    function Live() {
      const [value, setValue] = useState([en, twi]);
      return <LanguageField label="L" value={value} onChange={setValue} languages={languages} />;
    }
    render(<Live />);
    await userEvent.click(screen.getByRole('button', { name: 'Twi' }));
    expect(screen.queryByRole('button', { name: 'Twi' })).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add another language' })).toHaveFocus(),
    );
  });

  it('says the common languages are loading', async () => {
    field({ common: [], commonLoading: true });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Loading languages…'));
  });

  it('says when the common languages did not load, with a way to retry', async () => {
    const retry = vi.fn();
    field({ common: [], commonFailed: { retry, at: 1 } });
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
});
