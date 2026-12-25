import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import BottomBar from '$components/common/BottomBar';
import Button, { ButtonVariant } from '$components/common/Button';
import ScrollArea from '$components/common/ScrollArea';
import AccessRequest from '$features/access/components/AccessRequest';
import AlertsPage from '$features/alerts/components/AlertsPage';
import { useApp } from '$features/app/app.context';
import ClickPage from '$features/plan/components/ClickPage';
import OptionsPage from '$features/plan/components/OptionsPage';
import SchedulePage from '$features/plan/components/SchedulePage';
import StopPage from '$features/plan/components/StopPage';
import WatchPage from '$features/plan/components/WatchPage';
import { usePlan } from '$features/plan/plan.context';
import TabsPage from '$features/tabs/components/TabsPage';
import RunButtons from '$features/timer/components/RunButtons';
import {
  describeEnd,
  isEndShown,
  readStatus,
} from '$features/timer/run-status.utils';
import useHandler from '$hooks/useHandler';
import useReport from '$hooks/useReport';
import { useTranslator } from '$i18n/translator';
import { PendingRequest, type PendingRequestType } from '$lib/runs/pending-request.types';
import type { EndedRunType, RunType } from '$lib/runs/run.types';
import { readSite } from '$lib/site/site.utils';
import type { TabType } from '$lib/tab/tab.types';

import { PopupContext, type PopupContextType } from '../popup.context';
import { plainSitesItem } from '../popup-state';
import { PopupView } from '../popup-view.constants';
import { toOpenerId } from '../popup-view.utils';
import MainView from './MainView';
import SiteHeader from './SiteHeader';

type QuestionType = {
  request: PendingRequestType | null;
};

type TabViewPropsType = {
  ended: EndedRunType | undefined;
  hasAccess: boolean;
  initialView: PopupView;
  isAutoStarted: boolean;
  plainSites: string[];
  run: RunType | undefined;
  tab: TabType;
};

const TabView = ({
  ended,
  hasAccess,
  initialView,
  isAutoStarted,
  plainSites,
  run: timer,
  tab,
}: TabViewPropsType) => {
  const {
    engine,
  } = useApp();
  const translator = useTranslator();
  const {
    text,
  } = translator;
  const {
    run,
  } = useReport();
  const {
    finish,
  } = usePlan();
  const [
    view,
    setView,
  ] = useState(initialView);
  const [
    question,
    setQuestion,
  ] = useState<QuestionType | null>(null);
  const shownView = useRef(view);
  const {
    address,
    fileName,
    isPrivate,
    tabId,
  } = tab;
  const host = readSite(address)?.host ?? null;
  // ! Without a host there is no site to ask for: « Start » only refreshes.
  const isPlain = host === null || plainSites.includes(host);
  // ! Before the user chose, « Start » asks for the access: nothing to warn about yet.
  const isOnlyRefreshed = host === null || (!hasAccess && (isPlain || timer !== undefined));
  const isStarting = question?.request?.kind === PendingRequest.START;
  const isAsking = question !== null && !hasAccess && !(isStarting && timer);

  if (question !== null && !isAsking) {
    setQuestion(null);
  }

  useLayoutEffect(() => {
    if (view === PopupView.MAIN) {
      document.querySelector<HTMLElement>(`#${toOpenerId(shownView.current)}`)?.focus();
    }

    shownView.current = view;
  }, [
    view,
  ]);

  const back = useHandler(() => {
    if (isAsking) {
      setQuestion(null);
    } else {
      setView(PopupView.MAIN);
    }
  });

  const goBackOnEscape = useHandler((event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented && (isAsking || view !== PopupView.MAIN)) {
      event.preventDefault();
      back();
    }
  });

  // ! On the document: after a press beside the controls, nothing in the page has the focus.
  useEffect(() => {
    document.addEventListener('keydown', goBackOnEscape);

    return () => {
      document.removeEventListener('keydown', goBackOnEscape);
    };
  }, [
    goBackOnEscape,
  ]);

  const context = useMemo<PopupContextType>(() => ({
    askAccess: (request) => {
      setQuestion({
        request,
      });
    },
    canAskAccess: !hasAccess && fileName === null,
    hasAccess,
    isAutoStarted,
    isOnlyRefreshed,
    open: setView,
    run: timer,
    tab,
  }), [
    fileName,
    hasAccess,
    isAutoStarted,
    isOnlyRefreshed,
    tab,
    timer,
  ]);

  const start = async (): Promise<void> => {
    await finish();

    if (hasAccess || isPlain) {
      await run('Starting the timer', () => engine.start(tabId));
    } else {
      setQuestion({
        request: {
          kind: PendingRequest.START,
          tabId,
        },
      });
    }
  };

  const startPlain = async (): Promise<void> => {
    if (await run('Starting the timer', () => engine.start(tabId)) && host !== null) {
      await plainSitesItem.setValue([
        ...plainSites,
        host,
      ]);
    }
  };

  const readContent = (): ReactNode => {
    switch (view) {
      case PopupView.ALERTS:
        return <AlertsPage isPrivate={isPrivate} onBack={back} />;
      case PopupView.CLICK:
        return <ClickPage onBack={back} />;
      case PopupView.MAIN:
        return <MainView />;
      case PopupView.OPTIONS:
        return <OptionsPage onBack={back} />;
      case PopupView.SCHEDULE:
        return <SchedulePage onBack={back} />;
      case PopupView.STOP:
        return <StopPage onBack={back} />;
      case PopupView.TABS:
        return <TabsPage onBack={back} tab={tab} />;
      case PopupView.WATCH:
        return <WatchPage onBack={back} />;
    }
  };

  const readHeadStatus = (): ReactNode => {
    if (timer) {
      return text(readStatus(timer.state));
    }

    return ended && isEndShown(ended, address) ? describeEnd(ended, translator) : text('status.stopped');
  };

  return (
    <PopupContext value={context}>
      <main className="flex h-full min-h-0 flex-col">
        {(isAsking || view === PopupView.MAIN) && (
          <SiteHeader
            initialOf={host ?? fileName}
            isPrivate={isPrivate}
            onOpen={(next) => {
              setQuestion(null);
              setView(next);
            }}
            status={readHeadStatus()}
            title={host ?? fileName ?? text('status.hiddenAddress')}
          />
        )}
        {isAsking
          ? (
              <>
                <ScrollArea className="min-h-0 flex-1" hasAutoScrollbar={true}>
                  <AccessRequest
                    address={address}
                    isPrivate={isPrivate}
                    onPlain={isStarting
                      ? () => {
                          void startPlain();
                        }
                      : null}
                    request={question.request}
                  />
                </ScrollArea>
                <BottomBar>
                  <Button onClick={back} variant={ButtonVariant.OUTLINE}>{text('action.back')}</Button>
                </BottomBar>
              </>
            )
          : readContent()}
        {!isAsking && view !== PopupView.TABS && view !== PopupView.ALERTS && (
          <RunButtons
            onStart={() => {
              void start();
            }}
            run={timer}
            tabId={tabId}
          />
        )}
      </main>
    </PopupContext>
  );
};

export default TabView;
