import { type Browser, browser } from 'wxt/browser';

import type { PageEventType, PageOrderType } from './page.types';

const PAGE_EVENT = 'page-event';
const PAGE_ORDER = 'page-order';

// ! Open while a count runs: the browser closes it as it puts the background to sleep, and opening it again wakes it.
export const LIFELINE = 'lifeline';

type EnvelopeType<Content> = {
  content: Content;
  type: string;
};

const hasType = (message: unknown, type: string): boolean =>
  typeof message === 'object' && message !== null && 'type' in message && message.type === type;

const isPageEvent = (message: unknown): message is EnvelopeType<PageEventType> => hasType(message, PAGE_EVENT);

const isPageOrder = (message: unknown): message is EnvelopeType<PageOrderType> => hasType(message, PAGE_ORDER);

export const sendPageOrder = <Answer>(tabId: number, content: PageOrderType): Promise<Answer> =>
  browser.tabs.sendMessage<EnvelopeType<PageOrderType>, Answer>(tabId, {
    content,
    type: PAGE_ORDER,
  }, {
    frameId: 0,
  });

export const sendPageEvent = async (content: PageEventType): Promise<void> => {
  await browser.runtime.sendMessage<EnvelopeType<PageEventType>>({
    content,
    type: PAGE_EVENT,
  });
};

// ! The tab is the one the browser names, never one the message names.
export const listenToPageEvents = (handle: (tabId: number, event: PageEventType) => Promise<void>): void => {
  browser.runtime.onMessage.addListener((
    message: unknown,
    {
      frameId,
      id,
      tab,
    }: Browser.runtime.MessageSender,
    respond: () => void,
  ) => {
    if (!isPageEvent(message) || id !== browser.runtime.id || frameId !== 0 || tab?.id === undefined) {
      return false;
    }

    // ! Answered once done: the browser does not put the background to sleep in between.
    void handle(tab.id, message.content).finally(respond);

    return true;
  });
};

export const listenToPageOrders = (handle: (order: PageOrderType) => unknown): void => {
  browser.runtime.onMessage.addListener((
    message: unknown,
    sender: Browser.runtime.MessageSender,
    respond: (answer: unknown) => void,
  ) => {
    if (!isPageOrder(message) || sender.id !== browser.runtime.id) {
      return false;
    }

    respond(handle(message.content));

    return false;
  });
};
