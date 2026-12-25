import type { ReactNode } from 'react';

import type { MessageKeyType, TranslatorType } from '$i18n/translator';
import { AlertKind } from '$lib/alerts/alert.types';
import {
  type EndedRunType,
  HoldReason,
  RunPhase,
  type RunStateType,
  StopReason,
} from '$lib/runs/run.types';
import { readPath, readSite } from '$lib/site/site.utils';

const HELD_STATUSES = {
  [HoldReason.BUSY]: 'status.held.busy',
  [HoldReason.CAPTCHA]: 'status.held.captcha',
  [HoldReason.ERROR_PAGE]: 'status.held.errorPage',
  [HoldReason.MOVED]: 'status.held.moved',
  [HoldReason.UNREACHABLE]: 'status.held.unreachable',
} as const satisfies Record<HoldReason, MessageKeyType>;

export const readStatus = (state: RunStateType): MessageKeyType => {
  switch (state.phase) {
    case RunPhase.COUNTING:
    case RunPhase.LOADING:
      return 'status.running';
    case RunPhase.HELD:
      return HELD_STATUSES[state.reason];
    case RunPhase.OUTSIDE_HOURS:
      return 'status.outsideHours';
    case RunPhase.PAUSED:
      return 'status.paused';
    case RunPhase.RESTING:
      return 'status.resting';
  }
};

const describeAlertEnd = ({
  alert,
}: EndedRunType, time: string, {
  rich,
}: TranslatorType): ReactNode => {
  switch (alert?.kind) {
    case AlertKind.APPEARED:
    case AlertKind.GONE:
      return rich(`status.ended.${alert.kind}`, {
        time,
        word: alert.word,
      });
    case AlertKind.CHANGED:
      return rich('status.ended.changed', {
        time,
      });
    case AlertKind.HELD:
    case undefined:
      return rich('status.ended.alert', {
        time,
      });
  }
};

// ! On the page where the timer ended. The rest of the address may still change there; elsewhere, only the departure
// explains the page that is shown. A hidden address may be the same one.
export const isEndShown = ({
  address: endedAt,
  reason,
}: EndedRunType, address: string | null): boolean => reason === StopReason.LEFT_SITE ||
  endedAt === null || address === null ||
  (readSite(endedAt)?.host === readSite(address)?.host && readPath(endedAt) === readPath(address));

export const describeEnd = (ended: EndedRunType, translator: TranslatorType): ReactNode => {
  const {
    formatMoment,
    rich,
  } = translator;
  const time = formatMoment(ended.endedAt);

  switch (ended.reason) {
    case StopReason.ACTIVITY:
      return rich('status.ended.activity', {
        time,
      });
    case StopReason.ALERT:
      return describeAlertEnd(ended, time, translator);
    case StopReason.LEFT_SITE:
      return rich('status.ended.leftSite', {
        time,
      });
    case StopReason.LIMIT:
      return rich('status.ended.limit', {
        count: ended.limit,
        time,
      });
  }
};
