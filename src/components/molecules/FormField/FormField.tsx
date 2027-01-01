import { useId, type ReactNode } from 'react';
import { FieldError } from '@/components/molecules/FieldError/FieldError';
import styles from './FormField.module.css';

/** What the control needs to be labelled and described by the field (Input, Textarea, Select). */
export type FieldControlProps = {
  id: string;
  'aria-describedby'?: string;
  /** The atoms turn this into aria-invalid. */
  invalid: boolean;
};

type FormFieldProps = {
  label: string;
  /** Guidance under the control (design: 12px, ink-500). */
  hint?: ReactNode;
  /**
   * Right of the label, e.g. "120 / 500". Not a live region: announcing every
   * keystroke is noise. The control's maxLength does the enforcing.
   */
  counter?: string;
  /** Our copy for what is wrong. Replaces nothing: the hint stays. */
  error?: string;
  /** A 12px label, for forms set in place on a page (Mentor Profile.dc.html edit). */
  compact?: boolean;
  /** The control is a group of its own (chips), named by itself: the label is text, not a <label>. */
  group?: boolean;
  children: (control: FieldControlProps) => ReactNode;
};

/**
 * Label, control, hint (Session Types.dc.html "Session name", "What mentees
 * get"), then the app's one error line, FieldError, under the hint. The
 * description still reads the error first.
 */
export function FormField({
  label,
  hint,
  counter,
  error,
  compact,
  group,
  children,
}: FormFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const labelClass = compact ? `${styles.label} ${styles.compact}` : styles.label;
  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        {group ? (
          <span className={labelClass}>{label}</span>
        ) : (
          <label htmlFor={id} className={labelClass}>
            {label}
          </label>
        )}
        {counter && <span className={styles.counter}>{counter}</span>}
      </div>
      {children({
        id,
        'aria-describedby': describedBy,
        invalid: !!error,
      })}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
