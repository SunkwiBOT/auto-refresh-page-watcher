import {
  Pause,
  Play,
  Square,
} from 'lucide-react';
import {
  type MouseEvent,
  useLayoutEffect,
  useRef,
} from 'react';

import BottomBar from '$components/common/BottomBar';
import Button, { ButtonVariant } from '$components/common/Button';
import { useApp } from '$features/app/app.context';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import type { RunType } from '$lib/runs/run.types';
import { canResume } from '$lib/runs/run-state.utils';

const CLASS_NAME = 'min-h-9.5 flex-1 text-sm';

type RunButtonsPropsType = {
  onStart: () => void;
  run: RunType | undefined;
  tabId: number;
};

const RunButtons = ({
  onStart,
  run: timer,
  tabId,
}: RunButtonsPropsType) => {
  const {
    engine,
  } = useApp();
  const {
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();
  const first = useRef<HTMLButtonElement>(null);
  const hasStopped = useRef(false);
  const isRunning = timer !== undefined;
  const isResumable = timer !== undefined && canResume(timer.state);

  useLayoutEffect(() => {
    if (!isRunning && hasStopped.current) {
      first.current?.focus();
    }

    hasStopped.current = false;
  }, [
    isRunning,
  ]);

  // ! « Pause » takes the place of « Start »: the second press of a double click must not reach it.
  const press = ({
    detail,
  }: MouseEvent): void => {
    if (detail > 1) {
      return;
    }

    if (!timer) {
      onStart();
    } else if (isResumable) {
      void run('Resuming the timer', () => engine.resume(tabId));
    } else {
      void run('Pausing the timer', () => engine.pause(tabId));
    }
  };

  const pauseIcon = isResumable ? Play : Pause;

  return (
    <BottomBar className="flex-nowrap">
      <Button
        className={CLASS_NAME}
        icon={isRunning ? pauseIcon : Play}
        onClick={press}
        ref={first}
        variant={isRunning ? ButtonVariant.OUTLINE : ButtonVariant.PRIMARY}
      >
        {isRunning ? text(isResumable ? 'action.resume' : 'action.pause') : text('action.start')}
      </Button>
      {isRunning && (
        <Button
          className={CLASS_NAME}
          icon={Square}
          onClick={() => {
            hasStopped.current = true;
            void run('Stopping the timer', () => engine.stop(tabId));
          }}
          variant={ButtonVariant.DANGER}
        >
          {text('action.stop')}
        </Button>
      )}
    </BottomBar>
  );
};

export default RunButtons;
