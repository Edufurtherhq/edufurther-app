import Link from 'next/link';
import type { ReactNode } from 'react';
import { KpiCard, type KpiTrend } from '@/components/molecules/KpiCard/KpiCard';
import type {
  Delivery,
  LeastReliable,
  MissedReason,
  Sessions,
} from '@/lib/api/data/adminAnalytics';
import { SESSIONS } from '@/lib/copy/adminAnalytics';
import { MISSED_REASON_COPY } from '@/lib/copy/session';
import {
  changeWhen,
  formatReplyHours,
  formatRate,
  shareOf,
  type ChangeKind,
  type Metric,
} from '@/lib/utils/analytics';
import { formatCount, formatRating } from '@/lib/utils/format';
import {
  BarRows,
  cellStrong,
  ChangeText,
  DataTable,
  kpiTrend,
  orNoData,
  Panel,
  Section,
  TwoCol,
} from './parts';
import styles from './SessionsTab.module.css';

/**
 * Nothing to read: every KPI, guardrail and due session is empty or 0. A week
 * with no new request can still have sessions completed and reviewed in it.
 */
export const isSessionsEmpty = (d: Sessions) =>
  d.outcomes.requests === 0 &&
  !d.delivery?.due.value &&
  Object.values(d.kpis).every((m) => !m.value) &&
  Object.values(d.guardrails).every((m) => !m.value);

/** How a figure reads and moves. */
type Reading = { kind: ChangeKind; upIsGood: boolean; format: (n: number) => string };
type Kpi = Reading & { key: keyof typeof SESSIONS.kpis };

/** The eight KPIs, in the design's order. */
const KPIS: Kpi[] = [
  { key: 'requests', kind: 'count', upIsGood: true, format: formatCount },
  { key: 'acceptanceRate', kind: 'rate', upIsGood: true, format: formatRate },
  { key: 'medianReplyHours', kind: 'count', upIsGood: false, format: formatReplyHours },
  { key: 'showUpRate', kind: 'rate', upIsGood: true, format: formatRate },
  { key: 'repeatBookingRate', kind: 'rate', upIsGood: true, format: formatRate },
  // A rating moves relatively, as the design's sample does ("+2.1%").
  { key: 'averageRating', kind: 'count', upIsGood: true, format: formatRating },
  { key: 'reviewRate', kind: 'rate', upIsGood: true, format: formatRate },
  { key: 'reports', kind: 'abs', upIsGood: false, format: formatCount },
];
const READING = Object.fromEntries(KPIS.map((k) => [k.key, k])) as Record<Kpi['key'], Kpi>;
const COUNT: Reading = { kind: 'count', upIsGood: true, format: formatCount };
// Lower is better, as on Guardrails.
const EXPIRY: Reading = { kind: 'rate', upIsGood: false, format: formatRate };

const OUTCOMES = ['completed', 'cancelled', 'expired', 'noShow', 'declined'] as const;

const GUARDRAILS = ['noShowRate', 'requestExpiryRate', 'creditExpiryRate'] as const;

const reasonLabel = (code: string) =>
  MISSED_REASON_COPY.options.find((o) => o.value === code)?.label ?? code;

/** One small KPI card: the figure and, with Compare on, its signed change. */
function Tile({
  label,
  m,
  reading,
  compare,
  note,
}: {
  label: string;
  m: Metric;
  reading: Reading;
  compare: boolean;
  note?: KpiTrend;
}) {
  const { kind, upIsGood, format } = reading;
  return (
    <KpiCard
      size="sm"
      label={label}
      value={m.value === null ? null : format(m.value)}
      trend={kpiTrend(changeWhen(compare, m, kind, upIsGood))}
      note={note}
    />
  );
}

/** A question and its figures (Admin Analytics.dc.html `sessLayout=question`). */
function Question({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={title} className={styles.question}>
      <div className={styles.questionHead}>
        <h3 className={styles.questionTitle}>{title}</h3>
        <span className={styles.questionHint}>{hint}</span>
      </div>
      {children}
    </div>
  );
}

/** "Q1 2027": the quarter holding the window's last day, whose target applies. */
export const quarterOf = (iso: string) =>
  `Q${Math.floor((Number(iso.slice(5, 7)) - 1) / 3) + 1} ${iso.slice(0, 4)}`;

/** The Delivery rate's status: on or off the quarter's target, or no target. */
function targetNote(d: Delivery, to: string): KpiTrend {
  const c = SESSIONS.delivery;
  if (d.missedTarget === null)
    return { text: c.noTarget(to.slice(0, 4)), icon: 'info', tone: 'neutral' };
  const q = quarterOf(to);
  if (d.offTarget)
    return { text: c.offTarget(d.missedTarget, q), icon: 'warning', tone: 'negative' };
  if (d.offTarget === false)
    return { text: c.onTarget(d.missedTarget, q), icon: 'check_circle', tone: 'positive' };
  // A target but nothing due: no verdict either way.
  return { text: c.target(d.missedTarget, q), icon: 'info', tone: 'neutral' };
}

const MISSED: MissedReason[] = [
  'menteeAbsent',
  'mentorAbsent',
  'lateCancelMentee',
  'lateCancelMentor',
  'expired',
  'unrecorded',
  'bothAbsent',
];

/** The five lowest scores in the window; each name opens that mentor's drawer. */
function LeastReliablePanel({ list }: { list: LeastReliable[] }) {
  const c = SESSIONS.delivery;
  return (
    <Panel title={c.leastHeading} hint={c.leastHint}>
      {list.length ? (
        <DataTable
          label={c.leastHeading}
          columns={[...c.leastColumns]}
          template="1.6fr 1fr 1fr"
          rows={list.map((r) => ({
            key: r.mentorId,
            cells: [
              <Link
                key="name"
                href={`/admin/mentors?mentor=${encodeURIComponent(r.mentorId)}`}
                prefetch={false}
                className={styles.mentorLink}
              >
                {r.name}
              </Link>,
              <span key="score" className={cellStrong}>
                {formatRate(r.score)}
              </span>,
              c.keptMissed(r.kept, r.missed),
            ],
          }))}
        />
      ) : (
        <p className={styles.none}>{c.leastNone}</p>
      )}
    </Panel>
  );
}

/** Beside the reliability table when the backend sends one, else the full width. */
const MaybeTwoCol = ({ two, children }: { two: boolean; children: ReactNode }) =>
  two ? <TwoCol>{children}</TwoCol> : <>{children}</>;

function Delivered({
  d,
  least,
  to,
  compare,
}: {
  d: Delivery;
  least: LeastReliable[] | null;
  to: string;
  compare: boolean;
}) {
  const c = SESSIONS.delivery;
  // A count not sent reads "No data", never 0; it adds nothing to the bars or the total.
  const rows = MISSED.map((key) => ({ key, n: d.missed[key].value ?? 0 })).sort(
    (a, b) => b.n - a.n,
  );
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  const most = Math.max(1, ...rows.map((r) => r.n));
  return (
    <Question title={c.heading} hint={c.hint}>
      <div className={styles.tiles}>
        <Tile
          label={c.rate}
          m={d.rate}
          reading={{ kind: 'rate', upIsGood: true, format: formatRate }}
          compare={compare}
          note={targetNote(d, to)}
        />
        <Tile label={c.due} m={d.due} reading={COUNT} compare={compare} />
        <Tile label={c.delivered} m={d.delivered} reading={COUNT} compare={compare} />
      </div>
      <MaybeTwoCol two={least !== null}>
        <Panel title={c.missedHeading} note={c.missedNote(formatCount(total))}>
          <BarRows
            variant="missed"
            rows={rows.map(({ key, n }) => {
              const label = c.missed[key];
              // More missed is worse: a rise reads red.
              const change = changeWhen(compare, d.missed[key], 'abs', false);
              return {
                key,
                label,
                width: (n / most) * 100,
                muted: true,
                tip: c.missedTip(label, formatCount(n), formatCount(total)),
                value: (
                  <span className={styles.missedValue}>
                    {orNoData(d.missed[key].value, formatCount)}
                    {change && <ChangeText change={change} />}
                  </span>
                ),
              };
            })}
          />
        </Panel>
        {least && <LeastReliablePanel list={least} />}
      </MaybeTwoCol>
    </Question>
  );
}

/** The three questions; Guardrails and How requests end are hidden (owner, 17 Dec 2026). */
function ByQuestion({ data, d, compare }: { data: Sessions; d: Delivery; compare: boolean }) {
  const kpi = (key: Kpi['key'], label: string = SESSIONS.kpis[key]) => (
    <Tile label={label} m={data.kpis[key]} reading={READING[key]} compare={compare} />
  );
  return (
    <>
      <Delivered d={d} least={data.leastReliable} to={data.to} compare={compare} />
      <Question title={SESSIONS.answered.heading} hint={SESSIONS.answered.hint}>
        <div className={styles.tiles}>
          {kpi('requests')}
          {kpi('acceptanceRate')}
          {kpi('medianReplyHours')}
          <Tile
            label={SESSIONS.guardrails.requestExpiryRate}
            m={data.guardrails.requestExpiryRate}
            reading={EXPIRY}
            compare={compare}
          />
        </div>
      </Question>
      <Question title={SESSIONS.quality.heading} hint={SESSIONS.quality.hint}>
        <div className={styles.tiles}>
          {kpi('averageRating')}
          {kpi('reviewRate')}
          {kpi('repeatBookingRate', SESSIONS.quality.bookedAgain)}
          {kpi('reports')}
        </div>
      </Question>
    </>
  );
}

/** Without delivery: the eight KPIs, how requests end and the guardrails. */
function ByKpi({ data, compare }: { data: Sessions; compare: boolean }) {
  const o = data.outcomes;
  const reason = data.topNoShowReason;
  return (
    <>
      <div className={styles.kpis}>
        {KPIS.map((k) => (
          <Tile
            key={k.key}
            label={SESSIONS.kpis[k.key]}
            m={data.kpis[k.key]}
            reading={k}
            compare={compare}
          />
        ))}
      </div>
      <TwoCol>
        <Panel
          title={SESSIONS.outcomesHeading}
          note={
            <>
              {SESSIONS.outcomesNote}
              {reason &&
                ` ${SESSIONS.topNoShow(reasonLabel(reason.reason), formatRate(Math.round(reason.share)))}`}
            </>
          }
        >
          <BarRows
            variant="outcomes"
            rows={OUTCOMES.map((key) => {
              const pct = Math.round(shareOf(o[key], o.requests));
              const label = SESSIONS.outcomes[key];
              return {
                key,
                label,
                width: pct,
                value: formatRate(pct),
                muted: key !== 'completed',
                tip: SESSIONS.outcomeTip(label, formatRate(pct), formatCount(o[key])),
              };
            })}
          />
        </Panel>
        <Panel title={SESSIONS.guardrailsHeading} hint={SESSIONS.guardrailsHint} region>
          {GUARDRAILS.map((key) => {
            const m = data.guardrails[key];
            const c = changeWhen(compare, m, 'rate', false);
            return (
              <div key={key} className={styles.guard}>
                <span className={styles.guardText}>
                  <span className={styles.guardLabel}>{SESSIONS.guardrails[key]}</span>
                  {c && (
                    // A flat move already reads "No change": no verdict after it.
                    <ChangeText
                      change={c}
                      arrow
                      suffix={c.tone === 'flat' ? undefined : SESSIONS.verdict[c.tone]}
                    />
                  )}
                </span>
                <span className={styles.guardValue}>{orNoData(m.value, formatRate)}</span>
              </div>
            );
          })}
        </Panel>
      </TwoCol>
      {data.leastReliable && <LeastReliablePanel list={data.leastReliable} />}
    </>
  );
}

/**
 * Sessions (Admin Analytics.dc.html `show.sessions`): three questions once the
 * backend sends delivery (decision 384), else the eight KPIs and guardrails.
 */
export function SessionsTab({ data, compare }: { data: Sessions; compare: boolean }) {
  return (
    <Section title={SESSIONS.heading} source="db">
      {data.delivery ? (
        <ByQuestion data={data} d={data.delivery} compare={compare} />
      ) : (
        <ByKpi data={data} compare={compare} />
      )}
    </Section>
  );
}
