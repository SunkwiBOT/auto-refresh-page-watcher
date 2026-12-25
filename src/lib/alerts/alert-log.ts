import type { AlertType } from './alert.types';
import { alertsItem } from './alerts';

const LOG_LENGTH = 200;
const LOG_CHANGE = 'alerts';

const changeLog = (change: (alerts: AlertType[]) => AlertType[]): Promise<void> =>
  navigator.locks.request(LOG_CHANGE, async () => {
    await alertsItem.setValue(change(await alertsItem.getValue()));
  });

export const logAlert = (alert: AlertType): Promise<void> => changeLog((alerts) => [
  alert,
  ...alerts,
].slice(0, LOG_LENGTH));

export const clearAlerts = (): Promise<void> => changeLog(() => []);
