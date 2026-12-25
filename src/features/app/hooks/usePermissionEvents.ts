import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { browser } from 'wxt/browser';

import { QueryKey } from '../query-keys.constants';

// ! All that is read may depend on an access, except the settings being edited.
const usePermissionEvents = (): void => {
  const client = useQueryClient();

  useEffect(() => {
    const refresh = (): void => {
      void client.invalidateQueries({
        predicate: ({
          queryKey: [
            key,
          ],
        }) => key !== QueryKey.PLAN,
      });
    };

    browser.permissions.onAdded.addListener(refresh);
    browser.permissions.onRemoved.addListener(refresh);

    return () => {
      browser.permissions.onAdded.removeListener(refresh);
      browser.permissions.onRemoved.removeListener(refresh);
    };
  }, [
    client,
  ]);
};

export default usePermissionEvents;
