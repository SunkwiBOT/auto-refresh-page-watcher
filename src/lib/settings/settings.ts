import { storage } from 'wxt/utils/storage';

import type { LocaleType } from '$i18n/locales.constants';

export enum CountdownSetting {
  BAR = 'bar',
  NONE = 'none',
  PILL = 'pill',
}

export enum ThemeSetting {
  DARK = 'dark',
  LIGHT = 'light',
  SYSTEM = 'system',
}

export type SettingsType = {
  // ! What the page itself shows; the icon always has the number.
  countdown: CountdownSetting;
  // ! `null` follows the browser.
  language: LocaleType | null;
  theme: ThemeSetting;
};

export const settingsItem = storage.defineItem<SettingsType>('local:settings', {
  fallback: {
    countdown: CountdownSetting.PILL,
    language: null,
    theme: ThemeSetting.SYSTEM,
  },
});
