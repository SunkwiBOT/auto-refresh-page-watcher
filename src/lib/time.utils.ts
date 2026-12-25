export const SECOND_MS = 1000;

const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 3600;

export type DurationPartsType = {
  hours: number;
  minutes: number;
  seconds: number;
};

export const splitDuration = (total: number): DurationPartsType => ({
  hours: Math.floor(total / HOUR_SECONDS),
  minutes: Math.floor(total % HOUR_SECONDS / MINUTE_SECONDS),
  seconds: total % MINUTE_SECONDS,
});

export const joinDuration = ({
  hours,
  minutes,
  seconds,
}: DurationPartsType): number => hours * HOUR_SECONDS + minutes * MINUTE_SECONDS + seconds;

export const padTime = (value: number): string => String(value).padStart(2, '0');

export const toClock = (total: number): string => {
  const {
    hours,
    minutes,
    seconds,
  } = splitDuration(total);

  return hours > 0
    ? `${String(hours)}:${padTime(minutes)}:${padTime(seconds)}`
    : `${String(minutes)}:${padTime(seconds)}`;
};

export const toSecondsLeft = (end: number, now: number): number => Math.max(0, Math.ceil((end - now) / SECOND_MS));

// ! The icon has room for four characters.
export const toShortTime = (seconds: number): string => {
  if (seconds >= HOUR_SECONDS) {
    return `${String(Math.ceil(seconds / HOUR_SECONDS))}h`;
  }

  return seconds >= MINUTE_SECONDS ? `${String(Math.ceil(seconds / MINUTE_SECONDS))}m` : String(seconds);
};

// ! When the text above changes next.
export const findNextShortTime = (end: number, now: number): number => {
  const seconds = toSecondsLeft(end, now);
  const step = [
    HOUR_SECONDS,
    MINUTE_SECONDS,
    1,
  ].find((unit) => seconds > unit) ?? 1;

  return end - (Math.ceil(seconds / step) - 1) * step * SECOND_MS;
};
