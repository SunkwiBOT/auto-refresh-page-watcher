import type { ReactNode } from 'react';

import PageContent from '$components/common/PageContent';
import PageHeading from '$components/common/PageHeading';

type PlanPagePropsType = {
  children: ReactNode;
  onBack: () => void;
  title: string;
};

const PlanPage = ({
  children,
  onBack,
  title,
}: PlanPagePropsType) => (
  <>
    <PageHeading onBack={onBack} title={title} />
    <PageContent>{children}</PageContent>
  </>
);

export default PlanPage;
