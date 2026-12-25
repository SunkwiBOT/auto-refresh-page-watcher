import { browser } from 'wxt/browser';

import {
  PageEvent,
  type PageEventType,
  PageOrder,
  type PageOrderType,
  type PageReportType,
  type PageViewType,
} from '$lib/page/page.types';
import {
  LIFELINE,
  listenToPageOrders,
  sendPageEvent,
} from '$lib/page/page-messages';
import { isMoving } from '$lib/runs/run-state.utils';

import { clickWhenReady } from './click-element';
import { createCountdown } from './countdown';
import { hasCaptcha } from './find-captcha';
import { clearHighlight, highlightWords } from './highlight';
import { findOwnHost, removeFormerLayers } from './own-layer';
import { type PickerType, startPicker } from './picker';
import { listenToUse, type UseListenerType } from './use-of-page';
import { type WatcherType, watchPage } from './watcher';

// ! Refused at once, it would be opened again without end.
const SHORTEST_LIFELINE_MS = 1000;

const HAS_NAVIGATION_EVENTS = 'navigation' in globalThis;

const describePage = (isAtRest: boolean, isLeaving: boolean): PageReportType => {
  const [
    navigation,
  ] = performance.getEntriesByType('navigation');

  const isLoaded = document.readyState === 'complete';

  return {
    documentStart: performance.timeOrigin,
    hasCaptcha: hasCaptcha(),
    hasNavigationEvents: HAS_NAVIGATION_EVENTS,
    isAtRest,
    // ! For Firefox, a tab does not load for a frame.
    isLeaving: import.meta.env.FIREFOX ? isLoaded : isLeaving,
    isLoaded,
    status: navigation instanceof PerformanceNavigationTiming ? navigation.responseStatus : 0,
  };
};

// ! After an update or a removal of the extension, this script stays in the page, cut from everything.
const isCutOff = (): boolean => (browser.runtime as Partial<typeof browser.runtime> | undefined)?.id === undefined;

export const startPageAgent = (): void => {
  // ! Kept aside by the browser since the last order to watch: a countdown drawn again does not end it.
  let isAtRest = false;
  // ! Until its timer ends. From the start: the site may send the page away before its countdown is drawn.
  let isFollowed = true;
  let isLeaving = false;
  let lifeline: ReturnType<typeof browser.runtime.connect> | null = null;
  let picker: PickerType | null = null;
  let use: UseListenerType | null = null;
  let watcher: WatcherType | null = null;

  const send = (event: PageEventType): void => {
    if (isCutOff()) {
      leave();

      return;
    }

    // ! The background answers nothing: when it is gone for good, there is nobody left to tell.
    sendPageEvent(event).catch(() => undefined);
  };

  const countdown = createCountdown(send);

  const holdLifeline = (isNeeded: boolean): void => {
    if (!isNeeded) {
      lifeline?.disconnect();
      lifeline = null;
    } else if (!lifeline) {
      const opened = browser.runtime.connect({
        name: LIFELINE,
      });
      const openedAt = performance.now();

      opened.onDisconnect.addListener(() => {
        lifeline = null;

        if (isCutOff()) {
          leave();
        } else if (performance.now() - openedAt > SHORTEST_LIFELINE_MS) {
          holdLifeline(true);
        }
      });
      lifeline = opened;
    }
  };

  function leave(): void {
    isFollowed = false;
    countdown.remove();
    use?.stop();
    use = null;
    watcher?.stop();
    watcher = null;

    if (!isCutOff()) {
      holdLifeline(false);
    }
  }

  const show = (view: PageViewType): void => {
    isFollowed = true;
    countdown.show(view);
    // ! Told whatever the plan says: it also tells the user who leaves from the site that sends elsewhere.
    use ??= listenToUse({
      isPicking: () => picker !== null,
      onPress: () => {
        watcher?.freeze();
      },
      onUse: () => {
        send({
          event: PageEvent.USED,
        });
      },
      ownHost: findOwnHost,
    });
    holdLifeline(isMoving(view.state));
  };

  const pick = (order: Extract<PageOrderType, {
    order: PageOrder.PICK;
  }>): boolean => {
    picker?.stop();
    picker = startPicker({
      ...order,
      onEnd: (element) => {
        if (element) {
          picker?.finish();
        }

        picker = null;
        send({
          element,
          event: PageEvent.PICKED,
        });
      },
    });

    return picker !== null;
  };

  const obey = (order: PageOrderType): unknown => {
    switch (order.order) {
      case PageOrder.CONCLUDE:
        return watcher?.conclude() ?? {
          findings: [],
          snapshot: null,
        };

      case PageOrder.DESCRIBE:
        return describePage(isAtRest, isLeaving);

      case PageOrder.LEAVE:
        leave();

        return undefined;

      case PageOrder.PICK:
        return pick(order);

      case PageOrder.REACT:
        if (order.click) {
          clickWhenReady(order.click, () => {
            send({
              event: PageEvent.PRESSED,
            });
          });
        }

        return order.highlight && highlightWords(order.highlight.area, order.highlight.words);

      case PageOrder.SHOW:
        show(order.view);

        return undefined;

      case PageOrder.WATCH:
        watcher?.stop();
        clearHighlight();
        isAtRest = false;
        watcher = watchPage(order, send);

        return undefined;
    }
  };

  removeFormerLayers();
  listenToPageOrders(obey);

  // ! Of an address the user opens, the browser says nothing here.
  if (HAS_NAVIGATION_EVENTS) {
    navigation.addEventListener('navigate', ({
      destination,
      userInitiated,
    }) => {
      if (!userInitiated && !destination.sameDocument && isFollowed) {
        send({
          event: PageEvent.SENT_AWAY,
        });
      }
    });
  }

  // ! Not in Firefox: it may no longer keep aside a page that listens to it.
  if (!import.meta.env.FIREFOX) {
    addEventListener('beforeunload', () => {
      isLeaving = true;
    });
  }

  // ! The browser may keep the page aside and show it again later, when its timer is long gone.
  addEventListener('pagehide', () => {
    if (picker) {
      picker.stop();
      picker = null;
      send({
        element: null,
        event: PageEvent.PICKED,
      });
    }

    leave();
    isAtRest = true;
    isLeaving = false;
  });
};
