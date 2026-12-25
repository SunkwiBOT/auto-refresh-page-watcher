import { createContext, use } from 'react';

import type { PendingRequestType } from '$lib/runs/pending-request.types';
import type { RunType } from '$lib/runs/run.types';
import type { TabType } from '$lib/tab/tab.types';

import type { PopupView } from './popup-view.constants';

export type PopupContextType = {
  // ! With what the background does once the access is given, `null` for nothing.
  askAccess: (request: PendingRequestType | null) => void;
  // ! Not on a page the browser keeps closed whatever is allowed.
  canAskAccess: boolean;
  hasAccess: boolean;
  isAutoStarted: boolean;
  // ! The page cannot be read, by the user's choice or the browser's: nothing is watched, clicked or noticed there.
  isOnlyRefreshed: boolean;
  open: (view: PopupView) => void;
  run: RunType | undefined;
  tab: TabType;
};

export const PopupContext = createContext<PopupContextType | null>(null);

export const usePopup = (): PopupContextType => {
  const context = use(PopupContext);

  if (!context) {
    throw new Error('usePopup is called outside TabView.');
  }

  return context;
};
