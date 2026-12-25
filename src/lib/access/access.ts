import { type Browser, browser } from 'wxt/browser';

export const hasAccess = (origins: string[]): Promise<boolean> => browser.permissions.contains({
  origins,
});

const NOTIFICATIONS: Browser.runtime.ManifestOptionalPermission[] = [
  'notifications',
];

export const canNotify = (): Promise<boolean> => browser.permissions.contains({
  permissions: NOTIFICATIONS,
});

// ! The first call of a click handler: both browsers refuse the prompt after anything awaited.
// Asked together, since at installation the notifications would warn everyone.
export const requestAccess = (origins: string[]): Promise<boolean> => browser.permissions.request({
  origins,
  permissions: NOTIFICATIONS,
});

export const listGrantedOrigins = async (): Promise<string[]> => {
  const {
    origins,
  } = await browser.permissions.getAll();

  return (origins ?? []).toSorted();
};

export const revokeAccess = (origin: string): Promise<boolean> => browser.permissions.remove({
  origins: [
    origin,
  ],
});
