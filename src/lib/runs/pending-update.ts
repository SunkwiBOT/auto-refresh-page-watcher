import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

import { runQuietly } from '$lib/log.utils';

import { endedRunsItem, runsItem } from './runs';

const updateItem = storage.defineItem<boolean>('session:is-update-waiting', {
  fallback: false,
});

// ! It empties the memory: not before the reason a timer ended has gone with its tab.
const installWhenQuiet = async (): Promise<void> => {
  const [
    isWaiting,
    ...kept
  ] = await Promise.all([
    updateItem.getValue(),
    runsItem.getValue(),
    endedRunsItem.getValue(),
  ]);

  if (isWaiting && kept.every((runs) => Object.keys(runs).length === 0)) {
    browser.runtime.reload();
  }
};

export const noteUpdate = async (): Promise<void> => {
  await updateItem.setValue(true);
  await installWhenQuiet();
};

export const watchForQuiet = (): void => {
  for (const item of [
    runsItem,
    endedRunsItem,
  ]) {
    item.watch(() => {
      void runQuietly('Installing a new version', installWhenQuiet);
    });
  }
};
