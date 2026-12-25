import type { ReactNode } from 'react';

type SectionPropsType = {
  children: ReactNode;
  title: string;
};

const Section = ({
  children,
  title,
}: SectionPropsType) => (
  <section className="grid grid-cols-[minmax(0,1fr)] gap-2">
    <h2 className="text-[13px]/4.5 font-semibold">{title}</h2>
    {children}
  </section>
);

export default Section;
