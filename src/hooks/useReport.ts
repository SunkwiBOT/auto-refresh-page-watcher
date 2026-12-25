import type { ReactNode } from 'react';
import { toast } from 'sonner';

import { type MessageKeyType, useTranslator } from '$i18n/translator';
import { EngineError } from '$lib/engine/engine-error';
import { logError } from '$lib/log.utils';

type ReportType = {
  done: (title: MessageKeyType, description: ReactNode) => void;
  run: (name: string, action: () => Promise<unknown>) => Promise<boolean>;
  // ! Done, but not all of it: a success would be read as everything.
  warn: (title: MessageKeyType, description: ReactNode) => void;
};

// ! It says what is left to do: the time to read a few sentences, more than the default.
const WARNING_DURATION_MS = 12_000;

const useReport = (): ReportType => {
  const {
    text,
  } = useTranslator();

  const done = (title: MessageKeyType, description: ReactNode): void => {
    toast.success(text(title), {
      description,
    });
  };

  return {
    done,
    run: async (name, action) => {
      try {
        await action();

        return true;
      } catch (e: unknown) {
        logError(name, e);
        toast.error(text('toast.failed.title'), {
          description: text(readFailure(e)),
        });

        return false;
      }
    },
    warn: (title, description) => {
      toast.warning(text(title), {
        description,
        duration: WARNING_DURATION_MS,
      });
    },
  };
};

export const readFailure = (e: unknown): MessageKeyType =>
  e instanceof EngineError ? `failure.${e.failure}` : 'failure.unknown';

export default useReport;
