import { storage } from 'wxt/utils/storage';

import type { TabType } from '$lib/tab/tab.types';

import type { DurationType, PlanType } from './plan.types';
import { withoutForeignPicks } from './plan.utils';
import {
  DEFAULT_PLAN,
  memoryPlansItem,
  plansItem,
  type SavedPlanType,
} from './plans';

const PLANS_LIMIT = 200;
const PLANS_CHANGE = 'plans';

const lastDurationItem = storage.defineItem<DurationType | null>('local:last-duration', {
  fallback: null,
});

type SavedPlansType = Partial<Record<string, SavedPlanType>>;

const keepNewest = (plans: SavedPlansType): SavedPlansType => {
  const entries = Object.entries(plans);
  const dropped = entries
    .filter(([
      ,
      saved,
    ]) => saved?.isAutoStarted !== true)
    .toSorted(([
      ,
      one,
    ], [
      ,
      other,
    ]) => (one?.savedAt ?? 0) - (other?.savedAt ?? 0))
    .slice(0, Math.max(0, entries.length - PLANS_LIMIT))
    .map(([
      address,
    ]) => address);

  return Object.fromEntries(entries.filter(([
    address,
  ]) => !dropped.includes(address)));
};

const changePlans = (change: (plans: SavedPlansType) => SavedPlansType): Promise<void> =>
  navigator.locks.request(PLANS_CHANGE, async () => {
    await plansItem.setValue(keepNewest(change(await plansItem.getValue())));
  });

type PageType = Pick<TabType, 'address' | 'isPrivate' | 'tabId'>;

const TAB_END = '|';

// ! A tab of a private window may go from site to site: each address keeps its own plan.
const toMemoryKey = ({
  address,
  tabId,
}: PageType): string => `${String(tabId)}${TAB_END}${address ?? ''}`;

const changeMemoryPlans = (
  change: (plans: Partial<Record<string, PlanType>>) => Partial<Record<string, PlanType>>,
): Promise<void> => navigator.locks.request(PLANS_CHANGE, async () => {
  await memoryPlansItem.setValue(change(await memoryPlansItem.getValue()));
});

export const readLastDuration = async (): Promise<DurationType> =>
  await lastDurationItem.getValue() ?? DEFAULT_PLAN.duration;

const createPlan = async (): Promise<PlanType> => ({
  ...DEFAULT_PLAN,
  duration: await readLastDuration(),
});

export const readSavedPlan = async (address: string): Promise<SavedPlanType | null> =>
  (await plansItem.getValue())[address] ?? null;

// ! `null` for a page without settings of its own.
export const findPlan = async (page: PageType): Promise<PlanType | null> =>
  (await memoryPlansItem.getValue())[toMemoryKey(page)] ??
  (page.address === null ? null : (await readSavedPlan(page.address))?.plan ?? null);

export const readTabPlan = async (page: PageType): Promise<PlanType> => await findPlan(page) ?? createPlan();

export const keepTabPlan = async (page: PageType, plan: PlanType): Promise<void> => {
  const {
    address,
    isPrivate,
  } = page;

  if (address === null || isPrivate) {
    await changeMemoryPlans((plans) => ({
      ...plans,
      [toMemoryKey(page)]: plan,
    }));

    return;
  }

  await changePlans((plans) => ({
    ...plans,
    [address]: {
      isAutoStarted: plans[address]?.isAutoStarted ?? false,
      plan,
      savedAt: Date.now(),
    },
  }));
};

export const forgetPages = (): Promise<void> => changePlans((plans) => {
  const saved = Object.entries(plans);

  return Object.fromEntries(saved.filter(([
    ,
    page,
  ]) => page?.isAutoStarted));
});

// ! A site may have changed its address since the timer started: the next one there has the same settings.
export const keepPlanOnArrival = async (page: PageType, plan: PlanType): Promise<void> => {
  if (!await findPlan(page)) {
    await keepTabPlan(page, withoutForeignPicks(plan, page.address));
  }
};

export const setAutoStart = async (address: string, isAutoStarted: boolean): Promise<void> => {
  const created = await createPlan();

  await changePlans((plans) => ({
    ...plans,
    [address]: {
      isAutoStarted,
      plan: plans[address]?.plan ?? created,
      savedAt: Date.now(),
    },
  }));
};

export const keepLastDuration = async ({
  isPrivate,
}: TabType, duration: DurationType): Promise<void> => {
  if (!isPrivate) {
    await lastDurationItem.setValue(duration);
  }
};

const isOfTab = (key: string, tabId: number): boolean => key.startsWith(`${String(tabId)}${TAB_END}`);

export const forgetTabPlans = async (tabId: number): Promise<void> => {
  if (Object.keys(await memoryPlansItem.getValue()).some((key) => isOfTab(key, tabId))) {
    await changeMemoryPlans((plans) => Object.fromEntries(Object.entries(plans).filter(([
      key,
    ]) => !isOfTab(key, tabId))));
  }
};

export const renumberTabPlans = (former: number, next: number): Promise<void> =>
  changeMemoryPlans((plans) => Object.fromEntries(Object.entries(plans).map(([
    key,
    plan,
  ]) => [
    isOfTab(key, former) ? key.replace(`${String(former)}${TAB_END}`, `${String(next)}${TAB_END}`) : key,
    plan,
  ])));
