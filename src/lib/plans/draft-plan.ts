import { storage } from 'wxt/utils/storage';

import type { PlanType } from './plan.types';

// ! Open as long as the popup is: Chrome drops all that a closing popup sends, so the background follows its end.
export const POPUP_PORT = 'popup';

type DraftPlanType = {
  address: string | null;
  plan: PlanType;
  tabId: number;
};

// ! The settings as they would be if the entry under way in the popup ended now.
export const draftPlanItem = storage.defineItem<DraftPlanType | null>('session:draft-plan', {
  fallback: null,
});

export const takeDraftPlan = async (): Promise<DraftPlanType | null> => {
  const draft = await draftPlanItem.getValue();

  await draftPlanItem.removeValue();

  return draft;
};
