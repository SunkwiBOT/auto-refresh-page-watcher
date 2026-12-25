import { type Browser, browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';

import { watchBackgroundTexts } from '$i18n/background-texts';
import { isAddressAllowed } from '$lib/access/site-access';
import { listenToNotifications } from '$lib/alerts/notify';
import { ENGINE } from '$lib/engine/engine';
import { listenToEngineCalls } from '$lib/engine/engine-relay';
import { runQuietly } from '$lib/log.utils';
import { listenToPageEvents } from '$lib/page/page-messages';
import { POPUP_PORT, takeDraftPlan } from '$lib/plans/draft-plan';
import {
  forgetTabPlans,
  renumberTabPlans,
  setAutoStart,
} from '$lib/plans/plan-store';
import {
  isAutoStartVisit,
  leaveVisit,
  markVisit,
} from '$lib/runs/auto-start';
import { handlePageEvent } from '$lib/runs/page-events';
import { takePendingRequest } from '$lib/runs/pending-request';
import { PendingRequest } from '$lib/runs/pending-request.types';
import { noteUpdate, watchForQuiet } from '$lib/runs/pending-update';
import { forgetPick } from '$lib/runs/picks';
import { TOGGLE_COMMAND } from '$lib/runs/run.constants';
import {
  advanceAll,
  followDepartingPage,
  followLoad,
  forgetRun,
  showAll,
} from '$lib/runs/run-engine';
import {
  followLostAccess,
  followNewAccess,
  forgetFormerSession,
  restoreStillRuns,
  savePlan,
  start,
  stop,
} from '$lib/runs/run-orders';
import {
  openTracks,
  putEnded,
  readTrack,
  renumberTrack,
} from '$lib/runs/run-tracks';
import { settingsItem } from '$lib/settings/settings';
import { closeStorageToPages } from '$lib/storage/close-storage';

const isOwnPage = (sender: Browser.runtime.MessageSender | undefined): boolean =>
  sender?.url?.startsWith(browser.runtime.getURL('/')) === true;

const saveDraftPlan = async (): Promise<void> => {
  const draft = await takeDraftPlan();

  if (draft) {
    await openTracks();
    await savePlan(draft.tabId, draft.plan, draft.address);
  }
};

const startByItself = async (tab: Browser.tabs.Tab): Promise<void> => {
  if (tab.id !== undefined && await isAutoStartVisit(tab)) {
    await start(tab.id);
  }
};

const handleUpdatedTab = async (
  tabId: number,
  {
    status,
    url,
  }: Browser.tabs.OnUpdatedInfo,
  tab: Browser.tabs.Tab,
): Promise<void> => {
  await openTracks();

  if (status === 'loading') {
    followDepartingPage(tabId);
    await leaveVisit(tab);
  }

  // ! A site that changes its address without a new page only names the address.
  if (tab.status === 'complete' && (status === 'complete' || url !== undefined)) {
    await followLoad(tabId);
    await startByItself(tab);
  }
};

const forgetTab = async (tabId: number): Promise<void> => {
  await openTracks();
  forgetRun(tabId);
  putEnded(tabId, null);
  await Promise.all([
    forgetPick(tabId),
    forgetTabPlans(tabId),
    markVisit(tabId, null),
  ]);
};

const renumberTab = async (next: number, former: number): Promise<void> => {
  await openTracks();
  renumberTrack(former, next);
  await renumberTabPlans(former, next);
  await markVisit(next, readTrack(next)?.run.address ?? null);
  await forgetTab(former);
  advanceAll();
};

const toggle = async (tab: Browser.tabs.Tab | undefined): Promise<void> => {
  if (tab?.id === undefined) {
    return;
  }

  await openTracks();
  await (readTrack(tab.id) ? stop(tab.id) : start(tab.id));
};

const followAccess = async (): Promise<void> => {
  await openTracks();

  const request = await takePendingRequest();

  if (request?.kind === PendingRequest.START) {
    await start(request.tabId);
  } else if (request && await isAddressAllowed(request.address)) {
    await setAutoStart(request.address, true);
  }

  await followNewAccess();
};

const startRestoredTabs = async (): Promise<void> => {
  for (const tab of await browser.tabs.query({
    status: 'complete',
  })) {
    await startByItself(tab);
  }
};

// ! Set before anything is awaited: the event that wakes this script is lost if no listener is there yet.
export default defineBackground(() => {
  listenToEngineCalls(ENGINE);
  listenToPageEvents(async (tabId, event) => {
    await runQuietly('Following a page', () => handlePageEvent(tabId, event));
  });

  // ! Nothing to say there: a page opens it to see this script stop, and wakes it again.
  browser.runtime.onConnect.addListener((port) => {
    if (port.name === POPUP_PORT && isOwnPage(port.sender)) {
      port.onDisconnect.addListener(() => {
        void runQuietly('Saving what was being typed', saveDraftPlan);
      });
    }
  });

  browser.alarms.onAlarm.addListener(() => {
    void runQuietly('Following the clock', async () => {
      await openTracks();
      advanceAll();
    });
  });

  browser.tabs.onUpdated.addListener((tabId, change, tab) => {
    void runQuietly('Following a tab', () => handleUpdatedTab(tabId, change, tab));
  });
  browser.tabs.onRemoved.addListener((tabId) => {
    void runQuietly('Forgetting a closed tab', () => forgetTab(tabId));
  });
  browser.tabs.onReplaced.addListener((next, former) => {
    void runQuietly('Following a replaced tab', () => renumberTab(next, former));
  });

  browser.commands.onCommand.addListener((command, tab) => {
    if (command === TOGGLE_COMMAND) {
      void runQuietly('Answering the shortcut', () => toggle(tab));
    }
  });

  browser.permissions.onAdded.addListener(() => {
    listenToNotifications();
    void runQuietly('Using a new access', followAccess);
  });
  browser.permissions.onRemoved.addListener(() => {
    void runQuietly('Leaving a site', async () => {
      await openTracks();
      await followLostAccess();
    });
  });

  listenToNotifications();

  // ! Firefox holds an update back while this listener exists.
  // Chrome ignores it and updates as soon as the background sleeps.
  browser.runtime.onUpdateAvailable.addListener(() => {
    void runQuietly('Installing a new version', noteUpdate);
  });
  watchForQuiet();

  browser.runtime.onInstalled.addListener(({
    reason,
  }) => {
    if (reason === 'update') {
      void runQuietly('Taking the waiting timers up again', restoreStillRuns);
    }
  });

  const redraw = (): void => {
    void runQuietly('Drawing the countdowns again', async () => {
      await openTracks();
      showAll();
    });
  };

  settingsItem.watch(redraw);
  watchBackgroundTexts(redraw);

  browser.runtime.onStartup.addListener(() => {
    void runQuietly('Forgetting the timers of the last session', forgetFormerSession);
    void runQuietly('Starting the pages of the last session', startRestoredTabs);
  });

  void runQuietly('Closing the storage to injected scripts', closeStorageToPages);
  void runQuietly('Taking the timers up again', async () => {
    await openTracks();
    advanceAll();
  });
});
