import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '$lib/css.utils';

import type { PopupView } from '../popup-view.constants';
import { toOpenerId } from '../popup-view.utils';

export type SettingRowPropsType = {
  icon: LucideIcon;
  isOn: boolean;
  onOpen: (view: PopupView) => void;
  state: ReactNode;
  title: string;
  view: PopupView;
};

const SettingRow = ({
  icon: Icon,
  isOn,
  onOpen,
  state,
  title,
  view,
}: SettingRowPropsType) => (
  <button
    className="flex min-h-12.5 w-full items-center gap-3 border-b py-1.5 pr-2.5 pl-3.5 text-left hover:bg-hover focus-visible:-outline-offset-2"
    id={toOpenerId(view)}
    onClick={() => {
      onOpen(view);
    }}
    type="button"
  >
    <Icon aria-hidden={true} className={cn('size-4.5 shrink-0', isOn ? 'text-primary-emphasis' : 'text-muted-foreground')} />
    <span className="grid min-w-0 flex-1">
      <span className="text-[13px]/4.5 font-semibold">{title}</span>
      <span className="line-clamp-2 text-xs/4 wrap-anywhere text-muted-foreground">{state}</span>
    </span>
    <ChevronRight aria-hidden={true} className="size-4 shrink-0" />
  </button>
);

export default SettingRow;
