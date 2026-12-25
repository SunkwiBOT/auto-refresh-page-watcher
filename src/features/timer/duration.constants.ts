import { DurationUnit } from '$lib/plans/plan.types';

// ! One day, in each unit.
export const MAXIMUM_BOUNDS: Readonly<Record<DurationUnit, number>> = {
  [DurationUnit.MINUTE]: 1440,
  [DurationUnit.SECOND]: 86_400,
};

export const PRESETS = [
  5,
  10,
  30,
  60,
  300,
  900,
];

// ! 99:59:59, the most the three fields can show.
export const MAXIMUM_SECONDS = 359_999;
export const CAUTIOUS_SECONDS = 5;
