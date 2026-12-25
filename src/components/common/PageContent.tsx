import type { ReactNode } from 'react';

import ScrollArea from './ScrollArea';

type PageContentPropsType = {
  children: ReactNode;
};

const PageContent = ({
  children,
}: PageContentPropsType) => (
  <ScrollArea
    className="flex-1"
    contentClassName="grid grid-cols-[minmax(0,1fr)] content-start gap-3.5 py-3.5 pr-page pl-3.5"
    hasAutoScrollbar={true}
  >
    {children}
  </ScrollArea>
);

export default PageContent;
