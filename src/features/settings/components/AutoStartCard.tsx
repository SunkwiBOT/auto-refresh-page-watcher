import { useQuery } from '@tanstack/react-query';

import { toShortAddress } from '$features/app/address-names.utils';
import { useApp } from '$features/app/app.context';
import { QueryKey } from '$features/app/query-keys.constants';
import useReport from '$hooks/useReport';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import { isAddressAllowed } from '$lib/access/site-access';
import { plansItem } from '$lib/plans/plans';

import RemovableList from './RemovableList';
import SettingsCard from './SettingsCard';

// ! The access of a site may be removed after its page was added.
const listRefused = async (addresses: string[]): Promise<string[]> => {
  const answers = await Promise.all(addresses.map((address) => isAddressAllowed(address)));

  return addresses.filter((_, index) => answers[index] === false);
};

const AutoStartCard = () => {
  const {
    engine,
  } = useApp();
  const {
    rich,
    text,
  } = useTranslator();
  const {
    done,
    run,
  } = useReport();
  const plans = useStorageItem(plansItem);
  const addresses = Object.keys(plans ?? {}).filter((address) => plans?.[address]?.isAutoStarted).toSorted();

  const {
    data: refused,
  } = useQuery({
    queryFn: () => listRefused(addresses),
    queryKey: [
      QueryKey.REFUSED,
      addresses,
    ],
  });

  const remove = async (address: string, label: string): Promise<void> => {
    if (await run('Changing the automatic start', () => engine.setAutoStart(address, false))) {
      done('toast.autoStartRemoved.title', rich('toast.autoStartRemoved.text', {
        address: label,
      }));
    }
  };

  return (
    <SettingsCard text={text('settings.autoStart.text')} title={text('settings.autoStart')}>
      <RemovableList
        emptyText={text('settings.autoStart.empty')}
        items={plans
          ? addresses.map((address) => ({
              id: address,
              label: toShortAddress(address),
              warning: refused?.includes(address) === true ? text('settings.autoStart.refused') : null,
            }))
          : undefined}
        onRemove={(address, label) => {
          void remove(address, label);
        }}
        removeLabel={text('settings.autoStart.remove')}
      />
    </SettingsCard>
  );
};

export default AutoStartCard;
