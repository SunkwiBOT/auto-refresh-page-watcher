import { browser } from 'wxt/browser';

import { logError } from '$lib/log.utils';

import { findNextStepTime, isMoving } from './run-state.utils';
import { listTracks } from './run-tracks';

const GUARD = 'guard-';
const NEXT = 'next';
const GUARDS_COUNT = 6;
const GUARD_PERIOD_MINUTES = 0.5;
// ! Chrome only holds a published extension to it: without this, a copy under test would do better than the real one.
const SHORTEST_ALARM_MS = import.meta.env.FIREFOX ? 0 : 30_000;

// ! An alarm rings every 30 seconds at best: six, staggered, ring every 5.
const setGuards = async (isNeeded: boolean): Promise<void> => {
  const guards = Array.from({
    length: GUARDS_COUNT,
  }, (_, index) => index);

  await Promise.all(guards.map((index) => isNeeded
    ? browser.alarms.create(`${GUARD}${String(index)}`, {
        delayInMinutes: GUARD_PERIOD_MINUTES * (1 + index / GUARDS_COUNT),
        periodInMinutes: GUARD_PERIOD_MINUTES,
      })
    : browser.alarms.clear(`${GUARD}${String(index)}`)));
};

const isGuarded = async (): Promise<boolean> => (await browser.alarms.getAll()).some(({
  name,
}) => name.startsWith(GUARD));

// ! On time even if this script is stopped: all that Firefox needs, and Chrome for what is more than 30 seconds away.
const setNextAlarm = async (): Promise<void> => {
  const now = Date.now();
  const times = listTracks().map(({
    run,
  }) => findNextStepTime(run, now)).filter((time) => time !== null);

  if (times.length === 0) {
    await browser.alarms.clear(NEXT);
  } else {
    await browser.alarms.create(NEXT, {
      when: Math.max(now + SHORTEST_ALARM_MS, Math.min(...times)),
    });
  }
};

const setAwake = (isNeeded: boolean): void => {
  if (import.meta.env.FIREFOX) {
    return;
  }

  if (isNeeded) {
    browser.power.requestKeepAwake('system');
  } else {
    browser.power.releaseKeepAwake();
  }
};

const followTracks = async (): Promise<void> => {
  const moving = listTracks().filter(({
    run,
  }) => isMoving(run.state));
  const isNeeded = moving.length > 0;

  setAwake(moving.some(({
    run,
  }) => run.plan.isKeepingAwake));

  // ! Set again, the alarms would all start their 30 seconds over.
  if (isNeeded !== await isGuarded()) {
    await setGuards(isNeeded);
  }

  await setNextAlarm();
};

let following: Promise<void> = Promise.resolve();
let isWaiting = false;

// ! After each change of a timer. One at a time, and once for the changes made at the same moment.
export const keepUp = (): void => {
  if (isWaiting) {
    return;
  }

  isWaiting = true;
  following = following.then(() => {
    isWaiting = false;

    return followTracks();
  }).catch((e: unknown) => {
    logError('Keeping the background awake', e);
  });
};
