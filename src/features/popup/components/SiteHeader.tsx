import {
  History,
  Layers,
  Settings,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { browser } from 'wxt/browser';

import CutText from '$components/common/CutText';
import IconButton, { IconButtonTone } from '$components/common/IconButton';
import SiteInitial from '$features/app/components/SiteInitial';
import useStorageItem from '$hooks/useStorageItem';
import { useTranslator } from '$i18n/translator';
import { logError } from '$lib/log.utils';
import { isShownIn } from '$lib/runs/run-state.utils';
import { runsItem } from '$lib/runs/runs';

import { PopupView } from '../popup-view.constants';
import { toOpenerId } from '../popup-view.utils';

type SiteHeaderPropsType = {
  initialOf: string | null;
  isPrivate: boolean;
  onOpen: (view: PopupView) => void;
  status: ReactNode;
  title: string;
};

const SiteHeader = ({
  initialOf,
  isPrivate,
  onOpen,
  status,
  title,
}: SiteHeaderPropsType) => {
  const {
    text,
  } = useTranslator();
  const count = Object.values(useStorageItem(runsItem) ?? {}).filter((run) => run && isShownIn(run, isPrivate)).length;

  return (
    <header className="flex items-center gap-0.5 border-b py-2.5 pr-2.5 pl-3.5">
      <SiteInitial of={initialOf} />
      <div className="min-w-0 flex-1">
        <h1 className="text-[15px] font-semibold" tabIndex={-1}><CutText>{title}</CutText></h1>
        <p className="text-xs/4 wrap-anywhere text-muted-foreground" role="status">{status}</p>
      </div>
      <IconButton
        count={count > 0 ? count : undefined}
        icon={Layers}
        id={toOpenerId(PopupView.TABS)}
        label={text('tabs.title')}
        onClick={() => {
          onOpen(PopupView.TABS);
        }}
        tone={IconButtonTone.NEUTRAL}
      />
      <IconButton
        icon={History}
        id={toOpenerId(PopupView.ALERTS)}
        label={text('alerts.title')}
        onClick={() => {
          onOpen(PopupView.ALERTS);
        }}
        tone={IconButtonTone.NEUTRAL}
      />
      <IconButton
        icon={Settings}
        label={text('settings.title')}
        onClick={() => {
          browser.runtime.openOptionsPage().catch((e: unknown) => {
            logError('Opening the settings', e);
          });
        }}
        tone={IconButtonTone.NEUTRAL}
      />
    </header>
  );
};

export default SiteHeader;
