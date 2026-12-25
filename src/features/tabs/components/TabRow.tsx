import {
  LoaderCircle,
  Pause,
  Play,
  Square,
} from 'lucide-react';
import type { ReactNode } from 'react';

import CutText from '$components/common/CutText';
import IconButton, { IconButtonTone } from '$components/common/IconButton';
import { useApp } from '$features/app/app.context';
import SiteInitial from '$features/app/components/SiteInitial';
import usePlanText from '$features/plan/hooks/usePlanText';
import TimeLeft from '$features/timer/components/TimeLeft';
import { readStatus } from '$features/timer/run-status.utils';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import { RunPhase, type RunType } from '$lib/runs/run.types';
import { canResume } from '$lib/runs/run-state.utils';
import { toClock } from '$lib/time.utils';

const EXPLAINED_PHASES: ReadonlySet<RunPhase> = new Set([
  RunPhase.HELD,
  RunPhase.OUTSIDE_HOURS,
  RunPhase.RESTING,
]);

export type TabRowPropsType = {
  initialOf: string | null;
  isThisTab: boolean;
  run: RunType;
  title: string;
};

const TabRow = ({
  initialOf,
  isThisTab,
  run: {
    plan: {
      duration,
    },
    state,
    tabId,
  },
  title,
}: TabRowPropsType) => {
  const {
    engine,
  } = useApp();
  const {
    text,
  } = useTranslator();
  const {
    describeRhythm,
  } = usePlanText();
  const {
    run,
  } = useReport();
  const isResumable = canResume(state);

  const readTime = (): ReactNode => {
    switch (state.phase) {
      case RunPhase.COUNTING:
        return <TimeLeft until={state.dueAt}>{toClock}</TimeLeft>;
      case RunPhase.HELD:
      case RunPhase.OUTSIDE_HOURS:
        return text('run.waiting');
      case RunPhase.LOADING:
        return <LoaderCircle aria-label={text('run.loading')} className="size-4 animate-spin" role="img" />;
      case RunPhase.PAUSED:
      case RunPhase.RESTING:
        return text('run.paused');
    }
  };

  return (
    <li className="flex min-h-13.5 items-center gap-1 border-b py-1.75 pr-2 pl-3.5">
      <SiteInitial of={initialOf} />
      <div className="grid min-w-0 flex-1">
        <CutText className="text-[13px]/4.5 font-semibold">{title}</CutText>
        <p className="text-xs/4 wrap-anywhere text-muted-foreground">{EXPLAINED_PHASES.has(state.phase) ? text(readStatus(state)) : describeRhythm(duration)}</p>
        {isThisTab && <p className="text-xs/4 text-primary-emphasis">{text('tabs.this')}</p>}
      </div>
      <span className="mx-1.5 text-xs font-[650] tabular-nums">{readTime()}</span>
      <IconButton
        icon={isResumable ? Play : Pause}
        label={text(isResumable ? 'action.resume' : 'action.pause')}
        onClick={() => {
          void run('Pausing or resuming a timer', () => isResumable ? engine.resume(tabId) : engine.pause(tabId));
        }}
        target={title}
        tone={IconButtonTone.NEUTRAL}
      />
      <IconButton
        icon={Square}
        label={text('action.stop')}
        onClick={() => {
          void run('Stopping a timer', () => engine.stop(tabId));
        }}
        target={title}
        tone={IconButtonTone.NEUTRAL}
      />
    </li>
  );
};

export default TabRow;
