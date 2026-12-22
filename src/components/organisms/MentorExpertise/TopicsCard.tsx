'use client';

import { useId, type Ref } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Icon } from '@/components/atoms/Icon/Icon';
import { StateCard } from '@/components/molecules/StateCard/StateCard';
import { MENTOR_EXPERTISE_COPY as C } from '@/lib/copy/mentorSettings';
import { cx } from '@/lib/utils/cx';
import styles from './MentorExpertise.module.css';
import { CardHeader } from '@/components/molecules/CardHeader/CardHeader';

type TopicsCardProps = {
  topics: { slug: string; label: string }[];
  onEdit: () => void;
  /** The control that opens the topics modal, so focus can come back to it. */
  editRef?: Ref<HTMLButtonElement>;
};

/**
 * "What you help with" (Mentor Settings.dc.html `topicsListModal` /
 * `topicsEmptyModal`): the chosen topics with Edit, or the empty state with
 * "Choose topics". The topics modal does the saving.
 */
export function TopicsCard({ topics, onEdit, editRef }: TopicsCardProps) {
  const id = useId();
  const empty = topics.length === 0;
  return (
    <section className={cx(styles.card, styles.padded)} aria-labelledby={id}>
      <CardHeader
        id={id}
        title={C.topicsTitle}
        sub={C.topicsSub}
        action={
          !empty && (
            <Button
              ref={editRef}
              variant="text"
              size="small"
              icon="edit"
              aria-label={C.editTopicsLabel}
              onClick={onEdit}
            >
              {C.editTopics}
            </Button>
          )
        }
      />
      {empty ? (
        <div className={styles.topicsEmpty}>
          <StateCard
            illustration="search-results"
            title={C.topicsEmptyTitle}
            body={C.topicsEmptyBody}
            actions={
              <Button ref={editRef} variant="primary" size="medium" onClick={onEdit}>
                {C.chooseTopics}
              </Button>
            }
          />
        </div>
      ) : (
        <ul className={styles.topics}>
          {topics.map((t) => (
            <li key={t.slug} className={styles.topic}>
              <Icon name="check" size={16} />
              {t.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
