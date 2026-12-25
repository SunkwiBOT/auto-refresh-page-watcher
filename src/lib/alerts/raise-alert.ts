import { readBackgroundTexts } from '$i18n/background-texts';
import { runQuietly } from '$lib/log.utils';
import type { RunType } from '$lib/runs/run.types';
import { bringTabForward } from '$lib/tab/tab';

import type { AlertType } from './alert.types';
import { logAlert } from './alert-log';
import { playChime } from './chime';
import { notifyAlert } from './notify';

export const raiseAlert = async (alert: AlertType, {
  isPrivate,
  plan: {
    watch: {
      hasSound,
      isBringingForward,
      isOn,
    },
  },
  tabId,
}: RunType): Promise<void> => {
  await Promise.all([
    !isPrivate && runQuietly('Keeping an alert', () => logAlert(alert)),
    runQuietly('Showing a notification', async () => notifyAlert(tabId, alert, isPrivate, await readBackgroundTexts())),
    isOn && hasSound && runQuietly('Playing a sound', playChime),
    isOn && isBringingForward && runQuietly('Bringing a tab forward', () => bringTabForward(tabId)),
  ]);
};
