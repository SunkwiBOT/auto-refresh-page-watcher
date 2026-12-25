import type { ReactNode } from 'react';

import { useTranslator } from '$i18n/translator';
import {
  type ClickType,
  DurationMode,
  type DurationType,
  type PlanType,
  type ScheduleType,
  WatchMode,
  type WatchType,
} from '$lib/plans/plan.types';
import { isPickedOn } from '$lib/plans/plan.utils';

type PlanTextType = {
  describeClick: (click: ClickType, address: string | null) => string;
  describeOptions: (options: {
    isAutoStarted: boolean;
    isCacheSkipped: boolean;
    isKeepingAwake: boolean;
  }) => string;
  describeRhythm: (duration: DurationType) => ReactNode;
  describeSchedule: (schedule: ScheduleType) => ReactNode;
  describeStop: (plan: Pick<PlanType, 'activity' | 'limit'>) => ReactNode;
  describeWatch: (watch: WatchType, address: string | null) => string;
};

const usePlanText = (): PlanTextType => {
  const {
    formatChoice,
    formatDuration,
    formatList,
    language,
    rich,
    text,
  } = useTranslator();

  return {
    describeClick: ({
      isOn,
      target,
    }, address) => {
      if (!isOn) {
        return text('row.off');
      }

      if (target && !isPickedOn(target, address)) {
        return text('row.click.elsewhere');
      }

      return target?.label ?? text('click.nothing');
    },
    describeOptions: ({
      isAutoStarted,
      isCacheSkipped,
      isKeepingAwake,
    }) => {
      const states = [
        ...isAutoStarted
          ? [
              text('row.options.autoStart'),
            ]
          : [],
        ...isCacheSkipped
          ? [
              text('row.options.cache'),
            ]
          : [],
        ...isKeepingAwake
          ? [
              text('row.options.awake'),
            ]
          : [],
      ];

      const listed = formatList(states);

      return states.length > 0
        ? `${listed.charAt(0).toLocaleUpperCase(language)}${listed.slice(1)}`
        : text('row.options.none');
    },
    describeRhythm: ({
      maximum,
      minimum,
      mode,
      seconds,
      unit,
    }) => mode === DurationMode.RANDOM
      ? rich('rhythm.random', {
          maximum,
          minimum,
          unit,
        })
      : rich('rhythm.fixed', {
          duration: formatDuration(seconds),
          seconds,
        }),
    describeSchedule: ({
      days,
      from,
      isOn,
      to,
    }) => {
      if (!isOn) {
        return text('row.schedule.off');
      }

      if (days.length === 0) {
        return text('row.schedule.none');
      }

      return from === to
        ? rich('row.schedule.allDay', {
            count: days.length,
          })
        : rich('row.schedule.hours', {
            count: days.length,
            from,
            to,
          });
    },
    describeStop: ({
      activity,
      limit: {
        count,
        isOn,
      },
    }) => isOn
      ? rich(`row.stop.${activity}.limit`, {
          count,
        })
      : text(`row.stop.${activity}`),
    describeWatch: ({
      area,
      isOn,
      mode,
      words,
    }, address) => {
      if (!isOn) {
        return text('row.off');
      }

      if (area && !isPickedOn(area, address)) {
        return text('row.watch.elsewhere');
      }

      const place = area ? 'area' : 'page';

      if (mode === WatchMode.CHANGE) {
        return text('row.watch.change', {
          place,
        });
      }

      return words.length === 0
        ? text('row.watch.none')
        : text(`row.watch.${mode}`, {
            count: words.length,
            place,
            words: formatChoice(words.map((word) => text('quote', {
              text: word,
            }))),
          });
    },
  };
};

export default usePlanText;
