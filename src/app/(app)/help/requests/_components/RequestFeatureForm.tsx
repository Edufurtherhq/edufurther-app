'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { ExternalLink } from '@/components/atoms/ExternalLink/ExternalLink';
import { Input, Textarea } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { FormField } from '@/components/molecules/FormField/FormField';
import { ModalShell } from '@/components/templates/ModalShell/ModalShell';
import {
  REQUEST_DETAILS_MAX,
  REQUEST_TITLE_MAX,
  REQUEST_TITLE_MIN,
} from '@/lib/api/data/helpRequests';
import { REQUESTS_COPY, REQUEST_FORM_COPY as C } from '@/lib/copy/helpRequests';
import {
  DEFAULT_REQUEST_AREA,
  DEFAULT_REQUEST_TYPE,
  REQUEST_AREAS_FOR,
  REQUEST_TYPES,
  type RequestArea,
  type RequestType,
} from '@/lib/config/help';
import { HELP_COPY, type HelpContact } from '@/lib/copy/help';
import { SAVE_COPY } from '@/lib/copy/settings';
import type { FeatureRequest, HelpRole } from '@/types/help';
import styles from './FeatureRequests.module.css';

/** What the form sends. */
export type RequestInput = {
  title: string;
  details: string;
  type: RequestType;
  area: RequestArea;
};

const TYPE_OPTIONS = REQUEST_TYPES.map((t) => ({ value: t, label: t }));

type RequestFeatureFormProps = {
  /** The viewer's role: which parts of the app they can pick. */
  role: HelpRole;
  /** Requests like the title so far (from 3 letters; at most 2). */
  similar: FeatureRequest[];
  /** Keys this member voted for. */
  voted: ReadonlySet<string>;
  onVote: (request: FeatureRequest) => void;
  /** The title as typed, for the similar requests (the screen debounces it). */
  onTitleChange: (title: string) => void;
  /** Resolves true once sent (the screen then closes the form). */
  onSubmit: (input: RequestInput) => Promise<boolean>;
  sending?: boolean;
  onClose: () => void;
  /** Where "Message the team" goes for this viewer. */
  contact: HelpContact;
  onMessage?: () => void;
};

/**
 * Feature requests.dc.html "Request a feature": a centred form on desktop,
 * the whole screen on a phone. While the title is typed, requests like it
 * are offered to vote for instead. Its type and the part of the app it is
 * about start on "New feature" and "App" (owner, 2026-12-11).
 */
export function RequestFeatureForm({
  role,
  similar,
  voted,
  onVote,
  onTitleChange,
  onSubmit,
  sending,
  onClose,
  contact,
  onMessage,
}: RequestFeatureFormProps) {
  const formId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [type, setType] = useState<RequestType>(DEFAULT_REQUEST_TYPE);
  const [area, setArea] = useState<RequestArea>(DEFAULT_REQUEST_AREA);
  const areaOptions = REQUEST_AREAS_FOR[role].map((a) => ({ value: a, label: C.areaName(a) }));
  // Counts tries with a gap, so the form line is announced again each time.
  const [attempt, setAttempt] = useState(0);
  const missing = title.trim().length < REQUEST_TITLE_MIN;
  const showMissing = attempt > 0 && missing;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (missing) {
      setAttempt((n) => n + 1);
      titleRef.current?.focus();
      return;
    }
    await onSubmit({ title: title.trim(), details: details.trim(), type, area });
  };

  return (
    <ModalShell title={C.title} subtitle={C.subtitle} size="md" onClose={onClose}>
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        {/* Keyed on the try, so a second Send with the gap is said again. */}
        {showMissing && (
          <span key={attempt} role="alert" className={styles.formError}>
            {SAVE_COPY.formError}
          </span>
        )}
        <FormField
          label={C.titleLabel}
          hint={C.titleHint}
          error={showMissing ? C.titleMissing : undefined}
        >
          {(control) => (
            <Input
              {...control}
              ref={titleRef}
              fieldSize="xl"
              maxLength={REQUEST_TITLE_MAX}
              placeholder={C.titlePlaceholder}
              autoComplete="off"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                onTitleChange(e.target.value);
              }}
            />
          )}
        </FormField>

        {similar.length > 0 && (
          <section className={styles.similar} aria-labelledby={`${formId}-similar`}>
            <h3 id={`${formId}-similar`} className={styles.similarTitle}>
              {C.similar}
            </h3>
            <ul className={styles.similarList}>
              {similar.map((r) => {
                const on = voted.has(r.key);
                return (
                  <li key={r.key} className={styles.similarRow}>
                    <span className={styles.similarText}>
                      {r.title}{' '}
                      <span className={styles.similarVotes}>· {REQUESTS_COPY.votes(r.votes)}</span>
                    </span>
                    <Button
                      variant="secondary-outlined"
                      size="small"
                      aria-pressed={on}
                      aria-label={`${on ? C.voted : C.vote}: ${r.title}`}
                      onClick={() => onVote(r)}
                    >
                      {on ? C.voted : C.vote}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className={styles.choices}>
          <FormField label={C.typeLabel}>
            {(control) => (
              <Select
                id={control.id}
                options={TYPE_OPTIONS}
                value={type}
                density="xl"
                text="sm"
                required
                onChange={(e) => setType(e.target.value as RequestType)}
              />
            )}
          </FormField>
          <FormField label={C.areaLabel}>
            {(control) => (
              <Select
                id={control.id}
                options={areaOptions}
                value={area}
                density="xl"
                text="sm"
                required
                onChange={(e) => setArea(e.target.value as RequestArea)}
              />
            )}
          </FormField>
        </div>

        <p className={styles.notWorking}>
          {C.notWorking}
          <ExternalLink
            href={contact.href}
            newTab={contact.newTab}
            label={HELP_COPY.footer.message}
            className={styles.message}
            onClick={onMessage}
          >
            {HELP_COPY.footer.message}
          </ExternalLink>
        </p>

        <FormField label={C.detailsLabel}>
          {(control) => (
            <Textarea
              {...control}
              rows={4}
              maxLength={REQUEST_DETAILS_MAX}
              placeholder={C.detailsPlaceholder}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          )}
        </FormField>

        <p className={styles.privacy}>{C.privacy}</p>
        <div className={styles.footer}>
          <Button variant="text" size="small" onClick={onClose}>
            {C.cancel}
          </Button>
          <Button type="submit" size="small" busy={sending}>
            {C.send}
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
