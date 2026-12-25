export enum DurationMode {
  FIXED = 'fixed',
  RANDOM = 'random',
}

export enum DurationUnit {
  MINUTE = 'minute',
  SECOND = 'second',
}

export type DurationType = {
  // ! Both bounds are in `unit`.
  maximum: number;
  minimum: number;
  mode: DurationMode;
  seconds: number;
  unit: DurationUnit;
};

export enum WatchMode {
  APPEAR = 'appear',
  CHANGE = 'change',
  GONE = 'gone',
}

export enum AlertReaction {
  CONTINUE = 'continue',
  STOP = 'stop',
}

export enum PickPurpose {
  AREA = 'area',
  CLICK = 'click',
}

export type PickedElementType = {
  // ! Of the page where it was picked. On any other, the selector may lead to something else.
  address: string;
  // ! What the user recognizes it by: its text when it was picked, else its kind.
  label: string;
  selector: string;
};

export type WatchType = {
  after: AlertReaction;
  // ! `null` is the whole page.
  area: PickedElementType | null;
  hasSound: boolean;
  isBringingForward: boolean;
  isHighlighting: boolean;
  isOn: boolean;
  mode: WatchMode;
  words: string[];
};

export enum ClickMoment {
  ALERT = 'alert',
  RELOAD = 'reload',
}

export type ClickType = {
  isOn: boolean;
  moment: ClickMoment;
  target: PickedElementType | null;
};

export enum ActivityReaction {
  NONE = 'none',
  RESUME = 'resume',
  STOP = 'stop',
}

export type ScheduleType = {
  // ! 0 is Monday.
  days: number[];
  // ! `HH:MM`, on the computer's clock. An end before the start is the next day.
  from: string;
  isOn: boolean;
  to: string;
};

export type PlanType = {
  activity: ActivityReaction;
  click: ClickType;
  duration: DurationType;
  isCacheSkipped: boolean;
  isHoldingOnTrouble: boolean;
  isKeepingAwake: boolean;
  limit: {
    count: number;
    isOn: boolean;
  };
  schedule: ScheduleType;
  watch: WatchType;
};
