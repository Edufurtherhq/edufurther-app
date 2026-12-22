import { useId } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { GoogleButton } from '@/components/molecules/GoogleButton/GoogleButton';
import { LegalLine } from '@/components/molecules/LegalLine/LegalLine';
import { GOOGLE_SIGN_IN_FAILED } from '@/lib/copy/auth';
import { emailTypoFix } from '@/lib/utils/emailTypo';
import { cx } from '@/lib/utils/cx';
import { FieldError } from '@/components/molecules/FieldError/FieldError';
import { FullNameField } from '@/components/molecules/FullNameField/FullNameField';
import type { SignInMode, StartError } from './types';
import styles from './SignInForm.module.css';

const START_ERROR: Record<StartError, string> = {
  sendFailed: 'We couldn’t send your code. Check your connection and try again.',
  sendUnavailable: 'We couldn’t send your code right now. Try again in a few minutes.',
  googleError: GOOGLE_SIGN_IN_FAILED,
};

type StartStepBase = {
  mode: SignInMode;
  email: string;
  onEmailChange: (value: string) => void;
  /** Asked at sign-up only. */
  fullName?: string;
  onFullNameChange?: (value: string) => void;
  nameError?: string;
  /** Enter was pressed with a name that doesn't pass: say why. */
  revealName?: boolean;
  sending?: boolean;
  error?: StartError;
  offline?: boolean;
  googleBusy?: boolean;
  lastUsed?: boolean;
  onGoogle: () => void;
  /** Google waits too (the booking step, until there is a time to book). */
  googleDisabled?: boolean;
  /** The terms line under Google: at sign-up by default. */
  legal?: boolean;
};

export type StartStepProps = StartStepBase &
  (
    | {
        /** The sign-in page: the step owns "Email me a code". */
        context?: 'page';
        /** "Email me a code" may be pressed: a valid email, and a valid name at sign-up. */
        canSend: boolean;
      }
    | {
        /**
         * The booking modal's guest step (BookingModal.dc.html): tighter rows
         * (12px, 8px round "or"), and the modal footer's button sends the code,
         * so none here; Enter in the field still submits the host's form.
         */
        context: 'booking';
        canSend?: never;
      }
  );

/**
 * Sign-up: Full name, Email; log-in: Email. Then the code button, "or", Google
 * (Sign In.dc.html `isStart`). The booking modal's guest step is this one too
 * (`context="booking"`): one email field, typo fix, "or" and Google.
 */
export function StartStep({
  mode,
  email,
  onEmailChange,
  fullName,
  onFullNameChange,
  nameError,
  revealName,
  canSend,
  sending,
  error,
  offline,
  googleBusy,
  lastUsed,
  onGoogle,
  googleDisabled,
  legal = mode === 'signup',
  context = 'page',
}: StartStepProps) {
  const signup = mode === 'signup';
  const booking = context === 'booking';
  const fix = emailTypoFix(email);
  const typoId = useId();
  const errorId = useId();
  const describedBy = [fix && typoId, error && errorId].filter(Boolean).join(' ') || undefined;
  // One way in at a time: while a code is being sent, Google waits, and the
  // reverse; the fields hold still so the code step names the address used.
  const busy = !!sending || !!googleBusy;
  // Never the native `disabled`: any of these can change while the button has
  // focus (the connection drops or returns), and disabling a focused button
  // throws focus to <body>. aria-disabled, and the form's submit refuses.
  const held = !canSend || !!offline || !!googleBusy;
  return (
    <div className={cx(styles.step, booking && styles.compact)}>
      {signup && onFullNameChange && (
        <FullNameField
          value={fullName ?? ''}
          onChange={onFullNameChange}
          serverError={nameError}
          reveal={revealName}
          readOnly={busy}
        />
      )}
      <label className={styles.label}>
        Email
        <Input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          readOnly={busy}
          aria-describedby={describedBy}
          fieldSize="xl"
        />
      </label>
      {fix && (
        <p id={typoId} className={styles.typo}>
          Did you mean{' '}
          <button
            type="button"
            className={cx(styles.textButton, styles.xs)}
            onClick={() => onEmailChange(fix)}
          >
            {fix}
          </button>
          ?
        </p>
      )}
      {error && <FieldError id={errorId}>{START_ERROR[error]}</FieldError>}
      {!booking && (
        <Button
          type="submit"
          size="large"
          fullWidth
          aria-disabled={held || undefined}
          className={cx(held && styles.held)}
          busy={sending}
        >
          {sending ? 'Sending code…' : 'Email me a code'}
        </Button>
      )}
      <p className={styles.or}>or</p>
      <GoogleButton
        onClick={onGoogle}
        busy={googleBusy}
        disabled={offline || sending || googleDisabled}
        lastUsed={lastUsed && !signup}
      />
      {legal && <LegalLine />}
    </div>
  );
}
