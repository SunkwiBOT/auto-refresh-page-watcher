import type { LookType } from '$lib/page/page.types';
import {
  type PickedElementType,
  WatchMode,
  type WatchType,
} from '$lib/plans/plan.types';
import {
  findWords,
  hashText,
  normalizeText,
  TEXT_LIMIT,
} from '$lib/watch/text.utils';

const PICTURES = 'img, video[poster], svg image, input[type="image"]';

export const findElements = (selector: string): Element[] => {
  try {
    return [
      ...document.querySelectorAll(selector),
    ];
  } catch (e: unknown) {
    if (e instanceof DOMException) {
      return [];
    }

    throw e;
  }
};

export const findArea = (area: PickedElementType | null): Element | null =>
  area ? findElements(area.selector)[0] ?? null : document.querySelector('body') ?? document.documentElement;

const readText = (element: Element): string => element instanceof HTMLElement
  ? element.innerText
  : element.textContent;

const readPicture = (element: Element): string => {
  if (element instanceof HTMLImageElement) {
    return element.currentSrc || element.src;
  }

  return element.getAttribute(element instanceof HTMLVideoElement ? 'poster' : 'src') ?? element.getAttribute('href') ?? '';
};

const readPictures = (area: Element): string[] => [
  ...area.matches(PICTURES)
    ? [
        area,
      ]
    : [],
  ...area.querySelectorAll(PICTURES),
].map((element) => readPicture(element));

// ! `display: contents` leaves an element without a box of its own, and draws what it holds.
const isRendered = (element: Element): boolean => element.checkVisibility() ||
  (getComputedStyle(element).display === 'contents' &&
    (element.parentElement === null || isRendered(element.parentElement)));

// ! The browser gives the whole text of an element that is not drawn.
const findShownArea = (area: PickedElementType | null): Element | null => {
  const element = findArea(area);

  return area && element && !isRendered(element) ? null : element;
};

export const lookAtPage = ({
  area,
  mode,
  words,
}: WatchType): LookType => {
  const element = findShownArea(area);
  const text = element ? normalizeText(readText(element)) : '';

  if (mode !== WatchMode.CHANGE) {
    return {
      content: null,
      words: findWords(text, words),
    };
  }

  return {
    content: {
      mark: hashText([
        text.slice(TEXT_LIMIT),
        // ! A whole page changes its pictures at each visit: they only count in a chosen area.
        ...area && element ? readPictures(element) : [],
      ].join('\n')),
      // ! Half a character would come back from the storage as another one, and pass for a change.
      text: text.slice(0, TEXT_LIMIT).toWellFormed(),
    },
    words: [],
  };
};
