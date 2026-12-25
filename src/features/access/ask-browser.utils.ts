import { Surface } from '$features/app/app.context';
import { requestAccess } from '$lib/access/access';
import type { EngineType } from '$lib/engine/engine.types';
import { logError } from '$lib/log.utils';
import type { PendingRequestType } from '$lib/runs/pending-request.types';

type QuestionType = {
  engine: EngineType;
  origins: string[];
  request: PendingRequestType | null;
  surface: Surface;
};

export const askBrowser = ({
  engine,
  origins,
  request,
  surface,
}: QuestionType): void => {
  // ! Not awaited: both browsers refuse the question after anything awaited.
  engine.keepPendingRequest(request).catch((e: unknown) => {
    logError('Keeping what waits for the access', e);
  });
  requestAccess(origins).catch((e: unknown) => {
    logError('Asking for access', e);
  });

  // ! Firefox shows its question behind the popup: closing it uncovers the question, and the answer still counts.
  if (import.meta.env.FIREFOX && surface === Surface.POPUP) {
    window.close();
  }
};
