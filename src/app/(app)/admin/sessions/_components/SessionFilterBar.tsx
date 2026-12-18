import { FilterBar, filterOptions } from '@/components/molecules/FilterBar/FilterBar';
import { SearchField } from '@/components/molecules/SearchField/SearchField';
import type { SessionSort } from '@/lib/api/data/adminSessions';
import { SESSION_FILTERS as F } from '@/lib/copy/adminSessions';
import { NO_SESSION_FILTERS, type DatePreset, type SessionFilters } from './sessionFilters';

type Props = {
  q: string;
  onQuery: (q: string) => void;
  filters: SessionFilters;
  onChange: (f: SessionFilters) => void;
  /** Null until the list has loaded: no "0 sessions" while it's on its way. */
  count: string | null;
  active: boolean;
  onClear: () => void;
};

/**
 * The filter row: the search (a name, an email or a whole session ID), the
 * session's date and the sort, in the shared FilterBar. The status is the
 * tiles' to pick.
 */
export function SessionFilterBar({ q, onQuery, filters, onChange, count, active, onClear }: Props) {
  return (
    <FilterBar
      layout="fill"
      label={F.group}
      lead={
        <SearchField
          labelled="filter"
          compact
          radius="sm"
          label={F.search.label}
          placeholder={F.search.placeholder}
          value={q}
          onChange={onQuery}
          onClear={() => onQuery('')}
        />
      }
      fields={[
        {
          key: 'date',
          label: F.date.label,
          options: filterOptions(F.date.options),
          value: filters.date,
          changed: filters.date !== NO_SESSION_FILTERS.date,
          onChange: (v) => onChange({ ...filters, date: v as DatePreset }),
        },
        {
          key: 'sort',
          label: F.sort.label,
          options: filterOptions(F.sort.options),
          value: filters.sort,
          changed: filters.sort !== NO_SESSION_FILTERS.sort,
          onChange: (v) => onChange({ ...filters, sort: v as SessionSort }),
        },
      ]}
      // Said once it settles: the search is debounced before it asks.
      count={count}
      liveCount
      clearLabel={F.clear}
      active={active}
      onClear={onClear}
    />
  );
}
