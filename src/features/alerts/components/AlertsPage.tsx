import { Bell, Trash } from 'lucide-react';

import BottomBar from '$components/common/BottomBar';
import Button, { ButtonVariant } from '$components/common/Button';
import EmptyState from '$components/common/EmptyState';
import PageHeading from '$components/common/PageHeading';
import ScrollArea from '$components/common/ScrollArea';
import { nameAddresses } from '$features/app/address-names.utils';
import { useApp } from '$features/app/app.context';
import useReport from '$hooks/useReport';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import { alertsItem } from '$lib/alerts/alerts';

import AlertRow from './AlertRow';

type AlertsPagePropsType = {
  isPrivate: boolean;
  onBack: () => void;
};

const AlertsPage = ({
  isPrivate,
  onBack,
}: AlertsPagePropsType) => {
  const {
    confirm,
    engine,
  } = useApp();
  const {
    text,
  } = useTranslator();
  const {
    run,
  } = useReport();
  const alerts = useStorageItem(alertsItem);
  const nameAddress = nameAddresses((alerts ?? []).map(({
    address,
  }) => address));
  const title = text('alerts.title');

  return (
    <>
      <PageHeading onBack={onBack} title={title} />
      <ScrollArea
        className="min-h-0 flex-1"
        hasAutoScrollbar={true}
        region={{
          'aria-label': title,
        }}
      >
        {alerts && alerts.length > 0 && (
          <ul>
            {alerts.map((alert) => (
              <AlertRow alert={alert} key={alert.id} place={nameAddress(alert.address) ?? text('status.hiddenAddress')} />
            ))}
          </ul>
        )}
        {alerts?.length === 0 && (
          <EmptyState
            icon={Bell}
            text={text(isPrivate ? 'alerts.empty.private' : 'alerts.empty.text')}
            title={text('alerts.empty.title')}
          />
        )}
      </ScrollArea>
      {alerts && alerts.length > 0 && (
        <BottomBar>
          <Button
            className="min-h-9.5"
            icon={Trash}
            onClick={() => {
              confirm({
                description: text('alerts.clear.text'),
                icon: Trash,
                label: text('alerts.clear.confirm'),
                pendingLabel: text('alerts.clear.pending'),
                run: () => run('Emptying the alert log', () => engine.clearAlerts()),
                title: text('alerts.clear.title'),
              });
            }}
            variant={ButtonVariant.DANGER}
          >
            {text('alerts.clear')}
          </Button>
        </BottomBar>
      )}
    </>
  );
};

export default AlertsPage;
