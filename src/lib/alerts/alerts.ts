import { storage } from 'wxt/utils/storage';

import type { AlertType } from './alert.types';

// ! The newest first. Nothing of a private window is written here.
export const alertsItem = storage.defineItem<AlertType[]>('local:alerts', {
  fallback: [],
});
