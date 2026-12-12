import { ICON_NAMES, type IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import {
  formatCount,
  formatDecimal,
  formatMonthYear,
  formatRating,
  monthName,
  weekdayName,
} from '@/lib/utils/format';

/** A tile's colours, by the design's mosaic (RECAP bg / fg), as a class key. */
export type TileTone =
  'blueDeep' | 'blue' | 'mint' | 'blueTint' | 'gold' | 'violet' | 'green' | 'mintTint' | 'white';

export type RecapTile = { icon: IconName; stat: string; label: string; tone: TileTone };

export type RecapView = {
  year: number;
  firstName: string;
  /** "Sept 2024". */
  memberSince: string;
  /** The design's nine tiles, in its 3×3 order (the archetype in the middle). */
  tiles: RecapTile[];
  /** Which four tiles stay and settle on the poster, in the order they land. */
  keys: [number, number, number, number];
};

const ICONS: ReadonlySet<string> = new Set(ICON_NAMES);
const icon = (name: string | null | undefined, fallback: IconName): IconName =>
  name && ICONS.has(name) ? (name as IconName) : fallback;

/**
 * The year at a glance (LetterV2/V3 scene 14), from the letter's figures. The
 * two designs draw different tiles where a lighter year has less to show; the
 * data says which: Momentum in the scenes → the busiest month (V3), else the
 * months shown up (V2); a share → the share tile and it stays on the poster
 * (V2), else the stamps earned and the day stays (V3).
 */
export function recapView(l: WrapLetter): RecapView {
  const f = l.figures;
  const momentum = l.scenes.includes('momentum');
  const hasShare = f.sharePct !== null;
  const top = f.topics[0];

  const tiles: RecapTile[] = [
    {
      icon: 'history_edu',
      stat: l.mentor.memberSince.slice(0, 4),
      label: C.tileMemberSince,
      tone: 'blueDeep',
    },
    { icon: 'schedule', stat: formatCount(f.minutes), label: C.tileMinutes, tone: 'blue' },
    { icon: 'groups', stat: formatCount(f.mentees), label: C.tileMentees, tone: 'mint' },
    momentum
      ? {
          icon: 'trending_up',
          stat: monthName(f.busiestMonth, 'short'),
          label: C.tileBusiestMonth,
          tone: 'blueTint',
        }
      : {
          icon: 'calendar_month',
          stat: formatCount(f.activeMonths),
          label: C.tileMonths,
          tone: 'blueTint',
        },
    {
      icon: icon(l.content.archetype.icon, 'anchor'),
      stat: l.content.archetype.name,
      label: C.tileSignature,
      tone: 'gold',
    },
    {
      icon: 'event_repeat',
      stat: weekdayName(f.favouriteDay, 'short'),
      label: C.tileDay(Math.round(f.favouriteDayPct)),
      tone: 'violet',
    },
    hasShare
      ? {
          icon: 'pie_chart',
          stat: `${formatDecimal(f.sharePct ?? 0)}%`,
          label: C.recapShare,
          tone: 'green',
        }
      : {
          icon: 'workspace_premium',
          stat: formatCount(l.content.stamps.length),
          label: C.tileStamps,
          tone: 'green',
        },
    top
      ? {
          icon: 'lightbulb',
          stat: `${Math.round(top.pct)}%`,
          label: `${C.topicsTop} · ${top.displayName.toLowerCase()}`,
          tone: 'mintTint',
        }
      : {
          icon: 'event_repeat',
          stat: formatCount(f.returning),
          label: C.tileReturning,
          tone: 'mintTint',
        },
    f.rating
      ? { icon: 'star', stat: formatRating(f.rating.value), label: C.ratingLabel, tone: 'white' }
      : {
          icon: 'event_available',
          stat: formatCount(f.sessions),
          label: C.tileSessions,
          tone: 'white',
        },
  ];

  return {
    year: l.edition.year,
    firstName: l.mentor.firstName,
    memberSince: formatMonthYear(l.mentor.memberSince),
    tiles,
    keys: [1, hasShare ? 6 : 5, 2, 4],
  };
}
