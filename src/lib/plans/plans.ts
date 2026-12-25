import { storage } from 'wxt/utils/storage';

import {
  ActivityReaction,
  AlertReaction,
  ClickMoment,
  DurationMode,
  DurationUnit,
  type PlanType,
  WatchMode,
} from './plan.types';

export const DEFAULT_PLAN: PlanType = {
  activity: ActivityReaction.RESUME,
  click: {
    isOn: false,
    moment: ClickMoment.ALERT,
    target: null,
  },
  duration: {
    maximum: 30,
    minimum: 10,
    mode: DurationMode.FIXED,
    seconds: 30,
    unit: DurationUnit.SECOND,
  },
  isCacheSkipped: false,
  isHoldingOnTrouble: true,
  isKeepingAwake: false,
  limit: {
    count: 20,
    isOn: false,
  },
  schedule: {
    days: [
      0,
      1,
      2,
      3,
      4,
    ],
    from: '09:00',
    isOn: false,
    to: '18:00',
  },
  watch: {
    after: AlertReaction.STOP,
    area: null,
    hasSound: true,
    isBringingForward: false,
    isHighlighting: true,
    isOn: false,
    mode: WatchMode.APPEAR,
    words: [],
  },
};

export type SavedPlanType = {
  isAutoStarted: boolean;
  plan: PlanType;
  savedAt: number;
};

// ! By address, without its `#`. Nothing of a private window is written here.
export const plansItem = storage.defineItem<Partial<Record<string, SavedPlanType>>>('local:plans', {
  fallback: {},
});

// ! By tab and address, in memory: a private window, or a page whose address the browser hides.
export const memoryPlansItem = storage.defineItem<Partial<Record<string, PlanType>>>('session:plans', {
  fallback: {},
});
