import { storage } from 'wxt/utils/storage';

import type { EndedRunType, RunType } from './run.types';

// ! By tab, in memory: written by the background alone.
export const runsItem = storage.defineItem<Partial<Record<string, RunType>>>('session:runs', {
  fallback: {},
});

export const endedRunsItem = storage.defineItem<Partial<Record<string, EndedRunType>>>('session:ended-runs', {
  fallback: {},
});
