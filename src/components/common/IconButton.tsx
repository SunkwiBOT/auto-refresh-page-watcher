import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { cn } from '$lib/css.utils';

import Tip from './Tip';

export enum IconButtonTone {
  DANGER = 'danger',
  NEUTRAL = 'neutral',
}

const TONES: Readonly<Record<IconButtonTone, string>> = {
  [IconButtonTone.DANGER]: 'text-danger-foreground hover:bg-danger',
  [IconButtonTone.NEUTRAL]: 'text-muted-foreground hover:bg-hover hover:text-foreground',
};

type IconButtonPropsType = Omit<ComponentProps<'button'>, 'aria-label' | 'children' | 'type'> & {
  count?: number;
  icon: LucideIcon;
  label: string;
  target?: string;
  tone: IconButtonTone;
};

const IconButton = ({
  className,
  count,
  icon: Icon,
  label,
  target,
  tone,
  ...props
}: IconButtonPropsType) => (
  <Tip content={label}>
    <button
      aria-label={target === undefined && count === undefined ? label : `${label}: ${target ?? String(count)}`}
      className={cn(
        'relative inline-grid size-8 shrink-0 place-items-center rounded-sm transition-[background-color,color,scale] duration-120 active:not-disabled:scale-96 disabled:opacity-50',
        TONES[tone],
        className,
      )}
      type="button"
      {...props}
    >
      <Icon aria-hidden={true} className="size-4" />
      {count !== undefined && (
        <span aria-hidden={true} className="absolute top-0 right-0 min-w-3.5 rounded-full bg-primary px-0.75 text-center text-[10px]/3.5 font-bold text-primary-foreground tabular-nums">
          {count}
        </span>
      )}
    </button>
  </Tip>
);

export default IconButton;
