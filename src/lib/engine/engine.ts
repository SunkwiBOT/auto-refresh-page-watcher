import { browser } from 'wxt/browser';

import { clearAlerts } from '$lib/alerts/alert-log';
import { forgetPages, setAutoStart } from '$lib/plans/plan-store';
import { keepPendingRequest } from '$lib/runs/pending-request';
import { pickElement } from '$lib/runs/picks';
import { TOGGLE_COMMAND } from '$lib/runs/run.constants';
import {
  pause,
  readPlan,
  resume,
  savePlan,
  start,
  startWindow,
  stop,
  stopAll,
} from '$lib/runs/run-orders';
import { readTab } from '$lib/tab/tab';

import type { EngineType } from './engine.types';

const CHROME_SHORTCUTS = 'chrome://extensions/shortcuts';

type FirefoxCommandsType = typeof browser.commands & {
  openShortcutSettings: () => Promise<void>;
};

const openShortcutSettings = async (): Promise<void> => {
  if (import.meta.env.FIREFOX) {
    await (browser.commands as FirefoxCommandsType).openShortcutSettings();
  } else {
    await browser.tabs.create({
      url: CHROME_SHORTCUTS,
    });
  }
};

const readShortcut = async (): Promise<string | null> => (await browser.commands.getAll()).find(({
  name,
}) => name === TOGGLE_COMMAND)?.shortcut || null;

export const ENGINE: EngineType = {
  clearAlerts,
  forgetPages,
  keepPendingRequest,
  openShortcutSettings,
  pause,
  pickElement,
  readPlan,
  readShortcut,
  readTab,
  resume,
  savePlan,
  setAutoStart,
  start: async (tabId) => {
    await keepPendingRequest(null);
    await start(tabId);
  },
  startWindow,
  stop,
  stopAll,
};
