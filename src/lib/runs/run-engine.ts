import { type Browser, browser } from 'wxt/browser';

import { isAddressAllowed } from '$lib/access/site-access';
import { AlertKind, type AlertType } from '$lib/alerts/alert.types';
import { raiseAlert } from '$lib/alerts/raise-alert';
import { logError, runQuietly } from '$lib/log.utils';
import {
  FindingKind,
  type FindingType,
  type PageReportType,
} from '$lib/page/page.types';
import {
  concludeOnPage,
  leavePage,
  PageSilence,
  reachPage,
  reactOnPage,
  showRun,
  watchOnPage,
} from '$lib/page/page-link';
import { drawDuration } from '$lib/plans/duration.utils';
import { AlertReaction, ClickMoment } from '$lib/plans/plan.types';
import { isClicking, isWatching } from '$lib/plans/plan.utils';
import { keepPlanOnArrival } from '$lib/plans/plan-store';
import {
  readPath,
  readSite,
  toWebAddress,
} from '$lib/site/site.utils';
import { findTab } from '$lib/tab/tab';
import { SECOND_MS } from '$lib/time.utils';

import { readFinding, readSnapshot } from './page-input.utils';
import {
  HoldReason,
  RunPhase,
  type RunStateType,
  type RunType,
  StopReason,
} from './run.types';
import {
  drawAlertBadge,
  drawBadge,
  forgetBadge,
} from './run-badge';
import {
  findNextMoment,
  findStep,
  LONGEST_LOAD_MS,
  readStill,
  RunStep,
  toCount,
} from './run-state.utils';
import {
  dropTrack,
  listTracks,
  patchRun,
  patchTrace,
  putEnded,
  putSnapshot,
  readTrack,
  type TraceType,
  type TrackType,
} from './run-tracks';
import { keepUp } from './run-upkeep';

// ! A computer that wakes up has no network yet, and a server may be starting again: nobody is told before.
const PATIENCE_MS = 60_000;
const RETRY_MS = 10_000;

enum HttpStatusCode {
  BAD_REQUEST = 400,
}

// ! A page that leaves this soon after a refresh was sent away by the site, not by the user.
const SENT_AWAY_MS = 3000;
// ! The browser may still say that the tab is loaded when the site has just sent the page away.
const UNTOLD_DEPARTURE_MS = 300;
// ! Firefox says it as it asks for the page and again as the page answers, Chrome only then.
const SIGNS_OF_ANSWER = import.meta.env.FIREFOX ? 2 : 1;

// ! The shortest count: two steps of a tab are never closer. One that changed nothing is due again at once,
// and would run without end.
const SHORTEST_STEP_MS = SECOND_MS;

const wakes = new Map<number, ReturnType<typeof setTimeout>>();
const steppedAt = new Map<number, number>();

const isCurrent = (tabId: number, {
  id,
}: TraceType): boolean => readTrack(tabId)?.trace.id === id;

const isOnPage = ({
  trace,
}: TrackType): boolean => trace.documentStart !== null;

// ! These timeouts die with this script: they are set again from the kept times.
const follow = (tabId: number): void => {
  const track = readTrack(tabId);

  clearTimeout(wakes.get(tabId));
  wakes.delete(tabId);

  if (!track) {
    return;
  }

  const now = Date.now();
  const moment = findNextMoment(track.run, now);

  drawBadge(tabId, track.run.state);

  if (moment !== null) {
    const rest = (steppedAt.get(tabId) ?? -Infinity) + SHORTEST_STEP_MS - performance.now();

    wakes.set(tabId, setTimeout(advance, Math.max(0, moment - now, rest), tabId));
  }
};

export const enter = (tabId: number, state: RunStateType): void => {
  patchRun(tabId, {
    state,
  });
  follow(tabId);
  keepUp();

  const track = readTrack(tabId);

  if (track && isOnPage(track)) {
    void showRun(tabId);
  }
};

export const startCount = (tabId: number, totalMs?: number): void => {
  const track = readTrack(tabId);

  if (track) {
    const drawn = totalMs ?? drawDuration(track.run.plan.duration);

    enter(tabId, toCount({
      leftMs: drawn,
      totalMs: drawn,
    }, track.run.plan, Date.now()));
  }
};

export const forgetRun = (tabId: number): void => {
  clearTimeout(wakes.get(tabId));
  wakes.delete(tabId);
  steppedAt.delete(tabId);
  dropTrack(tabId);
  forgetBadge(tabId);
  keepUp();
};

const setDiscardable = async (tabId: number, isDiscardable: boolean): Promise<void> => {
  // ! Firefox has no such setting, and refuses the call.
  if (!import.meta.env.FIREFOX) {
    await browser.tabs.update(tabId, {
      autoDiscardable: isDiscardable,
    });
  }
};

// ! Chrome puts the hidden tabs to sleep to save memory: a page being watched has to stay there.
export const keepLoaded = async (tabId: number): Promise<void> => {
  const tab = await findTab(tabId);

  patchTrace(tabId, {
    isDiscardable: tab?.autoDiscardable ?? true,
  });
  await setDiscardable(tabId, false);
};

export const endRun = async (
  tabId: number,
  reason: StopReason | null,
  alert: AlertType | null = null,
): Promise<void> => {
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  forgetRun(tabId);
  putEnded(tabId, reason && {
    address: track.run.address,
    alert,
    endedAt: Date.now(),
    limit: track.run.plan.limit.count,
    reason,
    reloads: track.run.reloads,
  });

  if (alert) {
    drawAlertBadge(tabId);
  } else {
    drawBadge(tabId, null);
  }

  await Promise.allSettled([
    isOnPage(track) ? leavePage(tabId) : null,
    track.trace.isDiscardable ? setDiscardable(tabId, true) : null,
    track.run.address === track.trace.startAddress ? null : keepPlanOnArrival(track.run, track.run.plan),
  ]);
};

type AlertBaseType = Pick<AlertType, 'address' | 'at' | 'id'>;

const createAlertBase = ({
  address,
}: RunType): AlertBaseType => ({
  address: address ?? '',
  at: Date.now(),
  id: crypto.randomUUID(),
});

export const holdRun = async (tabId: number, reason: HoldReason, status: number | null = null): Promise<void> => {
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const {
    run,
  } = track;

  enter(tabId, {
    ...readStill(run.state, drawDuration(run.plan.duration), Date.now()),
    phase: RunPhase.HELD,
    reason,
    status,
  });

  await raiseAlert({
    ...createAlertBase(run),
    kind: AlertKind.HELD,
    reason,
    status,
  }, run);
};

const toAlert = (finding: FindingType, run: RunType): AlertType => finding.kind === FindingKind.CHANGED
  ? {
      ...createAlertBase(run),
      after: finding.after,
      before: finding.before,
      kind: AlertKind.CHANGED,
      label: run.plan.watch.area?.label ?? null,
    }
  : {
      ...createAlertBase(run),
      kind: finding.kind === FindingKind.APPEARED ? AlertKind.APPEARED : AlertKind.GONE,
      word: finding.word,
    };

const toSubject = (finding: FindingType): string => finding.kind === FindingKind.CHANGED ? finding.kind : finding.word;

export const alertAbout = async (tabId: number, said: FindingType): Promise<void> => {
  const track = readTrack(tabId);

  if (!track || !isWatching(track.run.plan.watch, track.run.address)) {
    return;
  }

  const {
    run,
    trace: {
      told,
    },
  } = track;
  const {
    click,
    watch,
  } = run.plan;
  const finding = readFinding(said, watch);

  if (!finding || told.includes(toSubject(finding))) {
    return;
  }

  patchTrace(tabId, {
    told: [
      ...told,
      toSubject(finding),
    ],
  });

  const alert = toAlert(finding, run);
  const telling = raiseAlert(alert, run);

  if (watch.after === AlertReaction.STOP) {
    await endRun(tabId, StopReason.ALERT, alert);
  }

  await reactOnPage(tabId, {
    click: isClicking(click, run.address) && click.moment === ClickMoment.ALERT ? click.target : null,
    highlight: finding.kind === FindingKind.APPEARED && watch.isHighlighting ? watch : null,
  });
  await telling;
};

// ! Returns whether the page may go: an alert can end the timer, or need the page for its click.
const conclude = async (tabId: number, {
  run: {
    address,
    plan: {
      click,
      watch,
    },
  },
  trace,
}: TrackType): Promise<boolean> => {
  const conclusion = await concludeOnPage(tabId);

  if (!conclusion || !isCurrent(tabId, trace)) {
    return true;
  }

  if (conclusion.snapshot) {
    putSnapshot(tabId, readSnapshot(conclusion.snapshot, watch));
  }

  for (const finding of conclusion.findings) {
    await alertAbout(tabId, finding);
  }

  return conclusion.findings.length === 0 || !isClicking(click, address) || click.moment !== ClickMoment.ALERT;
};

const reloadTab = async (tabId: number, {
  address,
  plan: {
    isCacheSkipped,
  },
}: RunType): Promise<void> => {
  const tab = await findTab(tabId);

  // ! Firefox leaves a tab it has unloaded empty when it is only reloaded.
  if (import.meta.env.FIREFOX && tab?.discarded && address !== null) {
    await browser.tabs.update(tabId, {
      url: address,
    });
  } else {
    await browser.tabs.reload(tabId, {
      bypassCache: isCacheSkipped,
    });
  }
};

// ! A tab also loads for a frame, or for a page that never finishes. Chrome names a page on its way, unless
// its site is not allowed; the page tells when it is left, unless that began before our script was there.
const isGivingWay = ({
  pendingUrl,
  status,
}: Browser.tabs.Tab, answer: PageReportType | PageSilence): boolean => status === 'loading' &&
  (pendingUrl !== undefined || (typeof answer !== 'string' && answer.isLeaving));

// ! Whether the page itself has still to come. One that cannot be read is taken for its tab.
export const isPageAwaited = async (tabId: number, {
  status,
  url,
}: Browser.tabs.Tab): Promise<boolean> => {
  if (status !== 'loading') {
    return false;
  }

  if (!await isAddressAllowed(url)) {
    return true;
  }

  const answer = await reachPage(tabId);
  const tab = await findTab(tabId);

  // ! Loaded while it was asked: the browser will not say it again.
  return tab?.status === 'loading' &&
    (typeof answer === 'string' || !answer.isLoaded || isGivingWay(tab, answer));
};

// ! Another page is coming, that the user or the site asked for.
const isPageComing = async (tabId: number, track: TrackType): Promise<boolean> => {
  const tab = await findTab(tabId);

  if (tab?.status !== 'loading') {
    return false;
  }

  if (!isOnPage(track)) {
    return true;
  }

  const answer = await reachPage(tabId);

  return answer === PageSilence.CLOSED || isGivingWay(tab, answer);
};

const waitForPage = async (tabId: number, track: TrackType): Promise<boolean> => {
  const {
    run: {
      plan,
      state,
    },
    trace: {
      waitingSince,
    },
  } = track;
  const now = Date.now();
  const since = waitingSince ?? now;

  if (now - since >= LONGEST_LOAD_MS || !await isPageComing(tabId, track)) {
    return false;
  }

  // ! The page may have come, or the user stopped it, in the meantime.
  if (isCurrent(tabId, track.trace) && readTrack(tabId)?.run.state === state) {
    patchTrace(tabId, {
      waitingSince: since,
    });
    enter(tabId, toCount({
      ...readStill(state, 0, now),
      leftMs: SECOND_MS,
    }, plan, Date.now()));
  }

  return true;
};

const refresh = async (tabId: number, track: TrackType): Promise<void> => {
  const {
    state,
  } = track.run;

  // ! It gave no answer as it loaded, and does now: it may only have been slow, and is then a new page to follow.
  if (track.trace.failingSince !== null && typeof await reachPage(tabId) !== 'string') {
    await followLoad(tabId);

    if (readTrack(tabId)?.run.state !== state) {
      return;
    }
  }

  if (await waitForPage(tabId, track)) {
    return;
  }

  if (!isCurrent(tabId, track.trace) || readTrack(tabId)?.run.state !== state) {
    return;
  }

  enter(tabId, {
    phase: RunPhase.LOADING,
    startedAt: Date.now(),
  });

  const isLeaving = !isOnPage(track) || await conclude(tabId, track);

  // ! The user may have paused or stopped it in the meantime.
  if (!isCurrent(tabId, track.trace) || readTrack(tabId)?.run.state.phase !== RunPhase.LOADING) {
    return;
  }

  if (isAtLimit(track.run)) {
    await endRun(tabId, StopReason.LIMIT);

    return;
  }

  if (!isLeaving) {
    startCount(tabId);

    return;
  }

  patchTrace(tabId, {
    isRefreshPending: true,
    loadingSigns: 0,
    waitingSince: null,
  });

  try {
    await reloadTab(tabId, track.run);
  } catch (e: unknown) {
    if (!await findTab(tabId)) {
      forgetRun(tabId);
    } else if (isCurrent(tabId, track.trace)) {
      logError('Refreshing a page', e);
      startCount(tabId);
    }
  }
};

// ! The alarms come back every few seconds: what is under way in a tab is not asked again.
const busyTabs = new Set<number>();

const runOnce = async (tabId: number, name: string, action: () => Promise<void>): Promise<void> => {
  if (busyTabs.has(tabId)) {
    return;
  }

  busyTabs.add(tabId);
  steppedAt.set(tabId, performance.now());
  await runQuietly(name, action);
  busyTabs.delete(tabId);
  // ! What came due in the meantime was let pass.
  follow(tabId);
};

function advance(tabId: number): void {
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const step = findStep(track.run, Date.now());

  switch (step?.step) {
    case RunStep.ENTER:
      enter(tabId, step.state);
      break;

    case RunStep.GIVE_UP_LOADING:
      void runOnce(tabId, 'Following a page that never finishes loading', () => followLoad(tabId, true));
      break;

    case RunStep.REFRESH:
      void runOnce(tabId, 'Refreshing a page', () => refresh(tabId, track));
      break;

    case undefined:
      follow(tabId);
      break;
  }
}

export const advanceAll = (): void => {
  for (const {
    run,
  } of listTracks()) {
    advance(run.tabId);
  }

  keepUp();
};

export const showAll = (): void => {
  for (const track of listTracks()) {
    if (isOnPage(track)) {
      void showRun(track.run.tabId);
    }
  }
};

enum Place {
  ELSEWHERE = 'elsewhere',
  SAME_SITE = 'same-site',
}

// ! A hidden address says as much: the browser shows the one of a site the user allowed,
// and Chrome the one of a tab where the icon was clicked, until it goes to another site.
const locate = async ({
  address,
}: RunType, url: string | undefined): Promise<Place> => {
  if (address === null) {
    return Place.SAME_SITE;
  }

  const hasLeft = url === undefined
    ? !import.meta.env.FIREFOX || await isAddressAllowed(address)
    : readSite(url)?.domain !== readSite(address)?.domain;

  return hasLeft ? Place.ELSEWHERE : Place.SAME_SITE;
};

const isSentAway = ({
  run,
  trace: {
    loadedAt,
    usedAt,
  },
}: TrackType, leftAt: number): boolean => run.reloads > 0 && usedAt < loadedAt &&
  leftAt >= loadedAt && leftAt - loadedAt < SENT_AWAY_MS;

const readDeparture = ({
  hasNavigationEvents,
  leftAt,
  loadedAt,
  sentAwayAt,
}: TraceType): number => sentAwayAt >= loadedAt || (hasNavigationEvents && leftAt - loadedAt > UNTOLD_DEPARTURE_MS)
  ? sentAwayAt
  : leftAt;

const followDeparture = async (tabId: number, track: TrackType, {
  active,
}: Browser.tabs.Tab): Promise<void> => {
  const {
    run,
    trace,
  } = track;

  // ! A sign-in may go through several sites before it comes back.
  if (run.state.phase === RunPhase.HELD && run.state.reason === HoldReason.MOVED) {
    return;
  }

  if (!trace.isRefreshPending && active && !isSentAway(track, readDeparture(trace))) {
    await endRun(tabId, StopReason.LEFT_SITE);

    return;
  }

  patchTrace(tabId, {
    documentStart: null,
    isRefreshPending: false,
    loadedAt: Date.now(),
  });
  patchRun(tabId, {
    reloads: run.reloads + (trace.isRefreshPending ? 1 : 0),
  });
  await holdRun(tabId, HoldReason.MOVED);
};

type TroubleType = {
  reason: HoldReason;
  status: number | null;
};

const findTrouble = (report: PageReportType | PageSilence, {
  start,
}: TraceType, isMoved: boolean): TroubleType | null => {
  // ! Out of reach from the start, for the browser's own reasons: it is only refreshed.
  if (!start) {
    return null;
  }

  // ! Its address says enough, even when the page gives no answer: asked again, it would pass for the timer's own.
  if (isMoved && typeof report === 'string') {
    return {
      reason: HoldReason.MOVED,
      status: null,
    };
  }

  if (report === PageSilence.BUSY || report === PageSilence.CLOSED) {
    return {
      reason: report === PageSilence.BUSY ? HoldReason.BUSY : HoldReason.UNREACHABLE,
      status: null,
    };
  }

  if (report.hasCaptcha && !start.hasCaptcha) {
    return {
      reason: HoldReason.CAPTCHA,
      status: null,
    };
  }

  if (report.status >= HttpStatusCode.BAD_REQUEST && report.status !== start.status) {
    return {
      reason: HoldReason.ERROR_PAGE,
      status: report.status,
    };
  }

  return isMoved
    ? {
        reason: HoldReason.MOVED,
        status: null,
      }
    : null;
};

const isCounting = ({
  phase,
}: RunStateType): boolean => phase === RunPhase.COUNTING || phase === RunPhase.LOADING;

export const isAtLimit = ({
  plan: {
    limit,
  },
  reloads,
}: RunType): boolean => limit.isOn && reloads > 0 && reloads >= limit.count;

const isPassing = (reason: HoldReason): boolean => reason === HoldReason.UNREACHABLE || reason === HoldReason.BUSY;

const followTrouble = async (tabId: number, {
  run,
  trace,
}: TrackType, {
  reason,
  status,
}: TroubleType): Promise<void> => {
  const now = Date.now();
  const failingSince = trace.failingSince ?? now;

  if (isPassing(reason) && isCounting(run.state) && Math.abs(now - failingSince) < PATIENCE_MS) {
    patchTrace(tabId, {
      failingSince,
    });
    startCount(tabId, Math.min(RETRY_MS, drawDuration(run.plan.duration)));
  } else if (run.plan.isHoldingOnTrouble && isCounting(run.state)) {
    await holdRun(tabId, reason, status);
  } else if (isAtLimit(run)) {
    await endRun(tabId, StopReason.LIMIT);
  } else if (isCounting(run.state)) {
    // ! Nothing on such a page is worth an alert.
    startCount(tabId);
  } else {
    enter(tabId, run.state);
  }
};

const followNewPage = async (
  tabId: number,
  former: TrackType,
  answer: PageReportType | PageSilence,
  tab: Browser.tabs.Tab,
): Promise<void> => {
  const {
    status,
    url,
  } = tab;
  const now = Date.now();
  const report = typeof answer === 'string' ? null : answer;
  const isLeaving = isGivingWay(tab, answer);
  const isRefresh = former.trace.isRefreshPending;
  const address = url === undefined ? former.run.address : toWebAddress(url);
  const isSamePage = isRefresh || address === former.run.address;
  const isMoved = (isRefresh || isSentAway(former, readDeparture(former.trace))) &&
    readPath(address) !== readPath(former.run.address);

  patchTrace(tabId, {
    documentStart: report?.documentStart ?? null,
    failingSince: report ? null : former.trace.failingSince,
    // ! Already loading: the site may have sent it away before our script was there to tell.
    hasNavigationEvents: report !== null && report.hasNavigationEvents && (status !== 'loading' || isLeaving),
    isRefreshPending: false,
    loadedAt: now,
    // ! However long the other page takes to answer.
    sentAwayAt: isLeaving ? now : former.trace.sentAwayAt,
    start: former.trace.start ?? (report && {
      hasCaptcha: report.hasCaptcha,
      status: report.status,
    }),
    told: [],
    waitingSince: null,
  });

  // ! Another page has nothing to be compared with: its first look says what was there.
  if (!isSamePage || isMoved) {
    putSnapshot(tabId, null);
  }

  patchRun(tabId, {
    address,
    reloads: former.run.reloads + (isRefresh ? 1 : 0),
  });

  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const {
    run,
  } = track;
  const trouble = findTrouble(answer, former.trace, isMoved);

  if (trouble) {
    await followTrouble(tabId, track, trouble);

    return;
  }

  const {
    click,
    watch,
  } = run.plan;
  const isPressed = report !== null && isRefresh && click.moment === ClickMoment.RELOAD &&
    isClicking(click, run.address);
  const isWatched = report !== null && isWatching(watch, run.address);
  const isLast = isRefresh && isAtLimit(run);

  // ! What the click shows or hides is not the site's doing: a pressed page is only compared with another one.
  if (isPressed !== former.trace.isPressed) {
    putSnapshot(tabId, null);
    patchTrace(tabId, {
      isPressed,
    });
  }

  // ! The last page is looked at like the others: the timer ends once it is drawn.
  if (isLast && isWatched) {
    enter(tabId, run.state);
  } else if (isCounting(run.state) && !isLast) {
    startCount(tabId);
  } else {
    enter(tabId, run.state);
  }

  if (report) {
    if (isPressed) {
      await reactOnPage(tabId, {
        click: click.target,
        highlight: null,
      });
    }

    await watchOnPage(tabId, {
      isRedrawn: false,
      snapshot: readTrack(tabId)?.snapshot ?? null,
      watch: isWatched ? watch : null,
    });
  }

  if (isLast && !isWatched) {
    await endRun(tabId, StopReason.LIMIT);
  }
};

// ! Same document, new address.
const followAddress = async (tabId: number, track: TrackType, url: string | undefined): Promise<void> => {
  const {
    run,
  } = track;
  const address = url === undefined ? run.address : toWebAddress(url);

  if (address === run.address) {
    return;
  }

  patchRun(tabId, {
    address,
  });

  // ! Some sites write their whole state after the `?` at each load. After a press, it is another page.
  if (readPath(address) === readPath(run.address) && track.trace.usedAt < track.trace.loadedAt) {
    return;
  }

  putSnapshot(tabId, null);
  patchTrace(tabId, {
    told: [],
  });
  await watchOnPage(tabId, {
    isRedrawn: true,
    snapshot: null,
    watch: isWatching(run.plan.watch, address) ? run.plan.watch : null,
  });

  if (isOnPage(track) && isSentAway(track, Date.now()) && run.plan.isHoldingOnTrouble && isCounting(run.state)) {
    await holdRun(tabId, HoldReason.MOVED);
  }
};

// ! The browser had kept the page aside, with nothing of ours running in it.
const wakePage = async (tabId: number, {
  run: {
    address,
    plan: {
      watch,
    },
    state,
  },
  snapshot,
}: TrackType): Promise<void> => {
  await showRun(tabId);

  if (state.phase !== RunPhase.HELD) {
    await watchOnPage(tabId, {
      isRedrawn: false,
      snapshot,
      watch: isWatching(watch, address) ? watch : null,
    });
  }
};

const lookForLoad = async (tabId: number, isGivenUp: boolean): Promise<void> => {
  const tab = await findTab(tabId);
  const track = readTrack(tabId);

  if (!tab || !track) {
    return;
  }

  if (await locate(track.run, tab.url) === Place.ELSEWHERE) {
    if (isCurrent(tabId, track.trace)) {
      await followDeparture(tabId, track, tab);
    }

    return;
  }

  const isAllowed = await isAddressAllowed(tab.url);
  const answer = isAllowed ? await reachPage(tabId) : PageSilence.CLOSED;
  const arrived = await findTab(tabId);
  const latest = readTrack(tabId);

  // ! At another address while it was read, the tab says it again: that page alone counts.
  if (!arrived || !latest || !isCurrent(tabId, track.trace) || arrived.url !== tab.url) {
    return;
  }

  const {
    run: {
      address,
      state: {
        phase,
      },
    },
    trace: {
      documentStart,
      isRefreshPending,
      loadingSigns,
    },
  } = latest;
  const report = typeof answer === 'string' ? null : answer;
  const isAwaited = phase === RunPhase.LOADING;
  const isSameDocument = report !== null && report.documentStart === documentStart;
  const isUnanswered = report ? isSameDocument : loadingSigns < SIGNS_OF_ANSWER;

  // ! The server takes its time. Asked again, it would start over: the browser gives up by itself.
  if (isAwaited && isRefreshPending && isUnanswered && tab.status === 'loading') {
    if (isGivenUp) {
      enter(tabId, {
        phase: RunPhase.LOADING,
        startedAt: Date.now(),
      });
    }

    return;
  }

  // ! A frame of a busy page was loaded.
  if (answer === PageSilence.BUSY && !isAwaited && tab.url !== undefined && toWebAddress(tab.url) === address) {
    return;
  }

  if (isSameDocument || (!isAllowed && !isAwaited)) {
    // ! A frame of the page was loaded, or nothing came: a file to download, a question the page asks first.
    if (isAwaited && isGivenUp) {
      await (isAtLimit(latest.run) ? endRun(tabId, StopReason.LIMIT) : startCount(tabId));

      return;
    }

    if (report?.isAtRest) {
      await wakePage(tabId, latest);
    }

    await followAddress(tabId, latest, tab.url);

    return;
  }

  await followNewPage(tabId, latest, answer, arrived);
};

const loads = new Map<number, Promise<void>>();

// ! One at a time in each tab: a page says several times that it is loaded.
export function followLoad(tabId: number, isGivenUp = false): Promise<void> {
  const next = (loads.get(tabId) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => lookForLoad(tabId, isGivenUp));

  loads.set(tabId, next);

  return next.finally(() => {
    if (loads.get(tabId) === next) {
      loads.delete(tabId);
    }
  });
}

export const followDepartingPage = (tabId: number): void => {
  const track = readTrack(tabId);

  if (track) {
    forgetBadge(tabId);
    drawBadge(tabId, track.run.state);

    patchTrace(tabId, track.trace.isRefreshPending
      ? {
          loadingSigns: track.trace.loadingSigns + 1,
        }
      : {
          leftAt: Date.now(),
        });
  }
};
