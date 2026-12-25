import {
  type ConclusionType,
  type LookType,
  PageEvent,
  type PageEventType,
  type PageOrder,
  type PageOrderType,
  type SnapshotType,
} from '$lib/page/page.types';
import { createJudge } from '$lib/watch/judge';

import { hasCaptcha } from './find-captcha';
import { lookAtPage } from './read-page';

const LONGEST_DRAWING_MS = 10_000;
const LOOK_INTERVAL_MS = 250;
// ! A look at a large page takes the browser a while: at most one part in twenty of the time goes to it.
const LOOK_COST_RATIO = 20;
const SHOWING_ATTRIBUTES = [
  'class',
  'hidden',
  'open',
  'poster',
  'src',
  'srcset',
  'style',
];

const NOTHING: ConclusionType = {
  findings: [],
  snapshot: null,
};

export type WatcherType = {
  conclude: () => ConclusionType;
  freeze: () => void;
  stop: () => void;
};

const toKey = (snapshot: SnapshotType | null): string => JSON.stringify(snapshot);

const readLoadTime = (): number => {
  const [
    navigation,
  ] = performance.getEntriesByType('navigation');

  return navigation instanceof PerformanceNavigationTiming && navigation.loadEventEnd > 0
    ? navigation.loadEventEnd
    : performance.now();
};

type WatchOrderType = Extract<PageOrderType, {
  order: PageOrder.WATCH;
}>;

export const watchPage = ({
  isRedrawn,
  snapshot: former,
  watch,
}: WatchOrderType, send: (event: PageEventType) => void): WatcherType => {
  const {
    pathname,
  } = location;
  const drawnAt = (isRedrawn ? performance.now() : readLoadTime()) + LONGEST_DRAWING_MS;
  const judge = watch && createJudge(watch.mode, former);
  let isDirty = true;
  let isCaptchaTold = false;
  let look: LookType | null = null;
  let lookedAt = 0;
  let workCost = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // ! What the background has, to tell it only what is new.
  let sent: string | null = null;

  // ! The site has moved to another page by itself: what is there now is not to be compared, until the next order.
  const isElsewhere = (): boolean => location.pathname !== pathname;

  const consider = (isLast: boolean): ConclusionType => {
    if (!watch || !judge || isElsewhere()) {
      return NOTHING;
    }

    const now = performance.now();

    if (isDirty || !look) {
      isDirty = false;
      lookedAt = now;
      look = lookAtPage(watch);
    }

    const findings = judge.consider(look, {
      isDrawn: now >= drawnAt,
      isLast,
      now,
    });

    return {
      findings,
      snapshot: judge.readSnapshot(),
    };
  };

  const tell = ({
    findings,
    snapshot,
  }: ConclusionType): void => {
    const isNew = lookedAt >= drawnAt && toKey(snapshot) !== sent;

    for (const finding of findings) {
      if (snapshot) {
        send({
          event: PageEvent.FOUND,
          finding,
          snapshot,
        });
      }
    }

    // ! Kept while the page is still there: the user may leave or reload it at any moment.
    if (isNew) {
      sent = toKey(snapshot);
      send({
        event: PageEvent.SETTLED,
        snapshot,
      });
    }
  };

  // ! What has to be seen again then, before it is believed: a style sheet can show or hide a text without a trace.
  const findNextProof = (now: number): number | null => {
    if (isElsewhere()) {
      return null;
    }

    // ! By the time of the look: a timer may ring a little before its hour.
    if (lookedAt < drawnAt) {
      return Math.max(now, drawnAt);
    }

    const end = judge?.readDoubtEnd() ?? null;

    return end === null ? null : Math.max(now, end);
  };

  const plan = (): void => {
    clearTimeout(timer);

    const now = performance.now();

    if (isDirty) {
      const wait = lookedAt + Math.max(LOOK_INTERVAL_MS, workCost * LOOK_COST_RATIO) - now;

      timer = setTimeout(work, Math.max(0, wait));

      return;
    }

    const proof = findNextProof(now);

    if (proof !== null) {
      timer = setTimeout(() => {
        isDirty = true;
        work();
      }, proof - now);
    }
  };

  const work = (): void => {
    const startedAt = performance.now();

    if (!isCaptchaTold && hasCaptcha()) {
      isCaptchaTold = true;
      send({
        event: PageEvent.CAPTCHA,
      });
    }

    if (watch && !isElsewhere()) {
      tell(consider(false));
    }

    isDirty = false;
    lookedAt = startedAt;
    workCost = performance.now() - startedAt;
    plan();
  };

  const observer = new MutationObserver(() => {
    if (!isDirty) {
      isDirty = true;
      plan();
    }
  });

  observer.observe(document, {
    attributeFilter: SHOWING_ATTRIBUTES,
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  work();

  return {
    conclude: () => {
      isDirty = true;

      return consider(true);
    },
    freeze: () => {
      judge?.freeze();
    },
    stop: () => {
      clearTimeout(timer);
      observer.disconnect();
    },
  };
};
