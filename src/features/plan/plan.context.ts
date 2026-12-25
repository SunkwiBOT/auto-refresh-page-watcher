import { createContext, use } from 'react';

import type { PlanType } from '$lib/plans/plan.types';

export type PlanContextType = {
  // ! Saved at once. It receives the latest plan: two edits may come before the window is drawn again.
  change: (update: (plan: PlanType) => PlanType) => void;
  // ! Ends the entries under way, saves the plan and gives it as it is then: the caller's own was read before that.
  finish: () => Promise<PlanType>;
  plan: PlanType;
};

export const PlanContext = createContext<PlanContextType | null>(null);

export const usePlan = (): PlanContextType => {
  const context = use(PlanContext);

  if (!context) {
    throw new Error('usePlan is called outside PlanProvider.');
  }

  return context;
};
