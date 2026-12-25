import Notice from '$components/common/Notice';
import Section from '$components/common/Section';
import SwitchCard from '$components/common/SwitchCard';
import Tip from '$components/common/Tip';
import ToggleChip from '$components/common/ToggleChip';
import { useTranslator } from '$i18n/translator';
import type { ScheduleType } from '$lib/plans/plan.types';

import { usePlan } from '../plan.context';
import { listDays, nameDay } from '../schedule-form.utils';
import PlanPage from './PlanPage';
import TimeField from './TimeField';

type SchedulePagePropsType = {
  onBack: () => void;
};

const SchedulePage = ({
  onBack,
}: SchedulePagePropsType) => {
  const {
    change,
    plan: {
      schedule: {
        days,
        from,
        isOn,
        to,
      },
    },
  } = usePlan();
  const {
    dateLocale,
    language,
    rich,
    text,
  } = useTranslator();

  const changeSchedule = (update: (schedule: ScheduleType) => Partial<ScheduleType>): void => {
    change((plan) => ({
      ...plan,
      schedule: {
        ...plan.schedule,
        ...update(plan.schedule),
      },
    }));
  };

  return (
    <PlanPage onBack={onBack} title={text('schedule.title')}>
      <SwitchCard
        isOn={isOn}
        onChange={(next) => {
          changeSchedule(() => ({
            isOn: next,
          }));
        }}
        text={text('schedule.on.text')}
        title={text('schedule.on')}
      />
      {isOn && (
        <>
          <Section title={text('schedule.days')}>
            <div aria-label={text('schedule.days')} className="grid grid-cols-7 gap-1.5" role="group">
              {listDays(dateLocale).map((day) => (
                <Tip content={nameDay(day, language, 'long')} key={day}>
                  <ToggleChip
                    aria-label={nameDay(day, language, 'long')}
                    isPressed={days.includes(day)}
                    onClick={() => {
                      changeSchedule((schedule) => ({
                        days: schedule.days.includes(day)
                          ? schedule.days.filter((other) => other !== day)
                          : [
                              ...schedule.days,
                              day,
                            ].toSorted((first, second) => first - second),
                      }));
                    }}
                  >
                    {nameDay(day, language, 'narrow')}
                  </ToggleChip>
                </Tip>
              ))}
            </div>
            {days.length === 0 && <Notice>{text('schedule.days.none')}</Notice>}
          </Section>
          <Section title={text('schedule.hours')}>
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              {rich('schedule.between', {
                from: (
                  <TimeField
                    key="from"
                    label={text('schedule.from')}
                    onChange={(time) => {
                      changeSchedule(() => ({
                        from: time,
                      }));
                    }}
                    time={from}
                  />
                ),
                to: (
                  <TimeField
                    key="to"
                    label={text('schedule.to')}
                    onChange={(time) => {
                      changeSchedule(() => ({
                        to: time,
                      }));
                    }}
                    time={to}
                  />
                ),
              })}
            </div>
            {to <= from && (
              <p className="text-[13px] text-muted-foreground">
                {text(to === from ? 'schedule.allDay' : 'schedule.nextDay')}
              </p>
            )}
          </Section>
        </>
      )}
    </PlanPage>
  );
};

export default SchedulePage;
