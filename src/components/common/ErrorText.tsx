import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

type ErrorTextPropsType = {
  children: ReactNode;
};

const ErrorText = ({
  children,
}: ErrorTextPropsType) => (
  <p className="flex gap-1.5 text-[13px] text-danger-foreground" data-tinted={true} role="alert">
    <TriangleAlert aria-hidden={true} className="mt-0.75 size-3.5 shrink-0" />
    <span className="min-w-0 wrap-anywhere">{children}</span>
  </p>
);

export default ErrorText;
