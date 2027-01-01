import { Notice } from '@/components/molecules/Notice/Notice';
import { ONBOARDING_FLOW_COPY as COPY } from '@/lib/copy/onboardingFlow';
import styles from './ResumeNotice.module.css';

/** "We saved your answers" with Start over, on both onboardings. */
export function ResumeNotice({
  onStartOver,
  disabled,
}: {
  onStartOver: () => void;
  disabled: boolean;
}) {
  return (
    <Notice
      tone="info"
      icon="history"
      action={
        <button
          type="button"
          className={styles.startOver}
          onClick={onStartOver}
          disabled={disabled}
        >
          {COPY.startOver}
        </button>
      }
    >
      {COPY.resume}
    </Notice>
  );
}
