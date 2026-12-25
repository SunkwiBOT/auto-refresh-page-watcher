import {
  CalendarClock,
  Eye,
  Hand,
  MousePointerClick,
  SlidersHorizontal,
} from 'lucide-react';
import type { ReactNode } from 'react';

import ScrollArea from '$components/common/ScrollArea';
import usePlanText from '$features/plan/hooks/usePlanText';
import { usePlan } from '$features/plan/plan.context';
import DurationSection from '$features/timer/components/DurationSection';
import RunSection from '$features/timer/components/RunSection';
import { useTranslator } from '$i18n/translator';
import { ActivityReaction, ClickMoment } from '$lib/plans/plan.types';
import { isClicking, isWatching } from '$lib/plans/plan.utils';

import { usePopup } from '../popup.context';
import { PopupView } from '../popup-view.constants';
import SettingRow, { type SettingRowPropsType } from './SettingRow';

const MainView = () => {
  const {
    canAskAccess,
    hasAccess,
    isAutoStarted,
    isOnlyRefreshed,
    open,
    run,
    tab: {
      address,
    },
  } = usePopup();
  const {
    plan,
  } = usePlan();
  const {
    text,
  } = useTranslator();
  const {
    describeClick,
    describeOptions,
    describeSchedule,
    describeStop,
    describeWatch,
  } = usePlanText();
  const {
    activity,
    click,
    isCacheSkipped,
    isKeepingAwake,
    limit,
    schedule,
    watch,
  } = plan;
  const refused = text(canAskAccess ? 'row.refused' : 'row.impossible');
  const isPageWatched = !isOnlyRefreshed && isWatching(watch, address);
  const isAutoStarting = isAutoStarted && hasAccess;
  const options = describeOptions({
    isAutoStarted: isAutoStarting,
    isCacheSkipped,
    isKeepingAwake,
  });

  // ! Without the page, nothing tells that it is being used: only the limit is left.
  const readStop = (): ReactNode => {
    if (!isOnlyRefreshed || activity === ActivityReaction.NONE) {
      return describeStop(plan);
    }

    return limit.isOn
      ? describeStop({
          activity: ActivityReaction.NONE,
          limit,
        })
      : refused;
  };

  // ! Only the automatic start needs the page: the other options go on working.
  const readOptions = (): ReactNode => {
    if (isAutoStarted === isAutoStarting) {
      return options;
    }

    return isCacheSkipped || isKeepingAwake
      ? (
          <>
            {refused}
            <br />
            {options}
          </>
        )
      : refused;
  };

  const rows: Omit<SettingRowPropsType, 'onOpen'>[] = [
    {
      icon: Eye,
      isOn: isPageWatched,
      state: watch.isOn && isOnlyRefreshed ? refused : describeWatch(watch, address),
      title: text('watch.title'),
      view: PopupView.WATCH,
    },
    {
      icon: MousePointerClick,
      isOn: !isOnlyRefreshed && isClicking(click, address) && (click.moment === ClickMoment.RELOAD || isPageWatched),
      state: click.isOn && isOnlyRefreshed ? refused : describeClick(click, address),
      title: text('click.title'),
      view: PopupView.CLICK,
    },
    {
      icon: Hand,
      isOn: limit.isOn || (!isOnlyRefreshed && activity !== ActivityReaction.NONE),
      state: readStop(),
      title: text('stop.title'),
      view: PopupView.STOP,
    },
    {
      icon: CalendarClock,
      isOn: schedule.isOn && schedule.days.length > 0,
      state: describeSchedule(schedule),
      title: text('schedule.title'),
      view: PopupView.SCHEDULE,
    },
    {
      icon: SlidersHorizontal,
      isOn: isAutoStarting || isCacheSkipped || isKeepingAwake,
      state: readOptions(),
      title: text('options.title'),
      view: PopupView.OPTIONS,
    },
  ];

  return (
    <ScrollArea className="min-h-0 flex-1" hasAutoScrollbar={true}>
      {run ? <RunSection run={run} /> : <DurationSection />}
      {rows.map((row) => <SettingRow key={row.view} onOpen={open} {...row} />)}
    </ScrollArea>
  );
};

export default MainView;
