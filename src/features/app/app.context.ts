import { createContext, use } from 'react';

import type { ConfirmationType } from '$components/common/ConfirmDialog';
import type { EngineType } from '$lib/engine/engine.types';
import type { SettingsType } from '$lib/settings/settings';

export enum Surface {
  OPTIONS = 'options',
  POPUP = 'popup',
}

export type AppContextType = {
  confirm: (confirmation: ConfirmationType) => void;
  engine: EngineType;
  settings: SettingsType;
  surface: Surface;
};

export const AppContext = createContext<AppContextType | null>(null);

export const useApp = (): AppContextType => {
  const context = use(AppContext);

  if (!context) {
    throw new Error('useApp is called outside AppRoot.');
  }

  return context;
};
