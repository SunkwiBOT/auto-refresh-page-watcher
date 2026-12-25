import type { PickedElementType } from '$lib/plans/plan.types';
import { isPickedOn } from '$lib/plans/plan.utils';

import { readLabel } from './describe-element';
import { findElements } from './read-page';

const LONGEST_WAIT_MS = 5000;
const CHECK_INTERVAL_MS = 100;

const isReady = (element: Element): boolean => element.checkVisibility({
  visibilityProperty: true,
}) && !element.matches(':disabled, [aria-disabled="true"], [inert], [inert] *');

// ! What a mouse sends: some buttons only listen to the press.
const press = (element: Element): void => {
  const {
    height,
    left,
    top,
    width,
  } = element.getBoundingClientRect();
  const details = {
    bubbles: true,
    button: 0,
    cancelable: true,
    clientX: left + width / 2,
    clientY: top + height / 2,
    composed: true,
  };

  for (const type of [
    'pointerdown',
    'mousedown',
    'pointerup',
    'mouseup',
  ]) {
    const isPressed = type.endsWith('down');
    const init = {
      ...details,
      buttons: isPressed ? 1 : 0,
    };

    element.dispatchEvent(type.startsWith('pointer')
      ? new PointerEvent(type, {
          ...init,
          isPrimary: true,
          pointerId: 1,
          pointerType: 'mouse',
        })
      : new MouseEvent(type, init));
  }

  if (element instanceof HTMLElement) {
    element.click();
  } else {
    element.dispatchEvent(new MouseEvent('click', details));
  }
};

// ! It led to one element alone when it was picked. With others since, or after another `?`, only its text tells
// that it is the one that was meant.
const findTarget = ({
  address,
  label,
  selector,
}: PickedElementType): Element | null => {
  const found = findElements(selector);

  const isSure = found.length === 1 && URL.parse(address)?.search === location.search;

  return (isSure ? found[0] : found.find((element) => readLabel(element) === label)) ?? null;
};

export const clickWhenReady = (target: PickedElementType, onPress: () => void): void => {
  const end = performance.now() + LONGEST_WAIT_MS;

  const attempt = (): void => {
    if (!isPickedOn(target, location.href)) {
      return;
    }

    const element = findTarget(target);

    if (element && isReady(element)) {
      onPress();
      press(element);
    } else if (performance.now() < end) {
      setTimeout(attempt, CHECK_INTERVAL_MS);
    }
  };

  attempt();
};
