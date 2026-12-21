import type { ComponentProps } from 'react';
import { PresencePerson } from '@/components/molecules/PresencePerson/PresencePerson';
import {
  hasAnswersToShow,
  PrepAnswers,
  PrepGuide,
  type GuideTip,
} from '@/components/organisms/SessionPrep/SessionPrep';
import { CALL_COPY, PREP_COPY } from '@/lib/copy/session';
import styles from './CallScreen.module.css';

type Person = Omit<ComponentProps<typeof PresencePerson>, 'layout' | 'message' | 'onTint'>;

type CallInfoProps = {
  /** You first, then the other person. */
  people: Person[];
  answersTitle: string;
  answers: ComponentProps<typeof PrepAnswers>;
  guide: GuideTip[];
};

/**
 * Session info (Session Join.dc.html call panel and phone sheet): who is in
 * the call, the booking answers and the quick guide. The same parts the
 * session page shows, in the call's panel.
 */
export function CallInfo({ people, answersTitle, answers, guide }: CallInfoProps) {
  return (
    <div className={styles.info}>
      <section className={styles.infoSection}>
        <h3 className={styles.caption}>{CALL_COPY.panel.inCall}</h3>
        {people.map((p) => (
          <PresencePerson key={p.person.id} {...p} layout="row" />
        ))}
      </section>
      {hasAnswersToShow(answers) && (
        <section className={styles.infoSection}>
          <h3 className={styles.caption}>{answersTitle}</h3>
          <PrepAnswers {...answers} />
        </section>
      )}
      <section className={styles.infoSection}>
        <h3 className={styles.caption}>{PREP_COPY.guideTitle}</h3>
        <PrepGuide guide={guide} />
      </section>
    </div>
  );
}
