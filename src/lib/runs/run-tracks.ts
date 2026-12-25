import { storage } from 'wxt/utils/storage';

import { logError } from '$lib/log.utils';
import type { SnapshotType } from '$lib/page/page.types';

import type { EndedRunType, RunType } from './run.types';
import { isMoving } from './run-state.utils';
import { endedRunsItem, runsItem } from './runs';

export type TraceType = {
  // ! The document the last count started on, `null` when no script reaches the page.
  documentStart: number | null;
  // ! Since when the page has not answered, `null` while it does.
  failingSince: number | null;
  // ! Whether the page tells its redirections from the addresses the user opens.
  hasNavigationEvents: boolean;
  id: string;
  // ! As the user or another extension had it.
  isDiscardable: boolean;
  // ! The timer pressed the chosen element on this page, as after each refresh.
  isPressed: boolean;
  // ! The timer asked for a new page, and none came yet.
  isRefreshPending: boolean;
  // ! When the page last began to give way to another one, without the timer.
  leftAt: number;
  loadedAt: number;
  // ! How many times the browser said that the page of the last refresh is loading.
  loadingSigns: number;
  // ! When the site last sent the page away by itself.
  sentAwayAt: number;
  // ! What was already there when the timer started, and is no trouble.
  start: {
    hasCaptcha: boolean;
    status: number;
  } | null;
  startAddress: string | null;
  // ! What this page has already alerted about.
  told: string[];
  // ! The last press or key in the page.
  usedAt: number;
  // ! Since when a refresh waits for the page the user is opening.
  waitingSince: number | null;
};

export type TrackType = {
  run: RunType;
  snapshot: SnapshotType | null;
  trace: TraceType;
};

const snapshotItemOf = (tabId: number) => storage.defineItem<SnapshotType>(`session:snapshot:${String(tabId)}`);

const traceItemOf = (tabId: number) => storage.defineItem<TraceType>(`session:trace:${String(tabId)}`);

type StillRunType = Pick<TraceType, 'isDiscardable' | 'start'> & {
  run: RunType;
};

type StillRunsType = Partial<Record<string, StillRunType>>;

// ! An update of the extension empties its memory, and comes as soon as no timer moves.
const stillRunsItem = storage.defineItem<StillRunsType>('local:still-runs', {
  fallback: {},
});

export const createTrace = (startAddress: string | null): TraceType => ({
  documentStart: null,
  failingSince: null,
  hasNavigationEvents: false,
  id: crypto.randomUUID(),
  isDiscardable: true,
  isPressed: false,
  isRefreshPending: false,
  leftAt: 0,
  loadedAt: Date.now(),
  loadingSigns: 0,
  sentAwayAt: 0,
  start: null,
  startAddress,
  told: [],
  usedAt: 0,
  waitingSince: null,
});

// ! Changed here first, at once: whatever happens at the same time in two tabs, none writes over the other.
const tracks = new Map<number, TrackType>();
const ended = new Map<number, EndedRunType>();
let formerStillRuns: StillRunsType = {};
let writtenStillRuns = '';

const readStored = async (): Promise<void> => {
  const [
    runs,
    endedRuns,
    stillRuns,
  ] = await Promise.all([
    runsItem.getValue(),
    endedRunsItem.getValue(),
    stillRunsItem.getValue(),
  ]);

  formerStillRuns = stillRuns;
  writtenStillRuns = JSON.stringify(stillRuns);

  await Promise.all(Object.values(runs).map(async (run) => {
    if (run) {
      const [
        snapshot,
        trace,
      ] = await Promise.all([
        snapshotItemOf(run.tabId).getValue(),
        traceItemOf(run.tabId).getValue(),
      ]);

      tracks.set(run.tabId, {
        run,
        snapshot,
        trace: trace ?? createTrace(run.address),
      });
    }
  }));

  for (const [
    tabId,
    endedRun,
  ] of Object.entries(endedRuns)) {
    if (endedRun) {
      ended.set(Number(tabId), endedRun);
    }
  }
};

let opening: Promise<void> | null = null;

// ! Awaited by every event: the browser may have just started this script again.
export const openTracks = (): Promise<void> => {
  opening ??= readStored();

  return opening;
};

let writing: Promise<void> = Promise.resolve();

// ! One write after the other, each with what is true when its turn comes.
const write = (action: () => Promise<void>): Promise<void> => {
  writing = writing.then(action).catch((e: unknown) => {
    logError('Keeping the timers', e);
  });

  return writing;
};

const listStillRuns = (): StillRunsType => Object.fromEntries([
  ...tracks,
].filter(([
  ,
  {
    run,
  },
]) => !run.isPrivate && !isMoving(run.state)).map(([
  tabId,
  {
    run,
    trace: {
      isDiscardable,
      start,
    },
  },
]) => [
  tabId,
  {
    isDiscardable,
    run,
    start,
  },
]));

const writeStillRuns = async (): Promise<void> => {
  const runs = listStillRuns();
  const written = JSON.stringify(runs);

  if (written !== writtenStillRuns) {
    writtenStillRuns = written;
    await stillRunsItem.setValue(runs);
  }
};

const writeRuns = (): Promise<void> => write(async () => {
  await runsItem.setValue(Object.fromEntries([
    ...tracks,
  ].map(([
    tabId,
    {
      run,
    },
  ]) => [
    tabId,
    run,
  ])));
  await writeStillRuns();
});

const writeEnded = (): Promise<void> => write(() => endedRunsItem.setValue(Object.fromEntries(ended)));

const writeSnapshot = (tabId: number): Promise<void> => write(async () => {
  const snapshot = tracks.get(tabId)?.snapshot;

  await (snapshot ? snapshotItemOf(tabId).setValue(snapshot) : snapshotItemOf(tabId).removeValue());
});

const writeTrace = (tabId: number): Promise<void> => write(async () => {
  const track = tracks.get(tabId);

  await (track ? traceItemOf(tabId).setValue(track.trace) : traceItemOf(tabId).removeValue());
});

export const readTrack = (tabId: number): TrackType | null => tracks.get(tabId) ?? null;

export const listTracks = (): TrackType[] => [
  ...tracks.values(),
];

export const putTrack = (track: TrackType): void => {
  const {
    tabId,
  } = track.run;

  tracks.set(tabId, track);
  void writeRuns();
  void writeTrace(tabId);
  void writeSnapshot(tabId);
};

export const patchRun = (tabId: number, change: Partial<RunType>): void => {
  const track = tracks.get(tabId);

  if (track) {
    track.run = {
      ...track.run,
      ...change,
    };
    void writeRuns();
  }
};

export const patchTrace = (tabId: number, change: Partial<TraceType>): void => {
  const track = tracks.get(tabId);

  if (track) {
    track.trace = {
      ...track.trace,
      ...change,
    };
    void writeTrace(tabId);
  }
};

export const putSnapshot = (tabId: number, snapshot: SnapshotType | null): void => {
  const track = tracks.get(tabId);

  if (track && track.snapshot !== snapshot) {
    track.snapshot = snapshot;
    void writeSnapshot(tabId);
  }
};

export const dropTrack = (tabId: number): void => {
  if (tracks.delete(tabId)) {
    void writeRuns();
    void writeTrace(tabId);
    void writeSnapshot(tabId);
  }
};

export const putEnded = (tabId: number, endedRun: EndedRunType | null): void => {
  if (endedRun) {
    ended.set(tabId, endedRun);
    void writeEnded();
  } else if (ended.delete(tabId)) {
    void writeEnded();
  }
};

// ! The browser gives a tab another number when it puts a page prepared in advance in its place.
export const renumberTrack = (former: number, next: number): void => {
  const track = tracks.get(former);
  const endedRun = ended.get(former);

  if (track) {
    dropTrack(former);
    putTrack({
      ...track,
      run: {
        ...track.run,
        tabId: next,
      },
    });
  }

  if (endedRun) {
    putEnded(former, null);
    putEnded(next, endedRun);
  }
};

export const takeStillRuns = (): StillRunType[] => {
  const runs = Object.values(formerStillRuns).filter((run) => run !== undefined);

  formerStillRuns = {};

  return runs;
};

export const forgetStillRuns = (): Promise<void> => {
  formerStillRuns = {};

  return write(writeStillRuns);
};

// ! Before an answer to the interface, which reads the storage itself.
export const settleTracks = (): Promise<void> => writing;
