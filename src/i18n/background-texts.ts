import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

import { isBackgroundText, toMessageName } from './background-texts.utils';
import type baseMessages from './locales/en-US.json';

export type BackgroundTextKeyType = Extract<keyof typeof baseMessages, `background.${string}` | `page.${string}`>;

type BackgroundTextsType = Partial<Record<string, string>>;

const textsItem = storage.defineItem<BackgroundTextsType>('local:background-texts', {
  fallback: {},
});

// ! Said by the interface as it loads a language: the background would otherwise carry them all.
export const keepBackgroundTexts = async (messages: BackgroundTextsType): Promise<void> => {
  const texts = Object.fromEntries(Object.entries(messages).filter(([
    key,
  ]) => isBackgroundText(key)));

  if (JSON.stringify(texts) !== JSON.stringify(await textsItem.getValue())) {
    await textsItem.setValue(texts);
  }
};

// ! The build adds these names to the message files, unknown to the types.
const readBrowserText = (name: string): string => (browser.i18n.getMessage as (name: string) => string)(name);

export type TextReaderType = (key: BackgroundTextKeyType, values?: Record<string, string>) => string;

// ! Before the interface was ever opened, the browser gives them in its own language.
export const readBackgroundTexts = async (): Promise<TextReaderType> => {
  const texts = await textsItem.getValue();

  return (key, values = {}) => Object.entries(values).reduce(
    (text, [
      name,
      value,
    ]) => text.replaceAll(`{${name}}`, () => value),
    texts[key] ?? readBrowserText(toMessageName(key)),
  );
};

export const watchBackgroundTexts = (onChange: () => void): void => {
  textsItem.watch(onChange);
};
