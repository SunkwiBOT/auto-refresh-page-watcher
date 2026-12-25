import type { ChosenElementType, PageTextsType } from '$lib/page/page.types';
import { PickPurpose } from '$lib/plans/plan.types';

import { createElement } from './create-element';
import { describeElement } from './describe-element';
import {
  findOwnHost,
  leaveLayer,
  openLayer,
} from './own-layer';

const PRESSABLE = 'a[href], button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="menuitem"], [role="tab"]';
const DONE_MS = 4000;

// ! Everything a press makes, or the page would act on it.
const PRESSES = [
  'auxclick',
  'click',
  'contextmenu',
  'dblclick',
  'mousedown',
  'mouseup',
  'pointerdown',
  'pointerup',
  'touchend',
  'touchstart',
];

type PickerOptionsType = {
  isDark: boolean | null;
  onEnd: (element: ChosenElementType | null) => void;
  purpose: PickPurpose;
  texts: PageTextsType;
};

export type PickerType = {
  // ! Says that the choice is kept, for when the popup does not open again by itself.
  finish: () => void;
  stop: () => void;
};

const findTarget = (element: Element, purpose: PickPurpose): Element => {
  const whole = element.closest('svg') ?? element;

  return purpose === PickPurpose.CLICK ? whole.closest(PRESSABLE) ?? whole : whole;
};

const readKind = (element: Element, texts: PageTextsType): string => {
  if (element.matches('img, picture, svg, video, canvas')) {
    return texts['page.kind.image'];
  }

  if (element.matches('a')) {
    return texts['page.kind.link'];
  }

  if (element.matches('button, summary, [role="button"], input[type="button"], input[type="submit"]')) {
    return texts['page.kind.button'];
  }

  return texts[element.matches('input, select, textarea') ? 'page.kind.field' : 'page.kind.area'];
};

const findNeighbour = (element: Element, key: string): Element | null => {
  switch (key) {
    case 'ArrowDown':
      return element.firstElementChild;

    case 'ArrowLeft':
      return element.previousElementSibling;

    case 'ArrowRight':
      return element.nextElementSibling;

    case 'ArrowUp':
      return element === document.body ? null : element.parentElement;

    default:
      return null;
  }
};

// ! `null` where nothing of it would be seen, an image opened alone for example.
export const startPicker = ({
  isDark,
  onEnd,
  purpose,
  texts,
}: PickerOptionsType): PickerType | null => {
  const layer = openLayer();
  const box = createElement('div');
  const outline = createElement('div');
  const hint = createElement('div');
  const said = createElement('span');
  const spoken = createElement('span');
  const cancel = createElement('button');
  const listening = new AbortController();
  let current: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const stop = (): void => {
    clearTimeout(timer);
    listening.abort();
    leaveLayer(box);
  };

  const outlineCurrent = (): void => {
    if (!current) {
      outline.hidden = true;

      return;
    }

    const {
      height,
      left,
      top,
      width,
    } = current.getBoundingClientRect();

    outline.hidden = false;
    Object.assign(outline.style, {
      height: `${String(height)}px`,
      left: `${String(left)}px`,
      top: `${String(top)}px`,
      width: `${String(width)}px`,
    });
  };

  const aim = (element: Element | null): void => {
    current = element && element !== document.documentElement ? findTarget(element, purpose) : null;
    outlineCurrent();
  };

  const giveUp = (): void => {
    stop();
    onEnd(null);
  };

  const choose = (): void => {
    if (current) {
      const picked = describeElement(current, readKind(current, texts));

      listening.abort();
      outline.hidden = true;
      onEnd(picked);
    }
  };

  const handleKey = (event: KeyboardEvent): void => {
    // ! The keys of the browser itself keep working.
    if (!event.isTrusted || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    event.stopImmediatePropagation();

    if (event.key === 'Escape') {
      event.preventDefault();
      giveUp();
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();

      const next = current
        ? findNeighbour(current, event.key)
        : document.elementFromPoint(innerWidth / 2, innerHeight / 2);

      if (next) {
        // ! Not through `aim`: from inside a button, it would come back to the button itself.
        current = next;
        next.scrollIntoView({
          behavior: 'instant',
          block: 'nearest',
        });
        outlineCurrent();
        spoken.textContent = describeElement(next, readKind(next, texts)).label;
      }
    } else if (event.key === 'Enter' && current && !cancel.matches(':focus')) {
      event.preventDefault();
      choose();
    }
  };

  const options = {
    capture: true,
    passive: false,
    signal: listening.signal,
  };

  addEventListener('pointermove', ({
    clientX,
    clientY,
  }) => {
    const element = document.elementFromPoint(clientX, clientY);

    aim(element === findOwnHost() ? null : element);
  }, options);

  for (const type of PRESSES) {
    addEventListener(type, (event) => {
      if (event.target === findOwnHost()) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      if (type === 'click' && event.isTrusted && event instanceof MouseEvent) {
        aim(document.elementFromPoint(event.clientX, event.clientY));
        choose();
      }
    }, options);
  }

  addEventListener('keydown', handleKey, options);
  addEventListener('scroll', outlineCurrent, options);

  outline.className = 'outline';
  outline.hidden = true;
  hint.className = 'hint';
  hint.role = 'dialog';
  said.id = 'said';
  said.textContent = texts[purpose === PickPurpose.AREA ? 'page.pick.area' : 'page.pick.click'];
  spoken.className = 'unseen';
  spoken.role = 'status';
  cancel.type = 'button';
  cancel.textContent = texts['page.pick.cancel'];
  cancel.addEventListener('click', giveUp);
  hint.setAttribute('aria-labelledby', said.id);
  hint.append(said, spoken, cancel);
  box.append(outline, hint);

  layer.setDark(isDark);
  layer.add(box);

  if (!hint.checkVisibility()) {
    stop();

    return null;
  }

  // ! The arrow keys then reach this document, even when the focus was in a frame of the page.
  hint.tabIndex = -1;
  hint.focus({
    preventScroll: true,
  });

  return {
    finish: () => {
      cancel.remove();
      said.role = 'status';
      said.textContent = texts['page.pick.done'];
      timer = setTimeout(stop, DONE_MS);
    },
    stop,
  };
};
