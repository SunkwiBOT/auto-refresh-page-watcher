import { useQuery } from '@tanstack/react-query';

import { QueryKey } from '$features/app/query-keys.constants';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import {
  hasAccess,
  listGrantedOrigins,
  revokeAccess,
} from '$lib/access/access';
import { ALL_SITES_PATTERN } from '$lib/access/access.constants';

import RemovableList from './RemovableList';
import SettingsCard from './SettingsCard';

const toLabel = (origin: string): string => origin.replace(/^\*:\/\/(?:\*\.)?/u, '').replace(/\/\*$/u, '');

const AccessCard = () => {
  const {
    rich,
    text,
  } = useTranslator();
  const {
    done,
    run,
    warn,
  } = useReport();
  const {
    data: origins,
  } = useQuery({
    queryFn: listGrantedOrigins,
    queryKey: [
      QueryKey.ORIGINS,
    ],
  });

  const remove = async (origin: string, label: string): Promise<void> => {
    await run('Removing an access', async () => {
      const isRemoved = await revokeAccess(origin);

      if (!await hasAccess([
        origin,
      ])) {
        done('toast.accessRemoved.title', origin === ALL_SITES_PATTERN
          ? text('toast.accessAllRemoved.text')
          : rich('toast.accessRemoved.text', {
              site: label,
            }));
      } else if (isRemoved || await hasAccess([
        ALL_SITES_PATTERN,
      ])) {
        warn('toast.accessKept.title', rich('toast.accessKept.text', {
          site: label,
        }));
      } else {
        throw new Error('The browser kept the access.');
      }
    });
  };

  return (
    <SettingsCard text={text('settings.access.text')} title={text('settings.access')}>
      <RemovableList
        emptyText={text('settings.access.empty')}
        items={origins?.map((origin) => ({
          id: origin,
          label: origin === ALL_SITES_PATTERN ? text('settings.access.all') : toLabel(origin),
          warning: null,
        }))}
        onRemove={(origin, label) => {
          void remove(origin, label);
        }}
        removeLabel={text('settings.access.remove')}
      />
    </SettingsCard>
  );
};

export default AccessCard;
