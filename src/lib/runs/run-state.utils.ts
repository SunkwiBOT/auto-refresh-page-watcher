import type { PlanType } from '$lib/plans/plan.types';
import {
  findClosing,
  findNextOpening,
  isInHours,
} from '$lib/schedule/schedule.utils';
import { findNextShortTime } from '$lib/time.utils';

import {
  RunPhase,
  type RunStateType,
  type RunType,
  type StillType,
} from './run.types';

export const REST_MS = 30_000;
// ! Some pages never finish loading.
export const LONGEST_LOAD_MS = 30_000;
// ! The clock or the time zone may change during the wait.
const LONGEST_SLEEP_MS = 15 * 60_000;

// ! A page being loaded has its whole next count left.
export const readStill = (state: RunStateType, totalMs: number, now: number): StillType => {
  switch (state.phase) {
    case RunPhase.COUNTING:
      return {
        leftMs: Math.max(0, state.dueAt - now),
        totalMs: state.totalMs,
      };

    case RunPhase.LOADING:
      return {
        leftMs: totalMs,
        totalMs,
      };

    case RunPhase.HELD:
    case RunPhase.OUTSIDE_HOURS:
    case RunPhase.PAUSED:
    case RunPhase.RESTING:
      return {
        leftMs: state.leftMs,
        totalMs: state.totalMs,
      };
  }
};

export const toCount = ({
  leftMs,
  totalMs,
}: StillType, {
  schedule,
}: PlanType, now: number): RunStateType => isInHours(schedule, new Date(now))
  ? {
      dueAt: now + leftMs,
      phase: RunPhase.COUNTING,
      totalMs,
    }
  : {
      leftMs,
      phase: RunPhase.OUTSIDE_HOURS,
      totalMs,
    };

export enum RunStep {
  ENTER = 'enter',
  GIVE_UP_LOADING = 'give-up-loading',
  REFRESH = 'refresh',
}

type RunStepType = {
  state: RunStateType;
  step: RunStep.ENTER;
} | {
  step: RunStep.GIVE_UP_LOADING | RunStep.REFRESH;
};

// ! More time left than a whole count: the clock was set back in the meantime.
const catchUpClock = (state: RunStateType, now: number): RunStateType | null => {
  switch (state.phase) {
    case RunPhase.COUNTING:
      return state.dueAt - now > state.totalMs
        ? {
            ...state,
            dueAt: now + state.totalMs,
          }
        : null;

    case RunPhase.LOADING:
      return state.startedAt > now
        ? {
            ...state,
            startedAt: now,
          }
        : null;

    case RunPhase.RESTING:
      return state.resumesAt - now > REST_MS
        ? {
            ...state,
            resumesAt: now + REST_MS,
          }
        : null;

    case RunPhase.HELD:
    case RunPhase.OUTSIDE_HOURS:
    case RunPhase.PAUSED:
      return null;
  }
};

// ! What the clock alone asks for now, `null` for nothing.
export const findStep = ({
  plan,
  state,
}: Pick<RunType, 'plan' | 'state'>, now: number): RunStepType | null => {
  const isOpen = isInHours(plan.schedule, new Date(now));

  const enter = (next: RunStateType): RunStepType => ({
    state: next,
    step: RunStep.ENTER,
  });

  const caughtUp = catchUpClock(state, now);

  if (caughtUp) {
    return enter(caughtUp);
  }

  switch (state.phase) {
    case RunPhase.COUNTING:
      if (!isOpen) {
        return enter(toCount(readStill(state, state.totalMs, now), plan, now));
      }

      return now >= state.dueAt
        ? {
            step: RunStep.REFRESH,
          }
        : null;

    case RunPhase.LOADING:
      return now >= state.startedAt + LONGEST_LOAD_MS
        ? {
            step: RunStep.GIVE_UP_LOADING,
          }
        : null;

    case RunPhase.OUTSIDE_HOURS:
      return isOpen ? enter(toCount(state, plan, now)) : null;

    case RunPhase.RESTING:
      return now >= state.resumesAt ? enter(toCount(state, plan, now)) : null;

    case RunPhase.HELD:
    case RunPhase.PAUSED:
      return null;
  }
};

// ! When `findStep` has something new, `null` for never.
export const findNextStepTime = ({
  plan,
  state,
}: Pick<RunType, 'plan' | 'state'>, now: number): number | null => {
  if (findStep({
    plan,
    state,
  }, now)) {
    return now;
  }

  const date = new Date(now);

  switch (state.phase) {
    case RunPhase.COUNTING:
      return Math.min(state.dueAt, findClosing(plan.schedule, date)?.getTime() ?? Infinity);

    case RunPhase.LOADING:
      return state.startedAt + LONGEST_LOAD_MS;

    case RunPhase.OUTSIDE_HOURS: {
      const opening = findNextOpening(plan.schedule, date)?.getTime();

      return opening === undefined ? null : Math.min(opening, now + LONGEST_SLEEP_MS);
    }

    case RunPhase.RESTING:
      return state.resumesAt;

    case RunPhase.HELD:
    case RunPhase.PAUSED:
      return null;
  }
};

// ! The same, or when the number on the icon changes.
export const findNextMoment = (run: Pick<RunType, 'plan' | 'state'>, now: number): number | null => {
  const time = findNextStepTime(run, now);

  return time !== null && run.state.phase === RunPhase.COUNTING
    ? Math.min(time, findNextShortTime(run.state.dueAt, now))
    : time;
};

// ! Those that need the background awake.
export const isMoving = ({
  phase,
}: RunStateType): boolean => phase === RunPhase.COUNTING || phase === RunPhase.LOADING || phase === RunPhase.RESTING;

const RESUMABLE: ReadonlySet<RunPhase> = new Set([
  RunPhase.HELD,
  RunPhase.PAUSED,
  RunPhase.RESTING,
]);

export const canResume = ({
  phase,
}: RunStateType): boolean => RESUMABLE.has(phase);

// ! What a private window opens does not show in a normal one.
export const isShownIn = (run: Pick<RunType, 'isPrivate'>, isWindowPrivate: boolean): boolean =>
  isWindowPrivate || !run.isPrivate;
