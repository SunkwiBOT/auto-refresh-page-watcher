import type { AlertType } from '$lib/alerts/alert.types';
import type { PlanType } from '$lib/plans/plan.types';

export enum RunPhase {
  COUNTING = 'counting',
  // ! On an error page, a captcha: waits for the user.
  HELD = 'held',
  LOADING = 'loading',
  OUTSIDE_HOURS = 'outside-hours',
  PAUSED = 'paused',
  // ! The user is using the page.
  RESTING = 'resting',
}

export enum HoldReason {
  // ! The page is there, and its script gets no answer: a long computation, or a message box of its own.
  BUSY = 'busy',
  CAPTCHA = 'captcha',
  ERROR_PAGE = 'error-page',
  // ! The refresh led to another site or another page, to sign in for example.
  MOVED = 'moved',
  UNREACHABLE = 'unreachable',
}

export type StillType = {
  leftMs: number;
  totalMs: number;
};

export type RunStateType = (StillType & {
  phase: RunPhase.HELD;
  reason: HoldReason;
  // ! The answer of the server, 503 for example.
  status: number | null;
}) | (StillType & {
  phase: RunPhase.OUTSIDE_HOURS;
}) | (StillType & {
  phase: RunPhase.PAUSED;
}) | (StillType & {
  phase: RunPhase.RESTING;
  resumesAt: number;
}) | {
  dueAt: number;
  phase: RunPhase.COUNTING;
  totalMs: number;
} | {
  phase: RunPhase.LOADING;
  startedAt: number;
};

export type RunType = {
  // ! `null` when the browser hides it: the page is only refreshed.
  address: string | null;
  isPrivate: boolean;
  plan: PlanType;
  reloads: number;
  state: RunStateType;
  tabId: number;
};

export enum StopReason {
  ACTIVITY = 'activity',
  ALERT = 'alert',
  LEFT_SITE = 'left-site',
  LIMIT = 'limit',
}

export type EndedRunType = {
  address: string | null;
  alert: AlertType | null;
  endedAt: number;
  // ! As it was then: the plan may have changed since.
  limit: number;
  reason: StopReason;
  reloads: number;
};
