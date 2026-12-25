import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

import { readBackgroundTexts } from '$i18n/background-texts';
import { EngineError, EngineFailure } from '$lib/engine/engine-error';
import type { PickPurpose } from '$lib/plans/plan.types';
import { answerWithin } from '$lib/promise.utils';
import { readTrack } from '$lib/runs/run-tracks';
import {
  CountdownSetting,
  settingsItem,
  ThemeSetting,
} from '$lib/settings/settings';

import {
  type ConclusionType,
  CountdownShape,
  PageOrder,
  type PageOrderType,
  type PageReportType,
  type PageTextsType,
  type PillPositionType,
} from './page.types';
import { sendPageOrder } from './page-messages';

const ANSWER_TIMEOUT_MS = 3000;
const AGENT_FILE = '/page-agent.js';
const HIGHLIGHT_NAME = /^h\d{1,40}$/u;

const PAGE_TEXTS = {
  'page.held': true,
  'page.kind.area': true,
  'page.kind.button': true,
  'page.kind.field': true,
  'page.kind.image': true,
  'page.kind.link': true,
  'page.label': true,
  'page.loading': true,
  'page.outsideHours': true,
  'page.pause': true,
  'page.paused': true,
  'page.pick.area': true,
  'page.pick.cancel': true,
  'page.pick.click': true,
  'page.pick.done': true,
  'page.resume': true,
  'page.resumesIn': true,
  'page.stop': true,
} as const satisfies Record<keyof PageTextsType, true>;

export enum PageSilence {
  // ! Its script gets no answer: a long computation, or a message box of its own.
  BUSY = 'busy',
  // ! No script can run there.
  CLOSED = 'closed',
}

const answerOrSilence = async <Answer>(answer: Promise<Answer>): Promise<Answer | PageSilence> => {
  try {
    return await answerWithin(ANSWER_TIMEOUT_MS, answer) ?? PageSilence.BUSY;
  } catch (e: unknown) {
    if (e instanceof Error) {
      return PageSilence.CLOSED;
    }

    throw e;
  }
};

const isSilence = (answer: unknown): answer is PageSilence => answer === PageSilence.BUSY ||
  answer === PageSilence.CLOSED;

const ask = async <Answer>(tabId: number, order: PageOrderType): Promise<Answer | null> => {
  const answer = await answerOrSilence(sendPageOrder<Answer>(tabId, order));

  return isSilence(answer) ? null : answer;
};

const describePage = (tabId: number): Promise<PageReportType | PageSilence> =>
  answerOrSilence(sendPageOrder<PageReportType>(tabId, {
    order: PageOrder.DESCRIBE,
  }));

const injectAgent = (tabId: number): Promise<PageSilence | unknown[]> =>
  answerOrSilence(browser.scripting.executeScript({
    files: [
      AGENT_FILE,
    ],
    // ! Otherwise the browser waits for a page that may never finish loading.
    injectImmediately: true,
    target: {
      tabId,
    },
  }));

export const reachPage = async (tabId: number): Promise<PageReportType | PageSilence> => {
  const answer = await describePage(tabId);

  // ! Closed: the script may just not be there yet.
  if (answer !== PageSilence.CLOSED) {
    return answer;
  }

  const injected = await injectAgent(tabId);

  return isSilence(injected) ? injected : describePage(tabId);
};

const readTexts = async (): Promise<PageTextsType> => {
  const read = await readBackgroundTexts();

  return Object.fromEntries(Object.keys(PAGE_TEXTS).map((key) => [
    key,
    read(key as keyof PageTextsType),
  ])) as PageTextsType;
};

const DARKNESS: Readonly<Record<ThemeSetting, boolean | null>> = {
  [ThemeSetting.DARK]: true,
  [ThemeSetting.LIGHT]: false,
  [ThemeSetting.SYSTEM]: null,
};

const SHAPES: Readonly<Record<CountdownSetting, CountdownShape | null>> = {
  [CountdownSetting.BAR]: CountdownShape.BAR,
  [CountdownSetting.NONE]: null,
  [CountdownSetting.PILL]: CountdownShape.PILL,
};

const positionItem = storage.defineItem<PillPositionType | null>('local:pill-position', {
  fallback: null,
});

const privatePositionItem = storage.defineItem<PillPositionType | null>('session:pill-position', {
  fallback: null,
});

export const keepPillPosition = (position: PillPositionType, isPrivate: boolean): Promise<void> =>
  (isPrivate ? privatePositionItem : positionItem).setValue(position);

export const showRun = async (tabId: number): Promise<void> => {
  const [
    {
      countdown,
      theme,
    },
    position,
    privatePosition,
    texts,
  ] = await Promise.all([
    settingsItem.getValue(),
    positionItem.getValue(),
    privatePositionItem.getValue(),
    readTexts(),
  ]);
  // ! Read last: another state may have come in the meantime.
  const track = readTrack(tabId);

  if (!track) {
    return;
  }

  const {
    isPrivate,
    state,
  } = track.run;

  await ask(tabId, {
    order: PageOrder.SHOW,
    view: {
      isDark: DARKNESS[theme],
      position: (isPrivate ? privatePosition : null) ?? position,
      shape: SHAPES[countdown],
      state,
      texts,
    },
  });
};

type OrderOfType<Order extends PageOrder> = Omit<Extract<PageOrderType, {
  order: Order;
}>, 'order'>;

export const watchOnPage = async (tabId: number, order: OrderOfType<PageOrder.WATCH>): Promise<void> => {
  await ask(tabId, {
    ...order,
    order: PageOrder.WATCH,
  });
};

export const concludeOnPage = (tabId: number): Promise<ConclusionType | null> => ask<ConclusionType>(tabId, {
  order: PageOrder.CONCLUDE,
});

export const leavePage = async (tabId: number): Promise<void> => {
  await ask(tabId, {
    order: PageOrder.LEAVE,
  });
};

export const reactOnPage = async (tabId: number, order: OrderOfType<PageOrder.REACT>): Promise<void> => {
  const highlightName = await ask<string | null>(tabId, {
    ...order,
    order: PageOrder.REACT,
  });

  if (typeof highlightName === 'string' && HIGHLIGHT_NAME.test(highlightName)) {
    // ! The page may be gone by now.
    await answerOrSilence(browser.scripting.insertCSS({
      css: `::highlight(${highlightName}) { background-color: #ffd34d; color: #22252b; }`,
      target: {
        tabId,
      },
    }));
  }
};

export const pickOnPage = async (tabId: number, purpose: PickPurpose): Promise<void> => {
  if (await reachPage(tabId) === PageSilence.CLOSED) {
    throw new EngineError(EngineFailure.NO_ACCESS);
  }

  const {
    theme,
  } = await settingsItem.getValue();

  const isAsked = await ask<boolean>(tabId, {
    isDark: DARKNESS[theme],
    order: PageOrder.PICK,
    purpose,
    texts: await readTexts(),
  });

  // ! Paused for a choice nobody can make, the timer would never go on.
  if (isAsked !== true) {
    throw new EngineError(EngineFailure.RESTRICTED);
  }
};
