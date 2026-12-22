'use client';

import { useRef, useState, type KeyboardEvent, useId } from 'react';
import { Button } from '@/components/atoms/Button/Button';
import { Chip } from '@/components/atoms/Chip/Chip';
import { Icon } from '@/components/atoms/Icon/Icon';
import { MonthPicker } from '@/components/molecules/MonthPicker/MonthPicker';
import { Notice } from '@/components/molecules/Notice/Notice';
import { ReasonField } from '@/components/molecules/ReasonField/ReasonField';
import {
  PAUSE_NOTE_MAX,
  PAUSE_REASONS,
  PAUSE_REASON_COPY as R,
  pauseReasonLabel,
  type PauseReason,
} from '@/lib/copy/pauseReasons';
import {
  RETURN_CHOICES,
  returnOnFor,
  returnSummary,
  sessionsWhileBusy,
  shortDay,
  type ReturnChoice,
} from '@/lib/utils/calendar';
import { addDays } from '@/lib/utils/slots';
import styles from './ReturnDateForm.module.css';
import { pluralWord } from '@/lib/copy/common';
import { FieldError } from '@/components/molecules/FieldError/FieldError';

type ReturnDateFormProps = {
  /** The picker's month changed: the page loads booked days that far. */
  onMonthChange?: (month: string) => void;
  /** Today (YYYY-MM-DD) in the mentor's zone. */
  today: string;
  /** Booked days and who with: sessions inside the busy stretch stay booked. */
  booked: { day: string; mentee: string | null }[];
  saving: boolean;
  /** Our copy for a pause that failed; the page announces it. */
  error: string | null;
  onCancel: () => void;
  /** A choice changed: the page clears a failed save's message. */
  onEdit?: () => void;
  /**
   * The reason already given, while changing the date: shown folded, with
   * Change. Null, or a pause from before reasons were asked: asked again.
   */
  shared?: { reason: PauseReason | null; note: string | null } | null;
  /** null = "Not sure yet". The reason is required; the note only with Other. */
  onSave: (input: { returnOn: string | null; reason: PauseReason; note: string | null }) => void;
};

/**
 * Calendar v2 "When will you be back?" (`returnOpen`): five chips (a
 * radiogroup: arrow keys move and pick), a one-line summary, the month for
 * "Pick a date", a note when booked sessions fall in the stretch, then
 * Cancel / Set as busy. The date only schedules a reminder: nothing switches
 * the mentor back (product 2026-10-01).
 */
export function ReturnDateForm({
  today,
  booked,
  saving,
  error,
  onCancel,
  onEdit,
  onSave,
  onMonthChange,
  shared = null,
}: ReturnDateFormProps) {
  const changing = shared !== null;
  // A code this build doesn't know reads as none, so it is asked again.
  const known = pauseReasonLabel(shared?.reason) ? (shared?.reason ?? null) : null;
  const [reason, setReasonState] = useState<PauseReason | null>(known);
  const [note, setNoteState] = useState(shared?.note ?? '');
  // Folded while changing the date, when there is a complete answer to show;
  // Other without words (allowed before the backend enforces it) asks again.
  const [reasonOpen, setReasonOpen] = useState(
    !known || (known === 'other' && !shared?.note?.trim()),
  );
  const reasonFirst = useRef<HTMLButtonElement>(null);
  const setReason = (r: string | null) => {
    onEdit?.();
    setReasonState(r as PauseReason | null);
  };
  const setNote = (t: string) => {
    onEdit?.();
    setNoteState(t);
  };
  const [choice, setChoiceState] = useState<ReturnChoice | null>(null);
  const [picked, setPickedState] = useState<string | null>(null);
  const setChoice = (c: ReturnChoice) => {
    onEdit?.();
    setChoiceState(c);
  };
  const setPicked = (d: string) => {
    onEdit?.();
    setPickedState(d);
  };
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const back = choice ? returnOnFor(choice, today, picked) : undefined;
  const dated = back !== undefined;
  const noteText = note.trim();
  const reasoned = reason !== null && (reason !== 'other' || noteText.length > 0);
  const valid = dated && reasoned && note.length <= PAUSE_NOTE_MAX;
  // A disabled Save says why it waits (design A, keyboard notes).
  const waitId = useId();
  const staying = dated ? sessionsWhileBusy(booked, today, back) : [];
  const days = [...new Set(staying.map((s) => s.day))].sort();

  const onKey = (e: KeyboardEvent, i: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const n = RETURN_CHOICES.length;
    const j = (i + step + n) % n;
    setChoice(RETURN_CHOICES[j]!.key);
    chips.current[j]?.focus();
  };
  const tabStop = Math.max(
    0,
    RETURN_CHOICES.findIndex((c) => c.key === choice),
  );

  return (
    <div className={styles.body}>
      <p className={styles.intro}>
        While you’re busy, mentees can’t find or book you. Pick a return date and we’ll remind you
        to switch back.
      </p>
      <div role="radiogroup" aria-label="Return date" className={styles.chips}>
        {RETURN_CHOICES.map((c, i) => (
          <Chip
            key={c.key}
            ref={(el) => {
              chips.current[i] = el;
            }}
            role="radio"
            look="choice"
            pressed={choice === c.key}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => setChoice(c.key)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {c.label}
          </Chip>
        ))}
      </div>
      {dated && (
        <div className={styles.summary}>
          <Icon name="event_available" size={16} className={styles.summaryIcon} />
          {returnSummary(back)}
        </div>
      )}
      {choice === 'custom' && (
        <MonthPicker
          today={today}
          min={addDays(today, 1)}
          selected={picked ? [picked] : []}
          booked={booked.map((b) => b.day)}
          onPick={setPicked}
          onMonthChange={onMonthChange}
        />
      )}
      {days.length > 0 && (
        <Notice tone="info">
          {days.length === 1 && staying.length === 1 && staying[0]!.mentee ? (
            <>
              Your session with <strong>{staying[0]!.mentee}</strong> on{' '}
              <strong>{shortDay(days[0]!)}</strong> stays booked. Busy only stops new bookings.
            </>
          ) : days.length === 1 ? (
            // PROVISIONAL: no name, or several that day (calendar design request, PR 3).
            <>
              Your {pluralWord(staying.length, 'session')} on <strong>{shortDay(days[0]!)}</strong>{' '}
              {staying.length === 1 ? 'stays' : 'stay'} booked. Busy only stops new bookings.
            </>
          ) : (
            // PROVISIONAL: sessions on several days (the blocking note's pattern).
            <>
              Your sessions on{' '}
              {days.map((d, i) => (
                <span key={d}>
                  {i > 0 && (i === days.length - 1 ? ' and ' : ', ')}
                  <strong>{shortDay(d)}</strong>
                </span>
              ))}{' '}
              stay booked. Busy only stops new bookings.
            </>
          )}
        </Notice>
      )}
      <hr className={styles.rule} />
      {reasonOpen ? (
        <ReasonField
          custom={{
            options: PAUSE_REASONS,
            hint: { picked: R.privacy, note: R.privacy },
            noteLabel: R.noteLabel,
            noteMax: PAUSE_NOTE_MAX,
          }}
          label={R.question}
          placeholder={R.notePlaceholder}
          reasonCode={reason}
          onReasonCode={setReason}
          text={note}
          onText={setNote}
          groupRef={reasonFirst}
        />
      ) : (
        <div className={styles.shared}>
          <Icon name="info" size={18} />
          <span className={styles.sharedText}>
            {R.shared} <strong>{pauseReasonLabel(reason)}</strong>
          </span>
          <Button
            variant="text"
            onClick={() => {
              setReasonOpen(true);
              requestAnimationFrame(() => reasonFirst.current?.focus());
            }}
          >
            {R.change}
          </Button>
        </div>
      )}
      {error && (
        // The page announces it (its live region), so not here too.
        <FieldError live={false}>{error}</FieldError>
      )}
      <div className={styles.footer}>
        <Button size="large" variant="secondary-outlined" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
        <Button
          size="large"
          busy={saving}
          disabled={!valid}
          aria-describedby={valid ? undefined : waitId}
          onClick={() =>
            valid &&
            onSave({
              returnOn: back,
              reason: reason!,
              note: reason === 'other' ? noteText : null,
            })
          }
        >
          {changing ? 'Save' : 'Set as busy'}
        </Button>
        {!valid && (
          <span id={waitId} className="sr-only">
            {R.waits}
          </span>
        )}
      </div>
    </div>
  );
}
