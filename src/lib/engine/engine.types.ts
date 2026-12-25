import type {
  DurationType,
  PickPurpose,
  PlanType,
} from '$lib/plans/plan.types';
import type { PendingRequestType } from '$lib/runs/pending-request.types';
import type { TabType } from '$lib/tab/tab.types';

export type WindowStartType = {
  count: number;
  duration: DurationType;
};

export type EngineType = {
  clearAlerts: () => Promise<void>;
  // ! Those that start by themselves stay: they have a list of their own.
  forgetPages: () => Promise<void>;
  // ! Said before each question of the browser, which may close the popup: the answer is followed without it.
  // `null` when nothing waits for this one, or a former request would take its answer.
  keepPendingRequest: (request: PendingRequestType | null) => Promise<void>;
  openShortcutSettings: () => Promise<void>;
  pause: (tabId: number) => Promise<void>;
  // ! The page asks for a click, and the choice goes in the plan of the tab.
  // The popup then opens again, if the browser lets it.
  pickElement: (tabId: number, purpose: PickPurpose) => Promise<void>;
  // ! What applies to the tab now: its timer's plan, the one saved for its address, or the default one.
  readPlan: (tabId: number) => Promise<PlanType>;
  // ! `null` when the user gave it no key.
  readShortcut: () => Promise<string | null>;
  // ! The tab shown in the window for `null`.
  readTab: (tabId: number | null) => Promise<TabType | null>;
  resume: (tabId: number) => Promise<void>;
  // ! Applies at once to a running timer, and is kept for the page it started on. Without a timer,
  // it is kept for `address`: the tab may show another page by now.
  savePlan: (tabId: number, plan: PlanType, address: string | null) => Promise<void>;
  setAutoStart: (address: string, isAutoStarted: boolean) => Promise<void>;
  start: (tabId: number) => Promise<void>;
  // ! Every web page of the window, each with its own settings but this duration: the last one used for `null`.
  startWindow: (windowId: number, duration: DurationType | null) => Promise<WindowStartType>;
  stop: (tabId: number) => Promise<void>;
  // ! From a normal window, the timers of the private ones go on.
  stopAll: (isPrivate: boolean) => Promise<void>;
};
