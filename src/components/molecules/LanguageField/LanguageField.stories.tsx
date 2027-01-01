import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { COMMON_LANGUAGES } from '@/lib/copy/profileForm';
import type { LanguageOption } from '@/types/language';
import { LanguageField } from './LanguageField';

const common = COMMON_LANGUAGES.mentee.map((label) => ({ id: label, label }));

function Live({ failed }: { failed?: boolean }) {
  const [value, setValue] = useState<LanguageOption[]>(failed ? [] : [common[0]!]);
  const [query, setQuery] = useState('');
  return (
    <LanguageField
      label="Languages you speak (optional)"
      hint="So you can have sessions in the language you’re most comfortable in."
      value={value}
      onChange={setValue}
      languages={{
        common: failed ? [] : common,
        query,
        onQueryChange: setQuery,
        results: [{ id: 'Twi', label: 'Twi' }],
        status: 'ready',
        commonFailed: failed ? { retry: fn(), at: 1 } : undefined,
      }}
    />
  );
}

const meta: Meta<typeof LanguageField> = {
  title: 'Molecules/LanguageField',
  component: LanguageField,
};
export default meta;
type Story = StoryObj;

export const Default: Story = { render: () => <Live /> };
export const CommonFailed: Story = { render: () => <Live failed /> };
