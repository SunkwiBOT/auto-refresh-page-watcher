import type { ReactNode } from 'react';

export const INPUT_CLASS_NAME = 'w-full min-h-8 rounded-sm border border-input bg-field px-2.5 py-1 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-2 focus:-outline-offset-1 focus:outline-ring disabled:opacity-50';

export const toLabelId = (id: string): string => `${id}-label`;

type FieldPropsType = {
  children: ReactNode;
  id: string;
  label: string;
};

const Field = ({
  children,
  id,
  label,
}: FieldPropsType) => (
  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5">
    <label className="text-[13px] font-semibold" htmlFor={id} id={toLabelId(id)}>{label}</label>
    {children}
  </div>
);

export default Field;
