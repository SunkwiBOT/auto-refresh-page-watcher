import { browser } from 'wxt/browser';

import { toSecondsLeft, toShortTime } from '$lib/time.utils';

import { RunPhase, type RunStateType } from './run.types';

const INK = '#1a1200';
const PAPER = '#ffffff';
const DANGER = '#d10400';
const WAITING_SIGN = 'II';
const LOADING_SIGN = '…';
const ALERT_SIGN = '!';

const drawn = new Map<number, string>();

const describe = (state: RunStateType): string => {
  switch (state.phase) {
    case RunPhase.COUNTING:
      return toShortTime(toSecondsLeft(state.dueAt, Date.now()));

    case RunPhase.HELD:
      return ALERT_SIGN;

    case RunPhase.LOADING:
      return LOADING_SIGN;

    case RunPhase.OUTSIDE_HOURS:
    case RunPhase.PAUSED:
    case RunPhase.RESTING:
      return WAITING_SIGN;
  }
};

const write = async (tabId: number, text: string): Promise<void> => {
  if (drawn.get(tabId) === text) {
    return;
  }

  drawn.set(tabId, text);

  await Promise.all([
    browser.action.setBadgeBackgroundColor({
      color: text === ALERT_SIGN ? DANGER : INK,
      tabId,
    }),
    browser.action.setBadgeTextColor({
      color: PAPER,
      tabId,
    }),
    browser.action.setBadgeText({
      tabId,
      text,
    }),
  ]);
};

// ! `null` for a tab without a timer. A tab closed meanwhile has no icon to write on.
export const drawBadge = (tabId: number, state: RunStateType | null): void => {
  write(tabId, state ? describe(state) : '').catch(() => undefined);
};

export const drawAlertBadge = (tabId: number): void => {
  write(tabId, ALERT_SIGN).catch(() => undefined);
};

// ! The browser wipes the icon of a tab at each new page.
export const forgetBadge = (tabId: number): void => {
  drawn.delete(tabId);
};
