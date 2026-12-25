import type { BackgroundTextKeyType } from '$i18n/background-texts';
import type {
  PickedElementType,
  PickPurpose,
  WatchType,
} from '$lib/plans/plan.types';
import type { RunStateType } from '$lib/runs/run.types';

// ! `text` keeps its case; `mark` stands for the rest: the images, the end of a long page.
export type ContentType = {
  mark: string;
  text: string;
};

// ! What was read at one moment. Only « the page changes » needs the content.
export type LookType = {
  content: ContentType | null;
  words: string[];
};

// ! What the former loads leave to compare the next one with.
export type SnapshotType = {
  // ! The last page ended on another content, too early to be sure that it was drawn.
  isDoubtful: boolean;
  // ! The words the page has.
  known: string[];
  // ! Of those, the ones the last page ended without, too early to be sure that it was drawn.
  missing: string[];
  reference: ContentType | null;
};

export enum FindingKind {
  APPEARED = 'appeared',
  CHANGED = 'changed',
  GONE = 'gone',
}

export type FindingType = {
  after: string | null;
  before: string | null;
  kind: FindingKind.CHANGED;
} | {
  kind: FindingKind.APPEARED | FindingKind.GONE;
  word: string;
};

export type PageReportType = {
  // ! Tells one document from the next at the same address.
  documentStart: number;
  hasCaptcha: boolean;
  // ! Whether the page tells its redirections from the addresses the user opens.
  hasNavigationEvents: boolean;
  // ! Kept aside by the browser and shown again: nothing of the extension runs in it any more.
  isAtRest: boolean;
  // ! What the tab is loading, if anything, is another page: neither this one nor its frames.
  isLeaving: boolean;
  isLoaded: boolean;
  // ! 0 when the browser does not say.
  status: number;
};

// ! From the nearest corner: it stays in sight when the window changes size.
export type PillPositionType = {
  isAtBottom: boolean;
  isAtRight: boolean;
  x: number;
  y: number;
};

export type PageTextsType = Record<Extract<BackgroundTextKeyType, `page.${string}`>, string>;

// ! The background knows the page, and adds it.
export type ChosenElementType = Omit<PickedElementType, 'address'>;

export enum CountdownShape {
  BAR = 'bar',
  PILL = 'pill',
}

export type PageViewType = {
  isDark: boolean | null;
  position: PillPositionType | null;
  shape: CountdownShape | null;
  state: RunStateType;
  texts: PageTextsType;
};

export enum PageOrder {
  CONCLUDE = 'conclude',
  DESCRIBE = 'describe',
  LEAVE = 'leave',
  PICK = 'pick',
  REACT = 'react',
  SHOW = 'show',
  WATCH = 'watch',
}

export type PageOrderType = {
  click: PickedElementType | null;
  highlight: Pick<WatchType, 'area' | 'words'> | null;
  order: PageOrder.REACT;
} | {
  order: PageOrder.CONCLUDE | PageOrder.DESCRIBE | PageOrder.LEAVE;
} | {
  isDark: boolean | null;
  order: PageOrder.PICK;
  purpose: PickPurpose;
  texts: PageTextsType;
} | {
  order: PageOrder.SHOW;
  view: PageViewType;
} | {
  // ! The site has just drawn another page in the same document: its load says nothing any more.
  isRedrawn: boolean;
  order: PageOrder.WATCH;
  snapshot: SnapshotType | null;
  // ! `null` when nothing is watched: only a captcha that comes late matters.
  watch: WatchType | null;
};

export type ConclusionType = {
  findings: FindingType[];
  // ! `null` when there is nothing new to keep.
  snapshot: SnapshotType | null;
};

export enum PageEvent {
  CAPTCHA = 'captcha',
  FOUND = 'found',
  MOVED = 'moved',
  PAUSE = 'pause',
  PICKED = 'picked',
  PRESSED = 'pressed',
  RESUME = 'resume',
  SENT_AWAY = 'sent-away',
  SETTLED = 'settled',
  STOP = 'stop',
  USED = 'used',
}

export type PageEventType = {
  // ! `null` when the user gave up.
  element: ChosenElementType | null;
  event: PageEvent.PICKED;
} | {
  event:
    PageEvent.CAPTCHA |
    PageEvent.PAUSE |
    PageEvent.PRESSED |
    PageEvent.RESUME |
    PageEvent.SENT_AWAY |
    PageEvent.STOP |
    PageEvent.USED;
} | {
  event: PageEvent.FOUND;
  finding: FindingType;
  snapshot: SnapshotType;
} | {
  event: PageEvent.MOVED;
  position: PillPositionType;
} | {
  event: PageEvent.SETTLED;
  snapshot: SnapshotType | null;
};
