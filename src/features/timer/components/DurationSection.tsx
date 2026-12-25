import Notice from '$components/common/Notice';
import NumberField from '$components/common/NumberField';
import Segmented from '$components/common/Segmented';
import ToggleChip from '$components/common/ToggleChip';
import { usePlan } from '$features/plan/plan.context';
import useSettled from '$hooks/useSettled';
import { useTranslator } from '$i18n/translator';
import { SECONDS_IN } from '$lib/plans/duration.utils';
import {
  DurationMode,
  type DurationType,
  DurationUnit,
} from '$lib/plans/plan.types';

import {
  CAUTIOUS_SECONDS,
  MAXIMUM_BOUNDS,
  PRESETS,
} from '../duration.constants';
import DurationEntry from './DurationEntry';

const MODES = [
  DurationMode.FIXED,
  DurationMode.RANDOM,
];
const UNITS = [
  DurationUnit.SECOND,
  DurationUnit.MINUTE,
];

const DurationSection = () => {
  const {
    change,
    plan: {
      duration,
    },
  } = usePlan();
  const {
    formatDuration,
    rich,
    text,
  } = useTranslator();
  const {
    maximum,
    minimum,
    mode,
    seconds,
    unit,
  } = duration;
  const shortest = mode === DurationMode.RANDOM ? minimum * SECONDS_IN[unit] : seconds;
  const isCautious = useSettled(shortest < CAUTIOUS_SECONDS);

  const changeDuration = (next: Partial<DurationType>): void => {
    change((plan) => ({
      ...plan,
      duration: {
        ...plan.duration,
        ...next,
      },
    }));
  };

  return (
    <section aria-label={text('duration.title')} className="grid gap-3 border-b py-3.5 pr-page pl-3.5">
      <Segmented
        label={text('duration.title')}
        onChange={(next) => {
          changeDuration({
            mode: next,
          });
        }}
        options={MODES.map((value) => ({
          label: text(`duration.${value}`),
          value,
        }))}
        value={mode}
      />
      {mode === DurationMode.FIXED
        ? (
            <>
              <DurationEntry
                onChange={(next) => {
                  changeDuration({
                    seconds: next,
                  });
                }}
                seconds={seconds}
              />
              <div aria-label={text('duration.presets')} className="grid grid-cols-6 gap-1.5" role="group">
                {PRESETS.map((preset) => (
                  <ToggleChip
                    isPressed={preset === seconds}
                    key={preset}
                    onClick={() => {
                      changeDuration({
                        seconds: preset,
                      });
                    }}
                  >
                    {formatDuration(preset)}
                  </ToggleChip>
                ))}
              </div>
            </>
          )
        : (
            <div className="flex min-h-29.5 flex-wrap content-center items-center justify-center gap-2">
              {rich('duration.between', {
                maximum: (
                  <NumberField
                    key="maximum"
                    label={text('duration.maximum')}
                    maximum={MAXIMUM_BOUNDS[unit]}
                    minimum={1}
                    onChange={(next) => {
                      changeDuration({
                        maximum: next,
                        minimum: Math.min(minimum, next),
                      });
                    }}
                    value={maximum}
                  />
                ),
                minimum: (
                  <NumberField
                    key="minimum"
                    label={text('duration.minimum')}
                    maximum={MAXIMUM_BOUNDS[unit]}
                    minimum={1}
                    onChange={(next) => {
                      changeDuration({
                        maximum: Math.max(maximum, next),
                        minimum: next,
                      });
                    }}
                    value={minimum}
                  />
                ),
                unit: (
                  <Segmented
                    key="unit"
                    label={text('duration.unit')}
                    onChange={(next) => {
                      changeDuration({
                        maximum: Math.min(maximum, MAXIMUM_BOUNDS[next]),
                        minimum: Math.min(minimum, MAXIMUM_BOUNDS[next]),
                        unit: next,
                      });
                    }}
                    options={UNITS.map((value) => ({
                      label: text(`duration.unit.${value}`),
                      value,
                    }))}
                    value={unit}
                  />
                ),
              })}
            </div>
          )}
      {isCautious && (
        <Notice>
          {rich('duration.cautious', {
            seconds: CAUTIOUS_SECONDS,
          })}
        </Notice>
      )}
    </section>
  );
};

export default DurationSection;
