import Notice from '$components/common/Notice';
import Section from '$components/common/Section';
import Segmented from '$components/common/Segmented';
import SwitchCard from '$components/common/SwitchCard';
import AccessNotice from '$features/access/components/AccessNotice';
import NotificationNotice from '$features/access/components/NotificationNotice';
import { usePopup } from '$features/popup/popup.context';
import { PopupView } from '$features/popup/popup-view.constants';
import { useTranslator } from '$i18n/translator';
import {
  AlertReaction,
  PickPurpose,
  WatchMode,
  type WatchType,
} from '$lib/plans/plan.types';
import { isPickedOn } from '$lib/plans/plan.utils';

import { usePlan } from '../plan.context';
import PickedElement from './PickedElement';
import PlanPage from './PlanPage';
import WordsField from './WordsField';

const MODES = [
  WatchMode.APPEAR,
  WatchMode.GONE,
  WatchMode.CHANGE,
];
const REACTIONS = [
  AlertReaction.STOP,
  AlertReaction.CONTINUE,
];

type WatchPagePropsType = {
  onBack: () => void;
};

const WatchPage = ({
  onBack,
}: WatchPagePropsType) => {
  const {
    change,
    plan: {
      watch,
    },
  } = usePlan();
  const {
    isOnlyRefreshed,
    tab: {
      address,
    },
  } = usePopup();
  const {
    text,
  } = useTranslator();

  const changeWatch = (next: Partial<WatchType>): void => {
    change((plan) => ({
      ...plan,
      watch: {
        ...plan.watch,
        ...next,
      },
    }));
  };

  return (
    <PlanPage onBack={onBack} title={text('watch.title')}>
      <SwitchCard
        isOn={watch.isOn}
        onChange={(isOn) => {
          changeWatch({
            isOn,
          });
        }}
        text={text('watch.on.text')}
        title={text('watch.on')}
      />
      {watch.isOn && (
        <>
          {isOnlyRefreshed ? <AccessNotice missing="access.missing" /> : <NotificationNotice />}
          <Section title={text('watch.mode')}>
            <Segmented
              label={text('watch.mode')}
              onChange={(mode) => {
                changeWatch({
                  mode,
                });
              }}
              options={MODES.map((value) => ({
                label: text(`watch.mode.${value}`),
                value,
              }))}
              value={watch.mode}
            />
          </Section>
          {watch.mode !== WatchMode.CHANGE && (
            <WordsField
              onChange={(update) => {
                change((plan) => ({
                  ...plan,
                  watch: {
                    ...plan.watch,
                    words: update(plan.watch.words),
                  },
                }));
              }}
              words={watch.words}
            />
          )}
          <Section title={text('watch.area')}>
            <PickedElement
              action={text('watch.area.choose')}
              element={watch.area}
              emptyText={text('watch.area.page')}
              onRemove={() => {
                changeWatch({
                  area: null,
                });
              }}
              purpose={PickPurpose.AREA}
              view={PopupView.WATCH}
            />
            {watch.area && address !== null && !isPickedOn(watch.area, address) && (
              <Notice>{text('watch.area.elsewhere')}</Notice>
            )}
          </Section>
          <Section title={text('watch.alert')}>
            <SwitchCard
              isOn={watch.hasSound}
              onChange={(hasSound) => {
                changeWatch({
                  hasSound,
                });
              }}
              title={text('watch.sound')}
            />
            <SwitchCard
              isOn={watch.isBringingForward}
              onChange={(isBringingForward) => {
                changeWatch({
                  isBringingForward,
                });
              }}
              title={text('watch.forward')}
            />
            {watch.mode === WatchMode.APPEAR && (
              <SwitchCard
                isOn={watch.isHighlighting}
                onChange={(isHighlighting) => {
                  changeWatch({
                    isHighlighting,
                  });
                }}
                title={text('watch.highlight')}
              />
            )}
            <Segmented
              label={text('watch.after')}
              onChange={(after) => {
                changeWatch({
                  after,
                });
              }}
              options={REACTIONS.map((value) => ({
                label: text(`watch.after.${value}`),
                value,
              }))}
              value={watch.after}
            />
          </Section>
        </>
      )}
    </PlanPage>
  );
};

export default WatchPage;
