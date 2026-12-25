import type { ScheduleType } from '$lib/plans/plan.types';

const DAYS_IN_WEEK = 7;

const toDayIndex = (date: Date): number => (date.getDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;

// ! Through the calendar, never by adding hours: a day of 23 or 25 hours keeps its times.
const atTime = (date: Date, dayOffset: number, time: string): Date => {
  const [
    hours = 0,
    minutes = 0,
  ] = time.split(':').map(Number);

  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayOffset, hours, minutes);
};

type OpeningType = {
  end: Date;
  start: Date;
};

// ! From the night begun the day before to the same day a week later.
const listOpenings = ({
  days,
  from,
  to,
}: ScheduleType, date: Date): OpeningType[] => {
  const isWholeDay = from === to;
  const isOverMidnight = to < from;

  return Array.from({
    length: DAYS_IN_WEEK + 2,
  }, (_, index) => index - 1)
    .filter((offset) => days.includes(toDayIndex(atTime(date, offset, '12:00'))))
    .map((offset) => isWholeDay
      ? {
          end: atTime(date, offset + 1, '00:00'),
          start: atTime(date, offset, '00:00'),
        }
      : {
          end: atTime(date, isOverMidnight ? offset + 1 : offset, to),
          start: atTime(date, offset, from),
        });
};

const findOpening = (schedule: ScheduleType, date: Date): OpeningType | null =>
  listOpenings(schedule, date).find(({
    end,
    start,
  }) => start <= date && date < end) ?? null;

export const isInHours = (schedule: ScheduleType, date: Date): boolean =>
  !schedule.isOn || findOpening(schedule, date) !== null;

// ! `null` when it never closes, or is closed already.
export const findClosing = (schedule: ScheduleType, date: Date): Date | null =>
  schedule.isOn ? findOpening(schedule, date)?.end ?? null : null;

// ! `null` when no day is chosen.
export const findNextOpening = (schedule: ScheduleType, date: Date): Date | null =>
  listOpenings(schedule, date).find(({
    start,
  }) => start > date)?.start ?? null;
