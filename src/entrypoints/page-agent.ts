import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';

import { startPageAgent } from '$lib/page/agent/page-agent';

const STARTED = Symbol.for('auto-refresh-page-watcher');

// ! Injected whenever the background is not sure it is there.
export default defineUnlistedScript(() => {
  if (!(STARTED in globalThis)) {
    Object.assign(globalThis, {
      [STARTED]: true,
    });
    startPageAgent();
  }
});
