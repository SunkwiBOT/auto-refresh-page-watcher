import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

import type { ChosenElementType } from '$lib/page/page.types';
import { pickOnPage } from '$lib/page/page-link';
import {
  type PickedElementType,
  PickPurpose,
  type PlanType,
} from '$lib/plans/plan.types';
import { readTab } from '$lib/tab/tab';

import { readElement } from './page-input.utils';
import { RunPhase } from './run.types';
import {
  needTab,
  pause,
  readPlan,
  resume,
  savePlan,
} from './run-orders';
import { openTracks, readTrack } from './run-tracks';

const PICKS_CHANGE = 'picks';

type PickType = {
  // ! Paused for the time of the choice, a refresh would take the page away.
  hasPaused: boolean;
  purpose: PickPurpose;
};

const picksItem = storage.defineItem<Partial<Record<string, PickType>>>('session:picks', {
  fallback: {},
});

const swapPick = (tabId: number, pick: PickType | null): Promise<PickType | null> =>
  navigator.locks.request(PICKS_CHANGE, async () => {
    const {
      [String(tabId)]: former,
      ...picks
    } = await picksItem.getValue();

    if (pick ?? former) {
      await picksItem.setValue(pick
        ? {
            ...picks,
            [String(tabId)]: pick,
          }
        : picks);
    }

    return former ?? null;
  });

export const pickElement = async (tabId: number, purpose: PickPurpose): Promise<void> => {
  await openTracks();
  await needTab(tabId);
  await pickOnPage(tabId, purpose);

  const former = await swapPick(tabId, null);
  const phase = readTrack(tabId)?.run.state.phase;

  await swapPick(tabId, {
    hasPaused: former?.hasPaused ?? (phase !== undefined && phase !== RunPhase.PAUSED && phase !== RunPhase.HELD),
    purpose,
  });
  await pause(tabId);
};

const withPicked = (plan: PlanType, purpose: PickPurpose, element: PickedElementType): PlanType =>
  purpose === PickPurpose.AREA
    ? {
        ...plan,
        watch: {
          ...plan.watch,
          area: element,
        },
      }
    : {
        ...plan,
        click: {
          ...plan.click,
          target: element,
        },
      };

// ! Taken once, and only from a tab where the user was asked to choose.
export const finishPick = async (tabId: number, element: ChosenElementType | null): Promise<void> => {
  const pick = await swapPick(tabId, null);

  if (!pick) {
    return;
  }

  const tab = await readTab(tabId);

  // ! Closed in the middle of the choice.
  if (!tab) {
    return;
  }

  const {
    address,
    windowId,
  } = tab;

  if (element && address !== null) {
    await savePlan(tabId, withPicked(await readPlan(tabId), pick.purpose, readElement(element, address)), address);
  }

  if (pick.hasPaused && readTrack(tabId)?.run.state.phase === RunPhase.PAUSED) {
    await resume(tabId);
  }

  // ! Some versions only let the user open it: the page then says that the choice is kept.
  await browser.action.openPopup({
    windowId,
  }).catch(() => undefined);
};

export const forgetPick = async (tabId: number): Promise<void> => {
  await swapPick(tabId, null);
};
