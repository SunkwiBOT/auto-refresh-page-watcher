import NumberField from '$components/common/NumberField';
import OptionCard from '$components/common/OptionCard';
import SwitchCard from '$components/common/SwitchCard';
import AccessNotice from '$features/access/components/AccessNotice';
import { usePopup } from '$features/popup/popup.context';
import { useTranslator } from '$i18n/translator';
import { ActivityReaction } from '$lib/plans/plan.types';
import { REST_MS } from '$lib/runs/run-state.utils';
import { SECOND_MS } from '$lib/time.utils';

import { usePlan } from '../plan.context';
import PlanPage from './PlanPage';

const LONGEST_LIMIT = 9999;
const REACTIONS = [
  ActivityReaction.RESUME,
  ActivityReaction.STOP,
  ActivityReaction.NONE,
];

type StopPagePropsType = {
  onBack: () => void;
};

const StopPage = ({
  onBack,
}: StopPagePropsType) => {
  const {
    change,
    plan: {
      activity,
      isHoldingOnTrouble,
      limit,
    },
  } = usePlan();
  const {
    isOnlyRefreshed,
    run,
  } = usePopup();
  const {
    rich,
    text,
  } = useTranslator();
  const reloads = run?.reloads ?? 0;

  return (
    <PlanPage onBack={onBack} title={text('stop.title')}>
      <SwitchCard
        isOn={limit.isOn}
        onChange={(isOn) => {
          change((plan) => ({
            ...plan,
            limit: {
              // ! Already reached, it would end the timer before the number can be changed.
              count: isOn && reloads >= plan.limit.count ? reloads + plan.limit.count : plan.limit.count,
              isOn,
            },
          }));
        }}
        text={text('stop.limit.text')}
        title={text('stop.limit')}
      />
      {limit.isOn && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          {rich('stop.limit.after', {
            count: limit.count,
            field: (
              <NumberField
                key="field"
                label={text('stop.limit.count')}
                maximum={reloads + LONGEST_LIMIT}
                minimum={1}
                onChange={(count) => {
                  change((plan) => ({
                    ...plan,
                    limit: {
                      ...plan.limit,
                      count,
                    },
                  }));
                }}
                value={limit.count}
              />
            ),
          })}
        </div>
      )}
      {isOnlyRefreshed && <AccessNotice missing="access.missing.stop" />}
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[13px]/4.5 font-semibold">{text('stop.activity')}</legend>
        {REACTIONS.map((reaction) => (
          <OptionCard
            isChecked={activity === reaction}
            key={reaction}
            name="activity"
            onSelect={() => {
              change((plan) => ({
                ...plan,
                activity: reaction,
              }));
            }}
            text={rich(`stop.activity.${reaction}.text`, {
              seconds: REST_MS / SECOND_MS,
            })}
            title={text(`stop.activity.${reaction}`)}
          />
        ))}
      </fieldset>
      <SwitchCard
        isOn={isHoldingOnTrouble}
        onChange={(isOn) => {
          change((plan) => ({
            ...plan,
            isHoldingOnTrouble: isOn,
          }));
        }}
        text={text('stop.trouble.text')}
        title={text('stop.trouble')}
      />
    </PlanPage>
  );
};

export default StopPage;
