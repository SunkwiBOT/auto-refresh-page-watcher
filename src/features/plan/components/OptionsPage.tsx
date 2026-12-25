import SwitchCard from '$components/common/SwitchCard';
import AccessNotice from '$features/access/components/AccessNotice';
import { useApp } from '$features/app/app.context';
import { usePopup } from '$features/popup/popup.context';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import { PendingRequest } from '$lib/runs/pending-request.types';

import { usePlan } from '../plan.context';
import PlanPage from './PlanPage';

type OptionsPagePropsType = {
  onBack: () => void;
};

const OptionsPage = ({
  onBack,
}: OptionsPagePropsType) => {
  const {
    engine,
  } = useApp();
  const {
    askAccess,
    hasAccess,
    isAutoStarted,
    tab: {
      address,
      fileName,
      isPrivate,
    },
  } = usePopup();
  const {
    change,
    finish,
    plan: {
      isCacheSkipped,
      isKeepingAwake,
    },
  } = usePlan();
  const {
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();

  const readAutoStartText = (): string => {
    if (isPrivate) {
      return text('options.autoStart.private');
    }

    if (fileName !== null) {
      return text('access.impossible');
    }

    return text(address === null ? 'options.autoStart.hidden' : 'options.autoStart.text');
  };

  const changeAutoStart = async (isOn: boolean): Promise<void> => {
    if (address === null) {
      return;
    }

    await finish();

    if (isOn && !hasAccess) {
      askAccess({
        address,
        kind: PendingRequest.AUTO_START,
      });
    } else {
      await run('Changing the automatic start', () => engine.setAutoStart(address, isOn));
    }
  };

  return (
    <PlanPage onBack={onBack} title={text('options.title')}>
      {isAutoStarted && !hasAccess && <AccessNotice missing="access.missing.autoStart" />}
      <SwitchCard
        isDisabled={isPrivate || address === null}
        isOn={isAutoStarted}
        onChange={(isOn) => {
          void changeAutoStart(isOn);
        }}
        text={readAutoStartText()}
        title={text('options.autoStart')}
      />
      <SwitchCard
        isOn={isCacheSkipped}
        onChange={(isOn) => {
          change((plan) => ({
            ...plan,
            isCacheSkipped: isOn,
          }));
        }}
        text={text('options.cache.text')}
        title={text('options.cache')}
      />
      {!import.meta.env.FIREFOX && (
        <SwitchCard
          isOn={isKeepingAwake}
          onChange={(isOn) => {
            change((plan) => ({
              ...plan,
              isKeepingAwake: isOn,
            }));
          }}
          text={text('options.awake.text')}
          title={text('options.awake')}
        />
      )}
    </PlanPage>
  );
};

export default OptionsPage;
