import { useId, useRef } from 'react';
import { Icon } from '@/components/atoms/Icon/Icon';
import { RemovableChip } from '@/components/molecules/RemovableChip/RemovableChip';
import { cx } from '@/lib/utils/cx';
import styles from './LanguagePicker.module.css';
import { plural } from '@/lib/copy/common';
import { FieldError } from '@/components/molecules/FieldError/FieldError';

export type LanguageOption = { id: string; label: string };

type LanguagePickerProps = {
  label: string;
  selected: LanguageOption[];
  /** What the search found (the common set while the query is empty). */
  results: LanguageOption[];
  query: string;
  onQueryChange: (q: string) => void;
  onToggle: (language: LanguageOption) => void;
  /** The results' own states: the selected list above stays either way. */
  status: 'loading' | 'error' | 'ready';
  onRetry: () => void;
  /** Our copy for what is wrong (e.g. none picked). */
  error?: string;
};

/**
 * Pick several languages from a long, searched list
 * (ProfileItemModal.dc.html `isBackground`): the chosen ones as removable
 * pills in a box with the search field, and toggle rows under it. The catalog
 * holds thousands of languages, so the rows are what the search returned.
 */
export function LanguagePicker({
  label,
  selected,
  results,
  query,
  onQueryChange,
  onToggle,
  status,
  onRetry,
  error,
}: LanguagePickerProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  // The removed pill's × is gone: focus the next one, else the search field.
  const remove = (l: LanguageOption, i: number) => {
    onToggle(l);
    setTimeout(() => {
      const buttons = box.current?.querySelectorAll<HTMLButtonElement>('[data-remove]');
      const next = buttons?.[Math.min(i, buttons.length - 1)];
      (next ?? field.current)?.focus();
    }, 0);
  };
  const on = (l: LanguageOption) => selected.some((s) => s.id === l.id);
  const noMatch = query.trim() ? `No languages match “${query.trim()}”.` : 'No languages to show.';
  // Always in the DOM, so each change is heard (review of #85).
  const announce =
    status === 'error'
      ? 'We couldn’t load languages.'
      : status === 'loading'
        ? 'Loading languages…'
        : results.length === 0
          ? noMatch
          : plural(results.length, 'language');
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={error ? `${id}-error` : undefined}
      className={styles.picker}
    >
      <span id={`${id}-label`} className={styles.label}>
        {label}
      </span>
      <div ref={box} className={cx(styles.box, error && styles.invalid)}>
        {selected.map((l, i) => (
          <RemovableChip
            key={l.id}
            size="sm"
            removeLabel={`Remove ${l.label}`}
            onRemove={() => remove(l, i)}
          >
            {l.label}
          </RemovableChip>
        ))}
        <input
          ref={field}
          className={styles.search}
          type="search"
          aria-label="Search languages"
          placeholder="Search languages"
          // Focus lands here when none is picked: read the message with it.
          aria-describedby={error ? `${id}-error` : undefined}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-invalid={!!error || undefined}
        />
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      <p role="status" className="sr-only">
        {announce}
      </p>
      <div className={styles.results} aria-busy={status === 'loading' || undefined}>
        {status === 'error' ? (
          <p className={styles.note}>
            We couldn’t load languages.{' '}
            <button type="button" className={styles.retry} onClick={onRetry}>
              Try again
            </button>
          </p>
        ) : status === 'loading' && results.length === 0 ? (
          <p className={styles.note}>Loading languages…</p>
        ) : results.length === 0 ? (
          <p className={styles.note}>{noMatch}</p>
        ) : (
          results.map((l) => {
            const picked = on(l);
            return (
              <button
                key={l.id}
                type="button"
                aria-pressed={picked}
                className={cx(styles.option, picked && styles.on)}
                onClick={() => onToggle(l)}
              >
                <Icon
                  name={picked ? 'check_box' : 'check_box_outline_blank'}
                  size={18}
                  className={styles.check}
                />
                {l.label}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
