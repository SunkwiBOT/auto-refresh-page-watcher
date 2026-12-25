import { useQueryClient } from '@tanstack/react-query';
import { Ban, Unplug } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import { browser } from 'wxt/browser';

import EmptyState from '$components/common/EmptyState';
import AlertsPage from '$features/alerts/components/AlertsPage';
import FailureView from '$features/app/components/FailureView';
import {
  useAccess,
  usePlanAtFirst,
  useTab,
  useTabEvents,
} from '$features/app/hooks/useTabQueries';
import PlanProvider from '$features/plan/components/PlanProvider';
import TabsPage from '$features/tabs/components/TabsPage';
import { readFailure } from '$hooks/useReport';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import { plansItem } from '$lib/plans/plans';
import { endedRunsItem, runsItem } from '$lib/runs/runs';
import type { TabType } from '$lib/tab/tab.types';

import usePopupPort from '../hooks/usePopupPort';
import {
  plainSitesItem,
  returnViewItem,
  type ReturnViewType,
} from '../popup-state';
import { PopupView } from '../popup-view.constants';
import SiteHeader from './SiteHeader';
import TabView from './TabView';

type RestrictedViewPropsType = {
  tab: TabType;
};

const RestrictedView = ({
  tab,
}: RestrictedViewPropsType) => {
  const {
    text,
  } = useTranslator();
  const [
    view,
    setView,
  ] = useState(PopupView.MAIN);

  const back = (): void => {
    setView(PopupView.MAIN);
  };

  if (view === PopupView.TABS) {
    return <TabsPage onBack={back} tab={tab} />;
  }

  if (view === PopupView.ALERTS) {
    return <AlertsPage isPrivate={tab.isPrivate} onBack={back} />;
  }

  return (
    <>
      <SiteHeader
        initialOf={null}
        isPrivate={tab.isPrivate}
        onOpen={setView}
        status={text('status.restricted')}
        title={browser.runtime.getManifest().name}
      />
      <EmptyState icon={Ban} text={text('restricted.text')} title={text('restricted.title')} />
    </>
  );
};

type ReadFailurePropsType = {
  error: unknown;
};

const ReadFailure = ({
  error,
}: ReadFailurePropsType) => {
  const client = useQueryClient();

  return (
    <FailureView
      failure={readFailure(error)}
      onRetry={() => {
        void client.refetchQueries({
          type: 'active',
        });
      }}
    />
  );
};

type LoadedTabPropsType = {
  returnView: ReturnViewType | null;
  tab: TabType;
};

const LoadedTab = ({
  returnView,
  tab: shownTab,
}: LoadedTabPropsType) => {
  const {
    tabId,
  } = shownTab;
  const runs = useStorageItem(runsItem);
  const endedRuns = useStorageItem(endedRunsItem);
  const plans = useStorageItem(plansItem);
  const plainSites = useStorageItem(plainSitesItem);
  const run = runs?.[tabId];
  const isRunning = run !== undefined;
  // ! Firefox hides the address of a page that is only refreshed once it has done so.
  const address = shownTab.address ?? (shownTab.fileName === null ? run?.address : null) ?? null;
  const tab = useMemo(() => ({
    ...shownTab,
    address,
  }), [
    address,
    shownTab,
  ]);
  const {
    data: hasAccess,
    error: accessError,
  } = useAccess(address);
  const [
    visit,
    setVisit,
  ] = useState({
    address,
    isRunning,
    number: 0,
  });
  const {
    data: plan,
    error: planError,
  } = usePlanAtFirst(tabId, visit.number);
  const error = accessError ?? planError;

  // ! A site may change its address at each refresh: the timer, its settings and what is being typed stay.
  if (runs && (visit.address !== address || visit.isRunning !== isRunning)) {
    setVisit({
      address,
      isRunning,
      number: visit.isRunning || isRunning ? visit.number : visit.number + 1,
    });
  }

  if (error) {
    return <ReadFailure error={error} />;
  }

  if (!runs || !endedRuns || !plans || !plainSites || hasAccess === undefined || !plan) {
    return null;
  }

  return (
    <PlanProvider
      address={address}
      initialPlan={plan}
      isPrivate={tab.isPrivate}
      isRunning={isRunning}
      key={visit.number}
      tabId={tabId}
    >
      <TabView
        ended={endedRuns[tabId]}
        hasAccess={hasAccess}
        initialView={returnView?.tabId === tabId ? returnView.view : PopupView.MAIN}
        isAutoStarted={!tab.isPrivate && address !== null && plans[address]?.isAutoStarted === true}
        plainSites={plainSites}
        run={run}
        tab={tab}
      />
    </PlanProvider>
  );
};

type PopupAppPropsType = {
  // ! `null` follows the tab shown in this window.
  tabId: number | null;
};

const PopupApp = ({
  tabId,
}: PopupAppPropsType) => {
  const {
    text,
  } = useTranslator();
  const {
    data: tab,
    error,
  } = useTab(tabId);
  const [
    returnView,
    setReturnView,
  ] = useState<ReturnViewType | null | undefined>();

  useTabEvents(tab?.tabId);
  usePopupPort();

  useEffect(() => {
    void returnViewItem.getValue().then((view) => {
      setReturnView((known) => known ?? view);

      return returnViewItem.removeValue();
    });
  }, []);

  if (tab === undefined && error) {
    return <ReadFailure error={error} />;
  }

  if (tab === undefined || returnView === undefined) {
    return null;
  }

  if (tab && !tab.isRestricted) {
    return <LoadedTab key={tab.tabId} returnView={returnView} tab={tab} />;
  }

  return (
    <main className="flex h-full min-h-0 flex-col">
      {tab
        ? <RestrictedView tab={tab} />
        : <EmptyState icon={Unplug} text={text('closed.text')} title={text('closed.title')} />}
    </main>
  );
};

export default PopupApp;
