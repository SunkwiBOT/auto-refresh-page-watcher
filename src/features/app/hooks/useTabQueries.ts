import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useEffect } from 'react';
import { type Browser, browser } from 'wxt/browser';

import { canNotify, hasAccess } from '$lib/access/access';
import { ALL_SITES_PATTERN } from '$lib/access/access.constants';
import type { PlanType } from '$lib/plans/plan.types';
import { readSite, toHostPatterns } from '$lib/site/site.utils';
import type { TabType } from '$lib/tab/tab.types';

import { useApp } from '../app.context';
import { QueryKey } from '../query-keys.constants';
import usePermissionEvents from './usePermissionEvents';

export const useTab = (tabId: number | null): UseQueryResult<TabType | null> => {
  const {
    engine,
  } = useApp();

  return useQuery({
    queryFn: () => engine.readTab(tabId),
    queryKey: [
      QueryKey.TAB,
      tabId,
    ],
  });
};

// ! Read once for each visit: the window then holds its own edits.
export const usePlanAtFirst = (tabId: number, visit: number): UseQueryResult<PlanType> => {
  const {
    engine,
  } = useApp();

  return useQuery({
    gcTime: 0,
    queryFn: () => engine.readPlan(tabId),
    queryKey: [
      QueryKey.PLAN,
      tabId,
      visit,
    ],
    staleTime: Infinity,
  });
};

export const useAccess = (address: string | null): UseQueryResult<boolean> => {
  const site = readSite(address);
  const origins = site
    ? toHostPatterns(site)
    : [
        ALL_SITES_PATTERN,
      ];

  return useQuery({
    // ! Without an answer the whole window would go, with what is being typed.
    placeholderData: keepPreviousData,
    queryFn: () => hasAccess(origins),
    queryKey: [
      QueryKey.ACCESS,
      origins,
    ],
  });
};

// ! Read again with each new list. The place of a tab needs no access, unlike its address.
export const useOpenTabs = (tabIds: number[]): Browser.tabs.Tab[] | undefined => useQuery({
  placeholderData: keepPreviousData,
  queryFn: () => browser.tabs.query({}),
  queryKey: [
    QueryKey.PLACES,
    tabIds,
  ],
}).data;

export const useCanNotify = (): boolean | undefined => useQuery({
  queryFn: canNotify,
  queryKey: [
    QueryKey.NOTIFICATIONS,
  ],
}).data;

export const useTabEvents = (tabId: number | undefined): void => {
  const client = useQueryClient();

  usePermissionEvents();

  useEffect(() => {
    // ! Until the tab is known, any may be the one: its page may be arriving right now.
    const isShown = (changedId: number): boolean => tabId === undefined || changedId === tabId;

    const refreshTab = (): void => {
      void client.invalidateQueries({
        queryKey: [
          QueryKey.TAB,
        ],
      });
    };

    const onUpdated = (updatedId: number, {
      status,
      url,
    }: Browser.tabs.OnUpdatedInfo): void => {
      if (isShown(updatedId) && (status === 'complete' || url !== undefined)) {
        refreshTab();
      }
    };

    const onRemoved = (removedId: number): void => {
      if (isShown(removedId)) {
        refreshTab();
      }
    };

    browser.tabs.onActivated.addListener(refreshTab);
    browser.tabs.onUpdated.addListener(onUpdated);
    browser.tabs.onRemoved.addListener(onRemoved);

    return () => {
      browser.tabs.onActivated.removeListener(refreshTab);
      browser.tabs.onUpdated.removeListener(onUpdated);
      browser.tabs.onRemoved.removeListener(onRemoved);
    };
  }, [
    client,
    tabId,
  ]);
};
