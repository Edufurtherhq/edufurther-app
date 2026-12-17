'use client';

import { useState } from 'react';
import { KpiCard, type KpiTrend } from '@/components/molecules/KpiCard/KpiCard';
import { SegmentedControl } from '@/components/molecules/SegmentedControl/SegmentedControl';
import type { Supply, SupplyMentors } from '@/lib/api/data/adminAnalytics';
import { noTargetLine, SUPPLY } from '@/lib/copy/adminAnalytics';
import { changeWhen, formatRate } from '@/lib/utils/analytics';
import { formatCount } from '@/lib/utils/format';
import { BarRows, cardGrid, DataTable, kpiTrend, orNoData, Panel, Section, TwoCol } from './parts';
import { quarterName, rankPlaces, steps } from './tabModels';
import styles from './tabs.module.css';

type Place = 'country' | 'school' | 'area';

/** Nothing happened: no application in the window and no place with mentees. */
export const isSupplyEmpty = (d: Supply) =>
  d.cohort.applied + d.cohort.approved + d.cohort.listed + d.cohort.bookable === 0 &&
  d.unlisted === 0 &&
  d.byCountry.length === 0 &&
  d.bySchool.length === 0 &&
  // "Now" figures count too, as places always have: an empty state must never
  // hide mentors who can be booked.
  !d.byHelpArea?.length &&
  !d.mentors?.active.value &&
  !d.mentors?.bookable;

/** Active mentors against the quarter's target (owner, 17 Dec 2026: one line). */
function activeStatus(m: SupplyMentors, windowEnd: string): KpiTrend {
  const q = m.quarter;
  if (q.target === null)
    return { text: noTargetLine(windowEnd.slice(0, 4)), icon: 'info', tone: 'neutral' };
  const name = quarterName(q.label);
  return q.reached
    ? {
        text: SUPPLY.targetReached(q.active, q.target, name),
        icon: 'check_circle',
        tone: 'positive',
      }
    : { text: SUPPLY.targetSoFar(q.active, q.target, name), icon: 'flag', tone: 'neutral' };
}

/** Who can be booked now, who delivered, and how much rests on the top 10 (decision 386). */
function MentorTiles({
  m,
  windowEnd,
  compare,
}: {
  m: SupplyMentors;
  windowEnd: string;
  compare: boolean;
}) {
  return (
    <div className={cardGrid}>
      <KpiCard
        size="sm"
        label={SUPPLY.bookable}
        value={formatCount(m.bookable)}
        note={SUPPLY.bookableNote}
      />
      <KpiCard
        size="sm"
        label={SUPPLY.active}
        value={formatCount(m.active.value ?? 0)}
        trend={kpiTrend(changeWhen(compare, m.active, 'count'))}
        status={activeStatus(m, windowEnd)}
        note={SUPPLY.activeNote}
      />
      <KpiCard
        size="sm"
        label={SUPPLY.topShare}
        value={orNoData(m.topShare.value, formatRate)}
        trend={kpiTrend(changeWhen(compare, m.topShare, 'rate', false))}
        note={SUPPLY.topShareNote(formatCount(m.active.value ?? 0))}
      />
    </div>
  );
}

/**
 * Supply (Admin Analytics.dc.html `show.supply`): the application cohort to
 * bookable, then demand and supply by country or school. No highlight on a
 * place short of mentors (founder, 9 Nov).
 */
export function SupplyTab({ data, compare }: { data: Supply; compare: boolean }) {
  const [by, setBy] = useState<Place>('country');
  const cohort = steps(
    (['applied', 'approved', 'listed', 'bookable'] as const).map((key) => ({
      key,
      value: data.cohort[key],
    })),
  );
  const areas = data.byHelpArea;
  const place = by === 'area' && !areas ? 'country' : by;
  const places = rankPlaces(
    place === 'area' ? (areas ?? []) : place === 'school' ? data.bySchool : data.byCountry,
  );
  const head =
    place === 'area' ? SUPPLY.helpArea : place === 'school' ? SUPPLY.school : SUPPLY.country;
  const heading = place === 'area' ? SUPPLY.areaHeading : SUPPLY.placesHeading;
  const days = data.medianReviewDays === null ? null : data.medianReviewDays.toFixed(1);
  return (
    <Section title={SUPPLY.heading} source="db">
      {data.mentors && <MentorTiles m={data.mentors} windowEnd={data.to} compare={compare} />}
      <TwoCol>
        <Panel title={SUPPLY.cohortHeading} note={SUPPLY.cohortNote(days, data.unlisted)}>
          <BarRows
            variant="cohort"
            rows={cohort.map((s) => ({
              key: s.key,
              label: SUPPLY.cohort[s.key],
              width: s.width,
              tip: `${SUPPLY.cohort[s.key]}: ${formatCount(s.value)}`,
              value: (
                <span className={styles.stepValue}>
                  <strong>{formatCount(s.value)}</strong>
                  {s.conversion !== null && <span className={styles.muted}> {s.conversion}%</span>}
                </span>
              ),
            }))}
          />
        </Panel>
        <Panel
          title={heading}
          note={SUPPLY.placesNote}
          aside={
            <SegmentedControl<Place>
              look="track"
              size="md"
              layout="hug"
              label={SUPPLY.groupBy}
              options={[
                { value: 'country', label: SUPPLY.country },
                { value: 'school', label: SUPPLY.school },
                ...(areas ? [{ value: 'area' as const, label: SUPPLY.helpArea }] : []),
              ]}
              value={place}
              onChange={setBy}
            />
          }
        >
          <DataTable
            label={heading}
            template="1.2fr 1fr 1fr 1fr"
            columns={[head, SUPPLY.mentees, SUPPLY.bookableMentors, SUPPLY.perMentor]}
            rows={places.map((p) => ({
              key: p.key,
              cells: [
                p.name,
                formatCount(p.mentees),
                formatCount(p.bookableMentors),
                <span key="r" className={styles.strong}>
                  {p.ratio === null ? SUPPLY.noMentors : p.ratio.toFixed(1)}
                </span>,
              ],
            }))}
          />
        </Panel>
      </TwoCol>
    </Section>
  );
}
