import type { ComponentProps } from 'react';

import { cn } from '$lib/css.utils';

import { INPUT_CLASS_NAME } from './Field';

type EntryInputPropsType = Omit<ComponentProps<'input'>, 'onBlur' | 'onChange' | 'onFocus' | 'onKeyDown' | 'type'> & {
  // ! With what takes the focus, `null` for nothing.
  onEnd: (next: Element | null) => void;
  onType: (typed: string) => void;
};

// ! `onEnd` corrects the entry in place: drawing another field would swallow the press that ended it.
const EntryInput = ({
  className,
  onEnd,
  onType,
  ...props
}: EntryInputPropsType) => (
  <input
    {...props}
    autoComplete="off"
    className={cn(INPUT_CLASS_NAME, 'text-center tabular-nums', className)}
    onBlur={({
      relatedTarget,
    }) => {
      onEnd(relatedTarget);
    }}
    onChange={(event) => {
      onType(event.target.value);
    }}
    onFocus={(event) => {
      event.target.select();
    }}
    onKeyDown={(event) => {
      if (event.key === 'Enter') {
        onEnd(null);
      }
    }}
    spellCheck={false}
    type="text"
  />
);

export default EntryInput;
