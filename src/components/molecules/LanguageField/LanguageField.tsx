import { FormField } from '@/components/molecules/FormField/FormField';
import { LanguageChips } from '@/components/molecules/LanguageChips/LanguageChips';
import { ADD_ANOTHER_COPY as C } from '@/lib/copy/profileForm';
import type { LanguageOption, LanguageSearch } from '@/types/language';

type LanguageFieldProps = {
  label: string;
  hint?: string;
  value: LanguageOption[];
  onChange: (next: LanguageOption[]) => void;
  languages: LanguageSearch;
};

/**
 * "Languages you speak" / "Languages you mentor in": the one language field,
 * on Settings for both roles and in the profile's "Edit background".
 */
export function LanguageField({ label, hint, value, onChange, languages }: LanguageFieldProps) {
  const { commonFailed, commonLoading, ...search } = languages;
  return (
    <FormField group label={label} hint={hint}>
      {(control) => (
        <LanguageChips
          label={label}
          focusKey="langs"
          describedBy={control['aria-describedby']}
          selected={value}
          onToggle={(l) =>
            onChange(
              value.some((x) => x.id === l.id) ? value.filter((x) => x.id !== l.id) : [...value, l],
            )
          }
          {...search}
          commonLoading={commonLoading ? C.commonLanguagesLoading : undefined}
          commonFailed={
            commonFailed && {
              text: C.commonLanguagesFailed,
              retry: C.retry,
              onRetry: commonFailed.retry,
              at: commonFailed.at,
            }
          }
          copy={{
            add: C.addLanguage,
            addButton: C.add,
            cancel: C.cancel,
            placeholder: C.addLanguagePlaceholder,
            searching: C.searching,
            searchFailed: C.languageSearchFailed,
            noMatch: C.noLanguageMatch,
          }}
        />
      )}
    </FormField>
  );
}
