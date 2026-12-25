import { useSyncExternalStore } from 'react';

import { toSecondsLeft } from '$lib/time.utils';

const READING_MS = 200;

const subscribe = (notify: () => void): () => void => {
  const timer = setInterval(notify, READING_MS);

  return () => {
    clearInterval(timer);
  };
};

// ! Read often, but drawn only when the second changes.
const useSecondsUntil = (time: number): number => useSyncExternalStore(
  subscribe,
  () => toSecondsLeft(time, Date.now()),
);

export default useSecondsUntil;
