import {
  type AriaAttributes,
  type ReactNode,
  type RefObject,
  useRef,
} from 'react';

import useEdgeFade from '$hooks/useEdgeFade';
import { cn } from '$lib/css.utils';

type ScrollAreaPropsType = {
  areaRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  // ! For an area shorter than its content only at times: it keeps no room for the scrollbar.
  hasAutoScrollbar?: true;
  // ! For a content that takes no focus: the keyboard must still scroll it, and what it reaches needs a name.
  region?: Pick<AriaAttributes, 'aria-label' | 'aria-labelledby'>;
};

const ScrollArea = ({
  areaRef,
  children,
  className,
  contentClassName,
  hasAutoScrollbar,
  region,
}: ScrollAreaPropsType) => {
  const ownRef = useRef<HTMLDivElement>(null);
  const area = areaRef ?? ownRef;
  const content = useRef<HTMLDivElement>(null);

  useEdgeFade(area, content);

  return (
    <div
      {...region}
      className={cn('edge-fade', hasAutoScrollbar && 'overflow-y-auto!', className)}
      ref={area}
      role={region && 'region'}
      tabIndex={region && 0}
    >
      <div className={contentClassName} ref={content}>{children}</div>
    </div>
  );
};

export default ScrollArea;
