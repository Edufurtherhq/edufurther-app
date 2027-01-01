import { CountryPicker } from '@/components/molecules/CountryPicker/CountryPicker';
import { FormField } from '@/components/molecules/FormField/FormField';
import { LanguageField } from '@/components/molecules/LanguageField/LanguageField';
import { MENTOR_PROFILE_COPY } from '@/lib/copy/mentorSettings';
import type { LanguageOption, LanguageSearch } from '@/types/language';
import styles from './BackgroundFields.module.css';

export type BackgroundValues = {
  originId: string;
  studyId: string;
  languages: LanguageOption[];
};
export type BackgroundErrors = Partial<Record<'origin' | 'study', string>>;

type BackgroundFieldsProps = {
  values: BackgroundValues;
  onChange: (next: BackgroundValues) => void;
  countries: { id: string; label: string }[];
  languages: LanguageSearch;
  errors?: BackgroundErrors;
};

/**
 * "Edit background" (ProfileItemModal.dc.html `background`): where the mentor
 * is from, where they studied, and the languages they mentor in. Rendered as
 * siblings, so the modal's own gap spaces them as drawn.
 */
export function BackgroundFields({
  values,
  onChange,
  countries,
  languages,
  errors = {},
}: BackgroundFieldsProps) {
  return (
    <>
      <div className={styles.row}>
        <FormField label="From" error={errors.origin}>
          {(c) => (
            <CountryPicker
              {...c}
              options={countries}
              value={values.originId}
              onChange={(id) => onChange({ ...values, originId: id })}
            />
          )}
        </FormField>
        <FormField label="Studied in" error={errors.study}>
          {(c) => (
            <CountryPicker
              {...c}
              options={countries}
              value={values.studyId}
              onChange={(id) => onChange({ ...values, studyId: id })}
            />
          )}
        </FormField>
      </div>
      <LanguageField
        label={MENTOR_PROFILE_COPY.languages}
        value={values.languages}
        onChange={(next) => onChange({ ...values, languages: next })}
        languages={languages}
      />
    </>
  );
}
