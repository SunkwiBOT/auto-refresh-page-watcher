import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

type NoticePropsType = {
  action?: ReactNode;
  children: ReactNode;
};

const Notice = ({
  action,
  children,
}: NoticePropsType) => (
  <div
    className="flex flex-wrap items-center justify-end gap-2 rounded-sm bg-warning px-3 py-2.5 text-[13px] text-warning-foreground"
    data-tinted={true}
    role="status"
  >
    <div className="flex min-w-40 flex-1 gap-2">
      <TriangleAlert aria-hidden={true} className="mt-0.5 size-4 shrink-0" />
      <p className="min-w-0 wrap-anywhere">{children}</p>
    </div>
    {action}
  </div>
);

export default Notice;
