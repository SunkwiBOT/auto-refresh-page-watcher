import type { ReactNode } from 'react';

import usePlanText from '$features/plan/hooks/usePlanText';
import { useTranslator } from '$i18n/translator';
import {
  HoldReason,
  RunPhase,
  type RunType,
} from '$lib/runs/run.types';
import { SECOND_MS } from '$lib/time.utils';

import Ring from './Ring';
import TimeLeft from './TimeLeft';

type RunSectionPropsType = {
  run: RunType;
};

const RunSection = ({
  run: {
    plan: {
      duration,
      limit,
      schedule,
    },
    reloads,
    state,
  },
}: RunSectionPropsType) => {
  const {
    formatDuration,
    rich,
    text,
  } = useTranslator();
  const {
    describeRhythm,
  } = usePlanText();

  const readState = (): {
    detail: ReactNode;
    title: string;
  } => {
    switch (state.phase) {
      case RunPhase.COUNTING:
        return {
          detail: describeRhythm(duration),
          title: text('run.next'),
        };
      case RunPhase.HELD:
        return {
          detail: state.reason === HoldReason.ERROR_PAGE && state.status !== null
            ? rich('run.held.errorStatus', {
                status: String(state.status),
              })
            : text(`run.held.${state.reason}`),
          title: text('run.waiting'),
        };
      case RunPhase.LOADING:
        return {
          detail: describeRhythm(duration),
          title: text('run.loading'),
        };
      case RunPhase.OUTSIDE_HOURS:
        return {
          detail: text(schedule.days.length === 0 ? 'schedule.days.none' : 'run.outsideHours'),
          title: text('run.waiting'),
        };
      case RunPhase.PAUSED:
        return {
          detail: text('run.paused.text'),
          title: text('run.paused'),
        };
      case RunPhase.RESTING:
        return {
          detail: (
            <TimeLeft until={state.resumesAt}>
              {(seconds) => rich('run.resting.text', {
                duration: formatDuration(seconds),
              })}
            </TimeLeft>
          ),
          title: text('run.resting'),
        };
    }
  };

  const readRing = (): ReactNode => {
    if (state.phase === RunPhase.LOADING) {
      return <Ring seconds={null} totalMs={0} />;
    }

    return state.phase === RunPhase.COUNTING
      ? (
          <TimeLeft until={state.dueAt}>
            {(seconds) => <Ring seconds={seconds} totalMs={state.totalMs} />}
          </TimeLeft>
        )
      : <Ring seconds={Math.ceil(state.leftMs / SECOND_MS)} totalMs={state.totalMs} />;
  };

  const {
    detail,
    title,
  } = readState();

  return (
    <section aria-label={text('run.title')} className="flex items-center justify-center gap-4.5 border-b py-3.5 pr-page pl-3.5">
      {readRing()}
      <div className="grid min-w-0 gap-0.5 text-[13px] text-muted-foreground">
        <h2 className="text-[15px] font-[650] text-foreground">{title}</h2>
        <p>{detail}</p>
        <p>
          {limit.isOn
            ? rich('run.countOf', {
                count: reloads,
                limit: limit.count,
              })
            : rich('run.count', {
                count: reloads,
              })}
        </p>
      </div>
    </section>
  );
};

export default RunSection;
