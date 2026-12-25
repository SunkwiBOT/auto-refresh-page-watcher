import { SECOND_MS } from '$lib/time.utils';

import {
  DurationMode,
  type DurationType,
  DurationUnit,
} from './plan.types';

export const SECONDS_IN: Readonly<Record<DurationUnit, number>> = {
  [DurationUnit.MINUTE]: 60,
  [DurationUnit.SECOND]: 1,
};

export const drawDuration = ({
  maximum,
  minimum,
  mode,
  seconds,
  unit,
}: DurationType): number => {
  if (mode === DurationMode.FIXED) {
    return Math.max(1, seconds) * SECOND_MS;
  }

  const bounds = [
    minimum,
    maximum,
  ].map((bound) => Math.max(1, bound * SECONDS_IN[unit]));
  const lowest = Math.min(...bounds);
  const highest = Math.max(...bounds);

  return (lowest + Math.floor(Math.random() * (highest - lowest + 1))) * SECOND_MS;
};
