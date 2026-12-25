import type { ReactNode } from 'react';

import { type MessageKeyType, useTranslator } from '$i18n/translator';
import { AlertKind, type AlertType } from '$lib/alerts/alert.types';
import { HoldReason } from '$lib/runs/run.types';

const HELD_TITLES = {
  [HoldReason.BUSY]: 'alerts.held.busy',
  [HoldReason.CAPTCHA]: 'alerts.held.captcha',
  [HoldReason.ERROR_PAGE]: 'alerts.held.errorPage',
  [HoldReason.MOVED]: 'alerts.held.moved',
  [HoldReason.UNREACHABLE]: 'alerts.held.unreachable',
} as const satisfies Record<HoldReason, MessageKeyType>;

type AlertRowPropsType = {
  alert: AlertType;
  place: string;
};

const AlertRow = ({
  alert,
  place,
}: AlertRowPropsType) => {
  const {
    formatMoment,
    rich,
    text,
  } = useTranslator();

  const readTitle = (): ReactNode => {
    switch (alert.kind) {
      case AlertKind.APPEARED:
      case AlertKind.GONE:
        return rich(`alerts.${alert.kind}`, {
          word: alert.word,
        });
      case AlertKind.CHANGED:
        return alert.label === null
          ? text('alerts.changed')
          : rich('alerts.changedArea', {
              label: alert.label,
            });
      case AlertKind.HELD:
        return alert.status === null
          ? text(HELD_TITLES[alert.reason])
          : rich('alerts.held.status', {
              status: String(alert.status),
            });
    }
  };

  return (
    <li className="flex items-start gap-3 border-b px-3.5 py-2">
      <div className="grid min-w-0 flex-1 gap-0.5 text-xs/4 text-muted-foreground">
        <h2 className="line-clamp-3 text-[13px]/4.5 font-semibold wrap-anywhere text-foreground">{readTitle()}</h2>
        <p className="line-clamp-2 wrap-anywhere">{place}</p>
        {alert.kind === AlertKind.CHANGED && alert.before !== null && (
          <p className="line-clamp-4 wrap-anywhere">
            {rich('alerts.before', {
              text: <del key="text">{alert.before}</del>,
            })}
          </p>
        )}
        {alert.kind === AlertKind.CHANGED && alert.after !== null && (
          <p className="line-clamp-4 wrap-anywhere">
            {rich('alerts.after', {
              text: alert.after,
            })}
          </p>
        )}
      </div>
      <time className="shrink-0 text-xs/4.5 font-[650]" dateTime={new Date(alert.at).toISOString()}>{formatMoment(alert.at)}</time>
    </li>
  );
};

export default AlertRow;
