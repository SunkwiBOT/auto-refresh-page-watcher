import { readPlace } from '$lib/site/place.utils';

import {
  type ClickType,
  type PickedElementType,
  type PlanType,
  WatchMode,
  type WatchType,
} from './plan.types';

export const isPickedOn = (element: PickedElementType, address: string | null): boolean => {
  const place = readPlace(address);

  return place !== null && place === readPlace(element.address);
};

export const isWatching = ({
  area,
  isOn,
  mode,
  words,
}: WatchType, address: string | null): boolean => isOn && (mode === WatchMode.CHANGE || words.length > 0) &&
  (area === null || isPickedOn(area, address));

export const isClicking = ({
  isOn,
  target,
}: ClickType, address: string | null): boolean => isOn && target !== null && isPickedOn(target, address);

// ! For another page: an area left out would become the whole page.
export const withoutForeignPicks = (plan: PlanType, address: string | null): PlanType => {
  const {
    click,
    watch,
  } = plan;

  return {
    ...plan,
    click: click.target === null || isPickedOn(click.target, address)
      ? click
      : {
          ...click,
          isOn: false,
          target: null,
        },
    watch: watch.area === null || isPickedOn(watch.area, address)
      ? watch
      : {
          ...watch,
          area: null,
          isOn: false,
        },
  };
};
