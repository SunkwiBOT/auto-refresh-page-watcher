import { type Browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

import { readSavedPlan } from '$lib/plans/plan-store';
import { toTab } from '$lib/tab/tab';

const VISITS_CHANGE = 'visits';

// ! By tab, the address whose timer has already started once: the user may have stopped it since.
const visitsItem = storage.defineItem<Partial<Record<string, string>>>('session:visits', {
  fallback: {},
});

export const markVisit = (tabId: number, address: string | null): Promise<void> =>
  navigator.locks.request(VISITS_CHANGE, async () => {
    const {
      [String(tabId)]: known,
      ...visits
    } = await visitsItem.getValue();

    if ((known ?? null) !== address) {
      await visitsItem.setValue(address === null
        ? visits
        : {
            ...visits,
            [String(tabId)]: address,
          });
    }
  });

// ! As soon as another page answers: the user may leave it before it has finished.
export const leaveVisit = async (found: Browser.tabs.Tab): Promise<void> => {
  const tab = toTab(found);

  if (!tab) {
    return;
  }

  const visited = (await visitsItem.getValue())[String(tab.tabId)];

  if (visited !== undefined && visited !== tab.address) {
    await markVisit(tab.tabId, null);
  }
};

// ! Says yes once: it marks the visit as it answers.
export const isAutoStartVisit = async (found: Browser.tabs.Tab): Promise<boolean> => {
  const tab = toTab(found);

  if (!tab || tab.isPrivate) {
    return false;
  }

  if ((await visitsItem.getValue())[String(tab.tabId)] === tab.address) {
    return false;
  }

  const isAutoStarted = tab.address !== null && (await readSavedPlan(tab.address))?.isAutoStarted === true;

  await markVisit(tab.tabId, isAutoStarted ? tab.address : null);

  return isAutoStarted;
};
