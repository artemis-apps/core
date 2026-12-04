import { useLocale } from '@ismou-workspace/translations/react';
import { useMemo } from 'react';
import { useMessages } from '../../../translations';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
];

export interface ActivityTime {
  /** `Dec 2, 2026, 10:04:12 AM`: shown on hover and in the details. */
  exact: (isoTime: string) => string;
  /** `just now`, `5 min. ago`, `3 days ago`, then the date for anything older than a week. */
  relative: (isoTime: string, now?: Date) => string;
}

/** How the log tells the time, in the language spoken. */
export function useActivityTime(): ActivityTime {
  const locale = useLocale();
  const { justNow } = useMessages().admin.logs;

  return useMemo(() => {
    const exactTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
    const relativeTime = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
    const shortDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });

    return {
      exact: (isoTime) => exactTime.format(new Date(isoTime)),
      relative: (isoTime, now = new Date()) => {
        const time = new Date(isoTime);
        let elapsed = (now.getTime() - time.getTime()) / 1000;
        if (elapsed < 45) return justNow;
        for (const [unit, size] of UNITS) {
          if (elapsed < size) return relativeTime.format(-Math.round(elapsed), unit);
          elapsed /= size;
        }
        return shortDate.format(time);
      },
    };
  }, [locale, justNow]);
}
