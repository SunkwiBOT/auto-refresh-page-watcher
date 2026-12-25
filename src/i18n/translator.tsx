import { IntlMessageFormat } from 'intl-messageformat';
import {
  createContext,
  type ReactNode,
  use,
} from 'react';

import { splitDuration } from '$lib/time.utils';

import { keepBackgroundTexts } from './background-texts';
import { BASE_LOCALE, type LocaleType } from './locales.constants';
import { findDateLocale, matchLocale } from './locales.utils';
import baseMessages from './locales/en-US.json';

export type MessageKeyType = keyof typeof baseMessages;
type MessagesType = Partial<Record<string, string>>;

const LOADERS = import.meta.glob<MessagesType>([
  './locales/*.json',
  '!./locales/en-US.json',
], {
  import: 'default',
});

type MessageValuesType = Record<string, number | string>;

export type TranslatorType = {
  // ! The language with the region of the browser: the order of a date, its hours, the first day of the week.
  dateLocale: string;
  formatChoice: (items: string[]) => string;
  formatDuration: (seconds: number) => string;
  formatList: (items: string[]) => string;
  // ! The time alone for today.
  formatMoment: (time: number) => string;
  language: LocaleType;
  // ! `<b>` is the only markup, and every value stays plain text. An element among them needs a `key`.
  rich: (key: MessageKeyType, values: Record<string, ReactNode>) => ReactNode;
  text: (key: MessageKeyType, values?: MessageValuesType) => string;
};

const createTranslator = (language: LocaleType, messages: MessagesType): TranslatorType => {
  const formats = new Map<MessageKeyType, IntlMessageFormat>();
  const dateLocale = findDateLocale(language, navigator.languages);
  const dateFormat = new Intl.DateTimeFormat(dateLocale, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const timeFormat = new Intl.DateTimeFormat(dateLocale, {
    timeStyle: 'short',
  });
  const listFormat = new Intl.ListFormat(language);
  const choiceFormat = new Intl.ListFormat(language, {
    type: 'disjunction',
  });
  const durationFormat = new Intl.ListFormat(language, {
    style: 'narrow',
    type: 'unit',
  });

  const formatUnit = (value: number, unit: 'hour' | 'minute' | 'second'): string => new Intl.NumberFormat(language, {
    style: 'unit',
    unit,
    unitDisplay: 'short',
  }).format(value);

  const formatOf = (key: MessageKeyType): IntlMessageFormat => {
    const known = formats.get(key);

    if (known) {
      return known;
    }

    const format = new IntlMessageFormat(new Map(Object.entries(messages)).get(key) ?? baseMessages[key], language);

    formats.set(key, format);

    return format;
  };

  return {
    dateLocale,
    formatChoice: (items) => choiceFormat.format(items),
    formatDuration: (total) => {
      const {
        hours,
        minutes,
        seconds,
      } = splitDuration(total);

      return durationFormat.format([
        ...hours > 0
          ? [
              formatUnit(hours, 'hour'),
            ]
          : [],
        ...minutes > 0
          ? [
              formatUnit(minutes, 'minute'),
            ]
          : [],
        ...seconds > 0 || total === 0
          ? [
              formatUnit(seconds, 'second'),
            ]
          : [],
      ]);
    },
    formatList: (items) => listFormat.format(items),
    formatMoment: (time) => new Date(time).toDateString() === new Date().toDateString()
      ? timeFormat.format(time)
      : dateFormat.format(time),
    language,
    rich: (key, values) => {
      let position = 0;

      return formatOf(key).format<ReactNode>({
        ...values,
        b: (chunks) => {
          position += 1;

          return <b key={position}>{chunks}</b>;
        },
      });
    },
    text: (key, values) => {
      const parts = formatOf(key).format<string>({
        ...values,
        b: (chunks) => chunks.join(''),
      });

      return Array.isArray(parts) ? parts.join('') : String(parts);
    },
  };
};

const readBrowserLocale = (): LocaleType =>
  navigator.languages.map((language) => matchLocale(language)).find((locale) => locale !== null) ?? BASE_LOCALE;

export const loadTranslator = async (chosen: LocaleType | null): Promise<TranslatorType> => {
  const language = chosen ?? readBrowserLocale();
  const load = new Map(Object.entries(LOADERS)).get(`./locales/${language}.json`);
  const messages = load ? await load() : baseMessages;

  await keepBackgroundTexts(messages);

  return createTranslator(language, messages);
};

export const TranslatorContext = createContext<TranslatorType | null>(null);

export const useTranslator = (): TranslatorType => {
  const translator = use(TranslatorContext);

  if (!translator) {
    throw new Error('useTranslator is called outside AppRoot.');
  }

  return translator;
};
