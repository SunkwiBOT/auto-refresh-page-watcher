import Notice from '$components/common/Notice';
import Section from '$components/common/Section';
import Segmented from '$components/common/Segmented';
import SwitchCard from '$components/common/SwitchCard';
import AccessNotice from '$features/access/components/AccessNotice';
import { usePopup } from '$features/popup/popup.context';
import { PopupView } from '$features/popup/popup-view.constants';
import { useTranslator } from '$i18n/translator';
import {
  ClickMoment,
  type ClickType,
  PickPurpose,
} from '$lib/plans/plan.types';
import { isPickedOn, isWatching } from '$lib/plans/plan.utils';

import { usePlan } from '../plan.context';
import PickedElement from './PickedElement';
import PlanPage from './PlanPage';

const MOMENTS = [
  ClickMoment.ALERT,
  ClickMoment.RELOAD,
];

type ClickPagePropsType = {
  onBack: () => void;
};

const ClickPage = ({
  onBack,
}: ClickPagePropsType) => {
  const {
    change,
    plan: {
      click,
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

  const changeClick = (next: Partial<ClickType>): void => {
    change((plan) => ({
      ...plan,
      click: {
        ...plan.click,
        ...next,
      },
    }));
  };

  return (
    <PlanPage onBack={onBack} title={text('click.title')}>
      <SwitchCard
        isOn={click.isOn}
        onChange={(isOn) => {
          changeClick({
            isOn,
          });
        }}
        text={text('click.on.text')}
        title={text('click.on')}
      />
      {click.isOn && (
        <>
          {isOnlyRefreshed && <AccessNotice missing="access.missing" />}
          <Section title={text('click.target')}>
            <PickedElement
              action={text('click.choose')}
              element={click.target}
              emptyText={text('click.nothing')}
              onRemove={() => {
                changeClick({
                  target: null,
                });
              }}
              purpose={PickPurpose.CLICK}
              view={PopupView.CLICK}
            />
            {click.target === null && <Notice>{text('click.nothing.text')}</Notice>}
            {click.target && address !== null && !isPickedOn(click.target, address) && (
              <Notice>{text('click.elsewhere')}</Notice>
            )}
          </Section>
          <Section title={text('click.moment')}>
            <Segmented
              label={text('click.moment')}
              onChange={(moment) => {
                changeClick({
                  moment,
                });
              }}
              options={MOMENTS.map((value) => ({
                label: text(`click.moment.${value}`),
                value,
              }))}
              value={click.moment}
            />
            {click.moment === ClickMoment.ALERT && address !== null && !isWatching(watch, address) && (
              <Notice>{text(watch.isOn ? 'click.noAlert.nothing' : 'click.noAlert')}</Notice>
            )}
          </Section>
        </>
      )}
    </PlanPage>
  );
};

export default ClickPage;
