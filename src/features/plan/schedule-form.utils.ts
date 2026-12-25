import { padTime } from '$lib/time.utils';

const WEEK_DAYS = 7;
const DAY_HOURS = 24;
const HALF_DAY_HOURS = 12;
const HOUR_MINUTES = 60;
const DAY_MS = 86_400_000;
const MONDAY_MS = 4 * DAY_MS;

const SATURDAY = 5;
const SUNDAY = 6;
const FRIDAY = 4;

// ! Firefox does not tell it. The regions whose week does not start on Monday, from the data of Unicode.
const FIRST_DAYS = [
  {
    day: SUNDAY,
    regions: 'AG AS BD BR BS BT BU BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY RH SA SG SV TH TT TW UM US VE VI WS YD YE ZA ZW',
  },
  {
    day: FRIDAY,
    regions: 'MV',
  },
  {
    day: SATURDAY,
    regions: 'AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY',
  },
];

// ! From 0, Monday, in the order of the user's calendar.
export const listDays = (dateLocale: string): number[] => {
  const {
    region = '',
  } = new Intl.Locale(dateLocale).maximize();
  const first = FIRST_DAYS.find(({
    regions,
  }) => regions.split(' ').includes(region))?.day ?? 0;

  return Array.from({
    length: WEEK_DAYS,
  }, (_, index) => (first + index) % WEEK_DAYS);
};

export const nameDay = (day: number, language: string, weekday: 'long' | 'narrow'): string =>
  new Intl.DateTimeFormat(language, {
    timeZone: 'UTC',
    weekday,
  }).format(MONDAY_MS + day * DAY_MS);

const TIME_PATTERN = /^(?<hours>\d{1,2}?)[.:h]?(?<minutes>\d{2})?(?:(?<half>[ap])\.?m?\.?)?$/iu;

// ! « 9 », « 9h30 », « 0930 », « 6:30 pm », « 24:00 » for midnight: `null` for what is no time.
export const parseTime = (typed: string): string | null => {
  const {
    half,
    hours: typedHours,
    minutes: typedMinutes = '0',
  } = TIME_PATTERN.exec(typed.replaceAll(/\s/gu, ''))?.groups ?? {};

  if (typedHours === undefined) {
    return null;
  }

  const minutes = Number(typedMinutes);
  let hours = Number(typedHours);

  if (half !== undefined) {
    if (hours < 1 || hours > HALF_DAY_HOURS) {
      return null;
    }

    hours = hours % HALF_DAY_HOURS + (half.toLowerCase() === 'p' ? HALF_DAY_HOURS : 0);
  }

  const isMidnight = hours === DAY_HOURS && minutes === 0;

  return isMidnight || (hours < DAY_HOURS && minutes < HOUR_MINUTES)
    ? `${padTime(hours % DAY_HOURS)}:${padTime(minutes)}`
    : null;
};
