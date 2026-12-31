'use client';

import { useEffect, useMemo } from 'react';
import { Skeleton } from '@/components/atoms/Skeleton/Skeleton';
import { lazyPart } from '@/components/molecules/LazyPart/lazyPart';
import type { ChartSeries } from '@/components/organisms/PerformanceChart/model';
import { useMentorMonthlyStats, type MonthlyStats } from '@/lib/api/data/mentorStats';
import { cx } from '@/lib/utils/cx';
import styles from './PerformanceSection.module.css';
import { LoadError } from '@/components/molecules/StateCard/StateCard';

// Apart from the page (its 350 kB first-load budget). The section asks for it as
// it mounts, so the code and the figures load side by side.
const PerformanceChart = lazyPart(
  () =>
    import('@/components/organisms/PerformanceChart/PerformanceChart').then(
      (m) => m.PerformanceChart,
    ),
  { onDemand: true, loading: () => <ChartLoading /> },
);

/**
 * The chart's frame while its figures, then its code, load: one frame for both,
 * as tall as the drawn chart, so nothing moves between the two or when it lands.
 */
function ChartLoading() {
  return (
    <div className={cx(styles.frame, styles.loading)} role="status" aria-busy>
      <span className="sr-only">Loading your session performance</span>
      <div className={styles.loadingHeader}>
        <div className={styles.loadingHeading}>
          <Skeleton width="var(--loading-title-w)" height="20px" />
        </div>
        <Skeleton
          width="var(--loading-controls-w)"
          radius="md"
          className={styles.loadingControls}
        />
      </div>
      <Skeleton radius="md" className={styles.loadingLegend} />
      <Skeleton aspectRatio="600 / 262" radius="lg" />
    </div>
  );
}

// Labels and colours are presentation, so they live here, not in the data
// layer. "Missed" takes --red-500, not the design's --orange-500: the orange
// ramp is a retired palette, banned in product UI; red is the sanctioned danger
// hue, and a no-show is the negative outcome (divergence recorded).
function toSeries(d: MonthlyStats): ChartSeries[] {
  return [
    { key: 'completed', label: 'Completed', color: 'var(--blue-500)', values: d.completed },
    { key: 'canceled', label: 'Canceled', color: 'var(--blue-200)', values: d.canceled },
    { key: 'missed', label: 'Missed', color: 'var(--red-500)', values: d.missed },
  ];
}

/**
 * The Session-performance chart's fetch states. Loading and error are drawn in
 * a matching frame; empty and content are the chart organism's own (a mentor
 * with no sessions yet gets its "No sessions yet" state). Error is checked
 * before the chart, so a failed load never reads as "no sessions".
 */
export function PerformanceSection({
  userId,
  onRangeChange,
}: {
  userId: string;
  onRangeChange?: (range: string) => void;
}) {
  // The full platform history (months 1–60, since Sept 2024): the chart slices
  // 3M/6M/12M and the year select reaches back to the start, all client-side.
  const { data, isLoading, error, retry } = useMentorMonthlyStats(userId, 60);
  useEffect(() => void PerformanceChart.preload(), []);
  // Stable identity, so the chart's view-model isn't rebuilt on every render.
  const series = useMemo(() => toSeries(data), [data]);

  if (isLoading) return <ChartLoading />;
  if (error) {
    return (
      <div className={styles.frame}>
        <h2 className={styles.title}>Session performance</h2>
        <LoadError
          compact
          title="We couldn’t load your session performance."
          retryLabel="Try again"
          onRetry={retry}
        />
      </div>
    );
  }
  return (
    <PerformanceChart
      series={series}
      months={data.months}
      mobileLegend="dropdown"
      onRangeChange={onRangeChange}
    />
  );
}
