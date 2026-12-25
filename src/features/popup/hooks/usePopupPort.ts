import { useEffect } from 'react';
import { browser } from 'wxt/browser';

import { POPUP_PORT } from '$lib/plans/draft-plan';

const usePopupPort = (): void => {
  useEffect(() => {
    // ! The background sleeps after a while, and has to know this window again to see it close.
    const connect = (): ReturnType<typeof browser.runtime.connect> => {
      const opened = browser.runtime.connect({
        name: POPUP_PORT,
      });

      opened.onDisconnect.addListener(() => {
        port = connect();
      });

      return opened;
    };

    let port = connect();

    return () => {
      port.disconnect();
    };
  }, []);
};

export default usePopupPort;
