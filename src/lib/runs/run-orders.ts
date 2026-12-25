import { browser } from 'wxt/browser';

import { hasAccess } from '$lib/access/access';
import { ALL_SITES_PATTERN } from '$lib/access/access.constants';
import { isAddressAllowed } from '$lib/access/site-access';
import { EngineError, EngineFailure } from '$lib/engine/engine-error';
import type { WindowStartType } from '$lib/engine/engine.types';
import { leavePage, watchOnPage } from '$lib/page/page-link';
import { drawDuration } from '$lib/plans/duration.utils';
import type {
  DurationType,
  PlanType,
  WatchType,
} from '$lib/plans/plan.types';
import { isWatching } from '$lib/plans/plan.utils';
import {
  keepLastDuration,
  keepTabPlan,
  readLastDuration,
  readTabPlan,
} from '$lib/plans/plan-store';
import { readTab, toTab } from '$lib/tab/tab';
import type { TabType } from '$lib/tab/tab.types';

import { markVisit } from './auto-start';
import {
  RunPhase,
  type RunStateType,
  StopReason,
} from './run.types';
import {
  endRun,
  enter,
  followLoad,
  isAtLimit,
  isPageAwaited,
  keepLoaded,
  startCount,
} from './run-engine';
import {
  canResume,
  isShownIn,
  readStill,
  toCount,
} from './run-state.utils';
import {
  createTrace,
  forgetStillRuns,
  listTracks,
  openTracks,
  patchRun,
  patchTrace,
  putEnded,
  putSnapshot,
  putTrack,
  readTrack,
  settleTracks,
  takeStillRuns,
} from './run-tracks';
import { keepUp } from './run-upkeep';

export const needTab = async (tabId: number): Promise<TabType> => {
  const tab = await readTab(tabId);

  if (!tab) {
    throw new EngineError(EngineFailure.NO_TAB);
  }

  if (tab.isRestricted) {
    throw new EngineError(EngineFailure.RESTRICTED);
  }

  return tab;
};

const startTab = async ({
  address,
  isPrivate,
  tabId,
}: TabType, plan: PlanType, isLoading: boolean): Promise<boolean> => {
  if (readTrack(tabId)) {
    return false;
  }

  const now = Date.now();
  const totalMs = drawDuration(plan.duration);

  putEnded(tabId, null);
  putTrack({
    run: {
      address,
      isPrivate,
      plan,
      reloads: 0,
      state: isLoading
        ? {
            phase: RunPhase.LOADING,
            startedAt: now,
          }
        : toCount({
            leftMs: totalMs,
            totalMs,
          }, plan, now),
      tabId,
    },
    snapshot: null,
    trace: createTrace(address),
  });

  const track = readTrack(tabId);

  if (track) {
    enter(tabId, track.run.state);
  }

  await Promise.all([
    keepLoaded(tabId),
    markVisit(tabId, address),
  ]);

  if (!isLoading) {
    await followLoad(tabId);
  }

  return true;
};

export const readPlan = async (tabId: number): Promise<PlanType> => {
  await openTracks();

  return readTrack(tabId)?.run.plan ?? readTabPlan(await needTab(tabId));
};

export const start = async (tabId: number): Promise<void> => {
  await openTracks();

  const tab = await needTab(tabId);

  if (readTrack(tabId)) {
    return;
  }

  const plan = await readTabPlan(tab);
  const isAwaited = await isPageAwaited(tabId, await browser.tabs.get(tabId));

  await Promise.all([
    keepLastDuration(tab, plan.duration),
    startTab(tab, plan, isAwaited),
  ]);
  await settleTracks();
};

// ! Chrome names the pages of the browser in its refusal; Firefox refuses them like any other page.
const BROWSER_PAGE_REFUSAL = /Cannot access an? [\w-]+:\/\/|extensions gallery|webstore/iu;

const isBrowserPage = async (tabId: number): Promise<boolean> => {
  try {
    await browser.scripting.executeScript({
      func: () => undefined,
      injectImmediately: true,
      target: {
        tabId,
      },
    });

    return false;
  } catch (e: unknown) {
    return e instanceof Error && BROWSER_PAGE_REFUSAL.test(e.message);
  }
};

export const startWindow = async (windowId: number, asked: DurationType | null): Promise<WindowStartType> => {
  await openTracks();

  const duration = asked ?? await readLastDuration();
  const isEverySiteAllowed = await hasAccess([
    ALL_SITES_PATTERN,
  ]);
  // ! With every site allowed, an address still hidden is no web page: « about:blank », a local file.
  const started = await Promise.all((await browser.tabs.query({
    windowId,
  })).map(async (found) => {
    const tab = toTab(found);

    if (!tab || tab.isRestricted || readTrack(tab.tabId) ||
      (found.url === undefined && (isEverySiteAllowed || await isBrowserPage(tab.tabId)))) {
      return false;
    }

    return startTab(tab, {
      ...await readTabPlan(tab),
      duration,
    }, await isPageAwaited(tab.tabId, found));
  }));

  await settleTracks();

  return {
    count: started.filter(Boolean).length,
    duration,
  };
};

export const stop = async (tabId: number): Promise<void> => {
  await openTracks();
  await endRun(tabId, null);
  await settleTracks();
};

export const stopAll = async (isPrivate: boolean): Promise<void> => {
  await openTracks();
  await Promise.all(listTracks().filter(({
    run,
  }) => isShownIn(run, isPrivate)).map(({
    run,
  }) => endRun(run.tabId, null)));
  await settleTracks();
};

const PAUSABLE: ReadonlySet<RunPhase> = new Set([
  RunPhase.COUNTING,
  RunPhase.LOADING,
  RunPhase.OUTSIDE_HOURS,
  RunPhase.RESTING,
]);

export const pause = async (tabId: number): Promise<void> => {
  await openTracks();

  const track = readTrack(tabId);

  if (track && PAUSABLE.has(track.run.state.phase)) {
    enter(tabId, {
      ...readStill(track.run.state, drawDuration(track.run.plan.duration), Date.now()),
      phase: RunPhase.PAUSED,
    });
    await settleTracks();
  }
};

export const resume = async (tabId: number): Promise<void> => {
  await openTracks();

  const track = readTrack(tabId);

  if (track && canResume(track.run.state)) {
    const now = Date.now();

    enter(tabId, toCount(readStill(track.run.state, 0, now), track.run.plan, now));
    await settleTracks();
  }
};

const isSame = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other);

const withNewTotal = (state: RunStateType, totalMs: number): RunStateType =>
  state.phase === RunPhase.COUNTING || state.phase === RunPhase.LOADING
    ? state
    : {
        ...state,
        leftMs: totalMs,
        totalMs,
      };

const WATCHED_KEYS = [
  'area',
  'isOn',
  'mode',
  'words',
] as const satisfies readonly (keyof WatchType)[];

const applyPlan = async (tabId: number, plan: PlanType): Promise<void> => {
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const {
    run: {
      plan: former,
      state,
    },
    trace,
  } = track;

  patchRun(tabId, {
    plan,
  });

  if (isAtLimit({
    ...track.run,
    plan,
  })) {
    await endRun(tabId, StopReason.LIMIT);

    return;
  }

  if (isSame(former.duration, plan.duration)) {
    enter(tabId, state);
  } else if (state.phase === RunPhase.COUNTING) {
    startCount(tabId);
  } else {
    enter(tabId, withNewTotal(state, drawDuration(plan.duration)));
  }

  const isWatchedAlike = WATCHED_KEYS.every((key) => isSame(former.watch[key], plan.watch[key]));

  if (!isWatchedAlike) {
    putSnapshot(tabId, null);
    patchTrace(tabId, {
      told: [],
    });

    if (trace.documentStart !== null && state.phase !== RunPhase.HELD) {
      await watchOnPage(tabId, {
        isRedrawn: false,
        snapshot: null,
        watch: isWatching(plan.watch, track.run.address) ? plan.watch : null,
      });
    }
  }
};

export const savePlan = async (tabId: number, plan: PlanType, address: string | null): Promise<void> => {
  await openTracks();

  const {
    isPrivate,
  } = await needTab(tabId);
  const track = readTrack(tabId);

  await keepTabPlan({
    address: track ? track.trace.startAddress ?? track.run.address : address,
    isPrivate,
    tabId,
  }, plan);
  await applyPlan(tabId, plan);
  await settleTracks();
};

export const followNewAccess = async (): Promise<void> => {
  await Promise.all(listTracks()
    .filter(({
      trace,
    }) => trace.documentStart === null)
    .map(({
      run,
    }) => followLoad(run.tabId)));
};

const restoredTabs = new Set<number>();
let isNewSession = false;

// ! After an update of the extension: a tab keeps its number as long as the browser runs.
export const restoreStillRuns = async (): Promise<void> => {
  await openTracks();
  await Promise.all(takeStillRuns().map(async ({
    isDiscardable,
    run,
    start: atStart,
  }) => {
    const tab = await readTab(run.tabId);

    if (isNewSession || !tab || tab.address !== run.address || readTrack(run.tabId)) {
      return;
    }

    putTrack({
      run,
      snapshot: null,
      trace: {
        ...createTrace(run.address),
        start: atStart,
      },
    });
    restoredTabs.add(run.tabId);
    enter(run.tabId, run.state);
    await Promise.all([
      keepLoaded(run.tabId),
      markVisit(run.tabId, run.address),
    ]);
    // ! As it was before the timer, which the tab no longer tells.
    patchTrace(run.tabId, {
      isDiscardable,
    });
    await followLoad(run.tabId);
  }));
};

// ! An update installed as the browser starts says both, in any order: the tabs are other ones, whatever their numbers.
export const forgetFormerSession = async (): Promise<void> => {
  isNewSession = true;
  await openTracks();
  await forgetStillRuns();
  await Promise.all([
    ...restoredTabs,
  ].map((tabId) => endRun(tabId, null)));
};

export const followLostAccess = async (): Promise<void> => {
  await Promise.all(listTracks().map(async ({
    run: {
      address,
      tabId,
    },
    trace,
  }) => {
    if (trace.documentStart === null || await isAddressAllowed(address)) {
      return;
    }

    await leavePage(tabId);
    // ! The browser hides the address from now on: the page is only refreshed.
    patchTrace(tabId, {
      documentStart: null,
      start: null,
    });
    putSnapshot(tabId, null);
    patchRun(tabId, {
      address: null,
    });
    keepUp();
  }));
};
