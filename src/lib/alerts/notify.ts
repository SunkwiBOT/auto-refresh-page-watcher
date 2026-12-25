import { browser } from 'wxt/browser';

import type { BackgroundTextKeyType, TextReaderType } from '$i18n/background-texts';
import { canNotify } from '$lib/access/access';
import { runQuietly } from '$lib/log.utils';
import { HoldReason } from '$lib/runs/run.types';
import { readSite } from '$lib/site/site.utils';
import { bringTabForward, findTab } from '$lib/tab/tab';

import { AlertKind, type AlertType } from './alert.types';

const ICON_FILE = '/icon/128.png';
const NOTIFICATION = 'alert-';

const toNotificationId = (tabId: number): string => `${NOTIFICATION}${String(tabId)}`;

const describeAlert = (alert: AlertType, read: TextReaderType): {
  message: string;
  title: string;
} => {
  const site = readSite(alert.address)?.host ?? alert.address;

  switch (alert.kind) {
    case AlertKind.APPEARED:
      return {
        message: read('background.appeared.text', {
          site,
          word: alert.word,
        }),
        title: read('background.appeared.title'),
      };

    case AlertKind.CHANGED:
      return {
        message: alert.label === null
          ? read('background.changed.text', {
              site,
            })
          : read('background.changed.area', {
              label: alert.label,
              site,
            }),
        title: read('background.changed.title'),
      };

    case AlertKind.GONE:
      return {
        message: read('background.gone.text', {
          site,
          word: alert.word,
        }),
        title: read('background.gone.title'),
      };

    case AlertKind.HELD: {
      const messages = {
        [HoldReason.BUSY]: 'background.held.busy',
        [HoldReason.CAPTCHA]: 'background.held.captcha',
        [HoldReason.ERROR_PAGE]: 'background.held.errorPage',
        [HoldReason.MOVED]: 'background.held.moved',
        [HoldReason.UNREACHABLE]: 'background.held.unreachable',
      } as const satisfies Record<HoldReason, BackgroundTextKeyType>;

      return {
        message: read(messages[alert.reason], {
          site,
          status: String(alert.status ?? ''),
        }),
        title: read('background.held.title'),
      };
    }
  }
};

// ! The system may keep its notifications: of a private window, they say neither the site nor the word.
export const notifyAlert = async (
  tabId: number,
  alert: AlertType,
  isPrivate: boolean,
  read: TextReaderType,
): Promise<void> => {
  if (!await canNotify()) {
    return;
  }

  const {
    message,
    title,
  } = describeAlert(alert, read);

  const id = toNotificationId(tabId);

  // ! One for each tab. Only replaced, it would change without being shown again.
  await browser.notifications.clear(id);
  await browser.notifications.create(id, {
    iconUrl: browser.runtime.getURL(ICON_FILE),
    message: isPrivate ? read('background.private') : message,
    title,
    type: 'basic',
    // ! Unknown to Firefox, which refuses the whole notification then.
    ...!import.meta.env.FIREFOX && {
      requireInteraction: true,
      silent: true,
    },
  });
};

const handleClick = async (id: string): Promise<void> => {
  const tabId = Number(id.slice(NOTIFICATION.length));

  await browser.notifications.clear(id);

  if (await findTab(tabId)) {
    await bringTabForward(tabId);
  }
};

let isListening = false;

// ! The browser has no `notifications` until the user allows them.
export const listenToNotifications = (): void => {
  const {
    notifications,
  } = browser as Partial<typeof browser>;

  if (notifications && !isListening) {
    isListening = true;
    notifications.onClicked.addListener((id) => {
      void runQuietly('Opening the page of an alert', () => handleClick(id));
    });
  }
};
