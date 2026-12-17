import type { IconName } from '@/components/atoms/Icon/iconNames';
import type { WrapLetter } from '@/lib/api/data/wraps';
import { WRAP_COPY as C } from '@/lib/copy/wrap';
import { stampGlyph, type StampArchetype } from '../../../_parts/stampStyle';
import { dayIcon } from '../../../_parts/dayIcon';
import { topicIcon } from '../../topicIcons';
import { busiestOf } from '../consistency/busiest';
import { sessionsIn } from '../rhythm/rhythmFrame';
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

export type RecapTile = {
  icon: IconName;
  stat: string;
  label: string;
  tone: TileTone;
  /** The archetype's tile draws its own drawing, in the tile's ink (owner, 17 Dec). */
  mark?: StampArchetype;
};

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
  // v2 names the top topic by sessions, never a percentage.
  const topTopic = f.topTopic;
  const arch = l.content.archetype;
  const monthsTile: RecapTile = {
    icon: 'calendar_month',
    stat: formatCount(f.activeMonths),
    label: C.tileMonths(f.activeMonths),
    tone: 'blueTint',
  };
  // Ties (owner, 15 Dec): two months as "Mar · Oct", three or more as a count;
  // a steady year says so.
  const busiest = busiestOf(f.months, f.busiestMonth);
  const busiestTile: RecapTile = {
    icon: 'trending_up',
    ...(busiest.kind === 'steady'
      ? {
          stat: C.tileSteadyStat,
          label: busiest.all
            ? C.tileSteady(busiest.each)
            : C.tileSteadyMonths(busiest.each, busiest.months.length),
        }
      : busiest.months.length === 1
        ? { stat: monthName(busiest.months[0]!, 'short'), label: C.tileBusiestMonth }
        : busiest.months.length === 2
          ? {
              stat: busiest.months.map((x) => monthName(x, 'short')).join(' · '),
              label: C.tileBusiestMonths,
            }
          : { stat: C.tileMonthsCount(busiest.months.length), label: C.tileTiedMonths }),
    tone: 'blueTint',
  };
  const stampsTile = (tone: TileTone): RecapTile => ({
    icon: 'workspace_premium',
    stat: formatCount(l.content.stamps.length),
    label: C.tileStamps(l.content.stamps.length),
    tone,
  });

  const tiles: RecapTile[] = [
    {
      icon: 'history_edu',
      stat: l.mentor.memberSince.slice(0, 4),
      label: C.tileMemberSince,
      tone: 'blueDeep',
    },
    {
      icon: 'schedule',
      stat: formatCount(f.minutes),
      label: C.tileMinutes(f.minutes),
      tone: 'blue',
    },
    { icon: 'groups', stat: formatCount(f.mentees), label: C.tileMentees(f.mentees), tone: 'mint' },
    momentum ? busiestTile : monthsTile,
    // No archetype (v2): the stamps take the middle, so the green tile can't repeat them.
    arch
      ? // The design draws the archetype's glyph here, not its stamp.
        {
          icon: stampGlyph(arch.icon, 'anchor'),
          stat: arch.name,
          label: C.tileSignature,
          tone: 'gold',
          mark: arch,
        }
      : stampsTile('gold'),
    {
      icon: dayIcon(f.favouriteDay),
      stat: weekdayName(f.favouriteDay, 'short'),
      label:
        sessionsIn(f.weekdays) === 1 ? C.tileDaySingle : C.tileDay(Math.round(f.favouriteDayPct)),
      tone: 'violet',
    },
    hasShare
      ? {
          icon: 'pie_chart',
          stat: `${formatDecimal(f.sharePct ?? 0)}%`,
          label: C.recapShare,
          tone: 'green',
        }
      : arch
        ? stampsTile('green')
        : { ...(momentum ? monthsTile : busiestTile), tone: 'green' },
    topTopic
      ? {
          icon: topicIcon(topTopic.key),
          stat: formatCount(topTopic.sessions),
          label: C.tileTopTopic(topTopic.sessions, topTopic.displayName),
          tone: 'mintTint',
        }
      : top && topTopic === undefined
        ? {
            icon: topicIcon(top.slug),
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
          label: C.tileSessions(f.sessions),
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
