import {
  Layers,
  Play,
  Square,
} from 'lucide-react';
import { use } from 'react';

import BottomBar from '$components/common/BottomBar';
import Button, { ButtonVariant } from '$components/common/Button';
import EmptyState from '$components/common/EmptyState';
import PageHeading from '$components/common/PageHeading';
import ScrollArea from '$components/common/ScrollArea';
import { nameAddresses } from '$features/app/address-names.utils';
import { useApp } from '$features/app/app.context';
import { useOpenTabs } from '$features/app/hooks/useTabQueries';
import usePlanText from '$features/plan/hooks/usePlanText';
import { PlanContext } from '$features/plan/plan.context';
import useReport from '$hooks/useReport';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import type { RunType } from '$lib/runs/run.types';
import { isShownIn } from '$lib/runs/run-state.utils';
import { runsItem } from '$lib/runs/runs';
import { readSite } from '$lib/site/site.utils';
import { toTab } from '$lib/tab/tab';
import type { TabType } from '$lib/tab/tab.types';

import TabRow, { type TabRowPropsType } from './TabRow';

type TabsPagePropsType = {
  onBack: () => void;
  tab: TabType;
};

const TabsPage = ({
  onBack,
  tab: {
    address: ownAddress,
    fileName: ownFileName,
    isPrivate,
    tabId: ownTabId,
    windowId,
  },
}: TabsPagePropsType) => {
  const {
    engine,
  } = useApp();
  // ! A page of the browser has no plan.
  const planContext = use(PlanContext);
  const {
    rich,
    text,
  } = useTranslator();
  const {
    done,
    run,
    warn,
  } = useReport();
  const {
    describeRhythm,
  } = usePlanText();
  const runs = useStorageItem(runsItem);
  const listed = Object.values(runs ?? {})
    .filter((item) => item !== undefined)
    .filter((item) => isShownIn(item, isPrivate))
    .toSorted((first, second) => Number(second.tabId === ownTabId) - Number(first.tabId === ownTabId))
    .map((item) => ({
      ...item,
      // ! The popup may know the address of its tab when the timer does not.
      address: item.address ?? (item.tabId === ownTabId ? ownAddress : null),
    }));
  const openTabs = useOpenTabs(listed.map(({
    tabId,
  }) => tabId));
  const nameAddress = nameAddresses(listed.map(({
    address,
  }) => address));

  const readNames = ({
    address,
    tabId,
  }: Pick<RunType, 'address' | 'tabId'>): Pick<TabRowPropsType, 'initialOf' | 'title'> => {
    const found = openTabs?.find(({
      id,
    }) => id === tabId);
    const fileName = tabId === ownTabId ? ownFileName : (found && toTab(found)?.fileName) ?? null;
    const place = found
      ? text(found.windowId === windowId ? 'tabs.place' : 'tabs.place.elsewhere', {
          place: found.index + 1,
        })
      : text('status.hiddenAddress');

    return {
      initialOf: readSite(address)?.host ?? fileName,
      title: nameAddress(address) ?? fileName ?? place,
    };
  };

  const startAll = async (): Promise<void> => {
    const plan = await planContext?.finish();

    await run('Starting every tab of the window', async () => {
      const {
        count,
        duration,
      } = await engine.startWindow(windowId, plan?.duration ?? null);

      if (count > 0) {
        done('toast.windowStarted.title', rich('toast.windowStarted.text', {
          count,
          rhythm: <span key="rhythm">{describeRhythm(duration)}</span>,
        }));
      } else {
        warn('toast.windowIdle.title', text('toast.windowIdle.text'));
      }
    });
  };

  return (
    <>
      <PageHeading onBack={onBack} title={text('tabs.title')} />
      <ScrollArea className="min-h-0 flex-1" hasAutoScrollbar={true}>
        {listed.length > 0 && (
          <ul>
            {listed.map((item) => (
              <TabRow
                isThisTab={item.tabId === ownTabId}
                key={item.tabId}
                run={item}
                {...readNames(item)}
              />
            ))}
          </ul>
        )}
        {runs && listed.length === 0 && (
          <EmptyState icon={Layers} text={text('tabs.empty.text')} title={text('tabs.empty.title')} />
        )}
      </ScrollArea>
      <BottomBar>
        <Button
          className="min-h-9.5"
          icon={Play}
          onClick={() => {
            void startAll();
          }}
          variant={ButtonVariant.OUTLINE}
        >
          {text('tabs.startAll')}
        </Button>
        {listed.length > 0 && (
          <Button
            className="min-h-9.5"
            icon={Square}
            onClick={() => {
              void run('Stopping every timer', () => engine.stopAll(isPrivate)).then((isDone) => {
                if (isDone) {
                  done('toast.allStopped.title', text('toast.allStopped.text'));
                }
              });
            }}
            variant={ButtonVariant.DANGER}
          >
            {text('tabs.stopAll')}
          </Button>
        )}
      </BottomBar>
    </>
  );
};

export default TabsPage;
