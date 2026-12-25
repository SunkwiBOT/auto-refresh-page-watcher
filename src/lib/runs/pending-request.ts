import { storage } from 'wxt/utils/storage';

import type { PendingRequestType } from './pending-request.types';

const LIFETIME_MS = 2 * 60_000;

const pendingItem = storage.defineItem<{
  keptAt: number;
  request: PendingRequestType;
} | null>('session:pending-request', {
  fallback: null,
});

export const keepPendingRequest = (request: PendingRequestType | null): Promise<void> => request
  ? pendingItem.setValue({
      keptAt: Date.now(),
      request,
    })
  : pendingItem.removeValue();

// ! Nobody says when the user refuses: an old one is not taken for an answer to another question.
export const takePendingRequest = async (): Promise<PendingRequestType | null> => {
  const pending = await pendingItem.getValue();

  await keepPendingRequest(null);

  return pending && Date.now() - pending.keptAt < LIFETIME_MS ? pending.request : null;
};
