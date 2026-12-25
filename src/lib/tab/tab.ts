import { type Browser, browser } from 'wxt/browser';

import { logError } from '$lib/log.utils';
import { readSite, toWebAddress } from '$lib/site/site.utils';

import type { TabType } from './tab.types';

// ! Both browsers keep every extension out of these, whatever the user allows.
const CLOSED_HOSTS: ReadonlySet<string> = new Set(import.meta.env.FIREFOX
  ? [
      'accounts-static.cdn.mozilla.net',
      'accounts.firefox.com',
      'addons.cdn.mozilla.net',
      'addons.mozilla.org',
      'api.accounts.firefox.com',
      'content.cdn.mozilla.net',
      'discovery.addons.mozilla.org',
      'oauth.accounts.firefox.com',
      'profile.accounts.firefox.com',
      'support.mozilla.org',
      'sync.services.mozilla.com',
    ]
  : [
      'chromewebstore.google.com',
    ]);

const FILE_PROTOCOL = 'file:';

const readFileName = (address: string): string | null => {
  const url = URL.parse(address);

  if (url?.protocol !== FILE_PROTOCOL) {
    return null;
  }

  const name = url.pathname.split('/').findLast((part) => part !== '') ?? url.pathname;

  // ! A name written in an old encoding has no text to give.
  try {
    return decodeURIComponent(name);
  } catch (e: unknown) {
    logError('Reading the name of a file', e);

    return name;
  }
};

export const toTab = ({
  id,
  incognito,
  url,
  windowId,
}: Browser.tabs.Tab): TabType | null => {
  if (id === undefined) {
    return null;
  }

  const site = readSite(url);
  const fileName = url === undefined ? null : readFileName(url);
  const isRestricted = site ? CLOSED_HOSTS.has(site.host) : url !== undefined && fileName === null;

  return {
    address: url === undefined || isRestricted ? null : toWebAddress(url),
    fileName,
    isPrivate: incognito,
    isRestricted,
    tabId: id,
    windowId,
  };
};

export const findTab = (tabId: number): Promise<Browser.tabs.Tab | null> => browser.tabs.get(tabId).catch(() => null);

export const readTab = async (tabId: number | null): Promise<TabType | null> => {
  const tab = tabId === null
    ? (await browser.tabs.query({
        active: true,
        currentWindow: true,
      }))[0]
    : await findTab(tabId);

  return tab ? toTab(tab) : null;
};

// ! A window that is only told to take the focus stays in the task bar.
export const bringTabForward = async (tabId: number): Promise<void> => {
  const tab = await browser.tabs.update(tabId, {
    active: true,
  });

  if (!tab) {
    return;
  }

  const {
    state,
  } = await browser.windows.get(tab.windowId);

  await browser.windows.update(tab.windowId, {
    focused: true,
    ...state === 'minimized' && {
      state: 'normal',
    },
  });
};
