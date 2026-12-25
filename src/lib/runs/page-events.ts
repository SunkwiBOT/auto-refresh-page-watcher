import {
  PageEvent,
  type PageEventType,
  type SnapshotType,
} from '$lib/page/page.types';
import { keepPillPosition, watchOnPage } from '$lib/page/page-link';
import { ActivityReaction } from '$lib/plans/plan.types';

import { readPosition, readSnapshot } from './page-input.utils';
import { finishPick } from './picks';
import {
  HoldReason,
  RunPhase,
  StopReason,
} from './run.types';
import {
  alertAbout,
  endRun,
  enter,
  holdRun,
  isAtLimit,
} from './run-engine';
import {
  pause,
  resume,
  stop,
} from './run-orders';
import { readStill, REST_MS } from './run-state.utils';
import {
  openTracks,
  patchTrace,
  putSnapshot,
  readTrack,
} from './run-tracks';

const noteUse = async (tabId: number): Promise<void> => {
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const {
    plan: {
      activity,
    },
    state,
  } = track.run;
  const now = Date.now();

  patchTrace(tabId, {
    usedAt: now,
  });

  if (state.phase !== RunPhase.COUNTING && state.phase !== RunPhase.RESTING) {
    return;
  }

  if (activity === ActivityReaction.STOP) {
    await endRun(tabId, StopReason.ACTIVITY);
  } else if (activity === ActivityReaction.RESUME) {
    enter(tabId, {
      ...readStill(state, state.totalMs, now),
      phase: RunPhase.RESTING,
      resumesAt: now + REST_MS,
    });
  }
};

const holdOnCaptcha = async (tabId: number): Promise<void> => {
  const track = readTrack(tabId);

  if (!track || track.trace.start?.hasCaptcha !== false || !track.run.plan.isHoldingOnTrouble) {
    return;
  }

  const {
    phase,
  } = track.run.state;

  if (phase === RunPhase.COUNTING || phase === RunPhase.LOADING || phase === RunPhase.RESTING) {
    // ! What the question covers or replaces is no change of the page.
    await watchOnPage(tabId, {
      isRedrawn: false,
      snapshot: null,
      watch: null,
    });
    await holdRun(tabId, HoldReason.CAPTCHA);
  }
};

const keepSnapshot = (tabId: number, snapshot: SnapshotType | null): void => {
  const track = readTrack(tabId);

  if (track && snapshot) {
    putSnapshot(tabId, readSnapshot(snapshot, track.run.plan.watch));
  }
};

export const handlePageEvent = async (tabId: number, event: PageEventType): Promise<void> => {
  await openTracks();

  switch (event.event) {
    case PageEvent.CAPTCHA:
      await holdOnCaptcha(tabId);
      break;

    case PageEvent.FOUND:
      // ! First: the page may be left before the alert is over, and would alert again.
      keepSnapshot(tabId, event.snapshot);
      await alertAbout(tabId, event.finding);
      break;

    case PageEvent.MOVED: {
      const position = readPosition(event.position);

      if (position) {
        await keepPillPosition(position, readTrack(tabId)?.run.isPrivate ?? true);
      }

      break;
    }

    case PageEvent.PAUSE:
      await pause(tabId);
      break;

    case PageEvent.PICKED:
      await finishPick(tabId, event.element);
      break;

    case PageEvent.PRESSED:
      // ! Like a press of the user: the page it opens is not one the site has sent to.
      patchTrace(tabId, {
        usedAt: Date.now(),
      });
      break;

    case PageEvent.RESUME:
      await resume(tabId);
      break;

    case PageEvent.SENT_AWAY:
      patchTrace(tabId, {
        sentAwayAt: Date.now(),
      });
      break;

    case PageEvent.SETTLED: {
      keepSnapshot(tabId, event.snapshot);

      const track = readTrack(tabId);

      // ! The last page has now been looked at.
      if (track?.run.state.phase === RunPhase.LOADING && !track.trace.isRefreshPending && isAtLimit(track.run)) {
        await endRun(tabId, StopReason.LIMIT);
      }

      break;
    }

    case PageEvent.STOP:
      await stop(tabId);
      break;

    case PageEvent.USED:
      await noteUse(tabId);
      break;
  }
};
